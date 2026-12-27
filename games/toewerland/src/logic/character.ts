/**
 * Charakter der Insel (Spec Töwerland, „Zehnte Stufe: Charakter“): 100 minus Abzüge für
 * Ferienhäuser, viele Hotels, mehr Gäste als Einheimische und eng bebaute Häuser.
 * Reine Logik ohne Grafik.
 */
import type { House, HouseKind, LandmarkKind, World } from "./build.ts";
import { BEDS_PER_ROOM } from "./build.ts";

/** Wertetabelle */
export const CHAR = {
  ferienShare: 0.2, // Anteil Ferienhäuser ohne Abzug
  perPercent: 1, // Abzug je Prozentpunkt darüber
  freeHotels: 2, // so viele Hotels ohne Abzug
  perHotel: 5,
  bedsPerLocal: 2, // Gästebetten je Einheimischem ohne Abzug
  perBed: 10,
  maxBeds: 30,
  crampRange: 1,
  crampNeighbors: 5,
  maxCramp: 20,
};
/** Wahrzeichen heben den Charakter (höchstens bis 100) */
/** Der Flugplatz zählt als einmaliger Bau, bringt aber keinen Charakter-Bonus */
export type BonusKind = Exclude<LandmarkKind, "flugplatz" | "gueterhalle">;
export const CHAR_BONUS: Record<BonusKind, number> = { leuchtturm: 5, kurhaus: 10 };
export const BONUS_TEXT: Record<BonusKind, string> = {
  leuchtturm: "Leuchtturm",
  kurhaus: "Kurhaus",
};

export const CHAR_TEXT = {
  ferien: "Zu viele Ferienhäuser",
  hotels: "Viele Hotels",
  gaeste: "Mehr Gästebetten als Einheimische",
  eng: "Zu wenig Grün zwischen Häusern",
} as const;
export type CharPart = keyof typeof CHAR_TEXT;

export interface Character {
  value: number;
  parts: Record<CharPart, number>;
  /** Pluspunkte durch Wahrzeichen */
  bonus: Partial<Record<BonusKind, number>>;
}

type Spot = Pick<House, "kind" | "x" | "y" | "rooms" | "rented">;

const LIVING: HouseKind[] = ["wohnhaus", "ferienhaus"];

/** Charakter aus einer Liste von Häusern */
export function characterOf(houses: Spot[]): Character {
  let wohn = 0;
  let ferien = 0;
  let hotels = 0;
  let beds = 0;
  let locals = 0;
  for (const h of houses) {
    if (h.kind === "wohnhaus") {
      wohn++;
      locals += h.rooms - h.rented;
    }
    if (h.kind === "ferienhaus") ferien++;
    if (h.kind === "hotel") hotels++;
    beds += h.rented * BEDS_PER_ROOM;
  }
  const share = wohn + ferien ? ferien / (wohn + ferien) : 0;
  const pFerien = Math.max(0, Math.round((share - CHAR.ferienShare) * 100)) * CHAR.perPercent;
  const pHotels = Math.max(0, hotels - CHAR.freeHotels) * CHAR.perHotel;
  const ratio = locals > 0 ? beds / locals : beds > 0 ? Infinity : 0;
  const pGaeste = Math.min(CHAR.maxBeds, Math.max(0, (ratio - CHAR.bedsPerLocal) * CHAR.perBed));
  // eng: Häuser (Wohnen, Ferien, Hotel) mit vielen Nachbarn
  const built = houses.filter((h) => LIVING.includes(h.kind) || h.kind === "hotel");
  let cramped = 0;
  for (const h of built) {
    let n = 0;
    for (const o of built) {
      if (o === h) continue;
      if (Math.max(Math.abs(o.x - h.x), Math.abs(o.y - h.y)) <= CHAR.crampRange) n++;
    }
    if (n >= CHAR.crampNeighbors) cramped++;
  }
  const pEng = Math.min(CHAR.maxCramp, cramped);
  const parts = { ferien: pFerien, hotels: pHotels, gaeste: pGaeste, eng: pEng };
  const total = pFerien + pHotels + pGaeste + pEng;
  const bonus: Partial<Record<BonusKind, number>> = {};
  for (const h of houses)
    if (h.kind in CHAR_BONUS) bonus[h.kind as BonusKind] = CHAR_BONUS[h.kind as BonusKind];
  const plus = Object.values(bonus).reduce((a, b) => a + b, 0);
  return { value: Math.max(0, Math.min(100, Math.round(100 - total + plus))), parts, bonus };
}

const cache = new WeakMap<World, { version: number; c: Character }>();

export function character(w: World): Character {
  const c = cache.get(w);
  if (c && c.version === w.version) return c.c;
  const r = characterOf([...w.houses.values()]);
  cache.set(w, { version: w.version, c: r });
  return r;
}

/** Änderung des Charakters, wenn hier ein Haus dieser Art gebaut würde */
export function buildCharacter(w: World, kind: HouseKind, x: number, y: number, rooms: number) {
  const before = character(w).value;
  const rented = kind === "wohnhaus" ? 1 : rooms;
  const after = characterOf([...w.houses.values(), { kind, x, y, rooms, rented }]).value;
  return after - before;
}

/** Wirkung auf die Buchungen: 0,8 bis 1 */
export const charFactor = (value: number) => 0.8 + (0.2 * value) / 100;

/** Laune-Grund „Inselcharakter“ der Gäste */
export const charNote = (value: number) => Math.max(-10, Math.min(6, Math.round((value - 70) / 5)));

/** Laune-Grund „Insel verliert ihren Charakter“ der Einheimischen */
export const charLocal = (value: number) => (value < 50 ? -10 : value < 70 ? -5 : 0);

/** Text für den Bau-Hinweis: „Charakter −1“ / „Charakter +2“ */
export const charText = (d: number) => `Charakter ${d > 0 ? "+" : "−"}${Math.abs(d)}`;

/** Abzug als Text mit Wert (eine Nachkommastelle bei Bruchteilen) */
export function partText(part: CharPart, v: number): string {
  const r = Math.round(v * 10) / 10;
  return `${CHAR_TEXT[part]} −${String(r).replace(".", ",")}`;
}
