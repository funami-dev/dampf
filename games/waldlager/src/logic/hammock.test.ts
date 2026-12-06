import { describe, expect, it } from "vitest";
import { load, save, type Store } from "./save.ts";
import { applySnap, parseGuest, toSnap } from "./protocol.ts";
import {
  HAMMOCK_FELL,
  act,
  actionFor,
  addPlayer,
  canEscape,
  createState,
  free,
  hangSpot,
  nearOwnHammock,
  setSeason,
  stepWorld,
  unhang,
  wakeUp,
  type Player,
  type State,
} from "./sim.ts";
import { generateWorld, type World } from "./world.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};

/** Felder zwischen zwei Bäumen, sortiert nach Nähe zum Start */
function spots(w: World, s: State) {
  const out: { x: number; y: number; axis: "x" | "y" }[] = [];
  for (let y = 1; y < w.size - 1; y++)
    for (let x = 1; x < w.size - 1; x++) {
      const h = hangSpot(w, s, { x: x + 0.5, y: y + 0.5 });
      if (h) out.push({ x, y, axis: h.axis });
    }
  return out;
}

/** an den Platz stellen, Blick in die Lücke */
function stand(p: Player, sp: { x: number; y: number; axis: "x" | "y" }) {
  Object.assign(p, {
    x: sp.x + 0.5,
    y: sp.y + 0.5,
    fx: sp.axis === "x" ? 0 : 1,
    fy: sp.axis === "x" ? 1 : 0,
  });
}

function setup() {
  const w = generateWorld(42);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Lea", "#3498db");
  p.landing = 0;
  const all = spots(w, s);
  return { w, s, p, all };
}

describe("WL-AK-103: Tarp und Hängematte", () => {
  it("nur zwischen zwei stehenden, gegenüberliegenden Bäumen", () => {
    const { w, s, all } = setup();
    expect(all.length).toBeGreaterThan(5);
    for (const sp of all.slice(0, 20)) {
      const h = hangSpot(w, s, { x: sp.x + 0.5, y: sp.y + 0.5 })!;
      const [ta, tb] = [w.trees[h.a]!, w.trees[h.b]!];
      // beide Bäume direkt daneben, auf gegenüberliegenden Seiten
      expect(Math.abs(ta.x - sp.x) + Math.abs(ta.y - sp.y)).toBe(1);
      expect([ta.x + tb.x, ta.y + tb.y]).toEqual([2 * sp.x, 2 * sp.y]);
    }
    // ein gefällter Baum → kein Platz mehr
    const sp = all[0]!;
    const h = hangSpot(w, s, { x: sp.x + 0.5, y: sp.y + 0.5 })!;
    s.stumps[h.a] = s.total + 999;
    expect(hangSpot(w, s, { x: sp.x + 0.5, y: sp.y + 0.5 })).toBeNull();
  });

  it("aufhängen: nicht begehbar, eine je Figur, Schlafen erholt wie im Zelt", () => {
    const { w, s, p, all } = setup();
    const [a, b] = [all[0]!, all.find((x) => Math.hypot(x.x - all[0]!.x, x.y - all[0]!.y) > 3)!];
    stand(p, a);
    expect(actionFor(w, s, p)?.label).toBe("🪢 Hängematte aufhängen");
    expect(act(w, s, p)).toMatch(/Hängematte hängt/);
    expect(p.hammock).toMatchObject({ x: a.x, y: a.y });
    expect(free(w, s, a.x, a.y)).toBe(false);
    // die Figur steht daneben
    expect([Math.floor(p.x), Math.floor(p.y)]).not.toEqual([a.x, a.y]);
    expect(nearOwnHammock(p)).toBe(true);
    expect(actionFor(w, s, p)?.kind).toBe("hammock");
    expect(actionFor(w, s, p)?.label).toBe("In der Hängematte schlafen");
    p.needs.rest = 20;
    p.needs.warmth = 20;
    act(w, s, p);
    expect(p.sleeping).toBe(true);
    stepWorld(w, s, 5);
    expect(p.needs.rest).toBeGreaterThan(30);
    expect(p.needs.warmth).toBeGreaterThan(20);
    p.sleeping = false;
    // zweiter Platz: die alte Hängematte wird abgenommen
    stand(p, b);
    act(w, s, p);
    expect(p.hammock).toMatchObject({ x: b.x, y: b.y });
    expect(free(w, s, a.x, a.y)).toBe(true);
  });

  it("Blick auf einen Baum: Holzhacken geht vor Aufhängen", () => {
    const { w, s, p, all } = setup();
    for (const sp of all) {
      // seitlich (quer zur Lücke) steht ein dritter Baum
      const [dx, dy] = sp.axis === "x" ? [0, 1] : [1, 0];
      for (const sg of [1, -1]) {
        const t = w.treeAt[(sp.y + dy * sg) * w.size + sp.x + dx * sg];
        if (!t) continue;
        Object.assign(p, { x: sp.x + 0.5, y: sp.y + 0.5, fx: dx * sg, fy: dy * sg });
        expect(actionFor(w, s, p)?.kind).toBe("chop");
        return;
      }
    }
    throw new Error("kein Platz mit drittem Baum");
  });

  it("Blick auf einen Weihnachtsbaum: Geschenke öffnen geht vor Aufhängen", () => {
    const { w, s, p, all } = setup();
    setSeason(w, s, 2026);
    const sp = all[0]!;
    stand(p, sp);
    const ahead = { x: sp.x + (sp.axis === "x" ? 0 : 1), y: sp.y + (sp.axis === "x" ? 1 : 0) };
    s.xmas!.trees.push({ ...s.xmas!.trees[0]!, x: ahead.x, y: ahead.y });
    expect(actionFor(w, s, p)?.kind).toBe("presents");
  });

  it("Aufwachen nach Müdigkeit: Zelt → Hängematte → Start", () => {
    const { w, s, p, all } = setup();
    const a = all[0]!;
    stand(p, a);
    act(w, s, p);
    p.x = p.home.x + 30.5;
    p.y = p.home.y + 0.5;
    p.needs.rest = 0;
    stepWorld(w, s, 0.1);
    expect(Math.hypot(p.x - (a.x + 0.5), p.y - (a.y + 0.5))).toBeLessThan(3);
    // mit Zelt gewinnt das Zelt
    p.tent = { x: p.home.x + 2, y: p.home.y };
    p.x += 20;
    p.needs.rest = 0;
    stepWorld(w, s, 0.1);
    expect(Math.hypot(p.x - (p.tent.x + 0.5), p.y - (p.tent.y + 0.5))).toBeLessThan(3);
  });

  it("Baum gefällt → Hängematte fällt herunter, Meldung; Abnehmen", () => {
    const { w, s, p, all } = setup();
    stand(p, all[0]!);
    act(w, s, p);
    s.stumps[p.hammock!.b] = s.total + 999;
    const ev = stepWorld(w, s, 0.1);
    expect(p.hammock).toBeNull();
    expect(ev.some((e) => e.player === "me" && e.text === HAMMOCK_FELL)).toBe(true);
    stand(p, all[1]!);
    act(w, s, p);
    expect(p.hammock).not.toBeNull();
    expect(unhang(p)).toMatch(/wieder in der Tasche/);
    expect(p.hammock).toBeNull();
  });

  it("Speichern/Laden und Schnappschuss", () => {
    const { w, s, p, all } = setup();
    stand(p, all[0]!);
    act(w, s, p);
    const h = { ...p.hammock! };
    const store = memory();
    save(store, 42, s, "me");
    const r = load(store)!;
    expect(r.state.players.me!.hammock).toEqual(h);
    expect(free(r.world, r.state, h.x, h.y)).toBe(false);
    const g = addPlayer(w, s, "gast", "Ben", "#e74c3c");
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.players.me!.hammock).toEqual(h);
    expect(parseGuest({ v: 1, k: "unhang" })).toEqual({ v: 1, k: "unhang" });
  });
});

describe("WL-AK-109: Hängematte ohne Festhängen", () => {
  const cell = (p: Player) => ({ x: Math.floor(p.x), y: Math.floor(p.y) });
  it("nach Aufhängen und Aufstehen: direkt daneben (nicht schräg) und mit Weg nach draußen", () => {
    const { w, all } = setup();
    for (const sp of all.slice(0, 80)) {
      const s = createState(w);
      const p = addPlayer(w, s, "me", "Lea", "#3498db");
      p.landing = 0;
      stand(p, sp);
      if (actionFor(w, s, p)?.kind !== "hang") continue;
      act(w, s, p);
      for (const phase of ["hang", "wake"]) {
        const c = cell(p);
        // zu Fuß kommt man nur quer zur Lücke heran; ist dort alles zu, gilt nur „Weg nach draußen“
        const side = (
          sp.axis === "x"
            ? [
                [0, 1],
                [0, -1],
              ]
            : [
                [1, 0],
                [-1, 0],
              ]
        ).some(([dx, dy]) => canEscape(w, s, sp.x + dx!, sp.y + dy!));
        if (side) expect(Math.abs(c.x - sp.x) + Math.abs(c.y - sp.y), phase).toBe(1);
        expect(canEscape(w, s, c.x, c.y), phase).toBe(true);
        if (phase === "hang") {
          p.needs.rest = 20;
          expect(actionFor(w, s, p)?.kind).toBe("hammock");
          act(w, s, p);
          expect(p.sleeping).toBe(true);
          wakeUp(w, s, p);
          expect(p.sleeping).toBe(false);
        }
      }
    }
  });

  it("eingeschlossen gespeicherte Figur kommt beim Laden frei", () => {
    const { w, s, p } = setup();
    // ein Feld finden, das rundum zu ist (z. B. zwischen Bäumen)
    let stuck: { x: number; y: number } | null = null;
    for (let y = 2; y < w.size - 2 && !stuck; y++)
      for (let x = 2; x < w.size - 2 && !stuck; x++)
        if (free(w, s, x, y) && !canEscape(w, s, x, y)) stuck = { x, y };
    expect(stuck).not.toBeNull();
    Object.assign(p, { x: stuck!.x + 0.5, y: stuck!.y + 0.5 });
    const store = memory();
    save(store, 42, s, "me");
    const q = load(store)!;
    const me = q.state.players.me!;
    expect(canEscape(q.world, q.state, Math.floor(me.x), Math.floor(me.y))).toBe(true);
    expect(Math.hypot(me.x - p.x, me.y - p.y)).toBeLessThan(15);
  });
});
