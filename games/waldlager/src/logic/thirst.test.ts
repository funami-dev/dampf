import { describe, expect, it } from "vitest";
import { FULL, speedFactor, stepNeeds } from "./needs.ts";
import { KEY, load, save, type Store } from "./save.ts";
import { applySnap, parseGuest, toSnap } from "./protocol.ts";
import {
  FLASK,
  FLASK_EMPTY,
  SALT_WATER,
  THIRSTY,
  act,
  actionFor,
  addPlayer,
  createState,
  drinkSip,
  drinkTea,
  free,
  stepWorld,
  type Player,
  type State,
} from "./sim.ts";
import { T, generateWorld, idx, isFreshWater, type World } from "./world.ts";

const idle = { night: false, running: false, moving: false, sleeping: false, atFire: false };
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};

/** freies Ufer-Feld mit Blick aufs Wasser der gewünschten Art */
function shore(w: World, s: State, p: Player, sea: boolean) {
  for (let y = 1; y < w.size - 1; y++)
    for (let x = 1; x < w.size - 1; x++) {
      if (!free(w, s, x, y)) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const t = w.terrain[idx(w, x + dx, y + dy)]!;
        if (sea ? t !== T.SEA : !isFreshWater(t)) continue;
        Object.assign(p, { x: x + 0.5, y: y + 0.5, fx: dx, fy: dy });
        if (actionFor(w, s, p)?.kind === "fill") return;
      }
    }
  throw new Error("kein Ufer");
}

describe("WL-AK-102: Durst und Trinkflasche", () => {
  it("Durst sinkt in ca. 10 Min. von 100 auf 0, im Schlaf halb so schnell", () => {
    expect(stepNeeds(FULL, 300, idle).thirst).toBeCloseTo(50, 5);
    expect(stepNeeds(FULL, 600, idle).thirst).toBeCloseTo(0, 5);
    expect(stepNeeds(FULL, 300, { ...idle, sleeping: true }).thirst).toBeCloseTo(75, 5);
  });

  it("Durst 0 → 60 % Tempo (die stärkere Bremse zählt)", () => {
    expect(speedFactor({ ...FULL, thirst: 0 })).toBe(0.6);
    expect(speedFactor({ ...FULL, thirst: 1 })).toBe(1);
    expect(speedFactor({ ...FULL, thirst: 0, fitness: 5 })).toBe(0.6);
  });

  it("Schluck +25 % und Flasche −1; leere Flasche → Meldung; Tee +30 %", () => {
    const w = generateWorld(7, 96);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    expect(p.flask).toBe(FLASK.sips);
    p.needs.thirst = 40;
    expect(drinkSip(p)).toMatch(/\+25 % Durst/);
    expect([p.needs.thirst, p.flask]).toEqual([65, 4]);
    p.flask = 0;
    expect(drinkSip(p)).toBe(FLASK_EMPTY);
    expect(p.needs.thirst).toBe(65);
    p.tea = 1;
    drinkTea(p);
    expect(p.needs.thirst).toBe(95);
  });

  it("am Fluss/See füllt „Flasche füllen“ auf 5, am Meer nicht (Salzwasser)", () => {
    const w = generateWorld(42);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    p.flask = 1;
    shore(w, s, p, false);
    expect(actionFor(w, s, p)?.label).toBe("💧 Flasche füllen");
    expect(act(w, s, p)).toBe("Frisches Wasser! 🥤 5/5");
    expect(p.flask).toBe(5);
    // volle Flasche: keine Füll-Aktion
    expect(actionFor(w, s, p)?.kind).not.toBe("fill");
    p.flask = 2;
    shore(w, s, p, true);
    expect(actionFor(w, s, p)?.label).toBe("💧 Flasche füllen");
    expect(act(w, s, p)).toBe(SALT_WATER);
    expect(p.flask).toBe(2);
  });

  it("Hinweis, wenn der Durst leer wird", () => {
    const w = generateWorld(7, 96);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    p.landing = 0;
    p.needs.thirst = 0.01;
    const ev = stepWorld(w, s, 1);
    expect(ev.some((e) => e.player === "me" && e.text === THIRSTY)).toBe(true);
    expect(stepWorld(w, s, 1).some((e) => e.text === THIRSTY)).toBe(false);
  });

  it("Speichern/Laden; alte Spielstände → 100 % und 5/5", () => {
    const w = generateWorld(77);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    p.needs.thirst = 33;
    p.flask = 2;
    const store = memory();
    save(store, 77, s, "me");
    const q = load(store)!.state.players.me!;
    expect([q.needs.thirst, q.flask]).toEqual([33, 2]);
    // alter Spielstand ohne Durst und Flasche
    const old = JSON.parse(store.get(KEY)!);
    delete old.state.players.me.needs.thirst;
    delete old.state.players.me.flask;
    store.set(KEY, JSON.stringify(old));
    const o = load(store)!.state.players.me!;
    expect([o.needs.thirst, o.flask]).toEqual([100, 5]);
  });

  it("Schnappschuss: Durst und Flasche kommen beim Gast an; Gast-Nachricht „sip“", () => {
    const w = generateWorld(5, 96);
    const s = createState(w);
    const p = addPlayer(w, s, "host", "Ana", "#3498db");
    const g = addPlayer(w, s, "gast", "Ben", "#e74c3c");
    p.needs.thirst = 20;
    g.flask = 3;
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [p])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.players.host!.needs.thirst).toBe(20);
    expect(gs.players.gast!.flask).toBe(3);
    // ältere Gastgeber ohne Durst → 100 und volle Flasche
    for (const q of snap.players) {
      delete q.needs.thirst;
      delete q.flask;
    }
    const gs2 = createState(w);
    applySnap(gs2, snap, "gast", true, w);
    expect([gs2.players.host!.needs.thirst, gs2.players.host!.flask]).toEqual([100, 5]);
    expect(parseGuest({ v: 1, k: "sip" })).toEqual({ v: 1, k: "sip" });
  });
});
