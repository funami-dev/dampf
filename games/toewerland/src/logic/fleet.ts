/**
 * Flotte und Fahrplan (Spec Töwerland, „Dritte Stufe: Hafen und Fahrplan“). Zeiten sind
 * Spielminuten seit Spieltag 1, 00:00 (gleichlaufend mit der echten Tide-Zeit).
 */
import { MINUTES_PER_DAY, tideTime } from "./calendar.ts";
import { KEEL_CLEARANCE } from "./channel.ts";
import {
  FLIGHT_FROM,
  FLIGHT_TO,
  VEHICLE_TYPES,
  shipType,
  tripMinutes,
  type ShipType,
} from "./ships.ts";
import { AIRFIELD_STANDS } from "./build.ts";
import { extrema, waterLevel, type TideModel } from "./tide.ts";
import type { World } from "./build.ts";

export type Place = "juist" | "norddeich";

export interface Trip {
  /** Abfahrt (Spielminute) */
  dep: number;
  from: Place;
}

export interface OwnedShip {
  uid: number;
  type: string;
  /** Liegeort vor der ersten gespeicherten Fahrt */
  start: Place;
  /** nach Abfahrt sortiert */
  trips: Trip[];
}

/** Liegezeit zwischen zwei Fahrten in Minuten */
export const TURNAROUND = 15;
/** Planbar: heute und die nächsten 2 Tage */
export const PLAN_DAYS = 3;
const STEP = 5;

export type TripProblem =
  "ok" | "vergangen" | "zu-weit" | "wasser" | "flugzeit" | "vorher" | "nachher" | "unbekannt";

export const TRIP_TEXT: Record<TripProblem, string> = {
  ok: "",
  vergangen: "Diese Zeit ist schon vorbei",
  "zu-weit": "So weit voraus geht der Fahrplan nicht",
  wasser: "Zu wenig Wasser – die Fahrt muss ganz im grünen Tide-Fenster liegen",
  flugzeit: "Geflogen wird nur zwischen 8 und 20 Uhr – der Flug muss ganz im grünen Fenster liegen",
  vorher: "Das Schiff ist da noch unterwegs oder liegt woanders",
  nachher: "Passt nicht zur nächsten geplanten Fahrt",
  unbekannt: "Dieses Schiff gibt es nicht",
};

export type ShipState =
  | { kind: "juist" }
  | { kind: "norddeich" }
  | { kind: "fahrt"; trip: Trip; progress: number; minutes: number };

const other = (p: Place): Place => (p === "juist" ? "norddeich" : "juist");

export class Fleet {
  readonly ships: OwnedShip[] = [];
  private nextUid = 1;
  version = 0;

  constructor(
    private model: TideModel,
    /** Barre der Fahrrinne in cm über NHN */
    readonly sill: number,
    readonly world: World,
  ) {}

  clear() {
    this.ships.length = 0;
    this.nextUid = 1;
    this.sync();
  }

  private sync() {
    this.world.berthsNeeded = this.boats().length;
    this.world.planesNeeded = this.planes().length;
    this.version++;
  }

  /** nur die Schiffe (ohne Flugzeuge), in Flotten-Reihenfolge */
  boats(): OwnedShip[] {
    return this.ships.filter((s) => !shipType(s.type).air);
  }

  /** nur die Flugzeuge (Stufe 0.18) */
  planes(): OwnedShip[] {
    return this.ships.filter((s) => shipType(s.type).air);
  }

  isPlane(s: OwnedShip): boolean {
    return !!shipType(s.type).air;
  }

  /** Nummer des Schiffs unter den Schiffen (für die Liegeplätze); −1 bei Flugzeugen */
  berthIndex(s: OwnedShip): number {
    return this.isPlane(s) ? -1 : this.boats().indexOf(s);
  }

  get(uid: number): OwnedShip | undefined {
    return this.ships.find((s) => s.uid === uid);
  }

  typeOf(uid: number): ShipType {
    return shipType(this.get(uid)!.type);
  }

  /** Wasserstand, den ein Schiff mindestens braucht (cm über NHN) */
  minLevel(t: ShipType): number {
    return this.sill + t.draft + KEEL_CLEARANCE;
  }

  canAddShip(): boolean {
    return this.boats().length < this.world.berths();
  }

  /** Flugzeug dazuholen geht nur mit Flugplatz und freiem Abstellplatz */
  canAddPlane(): boolean {
    return !!this.world.airfield() && this.planes().length < AIRFIELD_STANDS;
  }

  addShip(type: string, trips: Trip[] = [], start: Place = "juist"): OwnedShip | null {
    const t = VEHICLE_TYPES.find((s) => s.id === type);
    if (!t) return null;
    if (t.air ? !this.canAddPlane() : !this.canAddShip()) return null;
    const s: OwnedShip = { uid: this.nextUid++, type, start, trips: [...trips] };
    this.ships.push(s);
    this.sync();
    return s;
  }

  /** Schiff abgeben: nur ohne Fahrten ab jetzt */
  removeShip(uid: number, now: number): boolean {
    const i = this.ships.findIndex((s) => s.uid === uid);
    if (i < 0) return false;
    const s = this.ships[i]!;
    if (s.trips.some((t) => t.dep + tripMinutes(shipType(s.type)) > now)) return false;
    this.ships.splice(i, 1);
    this.sync();
    return true;
  }

  /** Liegt der ganze Flug im Flugfenster 8–20 Uhr? */
  inFlightWindow(t: ShipType, dep: number): boolean {
    const day = Math.floor(dep / MINUTES_PER_DAY) * MINUTES_PER_DAY;
    return dep - day >= FLIGHT_FROM && dep + tripMinutes(t) - day <= FLIGHT_TO;
  }

  /** Liegt die ganze Fahrt in einem Tide-Fenster? */
  enoughWater(t: ShipType, dep: number): boolean {
    if (t.air) return this.inFlightWindow(t, dep);
    const min = this.minLevel(t);
    const end = dep + tripMinutes(t);
    for (let m = dep; m < end; m += STEP)
      if (waterLevel(this.model, tideTime(m)) < min) return false;
    return waterLevel(this.model, tideTime(end)) >= min;
  }

  /** Wo liegt das Schiff zur Zeit m (ohne die Fahrt `skip`)? */
  placeAt(s: OwnedShip, m: number, skip?: Trip): Place {
    let p: Place = s.start;
    const dur = tripMinutes(shipType(s.type));
    for (const t of s.trips) {
      if (t === skip) continue;
      if (t.dep + dur <= m) p = other(t.from);
    }
    return p;
  }

  /** Prüft eine neue Fahrt mit Abfahrt dep */
  /** Wo liegt das Schiff vor einer Fahrt mit Abfahrt dep (Richtung der Fahrt)? */
  private fromAt(s: OwnedShip, dep: number, skip?: Trip): Place {
    const prev = [...s.trips].reverse().find((x) => x !== skip && x.dep <= dep);
    return prev ? other(prev.from) : s.start;
  }

  check(uid: number, dep: number, now: number, skip?: Trip): TripProblem {
    const s = this.get(uid);
    if (!s) return "unbekannt";
    const t = shipType(s.type);
    const dur = tripMinutes(t);
    if (dep < now) return "vergangen";
    const lastDay = Math.floor(now / MINUTES_PER_DAY) + PLAN_DAYS;
    if (dep + dur > lastDay * MINUTES_PER_DAY + MINUTES_PER_DAY) return "zu-weit";
    const others = s.trips.filter((x) => x !== skip);
    const prev = [...others].reverse().find((x) => x.dep <= dep);
    const next = others.find((x) => x.dep > dep);
    if (prev && prev.dep + dur + TURNAROUND > dep) return "vorher";
    const from = this.fromAt(s, dep, skip);
    if (skip && skip.from !== from) return "vorher";
    if (next && (next.dep < dep + dur + TURNAROUND || next.from !== other(from))) return "nachher";
    if (!this.enoughWater(t, dep)) return t.air ? "flugzeit" : "wasser";
    return "ok";
  }

  /** Fahrt anlegen; Richtung ergibt sich aus dem Liegeort */
  addTrip(uid: number, dep: number, now: number): TripProblem {
    const r = this.check(uid, dep, now);
    if (r !== "ok") return r;
    const s = this.get(uid)!;
    const from = this.fromAt(s, dep);
    s.trips.push({ dep, from });
    s.trips.sort((a, b) => a.dep - b.dep);
    this.version++;
    return "ok";
  }

  /** Fahrt verschieben (Ziehen im Fahrplan) */
  moveTrip(uid: number, trip: Trip, dep: number, now: number): TripProblem {
    if (trip.dep < now) return "vergangen";
    const r = this.check(uid, dep, now, trip);
    if (r !== "ok") return r;
    trip.dep = dep;
    this.get(uid)!.trips.sort((a, b) => a.dep - b.dep);
    this.version++;
    return "ok";
  }

  /**
   * Fahrt löschen – mit allen späteren Fahrten dieses Schiffs, weil sonst die Richtungen nicht
   * mehr stimmen. Gibt die Zahl der gelöschten Fahrten zurück.
   */
  removeTrip(uid: number, trip: Trip, now: number): number {
    const s = this.get(uid);
    if (!s || trip.dep < now) return 0;
    const i = s.trips.indexOf(trip);
    if (i < 0) return 0;
    const n = s.trips.length - i;
    s.trips.splice(i);
    this.version++;
    return n;
  }

  /** „Vorschlag“: den Rest des Tages mit den frühestmöglichen Fahrten füllen */
  suggest(uid: number, day: number, now: number): number {
    const s = this.get(uid);
    if (!s) return 0;
    const dayStart = day * MINUTES_PER_DAY;
    const dayEnd = dayStart + MINUTES_PER_DAY;
    let n = 0;
    let t = Math.ceil(Math.max(dayStart, now) / STEP) * STEP;
    while (t < dayEnd) {
      if (this.check(uid, t, now) === "ok" && !s.trips.some((x) => x.dep > t)) {
        this.addTrip(uid, t, now);
        n++;
        t += tripMinutes(shipType(s.type)) + TURNAROUND;
      } else t += STEP;
    }
    return n;
  }

  /** Erstes Hochwasser eines Tages (Spielminute) */
  firstHighWater(day: number): number {
    const from = tideTime(day * MINUTES_PER_DAY);
    const hw = extrema(this.model, from, from + MINUTES_PER_DAY * 60000).find(
      (e) => e.kind === "hoch",
    );
    return hw ? day * MINUTES_PER_DAY + (hw.ms - from) / 60000 : day * MINUTES_PER_DAY;
  }

  /** „Wie gestern“: Fahrten des Vortags übernehmen, verschoben um die Tide */
  copyYesterday(uid: number, day: number, now: number): number {
    const s = this.get(uid);
    if (!s) return 0;
    // Flugzeuge: ohne Verschieben (die Tide spielt keine Rolle)
    const shift = this.isPlane(s)
      ? MINUTES_PER_DAY
      : Math.round((this.firstHighWater(day) - this.firstHighWater(day - 1)) / STEP) * STEP;
    const y0 = (day - 1) * MINUTES_PER_DAY;
    const yesterday = s.trips.filter((t) => t.dep >= y0 && t.dep < y0 + MINUTES_PER_DAY);
    let n = 0;
    for (const t of yesterday) {
      if (this.addTrip(uid, t.dep + shift, now) === "ok") n++;
    }
    return n;
  }

  /** Fahrten eines Tages */
  tripsOn(uid: number, day: number): Trip[] {
    const s = this.get(uid);
    const a = day * MINUTES_PER_DAY;
    return s ? s.trips.filter((t) => t.dep >= a && t.dep < a + MINUTES_PER_DAY) : [];
  }

  /** Zustand eines Schiffs zur Zeit m */
  state(s: OwnedShip, m: number): ShipState {
    const dur = tripMinutes(shipType(s.type));
    for (const t of s.trips) {
      if (t.dep <= m && m < t.dep + dur) {
        return { kind: "fahrt", trip: t, progress: (m - t.dep) / dur, minutes: dur };
      }
    }
    return { kind: this.placeAt(s, m) };
  }

  /** Alte Fahrten (vor gestern) vergessen, damit der Spielstand klein bleibt */
  prune(now: number) {
    const keep = (Math.floor(now / MINUTES_PER_DAY) - 1) * MINUTES_PER_DAY;
    for (const s of this.ships) {
      while (s.trips.length && s.trips[0]!.dep < keep) {
        s.start = other(s.trips.shift()!.from);
      }
    }
  }
}
