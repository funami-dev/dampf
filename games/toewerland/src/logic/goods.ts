/**
 * Güterverkehr per Schiff (Spec Töwerland, „Hafen Norddeich (Version 0.19)“): Betriebe brauchen
 * Waren, Frachtschiffe bringen sie aus Norddeich in die Güterhalle, die sie jeden Morgen um 6 Uhr
 * verteilt. Ohne Güterhalle kommen die Waren „irgendwie“ an (keine Wirkung).
 */
import type { HouseKind, World } from "./build.ts";
import { MINUTES_PER_DAY } from "./calendar.ts";
import type { Economy } from "./economy.ts";
import type { Fleet } from "./fleet.ts";
import { shipType, tripMinutes } from "./ships.ts";

/** Warenverbrauch je Tag in Tonnen */
export const GOODS_USE: Partial<Record<HouseKind, number>> = {
  hotel: 0.2,
  restaurant: 0.3,
  spielzeugladen: 0.1,
  blumenladen: 0.1,
  apotheke: 0.1,
  kurhaus: 1,
  wohnhaus: 0.05,
};
/** Lager der Güterhalle in Tonnen */
export const HALL_STORE = 50;
/** Frachtgeld je Tonne (Einnahme) */
export const FREIGHT_FEE = 40;
/** Uhrzeit der Verteilung (Minute des Tages) */
export const DISTRIBUTE_MINUTE = 6 * 60;
/** Laune-Abzug, wenn Waren fehlen */
export const EMPTY_MOOD = 5;
/** höchstens so viel wartet in Norddeich (Tonnen) */
const MAX_WAITING = 600;

export interface SavedGoods {
  stock: number;
  waiting: number;
  short: boolean;
  aboard: [string, number][];
  delivered: number;
}

const num = (x: unknown) => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** Prüft einen gespeicherten Warenstand */
export function validGoods(x: unknown): x is SavedGoods {
  if (!x || typeof x !== "object") return false;
  const s = x as SavedGoods;
  return (
    num(s.stock) &&
    num(s.waiting) &&
    num(s.delivered) &&
    typeof s.short === "boolean" &&
    Array.isArray(s.aboard) &&
    s.aboard.every((a) => Array.isArray(a) && typeof a[0] === "string" && num(a[1]))
  );
}

export type GoodsEvent = { k: "empty" } | { k: "freight"; t: number; first: boolean };

const round = (n: number) => Math.round(n * 100) / 100;

export class Goods {
  /** Waren in der Güterhalle auf Juist (t) */
  stock = 0;
  /** Waren, die in Norddeich bereitstehen (t) */
  waiting = HALL_STORE;
  /** heute fehlen Waren (seit der Verteilung um 6 Uhr) */
  short = false;
  /** bisher geliefert (t), für die Meldung zur ersten Frachtfahrt */
  delivered = 0;
  /** Waren an Bord je Fahrt („uid:dep“) */
  aboard = new Map<string, number>();
  onEvent: ((e: GoodsEvent) => void) | null = null;
  private last = -1;

  constructor(
    private world: World,
    private fleet: Fleet,
    private econ?: Economy,
  ) {}

  reset(now: number) {
    this.stock = 0;
    this.waiting = HALL_STORE;
    this.short = false;
    this.delivered = 0;
    this.aboard.clear();
    this.last = Math.floor(now);
  }

  hasHall(): boolean {
    for (const h of this.world.houses.values()) if (h.kind === "gueterhalle") return true;
    return false;
  }

  /** Verbrauch aller Betriebe je Tag (t) */
  demand(): number {
    let n = 0;
    for (const h of this.world.houses.values()) n += GOODS_USE[h.kind] ?? 0;
    return round(n);
  }

  /** Reichweite des Lagers in Tagen */
  days(): number {
    const d = this.demand();
    return d > 0 ? Math.floor(this.stock / d) : Infinity;
  }

  /** wirkt sich der Warenmangel gerade aus? */
  get empty(): boolean {
    return this.short && this.hasHall();
  }

  advance(now: number) {
    const end = Math.floor(now);
    if (this.last < 0) this.last = end;
    for (let m = this.last + 1; m <= end; m++) this.step(m);
    this.last = Math.max(this.last, end);
  }

  private step(m: number) {
    const hall = this.hasHall();
    for (const s of this.fleet.ships) {
      const t = shipType(s.type);
      if (!t.cargo) continue;
      const dur = tripMinutes(t);
      for (const trip of s.trips) {
        const key = `${s.uid}:${trip.dep}`;
        if (trip.dep === m && trip.from === "norddeich" && hall) {
          let onBoard = 0;
          for (const v of this.aboard.values()) onBoard += v;
          const load = round(
            Math.max(0, Math.min(t.cargo, this.waiting, HALL_STORE - this.stock - onBoard)),
          );
          if (load > 0) {
            this.aboard.set(key, load);
            this.waiting = round(this.waiting - load);
          }
        }
        if (trip.dep + dur === m && this.aboard.has(key)) {
          const load = this.aboard.get(key)!;
          this.aboard.delete(key);
          this.stock = round(Math.min(HALL_STORE, this.stock + load));
          const first = this.delivered === 0;
          this.delivered = round(this.delivered + load);
          this.onEvent?.({ k: "freight", t: load, first });
        }
      }
    }
    if (m % MINUTES_PER_DAY === DISTRIBUTE_MINUTE) this.distribute();
  }

  /** 6 Uhr: Güterhalle verteilt die Waren an die Betriebe */
  private distribute() {
    const need = this.demand();
    if (!this.hasHall()) {
      this.short = false;
      return;
    }
    const give = round(Math.min(this.stock, need));
    this.stock = round(this.stock - give);
    this.short = give + 1e-9 < need;
    if (give > 0) this.econ?.earn("fracht", Math.round(give * FREIGHT_FEE));
    // was heute gebraucht wird, bestellen die Betriebe in Norddeich nach
    this.waiting = round(Math.min(MAX_WAITING, this.waiting + need));
    if (this.short) this.onEvent?.({ k: "empty" });
  }

  save(): SavedGoods {
    return {
      stock: this.stock,
      waiting: this.waiting,
      short: this.short,
      aboard: [...this.aboard],
      delivered: this.delivered,
    };
  }

  load(s: SavedGoods | undefined, now: number) {
    this.reset(now);
    if (!s) return;
    this.stock = s.stock;
    this.waiting = s.waiting;
    this.short = s.short;
    this.delivered = s.delivered;
    this.aboard = new Map(s.aboard);
  }
}
