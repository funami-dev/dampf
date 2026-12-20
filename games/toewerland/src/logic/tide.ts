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
 * VORLÄUFIGE Konstanten für Norddeich/Juist: plausible Größenordnungen (mittlerer Tidenhub
 * ca. 2,4 m), noch nicht aus Messdaten bestimmt. Werden ersetzt, sobald die Pegeldaten
 * ausgewertet sind (Spec: Offene Punkte, Gezeiten-Quelle).
 */
export const NORDDEICH_VORLAEUFIG: TideModel = {
  z0: -5,
  source: "vorläufige Schätzwerte",
  constituents: [
    { name: "M2", amp: 115, phase: 300 },
    { name: "S2", amp: 29, phase: 0 },
    { name: "N2", amp: 20, phase: 280 },
    { name: "K2", amp: 8, phase: 0 },
    { name: "K1", amp: 7, phase: 150 },
    { name: "O1", amp: 10, phase: 10 },
    { name: "P1", amp: 2, phase: 145 },
    { name: "M4", amp: 8, phase: 200 },
    { name: "MS4", amp: 5, phase: 260 },
  ],
};

const RAD = Math.PI / 180;

/** Doodson-Zahlen (τ, s, h, p, N′, p1) und Phasenzuschlag in Grad. */
const DOODSON: Record<string, [number, number, number, number, number, number, number]> = {
  M2: [2, 0, 0, 0, 0, 0, 0],
  S2: [2, 2, -2, 0, 0, 0, 0],
  N2: [2, -1, 0, 1, 0, 0, 0],
  K2: [2, 2, 0, 0, 0, 0, 0],
  K1: [1, 1, 0, 0, 0, 0, 90],
  O1: [1, -1, 0, 0, 0, 0, -90],
  P1: [1, 1, -2, 0, 0, 0, -90],
  M4: [4, 0, 0, 0, 0, 0, 0],
  MS4: [4, 2, -2, 0, 0, 0, 0],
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
      return m2;
    case "M4":
      return [m2[0] ** 2, 2 * m2[1]];
    case "MS4":
      return m2;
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
