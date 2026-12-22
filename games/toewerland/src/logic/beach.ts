/**
 * Strand (Spec Töwerland, „Sechste Stufe: Strand“): Strandfaktor für die Buchungen und
 * Strandkorb-Plätze. Reine Logik ohne Grafik.
 */
import { BEDS_PER_ROOM, SECTION_CAPACITY, type Section, type Tile, type World } from "./build.ts";

/** Strandkörbe je Verleih und je Abschnitt-Kachel */
export const BASKETS = 50;
export const BASKETS_PER_TILE = BASKETS / 10;
export const BEACH_FACTOR_MIN = 0.7;
export const BEACH_BONUS = 0.05;

/** Platz an allen Stränden (Gäste gleichzeitig) */
export const beachCapacity = (w: World) => w.sections.size * SECTION_CAPACITY;

/** Gästebetten (vermietete Zimmer × 2) */
export function guestBeds(w: World): number {
  let n = 0;
  for (const h of w.houses.values()) n += h.rented * BEDS_PER_ROOM;
  return n;
}

/**
 * Strandfaktor: 0,7 ohne Abschnitt, sonst 0,7 + 0,3 × (Platz ÷ Betten, höchstens 1), dazu je
 * + 0,05, wenn jeder Abschnitt einen Verleih bzw. eine Aufsicht hat.
 */
export function beachFactor(w: World): number {
  if (!w.sections.size) return BEACH_FACTOR_MIN;
  const beds = guestBeds(w);
  const share = beds > 0 ? Math.min(1, beachCapacity(w) / beds) : 1;
  const all = (f: (s: Section) => unknown) => [...w.sections.values()].every(f);
  let f = BEACH_FACTOR_MIN + (1 - BEACH_FACTOR_MIN) * share;
  if (all((s) => s.rental)) f += BEACH_BONUS;
  if (all((s) => s.guard)) f += BEACH_BONUS;
  return Math.round(f * 1000) / 1000;
}

/** Plätze der 50 Strandkörbe eines Abschnitts (5 je Kachel, als Kommazahlen) */
export function basketSpots(sec: Section): Tile[] {
  const out: Tile[] = [];
  for (const t of sec.tiles) {
    for (let k = 0; k < BASKETS_PER_TILE; k++) {
      out.push({ x: t.x - 0.3 + (k % 3) * 0.3, y: t.y - 0.2 + Math.floor(k / 3) * 0.4 });
    }
  }
  return out;
}
