import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  RING,
  RING_DIZZY,
  RING_GIFT,
  addPlayer,
  createState,
  ringLabel,
  stepWorld,
  toggleRing,
  visibleAnimals,
  type State,
} from "./sim.ts";
import { generateWorld } from "./world.ts";

const w = generateWorld(21);
function setup() {
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  return { s, p };
}
/** Zeit voranschreiten lassen, Figur bleibt satt und wach */
function run(s: State, sec: number, dt = 0.5) {
  const texts: string[] = [];
  for (let t = 0; t < sec - 1e-9; t += dt) {
    for (const q of Object.values(s.players)) q.needs = { ...q.needs, hunger: 100, rest: 100 };
    texts.push(...stepWorld(w, s, dt).map((e) => e.text));
  }
  return texts;
}

describe("WL-AK-68: Wichtelring", () => {
  it("Geschenk an der Höhle genau einmal, auch wenn man sie schon kannte", () => {
    const { s, p } = setup();
    p.burrowSeen = true; // Höhle vor dem Update gefunden
    p.radio = true; // ohne Inselkarten-Meldung (WL-AK-110)
    p.x = w.burrow.x + 2.5;
    p.y = w.burrow.y + 0.5;
    const first = stepWorld(w, s, 0.1).map((e) => e.text);
    expect(first).toEqual([RING_GIFT]);
    expect(p.ring).toBe(true);
    expect(stepWorld(w, s, 0.1).some((e) => e.text.includes("💍"))).toBe(false);
  });

  it("mit Ring fliehen Tiere nicht, ohne Ring schon; Entdecken geht weiter", () => {
    const { s, p } = setup();
    p.ring = true;
    s.total = 600 * 2 + 100; // Tag
    const a = s.animals.find((x) => x.kind !== "hai" && x.kind !== "einhorn")!;
    const place = () => {
      p.x = a.x + 1.5;
      p.y = a.y;
      a.fleeing = false;
      a.tx = a.x;
      a.ty = a.y;
    };
    toggleRing(s, p);
    place();
    stepWorld(w, s, 0.1);
    expect(a.fleeing).toBe(false);
    expect(visibleAnimals(s, p)).toContain(a);
    toggleRing(s, p);
    place();
    stepWorld(w, s, 0.1);
    expect(a.fleeing).toBe(true);
  });

  it("nach 60 s schwindelig, 5 Minuten gesperrt, danach volle Minute", () => {
    const { s, p } = setup();
    p.ring = true;
    expect(toggleRing(s, p)).toMatch(/angesteckt/);
    expect(ringLabel(p)).toBe("💍 1:00");
    const texts = run(s, RING.wear);
    expect(texts).toContain(RING_DIZZY);
    expect(p.ringOn).toBe(false);
    run(s, 10);
    expect(toggleRing(s, p)).toMatch(/schwindelig – warte noch 4:5\d/);
    expect(p.ringOn).toBe(false);
    run(s, RING.rest);
    expect(toggleRing(s, p)).toMatch(/angesteckt/);
    expect(ringLabel(p)).toBe("💍 1:00");
  });

  it("zwischendurch abnehmen spart die Zeit, 5 Minuten Pause füllen auf", () => {
    const { s, p } = setup();
    p.ring = true;
    toggleRing(s, p);
    run(s, 20);
    toggleRing(s, p);
    run(s, 30);
    toggleRing(s, p);
    expect(ringLabel(p)).toBe("💍 0:40");
    toggleRing(s, p);
    run(s, RING.rest);
    toggleRing(s, p);
    expect(ringLabel(p)).toBe("💍 1:00");
  });

  it("Schlafen nimmt den Ring ab; ohne Ring passiert nichts", () => {
    const { s, p } = setup();
    expect(toggleRing(s, p)).toMatch(/keinen Ring/);
    p.ring = true;
    toggleRing(s, p);
    p.sleeping = true;
    stepWorld(w, s, 0.1);
    expect(p.ringOn).toBe(false);
  });

  it("Speichern/Laden und Schnappschuss", () => {
    const { s, p } = setup();
    p.ring = true;
    toggleRing(s, p);
    run(s, 15);
    const data = new Map<string, string>();
    const store: Store = { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
    save(store, 21, s, "me");
    const q = load(store)!.state.players.me!;
    expect([q.ring, q.ringOn, Math.round(q.ringUsed)]).toEqual([true, false, 15]);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true);
    expect(guest.players.me!.ringOn).toBe(true);
  });
});
