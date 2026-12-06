import { describe, expect, it } from "vitest";
import { DAY } from "./daytime.ts";
import {
  act,
  actionFor,
  addPlayer,
  callKeeper,
  createState,
  free,
  ghostAt,
  ghostHappy,
  nearGhost,
  relicsOnGround,
  returnRelic,
  sendBasket,
  stepWorld,
  visibleAnimals,
  type Player,
  type State,
} from "./sim.ts";
import { T, generateWorld, idx, reachable, type World } from "./world.ts";
import { applySnap, parseHost, toSnap } from "./protocol.ts";
import { load, save } from "./save.ts";
import {
  BASKET_DONE,
  EXCUSES,
  GHOST_DAY,
  GHOST_DONE,
  GHOST_ITEMS,
  GHOST_STORY,
  LIGHTHOUSE,
  LIGHTHOUSE_FOUND,
  beamAngle,
  inBeam,
} from "./visitors.ts";

const SEEDS = [1, 7, 21, 42, 99, 1234, 4242];
const worlds = new Map<number, World>();
const W = (seed: number) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = generateWorld(seed)));
  return w;
};

/** Tageszeit festhalten: `at` Sekunden nach Tagesbeginn (100 = Tag, 500 = Nacht) */
function setTime(s: State, at: number) {
  s.total = Math.floor(s.total / DAY) * DAY + at;
}
function fed(s: State) {
  for (const q of Object.values(s.players))
    q.needs = { ...q.needs, hunger: 100, rest: 100, warmth: 100, fitness: 100 };
}
function player(w: World, s: State, id = "me"): Player {
  const p = addPlayer(w, s, id, "Kim", "#e74c3c");
  p.landing = 0;
  return p;
}
const memStore = () => {
  const m = new Map<string, string>();
  return { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => m.set(k, v) };
};

describe("WL-AK-93: Leuchtturm und Wärter", () => {
  it("genau einer auf Sand am Meer, mit Abständen, nicht begehbar", () => {
    for (const seed of SEEDS) {
      const w = W(seed);
      const lh = w.lighthouse;
      expect(lh, `seed ${seed}`).not.toBeNull();
      const { x, y } = lh!;
      expect(w.terrain[idx(w, x, y)]).toBe(T.SAND);
      const sea = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => w.terrain[idx(w, x + dx!, y + dy!)] === T.SEA);
      expect(sea).toBe(true);
      for (const o of [w.start, w.hut, w.burrow, w.stoneCircle, w.castle?.chest])
        if (o && o.x >= 0) expect(Math.hypot(o.x - x, o.y - y)).toBeGreaterThanOrEqual(30);
      const s = createState(w);
      expect(free(w, s, x, y)).toBe(false);
    }
  });

  it("schneidet keinen Weg ab: Nachbarn bleiben erreichbar", () => {
    for (const seed of SEEDS) {
      const w = W(seed);
      const reach = reachable(w, true);
      const { x, y } = w.lighthouse!;
      const s = createState(w);
      const around = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].filter(([dx, dy]) => free(w, s, x + dx!, y + dy!));
      expect(around.length).toBeGreaterThan(0);
      for (const [dx, dy] of around) expect(reach[idx(w, x + dx!, y + dy!)]).toBe(1);
    }
  });

  it("bestehende Bäume, Hütte, Höhle und Burg bleiben gleich", () => {
    const w = W(21);
    expect(w.trees.length).toBeGreaterThan(100);
    // Leuchtturm steht nie auf Baum, Hütte, Höhle oder Burg
    const { x, y } = w.lighthouse!;
    expect(w.treeAt[idx(w, x, y)]).toBe(0);
    expect([w.hut, w.burrow].some((o) => o.x === x && o.y === y)).toBe(false);
  });

  it("Meldung beim ersten Besuch, Rufen nur nah und nie zweimal dieselbe Ausrede", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const lh = w.lighthouse!;
    Object.assign(p, { x: lh.x + 10.5, y: lh.y + 0.5 });
    expect(callKeeper(w, s, p)).toBe("Der Wärter wohnt oben im Leuchtturm.");
    Object.assign(p, { x: lh.x + 1.5, y: lh.y + 0.5 });
    if (!free(w, s, lh.x + 1, lh.y)) Object.assign(p, { x: lh.x - 0.5 });
    fed(s);
    setTime(s, 100);
    p.radio = true; // ohne Inselkarten-Meldung (WL-AK-110)
    const t = stepWorld(w, s, 0.1).map((e) => e.text);
    expect(t).toContain(LIGHTHOUSE_FOUND);
    expect(EXCUSES.length).toBeGreaterThanOrEqual(12);
    let last = "";
    const seen = new Set<string>();
    for (let k = 0; k < 200; k++) {
      const e = callKeeper(w, s, p);
      expect(e).not.toBe(last);
      expect(e.startsWith("🗼 „")).toBe(true);
      last = e;
      seen.add(e);
    }
    expect(seen.size).toBe(EXCUSES.length);
  });

  it("Korb: eine Sache weg, nach 30 s ein Geschenk, einmal je Spieltag", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const lh = w.lighthouse!;
    Object.assign(p, { x: lh.x + 1.5, y: lh.y + 0.5, fish: 2, rockets: 0 });
    setTime(s, 100);
    expect(sendBasket(w, s, p, "apples")).toBe("Davon hast du nichts dabei.");
    expect(sendBasket(w, s, p, "fish")).toContain("hochgezogen");
    expect(p.fish).toBe(1);
    expect(sendBasket(w, s, p, "fish")).toContain("gerade oben");
    const before = p.rockets + p.cans + p.tea;
    p.battery = 100;
    let got: string[] = [];
    for (let k = 0; k < 29; k++) {
      fed(s);
      got.push(...stepWorld(w, s, 1).map((e) => e.text));
    }
    expect(got.some((x) => x.startsWith("🧺"))).toBe(false);
    for (let k = 0; k < 2; k++) {
      fed(s);
      got.push(...stepWorld(w, s, 1).map((e) => e.text));
    }
    got = got.filter((x) => x.startsWith("🧺"));
    expect(got).toHaveLength(1);
    expect(got[0]).toContain("Danke für den Fisch!");
    expect(p.rockets + p.cans + p.tea).toBe(before + 1);
    expect(p.basketAt).toBeNull();
    // heute kein zweiter Korb
    expect(sendBasket(w, s, p, "fish")).toBe(BASKET_DONE);
    // am nächsten Tag wieder
    s.total += DAY;
    expect(sendBasket(w, s, p, "fish")).toContain("hochgezogen");
  });

  it("Korb: volle Tasche → ein anderes Geschenk; alles voll → nichts", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const lh = w.lighthouse!;
    Object.assign(p, { x: lh.x + 1.5, y: lh.y + 0.5, wood: 3 });
    for (let day = 0; day < 8; day++) {
      Object.assign(p, { rockets: 10, cans: 20, battery: 100, tea: 0 });
      s.total += DAY;
      setTime(s, 100);
      sendBasket(w, s, p, "wood");
      s.total += LIGHTHOUSE.basket;
      fed(s);
      stepWorld(w, s, 0.1);
      expect(p.tea).toBe(1);
      p.wood = 3;
    }
    Object.assign(p, { rockets: 10, cans: 20, battery: 100, tea: 3 });
    s.total += DAY;
    setTime(s, 100);
    sendBasket(w, s, p, "wood");
    s.total += LIGHTHOUSE.basket;
    fed(s);
    const t = stepWorld(w, s, 0.1).map((e) => e.text);
    expect(t.find((x) => x.startsWith("🧺"))).toContain("schon voll");
  });

  it("Korb-Stand übersteht Speichern und Laden", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const lh = w.lighthouse!;
    Object.assign(p, { x: lh.x + 1.5, y: lh.y + 0.5, fish: 1 });
    setTime(s, 100);
    sendBasket(w, s, p, "fish");
    const st = memStore();
    save(st, w.seed, s, "me", w.size);
    const back = load(st)!;
    const q = back.state.players.me!;
    expect(q.basketAt).toBe(p.basketAt);
    expect(q.basketDay).toBe(p.basketDay);
    expect(q.basketKind).toBe("fish");
  });

  it("Lichtstrahl dreht sich und macht Tiere sichtbar, nur im Strahl", () => {
    const lh = { x: 10, y: 10 };
    expect(beamAngle(0)).toBe(0);
    expect(beamAngle(LIGHTHOUSE.beamPeriod / 4)).toBeCloseTo(Math.PI / 2);
    expect(inBeam(lh, 0, 18.5, 10.5)).toBe(true);
    expect(inBeam(lh, 0, 10.5, 18.5)).toBe(false);
    expect(inBeam(lh, LIGHTHOUSE.beamPeriod / 4, 10.5, 18.5)).toBe(true);
    expect(inBeam(lh, 0, 30.5, 10.5)).toBe(false);
    const w = W(21);
    const s = createState(w);
    const l = w.lighthouse!;
    setTime(s, 500);
    s.total -= s.total % LIGHTHOUSE.beamPeriod;
    s.animals = [{ kind: "fuchs", x: l.x + 8.5, y: l.y + 0.5, tx: 0, ty: 0, fleeing: false }];
    const viewer = { x: l.x + 8.5, y: l.y + 14.5 };
    expect(visibleAnimals(s, viewer, w)).toHaveLength(1);
    expect(visibleAnimals(s, viewer)).toHaveLength(0);
  });
});

describe("WL-AK-94: Schlossgespenst", () => {
  it("5 Sachen je Welt fest verteilt, mit Abständen, erreichbar", () => {
    for (const seed of SEEDS) {
      const w = W(seed);
      expect(w.relics).toHaveLength(GHOST_ITEMS.length);
      expect(generateWorld(seed).relics).toEqual(w.relics);
      const reach = reachable(w, true);
      for (const r of w.relics) {
        const t = w.terrain[idx(w, r.x, r.y)];
        expect([T.GRASS, T.FOREST, T.SAND]).toContain(t);
        expect(reach[idx(w, r.x, r.y)]).toBe(1);
        expect(w.treeAt[idx(w, r.x, r.y)]).toBe(0);
      }
      for (let a = 0; a < w.relics.length; a++)
        for (let b = a + 1; b < w.relics.length; b++)
          expect(
            Math.hypot(w.relics[a]!.x - w.relics[b]!.x, w.relics[a]!.y - w.relics[b]!.y),
          ).toBeGreaterThanOrEqual(5);
    }
  });

  it("Gespenst nur nachts; tagsüber einmal der Hinweis", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const c = w.castle!.chest;
    Object.assign(p, { x: c.x + 1.5, y: c.y + 0.5 });
    setTime(s, 100);
    expect(ghostAt(w, s)).toBeNull();
    expect(nearGhost(w, s, p)).toBe(false);
    const hints: string[] = [];
    for (let k = 0; k < 20; k++) {
      fed(s);
      setTime(s, 100 + k);
      hints.push(...stepWorld(w, s, 1).map((e) => e.text));
    }
    // beim ersten Besuch hängt der Hinweis an der Burg-Meldung, sonst eigene Meldung
    expect(hints.filter((x) => x.includes("Psst"))).toHaveLength(1);
    expect(hints.find((x) => x.includes("Psst"))).toMatch(/^🏰 Eine alte Burgruine!/);
    p.ghostHintDay = -1;
    fed(s);
    expect(stepWorld(w, s, 1).map((e) => e.text)).toContain(GHOST_DAY);
    setTime(s, 500);
    expect(ghostAt(w, s)).not.toBeNull();
    expect(nearGhost(w, s, p)).toBe(true);
  });

  it("aufheben, zurückgeben, Geschichte der Reihe nach, Krone nach allen 5", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    const c = w.castle!.chest;
    expect(relicsOnGround(w, s)).toEqual([0, 1, 2, 3, 4]);
    // aufheben über die Aktion
    for (const [k, r] of w.relics.entries()) {
      Object.assign(p, { x: r.x + 0.5, y: r.y + 0.5 });
      fed(s);
      setTime(s, 100);
      expect(actionFor(w, s, p)?.kind).toBe("relic");
      expect(act(w, s, p)).toContain(GHOST_ITEMS[k]!.name);
    }
    expect(relicsOnGround(w, s)).toEqual([]);
    expect(p.relics).toEqual([0, 1, 2, 3, 4]);
    Object.assign(p, { x: c.x + 1.5, y: c.y + 0.5, rockets: 0 });
    setTime(s, 100);
    expect(returnRelic(w, s, p)).toContain("nur nachts");
    setTime(s, 500);
    for (let k = 0; k < 5; k++) {
      const t = returnRelic(w, s, p);
      expect(t).toContain(GHOST_STORY[k]!.slice(0, 20));
      expect(p.rockets).toBe(k + 1);
    }
    expect(ghostHappy(s)).toBe(true);
    expect(s.ghostBack).toEqual([0, 1, 2, 3, 4]);
    expect(returnRelic(w, s, p)).toBe(GHOST_DONE);
  });

  it("Mitspieler: eingesteckte Sache fehlt allen, geht jemand, liegt sie wieder da", () => {
    const w = W(21);
    const s = createState(w);
    player(w, s);
    const q = player(w, s, "gast");
    q.relics = [2];
    expect(relicsOnGround(w, s)).toEqual([0, 1, 3, 4]);
    delete s.players.gast;
    expect(relicsOnGround(w, s)).toEqual([0, 1, 2, 3, 4]);
  });

  it("übersteht Speichern und Laden und kommt im Schnappschuss bei Gästen an", () => {
    const w = W(21);
    const s = createState(w);
    const p = player(w, s);
    p.relics = [3];
    s.ghostBack = [0, 1];
    const st = memStore();
    save(st, w.seed, s, "me", w.size);
    const back = load(st)!;
    expect(back.state.ghostBack).toEqual([0, 1]);
    expect(back.state.players.me!.relics).toEqual([3]);
    // Schnappschuss
    const snap = parseHost(JSON.parse(JSON.stringify(toSnap(w, s, [p]))));
    expect(snap).not.toBeNull();
    const g = createState(w);
    applySnap(g, snap as never, "gast", true, w);
    expect(g.ghostBack).toEqual([0, 1]);
    expect(g.players.me!.relics).toEqual([3]);
    expect(relicsOnGround(w, g)).toEqual([2, 4]);
    // kaputte Daten werden abgelehnt
    const bad = JSON.parse(JSON.stringify(toSnap(w, s, [p])));
    bad.ghostBack = [0, 0];
    expect(parseHost(bad)).toBeNull();
  });
});
