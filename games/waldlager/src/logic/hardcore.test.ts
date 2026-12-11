import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  DOOM_DEAD,
  DOOM_SAFE,
  DOOM_WARN,
  HARDCORE,
  addPlayer,
  applySettings,
  createState,
  dayOfTotal,
  defaultSettings,
  doomCause,
  movePlayer,
  stepWorld,
  type GameEvent,
} from "./sim.ts";
import { generateWorld } from "./world.ts";
import { FULL } from "./needs.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
function setup(hardcore: boolean | undefined) {
  const w = generateWorld(21);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  if (hardcore !== undefined) applySettings(w, s, { hardcore });
  return { w, s, p };
}
function run(w: ReturnType<typeof generateWorld>, s: ReturnType<typeof createState>, sec: number) {
  const ev: GameEvent[] = [];
  for (let t = 0; t < sec; t += 0.5) ev.push(...stepWorld(w, s, 0.5));
  return ev;
}

describe("WL-AK-114: Hardcore", () => {
  it("Vorauswahl aus; aus bzw. alte Welt → nie tot", () => {
    expect(defaultSettings(null).hardcore).toBe(false);
    for (const set of [false, undefined]) {
      const { w, s, p } = setup(set);
      p.needs.hunger = 0;
      p.needs.thirst = 0;
      run(w, s, 2 * HARDCORE.grace);
      expect(p.dead ?? null).toBeNull();
      expect(p.doom ?? null).toBeNull();
    }
  });

  it("an: bei 0 Warnung mit Grund, Retten setzt den Countdown zurück", () => {
    const { w, s, p } = setup(true);
    p.needs.hunger = 0;
    const ev = run(w, s, 1);
    expect(ev.some((e) => e.player === "me" && e.text === DOOM_WARN.hunger)).toBe(true);
    expect(p.doom?.cause).toBe("hunger");
    run(w, s, 30);
    expect(p.doom!.left).toBeLessThan(HARDCORE.grace - 25);
    p.needs.hunger = 50;
    expect(run(w, s, 1).some((e) => e.text === DOOM_SAFE)).toBe(true);
    expect(p.doom).toBeNull();
    p.needs.hunger = 0;
    run(w, s, 1);
    expect(p.doom!.left).toBeGreaterThan(HARDCORE.grace - 1.5);
    expect(p.dead ?? null).toBeNull();
  });

  it("an: nach 60 s tot mit Grund und Tagen; die anderen bekommen Bescheid", () => {
    const { w, s, p } = setup(true);
    const q = addPlayer(w, s, "gast", "Ben", "#3498db");
    q.landing = 0;
    p.needs.thirst = 0;
    const ev = run(w, s, HARDCORE.grace + 2);
    expect(p.dead).toEqual({ cause: "thirst", days: dayOfTotal(s.total) + 1 });
    expect(q.dead ?? null).toBeNull();
    expect(
      ev.some((e) => e.player === "gast" && e.text.includes("Kim hat es nicht geschafft")),
    ).toBe(true);
    const x = p.x;
    movePlayer(w, s, p, { x: 1, y: 0, run: false }, 1);
    expect(p.x).toBe(x);
  });

  it("Grund: Hunger vor Durst vor Kälte; Kälte → erfrieren", () => {
    expect(doomCause({ ...FULL, warmth: 0 })).toBe("cold");
    expect(doomCause({ ...FULL, thirst: 0, warmth: 0 })).toBe("thirst");
    expect(doomCause({ ...FULL, hunger: 0, thirst: 0 })).toBe("hunger");
    expect(doomCause(FULL)).toBeNull();
    expect(DOOM_DEAD.cold).toBe("Du bist erfroren.");
  });

  it("übersteht Speichern/Laden und Schnappschuss; Tote haben keinen Spielstand", () => {
    const { w, s, p } = setup(true);
    p.needs.hunger = 0;
    run(w, s, 10);
    const st = memory();
    save(st, 21, s, "me");
    const r = load(st)!;
    expect(r.state.settings.hardcore).toBe(true);
    expect(r.state.players.me!.doom?.cause).toBe("hunger");
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    g.needs.hunger = 0;
    run(w, s, 1);
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.settings.hardcore).toBe(true);
    expect(gs.players.gast!.doom?.cause).toBe("hunger");
    run(w, s, HARDCORE.grace + 2);
    expect(p.dead).toBeTruthy();
    save(st, 21, s, "me");
    expect(load(st)).toBeNull();
    const snap2 = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    applySnap(gs, snap2, "gast", false, w);
    expect(gs.players.gast!.dead?.cause).toBe("hunger");
  });
});
