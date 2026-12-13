import { describe, expect, it } from "vitest";
import { SANTA, santaAt } from "./santa.ts";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import {
  LIMITS,
  SANTA_GIFT,
  SANTA_GIFT_DROP,
  actionFor,
  addPlayer,
  createState,
  free,
  openSantaGift,
  santaGiftSpot,
  stepSantaGift,
} from "./sim.ts";
import { FIREWORK } from "./fireworks.ts";
import { XMAS } from "./season.ts";
import { generateWorld, idx, reachable } from "./world.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
function setup() {
  const w = generateWorld(21);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  return { w, s, p };
}
/** erste Fahrt ab `from` mit Geschenk */
function giftFlight(
  w: ReturnType<typeof generateWorld>,
  s: ReturnType<typeof createState>,
  from = 1,
) {
  for (let k = from; k < from + 300; k++) {
    const spot = santaGiftSpot(w, s, k);
    if (spot) return { k, spot };
  }
  throw new Error("keine Fahrt mit Geschenk");
}

describe("WL-AK-117: Geschenk vom Schlitten", () => {
  it("nur jede dritte Fahrt, freies erreichbares Land unter der Route, gleich je Fahrt", () => {
    const { w, s } = setup();
    const reach = reachable(w, true);
    let found = 0;
    for (let k = 0; k < 120; k++) {
      const spot = santaGiftSpot(w, s, k);
      if (k % SANTA_GIFT.every !== 0) {
        expect(spot).toBeNull();
        continue;
      }
      if (!spot) continue;
      found++;
      expect(free(w, s, spot.x, spot.y)).toBe(true);
      expect(reach[idx(w, spot.x, spot.y)]).toBeTruthy();
      const r = santaAt(w.seed, w.size, k * SANTA.flight).route;
      const px = r.from.x + (r.to.x - r.from.x) * spot.t;
      const py = r.from.y + (r.to.y - r.from.y) * spot.t;
      expect(Math.floor(px)).toBe(spot.x);
      expect(Math.floor(py)).toBe(spot.y);
      expect(santaGiftSpot(w, s, k)).toEqual(spot);
    }
    expect(found).toBeGreaterThan(5);
  });

  it("fällt erst, wenn der Schlitten darüber ist; das nächste ersetzt das alte; nur in der Zeit", () => {
    const { w, s } = setup();
    const a = giftFlight(w, s);
    s.total = a.k * SANTA.flight + a.spot.t * SANTA.flight - 1;
    expect(stepSantaGift(w, s, true)).toEqual([]);
    expect(s.santaGift).toBeNull();
    s.total += 1.5;
    const ev = stepSantaGift(w, s, true);
    expect(ev).toEqual([{ player: "me", text: SANTA_GIFT_DROP }]);
    expect(s.santaGift).toMatchObject({ x: a.spot.x, y: a.spot.y });
    expect(free(w, s, a.spot.x, a.spot.y)).toBe(false);
    expect(stepSantaGift(w, s, true)).toEqual([]);
    const b = giftFlight(w, s, a.k + 1);
    s.total = b.k * SANTA.flight + b.spot.t * SANTA.flight + 0.5;
    stepSantaGift(w, s, true);
    expect(s.santaGift).toMatchObject({ x: b.spot.x, y: b.spot.y });
    stepSantaGift(w, s, false);
    expect(s.santaGift).toBeNull();
  });

  it("erst die Mütze, dann Vorräte; volle Taschen → bleibt liegen; nur einer bekommt es", () => {
    const { w, s, p } = setup();
    const q = addPlayer(w, s, "gast", "Ben", "#3498db");
    const a = giftFlight(w, s);
    s.total = a.k * SANTA.flight + a.spot.t * SANTA.flight + 0.5;
    stepSantaGift(w, s, true);
    // noch im Fallen: nicht zu öffnen
    p.x = a.spot.x + 1.5;
    p.y = a.spot.y + 0.5;
    p.fx = -1;
    p.fy = 0;
    if (free(w, s, a.spot.x + 1, a.spot.y)) {
      expect(actionFor(w, s, p)?.kind).not.toBe("santagift");
      s.total += SANTA_GIFT.fall;
      expect(actionFor(w, s, p)?.kind).toBe("santagift");
    }
    expect(openSantaGift(s, p)).toContain("Weihnachtsmannmütze");
    expect(p.found).toContain(SANTA_GIFT.hat);
    expect(s.santaGift).toBeNull();
    expect(openSantaGift(s, q)).toBe("Hier ist kein Geschenk.");
    // zweites Geschenk: Vorräte
    s.santaGift = { x: a.spot.x, y: a.spot.y, at: 0 };
    const before = p.sweets + p.rockets + p.cans;
    expect(openSantaGift(s, p)).toMatch(/Geschenk vom Weihnachtsmann: \d/);
    expect(p.sweets + p.rockets + p.cans).toBeGreaterThan(before);
    // volle Taschen
    s.santaGift = { x: a.spot.x, y: a.spot.y, at: 0 };
    p.sweets = XMAS.pocket;
    p.rockets = FIREWORK.pocket;
    p.cans = LIMITS.food;
    expect(openSantaGift(s, p)).toBe("Deine Taschen sind voll!");
    expect(s.santaGift).not.toBeNull();
  });

  it("übersteht Speichern/Laden und Schnappschuss", () => {
    const { w, s } = setup();
    const a = giftFlight(w, s);
    s.total = a.k * SANTA.flight + a.spot.t * SANTA.flight + 0.5;
    stepSantaGift(w, s, true);
    const st = memory();
    save(st, 21, s, "me");
    const r = load(st)!;
    expect(r.state.santaGift).toEqual(s.santaGift);
    expect(r.state.santaGiftK).toBe(a.k);
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    const gs = createState(w);
    applySnap(gs, JSON.parse(JSON.stringify(toSnap(w, s, [g]))), "gast", true, w);
    expect(gs.santaGift).toEqual(s.santaGift);
  });
});
