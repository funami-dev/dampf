import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  XMAS,
  TRACKS,
  Tracks,
  NO_TRACKS,
  firstAdvent,
  seasonYear,
  xmasTreesFor,
} from "./season.ts";
import {
  act,
  actionFor,
  addPlayer,
  build,
  canBuildAt,
  createState,
  eatSweet,
  free,
  setSeason,
  xmasOnMap,
  type Player,
  type State,
} from "./sim.ts";
import { T, generateWorld, idx, reachable } from "./world.ts";

const w = generateWorld(21);
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
function setup(year: number | null = 2026) {
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  setSeason(w, s, year);
  return { s, p };
}
/** Figur neben Baum k stellen, so dass „Geschenke öffnen“ die Aktion ist */
function besideTree(s: State, p: Player, k: number) {
  const t = s.xmas!.trees[k]!;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    if (free(w, s, t.x + dx, t.y + dy)) {
      p.x = t.x + dx + 0.5;
      p.y = t.y + dy + 0.5;
      if (actionFor(w, s, p)?.kind === "presents") return;
    }
  throw new Error("kein Stehfeld");
}

describe("WL-AK-74: Weihnachtszeit", () => {
  it("1. Advent", () => {
    expect(firstAdvent(2025)).toEqual({ y: 2025, m: 11, d: 30 });
    expect(firstAdvent(2026)).toEqual({ y: 2026, m: 11, d: 29 });
    expect(firstAdvent(2027)).toEqual({ y: 2027, m: 11, d: 28 });
  });
  it("Zeitraum bis einschließlich 30.12.", () => {
    expect(seasonYear({ y: 2026, m: 11, d: 28 })).toBeNull();
    expect(seasonYear({ y: 2026, m: 11, d: 29 })).toBe(2026);
    expect(seasonYear({ y: 2026, m: 12, d: 24 })).toBe(2026);
    expect(seasonYear({ y: 2026, m: 12, d: 30 })).toBe(2026);
    expect(seasonYear({ y: 2026, m: 12, d: 31 })).toBeNull();
    expect(seasonYear({ y: 2027, m: 1, d: 5 })).toBeNull();
  });
});

describe("WL-AK-75: Weihnachtsbäume", () => {
  it("24 Bäume, frei, auseinander, erreichbar; gleich je Seed und Jahr", () => {
    for (const seed of [1, 21, 42]) {
      const ww = generateWorld(seed);
      const trees = xmasTreesFor(ww, 2026);
      expect(trees).toHaveLength(XMAS.trees);
      const reach = reachable(ww, true);
      for (const [k, t] of trees.entries()) {
        const i = idx(ww, t.x, t.y);
        expect([T.GRASS, T.FOREST]).toContain(ww.terrain[i]);
        expect(ww.treeAt[i]).toBe(0);
        expect(reach[i]).toBe(1);
        expect(Math.hypot(t.x - ww.start.x, t.y - ww.start.y)).toBeGreaterThanOrEqual(
          XMAS.startDist,
        );
        expect(t.gifts.length === 1 || t.gifts.length === 2).toBe(true);
        for (const o of trees.slice(k + 1))
          expect(Math.hypot(o.x - t.x, o.y - t.y)).toBeGreaterThanOrEqual(XMAS.spacing);
      }
      expect(xmasTreesFor(ww, 2026)).toEqual(trees);
      expect(xmasTreesFor(ww, 2027)).not.toEqual(trees);
    }
  });

  it("nicht begehbar, kein Holzhacken; Geschenke öffnen: wer zuerst kommt", () => {
    const { s, p } = setup();
    const t = s.xmas!.trees[0]!;
    expect(free(w, s, t.x, t.y)).toBe(false);
    besideTree(s, p, 0);
    expect(actionFor(w, s, p)?.label).toBe("🎁 Geschenke öffnen");
    const msg = act(w, s, p)!;
    expect(msg).toMatch(/1 von 24 Weihnachtsbäumen/);
    expect(p.sweets).toBe(t.gifts.length);
    expect(p.xmasFound).toBe(1);
    expect(actionFor(w, s, p)?.kind).not.toBe("presents");
    // zweite Figur: leer
    const q = addPlayer(w, s, "zwei", "Ben", "#3498db");
    q.landing = 0;
    q.x = p.x;
    q.y = p.y;
    expect(actionFor(w, s, q)?.kind).not.toBe("presents");
  });

  it("Karte ab 5, Süßigkeit essen, Speichern/Laden, Schnappschuss, neues Jahr", () => {
    const { s, p } = setup();
    for (let k = 0; k < 4; k++) {
      besideTree(s, p, k);
      act(w, s, p);
    }
    expect(xmasOnMap(s, p)).toEqual([]);
    besideTree(s, p, 4);
    act(w, s, p);
    expect(xmasOnMap(s, p)).toHaveLength(19);
    p.needs = { ...p.needs, hunger: 50, fitness: 50 };
    const before = p.sweets;
    eatSweet(p);
    expect([p.sweets, p.needs.hunger, p.needs.fitness]).toEqual([before - 1, 60, 60]);
    const store = memory();
    save(store, 21, s, "me");
    const r = load(store)!;
    setSeason(r.world, r.state, 2026);
    expect(r.state.xmas!.trees).toEqual(s.xmas!.trees);
    expect(Object.keys(r.state.xmas!.opened)).toHaveLength(5);
    expect([r.state.players.me!.xmasFound, r.state.players.me!.sweets]).toEqual([5, p.sweets]);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.xmas!.trees).toEqual(s.xmas!.trees);
    expect(Object.keys(guest.xmas!.opened)).toHaveLength(5);
    // neues Jahr: neue Bäume, alle voll, Zähler beginnt neu, Süßigkeiten bleiben
    const sweets = p.sweets;
    setSeason(w, s, 2027);
    expect(Object.keys(s.xmas!.opened)).toHaveLength(0);
    besideTree(s, p, 0);
    act(w, s, p);
    expect(p.xmasFound).toBe(1);
    expect(p.sweets).toBeGreaterThan(sweets);
    // außerhalb der Zeit: keine Bäume
    setSeason(w, s, null);
    expect(s.xmas).toBeNull();
  });
});

describe("WL-AK-76: Schneemann und Spuren", () => {
  it("Schneemann nur in der Weihnachtszeit, 1 Holz, höchstens 3, schmilzt danach", () => {
    const off = setup(null);
    off.p.wood = 5;
    expect(build(w, off.s, off.p, "snowman")).toMatch(/nur in der Weihnachtszeit/);
    const { s, p } = setup();
    const spots: [number, number][] = [];
    for (let y = w.start.y - 20; y <= w.start.y + 20 && spots.length < 4; y += 2)
      for (let x = w.start.x - 20; x <= w.start.x + 20 && spots.length < 4; x += 3)
        if (free(w, s, x, y) && canBuildAt(w, s, x + 1, y)) spots.push([x, y]);
    for (const [x, y] of spots) {
      p.wood = 1;
      Object.assign(p, { x: x + 0.5, y: y + 0.5, fx: 1, fy: 0 });
      expect(build(w, s, p, "snowman")).toMatch(/Schneemann steht/);
    }
    expect(s.snowmen).toHaveLength(XMAS.snowmen);
    expect(s.snowmen[0]!.color).toBe("#e74c3c");
    const m = s.snowmen[2]!;
    expect(free(w, s, m.x, m.y)).toBe(false);
    const store = memory();
    save(store, 21, s, "me");
    expect(load(store)!.state.snowmen).toEqual(s.snowmen);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.snowmen).toEqual(s.snowmen);
    setSeason(w, s, null);
    expect(s.snowmen).toEqual([]);
  });

  it("Spuren: alle 0,7 Felder, nach 60 s weg, höchstens 400; Vögel ohne Spuren", () => {
    const tr = new Tracks();
    tr.step("a", 10, 10, 0, true);
    tr.step("a", 10.5, 10, 1, true);
    expect(tr.prints).toHaveLength(0);
    tr.step("a", 10.8, 10, 2, true);
    expect(tr.prints).toHaveLength(1);
    tr.step("a", 11.6, 10, 3, false);
    expect(tr.prints).toHaveLength(1);
    tr.prune(59);
    expect(tr.prints).toHaveLength(1);
    tr.prune(62);
    expect(tr.prints).toHaveLength(0);
    for (let k = 0; k < 600; k++) tr.step("b", 20 + k * 0.8, 20, 100, true);
    expect(tr.prints).toHaveLength(TRACKS.max);
    for (const id of ["buntspecht", "fledermaus", "zitronenfalter", "hai"])
      expect(NO_TRACKS.has(id)).toBe(true);
    expect(NO_TRACKS.has("reh")).toBe(false);
  });
});
