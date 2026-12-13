/**
 * Der Weihnachtsmann fliegt über die Insel (WL-AK-115): Zeitraum und Route.
 * Reine Logik ohne Phaser; die Route kommt aus Seed und Spielzeit (gleich für alle Mitspieler).
 */
import { rng } from "./rng.ts";
import type { Day } from "./season.ts";

export const SANTA = { flight: 60, from: 12, to: 25 };

/** fliegt er an diesem Tag? 12.12. bis einschließlich 25.12. */
export const santaDay = (d: Day | null) =>
  !!d && d.m === 12 && d.d >= SANTA.from && d.d <= SANTA.to;

export interface SantaRoute {
  from: { x: number; y: number };
  to: { x: number; y: number };
}

/** Punkt auf Rand `side` (0 Nord y=0, 1 Ost x=size, 2 Süd y=size, 3 West x=0) */
function edge(side: number, t: number, size: number) {
  const v = t * size;
  return side === 0
    ? { x: v, y: 0 }
    : side === 1
      ? { x: size, y: v }
      : side === 2
        ? { x: v, y: size }
        : { x: 0, y: v };
}

/** Route der Fahrt Nummer `k`: von einem zufälligen Rand zu einem anderen */
export function santaRoute(seed: number, k: number, size: number): SantaRoute {
  const r = rng((seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0);
  const a = Math.floor(r() * 4);
  const b = (a + 1 + Math.floor(r() * 3)) % 4;
  return { from: edge(a, 0.1 + r() * 0.8, size), to: edge(b, 0.1 + r() * 0.8, size) };
}

export interface SantaPos {
  k: number;
  x: number;
  y: number;
  /** Flugrichtung (Einheitsvektor) */
  dx: number;
  dy: number;
  route: SantaRoute;
}

/** Wo ist er zur Spielzeit `total`? */
export function santaAt(seed: number, size: number, total: number): SantaPos {
  const k = Math.floor(total / SANTA.flight);
  const t = (total - k * SANTA.flight) / SANTA.flight;
  const route = santaRoute(seed, k, size);
  const vx = route.to.x - route.from.x;
  const vy = route.to.y - route.from.y;
  const len = Math.hypot(vx, vy) || 1;
  return {
    k,
    x: route.from.x + vx * t,
    y: route.from.y + vy * t,
    dx: vx / len,
    dy: vy / len,
    route,
  };
}
