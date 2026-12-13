import { describe, expect, it } from "vitest";
import { SANTA, santaAt, santaDay, santaRoute } from "./santa.ts";
import { dayOf } from "./season.ts";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import { addPlayer, applySettings, createState, defaultSettings, hasMap, santaOn } from "./sim.ts";
import { generateWorld } from "./world.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
const onEdge = (p: { x: number; y: number }, size: number) =>
  p.x === 0 || p.y === 0 || p.x === size || p.y === size;
const side = (p: { x: number; y: number }, size: number) =>
  p.y === 0 ? 0 : p.x === size ? 1 : p.y === size ? 2 : 3;

describe("WL-AK-115: Weihnachtsmann", () => {
  it("fliegt vom 12.12. bis 25.12., nicht davor und danach, nicht ohne Datum", () => {
    expect(santaDay(dayOf("2026-12-12"))).toBe(true);
    expect(santaDay(dayOf("2026-12-25"))).toBe(true);
    expect(santaDay(dayOf(new Date(2026, 11, 25, 23, 59)))).toBe(true);
    expect(santaDay(dayOf("2026-12-11"))).toBe(false);
    expect(santaDay(dayOf("2026-12-26"))).toBe(false);
    expect(santaDay(dayOf(new Date(2026, 11, 26, 0, 0)))).toBe(false);
    expect(santaDay(dayOf("2027-12-20"))).toBe(true);
    expect(santaDay(null)).toBe(false);
  });

  it("Route von einem Rand zu einem anderen, gleich für gleiche Welt und Zeit", () => {
    const size = 256;
    const sides = new Set<string>();
    for (let k = 0; k < 200; k++) {
      const r = santaRoute(7, k, size);
      expect(onEdge(r.from, size)).toBe(true);
      expect(onEdge(r.to, size)).toBe(true);
      expect(side(r.from, size)).not.toBe(side(r.to, size));
      sides.add(`${side(r.from, size)}-${side(r.to, size)}`);
    }
    expect(sides.size).toBeGreaterThan(8);
    expect(santaAt(7, size, 1234.5)).toEqual(santaAt(7, size, 1234.5));
    const a = santaAt(7, size, 10);
    const b = santaAt(7, size, 10 + SANTA.flight);
    expect(b.k).toBe(a.k + 1);
    expect(b.route).not.toEqual(a.route);
  });

  it("nach 60 s am Ziel, dazwischen unterwegs", () => {
    const start = santaAt(3, 256, 120);
    expect(start.x).toBeCloseTo(start.route.from.x);
    expect(start.y).toBeCloseTo(start.route.from.y);
    const mid = santaAt(3, 256, 150);
    expect(mid.x).toBeCloseTo((start.route.from.x + start.route.to.x) / 2);
    const end = santaAt(3, 256, 120 + SANTA.flight - 1e-6);
    expect(end.x).toBeCloseTo(start.route.to.x, 3);
    expect(end.y).toBeCloseTo(start.route.to.y, 3);
  });

  it("Einstellung: Vorauswahl an, alte Welt an, aus → nie; übersteht Laden und Schnappschuss", () => {
    expect(defaultSettings(null).santa).toBe(true);
    const w = generateWorld(21);
    const s = createState(w);
    addPlayer(w, s, "me", "Kim", "#e74c3c");
    expect(santaOn(s)).toBe(true);
    applySettings(w, s, { santa: false });
    expect(santaOn(s)).toBe(false);
    const st = memory();
    save(st, 21, s, "me");
    expect(santaOn(load(st)!.state)).toBe(false);
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    const gs = createState(w);
    applySnap(gs, JSON.parse(JSON.stringify(toSnap(w, s, [g]))), "gast", true, w);
    expect(santaOn(gs)).toBe(false);
  });
});

describe("WL-AK-116: Karte von Anfang an", () => {
  it("an → alle haben die Karte ohne Funkgerät, auch spätere Gäste; aus/alt → nicht", () => {
    expect(defaultSettings(null).mapStart).toBe(false);
    const w = generateWorld(21);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
    expect(hasMap(p)).toBe(false);
    applySettings(w, s, { mapStart: true });
    expect(hasMap(p)).toBe(true);
    expect(p.radio).toBe(false);
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    expect(hasMap(g)).toBe(true);
    const off = createState(w);
    applySettings(w, off, { mapStart: false });
    expect(hasMap(addPlayer(w, off, "x", "X", "#000000"))).toBe(false);
  });

  it("übersteht Speichern/Laden und Schnappschuss", () => {
    const w = generateWorld(21);
    const s = createState(w);
    addPlayer(w, s, "me", "Kim", "#e74c3c");
    applySettings(w, s, { mapStart: true });
    const st = memory();
    save(st, 21, s, "me");
    const r = load(st)!;
    expect(r.state.settings.mapStart).toBe(true);
    expect(hasMap(r.state.players.me!)).toBe(true);
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    const gs = createState(w);
    applySnap(gs, JSON.parse(JSON.stringify(toSnap(w, s, [g]))), "gast", true, w);
    expect(gs.settings.mapStart).toBe(true);
    expect(hasMap(gs.players.gast!)).toBe(true);
  });
});
