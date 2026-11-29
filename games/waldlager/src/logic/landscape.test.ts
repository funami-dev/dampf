import { describe, expect, it } from "vitest";
import { load, save, type Store } from "./save.ts";
import {
  CASTLE_FOUND,
  CASTLE_START,
  STONES_FOUND,
  act,
  actionFor,
  addPlayer,
  chestNear,
  createState,
  free,
  rocketMove,
  stepWorld,
} from "./sim.ts";
import { LANDSCAPE, T, generateWorld, idx, inside, reachable, terrainWalkable } from "./world.ts";

const SEEDS = [1, 21, 42, 7, 99];
const worlds = new Map(SEEDS.map((s) => [s, generateWorld(s)]));

describe("WL-AK-80: abwechslungsreiche Landschaft", () => {
  for (const seed of SEEDS)
    it(`Seed ${seed}: Wasserfälle, Palmen, Steinkreis und Burgruine`, () => {
      const w = worlds.get(seed)!;
      const s = createState(w);
      const reach = reachable(w, true);
      // Wasserfälle: höchstens 8, an steilen Hängen neben Wasser, weit auseinander
      expect(w.waterfalls.length).toBeLessThanOrEqual(LANDSCAPE.waterfalls);
      for (const [k, f] of w.waterfalls.entries()) {
        expect(w.height[idx(w, f.x, f.y)]).toBeGreaterThanOrEqual(LANDSCAPE.fallHeight);
        expect([T.WATER, T.LAKE]).toContain(w.terrain[idx(w, f.x + f.dx, f.y + f.dy)]);
        for (const o of w.waterfalls.slice(k + 1))
          expect(Math.hypot(o.x - f.x, o.y - f.y)).toBeGreaterThanOrEqual(LANDSCAPE.fallSpacing);
      }
      // Palmen: nur auf Sand nahe am Meer, hinten an der Baumliste (bisherige Bäume bleiben)
      const palms = w.trees.filter((t) => t.palm);
      expect(palms.length).toBeGreaterThan(5);
      const firstPalm = w.trees.findIndex((t) => t.palm);
      expect(w.trees.slice(firstPalm).every((t) => t.palm)).toBe(true);
      for (const t of palms) {
        expect(w.terrain[idx(w, t.x, t.y)]).toBe(T.SAND);
        let sea = false;
        for (let dy = -4; dy <= 4; dy++)
          for (let dx = -4; dx <= 4; dx++)
            if (inside(w, t.x + dx, t.y + dy) && w.terrain[idx(w, t.x + dx, t.y + dy)] === T.SEA)
              sea = true;
        expect(sea).toBe(true);
      }
      // alles bleibt erreichbar
      for (let i = 0; i < w.size * w.size; i++)
        if (terrainWalkable(w.terrain[i]!) && !w.treeAt[i]) expect(reach[i]).toBe(1);
      // Steinkreis: 8 Steine, Mitte frei und erreichbar, Steine nicht begehbar
      const sc = w.stoneCircle!;
      expect(sc.stones).toHaveLength(8);
      expect(free(w, s, sc.x, sc.y)).toBe(true);
      expect(reach[idx(w, sc.x, sc.y)]).toBe(1);
      for (const [x, y] of sc.stones) expect(free(w, s, x, y)).toBe(false);
      for (const p of [w.start, w.hut, w.burrow])
        expect(Math.hypot(p.x - sc.x, p.y - sc.y)).toBeGreaterThanOrEqual(LANDSCAPE.away);
      // Burgruine: Truhe erreichbar, Mauern nicht begehbar
      const c = w.castle!;
      expect(c).not.toBeNull();
      expect(free(w, s, c.chest.x, c.chest.y)).toBe(false);
      for (const [x, y] of c.walls) expect(free(w, s, x, y)).toBe(false);
      expect(
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(
          ([dx, dy]) =>
            free(w, s, c.chest.x + dx!, c.chest.y + dy!) &&
            reach[idx(w, c.chest.x + dx!, c.chest.y + dy!)],
        ),
      ).toBe(true);
      for (const p of [w.start, w.hut, w.burrow, sc])
        expect(Math.hypot(p.x - c.chest.x, p.y - c.chest.y)).toBeGreaterThanOrEqual(
          LANDSCAPE.away - 4,
        );
    });

  it("gleicher Seed → gleiche Landschaft", () => {
    const a = generateWorld(42);
    const b = generateWorld(42);
    expect([a.waterfalls, a.stoneCircle, a.castle]).toEqual([
      b.waterfalls,
      b.stoneCircle,
      b.castle,
    ]);
    expect(a.trees).toEqual(b.trees);
  });

  it("Palmen kann man fällen; Schatztruhe mit Dosen und Raketen; Meldungen einmal; gespeichert", () => {
    const w = worlds.get(21)!;
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
    p.landing = 0;
    // Palme fällen
    const k = w.trees.findIndex((t) => t.palm);
    const t = w.trees[k]!;
    const spot = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].find(([dx, dy]) => free(w, s, t.x + dx!, t.y + dy!))!;
    Object.assign(p, { x: t.x + spot[0]! + 0.5, y: t.y + spot[1]! + 0.5 });
    // erst die Kokosnuss schütteln (WL-AK-91), dann fällen
    expect(actionFor(w, s, p)?.kind).toBe("coconut");
    act(w, s, p);
    expect(actionFor(w, s, p)?.kind).toBe("chop");
    for (let i = 0; i < 4; i++) act(w, s, p);
    expect(s.stumps[k]).toBeDefined();
    // Schatztruhe
    const c = w.castle!;
    const st = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].find(([dx, dy]) => free(w, s, c.chest.x + dx!, c.chest.y + dy!))!;
    Object.assign(p, { x: c.chest.x + st[0]! + 0.5, y: c.chest.y + st[1]! + 0.5 });
    const ch = chestNear(w, s, p)!;
    expect(ch.where).toBe("castle");
    expect(ch.chest.cans).toBe(CASTLE_START.cans);
    expect(rocketMove(w, s, p, "take", 5)).toMatch(/5 Raketen/);
    expect([p.rockets, s.castleRockets]).toEqual([5, 0]);
    // Meldungen beim ersten Besuch
    const msgs = stepWorld(w, s, 0.1).map((e) => e.text);
    expect(msgs.some((m) => m.startsWith(CASTLE_FOUND))).toBe(true);
    expect(stepWorld(w, s, 0.1).some((e) => e.text.startsWith(CASTLE_FOUND))).toBe(false);
    Object.assign(p, { x: w.stoneCircle!.x + 0.5, y: w.stoneCircle!.y + 0.5 });
    expect(stepWorld(w, s, 0.1).map((e) => e.text)).toContain(STONES_FOUND);
    // gespeichert
    const data = new Map<string, string>();
    const store: Store = { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
    save(store, 21, s, "me");
    const r = load(store)!;
    expect([
      r.state.castleRockets,
      r.state.players.me!.castleSeen,
      r.state.players.me!.stonesSeen,
    ]).toEqual([0, true, true]);
  });
});
