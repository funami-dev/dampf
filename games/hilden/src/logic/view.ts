// Ansicht (Kamera), Link-Format, Grenzen und Kachel-Auswahl – reine Logik ohne Three.js.
// Koordinaten: Meter relativ zum Mittelpunkt von Hilden, x = Ost, y = Nord, z = oben.

export interface View {
  /** Blickpunkt am Boden */
  x: number;
  y: number;
  /** Abstand der Kamera zum Blickpunkt (m) */
  h: number;
  /** Neigung: 0 = senkrecht von oben, größer = schräger (Grad) */
  tilt: number;
  /** Drehung: Blickrichtung, 0 = nach Norden, 90 = nach Osten (Grad) */
  rot: number;
}

export interface Grid {
  x0: number;
  y0: number;
  size: number;
  cols: number;
  rows: number;
}

export type Pt = [number, number];

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const LIMITS = { minH: 40, maxH: 4200, minTilt: 0, maxTilt: 72 } as const;
export const START_VIEW: View = Object.freeze({ x: -40, y: 20, h: 720, tilt: 52, rot: 0 });
/** Ab dieser Entfernung (m) wird eine Kachel vereinfacht gezeichnet. */
export const LOD_DIST = 1500;
/** Weiter als so weit (m, waagerecht) wird nichts geladen. */
export const FAR = 3800;

export function boundsOf(points: Pt[], margin = 0): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX: minX - margin, minY: minY - margin, maxX: maxX + margin, maxY: maxY + margin };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap = (deg: number) => ((deg % 360) + 360) % 360;

export function clampView(v: View, b: Bounds): View {
  return {
    x: clamp(v.x, b.minX, b.maxX),
    y: clamp(v.y, b.minY, b.maxY),
    h: clamp(v.h, LIMITS.minH, LIMITS.maxH),
    tilt: clamp(v.tilt, LIMITS.minTilt, LIMITS.maxTilt),
    rot: wrap(v.rot),
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const rotR = (n: number) => {
  const r = r1(wrap(n));
  return r >= 360 ? 0 : r;
};

/** Ansicht → `#x,y,h,neigung,drehung` */
export function viewToHash(v: View): string {
  return `#${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.h)},${r1(v.tilt)},${rotR(v.rot)}`;
}

/** `#x,y,h,neigung,drehung` → Ansicht (begrenzt) oder null, wenn kaputt. */
export function hashToView(hash: string, b: Bounds): View | null {
  const parts = hash.replace(/^#/, "").split(",");
  if (parts.length !== 5) return null;
  const n = parts.map((p) => (p.trim() === "" ? NaN : Number(p)));
  if (!n.every(Number.isFinite)) return null;
  const [x, y, h, tilt, rot] = n as [number, number, number, number, number];
  return clampView({ x, y, h, tilt, rot }, b);
}

/** Gerundete Ansicht, wie sie im Link steht. */
export const roundView = (v: View): View => ({
  x: Math.round(v.x),
  y: Math.round(v.y),
  h: Math.round(v.h),
  tilt: r1(v.tilt),
  rot: rotR(v.rot),
});

export type Vec3 = [number, number, number];
const rad = (d: number) => (d * Math.PI) / 180;

/** Kamera-Position (x Ost, y Nord, z oben) */
export function cameraPos(v: View): Vec3 {
  const t = rad(v.tilt);
  const r = rad(v.rot);
  const back = v.h * Math.sin(t);
  return [v.x - Math.sin(r) * back, v.y - Math.cos(r) * back, v.h * Math.cos(t)];
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: Vec3): Vec3 => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));

/** Bodenfläche (Viereck), die die Kamera sieht – bis höchstens FAR Meter entfernt. */
export function footprint(v: View, aspect: number, fovDeg: number, pad = 1.15): Pt[] {
  const cam = cameraPos(v);
  const f = norm(sub([v.x, v.y, 0], cam));
  // „rechts“: waagerecht, senkrecht zur Blickrichtung (auch beim Blick senkrecht nach unten)
  const r = rad(v.rot);
  const right: Vec3 = [Math.cos(r), -Math.sin(r), 0];
  const up = cross(right, f);
  const ty = Math.tan(rad(fovDeg) / 2) * pad;
  const tx = ty * aspect;
  const out: Pt[] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    const d = norm(add(add(f, mul(right, sx * tx)), mul(up, sy * ty)));
    let p: Pt;
    const horiz = Math.hypot(d[0], d[1]) || 1;
    if (d[2] < -1e-6) {
      const s = cam[2] / -d[2];
      p = [cam[0] + d[0] * s, cam[1] + d[1] * s];
      const dist = Math.hypot(p[0] - cam[0], p[1] - cam[1]);
      if (dist > FAR) p = [cam[0] + (d[0] / horiz) * FAR, cam[1] + (d[1] / horiz) * FAR];
    } else {
      p = [cam[0] + (d[0] / horiz) * FAR, cam[1] + (d[1] / horiz) * FAR];
    }
    out.push(p);
  }
  return out;
}

export function pointInPolygon([x, y]: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function segmentsCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(c, d, a);
  const d2 = o(c, d, b);
  const d3 = o(a, b, c);
  const d4 = o(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Schneidet das Rechteck das Polygon (oder liegt darin / umgekehrt)? */
export function rectHitsPolygon(r: Bounds, poly: Pt[]): boolean {
  const inRect = ([x, y]: Pt) => x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY;
  if (poly.some(inRect)) return true;
  const corners: Pt[] = [
    [r.minX, r.minY],
    [r.maxX, r.minY],
    [r.maxX, r.maxY],
    [r.minX, r.maxY],
  ];
  if (corners.some((c) => pointInPolygon(c, poly))) return true;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    for (let k = 0; k < 4; k++)
      if (segmentsCross(a, b, corners[k]!, corners[(k + 1) % 4]!)) return true;
  }
  return false;
}

export const tileKey = (i: number, j: number) => `${i}_${j}`;

export function tileRect(g: Grid, i: number, j: number): Bounds {
  const minX = g.x0 + i * g.size;
  const minY = g.y0 + j * g.size;
  return { minX, minY, maxX: minX + g.size, maxY: minY + g.size };
}

export interface Pick {
  key: string;
  i: number;
  j: number;
  /** 0 = voll, 1 = vereinfacht */
  lod: 0 | 1;
  dist: number;
}

/** Sichtbare Kacheln (nur vorhandene), nach Entfernung sortiert. */
export function selectTiles(
  v: View,
  aspect: number,
  fovDeg: number,
  g: Grid,
  available: Set<string>,
): Pick[] {
  const poly = footprint(v, aspect, fovDeg);
  const cam = cameraPos(v);
  const out: Pick[] = [];
  for (let i = 0; i < g.cols; i++) {
    for (let j = 0; j < g.rows; j++) {
      const key = tileKey(i, j);
      if (!available.has(key)) continue;
      const r = tileRect(g, i, j);
      if (!rectHitsPolygon(r, poly)) continue;
      // Abstand zum nächsten Punkt der Kachel
      const nx = Math.min(r.maxX, Math.max(r.minX, cam[0]));
      const ny = Math.min(r.maxY, Math.max(r.minY, cam[1]));
      const dist = Math.hypot(nx - cam[0], ny - cam[1], cam[2]);
      out.push({ key, i, j, lod: dist > LOD_DIST ? 1 : 0, dist });
    }
  }
  return out.sort((a, b) => a.dist - b.dist);
}

/** Weicher Flug von a nach b, t ∈ [0, 1]. Drehung auf dem kürzeren Weg. */
export function lerpView(a: View, b: View, t: number): View {
  const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  let dr = wrap(b.rot - a.rot);
  if (dr > 180) dr -= 360;
  // Beim Flug kurz etwas höher gehen, damit man sieht, wohin es geht
  const lift = Math.sin(Math.PI * e) * Math.min(800, Math.hypot(b.x - a.x, b.y - a.y) * 0.35);
  return {
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e,
    h: a.h + (b.h - a.h) * e + lift,
    tilt: a.tilt + (b.tilt - a.tilt) * e,
    rot: wrap(a.rot + dr * e),
  };
}
