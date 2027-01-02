/**
 * Endlose Strecke (SR-AK-01/03): sanfte Kurven und Steigungen, je Seed gleich. Die Strecke wird
 * in Segmenten von SEG Metern erzeugt; Krümmung und Steigung verlaufen stetig zwischen
 * Stützpunkten. Alte Segmente können verworfen werden, damit der Speicher klein bleibt.
 */

export const SEG = 50;
/** Abstand der Stützpunkte (in Segmenten) */
const STUETZ = 6;
/** kleinster Kurvenradius in Metern */
export const R_MIN = 450;
/** größte Steigung (1,5 %) */
export const G_MAX = 0.015;
/** feste Geschwindigkeit in m/s (≈ 22 km/h) */
export const TEMPO = 6;
const PROBEN = 10;

export function hash(seed: number, i: number, salt = 0): number {
  let h = (seed ^ Math.imul(i + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export interface Punkt {
  x: number;
  y: number;
  z: number;
  /** Fahrtrichtung in der Ebene (Bogenmaß, 0 = +z) */
  richtung: number;
  kruemmung: number;
  steigung: number;
}

interface Segment {
  i: number;
  /** Proben alle SEG/PROBEN Meter, inkl. Anfang und Ende */
  p: Punkt[];
}

export class Strecke {
  private segs = new Map<number, Segment>();
  private letztes = -1;
  private ende: Punkt = { x: 0, y: 0, z: 0, richtung: 0, kruemmung: 0, steigung: 0 };

  constructor(readonly seed: number) {}

  /** Krümmung an Stützpunkt j: oft gerade, sonst sanfte Bögen */
  private kStuetz(j: number): number {
    if (j < 2) return 0;
    const r = hash(this.seed, j, 1);
    if (r < 0.3) return 0;
    const v = (hash(this.seed, j, 2) * 2 - 1) * (1 / R_MIN);
    return v;
  }
  private gStuetz(j: number): number {
    if (j < 2) return 0;
    return (hash(this.seed, j, 3) * 2 - 1) * G_MAX * (hash(this.seed, j, 4) < 0.4 ? 0.2 : 1);
  }
  private glatt(f: (j: number) => number, i: number, t: number): number {
    const u = (i + t) / STUETZ;
    const j = Math.floor(u);
    const w = u - j;
    const s = w * w * (3 - 2 * w);
    return f(j) * (1 - s) + f(j + 1) * s;
  }

  private bauen(i: number) {
    const p: Punkt[] = [];
    let { x, y, z, richtung } = this.ende;
    const d = SEG / PROBEN;
    for (let k = 0; k <= PROBEN; k++) {
      const t = k / PROBEN;
      const kr = this.glatt((j) => this.kStuetz(j), i, t);
      const g = this.glatt((j) => this.gStuetz(j), i, t);
      if (k > 0) {
        // Mittelpunktregel
        const kMitte = this.glatt((j) => this.kStuetz(j), i, t - 0.5 / PROBEN);
        const gMitte = this.glatt((j) => this.gStuetz(j), i, t - 0.5 / PROBEN);
        const rMitte = richtung + (kMitte * d) / 2;
        x += Math.sin(rMitte) * d;
        z += Math.cos(rMitte) * d;
        y += gMitte * d;
        richtung += kMitte * d;
      }
      p.push({ x, y, z, richtung, kruemmung: kr, steigung: g });
    }
    this.segs.set(i, { i, p });
    this.ende = p[PROBEN]!;
    this.letztes = i;
  }

  /** sorgt dafür, dass die Strecke bis s (Meter) erzeugt ist */
  bisHier(s: number) {
    const bis = Math.floor(s / SEG);
    while (this.letztes < bis) this.bauen(this.letztes + 1);
  }

  /** Punkt an Streckenkilometer s (Meter ab Start) */
  bei(s: number): Punkt {
    this.bisHier(s);
    const i = Math.max(0, Math.floor(s / SEG));
    const seg = this.segs.get(i);
    if (!seg) throw new Error(`Segment ${i} wurde schon verworfen`);
    const u = ((s - i * SEG) / SEG) * PROBEN;
    const k = Math.min(PROBEN - 1, Math.floor(u));
    const t = u - k;
    const a = seg.p[k]!;
    const b = seg.p[k + 1]!;
    const m = (x: number, y: number) => x + (y - x) * t;
    return {
      x: m(a.x, b.x),
      y: m(a.y, b.y),
      z: m(a.z, b.z),
      richtung: m(a.richtung, b.richtung),
      kruemmung: m(a.kruemmung, b.kruemmung),
      steigung: m(a.steigung, b.steigung),
    };
  }

  /** verwirft Segmente, die ganz vor s liegen */
  verwerfen(s: number) {
    const bis = Math.floor(s / SEG);
    for (const i of this.segs.keys()) if (i < bis) this.segs.delete(i);
  }
  get anzahl() {
    return this.segs.size;
  }
}
