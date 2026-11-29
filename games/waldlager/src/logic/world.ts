import { rng, type Rand } from "./rng.ts";

/** Geländearten (Spec: specs/games/waldlager.md, Welt: eine Insel). */
export const T = {
  GRASS: 0,
  FOREST: 1,
  WATER: 2,
  FORD: 3,
  BRIDGE: 4,
  ROCK: 5,
  SAND: 6,
  SEA: 7,
  WRECK: 8,
  /** kleiner See (WL-AK-52): nicht begehbar, keine Brücken */
  LAKE: 9,
} as const;
export type Terrain = (typeof T)[keyof typeof T];

export const SIZE = 256;
/** Meer-Rand an jeder Seite (WL-AK-01) */
export const SEA_MARGIN = 12;

export interface Tree {
  x: number;
  y: number;
  /** Apfelbaum (WL-AK-40) */
  apple?: boolean;
  /** in der Absturz-Schneise umgeknickt und angekohlt (WL-AK-46) */
  fallen?: boolean;
  /** Palme am Strand (WL-AK-80) */
  palm?: boolean;
}
export interface Bush {
  x: number;
  y: number;
}
/** Flugzeugwrack: Mittelpunkt und belegte Felder */
export interface Plane {
  x: number;
  y: number;
  cells: [number, number][];
}

/** Trümmerteil der Absturzspur */
export interface Debris {
  x: number;
  y: number;
}

export interface World {
  seed: number;
  size: number;
  terrain: Uint8Array;
  height: Uint8Array;
  /** Index des Baums je Feld (+1), 0 = kein Baum */
  treeAt: Int32Array;
  trees: Tree[];
  bushes: Bush[];
  /** Mitte der Insel: Ersatz-Zuhause */
  start: { x: number; y: number };
  plane: Plane;
  rivers: number;
  debris: Debris[];
  /** die verlassene Hütte (WL-AK-39) */
  hut: { x: number; y: number };
  /** angesengte Felder der Absturz-Schneise (WL-AK-46) */
  scorch: number[];
  /** kleine Seen: Mitte und Zahl der Felder (WL-AK-52) */
  lakes: { x: number; y: number; cells: number }[];
  /** Fischstellen in Flüssen und Seen (WL-AK-52) */
  fish: { x: number; y: number }[];
  /** versteckte Hügelhöhle mit Wichtel (WL-AK-64) */
  burrow: { x: number; y: number };
  /** Glühwürmchen-Schwärme im Wald (WL-AK-71) */
  fireflies: { x: number; y: number }[];
  /** Landschaft (WL-AK-80): Wasserfälle (Hangfeld + Richtung zum Wasser), Steinkreis, Burgruine */
  waterfalls: { x: number; y: number; dx: number; dy: number }[];
  stoneCircle: { x: number; y: number; stones: [number, number][] } | null;
  castle: {
    x: number;
    y: number;
    walls: [number, number][];
    tower: [number, number][];
    chest: { x: number; y: number };
  } | null;
  /** Leuchtturm an der Küste (WL-AK-93) */
  lighthouse: { x: number; y: number } | null;
  /** verlorene Sachen des Schlossgespensts, Reihenfolge wie GHOST_ITEMS (WL-AK-94) */
  relics: { x: number; y: number }[];
}

/** Hütte und Apfelbäume (WL-AK-39/40) */
export const HUT = { minStart: 40, minPlane: 15, see: 4 };
export const BURROW = { minStart: 40, minHut: 25, minPlane: 20, minHeight: 2, see: 3 };
export const APPLE_SHARE = 0.1;
/** Absturz-Schneise (WL-AK-46) */
export const SWATH = { min: 30, max: 40, halfWidth: 1.5 };

export const idx = (w: { size: number }, x: number, y: number) => y * w.size + x;
export const inside = (w: { size: number }, x: number, y: number) =>
  x >= 0 && y >= 0 && x < w.size && y < w.size;

/** Gelände begehbar (ohne Bäume, Zelte usw.) */
export function terrainWalkable(t: number): boolean {
  return t !== T.WATER && t !== T.ROCK && t !== T.SEA && t !== T.WRECK && t !== T.LAKE;
}
/** Süßwasser: Fluss oder See (Wassertiere, Fische) */
export const isFreshWater = (t: number) => t === T.WATER || t === T.LAKE;
export const isLand = (t: number) => t !== T.SEA;

function valueNoise(rand: Rand, size: number, cell: number) {
  const n = Math.ceil(size / cell) + 2;
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  const s = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const fx = x / cell;
    const fy = y / cell;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = s(fx - x0);
    const ty = s(fy - y0);
    const v = (i: number, j: number) => g[(j % n) * n + (i % n)]!;
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

const DIRS4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Höhen glätten: Nachbarn unterscheiden sich höchstens um 1 (keine Klippen). Zwei Durchläufe je Richtung genügen. */
function smoothHeights(w: World) {
  const { size, height } = w;
  let changed = true;
  while (changed) {
    changed = false;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        let lim = 255;
        if (x > 0) lim = Math.min(lim, height[i - 1]! + 1);
        if (y > 0) lim = Math.min(lim, height[i - size]! + 1);
        if (height[i]! > lim) {
          height[i] = lim;
          changed = true;
        }
      }
    for (let y = size - 1; y >= 0; y--)
      for (let x = size - 1; x >= 0; x--) {
        const i = y * size + x;
        let lim = 255;
        if (x < size - 1) lim = Math.min(lim, height[i + 1]! + 1);
        if (y < size - 1) lim = Math.min(lim, height[i + size]! + 1);
        if (height[i]! > lim) {
          height[i] = lim;
          changed = true;
        }
      }
  }
}

/** Nur die größte Landmasse bleibt, kleine Inselchen werden Meer. */
function keepMainland(w: World) {
  const n = w.size * w.size;
  const comp = new Int32Array(n).fill(-1);
  let best = -1;
  let bestSize = 0;
  let id = 0;
  const stack: number[] = [];
  for (let i = 0; i < n; i++) {
    if (comp[i] !== -1 || !isLand(w.terrain[i]!)) continue;
    let count = 0;
    comp[i] = id;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop()!;
      count++;
      const x = j % w.size;
      const y = (j / w.size) | 0;
      for (const [dx, dy] of DIRS4) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inside(w, nx, ny)) continue;
        const k = ny * w.size + nx;
        if (comp[k] === -1 && isLand(w.terrain[k]!)) {
          comp[k] = id;
          stack.push(k);
        }
      }
    }
    if (count > bestSize) {
      bestSize = count;
      best = id;
    }
    id++;
  }
  for (let i = 0; i < n; i++)
    if (isLand(w.terrain[i]!) && comp[i] !== best) {
      w.terrain[i] = T.SEA;
      w.height[i] = 0;
    }
}

/** Fluss vom Inland zur Küste (2 Felder breit), mit Furten und Brücken */
function carveRiver(w: World, rand: Rand, cx: number, cy: number): boolean {
  // Richtung zur nächsten Küste: grob nach außen
  let ang = Math.atan2(cy - w.size / 2, cx - w.size / 2) + (rand() - 0.5) * 0.8;
  let x = cx;
  let y = cy;
  const path: [number, number][] = [];
  for (let step = 0; step < w.size; step++) {
    ang += (rand() - 0.5) * 0.35;
    x += Math.cos(ang);
    y += Math.sin(ang);
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!inside(w, ix + 1, iy + 1) || !inside(w, ix, iy)) break;
    if (w.terrain[idx(w, ix, iy)] === T.SEA) {
      if (path.length < 25) return false;
      break;
    }
    path.push([ix, iy]);
  }
  if (path.length < 25) return false;
  for (const [px, py] of path)
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      const i = idx(w, px + dx, py + dy);
      if (w.terrain[i] === T.SEA) continue;
      w.terrain[i] = T.WATER;
      w.height[i] = 0;
    }
  return true;
}

function removeTree(w: World, ti: number) {
  const t = w.trees[ti]!;
  w.treeAt[idx(w, t.x, t.y)] = 0;
  t.x = -1;
  t.y = -1;
}

const open = (w: World, i: number) => terrainWalkable(w.terrain[i]!) && !w.treeAt[i];

/**
 * Felder ohne Baum, die zu Fuß erreichbar sind (ab Inselmitte).
 * Mit `bridged` zählen Flussfelder als überbrückbar (man kann dort Brücken bauen).
 */
export function reachable(w: World, bridged = false): Uint8Array {
  const seen = new Uint8Array(w.size * w.size);
  const s = idx(w, w.start.x, w.start.y);
  const q = [s];
  seen[s] = 1;
  while (q.length) {
    const i = q.pop()!;
    const x = i % w.size;
    const y = (i / w.size) | 0;
    for (const [dx, dy] of DIRS4) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inside(w, nx, ny)) continue;
      const j = ny * w.size + nx;
      if (!seen[j] && (open(w, j) || (bridged && w.terrain[j] === T.WATER))) {
        seen[j] = 1;
        q.push(j);
      }
    }
  }
  return seen;
}

/**
 * Erreichbarkeit herstellen: ein Dijkstra von allen erreichten Feldern aus; zu jedem
 * unerreichten freien Feld wird der günstigste Weg freigeräumt (Bäume weg, Wasser → Furt, Fels → Wiese).
 */
function connectAll(w: World) {
  const n = w.size * w.size;
  const reached = reachable(w, true);
  const cost = (i: number) => {
    const t = w.terrain[i]!;
    if (t === T.SEA || t === T.WRECK) return -1;
    if (t === T.WATER) return 1; // Fluss: dort kann man Brücken bauen
    if (t === T.ROCK) return 8;
    return w.treeAt[i] ? 2 : 1;
  };
  const dist = new Int32Array(n).fill(0x7fffffff);
  const prev = new Int32Array(n).fill(-1);
  const buckets: number[][] = [[]];
  for (let i = 0; i < n; i++)
    if (reached[i]) {
      dist[i] = 0;
      buckets[0]!.push(i);
    }
  for (let d = 0; d < buckets.length; d++) {
    const b = buckets[d];
    if (!b) continue;
    for (const i of b) {
      if (dist[i] !== d) continue;
      const x = i % w.size;
      const y = (i / w.size) | 0;
      for (const [dx, dy] of DIRS4) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inside(w, nx, ny)) continue;
        const j = ny * w.size + nx;
        const c = cost(j);
        if (c < 0) continue;
        const nd = d + c;
        if (nd < dist[j]!) {
          dist[j] = nd;
          prev[j] = i;
          (buckets[nd] ??= []).push(j);
        }
      }
    }
  }
  const done = reached;
  for (let i = 0; i < n; i++) {
    if (done[i] || !(open(w, i) || w.terrain[i] === T.WATER) || prev[i] === -1) continue;
    for (let j = i; j !== -1 && !done[j]; j = prev[j]!) {
      done[j] = 1;
      if (w.terrain[j] === T.ROCK) w.terrain[j] = T.GRASS;
      const ti = w.treeAt[j]!;
      if (ti) removeTree(w, ti - 1);
    }
  }
}

/** Flugzeugwrack auf ebenem Land, 5 × 3 Felder, Umgebung frei */
function placePlane(w: World, rand: Rand): Plane {
  const fits = (x: number, y: number) => {
    const h = w.height[idx(w, x, y)];
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        if (!inside(w, x + dx, y + dy)) return false;
        const i = idx(w, x + dx, y + dy);
        const t = w.terrain[i]!;
        if (t !== T.GRASS && t !== T.FOREST && t !== T.SAND) return false;
        if (w.height[i] !== h) return false;
      }
    return true;
  };
  let px = w.start.x;
  let py = w.start.y;
  for (let tries = 0; tries < 4000; tries++) {
    const x = SEA_MARGIN + 8 + Math.floor(rand() * (w.size - 2 * SEA_MARGIN - 16));
    const y = SEA_MARGIN + 8 + Math.floor(rand() * (w.size - 2 * SEA_MARGIN - 16));
    if (fits(x, y)) {
      px = x;
      py = y;
      break;
    }
  }
  const cells: [number, number][] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      cells.push([px + dx, py + dy]);
    }
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -4; dx <= 4; dx++) {
      const i = idx(w, px + dx, py + dy);
      if (w.terrain[i] === T.ROCK || w.terrain[i] === T.WATER) w.terrain[i] = T.GRASS;
      const ti = w.treeAt[i]!;
      if (ti) removeTree(w, ti - 1);
    }
  for (const [x, y] of cells) w.terrain[idx(w, x, y)] = T.WRECK;
  return { x: px, y: py, cells };
}

/** Trümmerspur: 15–25 Teile, 10–90 Felder vom Wrack, nahe am Wrack dichter (WL-AK-29) */
export const DEBRIS = { min: 15, max: 25, near: 10, far: 90 };
function placeDebris(w: World, rand: Rand): Debris[] {
  const n = DEBRIS.min + Math.floor(rand() * (DEBRIS.max - DEBRIS.min + 1));
  const dir = rand() * Math.PI * 2;
  const out: Debris[] = [];
  const used = new Set<number>();
  // nicht auf Beerensträucher: dort würde „Beeren pflücken“ das Ansehen verdecken
  const bush = new Set(w.bushes.map((b) => idx(w, b.x, b.y)));
  const ok = (x: number, y: number) => {
    if (!inside(w, x, y)) return false;
    const i = idx(w, x, y);
    const t = w.terrain[i]!;
    return (
      (t === T.GRASS || t === T.FOREST || t === T.SAND) &&
      !w.treeAt[i] &&
      !bush.has(i) &&
      !used.has(i)
    );
  };
  // Erst entlang der Spur; liegt sie z. B. über dem Meer, mit immer breiterem Fächer weitersuchen
  for (let k = 0; k < n * 200 && out.length < n; k++) {
    const f = Math.pow(rand(), 1.6); // mehr Teile nahe am Wrack
    const d = DEBRIS.near + f * (DEBRIS.far - DEBRIS.near);
    const spread = Math.min(Math.PI * 2, 0.7 + Math.floor(k / (n * 8)) * 0.6);
    const a = dir + (rand() - 0.5) * spread;
    const x = Math.round(w.plane.x + Math.cos(a) * d);
    const y = Math.round(w.plane.y + Math.sin(a) * d);
    // nächstes passendes Feld in der Nähe suchen
    let placed = false;
    for (let r = 0; r <= 3 && !placed; r++)
      for (let dy = -r; dy <= r && !placed; dy++)
        for (let dx = -r; dx <= r && !placed; dx++) {
          const px = x + dx;
          const py = y + dy;
          const dd = Math.hypot(px - w.plane.x, py - w.plane.y);
          if (dd < DEBRIS.near || dd > DEBRIS.far || !ok(px, py)) continue;
          used.add(idx(w, px, py));
          out.push({ x: px, y: py });
          placed = true;
        }
  }
  return out;
}

const DIRECTIONS = [
  "Osten",
  "Nordosten",
  "Norden",
  "Nordwesten",
  "Westen",
  "Südwesten",
  "Süden",
  "Südosten",
];

/** Hinweis eines Trümmerteils: Himmelsrichtung (Norden = oben am Bildschirm) und Entfernung */
/** Himmelsrichtung (8) einer Kachel-Richtung, Norden = oben im Bild (z. B. „Nordosten“) */
export function directionName(dx: number, dy: number): string {
  // isometrisch: Bildschirm-rechts = (dx − dy), Bildschirm-unten = (dx + dy) / 2
  const sx = dx - dy;
  const sy = (dx + dy) / 2;
  const ang = (Math.atan2(-sy, sx) * 180) / Math.PI;
  return DIRECTIONS[((Math.round(ang / 45) % 8) + 8) % 8]!;
}

export function debrisHint(
  w: World,
  x: number,
  y: number,
): { dir: string; dist: string; text: string } {
  const dx = w.plane.x - x;
  const dy = w.plane.y - y;
  const dir = directionName(dx, dy);
  const d = Math.hypot(dx, dy);
  const dist = d < 20 ? "ganz nah" : d < 50 ? "nicht mehr weit" : "noch weit weg";
  return { dir, dist, text: `Ein Stück Flugzeug! Die Spur führt nach ${dir} – ${dist}.` };
}

/** Weltgenerator: gleicher Seed → gleiche Insel (WL-AK-01). */
/** Richtung, aus der das Flugzeug kam: Mittel der Trümmerspur (WL-AK-46) */
export function swathDir(w: World): number {
  let dx = 0;
  let dy = 0;
  for (const d of w.debris) {
    const l = Math.hypot(d.x - w.plane.x, d.y - w.plane.y) || 1;
    dx += (d.x - w.plane.x) / l;
    dy += (d.y - w.plane.y) / l;
  }
  return Math.atan2(dy, dx);
}

/** Absturz-Schneise: angesengter Boden, umgeknickte Bäume, nichts wird entfernt (WL-AK-46) */
function placeSwath(w: World, rand: Rand) {
  const len = SWATH.min + Math.floor(rand() * (SWATH.max - SWATH.min + 1));
  const a = swathDir(w);
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const out = new Set<number>();
  const r = Math.ceil(len + 2);
  for (let y = w.plane.y - r; y <= w.plane.y + r; y++)
    for (let x = w.plane.x - r; x <= w.plane.x + r; x++) {
      if (!inside(w, x, y)) continue;
      const rx = x - w.plane.x;
      const ry = y - w.plane.y;
      const along = rx * ux + ry * uy;
      const across = Math.abs(-rx * uy + ry * ux);
      // vorne schmaler, am Wrack breiter (ungleichmäßiger Rand)
      const half = SWATH.halfWidth + (1 - along / len) * 0.8 + (rand() - 0.5) * 0.6;
      if (along < 0 || along > len || across > half) continue;
      const i = idx(w, x, y);
      const t = w.terrain[i];
      if (t !== T.GRASS && t !== T.FOREST && t !== T.SAND) continue;
      out.add(i);
      const ti = w.treeAt[i]!;
      if (ti) {
        const tree = w.trees[ti - 1]!;
        tree.fallen = true;
        tree.apple = false;
      }
    }
  w.scorch = [...out].sort((p, q) => p - q);
}

/** Zusätzliche steinige Furten über Flüsse (Feedback fb_9bwz2s9o, WL-AK-50) */
export const EXTRA_FORDS = { min: 3, max: 6, maxWidth: 4, spacing: 25 };
function addFords(w: World, rand: Rand) {
  const want = EXTRA_FORDS.min + Math.floor(rand() * (EXTRA_FORDS.max - EXTRA_FORDS.min + 1));
  const done: { x: number; y: number }[] = [];
  const land = (x: number, y: number) =>
    inside(w, x, y) && terrainWalkable(w.terrain[idx(w, x, y)]!);
  for (let k = 0; k < 6000 && done.length < want; k++) {
    const x = Math.floor(rand() * w.size);
    const y = Math.floor(rand() * w.size);
    if (w.terrain[idx(w, x, y)] !== T.WATER) continue;
    if (done.some((d) => Math.hypot(d.x - x, d.y - y) < EXTRA_FORDS.spacing)) continue;
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const) {
      // vom Feld aus rückwärts bis zum Ufer, dann vorwärts über das Wasser
      let sx = x;
      let sy = y;
      while (inside(w, sx - dx, sy - dy) && w.terrain[idx(w, sx - dx, sy - dy)] === T.WATER) {
        sx -= dx;
        sy -= dy;
      }
      const cells: number[] = [];
      let cx = sx;
      let cy = sy;
      while (inside(w, cx, cy) && w.terrain[idx(w, cx, cy)] === T.WATER && cells.length <= 5) {
        cells.push(idx(w, cx, cy));
        cx += dx;
        cy += dy;
      }
      if (cells.length > EXTRA_FORDS.maxWidth) continue;
      if (!land(sx - dx, sy - dy) || !land(cx, cy)) continue;
      for (const i of cells) w.terrain[i] = T.FORD;
      done.push({ x, y });
      break;
    }
  }
}

/** Kleine Seen (WL-AK-52) */
export const LAKES = { min: 3, max: 6, minCells: 12, maxCells: 60, seaGap: 2, spacing: 20 };
function placeLakes(w: World, rand: Rand) {
  const want = LAKES.min + Math.floor(rand() * (LAKES.max - LAKES.min + 1));
  const size = w.size;
  const blocked = new Uint8Array(size * size);
  for (const b of w.bushes) blocked[idx(w, b.x, b.y)] = 1;
  for (const d of w.debris) blocked[idx(w, d.x, d.y)] = 1;
  for (const [x, y] of w.plane.cells) blocked[idx(w, x, y)] = 1;
  for (const i of w.scorch) blocked[i] = 1;
  for (const [dx, dy] of [[0, 0], ...DIRS4] as const)
    if (inside(w, w.hut.x + dx, w.hut.y + dy)) blocked[idx(w, w.hut.x + dx, w.hut.y + dy)] = 1;
  const okCell = (x: number, y: number, h: number) => {
    if (x < 2 || y < 2 || x >= size - 2 || y >= size - 2) return false;
    const i = idx(w, x, y);
    const t = w.terrain[i];
    if ((t !== T.GRASS && t !== T.FOREST) || w.treeAt[i] || blocked[i] || w.height[i] !== h)
      return false;
    if (Math.hypot(x - w.start.x, y - w.start.y) < 8) return false;
    if (Math.hypot(x - w.plane.x, y - w.plane.y) < 6) return false;
    for (let dy = -LAKES.seaGap; dy <= LAKES.seaGap; dy++)
      for (let dx = -LAKES.seaGap; dx <= LAKES.seaGap; dx++)
        if (w.terrain[idx(w, x + dx, y + dy)] === T.SEA) return false;
    // nicht direkt an Fluss, Furt oder anderem See
    return DIRS4.every(([dx, dy]) => {
      const n = w.terrain[idx(w, x + dx, y + dy)];
      return n !== T.WATER && n !== T.FORD && n !== T.BRIDGE && n !== T.LAKE;
    });
  };
  for (let k = 0; k < 3000 && w.lakes.length < want; k++) {
    const cx = Math.floor(rand() * size);
    const cy = Math.floor(rand() * size);
    const rx = 2 + rand() * 2.5;
    const ry = 2 + rand() * 2.5;
    const wob = rand() * Math.PI * 2;
    if (!okCell(cx, cy, w.height[idx(w, cx, cy)]!)) continue;
    if (w.lakes.some((l) => Math.hypot(l.x - cx, l.y - cy) < LAKES.spacing)) continue;
    const h = w.height[idx(w, cx, cy)]!;
    const shape = (x: number, y: number) => {
      const a = Math.atan2(y - cy, x - cx);
      const r = 1 + 0.18 * Math.sin(a * 3 + wob);
      return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= r * r;
    };
    // zusammenhängendes Stück ab der Mitte
    const cells: number[] = [];
    const seen = new Set<number>([idx(w, cx, cy)]);
    const q: [number, number][] = [[cx, cy]];
    while (q.length) {
      const [x, y] = q.pop()!;
      cells.push(idx(w, x, y));
      for (const [dx, dy] of DIRS4) {
        const nx = x + dx;
        const ny = y + dy;
        const j = idx(w, nx, ny);
        if (seen.has(j) || !shape(nx, ny) || !okCell(nx, ny, h)) continue;
        seen.add(j);
        q.push([nx, ny]);
      }
    }
    if (cells.length < LAKES.minCells || cells.length > LAKES.maxCells) continue;
    const before = cells.map((i) => w.terrain[i]!);
    for (const i of cells) w.terrain[i] = T.LAKE;
    // darf nichts abschneiden: alle freien Nachbarn des Sees hängen schon in der Nähe zusammen
    if (!aroundConnected(w, cells)) {
      cells.forEach((i, k) => (w.terrain[i] = before[k]!));
      continue;
    }
    w.lakes.push({ x: cx, y: cy, cells: cells.length });
  }
}

/** Alle freien Felder rund um `cells` sind in einem Fenster um sie herum verbunden (wie reachable) */
function aroundConnected(w: World, cells: number[]): boolean {
  const pass = (i: number) => open(w, i) || w.terrain[i] === T.WATER;
  const border = new Set<number>();
  let x0 = w.size;
  let y0 = w.size;
  let x1 = 0;
  let y1 = 0;
  for (const i of cells) {
    const x = i % w.size;
    const y = (i / w.size) | 0;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
    for (const [dx, dy] of DIRS4) {
      const j = idx(w, x + dx, y + dy);
      if (pass(j)) border.add(j);
    }
  }
  if (!border.size) return true;
  const M = 8;
  const inWin = (x: number, y: number) =>
    inside(w, x, y) && x >= x0 - M && x <= x1 + M && y >= y0 - M && y <= y1 + M;
  const first = border.values().next().value!;
  const seen = new Set([first]);
  const q = [first];
  let found = 0;
  while (q.length) {
    const i = q.pop()!;
    if (border.has(i)) found++;
    const x = i % w.size;
    const y = (i / w.size) | 0;
    for (const [dx, dy] of DIRS4) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inWin(nx, ny)) continue;
      const j = ny * w.size + nx;
      if (!seen.has(j) && pass(j)) {
        seen.add(j);
        q.push(j);
      }
    }
  }
  return found === border.size;
}

/** Fischstellen: je See 1–2, an Flüssen etwa alle 20 Felder (WL-AK-52) */
export const FISH = { riverEvery: 20, riverGap: 10 };
function placeFish(w: World, rand: Rand) {
  const size = w.size;
  const river: number[] = [];
  for (let i = 0; i < size * size; i++) if (w.terrain[i] === T.WATER) river.push(i);
  // Flusslänge ≈ Felder / Breite (Flüsse sind etwa 2 Felder breit)
  const want = Math.max(3, Math.round(river.length / 2 / FISH.riverEvery));
  const spots: { x: number; y: number }[] = [];
  for (let k = 0; k < want * 30 && spots.length < want && river.length; k++) {
    const i = river[Math.floor(rand() * river.length)]!;
    const x = i % size;
    const y = (i / size) | 0;
    if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < FISH.riverGap)) continue;
    spots.push({ x, y });
  }
  for (const l of w.lakes) {
    const cells: number[] = [];
    for (let y = l.y - 6; y <= l.y + 6; y++)
      for (let x = l.x - 6; x <= l.x + 6; x++)
        if (inside(w, x, y) && w.terrain[idx(w, x, y)] === T.LAKE) cells.push(idx(w, x, y));
    const n = 1 + (rand() < 0.5 ? 1 : 0);
    const mine: { x: number; y: number }[] = [];
    for (let k = 0; k < 40 && mine.length < n; k++) {
      const i = cells[Math.floor(rand() * cells.length)]!;
      const x = i % size;
      const y = (i / size) | 0;
      if (mine.some((s) => Math.hypot(s.x - x, s.y - y) < 3)) continue;
      mine.push({ x, y });
    }
    spots.push(...mine);
  }
  w.fish = spots;
}

// --- Leuchtturm und Gespenster-Sachen (WL-AK-93/94) ------------------------------------
export const RELIC_SPACING = 15;
export const RELIC_COUNT = 5;

/** Felder der Landmarken (Steine, Burg), die schon belegt sind */
function landmarkTaken(w: World): Set<number> {
  const t = takenCells(w);
  for (const [x, y] of w.stoneCircle?.stones ?? []) t.add(idx(w, x, y));
  const c = w.castle;
  if (c) {
    for (const [x, y] of [...c.walls, ...c.tower]) t.add(idx(w, x, y));
    t.add(idx(w, c.chest.x, c.chest.y));
  }
  return t;
}

/** Genau ein Leuchtturm auf Sand direkt am Meer, der keinen Weg abschneidet */
function placeLighthouse(w: World, rand: Rand): World["lighthouse"] {
  const taken = landmarkTaken(w);
  const reach = reachable(w, true);
  const extra = [...(w.stoneCircle ? [w.stoneCircle] : []), ...(w.castle ? [w.castle.chest] : [])];
  // Nachbarn im Kreis: begehbare Nachbarn müssen ein zusammenhängendes Stück bilden
  const RING = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ] as const;
  const cand: { x: number; y: number }[] = [];
  for (let y = 2; y < w.size - 2; y++)
    for (let x = 2; x < w.size - 2; x++) {
      const i = idx(w, x, y);
      if (w.terrain[i] !== T.SAND || w.treeAt[i] || taken.has(i) || !reach[i]) continue;
      if (!DIRS4.some(([dx, dy]) => w.terrain[idx(w, x + dx, y + dy)] === T.SEA)) continue;
      if (!farFromAll(w, x, y, extra)) continue;
      const walk = RING.map(([dx, dy]) => {
        const j = idx(w, x + dx, y + dy);
        return terrainWalkable(w.terrain[j]!) && !w.treeAt[j] && !taken.has(j);
      });
      let changes = 0;
      for (let k = 0; k < 8; k++) if (walk[k] !== walk[(k + 1) % 8]) changes++;
      if (walk.filter(Boolean).length < 3 || changes > 2) continue;
      cand.push({ x, y });
    }
  if (!cand.length) return null;
  return cand[Math.floor(rand() * cand.length)]!;
}

/** Fünf verlorene Sachen auf erreichbaren Wiesen-, Wald- und Sandfeldern */
function placeRelics(w: World, rand: Rand): World["relics"] {
  const taken = landmarkTaken(w);
  if (w.lighthouse) taken.add(idx(w, w.lighthouse.x, w.lighthouse.y));
  const reach = reachable(w, true);
  const out: World["relics"] = [];
  for (let spacing = RELIC_SPACING; spacing >= 5 && out.length < RELIC_COUNT; spacing -= 5)
    for (let k = 0; k < 40_000 && out.length < RELIC_COUNT; k++) {
      const x = Math.floor(rand() * w.size);
      const y = Math.floor(rand() * w.size);
      if (!inside(w, x, y)) continue;
      const i = idx(w, x, y);
      const t = w.terrain[i];
      if (t !== T.GRASS && t !== T.FOREST && t !== T.SAND) continue;
      if (w.treeAt[i] || taken.has(i) || !reach[i]) continue;
      if (Math.hypot(x - w.start.x, y - w.start.y) < spacing) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.y - y) < spacing)) continue;
      out.push({ x, y });
    }
  return out;
}

// --- Landschaft (WL-AK-80) -----------------------------------------------------------
export const LANDSCAPE = {
  palmShare: 1 / 25,
  waterfalls: 8,
  fallSpacing: 15,
  fallHeight: 2,
  stoneR: 3,
  away: 30,
  castle: 7,
};
const DIRS8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** belegte Felder: Sträucher, Trümmer, Flugzeug, Hütte, Höhle, Glühwürmchen (Index) */
function takenCells(w: World): Set<number> {
  const t = new Set<number>();
  for (const b of w.bushes) t.add(idx(w, b.x, b.y));
  for (const d of w.debris) t.add(idx(w, d.x, d.y));
  for (const [x, y] of w.plane.cells) t.add(idx(w, x, y));
  for (const p of [w.hut, w.burrow, ...w.fireflies]) if (p.x >= 0) t.add(idx(w, p.x, p.y));
  return t;
}

/** Palmen auf Sand nahe am Meer, nicht direkt am Wasser; an das Ende der Baumliste */
function placePalms(w: World, rand: Rand) {
  const taken = takenCells(w);
  for (let y = 1; y < w.size - 1; y++)
    for (let x = 1; x < w.size - 1; x++) {
      const i = idx(w, x, y);
      if (w.terrain[i] !== T.SAND || w.treeAt[i] || taken.has(i)) continue;
      if (rand() >= LANDSCAPE.palmShare) continue;
      // nie direkt am Wasser und rundum begehbar (kein Engpass)
      if (DIRS8.some(([dx, dy]) => !terrainWalkable(w.terrain[idx(w, x + dx, y + dy)]!))) continue;
      let sea = false;
      for (let dy = -4; dy <= 4 && !sea; dy++)
        for (let dx = -4; dx <= 4 && !sea; dx++)
          if (inside(w, x + dx, y + dy) && w.terrain[idx(w, x + dx, y + dy)] === T.SEA) sea = true;
      if (!sea) continue;
      w.trees.push({ x, y, palm: true });
      w.treeAt[i] = w.trees.length;
    }
  // Palmen, die ein Feld abschneiden, wieder weg (alles bleibt erreichbar, WL-AK-01)
  for (let round = 0; round < 6; round++) {
    const reach = reachable(w, true);
    const drop = new Set<number>();
    for (let y = 1; y < w.size - 1; y++)
      for (let x = 1; x < w.size - 1; x++) {
        const i = idx(w, x, y);
        if (!terrainWalkable(w.terrain[i]!) || w.treeAt[i] || reach[i]) continue;
        for (const [dx, dy] of DIRS8) {
          const t = w.treeAt[idx(w, x + dx, y + dy)]!;
          if (t && w.trees[t - 1]!.palm) drop.add(t - 1);
        }
      }
    if (!drop.size) break;
    const keep = w.trees.filter((_, k) => !drop.has(k));
    w.trees.length = 0;
    w.trees.push(...keep);
    w.treeAt.fill(0);
    w.trees.forEach((t, k) => (w.treeAt[idx(w, t.x, t.y)] = k + 1));
  }
}

/** Wasserfälle: wo ein Fluss oder See an einem steilen Hang (Höhe ≥ 2) vorbeifließt */
function placeWaterfalls(w: World, rand: Rand): World["waterfalls"] {
  const cand: World["waterfalls"] = [];
  for (let y = 1; y < w.size - 1; y++)
    for (let x = 1; x < w.size - 1; x++) {
      const t = w.terrain[idx(w, x, y)];
      if (t !== T.WATER && t !== T.LAKE) continue;
      for (const [dx, dy] of DIRS4) {
        const j = idx(w, x + dx, y + dy);
        const tj = w.terrain[j];
        if (
          (tj === T.GRASS || tj === T.FOREST || tj === T.ROCK) &&
          w.height[j]! >= LANDSCAPE.fallHeight &&
          !w.treeAt[j]
        )
          cand.push({ x: x + dx, y: y + dy, dx: -dx, dy: -dy });
      }
    }
  const out: World["waterfalls"] = [];
  while (cand.length && out.length < LANDSCAPE.waterfalls) {
    const c = cand.splice(Math.floor(rand() * cand.length), 1)[0]!;
    if (out.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < LANDSCAPE.fallSpacing)) continue;
    out.push(c);
  }
  return out;
}

function farFromAll(w: World, x: number, y: number, extra: { x: number; y: number }[] = []) {
  return [w.start, w.hut, w.burrow, ...extra].every(
    (p) => p.x < 0 || Math.hypot(p.x - x, p.y - y) >= LANDSCAPE.away,
  );
}

/** Genau ein Steinkreis auf einer großen Wiese */
function placeStoneCircle(w: World, rand: Rand): World["stoneCircle"] {
  const taken = takenCells(w);
  const reach = reachable(w, true);
  const R = LANDSCAPE.stoneR;
  const ok = (cx: number, cy: number) => {
    if (!farFromAll(w, cx, cy) || !reach[idx(w, cx, cy)]) return false;
    for (let dy = -R - 1; dy <= R + 1; dy++)
      for (let dx = -R - 1; dx <= R + 1; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (!inside(w, x, y)) return false;
        const i = idx(w, x, y);
        if (w.terrain[i] !== T.GRASS || w.treeAt[i] || taken.has(i)) return false;
      }
    return true;
  };
  for (let k = 0; k < 30_000; k++) {
    const cx = Math.floor(rand() * w.size);
    const cy = Math.floor(rand() * w.size);
    if (!ok(cx, cy)) continue;
    const stones: [number, number][] = [];
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      stones.push([cx + Math.round(Math.cos(a) * R), cy + Math.round(Math.sin(a) * R)]);
    }
    return { x: cx, y: cy, stones };
  }
  return null;
}

/** Genau eine kleine Burgruine auf einem Hügel, mit Lücken in den Mauern und halbem Turm */
function placeCastle(w: World, rand: Rand): World["castle"] {
  const taken = takenCells(w);
  for (const [x, y] of w.stoneCircle?.stones ?? []) taken.add(idx(w, x, y));
  const reach = reachable(w, true);
  const N = LANDSCAPE.castle;
  const extra = w.stoneCircle ? [w.stoneCircle] : [];
  const ok = (x0: number, y0: number, minH: number) => {
    const cx = x0 + 3;
    const cy = y0 + 3;
    if (!farFromAll(w, cx, cy, extra) || w.height[idx(w, cx, cy)]! < minH) return false;
    for (let dy = -1; dy <= N; dy++)
      for (let dx = -1; dx <= N; dx++) {
        const x = x0 + dx;
        const y = y0 + dy;
        if (!inside(w, x, y)) return false;
        const i = idx(w, x, y);
        const t = w.terrain[i];
        if ((t !== T.GRASS && t !== T.FOREST) || taken.has(i)) return false;
      }
    // Truhe, ihr Umfeld und die vier Tore frei von Bäumen und erreichbar; im Rest der Ruine
    // dürfen Bäume stehen (dort fehlen dann Mauerstücke)
    const keepFree: [number, number][] = [
      [cx, cy],
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
      [x0 + 3, y0],
      [x0 + 3, y0 + N - 1],
      [x0, y0 + 3],
      [x0 + N - 1, y0 + 3],
      [x0 + 3, y0 - 1],
      [x0 + 3, y0 + N],
      [x0 - 1, y0 + 3],
      [x0 + N, y0 + 3],
    ];
    return keepFree.every(([x, y]) => {
      const i = idx(w, x, y);
      return !w.treeAt[i] && reach[i] === 1;
    });
  };
  for (let k = 0; k < 60_000; k++) {
    const x0 = Math.floor(rand() * (w.size - N));
    const y0 = Math.floor(rand() * (w.size - N));
    // erst auf einem Hügel suchen, notfalls auf Höhe 1
    if (!ok(x0, y0, k < 40_000 ? 2 : 1)) continue;
    const walls: [number, number][] = [];
    const tower = (
      [
        [x0, y0],
        [x0 + 1, y0],
        [x0, y0 + 1],
        [x0 + 1, y0 + 1],
      ] as [number, number][]
    ).filter(([x, y]) => !w.treeAt[idx(w, x, y)]);
    const isTower = (x: number, y: number) => tower.some(([a, b]) => a === x && b === y);
    // Tor in der Mitte jeder Seite, dazu ein paar eingestürzte Stellen
    for (let k2 = 0; k2 < N; k2++)
      for (const [x, y] of [
        [x0 + k2, y0],
        [x0 + k2, y0 + N - 1],
        [x0, y0 + k2],
        [x0 + N - 1, y0 + k2],
      ] as const) {
        if (isTower(x, y) || walls.some(([a, b]) => a === x && b === y)) continue;
        if (w.treeAt[idx(w, x, y)]) continue;
        const mid = k2 === 3;
        if (mid || rand() < 0.2) continue;
        walls.push([x, y]);
      }
    return { x: x0, y: y0, walls, tower, chest: { x: x0 + 3, y: y0 + 3 } };
  }
  return null;
}

export const FIREFLIES = { min: 30, max: 50, spacing: 6 };
/** Glühwürmchen-Schwärme auf freien Waldfeldern, mit eigenem Zufall (WL-AK-71) */
function placeFireflies(w: World, rand: Rand): { x: number; y: number }[] {
  const area = (w.size / 256) ** 2;
  const want = Math.max(
    3,
    Math.round((FIREFLIES.min + Math.floor(rand() * (FIREFLIES.max - FIREFLIES.min + 1))) * area),
  );
  const out: { x: number; y: number }[] = [];
  for (let k = 0; k < 40_000 && out.length < want; k++) {
    const x = Math.floor(rand() * w.size);
    const y = Math.floor(rand() * w.size);
    const i = idx(w, x, y);
    if (w.terrain[i] !== T.FOREST || w.treeAt[i]) continue;
    if ((x === w.hut.x && y === w.hut.y) || (x === w.burrow.x && y === w.burrow.y)) continue;
    if (out.some((f) => Math.hypot(f.x - x, f.y - y) < FIREFLIES.spacing)) continue;
    out.push({ x, y });
  }
  return out;
}

/** Genau eine versteckte Hügelhöhle: auf einem Hügel, weit weg von allem, erreichbar (WL-AK-64) */
function placeBurrow(w: World, rand: Rand): { x: number; y: number } {
  const size = w.size;
  const minStart = Math.min(BURROW.minStart, Math.floor(size * 0.16));
  const reach = reachable(w, true);
  const taken = new Set<number>();
  for (const b of w.bushes) taken.add(idx(w, b.x, b.y));
  for (const d of w.debris) taken.add(idx(w, d.x, d.y));
  for (const [x, y] of w.plane.cells) taken.add(idx(w, x, y));
  for (const [dx, dy] of [[0, 0], ...DIRS4] as const)
    if (inside(w, w.hut.x + dx, w.hut.y + dy)) taken.add(idx(w, w.hut.x + dx, w.hut.y + dy));
  const ok = (x: number, y: number, strict: boolean) => {
    if (!inside(w, x, y)) return false;
    const i = idx(w, x, y);
    const t = w.terrain[i];
    if ((t !== T.GRASS && t !== T.FOREST) || w.treeAt[i] || taken.has(i)) return false;
    if (w.height[i]! < BURROW.minHeight) return false;
    if (strict) {
      if (Math.hypot(x - w.start.x, y - w.start.y) < minStart) return false;
      if (Math.hypot(x - w.hut.x, y - w.hut.y) < BURROW.minHut) return false;
      if (Math.hypot(x - w.plane.x, y - w.plane.y) < BURROW.minPlane) return false;
    }
    // mindestens ein Nachbar erreichbar und frei, damit man hinkommt
    return DIRS4.some(([dx, dy]) => {
      const j = idx(w, x + dx, y + dy);
      return inside(w, x + dx, y + dy) && reach[j] === 1 && open(w, j) && !taken.has(j);
    });
  };
  for (let k = 0; k < 20_000; k++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    if (ok(x, y, true)) return { x, y };
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (ok(x, y, false)) return { x, y };
  return { x: -1, y: -1 };
}

/** Genau eine Hütte: frei, weit weg von Start und Flugzeug, erreichbar (WL-AK-39) */
function placeHut(w: World, rand: Rand): { x: number; y: number } {
  const size = w.size;
  const minStart = Math.min(HUT.minStart, Math.floor(size * 0.16));
  const reach = reachable(w, true);
  const bush = new Set(w.bushes.map((b) => idx(w, b.x, b.y)));
  const debris = new Set(w.debris.map((d) => idx(w, d.x, d.y)));
  const plane = new Set(w.plane.cells.map(([x, y]) => idx(w, x, y)));
  const ok = (x: number, y: number, planeDist: number) => {
    if (!inside(w, x, y)) return false;
    const i = idx(w, x, y);
    const t = w.terrain[i];
    if ((t !== T.GRASS && t !== T.FOREST) || w.treeAt[i] || bush.has(i) || debris.has(i))
      return false;
    if (plane.has(i) || Math.hypot(x - w.start.x, y - w.start.y) < minStart) return false;
    if (Math.hypot(x - w.plane.x, y - w.plane.y) < planeDist) return false;
    // mindestens ein Nachbar erreichbar und frei, damit man an die Kiste kommt
    return DIRS4.some(([dx, dy]) => {
      const j = idx(w, x + dx, y + dy);
      return inside(w, x + dx, y + dy) && reach[j] === 1 && !w.treeAt[j] && open(w, j);
    });
  };
  for (let k = 0; k < 20_000; k++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    if (ok(x, y, HUT.minPlane)) return { x, y };
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (ok(x, y, 0)) return { x, y };
  return { x: w.start.x + 1, y: w.start.y };
}

export function generateWorld(seed: number, size = SIZE): World {
  const rand = rng(seed);
  const n = size * size;
  const w: World = {
    seed,
    size,
    terrain: new Uint8Array(n),
    height: new Uint8Array(n),
    treeAt: new Int32Array(n),
    trees: [],
    bushes: [],
    start: { x: size >> 1, y: size >> 1 },
    plane: { x: 0, y: 0, cells: [] },
    rivers: 0,
    debris: [],
    hut: { x: -1, y: -1 },
    scorch: [],
    lakes: [],
    fish: [],
    burrow: { x: -1, y: -1 },
    fireflies: [],
    waterfalls: [],
    stoneCircle: null,
    castle: null,
    lighthouse: null,
    relics: [],
  };
  const coast = valueNoise(rand, size, size / 6);
  const coastFine = valueNoise(rand, size, size / 20);
  const hNoise = valueNoise(rand, size, 20);
  const hDetail = valueNoise(rand, size, 7);
  const fNoise = valueNoise(rand, size, 14);
  const c = size / 2;
  const inner = c - SEA_MARGIN;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      // Insel: Abstand zur Mitte, verbeult durch Rauschen → Buchten und Landzungen
      const d = Math.hypot(x - c, y - c) / inner;
      const shape = d + (coast(x, y) - 0.5) * 0.55 + (coastFine(x, y) - 0.5) * 0.2;
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      if (shape > 0.86 || edge < SEA_MARGIN) {
        w.terrain[i] = T.SEA;
        w.height[i] = 0;
        continue;
      }
      const h = hNoise(x, y) * 0.75 + hDetail(x, y) * 0.25;
      const inland = Math.max(0, Math.min(1, (0.86 - shape) * 4)); // Küste flach
      const hh = h * inland;
      w.height[i] = hh < 0.42 ? 0 : hh < 0.55 ? 1 : hh < 0.65 ? 2 : 3;
      w.terrain[i] = fNoise(x, y) > 0.48 ? T.FOREST : T.GRASS;
    }
  keepMainland(w);
  // Inselmitte (Ersatz-Zuhause): nächstes Landfeld zur Kartenmitte
  for (let r = 0; r < size / 2; r++) {
    let found = false;
    for (let dy = -r; dy <= r && !found; dy++)
      for (let dx = -r; dx <= r && !found; dx++) {
        const t = w.terrain[idx(w, c + dx, c + dy)]!;
        if (t === T.GRASS || t === T.FOREST) {
          w.start = { x: c + dx, y: c + dy };
          found = true;
        }
      }
    if (found) break;
  }
  // Berge: einige Felshaufen
  const mountains = 2 + Math.floor(rand() * 3);
  for (let m = 0; m < mountains; m++) {
    const cx = SEA_MARGIN + 20 + Math.floor(rand() * (size - 2 * SEA_MARGIN - 40));
    const cy = SEA_MARGIN + 20 + Math.floor(rand() * (size - 2 * SEA_MARGIN - 40));
    if (w.terrain[idx(w, cx, cy)] === T.SEA) continue;
    const r = 3 + rand() * 5;
    for (let y = Math.floor(cy - r - 3); y <= cy + r + 3; y++)
      for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
        if (!inside(w, x, y)) continue;
        const i = idx(w, x, y);
        if (w.terrain[i] === T.SEA) continue;
        const dd = Math.hypot(x - cx, y - cy);
        if (dd <= r) {
          w.terrain[i] = T.ROCK;
          w.height[i] = 3;
        } else if (dd <= r + 3) w.height[i] = Math.max(w.height[i]!, 2);
      }
  }
  // Flüsse: 3–5, vom Inland zur Küste
  const want = 3 + Math.floor(rand() * 3);
  for (let tries = 0; tries < 60 && w.rivers < want; tries++) {
    const a = rand() * Math.PI * 2;
    const r = rand() * inner * 0.35;
    const sx = Math.round(c + Math.cos(a) * r);
    const sy = Math.round(c + Math.sin(a) * r);
    if (w.terrain[idx(w, sx, sy)] === T.SEA) continue;
    if (carveRiver(w, rand, sx, sy)) w.rivers++;
  }
  smoothHeights(w);
  // Strand: Land neben dem Meer wird Sand und flach
  for (let y = 1; y < size - 1; y++)
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      const t = w.terrain[i]!;
      if (t !== T.GRASS && t !== T.FOREST) continue;
      let sea = false;
      for (let dy = -2; dy <= 2 && !sea; dy++)
        for (let dx = -2; dx <= 2 && !sea; dx++)
          if (inside(w, x + dx, y + dy) && w.terrain[idx(w, x + dx, y + dy)] === T.SEA) sea = true;
      if (sea) {
        w.terrain[i] = T.SAND;
        w.height[i] = 0;
      } else if (
        DIRS4.some(([dx, dy]) => w.terrain[idx(w, x + dx, y + dy)] === T.WATER) &&
        rand() < 0.5
      )
        w.terrain[i] = T.SAND;
    }
  smoothHeights(w);
  // Bäume
  for (let i = 0; i < n; i++) {
    const t = w.terrain[i];
    const p = t === T.FOREST ? 0.5 : t === T.GRASS ? 0.04 : 0;
    if (p && rand() < p) {
      w.trees.push({ x: i % size, y: (i / size) | 0 });
      w.treeAt[i] = w.trees.length;
    }
  }
  // Inselmitte frei
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const i = idx(w, w.start.x + dx, w.start.y + dy);
      const ti = w.treeAt[i]!;
      if (ti) removeTree(w, ti - 1);
      if (!terrainWalkable(w.terrain[i]!)) w.terrain[i] = T.GRASS;
    }
  w.plane = placePlane(w, rand);
  // Beerensträucher verstreut
  for (let i = 0; i < n; i++) {
    const t = w.terrain[i];
    if ((t === T.GRASS || t === T.FOREST) && !w.treeAt[i] && rand() < 0.014)
      w.bushes.push({ x: i % size, y: (i / size) | 0 });
  }
  connectAll(w);
  w.debris = placeDebris(w, rand);
  // eigener Zufall, damit Inseln und Trümmer gleich bleiben wie vor der Hütte
  const extra = rng(seed ^ 0x48757474);
  w.hut = placeHut(w, extra);
  w.trees = w.trees.filter((t) => t.x >= 0);
  for (const t of w.trees) if (extra() < APPLE_SHARE) t.apple = true;
  w.treeAt.fill(0);
  w.trees.forEach((t, k) => (w.treeAt[idx(w, t.x, t.y)] = k + 1));
  // ganz zum Schluss und mit eigenem Zufall: alles andere bleibt, wie es war
  placeSwath(w, rng(seed ^ 0x53636831));
  addFords(w, rng(seed ^ 0x466f7264));
  placeLakes(w, rng(seed ^ 0x5365656e));
  placeFish(w, rng(seed ^ 0x46697368));
  w.burrow = placeBurrow(w, rng(seed ^ 0x486f626c));
  w.fireflies = placeFireflies(w, rng(seed ^ 0x476c7568));
  // Landschaft ganz zum Schluss, jeweils mit eigenem Zufall (WL-AK-80)
  placePalms(w, rng(seed ^ 0x50616c6d));
  w.waterfalls = placeWaterfalls(w, rng(seed ^ 0x46616c6c));
  w.stoneCircle = placeStoneCircle(w, rng(seed ^ 0x53746f6e));
  w.castle = placeCastle(w, rng(seed ^ 0x43617374));
  // Leuchtturm und Sachen des Schlossgespensts (WL-AK-93/94), wieder mit eigenem Zufall
  w.lighthouse = placeLighthouse(w, rng(seed ^ 0x4c696768));
  w.relics = w.castle ? placeRelics(w, rng(seed ^ 0x47656973)) : [];
  return w;
}
