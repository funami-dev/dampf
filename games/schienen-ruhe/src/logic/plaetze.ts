/**
 * Plätze und Wege (SR-AK-08). Die Lok erreicht man nur über den Außensims. Draußen bleibt die
 * Kamera immer innerhalb des Geländers.
 */

export type Ort = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Fahrzeug = "wagen" | "tender" | "lok";

export interface Platz {
  nr: Ort;
  name: string;
  fahrzeug: Fahrzeug;
  /** Augenposition im Fahrzeug (Meter; x quer, y hoch, z längs, +z = Fahrtrichtung) */
  pos: [number, number, number];
  /** Blickrichtung (Gier) zu Beginn, 0 = nach vorne */
  blick: number;
  /** Wie weit man sich umschauen darf (Gier um blick, Bogenmaß) */
  gier: number;
  draussen: boolean;
  /** Neigung zu Beginn (Bogenmaß, negativ = nach unten) */
  neigung?: number;
  /** Halbe Breite des sicheren Bereichs (innerhalb des Geländers) */
  sicher?: number;
}

/**
 * Maße (Meter, Ursprung auf Schienenhöhe): Salonwagen 2,8 m breit, Boden 1,1 m hoch; Geländer
 * draußen bei ±1,4 m; Sims am Tender auf 1,4 m Höhe, außen an der linken Seite (+x).
 */
export const PLAETZE: Record<Ort, Platz> = {
  1: {
    nr: 1,
    name: "Vorne",
    fahrzeug: "wagen",
    pos: [0, 2.7, 3.4],
    blick: 0,
    gier: 1.6,
    draussen: false,
  },
  2: {
    nr: 2,
    name: "Hinten",
    fahrzeug: "wagen",
    pos: [0, 2.7, -3.4],
    blick: Math.PI,
    gier: 1.6,
    draussen: false,
  },
  3: {
    nr: 3,
    name: "Links",
    fahrzeug: "wagen",
    pos: [0.55, 2.3, 0.9],
    blick: Math.PI / 2,
    gier: 1.5,
    draussen: false,
  },
  4: {
    nr: 4,
    name: "Rechts",
    fahrzeug: "wagen",
    pos: [-0.55, 2.3, -0.9],
    blick: -Math.PI / 2,
    gier: 1.5,
    draussen: false,
  },
  5: {
    nr: 5,
    name: "Plattform",
    fahrzeug: "wagen",
    pos: [0, 2.75, -5.5],
    blick: Math.PI,
    gier: Math.PI,
    draussen: true,
    sicher: 1.3,
  },
  6: {
    nr: 6,
    name: "Sims",
    fahrzeug: "tender",
    pos: [1.15, 3.0, 0],
    blick: 0,
    gier: Math.PI,
    draussen: true,
    sicher: 1.3,
  },
  7: {
    nr: 7,
    name: "Lok",
    fahrzeug: "lok",
    pos: [0.35, 3.05, -3.3],
    blick: 0,
    gier: Math.PI,
    draussen: true,
    sicher: 1.3,
    neigung: -0.3,
  },
};
export const ORTE: readonly Ort[] = [1, 2, 3, 4, 5, 6, 7];

/** Nachbarn: im Salon alles verbunden; Plattform nur vom Salon; Lok nur über den Sims */
const NACHBARN: Record<Ort, Ort[]> = {
  1: [2, 3, 4, 5, 6],
  2: [1, 3, 4, 5, 6],
  3: [1, 2, 4, 5, 6],
  4: [1, 2, 3, 5, 6],
  5: [1, 2, 3, 4],
  6: [1, 2, 3, 4, 7],
  7: [6],
};

/** Weg von a nach b (inkl. b, ohne a); kürzester Weg über die erlaubten Verbindungen */
export function weg(a: Ort, b: Ort): Ort[] {
  if (a === b) return [];
  const vor = new Map<Ort, Ort>();
  const q: Ort[] = [a];
  while (q.length) {
    const x = q.shift()!;
    for (const n of NACHBARN[x])
      if (!vor.has(n) && n !== a) {
        vor.set(n, x);
        q.push(n);
      }
  }
  const out: Ort[] = [];
  for (let x: Ort | undefined = b; x !== undefined && x !== a; x = vor.get(x)) out.unshift(x);
  return out;
}

/** Blick begrenzen: Gier um den Startblick, Neigung ±0,9 rad */
export function begrenzen(p: Platz, gier: number, neigung: number): [number, number] {
  const g = Math.max(-p.gier, Math.min(p.gier, gier));
  const n = Math.max(-0.9, Math.min(0.9, neigung));
  return [g, n];
}
