/**
 * Ebenezer, der Griesgram (Spec „Weihnachtszeit“, WL-AK-98/99): nur in der Weihnachtszeit,
 * schlendert in einem kleinen Umkreis, murmelt „Humbug!“ und will seine Ruhe haben.
 * Reine Rechnungen ohne Phaser.
 */
import { rng } from "./rng.ts";
import { T, idx, inside, reachable, type World } from "./world.ts";

export const EBENEZER = {
  /** Abstand zu Weihnachtsbäumen und Inselmitte */
  away: 5,
  /** Umkreis, in dem er schlendert */
  roam: 3,
  /** näher als so viele Felder: Murmeln */
  mumbleSee: 8,
  /** so nah kann man mit ihm reden */
  talk: 2,
  /** so oft fragen innerhalb von `window` Sekunden → er geht */
  asks: 3,
  window: 60,
  /** neue Stelle mindestens so weit weg */
  moveMin: 6,
  /** Sekunden je Wegpunkt; die erste Hälfte läuft er, dann steht er */
  leg: 8,
};

export const MUMBLES = ["Humbug!", "Bah!", "Pah!"];
export const EB_LINES = [
  "Weihnachten? Humbug!",
  "Geh woanders spielen.",
  "Ich zähle gerade meine Münzen. Stör mich nicht.",
  "Plätzchen? Pah! Viel zu viel Zucker.",
  "Ein Schneemann? Völlig nutzlos.",
  "Lichterketten! Reine Verschwendung.",
  "Siehst du nicht, dass ich beschäftigt bin?",
  "Fröhliche Weihnachten? Bah!",
  "Schnee ist nass und kalt. Humbug!",
  "Geschenke kosten nur Geld.",
  "Ich habe keine Zeit für so etwas.",
  "Hmpf. Was willst du denn schon wieder?",
];
export const EB_ENOUGH = "Jetzt reicht's! Ich will meine Ruhe!";

export interface Cell {
  x: number;
  y: number;
}

const okTerrain = (w: World, i: number) =>
  (w.terrain[i] === T.GRASS || w.terrain[i] === T.FOREST) && !w.treeAt[i];

/**
 * Stelle für Ebenezer je Welt und Jahr. `taken` = belegte Felder (Index), `trees` =
 * Weihnachtsbäume, `from` + `salt`: beim Weggehen eine neue Stelle mindestens 6 Felder weiter.
 */
export function ebenezerSpot(
  w: World,
  year: number,
  trees: Cell[],
  taken: Set<number>,
  from?: Cell,
  salt = 0,
): Cell | null {
  const r = rng(
    (w.seed ^ Math.imul(year, 0x2545f491) ^ 0x45_62_6e_7a ^ Math.imul(salt, 0x9e37)) | 0,
  );
  const reach = reachable(w, true);
  for (let k = 0; k < 40_000; k++) {
    const x = Math.floor(r() * w.size);
    const y = Math.floor(r() * w.size);
    const i = idx(w, x, y);
    if (!okTerrain(w, i) || taken.has(i) || !reach[i]) continue;
    if (Math.hypot(x - w.start.x, y - w.start.y) < EBENEZER.away) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < EBENEZER.away)) continue;
    if (from && Math.hypot(from.x - x, from.y - y) < EBENEZER.moveMin) continue;
    return { x, y };
  }
  return null;
}

/** Felder im Umkreis, auf die er schlendern darf (frei laut `free`) */
export function roamCells(w: World, home: Cell, free: (x: number, y: number) => boolean): Cell[] {
  const out: Cell[] = [home];
  const R = EBENEZER.roam;
  for (let dy = -R; dy <= R; dy++)
    for (let dx = -R; dx <= R; dx++) {
      if ((dx === 0 && dy === 0) || Math.hypot(dx, dy) > R) continue;
      const x = home.x + dx;
      const y = home.y + dy;
      if (!inside(w, x, y) || !okTerrain(w, idx(w, x, y)) || !free(x, y)) continue;
      out.push({ x, y });
    }
  return out;
}

/** Wegpunkt Nummer k (fest aus Welt, Stelle und k – alle Geräte sehen dasselbe) */
function waypoint(seed: number, home: Cell, cells: Cell[], k: number): Cell {
  if (k <= 0 || cells.length <= 1) return home;
  const h = Math.imul(
    seed ^ Math.imul(k, 0x27d4eb2d) ^ Math.imul(home.x * 977 + home.y, 0x165667b1),
    0x9e3779b1,
  );
  return cells[(h >>> 7) % cells.length]!;
}

/** Position (Feldmitte-Koordinaten) zur Spielzeit `total` */
export function ebenezerPos(seed: number, home: Cell, cells: Cell[], total: number) {
  const k = Math.floor(total / EBENEZER.leg);
  const a = waypoint(seed, home, cells, k - 1);
  const b = waypoint(seed, home, cells, k);
  const f = Math.min(1, ((total / EBENEZER.leg) % 1) * 2);
  return {
    x: a.x + 0.5 + (b.x - a.x) * f,
    y: a.y + 0.5 + (b.y - a.y) * f,
    /** läuft gerade, Blick nach links? */
    moving: f < 1 && (a.x !== b.x || a.y !== b.y),
    left: b.x - a.x < 0 || (b.x === a.x && b.y - a.y < 0),
  };
}

/** Antwort wählen, nie zweimal hintereinander dieselbe */
export function pickLine(rand: number, last: number | undefined): number {
  let k = Math.floor(rand * (EB_LINES.length - 1));
  if (last !== undefined && k >= last) k++;
  return Math.min(EB_LINES.length - 1, k);
}

/** Fragen zählen: true = zu oft, er geht */
export function tooMany(asks: number[], now: number): boolean {
  const recent = asks.filter((t) => now - t < EBENEZER.window);
  return recent.length >= EBENEZER.asks;
}
