// Zu Fuß unterwegs: Wände, Kollision, Startpunkt, Link – reine Logik ohne Three.js.
// Koordinaten wie überall: Meter relativ zum Mittelpunkt, x = Ost, y = Nord.
import { GROUND, KERB, type Building, type TileData } from "./tile.ts";
import {
  pointInPolygon,
  tileKey,
  tileRect,
  type Bounds,
  type Grid,
  type Pick,
  type Pt,
} from "./view.ts";

export interface Walker {
  x: number;
  y: number;
  /** Blickrichtung in Grad: 0 = Norden, 90 = Osten */
  dir: number;
  /** Blick nach oben/unten in Grad */
  pitch: number;
}

export const EYE = 1.6;
export const RADIUS = 0.3;
export const WALK_SPEED = 1.4;
export const RUN_SPEED = 4;
export const PITCH_LIMIT = 60;
/** Sichtweite zu Fuß (m) */
export const WALK_FAR = 700;
const CELL = 8;
const cellKey = (cx: number, cy: number) => (cx + 50000) * 100000 + (cy + 50000);

/** Kanten der Dachflächen, die an keine andere Dachfläche desselben Gebäudes grenzen –
 *  dort stehen die Wände (Punktindizes a → b, in Ring-Reihenfolge). */
export function wallEdges(b: Building): [number, number][] {
  const count = new Map<number, number>();
  const key = (a: number, c: number) => (a < c ? a * 65536 + c : c * 65536 + a);
  for (const roof of b.roofs)
    for (const r of roof)
      for (let i = 0; i < r.length; i++) {
        const k = key(r[i]!, r[(i + 1) % r.length]!);
        count.set(k, (count.get(k) ?? 0) + 1);
      }
  const out: [number, number][] = [];
  for (const roof of b.roofs)
    for (const r of roof)
      for (let i = 0; i < r.length; i++) {
        const a = r[i]!;
        const c = r[(i + 1) % r.length]!;
        if (count.get(key(a, c)) === 1) out.push([a, c]);
      }
  return out;
}

export interface TileWalls {
  /** x1,y1,x2,y2 je Wand (Weltmeter) */
  segs: Float32Array;
  segCells: Map<number, number[]>;
  /** Grundrisse (Außenringe der Dachflächen, x,y …) */
  rings: Float32Array[];
  ringCells: Map<number, number[]>;
  /** begehbare Dreiecke (Straßen, Plätze, Wege): x1,y1,x2,y2,x3,y3 */
  walkable: Float32Array;
  /** Gehweg-Dreiecke (12 cm hoch) und ihre Zellen */
  raised: Float32Array;
  raisedCells: Map<number, number[]>;
}

function addToCells(
  map: Map<number, number[]>,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  id: number,
) {
  const ax = Math.floor(Math.min(x0, x1) / CELL);
  const bx = Math.floor(Math.max(x0, x1) / CELL);
  const ay = Math.floor(Math.min(y0, y1) / CELL);
  const by = Math.floor(Math.max(y0, y1) / CELL);
  for (let cx = ax; cx <= bx; cx++)
    for (let cy = ay; cy <= by; cy++) {
      const k = cellKey(cx, cy);
      const list = map.get(k);
      if (list) list.push(id);
      else map.set(k, [id]);
    }
}

const WALKABLE: number[] = [GROUND.ROAD, GROUND.MAJOR, GROUND.PAVE, GROUND.PATH, GROUND.SIDEWALK];

export function buildWalls(t: TileData, ox: number, oy: number): TileWalls {
  const segs: number[] = [];
  const segCells = new Map<number, number[]>();
  const rings: Float32Array[] = [];
  const ringCells = new Map<number, number[]>();
  for (const b of t.buildings) {
    const X = (i: number) => ox + b.verts[i * 3]! / 10;
    const Y = (i: number) => oy + b.verts[i * 3 + 1]! / 10;
    for (const [a, c] of wallEdges(b)) {
      const x0 = X(a);
      const y0 = Y(a);
      const x1 = X(c);
      const y1 = Y(c);
      if (Math.hypot(x1 - x0, y1 - y0) < 0.05) continue;
      const id = segs.length / 4;
      segs.push(x0, y0, x1, y1);
      addToCells(segCells, x0, y0, x1, y1, id);
    }
    for (const roof of b.roofs) {
      const r = roof[0]!;
      const ring = new Float32Array(r.length * 2);
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      r.forEach((i, k) => {
        ring[k * 2] = X(i);
        ring[k * 2 + 1] = Y(i);
        minX = Math.min(minX, X(i));
        maxX = Math.max(maxX, X(i));
        minY = Math.min(minY, Y(i));
        maxY = Math.max(maxY, Y(i));
      });
      addToCells(ringCells, minX, minY, maxX, maxY, rings.length);
      rings.push(ring);
    }
  }
  const tris: number[] = [];
  for (const l of t.ground) {
    if (!WALKABLE.includes(l.cls)) continue;
    for (let k = 0; k < l.index.length; k++) {
      const i = l.index[k]!;
      tris.push(ox + l.verts[i * 2]! / 10, oy + l.verts[i * 2 + 1]! / 10);
    }
  }
  const raisedArr: number[] = [];
  const raisedCells = new Map<number, number[]>();
  for (const l of t.ground) {
    if (l.cls !== GROUND.SIDEWALK) continue;
    for (let k = 0; k < l.index.length; k += 3) {
      const id = raisedArr.length / 6;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let m = 0; m < 3; m++) {
        const i = l.index[k + m]!;
        const x = ox + l.verts[i * 2]! / 10;
        const y = oy + l.verts[i * 2 + 1]! / 10;
        raisedArr.push(x, y);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      addToCells(raisedCells, x0, y0, x1, y1, id);
    }
  }
  return {
    raised: new Float32Array(raisedArr),
    raisedCells,
    segs: new Float32Array(segs),
    segCells,
    rings,
    ringCells,
    walkable: new Float32Array(tris),
  };
}

function cellsAround(x: number, y: number, r: number): number[] {
  const out: number[] = [];
  for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
    for (let cy = Math.floor((y - r) / CELL); cy <= Math.floor((y + r) / CELL); cy++)
      out.push(cellKey(cx, cy));
  return out;
}

function closestOnSeg(px: number, py: number, s: Float32Array, i: number): Pt {
  const ax = s[i * 4]!;
  const ay = s[i * 4 + 1]!;
  const bx = s[i * 4 + 2]!;
  const by = s[i * 4 + 3]!;
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return [ax + dx * t, ay + dy * t];
}

/** Steht der Punkt in einem Gebäude? */
export function insideBuilding(walls: TileWalls[], x: number, y: number): boolean {
  const k = cellKey(Math.floor(x / CELL), Math.floor(y / CELL));
  for (const w of walls) {
    for (const id of w.ringCells.get(k) ?? []) {
      const ring = w.rings[id]!;
      const poly: Pt[] = [];
      for (let i = 0; i < ring.length; i += 2) poly.push([ring[i]!, ring[i + 1]!]);
      if (pointInPolygon([x, y], poly)) return true;
    }
  }
  return false;
}

/** Abstand zur nächsten Wand (höchstens `max`). */
export function wallDistance(walls: TileWalls[], x: number, y: number, max = 2): number {
  let best = max;
  for (const w of walls)
    for (const k of cellsAround(x, y, max))
      for (const id of w.segCells.get(k) ?? []) {
        const [cx, cy] = closestOnSeg(x, y, w.segs, id);
        best = Math.min(best, Math.hypot(x - cx, y - cy));
      }
  return best;
}

function pushOut(walls: TileWalls[], x: number, y: number): Pt {
  for (let iter = 0; iter < 4; iter++) {
    let moved = false;
    for (const w of walls)
      for (const k of cellsAround(x, y, RADIUS))
        for (const id of w.segCells.get(k) ?? []) {
          const [cx, cy] = closestOnSeg(x, y, w.segs, id);
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d < RADIUS && d > 1e-6) {
            x = cx + (dx / d) * RADIUS;
            y = cy + (dy / d) * RADIUS;
            moved = true;
          }
        }
    if (!moved) break;
  }
  return [x, y];
}

/**
 * Bewegt das Männchen um (dx, dy) und rutscht an Wänden entlang. `free(x, y)` sagt, ob ein
 * Punkt überhaupt betreten werden darf (z. B. nur geladene Kacheln).
 */
export function moveWalker(
  walls: TileWalls[],
  x: number,
  y: number,
  dx: number,
  dy: number,
  free: (x: number, y: number) => boolean = () => true,
): Pt {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.1));
  for (let s = 0; s < steps; s++) {
    let [nx, ny] = pushOut(walls, x + dx / steps, y + dy / steps);
    if (!free(nx, ny) || insideBuilding(walls, nx, ny)) {
      // einzeln versuchen: so rutscht man auch am Gebietsrand entlang
      [nx, ny] = pushOut(walls, x + dx / steps, y);
      if (!free(nx, ny) || insideBuilding(walls, nx, ny)) {
        [nx, ny] = pushOut(walls, x, y + dy / steps);
        if (!free(nx, ny) || insideBuilding(walls, nx, ny)) break;
      }
    }
    x = nx;
    y = ny;
  }
  return [x, y];
}

function closestOnTri(px: number, py: number, t: Float32Array, i: number): Pt {
  const a: Pt = [t[i]!, t[i + 1]!];
  const b: Pt = [t[i + 2]!, t[i + 3]!];
  const c: Pt = [t[i + 4]!, t[i + 5]!];
  if (pointInPolygon([px, py], [a, b, c])) return [px, py];
  let best: Pt = a;
  let bd = Infinity;
  for (const [p, q] of [
    [a, b],
    [b, c],
    [c, a],
  ] as const) {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const l2 = dx * dx + dy * dy || 1;
    const tt = Math.max(0, Math.min(1, ((px - p[0]) * dx + (py - p[1]) * dy) / l2));
    const r: Pt = [p[0] + dx * tt, p[1] + dy * tt];
    const d = Math.hypot(r[0] - px, r[1] - py);
    if (d < bd) {
      bd = d;
      best = r;
    }
  }
  return best;
}

/** Nächster freier Punkt auf einer Straße/einem Weg in der Nähe von (x, y), sonst null. */
export function findStart(walls: TileWalls[], x: number, y: number, maxDist = 400): Pt | null {
  const cands: { p: Pt; d: number }[] = [];
  for (const w of walls) {
    const t = w.walkable;
    for (let i = 0; i < t.length; i += 6) {
      const cx = (t[i]! + t[i + 2]! + t[i + 4]!) / 3;
      const cy = (t[i + 1]! + t[i + 3]! + t[i + 5]!) / 3;
      if (Math.abs(cx - x) > maxDist + 50 || Math.abs(cy - y) > maxDist + 50) continue;
      const p = closestOnTri(x, y, t, i);
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d <= maxDist) cands.push({ p, d });
      // zusätzlich die Dreiecksmitte (liegt sicher innen, falls der Rand an einer Wand klebt)
      const dc = Math.hypot(cx - x, cy - y);
      if (dc <= maxDist) cands.push({ p: [cx, cy], d: dc + 0.5 });
    }
  }
  cands.sort((a, b) => a.d - b.d);
  for (const { p } of cands.slice(0, 400)) {
    if (insideBuilding(walls, p[0], p[1])) continue;
    if (wallDistance(walls, p[0], p[1], RADIUS + 0.3) < RADIUS + 0.2) continue;
    return p;
  }
  return null;
}

/** Wie weit (m) kann man von (x, y) in Richtung `deg` schauen, bevor eine Wand kommt? */
export function rayDistance(
  walls: TileWalls[],
  x: number,
  y: number,
  deg: number,
  max: number,
): number {
  const r = (deg * Math.PI) / 180;
  const dx = Math.sin(r);
  const dy = Math.cos(r);
  let best = max;
  const seen = new Set<number>();
  for (let s = 0; s <= max + CELL; s += CELL / 2) {
    for (const w of walls)
      for (const k of cellsAround(x + dx * s, y + dy * s, CELL / 2))
        for (const id of w.segCells.get(k) ?? []) {
          const key = id * 1000 + walls.indexOf(w);
          if (seen.has(key)) continue;
          seen.add(key);
          const ax = w.segs[id * 4]!;
          const ay = w.segs[id * 4 + 1]!;
          const ex = w.segs[id * 4 + 2]! - ax;
          const ey = w.segs[id * 4 + 3]! - ay;
          const den = dx * ey - dy * ex;
          if (Math.abs(den) < 1e-9) continue;
          const t = ((ax - x) * ey - (ay - y) * ex) / den;
          const u = ((ax - x) * dy - (ay - y) * dx) / den;
          if (t >= 0 && u >= 0 && u <= 1) best = Math.min(best, t);
        }
    if (s > best) break;
  }
  return best;
}

/** Kacheln im Umkreis (zu Fuß), nach Entfernung sortiert; ab 350 m vereinfacht. */
export function tilesAround(
  x: number,
  y: number,
  radius: number,
  g: Grid,
  available: Set<string>,
): Pick[] {
  const out: Pick[] = [];
  for (let i = 0; i < g.cols; i++)
    for (let j = 0; j < g.rows; j++) {
      const key = tileKey(i, j);
      if (!available.has(key)) continue;
      const r = tileRect(g, i, j);
      const nx = Math.min(r.maxX, Math.max(r.minX, x));
      const ny = Math.min(r.maxY, Math.max(r.minY, y));
      const dist = Math.hypot(nx - x, ny - y);
      if (dist > radius) continue;
      out.push({ key, i, j, lod: dist > 350 ? 1 : 0, dist });
    }
  return out.sort((a, b) => a.dist - b.dist);
}

const wrap = (d: number) => ((d % 360) + 360) % 360;
const r1 = (n: number) => Math.round(n * 10) / 10;

export function walkToHash(w: Walker): string {
  const d = Math.round(wrap(w.dir)) % 360;
  return `#zu-fuss,${r1(w.x)},${r1(w.y)},${d}`;
}

export function hashToWalk(hash: string, b: Bounds): Walker | null {
  const parts = hash.replace(/^#/, "").split(",");
  if (parts.length !== 4 || parts[0] !== "zu-fuss") return null;
  const n = parts.slice(1).map((p) => (p.trim() === "" ? NaN : Number(p)));
  if (!n.every(Number.isFinite)) return null;
  const [x, y, dir] = n as [number, number, number];
  if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) return null;
  return { x, y, dir: wrap(dir), pitch: 0 };
}

/** Bodenhöhe zu Fuß: auf dem Gehweg 12 cm, sonst 0. */
export function groundHeightAt(walls: TileWalls[], x: number, y: number): number {
  const k = cellKey(Math.floor(x / CELL), Math.floor(y / CELL));
  for (const w of walls)
    for (const id of w.raisedCells.get(k) ?? []) {
      const t = w.raised;
      const i = id * 6;
      if (
        pointInPolygon(
          [x, y],
          [
            [t[i]!, t[i + 1]!],
            [t[i + 2]!, t[i + 3]!],
            [t[i + 4]!, t[i + 5]!],
          ],
        )
      )
        return KERB;
    }
  return 0;
}

/**
 * Bordsteinkanten: Kanten der Dreiecke, die nur zu einem Dreieck gehören (der Rand der Fläche).
 * Ergebnis: Punktindex-Paare in Dreiecks-Reihenfolge; mit `verts` (x,y je Punkt) so gedreht,
 * dass die Fläche links der Kante liegt (die Außenseite also rechts).
 */
export function outlineEdges(
  index: ArrayLike<number>,
  verts?: ArrayLike<number>,
): [number, number][] {
  const count = new Map<number, number>();
  const key = (a: number, b: number) => (a < b ? a * 1048576 + b : b * 1048576 + a);
  for (let k = 0; k < index.length; k += 3)
    for (let m = 0; m < 3; m++) {
      const kk = key(index[k + m]!, index[k + ((m + 1) % 3)]!);
      count.set(kk, (count.get(kk) ?? 0) + 1);
    }
  const out: [number, number][] = [];
  for (let k = 0; k < index.length; k += 3) {
    let flip = false;
    if (verts) {
      const [i, j, l] = [index[k]!, index[k + 1]!, index[k + 2]!];
      const area =
        (verts[j * 2]! - verts[i * 2]!) * (verts[l * 2 + 1]! - verts[i * 2 + 1]!) -
        (verts[l * 2]! - verts[i * 2]!) * (verts[j * 2 + 1]! - verts[i * 2 + 1]!);
      flip = area < 0;
    }
    for (let m = 0; m < 3; m++) {
      const a = index[k + m]!;
      const b = index[k + ((m + 1) % 3)]!;
      if (count.get(key(a, b)) === 1) out.push(flip ? [b, a] : [a, b]);
    }
  }
  return out;
}
