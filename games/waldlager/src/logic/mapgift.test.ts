import { describe, expect, it } from "vitest";
import { load, save, type Store } from "./save.ts";
import { applySnap, toSnap } from "./protocol.ts";
import {
  MAP_FROM_BURROW,
  MAP_FROM_LIGHTHOUSE,
  addPlayer,
  createState,
  hasMap,
  stepWorld,
  type Player,
} from "./sim.ts";
import { generateWorld } from "./world.ts";
import { LIGHTHOUSE } from "./visitors.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};

function setup() {
  const w = generateWorld(42);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Lea", "#3498db");
  p.landing = 0;
  return { w, s, p };
}
const near = (p: Player, o: { x: number; y: number }) =>
  Object.assign(p, { x: o.x + 1.5, y: o.y + 0.5 });
const texts = (ev: { player: string; text: string }[]) => ev.map((e) => e.text).join(" | ");

describe("WL-AK-110: Inselkarte als Geschenk", () => {
  it("Leuchtturm: beim ersten Herankommen, einmal, Korb des Tages bleibt frei", () => {
    const { w, s, p } = setup();
    expect(hasMap(p)).toBe(false);
    near(p, w.lighthouse!);
    expect(
      Math.hypot(w.lighthouse!.x + 0.5 - p.x, w.lighthouse!.y + 0.5 - p.y),
    ).toBeLessThanOrEqual(LIGHTHOUSE.see);
    expect(texts(stepWorld(w, s, 0.1))).toContain(MAP_FROM_LIGHTHOUSE);
    expect(p.islandMap).toBe(true);
    expect(hasMap(p)).toBe(true);
    expect(p.radio).toBe(false);
    expect(p.basketDay).toBe(-1);
    expect(texts(stepWorld(w, s, 0.1))).not.toContain(MAP_FROM_LIGHTHOUSE);
  });

  it("Hügelhöhle: zusammen mit Fund und Ring; mit Funkgerät keine Karte", () => {
    const { w, s, p } = setup();
    near(p, w.burrow!);
    const t = texts(stepWorld(w, s, 0.1));
    expect(t).toContain(MAP_FROM_BURROW);
    expect(t).toMatch(/Hügelhöhle gefunden/);
    const b = setup();
    b.p.radio = true;
    near(b.p, b.w.burrow!);
    expect(texts(stepWorld(b.w, b.s, 0.1))).not.toContain("Inselkarte");
    expect(b.p.islandMap).toBe(false);
    // schon eine Inselkarte → am Leuchtturm keine zweite
    near(p, w.lighthouse!);
    expect(texts(stepWorld(w, s, 0.1))).not.toContain("Inselkarte");
  });

  it("Speichern/Laden und Schnappschuss; ältere Stände ohne Karte", () => {
    const { w, s, p } = setup();
    p.islandMap = true;
    const store = memory();
    save(store, 42, s, "me");
    expect(load(store)!.state.players.me!.islandMap).toBe(true);
    const g = addPlayer(w, s, "gast", "Ben", "#e74c3c");
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.players.me!.islandMap).toBe(true);
    for (const q of snap.players) delete q.islandMap;
    const gs2 = createState(w);
    applySnap(gs2, snap, "gast", true, w);
    expect(gs2.players.me!.islandMap).toBe(false);
  });
});
