/**
 * Wertetabelle für Geld (Spec Töwerland, „Fünfte Stufe: Geld“). Alle Beträge in Euro; Unterhalt
 * je Monat (= 1 Spielwoche). Kann beim Ausprobieren angepasst werden.
 */
import { Path, type HouseKind, type PathCode, type PierSize } from "./build.ts";

export const START_CAPITAL = 15_000_000;
/** Abriss kostet diesen Anteil des Baupreises */
export const DEMOLISH_SHARE = 0.1;
/** „Schiff abgeben“ bringt diesen Anteil des Preises zurück */
export const SELL_SHARE = 0.5;
export const DAYS_PER_MONTH = 7;
/** Gewerbesteuer je Ladenbesuch eines Gasts bzw. je Restaurantbesuch (Stufe 0.17) */
export const SHOP_TAX = 2;
export const DINNER_TAX = 4;

export const PATH_PRICE: Record<number, number> = {
  [Path.Sand]: 200,
  [Path.Bohlen]: 600,
  [Path.Pflaster]: 1000,
};
export const PATH_UPKEEP: Record<number, number> = {
  [Path.Sand]: 2,
  [Path.Bohlen]: 6,
  [Path.Pflaster]: 4,
};

/** Das Hotel ist noch nicht baubar; sein Preis zählt nur für den Abriss. */
export const HOUSE_PRICE: Record<HouseKind, number> = {
  wohnhaus: 250_000,
  ferienhaus: 300_000,
  fahrradverleih: 150_000,
  hotel: 2_000_000,
  spielzeugladen: 200_000,
  blumenladen: 150_000,
  restaurant: 400_000,
  apotheke: 300_000,
  leuchtturm: 1_500_000,
  kurhaus: 8_000_000,
  flugplatz: 3_000_000,
  gueterhalle: 600_000,
};
export const HOUSE_UPKEEP: Record<HouseKind, number> = {
  wohnhaus: 500,
  ferienhaus: 800,
  fahrradverleih: 1000,
  hotel: 3000,
  spielzeugladen: 800,
  blumenladen: 600,
  restaurant: 1500,
  apotheke: 1000,
  leuchtturm: 3000,
  kurhaus: 20_000,
  flugplatz: 10_000,
  gueterhalle: 3000,
};

export const PIER_PRICE: Record<PierSize, number> = {
  klein: 150_000,
  mittel: 400_000,
  gross: 1_000_000,
};
export const PIER_UPKEEP: Record<PierSize, number> = { klein: 2000, mittel: 5000, gross: 10_000 };

/** Strand (Stufe 0.8): Baupreis und Unterhalt je Monat */
export type BeachPart = "uebergang" | "strandabschnitt" | "korbverleih" | "badeaufsicht";
export const BEACH_PRICE: Record<BeachPart, number> = {
  uebergang: 20_000,
  strandabschnitt: 50_000,
  korbverleih: 80_000,
  badeaufsicht: 60_000,
};
export const BEACH_UPKEEP: Record<BeachPart, number> = {
  uebergang: 200,
  strandabschnitt: 1000,
  korbverleih: 1500,
  badeaufsicht: 4000,
};

export interface ShipEcon {
  price: number;
  upkeep: number;
  /** Kosten je Fahrt */
  trip: number;
}

const SHIP_TIERS: ShipEcon[] = [
  { price: 1_000_000, upkeep: 8000, trip: 100 },
  { price: 1_500_000, upkeep: 12_000, trip: 150 },
  { price: 4_000_000, upkeep: 25_000, trip: 300 },
  { price: 9_000_000, upkeep: 50_000, trip: 600 },
];

/** Inselflieger (Stufe 0.18); Kosten je Flug sind im Unterhalt enthalten */
export const PLANE_ECON: Record<string, ShipEcon> = {
  "flieger-4": { price: 300_000, upkeep: 2000, trip: 0 },
  "flieger-9": { price: 800_000, upkeep: 5000, trip: 0 },
  "flieger-16": { price: 1_500_000, upkeep: 9000, trip: 0 },
};
/** Flugpreis = so oft der Fahrpreis (fest, kein eigener Regler) */
export const FLIGHT_FARE = 3;

export function shipEcon(id: string): ShipEcon {
  if (PLANE_ECON[id]) return PLANE_ECON[id];
  if (id.startsWith("toewi")) return SHIP_TIERS[0]!;
  if (id.startsWith("inselexpress")) return SHIP_TIERS[1]!;
  if (id === "frisia-e1" || id === "frisia-10" || id === "frisia-11") return SHIP_TIERS[2]!;
  // Frachtschiffe (Stufe 0.19)
  if (id === "frisia-7" || id === "frisia-8") return SHIP_TIERS[2]!;
  return SHIP_TIERS[3]!;
}

export const pathPrice = (k: PathCode) => PATH_PRICE[k] ?? 0;

/** Regler mit Spanne, Schritt und Startwert */
export const SLIDERS = {
  kurtaxe: { name: "Kurtaxe", unit: "€ je Gast und Nacht", min: 0, max: 6, step: 0.1, start: 4.8 },
  fahrpreis: { name: "Fahrpreis", unit: "€ hin und zurück", min: 10, max: 60, step: 1, start: 40 },
  hafen: { name: "Hafengebühr", unit: "€ je Fahrgast", min: 0, max: 5, step: 0.1, start: 1 },
  strandkorb: {
    name: "Strandkorbmiete",
    unit: "€ je Korb und Tag",
    min: 5,
    max: 20,
    step: 1,
    start: 12,
  },
  radmiete: {
    name: "Radmiete",
    unit: "€ je Rad und Tag",
    min: 5,
    max: 20,
    step: 1,
    start: 10,
  },
} as const;
export type SliderId = keyof typeof SLIDERS;
export const SLIDER_IDS = Object.keys(SLIDERS) as SliderId[];

/** Preis eines Aufenthalts für den Preisfaktor */
export const stayPrice = (p: Record<"kurtaxe" | "fahrpreis" | "hafen", number>) =>
  p.fahrpreis + 5 * p.kurtaxe + 2 * p.hafen;
export const BASE_STAY = stayPrice({ kurtaxe: 4.8, fahrpreis: 40, hafen: 1 });
export const FACTOR_MIN = 0.25;
export const FACTOR_MAX = 1.5;

/** Geldbetrag für die Anzeige: „15,0 Mio. €“ oder „2.400 €“ */
export function euro(n: number): string {
  const sign = n < 0 ? "−" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000) {
    return `${sign}${(a / 1_000_000).toFixed(1).replace(".", ",")} Mio. €`;
  }
  return `${sign}${Math.round(a).toLocaleString("de-DE")} €`;
}

/** Cent-genauer Preis für Regler: „4,80 €“ */
export const euroCents = (n: number) => `${n.toFixed(2).replace(".", ",")} €`;
