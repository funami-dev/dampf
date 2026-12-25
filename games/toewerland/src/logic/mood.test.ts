import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Clock } from "./clock.ts";
import { Economy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { Guests, type Guest } from "./guests.ts";
import {
  Bars,
  cashBar,
  face,
  guestMood,
  guestReasons,
  localReasons as allReasons,
  priceValue,
  reputation,
  waitValue,
  wayValue,
} from "./mood.ts";
import { applyState, snapshot, validate } from "./save.ts";
import { START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
/** erster Sommertag, 06:00 */
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;

function setup(start = SUMMER) {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, sill, w);
  const e = new Economy(w, f);
  e.reset("wirtschaft");
  const g = new Guests(w, f, e);
  g.reset(start);
  const bars = new Bars(w, g, e);
  return { w, f, e, g, bars };
}

/** Gäste direkt ins Zimmer setzen */
function settle(g: Guests, minute: number): Guest[] {
  g.book(minute);
  const day = Math.floor(minute / MINUTES_PER_DAY);
  for (const x of g.list) {
    x.state = "zimmer";
    x.leaveDay = day + 3;
  }
  return g.list;
}

describe("Töwerland Laune und Balken", () => {
  it("TW-AK-43: Werte für Warten, Weg und Preise; Gesicht", () => {
    expect([0, 1, 60, 61, 1000].map(waitValue)).toEqual([0, -5, -5, -10, -30]);
    expect([10, 20, 30, 50, 70].map(wayValue)).toEqual([5, 5, 0, -5, -10]);
    expect([0.25, 0.9, 1, 1.25, 1.5].map(priceValue)).toEqual([-20, -4, 0, 10, 20]);
    expect([face(80), face(65), face(50), face(39)]).toEqual(["😊", "😊", "😐", "☹️"]);
  });

  it("TW-AK-43: Anreise setzt Weg und Preise; Warten am Anleger senkt die Laune", () => {
    const { f, e, g } = setup();
    e.setPrice("fahrpreis", 60);
    const s = f.addShip(START_SHIP)!;
    g.book(SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    f.suggest(s.uid, day, SUMMER);
    const arrive = f.get(s.uid)!.trips.find((t) => t.from === "norddeich")!;
    g.advance(arrive.dep + tripMinutes(shipType(START_SHIP)));
    const landed = g.list.filter((x) => x.state === "kommt");
    expect(landed.length).toBeGreaterThan(0);
    const one = landed[0]!;
    expect(one.notes.weg).toBe(wayValue(one.walk!.tiles.length - 1));
    expect(one.notes.preise).toBe(priceValue(e.priceFactor()));
    expect(one.notes.preise).toBeLessThan(0);
    expect(guestReasons(one).map((r) => r.text)).toContain("Preise");
    // warten (ohne weitere Fahrten, die ihn mitnehmen)
    f.get(s.uid)!.trips.length = 0;
    one.state = "wartet";
    one.walk = null;
    const before = guestMood(one);
    g.advance(arrive.dep + tripMinutes(shipType(START_SHIP)) + 90);
    expect(one.waited).toBe(90);
    expect(guestMood(one)).toBe(before - 10);
    expect(guestReasons(one).find((r) => r.key === "warten")!.value).toBe(-10);
  });

  it("TW-AK-43: Strand, Korb und Aufsicht heben die Laune; voller Strand senkt sie", () => {
    const { w, g } = setup();
    const sec = [...w.sections.values()][0]!;
    w.equip(sec.tiles[0]!.x, sec.tiles[0]!.y, "rental");
    w.equip(sec.tiles[1]!.x, sec.tiles[1]!.y, "guard");
    const list = settle(g, SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    g.advance(day * MINUTES_PER_DAY + 14 * 60);
    const beach = list.filter((x) => x.notes.strand);
    expect(beach.length).toBeGreaterThan(0);
    for (const x of beach) {
      expect(x.notes).toMatchObject({ strand: 10, korb: 5, aufsicht: 5 });
      expect(guestMood(x)).toBe(80);
    }
    // voll: Abschnitt künstlich gefüllt
    const { w: w2, g: g2 } = setup();
    const sec2 = [...w2.sections.values()][0]!;
    const list2 = settle(g2, SUMMER);
    for (let k = 0; k < 100; k++) {
      g2.list.push({
        ...list2[0]!,
        id: 10_000 + k,
        state: "strand",
        beach: sec2.id,
        house: null,
        until: 1e9,
      });
    }
    g2.advance(day * MINUTES_PER_DAY + 14 * 60);
    const full = list2.filter((x) => x.notes.voll);
    expect(full.length).toBeGreaterThan(0);
    expect(full.every((x) => x.notes.voll === -10 && !x.notes.strand)).toBe(true);
  });

  it("TW-AK-44: Einheimischen-Laune je Wohnhaus", () => {
    const { w, e, bars } = setup();
    const wohn = [...w.houses.values()].filter((h) => h.kind === "wohnhaus");
    const ctx0 = { guests: 0, locals: 30, fahrpreis: 40, hafen: 1, env: 100 };
    // ohne Apotheke auf der Insel −5 für alle (Stufe 0.17); hier nur die übrigen Gründe
    const localReasons = (world: typeof w, h: (typeof wohn)[number], c: typeof ctx0) =>
      allReasons(world, h, c).filter((r) => r.key !== "keineapotheke");
    const ctx = ctx0;
    // Startort: Hotel in der Nähe einiger Häuser
    const quiet = wohn.find((h) => localReasons(w, h, ctx).length === 0)!;
    expect(quiet).toBeDefined();
    expect(allReasons(w, quiet, ctx)).toEqual([
      { key: "keineapotheke", text: "Keine Apotheke auf der Insel", value: -5 },
    ]);
    expect(bars.houseMood(quiet)!.mood).toBe(55);
    // vermietete Zimmer
    quiet.rented = 3;
    expect(localReasons(w, quiet, ctx)).toEqual([
      { key: "vermietet", text: "Zimmer im eigenen Haus vermietet", value: -20 },
    ]);
    quiet.rented = 1;
    // viele Gäste
    expect(localReasons(w, quiet, { ...ctx, guests: 70 })[0]!.value).toBe(-10);
    expect(localReasons(w, quiet, { ...ctx, guests: 130 })[0]!.value).toBe(-20);
    // Preise
    const p = localReasons(w, quiet, { ...ctx, fahrpreis: 50, hafen: 3 });
    expect(p.map((r) => [r.key, r.value])).toEqual([
      ["fahrpreis", -5],
      ["hafen", -6],
    ]);
    // Ferienhaus in der Nähe
    let placed = false;
    for (let dy = -3; dy <= 3 && !placed; dy++) {
      for (let dx = -3; dx <= 3 && !placed; dx++) {
        placed = !!w.placeHouse(quiet.x + dx, quiet.y + dy, "ferienhaus");
      }
    }
    expect(placed).toBe(true);
    expect(localReasons(w, quiet, ctx)).toEqual([
      { key: "nachbarn", text: "Ferienhäuser/Hotels in der Nähe", value: -5 },
    ]);
    // Regler wirken über die Balken-Lage
    e.setPrice("fahrpreis", 60);
    expect(bars.houseMood(quiet)!.reasons.some((r) => r.key === "fahrpreis")).toBe(true);
    // Haus ohne Einheimische hat keine Laune
    const full = wohn.find((h) => h !== quiet)!;
    full.rented = full.rooms;
    expect(bars.houseMood(full)).toBeNull();
  });

  it("TW-AK-45: Balken, Tendenz und Gründe", () => {
    const { w, e, g, bars } = setup();
    let v = bars.bars();
    expect(v.map((b) => b.id)).toEqual(["gaeste", "einheimische", "umwelt", "charakter", "kasse"]);
    expect(v[0]!.value).toBeNull();
    expect(v[4]!.value).toBe(50);
    bars.tick(SUMMER);
    // mehr vermietete Zimmer → Einheimische sinken
    for (const h of w.houses.values()) if (h.kind === "wohnhaus") h.rented = 3;
    v = bars.bars();
    expect(v[1]!.trend).toBe("↓");
    expect(v[1]!.down.some((d) => /^Zimmer im eigenen Haus vermietet \(\d+\)$/.test(d))).toBe(true);
    // am nächsten Tag ist der neue Wert die Grundlage
    bars.tick(SUMMER + MINUTES_PER_DAY);
    expect(bars.bars()[1]!.trend).toBe("→");
    // Gäste
    const list = settle(g, SUMMER);
    for (const x of list) x.notes = { strand: 10 };
    expect(bars.bars()[0]!.value).toBe(70);
    expect(bars.bars()[0]!.up).toEqual([`Strandbesuch (${list.length})`]);
    // Kasse aus den letzten 4 Monatsberichten
    expect(cashBar([-1_000_000, 100_000, -50_000, 0, 50_000])).toBe(60);
    expect(cashBar([-2_000_000])).toBe(0);
    e.midnight(7);
    expect(bars.bars()[4]!.value).toBe(cashBar([e.reports[0]!.result]));
    // Kreativ: kein Kasse-Balken
    e.mode = "kreativ";
    expect(bars.bars().map((b) => b.id)).toEqual(["gaeste", "einheimische", "umwelt", "charakter"]);
  });

  it("TW-AK-45: Ruf wirkt auf die Buchungen", () => {
    const r = [reputation(null), reputation(0), reputation(50), reputation(100)];
    [1, 0.8, 1, 1.2].forEach((v, k) => expect(r[k]).toBeCloseTo(v, 9));
    const count = (mood: number) => {
      const { w, g } = setup();
      for (const h of w.houses.values()) h.rented = h.rooms;
      const list = settle(g, SUMMER);
      // ein paar Gäste da, Rest der Zimmer frei
      list.splice(4);
      for (const x of list) x.notes = { strand: mood - 60 };
      g.book(SUMMER);
      return g.list.length - 4;
    };
    expect(count(100)).toBeGreaterThan(count(60));
    expect(count(60)).toBeGreaterThan(count(10));
  });

  it("TW-AK-45: Laune-Gründe und Balken werden gespeichert", () => {
    const { w, f, e, g, bars } = setup();
    const list = settle(g, SUMMER);
    list[0]!.notes = { strand: 10, korb: 5 };
    list[0]!.waited = 75;
    bars.tick(SUMMER);
    const info = { name: "A", mode: "wirtschaft" as const, slot: 1 as const };
    const clock = new Clock();
    clock.minute = SUMMER;
    const state = JSON.parse(JSON.stringify(snapshot(info, w, clock, f, g, e, bars)));
    expect(validate(state)).not.toBeNull();
    const w2 = new World(map);
    const f2 = new Fleet(M, sill, w2);
    const e2 = new Economy(w2, f2);
    const g2 = new Guests(w2, f2, e2);
    const b2 = new Bars(w2, g2, e2);
    applyState(state, w2, new Clock(), f2, g2, e2, b2);
    expect(g2.list[0]!.notes).toEqual({ strand: 10, korb: 5 });
    expect(g2.list[0]!.waited).toBe(75);
    expect(b2.save()).toEqual(bars.save());
    // alter Stand ohne Laune
    for (const x of state.guests.list) {
      delete x.notes;
      delete x.waited;
    }
    delete state.bars;
    expect(validate(state)).not.toBeNull();
    applyState(state, w2, new Clock(), f2, g2, e2, b2);
    expect(g2.list[0]!.notes).toEqual({});
    // kaputte Daten
    const bad = JSON.parse(JSON.stringify(state));
    bad.guests.list[0].notes = { zauber: 5 };
    expect(validate(bad)).toBeNull();
    expect(validate({ ...state, bars: { day: 1, prev: { gaeste: 500 } } })).toBeNull();
  });
});
