import { describe, expect, it } from "vitest";
import { DAY } from "./daytime.ts";
import { SCENT, addPlayer, createState, stepWorld, type State } from "./sim.ts";
import { directionName, generateWorld } from "./world.ts";

const w = generateWorld(21);
function run(s: State, sec: number) {
  const t: string[] = [];
  for (let k = 0; k < sec; k++) {
    for (const q of Object.values(s.players))
      q.needs = { ...q.needs, hunger: 100, rest: 100, warmth: 100 };
    // Tag festhalten
    s.total = Math.floor(s.total / DAY) * DAY + 100;
    t.push(...stepWorld(w, s, 1).map((e) => e.text));
  }
  return t.filter((x) => x.startsWith("🍵 Es riecht"));
}

describe("WL-AK-92: Duft-Hinweis zur Hügelhöhle", () => {
  it("weit weg und tagsüber etwa alle 2 Minuten, mit Richtung", () => {
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
    p.landing = 0;
    Object.assign(p, { x: w.burrow.x + 40.5, y: w.burrow.y + 0.5, burrowSeen: true });
    p.burrowSeen = false;
    const t = run(s, 1200);
    expect(t.length).toBeGreaterThanOrEqual(4);
    expect(t.length).toBeLessThanOrEqual(20);
    expect(t[0]).toContain(directionName(-40, 0));
    expect(SCENT.minDist).toBe(15);
  });

  it("nah, nachts oder nach dem Fund nie", () => {
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
    p.landing = 0;
    Object.assign(p, { x: w.burrow.x + 10.5, y: w.burrow.y + 0.5 });
    expect(run(s, 600)).toHaveLength(0);
    Object.assign(p, { x: w.burrow.x + 40.5, y: w.burrow.y + 0.5, burrowSeen: true });
    expect(run(s, 600)).toHaveLength(0);
    p.burrowSeen = false;
    // nachts
    let night = 0;
    for (let k = 0; k < 600; k++) {
      s.total = Math.floor(s.total / DAY) * DAY + 500;
      p.needs = { ...p.needs, hunger: 100, rest: 100, warmth: 100 };
      night += stepWorld(w, s, 1).filter((e) => e.text.startsWith("🍵 Es riecht")).length;
    }
    expect(night).toBe(0);
  });
});
