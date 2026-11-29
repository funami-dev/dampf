import { describe, expect, it } from "vitest";
import { DAY } from "./daytime.ts";
import { RATES, stepNeeds, FULL } from "./needs.ts";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  FLASH_EMPTY,
  SIGHT,
  TREE,
  act,
  actionFor,
  addPlayer,
  build,
  createState,
  free,
  stepWorld,
  toggleFlash,
  visibleAnimals,
  type Player,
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
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
const at = (s: State, phaseSec: number) =>
  (s.total = Math.floor(s.total / DAY) * DAY + DAY + phaseSec);
const keepAwake = (p: Player) => (p.needs = { ...p.needs, hunger: 100, rest: 100, fitness: 100 });
function run(s: State, p: Player, sec: number, dt = 0.5) {
  const t: string[] = [];
  for (let k = 0; k < sec; k += dt) {
    keepAwake(p);
    t.push(...stepWorld(w, s, dt).map((e) => e.text));
  }
  return t;
}
/** Tier in Abstand d in +x-Richtung neben die Figur stellen (sichtbar, nicht versteckt) */
function animalAt(s: State, p: Player, dx: number, dy = 0) {
  s.animals = [
    { kind: "reh", x: p.x + dx, y: p.y + dy, tx: p.x + dx, ty: p.y + dy, fleeing: false },
  ];
  return s.animals[0]!;
}

describe("WL-AK-79: Taschenlampe mit Akku und Solarpanel", () => {
  it("Akku: 90 s leer, dann aus mit Meldung; Sonne lädt in 2 Min., Feuer nachts in 5", () => {
    const { s, p } = setup();
    at(s, 421); // Nachtbeginn: 91 + 20 + 60 s bleiben in der Nacht
    toggleFlash(p);
    expect(p.flashOn).toBe(true);
    const t = run(s, p, 91);
    expect(p.battery).toBe(0);
    expect(p.flashOn).toBe(false);
    expect(t).toContain(FLASH_EMPTY);
    expect(toggleFlash(p)).toBe(FLASH_EMPTY);
    // nachts ohne Feuer lädt nichts
    run(s, p, 20);
    expect(p.battery).toBe(0);
    // am brennenden Feuer, Lampe aus: 5 Minuten bis voll
    s.fires.push({ id: 99, x: Math.floor(p.x) + 1, y: Math.floor(p.y), until: s.total + 9999 });
    run(s, p, 60);
    expect(p.battery).toBeGreaterThan(17);
    expect(p.battery).toBeLessThan(23);
    s.fires = [];
    // morgens/tagsüber: Sonne lädt in 2 Minuten (auch mit Lampe an)
    at(s, 40);
    p.battery = 0;
    run(s, p, 60);
    expect(p.battery).toBeGreaterThan(47);
    expect(p.battery).toBeLessThan(53);
  });

  it("Akku übersteht Speichern/Laden, Lampe ist danach aus; Gäste sehen die Lampe", () => {
    const { s, p } = setup();
    p.battery = 42;
    p.flashOn = true;
    p.kitSeen = true;
    const store = memory();
    save(store, 21, s, "me");
    const q = load(store)!.state.players.me!;
    expect([Math.round(q.battery), q.flashOn, q.kitSeen]).toEqual([42, false, true]);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.players.me!.flashOn).toBe(true);
  });
});

describe("WL-AK-86: Dunkle Nacht", () => {
  it("nachts nur im Licht: eigener Kreis 2,5, Handlaterne 4, Taschenlampe 7 im Kegel", () => {
    const { s, p } = setup();
    at(s, 450);
    Object.assign(p, { fx: 1, fy: 0 });
    animalAt(s, p, 3);
    expect(visibleAnimals(s, p, w)).toHaveLength(0);
    animalAt(s, p, 2);
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
    // Handlaterne
    animalAt(s, p, 3.5);
    p.handLanternUntil = s.total + 100;
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
    p.handLanternUntil = null;
    // Taschenlampe: im Kegel bis 7, daneben nicht
    p.flashOn = true;
    animalAt(s, p, 6.5);
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
    animalAt(s, p, 0, 6.5);
    expect(visibleAnimals(s, p, w)).toHaveLength(0);
    // am Feuer und an einer Laterne
    p.flashOn = false;
    const a = animalAt(s, p, 10);
    s.fires.push({ id: 1, x: Math.floor(a.x) + 2, y: Math.floor(a.y), until: s.total + 100 });
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
    s.fires = [];
    s.lanterns.push({ id: 1, x: Math.floor(a.x) + 1, y: Math.floor(a.y), owner: "me" });
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
    // tagsüber wie bisher 5 Felder
    s.lanterns = [];
    at(s, 100);
    animalAt(s, p, SIGHT.day - 0.5);
    expect(visibleAnimals(s, p, w)).toHaveLength(1);
  });

  it("Handlaterne: 5 Glühwürmchen, leuchtet bis zum Morgen, wird gespeichert", () => {
    const { s, p } = setup();
    at(s, 450);
    expect(build(w, s, p, "handlantern")).toMatch(/5 Glühwürmchen/);
    p.fireflies = 6;
    expect(build(w, s, p, "handlantern")).toMatch(/leuchtet bis zum Morgen/);
    expect(p.fireflies).toBe(1);
    const until = p.handLanternUntil!;
    expect(until % DAY).toBe(0);
    expect(until).toBeGreaterThan(s.total);
    const store = memory();
    save(store, 21, s, "me");
    expect(load(store)!.state.players.me!.handLanternUntil).toBe(until);
    s.total = until - 0.2;
    run(s, p, 1);
    expect(p.handLanternUntil).toBeNull();
  });

  it("nachts wird es 1,5-mal so schnell kalt", () => {
    const ctx = {
      night: true,
      running: false,
      moving: false,
      sleeping: false,
      atFire: false,
      cold: true,
    };
    const a = stepNeeds({ ...FULL }, 10, ctx);
    const b = stepNeeds({ ...FULL }, 10, { ...ctx, coldFactor: 1.5 });
    expect(100 - b.warmth).toBeCloseTo((100 - a.warmth) * 1.5);
    expect(100 - a.warmth).toBeCloseTo(RATES.coldPerSec * 10);
  });
});

describe("WL-AK-87: Holz ist knapp", () => {
  it("genau jeder dritte gefällte Baum gibt 1 Holz; Zähler wird gespeichert", () => {
    const { s, p } = setup();
    const got: number[] = [];
    const texts: string[] = [];
    for (const t of w.trees) {
      if (got.length >= 7) break;
      if (t.fallen || t.apple) continue;
      const k = w.trees.indexOf(t);
      const spot = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].find(([dx, dy]) => free(w, s, t.x + dx!, t.y + dy!));
      if (!spot) continue;
      Object.assign(p, { x: t.x + spot[0]! + 0.5, y: t.y + spot[1]! + 0.5, wood: 0 });
      s.mushrooms = [];
      const a = actionFor(w, s, p);
      if (a?.kind !== "chop" || a.target !== k) continue;
      let msg = "";
      for (let i = 0; i < TREE.hits; i++) msg = act(w, s, p) ?? "";
      keepAwake(p);
      p.exhausted = false;
      got.push(p.wood);
      texts.push(msg);
    }
    expect(got).toEqual([0, 0, 1, 0, 0, 1, 0]);
    expect(texts[0]).toMatch(/Noch 2 Bäume/);
    expect(texts[1]).toMatch(/Noch 1 Baum bis/);
    expect(texts[2]).toBe("+1 Holz");
    // Zähler steht jetzt bei 1 und übersteht Speichern/Laden
    expect(p.felled).toBe(1);
    const store = memory();
    save(store, 21, s, "me");
    expect(load(store)!.state.players.me!.felled).toBe(1);
  });
});
