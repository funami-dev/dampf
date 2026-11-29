import { describe, expect, it } from "vitest";
import { DAY } from "./daytime.ts";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  COCONUTS,
  ITEM_KINDS,
  act,
  actionFor,
  addPlayer,
  chestMove,
  createState,
  eat,
  free,
  giveFood,
  hasCoconuts,
  stepWorld,
} from "./sim.ts";
import { generateWorld } from "./world.ts";

const w = generateWorld(21);
function setup() {
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  const k = w.trees.findIndex(
    (t, i) =>
      t.palm &&
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => free(w, s, w.trees[i]!.x + dx!, w.trees[i]!.y + dy!)),
  );
  const t = w.trees[k]!;
  const [dx, dy] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].find(([dx, dy]) => free(w, s, t.x + dx!, t.y + dy!))!;
  Object.assign(p, { x: t.x + dx! + 0.5, y: t.y + dy! + 0.5 });
  s.mushrooms = [];
  return { s, p, k };
}

describe("WL-AK-91: Kokosnüsse", () => {
  it("schütteln gibt 1, danach hacken, nach einem halben Tag wieder", () => {
    const { s, p, k } = setup();
    expect(hasCoconuts(w, s, k)).toBe(true);
    expect(actionFor(w, s, p)?.label).toBe("🥥 Kokosnuss schütteln");
    expect(act(w, s, p)).toBe("🥥 +1 Kokosnuss");
    expect(p.coconuts).toBe(1);
    expect(actionFor(w, s, p)?.kind).toBe("chop");
    s.total += COCONUTS.regrow + 1;
    stepWorld(w, s, 0.1);
    expect(hasCoconuts(w, s, k)).toBe(true);
    expect(COCONUTS.regrow).toBe(DAY / 2);
    p.coconuts = 20;
    expect(act(w, s, p)).toMatch(/Taschen sind voll/);
  });

  it("Essen: Hunger +25; Truhe, Geben, Speichern und Gäste", () => {
    const { s, p } = setup();
    p.coconuts = 3;
    p.needs = { ...p.needs, hunger: 50 };
    eat(p, "coconuts");
    expect([p.coconuts, p.needs.hunger]).toEqual([2, 75]);
    expect(ITEM_KINDS).toContain("coconuts");
    // Hütten-Truhe
    Object.assign(p, { x: w.hut.x + 1.5, y: w.hut.y + 0.5 });
    if (free(w, s, w.hut.x + 1, w.hut.y)) {
      chestMove(w, s, p, "coconuts", "put");
      expect(s.hutChest.coconuts).toBe(1);
    }
    // einem Mitspieler geben
    const q = addPlayer(w, s, "zwei", "Ben", "#3498db");
    Object.assign(q, { landing: 0, x: p.x + 0.5, y: p.y });
    const before = p.coconuts;
    giveFood(s, p, "coconuts");
    expect([p.coconuts, q.coconuts]).toEqual([before - 1, 1]);
    const data = new Map<string, string>();
    const store: Store = { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
    save(store, 21, s, "me");
    expect(load(store)!.state.players.me!.coconuts).toBe(p.coconuts);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.players.zwei!.coconuts).toBe(1);
  });
});
