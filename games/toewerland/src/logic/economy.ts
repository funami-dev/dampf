/**
 * Kasse, Regler und Monatsbericht (Spec Töwerland, „Fünfte Stufe: Geld“). Die Kasse gibt es nur
 * im Modus Wirtschaft; Einnahmen und Ausgaben werden in beiden Modi gezählt (Anzeige).
 */
import {
  BASE_STAY,
  BEACH_UPKEEP,
  DAYS_PER_MONTH,
  FACTOR_MAX,
  FACTOR_MIN,
  HOUSE_UPKEEP,
  PATH_UPKEEP,
  PIER_UPKEEP,
  SLIDERS,
  SLIDER_IDS,
  START_CAPITAL,
  shipEcon,
  stayPrice,
  type SliderId,
} from "./balance.ts";
import type { World } from "./build.ts";
import { beachFactor } from "./beach.ts";
import type { Fleet } from "./fleet.ts";
import type { Mode } from "./save.ts";

export const INCOMES = [
  "fahrpreis",
  "kurtaxe",
  "hafen",
  "strandkorb",
  "radmiete",
  "gewerbe",
  "flug",
  "fracht",
] as const;
/** seit Stufe 0.8; ältere Spielstände haben sie nicht */
const NEWER_INCOMES = new Set<string>(["strandkorb", "radmiete", "gewerbe", "flug", "fracht"]);
const NEWER_SLIDERS = new Set<string>(["strandkorb", "radmiete"]);
export const EXPENSES = ["bau", "abriss", "schiffe", "unterhalt", "fahrten"] as const;
export type Income = (typeof INCOMES)[number];
export type Expense = (typeof EXPENSES)[number];

export const INCOME_TEXT: Record<Income, string> = {
  fahrpreis: "Fahrpreise",
  kurtaxe: "Kurtaxe",
  hafen: "Hafengebühren",
  strandkorb: "Strandkorbmiete",
  radmiete: "Radmiete",
  gewerbe: "Gewerbesteuer",
  flug: "Flugpreise",
  fracht: "Frachtgeld",
};
export const EXPENSE_TEXT: Record<Expense, string> = {
  bau: "Bauen",
  abriss: "Abriss",
  schiffe: "Schiffe gekauft/abgegeben",
  unterhalt: "Unterhalt",
  fahrten: "Fahrten",
};

export interface Ledger {
  in: Record<Income, number>;
  out: Record<Expense, number>;
}

export interface Report {
  /** Monat ab 1 */
  month: number;
  ledger: Ledger;
  result: number;
  cash: number;
}

export interface SavedEconomy {
  cash: number;
  prices: Record<SliderId, number>;
  month: Ledger;
  reports: Report[];
}

/** so viele Berichte bleiben gespeichert (für den Verlauf) */
export const KEEP_REPORTS = 16;

const emptyLedger = (): Ledger => ({
  in: {
    fahrpreis: 0,
    kurtaxe: 0,
    hafen: 0,
    strandkorb: 0,
    radmiete: 0,
    gewerbe: 0,
    flug: 0,
    fracht: 0,
  },
  out: { bau: 0, abriss: 0, schiffe: 0, unterhalt: 0, fahrten: 0 },
});

export const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
export const resultOf = (l: Ledger) => sum(l.in) - sum(l.out);

export const startPrices = (): Record<SliderId, number> => ({
  kurtaxe: SLIDERS.kurtaxe.start,
  fahrpreis: SLIDERS.fahrpreis.start,
  hafen: SLIDERS.hafen.start,
  strandkorb: SLIDERS.strandkorb.start,
  radmiete: SLIDERS.radmiete.start,
});

export class Economy {
  mode: Mode = "kreativ";
  cash = START_CAPITAL;
  prices = startPrices();
  month = emptyLedger();
  reports: Report[] = [];
  version = 0;
  /** wird bei jedem neuen Monatsbericht aufgerufen */
  onReport: (r: Report) => void = () => {};

  constructor(
    private world: World,
    private fleet: Fleet,
  ) {}

  reset(mode: Mode) {
    this.mode = mode;
    this.cash = START_CAPITAL;
    this.prices = startPrices();
    this.month = emptyLedger();
    this.reports = [];
    this.version++;
  }

  /** Gibt es eine Kasse (Wirtschaft)? */
  get hasCash(): boolean {
    return this.mode === "wirtschaft";
  }

  /** Reicht das Geld für einen Betrag? (Kreativ: immer) */
  canPay(n: number): boolean {
    if (!this.hasCash || n <= 0) return true;
    return this.cash >= n;
  }

  spend(cat: Expense, n: number) {
    if (!n) return;
    this.month.out[cat] += n;
    if (this.hasCash) this.cash -= n;
    this.version++;
  }

  earn(cat: Income, n: number) {
    if (!n) return;
    this.month.in[cat] += n;
    if (this.hasCash) this.cash += n;
    this.version++;
  }

  /** Geld zurück (z. B. Schiff abgegeben): mindert die Ausgaben der Art */
  refund(cat: Expense, n: number) {
    this.month.out[cat] -= n;
    if (this.hasCash) this.cash += n;
    this.version++;
  }

  setPrice(id: SliderId, v: number) {
    const s = SLIDERS[id];
    const r = Math.round(v / s.step) * s.step;
    this.prices[id] = Math.min(s.max, Math.max(s.min, Number(r.toFixed(2))));
    this.version++;
  }

  /** Buchungen werden damit malgenommen: teurer → weniger Gäste */
  priceFactor(): number {
    const f = BASE_STAY / stayPrice(this.prices);
    return Math.min(FACTOR_MAX, Math.max(FACTOR_MIN, f));
  }

  /** Unterhalt eines Monats für alle Bauten und Schiffe */
  /** Strandfaktor auf die Buchungen (Stufe 0.8) */
  beachFactor(): number {
    return beachFactor(this.world);
  }

  /** zählt bei jeder Änderung an Kasse oder Bauten hoch (für die Anzeige) */
  get shown(): string {
    return `${this.version}|${this.world.version}`;
  }

  upkeep(): number {
    let n = 0;
    for (const k of this.world.paths) if (k) n += PATH_UPKEEP[k] ?? 0;
    for (const h of this.world.houses.values()) n += HOUSE_UPKEEP[h.kind];
    for (const p of this.world.piers.values()) n += PIER_UPKEEP[p.size];
    n += this.world.crossings.size * BEACH_UPKEEP.uebergang;
    for (const s of this.world.sections.values()) {
      n += BEACH_UPKEEP.strandabschnitt;
      if (s.rental) n += BEACH_UPKEEP.korbverleih;
      if (s.guard) n += BEACH_UPKEEP.badeaufsicht;
    }
    for (const s of this.fleet.ships) n += shipEcon(s.type).upkeep;
    return n;
  }

  /** um 0 Uhr: nach jeder Spielwoche Unterhalt abbuchen und Bericht schreiben */
  midnight(day: number) {
    if (day <= 0 || day % DAYS_PER_MONTH !== 0) return;
    this.spend("unterhalt", this.upkeep());
    const r: Report = {
      month: day / DAYS_PER_MONTH,
      ledger: this.month,
      result: resultOf(this.month),
      cash: this.cash,
    };
    this.reports.push(r);
    if (this.reports.length > KEEP_REPORTS) this.reports.shift();
    this.month = emptyLedger();
    this.version++;
    this.onReport(r);
  }

  save(): SavedEconomy {
    return {
      cash: Math.round(this.cash * 100) / 100,
      prices: { ...this.prices },
      month: this.month,
      reports: this.reports,
    };
  }

  load(mode: Mode, s: SavedEconomy | undefined) {
    this.reset(mode);
    if (!s) return;
    this.cash = s.cash;
    for (const id of SLIDER_IDS) if (s.prices[id] !== undefined) this.setPrice(id, s.prices[id]);
    this.month = fillLedger(s.month);
    this.reports = s.reports
      .slice(-KEEP_REPORTS)
      .map((r) => ({ ...r, ledger: fillLedger(r.ledger) }));
  }
}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function validLedger(x: unknown): x is Ledger {
  if (!x || typeof x !== "object") return false;
  const l = x as Record<string, Record<string, unknown> | undefined>;
  if (!l.in || !l.out || typeof l.in !== "object" || typeof l.out !== "object") return false;
  const ok = (k: string, v: unknown) => num(v) || (NEWER_INCOMES.has(k) && v === undefined);
  return INCOMES.every((k) => ok(k, l.in![k])) && EXPENSES.every((k) => num(l.out![k]));
}

/** ergänzt Posten, die ältere Spielstände noch nicht kannten */
function fillLedger(l: Ledger): Ledger {
  const e = emptyLedger();
  return { in: { ...e.in, ...l.in }, out: { ...e.out, ...l.out } };
}

/** Prüft gespeicherte Geld-Daten (fremde Daten) */
export function validEconomy(x: unknown): x is SavedEconomy {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  if (!num(s.cash) || !s.prices || typeof s.prices !== "object") return false;
  const p = s.prices as Record<string, unknown>;
  if (!SLIDER_IDS.every((k) => num(p[k]) || (NEWER_SLIDERS.has(k) && p[k] === undefined))) {
    return false;
  }
  if (!validLedger(s.month) || !Array.isArray(s.reports) || s.reports.length > 100) return false;
  return s.reports.every((r: unknown) => {
    const o = (r ?? {}) as Record<string, unknown>;
    return num(o.month) && num(o.result) && num(o.cash) && validLedger(o.ledger);
  });
}
