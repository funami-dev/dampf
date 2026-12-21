/**
 * Startort eines neuen Spiels (Spec Töwerland, „Zweite Stufe: Spielstart und Speichern“):
 * Sandweg vom Hafen zum Ort auf dem kürzesten erlaubten Weg, dazu ein Hotel und 10 Wohnhäuser an
 * diesem Weg, so nah am Ort wie möglich. Immer gleich (keine Zufallszahlen).
 */
import { Path, type Tile, type World } from "./build.ts";
import { FLAG_HAFEN, idx, inBounds } from "./terrain.ts";

export const START_HOUSES = 10;

/** Nächste Kachel, auf die ein Weg darf */
function nearestBuildable(world: World, p: Tile): Tile | null {
  for (let r = 0; r < 200; r++) {
    let best: Tile | null = null;
    let bestD = Infinity;
    for (let y = p.y - r; y <= p.y + r; y++) {
      for (let x = p.x - r; x <= p.x + r; x++) {
        if (Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) !== r) continue;
        if (world.canPath(x, y, Path.Sand) !== "ok") continue;
        const d = (x - p.x) ** 2 + (y - p.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/**
 * Platz für den ersten Anleger: eine Hafenbecken-Kachel mit Land daneben, möglichst nah am
 * Hafen-Punkt der Karte. Gibt Anleger-Kachel und Land-Kachel (Wegende) zurück.
 */
export function pierSite(world: World, near: Tile): { pier: Tile; land: Tile } | null {
  const m = world.map;
  let best: { pier: Tile; land: Tile } | null = null;
  let bestD = Infinity;
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      if (!(m.flags[idx(m, x, y)]! & FLAG_HAFEN)) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (world.canPath(x + dx, y + dy, Path.Sand) !== "ok") continue;
        const d = (x - near.x) ** 2 + (y - near.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = { pier: { x, y }, land: { x: x + dx, y: y + dy } };
        }
      }
    }
  }
  return best;
}

/** Kürzester Weg (4 Richtungen) über Kacheln, auf die ein Sandweg darf */
export function shortestPath(world: World, from: Tile, to: Tile): Tile[] | null {
  const m = world.map;
  const prev = new Int32Array(m.w * m.h).fill(-1);
  const start = idx(m, from.x, from.y);
  const goal = idx(m, to.x, to.y);
  prev[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    if (i === goal) break;
    const x = i % m.w;
    const y = (i - x) / m.w;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(m, nx, ny)) continue;
      const n = idx(m, nx, ny);
      if (prev[n] !== -1 || world.canPath(nx, ny, Path.Sand) !== "ok") continue;
      prev[n] = i;
      queue.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const out: Tile[] = [];
  for (let i = goal; ; i = prev[i]!) {
    out.push({ x: i % m.w, y: Math.floor(i / m.w) });
    if (i === start) break;
  }
  return out.reverse();
}

/** Legt den Startort an (die Welt sollte leer sein) */
export function buildStartTown(world: World): void {
  const meta = world.map.meta;
  const [hx, hy] = meta.pois.hafen;
  const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
  const site = pierSite(world, { x: hx, y: hy });
  const a = site?.land ?? nearestBuildable(world, { x: hx, y: hy });
  const b = nearestBuildable(world, { x: ox, y: oy });
  if (!a || !b) return;
  const route = shortestPath(world, a, b) ?? [b];
  for (const t of route) world.placePath(t.x, t.y, Path.Sand);
  if (site) world.placePier(site.pier.x, site.pier.y, "klein");

  // Bauplätze neben dem Weg, nach Abstand zum Ort sortiert
  const spots: Tile[] = [];
  const seen = new Set<number>();
  for (const t of route) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const x = t.x + dx;
      const y = t.y + dy;
      if (!inBounds(world.map, x, y)) continue;
      const i = idx(world.map, x, y);
      if (seen.has(i)) continue;
      seen.add(i);
      if (world.canHouse(x, y) === "ok") spots.push({ x, y });
    }
  }
  const d = (t: Tile) => (t.x - ox) ** 2 + (t.y - oy) ** 2;
  spots.sort((p, q) => d(p) - d(q) || p.y - q.y || p.x - q.x);
  let placed = 0;
  for (const s of spots) {
    const kind = placed === 0 ? "hotel" : "wohnhaus";
    if (world.placeHouse(s.x, s.y, kind)) placed++;
    if (placed > START_HOUSES) break;
  }
}
