import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  SNOWBALL,
  actionFor,
  act,
  addPlayer,
  createState,
  free,
  setSeason,
  snowAt,
  stepWorld,
  throwSnowball,
  type Player,
  type State,
} from "./sim.ts";
import { generateWorld } from "./world.ts";

const w = generateWorld(21);
function setup(year: number | null = 2026) {
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  setSeason(w, s, year);
  return { s, p };
}
/** freie, verschneite Strecke: Startfeld mit 7 freien Feldern in +x-Richtung, ohne Aktion */
function lane(s: State): [number, number] {
  for (let y = w.start.y - 40; y < w.start.y + 40; y++)
    for (let x = w.start.x - 40; x < w.start.x + 40; x++) {
      let ok = true;
      for (let k = -1; k <= 8 && ok; k++)
        for (const dy of [-1, 0, 1])
          if (!free(w, s, x + k, y + dy) || !snowAt(w, x + k + 0.5, y + dy + 0.5)) ok = false;
      if (ok) return [x, y];
    }
  throw new Error("keine Strecke");
}
function stand(s: State, p: Player, x: number, y: number) {
  Object.assign(p, { x: x + 0.5, y: y + 0.5, fx: 1, fy: 0 });
  // Sträucher, Pilze usw. in der Nähe würden die Aktion ändern: weg damit
  s.mushrooms = [];
}
const run = (s: State, sec: number) => {
  const ev: { player: string; text: string }[] = [];
  for (let t = 0; t < sec; t += 0.05) ev.push(...stepWorld(w, s, 0.05));
  return ev;
};

describe("WL-AK-85: Schneebälle", () => {
  it("Schnee nehmen nur in der Weihnachtszeit, auf Schnee, ohne andere Aktion; höchstens 10", () => {
    const off = setup(null);
    const [ox, oy] = lane(off.s);
    stand(off.s, off.p, ox, oy);
    expect(actionFor(w, off.s, off.p)?.kind).not.toBe("snow");
    const { s, p } = setup();
    const [x, y] = lane(s);
    stand(s, p, x, y);
    const a = actionFor(w, s, p);
    expect(a?.kind).toBe("snow");
    expect(a?.label).toBe("❄️ Schnee nehmen");
    for (let k = 0; k < 12; k++) if (actionFor(w, s, p)?.kind === "snow") act(w, s, p);
    expect(p.snowballs).toBe(SNOWBALL.pocket);
    expect(actionFor(w, s, p)?.kind).not.toBe("snow");
  });

  it("Werfen: kostet einen Ball, Wartezeit, fliegt bis 6 Felder", () => {
    const { s, p } = setup();
    const [x, y] = lane(s);
    stand(s, p, x, y);
    p.snowballs = 3;
    throwSnowball(s, p);
    expect([p.snowballs, s.balls.length]).toEqual([2, 1]);
    throwSnowball(s, p);
    expect(p.snowballs).toBe(2);
    run(s, 0.3);
    expect(s.balls[0]!.dist).toBeGreaterThan(2);
    run(s, 0.6);
    expect(s.balls).toHaveLength(0);
    expect(s.splashes.length).toBeGreaterThan(0);
    const sp = s.splashes[0]!;
    expect(Math.abs(sp.x - (x + 0.5) - SNOWBALL.range - 0.4)).toBeLessThan(0.5);
    p.snowballs = 0;
    expect(throwSnowball(s, p)).toMatch(/keine Schneebälle/);
  });

  it("trifft Mitspieler (Meldungen, gepudert), Schneemänner (Mütze), nie Tiere", () => {
    const { s, p } = setup();
    const [x, y] = lane(s);
    stand(s, p, x, y);
    const q = addPlayer(w, s, "zwei", "Ben", "#3498db");
    Object.assign(q, { landing: 0, x: x + 3.5, y: y + 0.5 });
    // ein Tier direkt in der Flugbahn wird nicht getroffen
    s.animals.push({
      kind: "reh",
      x: x + 1.5,
      y: y + 0.5,
      tx: x + 1.5,
      ty: y + 0.5,
      fleeing: false,
    });
    p.snowballs = 2;
    throwSnowball(s, p);
    const ev = run(s, 0.5);
    expect(ev).toContainEqual({ player: "me", text: "❄️ Treffer!" });
    expect(ev).toContainEqual({
      player: "zwei",
      text: "❄️ Kim hat dich mit einem Schneeball getroffen!",
    });
    expect(q.snowyUntil).toBeGreaterThan(s.total);
    // Schneemann
    delete s.players.zwei;
    s.snowmen.push({ id: 1, x: x + 2, y, owner: "me", color: "#e74c3c" });
    s.total += 1;
    throwSnowball(s, p);
    run(s, 0.4);
    expect(s.snowmen[0]!.hatUntil).toBeGreaterThan(s.total);
  });

  it("außerhalb der Zeit schmelzen sie; Speichern/Laden; Schnappschuss", () => {
    const { s, p } = setup();
    const [x, y] = lane(s);
    stand(s, p, x, y);
    p.snowballs = 5;
    const data = new Map<string, string>();
    const store: Store = { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
    save(store, 21, s, "me");
    expect(load(store)!.state.players.me!.snowballs).toBe(5);
    throwSnowball(s, p);
    const guest = createState(w);
    applySnap(guest, toSnap(w, s, [{ x: p.x, y: p.y }]), "gast", true, w);
    expect(guest.balls).toHaveLength(1);
    expect(guest.players.me!.snowballs).toBe(4);
    setSeason(w, s, null);
    expect([p.snowballs, s.balls.length]).toEqual([0, 0]);
    expect(throwSnowball(s, p)).toBeNull();
  });
});
