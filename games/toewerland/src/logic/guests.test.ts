import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, World } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Fleet } from "./fleet.ts";
import {
  BEDS_PER_ROOM,
  Guests,
  LEAVE_MINUTE,
  MAX_NIGHTS,
  MIN_NIGHTS,
  findRoute,
  localsIn,
} from "./guests.ts";
import { START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const channel = computeChannel(map);
/** erster Sommertag, 06:00 */
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;

function setup(start = START_MINUTE, ship = START_SHIP) {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, channel.sill, w);
  const s = f.addShip(ship)!;
  const g = new Guests(w, f);
  g.reset(start);
  return { w, f, g, uid: s.uid };
}

/** Fahrplan für die Tage ab `day` mit „Vorschlag“ füllen */
function plan(f: Fleet, uid: number, day: number, now: number, days = 1) {
  for (let d = day; d < day + days; d++) f.suggest(uid, d, now);
}

describe("Töwerland Gäste", () => {
  it("TW-AK-34: Startort hat 30 Einheimische und 40 Gästebetten; Zimmer einstellbar", () => {
    const { w, g } = setup();
    const st = g.stats();
    expect(st.locals).toBe(30);
    expect(st.beds).toBe(40);
    const wohn = [...w.houses.values()].filter((h) => h.kind === "wohnhaus");
    expect(wohn.every((h) => h.rooms === 4 && h.rented === 1)).toBe(true);
    const h = wohn[0]!;
    expect(g.setRented(h, 3)).toBe("ok");
    expect(localsIn(h)).toBe(1);
    expect(g.stats().beds).toBe(44);
    expect(g.setRented(h, 5)).toBe("grenze");
    const hotel = [...w.houses.values()].find((x) => x.kind === "hotel")!;
    expect(g.setRented(hotel, 2)).toBe("keins");
    expect(hotel.rented * BEDS_PER_ROOM).toBe(20);
  });

  it("TW-AK-34: Ein belegtes Zimmer lässt sich nicht zurücknehmen", () => {
    const { w, g } = setup(SUMMER);
    for (const h of w.houses.values()) if (h.kind === "wohnhaus") g.setRented(h, 4);
    g.book(SUMMER);
    const booked = [...w.houses.values()].find((h) => h.kind === "wohnhaus" && g.usedRooms(h) > 0)!;
    expect(booked).toBeDefined();
    expect(g.setRented(booked, g.usedRooms(booked) - 1)).toBe("belegt");
    expect(g.setRented(booked, g.usedRooms(booked))).toBe("ok");
  });

  it("TW-AK-35: Buchung nach freien Zimmern und Saison, in Paaren", () => {
    const spring = setup();
    spring.g.book(START_MINUTE);
    // 20 freie Zimmer × 50 % × 0,4 = 4 Zimmer = 8 Gäste
    expect(spring.g.list).toHaveLength(8);
    const summer = setup(SUMMER);
    summer.g.book(SUMMER);
    // 20 × 100 % × 0,4 = 8 Zimmer
    expect(summer.g.list).toHaveLength(16);
    expect(summer.g.list.every((x) => x.state === "norddeich")).toBe(true);
    const winter = setup(84 * MINUTES_PER_DAY);
    winter.g.book(84 * MINUTES_PER_DAY);
    expect(winter.g.list).toHaveLength(2);
    // gleicher Stand → gleiche Gäste
    const again = setup(SUMMER);
    again.g.book(SUMMER);
    expect(again.g.list.map((x) => x.name)).toEqual(summer.g.list.map((x) => x.name));
  });

  it("TW-AK-35: Anreise nur mit Fahrt ab Norddeich, höchstens so viele wie Plätze; sonst Absage", () => {
    const { w, f, g, uid } = setup(SUMMER, "toewi-1");
    for (const h of w.houses.values()) if (h.kind === "wohnhaus") g.setRented(h, 4);
    g.book(SUMMER);
    const booked = g.list.length;
    // 50 Zimmer × 100 % × 0,4 = 20; ohne Einheimische Charakter 70 → × 0,94 = 19 Zimmer
    expect(booked).toBe(38);
    // ohne Fahrt kommt niemand
    g.advance(SUMMER + 120);
    expect(g.stats().onIsland).toBe(0);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    plan(f, uid, day, SUMMER + 120);
    const from = f.get(uid)!.trips.find((t) => t.from === "norddeich")!;
    const pax = shipType("toewi-1").pax;
    g.advance(from.dep + tripMinutes(shipType("toewi-1")));
    expect(g.loads.get(`${uid}:${from.dep}`)).toBe(pax);
    expect(g.stats().onIsland).toBe(pax);
    // alle weiteren Fahrten des Tages bringen den Rest; wer übrig bleibt, sagt um 0 Uhr ab
    g.advance((day + 1) * MINUTES_PER_DAY - 1);
    const st = g.stats();
    expect(st.onIsland + st.norddeich).toBe(booked);
    g.advance((day + 1) * MINUTES_PER_DAY);
    expect(g.stats().cancelledToday).toBe(st.norddeich);
  });

  it("TW-AK-35/36: Gäste gehen über Wege, bleiben 3–7 Nächte und reisen mit der Fähre ab", () => {
    const { f, g, uid } = setup(SUMMER);
    g.book(SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    plan(f, uid, day, SUMMER);
    const arrive = f.get(uid)!.trips.find((t) => t.from === "norddeich")!;
    const landed = arrive.dep + tripMinutes(shipType(START_SHIP));
    g.advance(landed);
    const walking = g.list.filter((x) => x.state === "kommt");
    expect(walking.length).toBeGreaterThan(0);
    const one = walking[0]!;
    expect(g.visible(landed + 0.5).some((v) => v.g === one)).toBe(true);
    // Gehweg nutzt nur Wegkacheln (außer Anfang = Anleger und Ende = Haus)
    const mid = one.walk!.tiles.slice(1, -1);
    expect(mid.every((t) => g["world"].pathAt(t.x, t.y) !== Path.None)).toBe(true);
    g.advance(landed + 120);
    expect(one.state).toBe("zimmer");
    expect(g.visible(landed + 120).some((v) => v.g === one)).toBe(false);
    expect(one.nights).toBeGreaterThanOrEqual(MIN_NIGHTS);
    expect(one.nights).toBeLessThanOrEqual(MAX_NIGHTS);
    expect(one.leaveDay).toBe(day + one.nights);

    // bis zum Abreisetag um 8:05: ohne Fahrt wartet er am Anleger
    const leave = one.leaveDay * MINUTES_PER_DAY;
    g.advance(leave + LEAVE_MINUTE + 1);
    expect(one.state).toBe("geht");
    expect(one.house).toBeNull();
    g.advance(leave + LEAVE_MINUTE + 120);
    expect(one.state).toBe("wartet");
    expect(g.visible(leave + LEAVE_MINUTE + 120).some((v) => v.g === one)).toBe(true);
    // mit einer Fahrt ab Juist reist er ab
    const now = leave + LEAVE_MINUTE + 120;
    plan(f, uid, one.leaveDay, now);
    const out = f.get(uid)!.trips.find((t) => t.from === "juist" && t.dep > now)!;
    g.advance(out.dep);
    expect(one.state).toBe("faehre");
    expect(g.aboard(uid)).toBeGreaterThan(0);
    g.advance(out.dep + tripMinutes(shipType(START_SHIP)));
    expect(g.list.includes(one)).toBe(false);
  });

  it("TW-AK-36: Spaziergang am Tag und Gehweg-Suche nur über Wege", () => {
    const { w, f, g, uid } = setup(SUMMER);
    g.book(SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    plan(f, uid, day, SUMMER, 2);
    g.advance((day + 1) * MINUTES_PER_DAY + 17 * 60);
    const strolled = g.list.filter((x) => x.walked === day + 1);
    expect(strolled.length).toBeGreaterThan(0);
    // kein Weg zu einer Wiese mitten im Nirgendwo
    const hotel = [...w.houses.values()].find((h) => h.kind === "hotel")!;
    expect(findRoute(w, { x: hotel.x, y: hotel.y }, { x: 5, y: 5 })).toBeNull();
  });

  it("TW-AK-36: Gäste werden gespeichert und wieder geladen", () => {
    const { w, f, g, uid } = setup(SUMMER);
    g.book(SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    plan(f, uid, day, SUMMER);
    g.advance(SUMMER + 10 * 60);
    const saved = JSON.parse(JSON.stringify(g.save()));
    const g2 = new Guests(w, f);
    g2.load(saved);
    expect(g2.list.map((x) => x.name)).toEqual(g.list.map((x) => x.name));
    expect(g2.stats().onIsland).toBe(g.stats().onIsland);
    expect(g2.list.some((x) => x.state === "kommt" || x.state === "spaziert")).toBe(false);
  });
});
