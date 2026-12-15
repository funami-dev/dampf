import { afterEach, describe, expect, it } from "vitest";
import { load, save, type Store } from "./save.ts";
import {
  FRIEND,
  act,
  actionFor,
  addPlayer,
  canBefriend,
  createState,
  free,
  friendOf,
  stepWorld,
  type Animal,
  type Player,
  type State,
} from "./sim.ts";
import { DAY } from "./daytime.ts";
import { generateWorld, type World } from "./world.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
const CHANCE = FRIEND.chance;
afterEach(() => {
  FRIEND.chance = CHANCE;
});

function setup() {
  const w = generateWorld(42);
  const s = createState(w);
  s.total = DAY * 3 + DAY * 0.3; // tagsüber
  const p = addPlayer(w, s, "me", "Lea", "#3498db");
  p.landing = 0;
  return { w, s, p };
}
/** neben ein Tier der Art stellen (freies Feld daneben) */
function besides(w: World, s: State, p: Player, ok: (a: Animal) => boolean): number {
  for (let k = 0; k < s.animals.length; k++) {
    const a = s.animals[k]!;
    if (!ok(a)) continue;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const x = Math.floor(a.x) + dx;
      const y = Math.floor(a.y) + dy;
      if (free(w, s, x, y)) {
        Object.assign(p, { x: x + 0.5, y: y + 0.5, fx: -dx, fy: -dy });
        return k;
      }
    }
  }
  throw new Error("kein Tier gefunden");
}
const land = (a: Animal) => canBefriend(a.kind) && a.kind !== "schaf";

describe("WL-AK-119: Tierfreund", () => {
  it("nicht bei Vögeln, Hai, Einhorn, Bär", () => {
    for (const k of ["rotkehlchen", "uhu", "fledermaus", "zitronenfalter", "hai", "einhorn"])
      expect(canBefriend(k)).toBe(false);
    expect(canBefriend("braunbaer")).toBe(false);
    expect(canBefriend("igel")).toBe(true);
    expect(canBefriend("reh")).toBe(true);
  });

  it("Füttern nur mit Beeren, kostet 1 Beere; ohne Glück kein Freund", () => {
    const { w, s, p } = setup();
    const k = besides(w, s, p, land);
    p.berries = 0;
    expect(actionFor(w, s, p)?.kind).not.toBe("feed");
    p.berries = 3;
    expect(actionFor(w, s, p)).toMatchObject({ kind: "feed", label: "🫐 Füttern", target: k });
    FRIEND.chance = 0;
    expect(act(w, s, p)).toBe("Mmh, lecker! 🫐");
    expect(p.berries).toBe(2);
    expect(friendOf(s, "me")).toBe(-1);
  });

  it("mit 20 % wird es Freund; nur einer, ein neuer ersetzt den alten", () => {
    expect(CHANCE).toBe(0.2);
    const { w, s, p } = setup();
    p.berries = 5;
    FRIEND.chance = 1;
    const k = besides(w, s, p, land);
    expect(act(w, s, p)).toMatch(/^❤️ Neuer Tierfreund: /);
    expect(friendOf(s, "me")).toBe(k);
    expect(p.pal).toBe(s.animals[k]!.kind);
    const k2 = besides(w, s, p, (a) => land(a) && a !== s.animals[k]);
    act(w, s, p);
    expect(friendOf(s, "me")).toBe(k2);
    expect(s.animals.filter((a) => a.friend === "me").length).toBe(1);
  });

  it("Freund folgt; bei mehr als 12 Feldern wartet er", () => {
    const { w, s, p } = setup();
    p.berries = 5;
    FRIEND.chance = 1;
    const k = besides(w, s, p, land);
    act(w, s, p);
    const a = s.animals[k]!;
    // Spieler 5 Felder weiter auf freies Feld
    const start = { x: p.x, y: p.y };
    let moved = false;
    for (let r = 4; r <= 6 && !moved; r++)
      for (const [dx, dy] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
      ] as const)
        if (free(w, s, Math.floor(start.x) + dx, Math.floor(start.y) + dy)) {
          p.x = start.x + dx;
          p.y = start.y + dy;
          moved = true;
          break;
        }
    expect(moved).toBe(true);
    const d0 = Math.hypot(a.x - p.x, a.y - p.y);
    for (let i = 0; i < 60; i++) stepWorld(w, s, 0.1);
    expect(Math.hypot(a.x - p.x, a.y - p.y)).toBeLessThan(Math.min(d0, 3));
    // weit weg: wartet
    const at = { x: a.x, y: a.y };
    p.x = a.x + 20;
    for (let i = 0; i < 20; i++) stepWorld(w, s, 0.1);
    expect(Math.hypot(a.x - at.x, a.y - at.y)).toBeLessThan(0.01);
    expect(a.friend).toBe("me");
  });

  it("hängt er hinter einem Hindernis fest, kommt er trotzdem nach", () => {
    const { w, s, p } = setup();
    p.berries = 5;
    FRIEND.chance = 1;
    const k = besides(w, s, p, land);
    act(w, s, p);
    const a = s.animals[k]!;
    // Spieler auf ein freies Feld, zu dem der direkte Weg durch Wasser/Bäume führt
    let target: [number, number] | null = null;
    for (let y = 1; y < w.size - 1 && !target; y++)
      for (let x = 1; x < w.size - 1 && !target; x++) {
        const d = Math.hypot(x + 0.5 - a.x, y + 0.5 - a.y);
        if (
          d > 5 &&
          d < 8 &&
          free(w, s, x, y) &&
          !free(w, s, Math.floor((x + a.x) / 2), Math.floor((y + a.y) / 2))
        )
          target = [x, y];
      }
    expect(target).not.toBeNull();
    p.x = target![0] + 0.5;
    p.y = target![1] + 0.5;
    for (let i = 0; i < 80; i++) stepWorld(w, s, 0.1);
    expect(Math.hypot(a.x - p.x, a.y - p.y)).toBeLessThan(3);
  });

  it("wer Beeren hat, vor dem läuft das Tier nicht weg", () => {
    const { w, s, p } = setup();
    const k = besides(w, s, p, land);
    const a = s.animals[k]!;
    p.berries = 2;
    stepWorld(w, s, 0.1);
    expect(a.fleeing).toBe(false);
  });

  it("übersteht Speichern und Laden", () => {
    const { w, s, p } = setup();
    p.berries = 5;
    FRIEND.chance = 1;
    const k = besides(w, s, p, land);
    act(w, s, p);
    const kind = s.animals[k]!.kind;
    const store = memory();
    save(store, 42, s, "me");
    const r = load(store)!;
    const i = friendOf(r.state, "me");
    expect(i).toBeGreaterThanOrEqual(0);
    expect(r.state.animals[i]!.kind).toBe(kind);
    expect(r.state.players.me!.pal).toBe(kind);
    const q = r.state.players.me!;
    expect(Math.hypot(r.state.animals[i]!.x - q.x, r.state.animals[i]!.y - q.y)).toBeLessThan(3);
  });
});
