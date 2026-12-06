import { describe, expect, it } from "vitest";
import { DAY } from "./daytime.ts";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  FIREFLIES_GONE,
  LANTERN,
  SWARM,
  TEA,
  WISHES,
  WISH_THANKS,
  act,
  actionFor,
  addPlayer,
  build,
  canBuildAt,
  createState,
  drinkTea,
  free,
  giveWish,
  stepWorld,
  swarmLeft,
  wishFor,
  type Player,
  type State,
} from "./sim.ts";
import { FIREFLIES, T, generateWorld, idx } from "./world.ts";

const w = generateWorld(21);
function setup() {
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  p.ring = true; // kein Ring-Geschenk dazwischen
  p.burrowSeen = true;
  return { s, p };
}
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
function atBurrow(p: Player) {
  p.x = w.burrow.x + 1.5;
  p.y = w.burrow.y + 0.5;
}
const fill = (p: Player) =>
  Object.assign(p, { mushrooms: 9, berries: 9, apples: 9, fish: 9, wood: 9, cans: 9 });
const night = (s: State) => (s.total = Math.floor(s.total / DAY) * DAY + 450);

describe("WL-AK-70: Aufträge vom Hügel-Wichtel", () => {
  it("Wunsch, Schenken nur mit genug Sachen, Tee als Belohnung", () => {
    const { s, p } = setup();
    p.x = w.burrow.x + 20;
    expect(giveWish(w, s, p)).toMatch(/Hügelhöhle/);
    atBurrow(p);
    const wish = wishFor(s, p)!;
    expect(WISHES.some((x) => x.kind === wish.kind && x.n === wish.n)).toBe(true);
    expect(giveWish(w, s, p)).toMatch(/brauchst/);
    expect(p.tea).toBe(0);
    fill(p);
    giveWish(w, s, p);
    expect(p[wish.kind]).toBe(9 - wish.n);
    expect(p.tea).toBe(2);
    // gleicher Tag: kein neuer Wunsch
    expect(wishFor(s, p)).toBeNull();
    expect(giveWish(w, s, p)).toBe(WISH_THANKS);
    // nächster Tag: neuer, anderer Wunsch, 1 Tee, höchstens 3
    for (let k = 0; k < 4; k++) {
      s.day++;
      const next = wishFor(s, p)!;
      expect(next.kind).not.toBe(p.wishLast);
      fill(p);
      giveWish(w, s, p);
    }
    expect(p.tea).toBe(TEA.max);
    expect(p.wishesDone).toBe(5);
  });

  it("Tee: Wärme +40, Müdigkeit +15, Hunger +5, Durst +30 (WL-AK-102), höchstens voll", () => {
    const { p } = setup();
    p.tea = 2;
    p.needs = { hunger: 50, thirst: 50, rest: 50, fitness: 50, warmth: 20 };
    drinkTea(p);
    expect(p.needs).toEqual({ hunger: 55, thirst: 80, rest: 65, fitness: 50, warmth: 60 });
    p.needs = { hunger: 99, thirst: 99, rest: 99, fitness: 50, warmth: 99 };
    drinkTea(p);
    expect(p.needs).toEqual({ hunger: 100, thirst: 100, rest: 100, fitness: 50, warmth: 100 });
    expect(p.tea).toBe(0);
    expect(drinkTea(p)).toMatch(/keinen Tee/);
  });

  it("Speichern/Laden und Schnappschuss", () => {
    const { s, p } = setup();
    atBurrow(p);
    fill(p);
    giveWish(w, s, p);
    s.day++;
    const wish = wishFor(s, p)!;
    const store = memory();
    save(store, 21, s, "me");
    const q = load(store)!.state.players.me!;
    expect([q.tea, q.wish, q.wishesDone, q.wishLast]).toEqual([2, wish, 1, p.wishLast]);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true);
    expect([guest.players.me!.tea, guest.players.me!.wish]).toEqual([2, wish]);
  });
});

describe("WL-AK-71: Glühwürmchen und Laternen", () => {
  it("30–50 Schwärme im Wald, gleich je Seed", () => {
    for (const seed of [1, 21, 42]) {
      const a = generateWorld(seed);
      expect(a.fireflies.length).toBeGreaterThanOrEqual(FIREFLIES.min);
      expect(a.fireflies.length).toBeLessThanOrEqual(FIREFLIES.max);
      for (const f of a.fireflies) {
        expect(a.terrain[idx(a, f.x, f.y)]).toBe(T.FOREST);
        expect(a.treeAt[idx(a, f.x, f.y)]).toBe(0);
      }
      expect(generateWorld(seed).fireflies).toEqual(a.fireflies);
    }
  });

  it("nachts fangen, tagsüber nicht; leer bis zur nächsten Nacht; am Morgen weg", () => {
    const { s, p } = setup();
    const f = w.fireflies[0]!;
    p.x = f.x + 0.5;
    p.y = f.y + 0.5;
    s.total = Math.floor(s.total / DAY) * DAY + DAY + 100; // Tag
    expect(actionFor(w, s, p)?.kind).not.toBe("catch");
    night(s);
    expect(actionFor(w, s, p)?.kind).toBe("catch");
    for (let k = 0; k < SWARM.size; k++) act(w, s, p);
    expect(p.fireflies).toBe(SWARM.size);
    expect(swarmLeft(s, 0)).toBe(0);
    expect(actionFor(w, s, p)?.kind).not.toBe("catch");
    // Morgen
    s.total = (Math.floor(s.total / DAY) + 1) * DAY - 0.1;
    const texts = stepWorld(w, s, 0.2).map((e) => e.text);
    expect(texts).toContain(FIREFLIES_GONE);
    expect(p.fireflies).toBe(0);
    expect(swarmLeft(s, 0)).toBe(SWARM.size);
  });

  it("höchstens 10 in der Tasche", () => {
    const { s, p } = setup();
    night(s);
    p.fireflies = SWARM.pocket;
    const f = w.fireflies[0]!;
    p.x = f.x + 0.5;
    p.y = f.y + 0.5;
    expect(actionFor(w, s, p)?.kind).not.toBe("catch");
  });

  it("Laterne: Kosten, freies Feld, blockiert, höchstens 5, gespeichert", () => {
    const { s, p } = setup();
    expect(build(w, s, p, "lantern")).toMatch(/brauchst/);
    const spots: [number, number][] = [];
    for (let y = w.start.y - 20; y <= w.start.y + 20 && spots.length < 6; y += 2)
      for (let x = w.start.x - 20; x <= w.start.x + 20 && spots.length < 6; x += 3)
        if (free(w, s, x, y) && canBuildAt(w, s, x + 1, y)) spots.push([x, y]);
    expect(spots.length).toBe(6);
    const placed: [number, number][] = [];
    for (const [x, y] of spots) {
      p.wood = LANTERN.wood;
      p.fireflies = LANTERN.fireflies;
      p.x = x + 0.5;
      p.y = y + 0.5;
      p.fx = 1;
      p.fy = 0;
      const msg = build(w, s, p, "lantern");
      if (/leuchtet/.test(msg)) placed.push([x + 1, y]);
    }
    expect(placed.length).toBeGreaterThanOrEqual(6);
    expect(s.lanterns).toHaveLength(LANTERN.max);
    expect(s.lanterns.some((l) => l.x === placed[0]![0] && l.y === placed[0]![1])).toBe(false);
    const last = s.lanterns[s.lanterns.length - 1]!;
    expect(free(w, s, last.x, last.y)).toBe(false);
    expect([p.wood, p.fireflies]).toEqual([0, 0]);
    const store = memory();
    save(store, 21, s, "me");
    expect(load(store)!.state.lanterns).toEqual(s.lanterns);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true);
    expect(guest.lanterns).toEqual(s.lanterns);
  });
});
