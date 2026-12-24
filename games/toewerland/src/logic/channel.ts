/**
 * Fahrrinne (Spec Töwerland, „Dritte Stufe: Hafen und Fahrplan“): kürzester Weg vom Hafenbecken
 * zum südlichen Kartenrand über Wasser, das mindestens so tief ist wie das Hafenbecken.
 */
import type { Tile } from "./build.ts";
import { FLAG_HAFEN, Terrain, idx, inBounds, type IslandMap } from "./terrain.ts";

/** Tiefe des Hafenbeckens in cm über NHN (aus der Karte) */
export const HARBOR_DEPTH = -160;
/** Sicherheitsabstand unter dem Kiel in cm */
export const KEEL_CLEARANCE = 30;

export interface Channel {
  /** Schritte bis zum Kartenrand je Kachel (−1 = keine Fahrrinne) */
  dist: Int32Array;
  /** flachste Stelle der Fahrrinne (Barre) in cm über NHN */
  sill: number;
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Darf ein Schiff hier fahren? Tiefes Wasser oder Hafenbecken */
function navigable(m: IslandMap, i: number): boolean {
  const t = m.terrain[i]!;
  if (t !== Terrain.See && t !== Terrain.Priel && t !== Terrain.Watt) return false;
  return m.height[i]! <= HARBOR_DEPTH || (m.flags[i]! & FLAG_HAFEN) !== 0;
}

/** Abstandsfeld vom südlichen Kartenrand (Breitensuche) */
export function computeChannel(m: IslandMap): Channel {
  const dist = new Int32Array(m.w * m.h).fill(-1);
  const queue: number[] = [];
  for (let x = 0; x < m.w; x++) {
    const i = idx(m, x, m.h - 1);
    if (navigable(m, i)) {
      dist[i] = 0;
      queue.push(i);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const x = i % m.w;
    const y = (i - x) / m.w;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(m, nx, ny)) continue;
      const n = idx(m, nx, ny);
      if (dist[n] !== -1 || !navigable(m, n)) continue;
      dist[n] = dist[i]! + 1;
      queue.push(n);
    }
  }
  let sill = -Infinity;
  for (let i = 0; i < dist.length; i++) {
    if (dist[i]! >= 0 && m.flags[i]! & FLAG_HAFEN) sill = Math.max(sill, m.height[i]!);
  }
  return { dist, sill: Number.isFinite(sill) ? Math.max(sill, HARBOR_DEPTH) : HARBOR_DEPTH };
}

/**
 * Weg von einer Kachel (Anleger) zum Kartenrand: zuerst in die nächste Fahrrinnen-Kachel daneben,
 * dann immer bergab im Abstandsfeld (bei Gleichstand die erste Richtung).
 */
export function routeToSea(m: IslandMap, ch: Channel, from: Tile): Tile[] {
  const out: Tile[] = [{ ...from }];
  let cur = idx(m, from.x, from.y);
  if (ch.dist[cur]! < 0) {
    let best = -1;
    for (const [dx, dy] of DIRS) {
      const nx = from.x + dx;
      const ny = from.y + dy;
      if (!inBounds(m, nx, ny)) continue;
      const n = idx(m, nx, ny);
      if (ch.dist[n]! >= 0 && (best < 0 || ch.dist[n]! < ch.dist[best]!)) best = n;
    }
    if (best < 0) return out;
    cur = best;
    out.push({ x: cur % m.w, y: Math.floor(cur / m.w) });
  }
  while (ch.dist[cur]! > 0) {
    const x = cur % m.w;
    const y = (cur - x) / m.w;
    let next = -1;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(m, nx, ny)) continue;
      const n = idx(m, nx, ny);
      if (ch.dist[n] === ch.dist[cur]! - 1) {
        next = n;
        break;
      }
    }
    if (next < 0) break;
    cur = next;
    out.push({ x: cur % m.w, y: Math.floor(cur / m.w) });
  }
  return out;
}
