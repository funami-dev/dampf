import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import { xmasTreesFor } from "./season.ts";
import { EBENEZER, EB_ENOUGH, EB_LINES, pickLine } from "./ebenezer.ts";
import {
  addPlayer,
  createState,
  ebenezerAt,
  nearEbenezer,
  setSeason,
  stepWorld,
  talkEbenezer,
} from "./sim.ts";
import { T, generateWorld, idx, reachable, type World } from "./world.ts";

const SEEDS = [1, 7, 21, 42, 4242];
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
const worlds = new Map<number, World>();
const W = (seed: number) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = generateWorld(seed)));
  return w;
};
function setup(seed = 21, year: number | null = 2026) {
  const w = W(seed);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  setSeason(w, s, year);
  return { w, s, p };
}

describe("WL-AK-98: Ebenezer", () => {
  it("nur in der Weihnachtszeit, genau einer, an einer passenden Stelle", () => {
    expect(setup(21, null).s.xmas).toBeNull();
    for (const seed of SEEDS) {
      const { w, s } = setup(seed);
      const eb = s.xmas!.eb!;
      expect(eb).toBeTruthy();
      const i = idx(w, eb.x, eb.y);
      expect([T.GRASS, T.FOREST]).toContain(w.terrain[i]);
      expect(w.treeAt[i]).toBeFalsy();
      expect(reachable(w, true)[i]).toBeTruthy();
      expect(Math.hypot(eb.x - w.start.x, eb.y - w.start.y)).toBeGreaterThanOrEqual(EBENEZER.away);
      for (const t of s.xmas!.trees)
        expect(Math.hypot(t.x - eb.x, t.y - eb.y)).toBeGreaterThanOrEqual(EBENEZER.away);
      // Weihnachtsbäume bleiben gleich (aus Welt und Jahr)
      expect(s.xmas!.trees).toEqual(xmasTreesFor(w, 2026));
      // gleiches Jahr → gleiche Stelle, anderes Jahr → neu ausgewürfelt
      expect(setup(seed).s.xmas!.eb).toEqual(eb);
    }
  });

  it("schlendert höchstens 3 Felder um seine Stelle, nie ins Wasser", () => {
    for (const seed of SEEDS) {
      const { w, s } = setup(seed);
      const eb = s.xmas!.eb!;
      let moved = false;
      for (let t = 0; t < 600; t += 0.7) {
        s.total = t;
        const e = ebenezerAt(w, s)!;
        expect(Math.hypot(e.x - (eb.x + 0.5), e.y - (eb.y + 0.5))).toBeLessThanOrEqual(
          EBENEZER.roam + 0.01,
        );
        const i = idx(w, Math.floor(e.x), Math.floor(e.y));
        expect(w.terrain[i]).not.toBe(T.WATER);
        expect(w.terrain[i]).not.toBe(T.LAKE);
        if (e.moving) moved = true;
      }
      expect(moved).toBe(true);
    }
  });

  it("man kann nicht durch ihn hindurchlaufen", () => {
    const { w, s, p } = setup();
    s.total = 3; // er steht
    const e = ebenezerAt(w, s)!;
    p.x = e.x + 0.1;
    p.y = e.y;
    stepWorld(w, s, 0.05);
    const e2 = ebenezerAt(w, s)!;
    expect(Math.hypot(p.x - e2.x, p.y - e2.y)).toBeGreaterThan(0.5);
  });

  it("Antworten nie zweimal hintereinander gleich", () => {
    let last: number | undefined;
    for (let k = 0; k < 200; k++) {
      const n = pickLine(Math.random(), last);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(EB_LINES.length);
      expect(n).not.toBe(last);
      last = n;
    }
    const { w, s, p } = setup();
    s.total = 3;
    const e = ebenezerAt(w, s)!;
    p.x = e.x + 1;
    p.y = e.y;
    expect(nearEbenezer(w, s, p)).toBe(true);
    const a = talkEbenezer(w, s, p);
    s.total += 61;
    const pos = ebenezerAt(w, s)!;
    p.x = pos.x + 1;
    p.y = pos.y;
    const b = talkEbenezer(w, s, p);
    expect(a.gone || b.gone).toBe(false);
    expect(a.text).not.toBe(b.text);
    expect(EB_LINES.some((l) => a.text.includes(l))).toBe(true);
  });

  it("drittes Fragen in einer Minute: „Jetzt reicht's!“ und neue Stelle ≥ 6 Felder weiter", () => {
    const { w, s, p } = setup();
    const home = { ...s.xmas!.eb! };
    s.total = 3;
    const near = () => {
      const e = ebenezerAt(w, s)!;
      p.x = e.x + 1;
      p.y = e.y;
    };
    near();
    expect(talkEbenezer(w, s, p).gone).toBe(false);
    s.total += 1;
    near();
    expect(talkEbenezer(w, s, p).gone).toBe(false);
    s.total += 1;
    near();
    const r = talkEbenezer(w, s, p);
    expect(r.gone).toBe(true);
    expect(r.text).toContain(EB_ENOUGH);
    const now = s.xmas!.eb!;
    expect(Math.hypot(now.x - home.x, now.y - home.y)).toBeGreaterThanOrEqual(EBENEZER.moveMin);
    const i = idx(w, now.x, now.y);
    expect([T.GRASS, T.FOREST]).toContain(w.terrain[i]);
    // übersteht Speichern/Laden und geht im Schnappschuss an Gäste
    const store = memory();
    save(store, 21, s, "me");
    const loaded = load(store)!;
    setSeason(loaded.world, loaded.state, 2026);
    expect(loaded.state.xmas!.eb).toEqual(now);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.xmas!.eb).toEqual(now);
    // langsames Fragen (mehr als eine Minute auseinander) vertreibt ihn nicht
    const before = { ...now };
    for (let k = 0; k < 4; k++) {
      s.total += 31;
      near();
      expect(talkEbenezer(w, s, p).gone).toBe(false);
    }
    expect(s.xmas!.eb).toEqual(before);
  });
});
