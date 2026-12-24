import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, SECTION_CAPACITY, SECTION_TILES, World } from "./build.ts";
import { BASKETS, basketSpots, beachFactor } from "./beach.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Clock } from "./clock.ts";
import { Economy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { Guests } from "./guests.ts";
import { applyState, snapshot, validate } from "./save.ts";
import { START_SHIP } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { Terrain, idx, parseIsland, type IslandMeta } from "./terrain.ts";
import { BuildTool } from "./tool.ts";
import { BEACH_PRICE, BEACH_UPKEEP, SLIDERS } from "./balance.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
/** erster Sommertag, 06:00 */
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;
const WINTER = 84 * MINUTES_PER_DAY + START_MINUTE;

function town() {
  const w = new World(map);
  buildStartTown(w);
  return w;
}

const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

function connected(tiles: { x: number; y: number }[]): boolean {
  const key = (t: { x: number; y: number }) => `${t.x},${t.y}`;
  const all = new Set(tiles.map(key));
  const seen = new Set([key(tiles[0]!)]);
  const q = [tiles[0]!];
  for (let k = 0; k < q.length; k++) {
    for (const [dx, dy] of N4) {
      const n = { x: q[k]!.x + dx, y: q[k]!.y + dy };
      if (all.has(key(n)) && !seen.has(key(n))) {
        seen.add(key(n));
        q.push(n);
      }
    }
  }
  return seen.size === all.size;
}

describe("Töwerland Strand", () => {
  it("TW-AK-40: Startort hat Weg, Übergang und Abschnitt am Strand", () => {
    const w = town();
    expect(w.crossings.size).toBe(1);
    expect(w.sections.size).toBe(1);
    const c = [...w.crossings.values()][0]!;
    const sec = [...w.sections.values()][0]!;
    expect(sec.tiles).toHaveLength(SECTION_TILES);
    expect(connected(sec.tiles)).toBe(true);
    expect(sec.tiles.every((t) => map.terrain[idx(map, t.x, t.y)] === Terrain.Strand)).toBe(true);
    expect(sec.rental).toBeNull();
    expect(sec.guard).toBeNull();
    // Übergang liegt am Weg und direkt am Abschnitt
    expect(w.hasRoadAccess(c.x, c.y)).toBe(true);
    expect(w.crossingNear(sec.tiles)).toBe(c);
  });

  it("TW-AK-40: Übergang nur neben Strand und Weg; Abschnitt nur neben Übergang", () => {
    const w = town();
    const c = [...w.crossings.values()][0]!;
    const sec = [...w.sections.values()][0]!;
    // im Ort (kein Strand daneben)
    const [ox, oy] = meta.pois.ort!;
    let inland: { x: number; y: number } | null = null;
    for (let r = 0; r < 20 && !inland; r++) {
      for (const [dx, dy] of N4) {
        const x = ox + dx * r;
        const y = oy + dy * r;
        if (w.canHouse(x, y) === "ok") inland = { x, y };
      }
    }
    expect(w.canCrossing(inland!.x, inland!.y)).toBe("kein-strand");
    // Abschnitt-Kachel ist Strand, kein Land
    expect(w.canCrossing(sec.tiles[0]!.x, sec.tiles[0]!.y)).toBe("strand");
    // ohne Weg daneben
    const w2 = new World(map);
    expect(w2.canCrossing(c.x, c.y)).toBe("kein-weg-steg");
    // Strand ohne Übergang
    const beach = sec.tiles[0]!;
    expect(w2.canSection(beach.x, beach.y)).toBe("kein-uebergang");
    // schon belegt
    expect(w.canSection(beach.x, beach.y)).toBe("schon-da");
    // Wiese ist kein Strand
    expect(w.canSection(inland!.x, inland!.y)).toBe("nur-strand");
    // Verleih und Aufsicht je einmal, nur auf dem Abschnitt
    const [a, b, d] = sec.tiles;
    expect(w.canEquip(inland!.x, inland!.y, "rental")).toBe("kein-abschnitt");
    expect(w.equip(a!.x, a!.y, "rental")).toBe(true);
    expect(w.canEquip(b!.x, b!.y, "rental")).toBe("schon-da");
    expect(w.canEquip(a!.x, a!.y, "guard")).toBe("schon-da");
    expect(w.equip(d!.x, d!.y, "guard")).toBe(true);
    // Abschnitt erst ohne Ausstattung abreißen
    expect(w.canDemolish(b!.x, b!.y)).toBe("ausstattung");
    expect(w.demolish(a!.x, a!.y)).toBe("verleih");
    expect(w.demolish(d!.x, d!.y)).toBe("aufsicht");
    expect(w.demolish(b!.x, b!.y)).toBe("abschnitt");
    expect(w.sections.size).toBe(0);
    expect(w.demolish(c.x, c.y)).toBe("uebergang");
    expect(w.crossings.size).toBe(0);
  });

  it("TW-AK-40: Bauen kostet Geld, Unterhalt zählt mit", () => {
    const w = town();
    const f = new Fleet(M, sill, w);
    const e = new Economy(w, f);
    e.reset("wirtschaft");
    const before = e.upkeep();
    const tool = new BuildTool(w, e);
    const sec = [...w.sections.values()][0]!;
    const t = sec.tiles[3]!;
    tool.select("korbverleih");
    tool.hover(t);
    expect(tool.cost()).toBe(BEACH_PRICE.korbverleih);
    tool.mouseDown(t);
    tool.mouseUp(t);
    expect(sec.rental).toEqual(t);
    expect(e.cash).toBe(15_000_000 - BEACH_PRICE.korbverleih);
    expect(e.upkeep()).toBe(before + BEACH_UPKEEP.korbverleih);
  });

  it("TW-AK-41: 50 Körbe je Verleih; Paare mieten einen Korb und zahlen die Miete", () => {
    const w = town();
    const sec = [...w.sections.values()][0]!;
    expect(basketSpots(sec)).toHaveLength(BASKETS);
    w.equip(sec.tiles[0]!.x, sec.tiles[0]!.y, "rental");
    const f = new Fleet(M, sill, w);
    const e = new Economy(w, f);
    e.reset("wirtschaft");
    e.setPrice("strandkorb", 15);
    expect(SLIDERS.strandkorb.start).toBe(12);
    const g = new Guests(w, f, e);
    g.reset(SUMMER);
    const guests = settle(g, w, SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    g.advance(day * MINUTES_PER_DAY + 14 * 60);
    const there = guests.filter((x) => x.state === "strand");
    expect(there.length).toBeGreaterThan(0);
    expect(there.every((x) => x.basket > 0)).toBe(true);
    // Partner teilen sich einen Korb
    const baskets = new Set(there.map((x) => x.basket));
    expect(baskets.size).toBeLessThan(there.length);
    expect(e.month.in.strandkorb).toBe(g.basketsRented * 15);
    expect(g.basketsUsed(sec)).toBeLessThanOrEqual(BASKETS);
  });

  it("TW-AK-42: Gäste gehen außer im Winter an den Strand und kommen zurück", () => {
    const w = town();
    const f = new Fleet(M, sill, w);
    const g = new Guests(w, f);
    g.reset(SUMMER);
    const guests = settle(g, w, SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    const sec = [...w.sections.values()][0]!;
    let maxThere = 0;
    let seen = false;
    for (let m = day * MINUTES_PER_DAY + 9 * 60; m <= day * MINUTES_PER_DAY + 18 * 60; m += 5) {
      g.advance(m);
      const n = g.beachGuests(sec);
      maxThere = Math.max(maxThere, n);
      if (guests.some((x) => x.state === "strand")) {
        seen = true;
        const v = g.visible(m).filter((p) => p.g.state === "strand");
        const keys = new Set(sec.tiles.map((t) => `${t.x},${t.y}`));
        expect(v.every((p) => keys.has(`${Math.round(p.x)},${Math.round(p.y)}`))).toBe(true);
      }
    }
    expect(seen).toBe(true);
    expect(maxThere).toBeLessThanOrEqual(SECTION_CAPACITY);
    g.advance((day + 1) * MINUTES_PER_DAY - 1);
    expect(guests.every((x) => x.state === "zimmer")).toBe(true);
    // Infotext
    expect(g.describe(guests[0]!, SUMMER).doing).toBe("ist im Zimmer");

    // im Winter nicht
    const w2 = town();
    const g2 = new Guests(w2, new Fleet(M, sill, w2));
    g2.reset(WINTER);
    const guests2 = settle(g2, w2, WINTER);
    const day2 = Math.floor(WINTER / MINUTES_PER_DAY);
    for (let m = day2 * MINUTES_PER_DAY + 9 * 60; m <= day2 * MINUTES_PER_DAY + 18 * 60; m += 5) {
      g2.advance(m);
      expect(guests2.some((x) => x.beach > 0)).toBe(false);
    }
  });

  it("TW-AK-42: höchstens 100 Gäste je Abschnitt", () => {
    const w = town();
    // viele Betten: Ferienhäuser an allen freien Plätzen am Weg
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++)
        if (w.canHouse(x, y) === "ok") w.placeHouse(x, y, "ferienhaus");
    }
    for (const h of w.houses.values()) h.rented = h.rooms;
    const f = new Fleet(M, sill, w);
    const g = new Guests(w, f);
    g.reset(SUMMER);
    for (let k = 0; k < 6; k++) g.book(SUMMER);
    const guests = settle(g, w, SUMMER);
    expect(guests.length).toBeGreaterThan(SECTION_CAPACITY);
    const sec = [...w.sections.values()][0]!;
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    let max = 0;
    for (let m = day * MINUTES_PER_DAY + 9 * 60; m <= day * MINUTES_PER_DAY + 18 * 60; m += 2) {
      g.advance(m);
      max = Math.max(max, g.beachGuests(sec));
    }
    expect(max).toBe(SECTION_CAPACITY);
    // wer keinen Platz hat, spaziert stattdessen
    expect(guests.some((x) => x.walked === day && x.beach === 0)).toBe(true);
  });

  it("TW-AK-42: mehr Strand erhöht die Buchungen (Strandfaktor)", () => {
    const w = new World(map);
    expect(beachFactor(w)).toBe(0.7);
    const t = town();
    expect(beachFactor(t)).toBe(1);
    // mehr Betten als Strandplatz
    for (const h of t.houses.values()) h.rented = h.rooms;
    const beds = [...t.houses.values()].reduce((n, h) => n + h.rented * 2, 0);
    expect(beachFactor(t)).toBeCloseTo(0.7 + 0.3 * (SECTION_CAPACITY / beds), 3);
    const sec = [...t.sections.values()][0]!;
    t.equip(sec.tiles[0]!.x, sec.tiles[0]!.y, "rental");
    t.equip(sec.tiles[1]!.x, sec.tiles[1]!.y, "guard");
    expect(beachFactor(t)).toBeCloseTo(0.8 + 0.3 * (SECTION_CAPACITY / beds), 3);
    // Buchungen: mit Strand mehr als ohne
    const book = (world: World) => {
      const g = new Guests(world, new Fleet(M, sill, world));
      g.reset(SUMMER);
      g.book(SUMMER);
      return g.list.length;
    };
    const without = town();
    for (const s of [...without.sections.values()]) without.demolish(s.tiles[0]!.x, s.tiles[0]!.y);
    expect(book(town())).toBeGreaterThan(book(without));
  });

  it("TW-AK-42: Strand wird gespeichert; ältere Stände bleiben ohne Strand", () => {
    const w = town();
    const sec = [...w.sections.values()][0]!;
    w.equip(sec.tiles[2]!.x, sec.tiles[2]!.y, "rental");
    w.equip(sec.tiles[4]!.x, sec.tiles[4]!.y, "guard");
    const f = new Fleet(M, sill, w);
    const e = new Economy(w, f);
    e.reset("wirtschaft");
    e.setPrice("strandkorb", 7);
    const info = { name: "A", mode: "wirtschaft" as const, slot: 1 as const };
    const state = JSON.parse(JSON.stringify(snapshot(info, w, new Clock(), f, undefined, e)));
    expect(validate(state)).not.toBeNull();
    const w2 = new World(map);
    const f2 = new Fleet(M, sill, w2);
    const e2 = new Economy(w2, f2);
    applyState(state, w2, new Clock(), f2, undefined, e2);
    expect(w2.crossings.size).toBe(1);
    const s2 = [...w2.sections.values()][0]!;
    expect(s2.tiles).toEqual(sec.tiles);
    expect(s2.rental).toEqual(sec.tiles[2]);
    expect(s2.guard).toEqual(sec.tiles[4]);
    expect(e2.prices.strandkorb).toBe(7);
    // Stand aus 0.7: ohne Strand, ohne Strandkorbmiete
    delete state.crossings;
    delete state.sections;
    delete state.economy.prices.strandkorb;
    delete state.economy.month.in.strandkorb;
    expect(validate(state)).not.toBeNull();
    applyState(state, w2, new Clock(), f2, undefined, e2);
    expect(w2.sections.size).toBe(0);
    expect(e2.prices.strandkorb).toBe(SLIDERS.strandkorb.start);
    expect(e2.month.in.strandkorb).toBe(0);
    // kaputte Strand-Daten
    expect(
      validate({ ...state, sections: [{ tiles: "x", rental: null, guard: null }] }),
    ).toBeNull();
    expect(validate({ ...state, crossings: [[1]] })).toBeNull();
    void Path;
  });
});

/** Gäste direkt in ihre Zimmer setzen (ohne Fähre), Ankunft am Vortag */
function settle(g: Guests, w: World, minute: number, max = Infinity) {
  g.book(minute);
  const day = Math.floor(minute / MINUTES_PER_DAY);
  const list = g.list.slice(0, max);
  for (const x of list) {
    x.state = "zimmer";
    x.leaveDay = day + 3;
  }
  g.list.splice(list.length);
  void w;
  return list;
}
void START_SHIP;
