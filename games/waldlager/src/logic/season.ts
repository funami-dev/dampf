/**
 * Weihnachtszeit (Spec „Weihnachtszeit: Bäume, Schnee, Schneemann und Spuren“, WL-AK-74..76):
 * Zeitraum, Weihnachtsbäume und Spuren im Schnee. Reine Logik ohne Phaser.
 */
import { rng } from "./rng.ts";
import { T, idx, inside, reachable, type World } from "./world.ts";

export interface Day {
  y: number;
  /** 1–12 */
  m: number;
  d: number;
}

const ord = (x: Day) => x.y * 10_000 + x.m * 100 + x.d;

/** 1. Advent: der vierte Sonntag vor dem 25.12. */
export function firstAdvent(year: number): Day {
  const christmas = new Date(Date.UTC(year, 11, 25));
  const wd = christmas.getUTCDay(); // 0 = Sonntag
  // letzter Sonntag vor dem 25.12. (4. Advent), dann drei Wochen zurück
  const fourth = new Date(christmas.getTime() - (wd === 0 ? 7 : wd) * 86_400_000);
  const first = new Date(fourth.getTime() - 21 * 86_400_000);
  return { y: first.getUTCFullYear(), m: first.getUTCMonth() + 1, d: first.getUTCDate() };
}

/** Jahr der Weihnachtszeit, wenn das Datum vom 1. Advent bis zum 30.12. liegt, sonst null */
export function seasonYear(day: Day): number | null {
  const from = firstAdvent(day.y);
  const to: Day = { y: day.y, m: 12, d: 30 };
  return ord(day) >= ord(from) && ord(day) <= ord(to) ? day.y : null;
}

/** Datum aus `JJJJ-MM-TT` (Test-Hilfe) oder aus einem Date (lokale Zeit des Geräts) */
export function dayOf(x: Date | string): Day | null {
  if (typeof x === "string") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x);
    if (!m) return null;
    return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  }
  return { y: x.getFullYear(), m: x.getMonth() + 1, d: x.getDate() };
}

export const XMAS = {
  trees: 24,
  spacing: 15,
  startDist: 8,
  /** Süßigkeiten höchstens in der Tasche */
  pocket: 20,
  /** Karte zeigt die übrigen Bäume ab so vielen selbst gefundenen */
  mapAfter: 5,
  sweetHunger: 10,
  sweetFitness: 10,
  snowmen: 3,
  snowmanWood: 1,
};

export const SWEETS = ["🍪", "🍫", "🍬", "🍭"] as const;

export interface XmasTree {
  x: number;
  y: number;
  /** Süßigkeiten unter dem Baum (1–2 Geschenke) */
  gifts: string[];
}

/** 24 Weihnachtsbäume je Welt und Jahr; `blocked` = zusätzlich belegte Felder (Index) */
export function xmasTreesFor(w: World, year: number, blocked: Set<number> = new Set()): XmasTree[] {
  const r = rng((w.seed ^ Math.imul(year, 0x9e3779b1) ^ 0x58_6d_61_73) | 0);
  const reach = reachable(w, true);
  const taken = new Set<number>(blocked);
  for (const b of w.bushes) taken.add(idx(w, b.x, b.y));
  for (const d of w.debris) taken.add(idx(w, d.x, d.y));
  for (const [x, y] of w.plane.cells) taken.add(idx(w, x, y));
  for (const p of [w.hut, w.burrow, ...(w.fireflies ?? [])])
    if (p && p.x >= 0) taken.add(idx(w, p.x, p.y));
  const out: XmasTree[] = [];
  const ok = (x: number, y: number) => {
    if (!inside(w, x, y)) return false;
    const i = idx(w, x, y);
    const t = w.terrain[i];
    if ((t !== T.GRASS && t !== T.FOREST) || w.treeAt[i] || taken.has(i) || !reach[i]) return false;
    if (Math.hypot(x - w.start.x, y - w.start.y) < XMAS.startDist) return false;
    return !out.some((o) => Math.hypot(o.x - x, o.y - y) < XMAS.spacing);
  };
  for (let k = 0; k < 60_000 && out.length < XMAS.trees; k++) {
    const x = Math.floor(r() * w.size);
    const y = Math.floor(r() * w.size);
    if (!ok(x, y)) continue;
    const n = r() < 0.5 ? 1 : 2;
    const gifts = Array.from({ length: n }, () => SWEETS[Math.floor(r() * SWEETS.length)]!);
    out.push({ x, y, gifts });
  }
  return out;
}

// --- Spuren im Schnee (WL-AK-76) -----------------------------------------------------

export const TRACKS = { step: 0.7, life: 60, max: 400 };
/** Arten ohne Spuren: fliegen oder schwimmen */
export const NO_TRACKS = new Set([
  "buntspecht",
  "eichelhaeher",
  "rotkehlchen",
  "graureiher",
  "stockente",
  "waldkauz",
  "uhu",
  "fledermaus",
  "zitronenfalter",
  "hai",
]);

export interface Print {
  x: number;
  y: number;
  /** Laufrichtung (für die Lage der zwei Punkte) */
  dx: number;
  dy: number;
  /** Zeitpunkt in Sekunden */
  at: number;
}

/** Merkt sich Abdrücke: alle ~0,7 Felder einer, nach 60 s weg, höchstens 400 */
export class Tracks {
  prints: Print[] = [];
  private last = new Map<string, { x: number; y: number }>();

  step(key: string, x: number, y: number, now: number, onSnow: boolean) {
    const l = this.last.get(key);
    if (!l) {
      this.last.set(key, { x, y });
      return;
    }
    const d = Math.hypot(x - l.x, y - l.y);
    if (d > 6) {
      // Sprung (Teleport, neue Welt): neu anfangen
      this.last.set(key, { x, y });
      return;
    }
    if (d < TRACKS.step) return;
    if (onSnow) this.prints.push({ x, y, dx: (x - l.x) / d, dy: (y - l.y) / d, at: now });
    this.last.set(key, { x, y });
    if (this.prints.length > TRACKS.max) this.prints.splice(0, this.prints.length - TRACKS.max);
  }

  prune(now: number) {
    let k = 0;
    while (k < this.prints.length && now - this.prints[k]!.at >= TRACKS.life) k++;
    if (k) this.prints.splice(0, k);
  }

  clear() {
    this.prints = [];
    this.last.clear();
  }
}
