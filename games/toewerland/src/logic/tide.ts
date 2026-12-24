/**
 * Gezeitenrechnung aus harmonischen Konstanten (Spec Töwerland, Abschnitt „Tide“).
 * Wasserstand h(t) = Z0 + Σ f·A·cos(V + u − g) mit astronomischen Argumenten nach Doodson.
 * Reine Rechnung, kein Netz nötig.
 */

export interface Constituent {
  /** Name (M2, S2 …) */
  name: string;
  /** Amplitude in cm */
  amp: number;
  /** Phase (Greenwich) in Grad */
  phase: number;
}

export interface TideModel {
  /** Mittlerer Wasserstand in cm über NHN */
  z0: number;
  constituents: Constituent[];
  /** Herkunft der Werte (wird im Menü angezeigt) */
  source: string;
}

/**
 * Konstanten für den Pegel **Norderney Riffgat** (nächster Dauerpegel bei Juist), bestimmt per
 * Ausgleichsrechnung aus 31 Tagen Minutenwerten (PEGELONLINE, WSV, 19.11.–20.12.2026; Pegelnull
 * −5,00 m NHN). Windstau wurde vorher herausgerechnet (gleitendes 24-h-50-min-Mittel).
 * K2, P1, NU2 und 2N2 lassen sich in 31 Tagen nicht trennen und sind über übliche Verhältnisse
 * an S2, K1 und N2 gekoppelt. Siehe `data-tools/tide_fit.ts`.
 */
export const NORDERNEY_RIFFGAT: TideModel = {
  z0: 4.7,
  source: "Pegel Norderney Riffgat (PEGELONLINE, WSV), eigene Auswertung",
  constituents: [
    { name: "M2", amp: 108.9, phase: 284 },
    { name: "S2", amp: 28.8, phase: 346 },
    { name: "K2", amp: 7.8, phase: 346 },
    { name: "N2", amp: 19.2, phase: 264 },
    { name: "NU2", amp: 3.6, phase: 264 },
    { name: "2N2", amp: 2.5, phase: 264 },
    { name: "MU2", amp: 8.9, phase: 21 },
    { name: "L2", amp: 13.3, phase: 281 },
    { name: "K1", amp: 6.2, phase: 194 },
    { name: "P1", amp: 2, phase: 194 },
    { name: "O1", amp: 8.4, phase: 25 },
    { name: "M4", amp: 2.4, phase: 63 },
    { name: "MS4", amp: 2.9, phase: 106 },
    { name: "MN4", amp: 1.6, phase: 20 },
    { name: "M6", amp: 7, phase: 198 },
    { name: "2MS6", amp: 5.8, phase: 255 },
    { name: "M8", amp: 0.9, phase: 18 },
  ],
};

const RAD = Math.PI / 180;

/** Doodson-Zahlen (τ, s, h, p, N′, p1) und Phasenzuschlag in Grad. */
const DOODSON: Record<string, [number, number, number, number, number, number, number]> = {
  M2: [2, 0, 0, 0, 0, 0, 0],
  S2: [2, 2, -2, 0, 0, 0, 0],
  N2: [2, -1, 0, 1, 0, 0, 0],
  K2: [2, 2, 0, 0, 0, 0, 0],
  MU2: [2, -2, 2, 0, 0, 0, 0],
  "2N2": [2, -2, 0, 2, 0, 0, 0],
  NU2: [2, -1, 2, -1, 0, 0, 0],
  L2: [2, 1, 0, -1, 0, 0, 180],
  K1: [1, 1, 0, 0, 0, 0, 90],
  O1: [1, -1, 0, 0, 0, 0, -90],
  P1: [1, 1, -2, 0, 0, 0, -90],
  M4: [4, 0, 0, 0, 0, 0, 0],
  MS4: [4, 2, -2, 0, 0, 0, 0],
  MN4: [4, -1, 0, 1, 0, 0, 0],
  M6: [6, 0, 0, 0, 0, 0, 0],
  "2MS6": [6, 2, -2, 0, 0, 0, 0],
  M8: [8, 0, 0, 0, 0, 0, 0],
};

/** Astronomische Grundgrößen in Grad für einen Zeitpunkt (ms seit 1970, UTC). */
export function astro(ms: number) {
  const jd = ms / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  const hoursUT = (((ms / 3600000) % 24) + 24) % 24;
  const s = 218.3164477 + 481267.88123421 * T;
  const h = 280.46646 + 36000.76983 * T;
  const p = 83.3532465 + 4069.0137287 * T;
  const N = 125.04452 - 1934.136261 * T;
  const p1 = 282.94 + 1.7192 * T;
  const tau = 15 * hoursUT + 180 + h - s;
  return { tau, s, h, p, N, p1 };
}

/** Knotenfaktor f und Knotenwinkel u (Grad) nach der üblichen Näherung. */
function nodal(name: string, N: number): [number, number] {
  const c = Math.cos(N * RAD);
  const sn = Math.sin(N * RAD);
  const m2: [number, number] = [1 - 0.037 * c, -2.1 * sn];
  switch (name) {
    case "M2":
    case "N2":
    case "MU2":
    case "2N2":
    case "NU2":
    case "L2":
      return m2;
    case "M4":
    case "MN4":
      return [m2[0] ** 2, 2 * m2[1]];
    case "MS4":
      return m2;
    case "M6":
      return [m2[0] ** 3, 3 * m2[1]];
    case "2MS6":
      return [m2[0] ** 2, 2 * m2[1]];
    case "M8":
      return [m2[0] ** 4, 4 * m2[1]];
    case "K1":
      return [1.006 + 0.115 * c, -8.9 * sn];
    case "O1":
      return [1.009 + 0.187 * c, 10.8 * sn];
    case "K2":
      return [1.024 + 0.286 * c, -17.7 * sn];
    default:
      return [1, 0];
  }
}

/** Wasserstand in cm über NHN zum Zeitpunkt ms (UTC). */
export function waterLevel(model: TideModel, ms: number): number {
  const a = astro(ms);
  const args = [a.tau, a.s, a.h, a.p, -a.N, a.p1];
  let sum = model.z0;
  for (const c of model.constituents) {
    const d = DOODSON[c.name];
    if (!d) continue;
    let v = d[6];
    for (let i = 0; i < 6; i++) v += d[i]! * args[i]!;
    const [f, u] = nodal(c.name, a.N);
    sum += f * c.amp * Math.cos((v + u - c.phase) * RAD);
  }
  return sum;
}

export interface Extremum {
  ms: number;
  level: number;
  kind: "hoch" | "niedrig";
}

const MIN = 60000;

/** Alle Hoch- und Niedrigwasser zwischen from und to (ms), minutengenau. */
export function extrema(model: TideModel, from: number, to: number): Extremum[] {
  const out: Extremum[] = [];
  const step = 10 * MIN;
  let prev = waterLevel(model, from - step);
  let cur = waterLevel(model, from);
  for (let t = from; t < to; t += step) {
    const next = waterLevel(model, t + step);
    if ((cur >= prev && cur > next) || (cur <= prev && cur < next)) {
      // Minutengenau im Bereich t ± step verfeinern
      const kind = cur > next ? "hoch" : "niedrig";
      let best = t;
      let bestLevel = cur;
      for (let m = t - step; m <= t + step; m += MIN) {
        const l = waterLevel(model, m);
        if (kind === "hoch" ? l > bestLevel : l < bestLevel) {
          best = m;
          bestLevel = l;
        }
      }
      if (best >= from && best < to && !out.some((e) => Math.abs(e.ms - best) < 2 * step)) {
        out.push({ ms: best, level: bestLevel, kind });
      }
    }
    prev = cur;
    cur = next;
  }
  return out;
}

export interface Window {
  start: number;
  end: number;
}

/**
 * Zeitfenster zwischen from und to, in denen der Wasserstand mindestens minLevel (cm über NHN)
 * erreicht. Genauigkeit: 1 Minute.
 */
export function windows(model: TideModel, from: number, to: number, minLevel: number): Window[] {
  const out: Window[] = [];
  const step = 5 * MIN;
  let open: number | null = waterLevel(model, from) >= minLevel ? from : null;
  for (let t = from; t < to; t += step) {
    const t2 = Math.min(t + step, to);
    const a = waterLevel(model, t) >= minLevel;
    const b = waterLevel(model, t2) >= minLevel;
    if (a !== b) {
      let lo = t;
      let hi = t2;
      while (hi - lo > MIN) {
        const mid = Math.round((lo + hi) / 2);
        if (waterLevel(model, mid) >= minLevel === a) lo = mid;
        else hi = mid;
      }
      if (b) open = hi;
      else if (open !== null) {
        out.push({ start: open, end: lo });
        open = null;
      }
    }
  }
  if (open !== null) out.push({ start: open, end: to });
  return out;
}
