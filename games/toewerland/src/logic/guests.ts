/**
 * Gäste (Spec Töwerland, „Vierte Stufe: Gäste“): buchen freie Zimmer, warten in Norddeich, kommen
 * mit der Fähre, gehen über die Wege zur Unterkunft, spazieren, reisen nach 3–7 Nächten wieder ab.
 * Gerechnet wird in ganzen Spielminuten; die Lage beim Gehen wird für das Zeichnen zwischen den
 * Minuten berechnet. Reine Logik ohne Grafik.
 */
import type { NewsEvent } from "./news.ts";
import { MINUTES_PER_DAY, calendar, type Season } from "./calendar.ts";
import {
  BEDS_PER_ROOM,
  Path,
  SECTION_CAPACITY,
  type House,
  type Pier,
  type Section,
  type World,
} from "./build.ts";
import { BASKETS, beachFactor } from "./beach.ts";
import { envFactor, environment, natureNote } from "./env.ts";
import { charFactor, charNote, character } from "./character.ts";
import {
  GUEST_NOTE_KEYS,
  guestAverage,
  priceValue,
  reputation,
  wayValue,
  type GuestNote,
} from "./mood.ts";
import { idx, inBounds } from "./terrain.ts";
import type { Fleet } from "./fleet.ts";
import { shipType, tripMinutes } from "./ships.ts";
import { arrivalTile } from "./shipview.ts";
import { DINNER_TAX, FLIGHT_FARE, SHOP_TAX, shipEcon } from "./balance.ts";
import type { Economy } from "./economy.ts";
import { DISTRIBUTE_MINUTE, EMPTY_MOOD } from "./goods.ts";

export interface Tile {
  x: number;
  y: number;
}

export { BEDS_PER_ROOM };
/** höchstens so viele Menschen gleichzeitig auf der Insel */
export const MAX_PEOPLE = 5000;
/** Fahrradverleih: Räder je Verleih, Reichweite (Kacheln), Tempo auf Wegen, Laune */
export const BIKES = 30;
export const BIKE_RANGE = 20;
export const BIKE_SPEED = 3;
export const BIKE_MOOD = 3;
/** Läden und Wahrzeichen (Stufe 0.17) */
export const SHOP_SHARE = 0.5;
export const SHOP_MOOD = 3;
export const LIGHTHOUSE_MOOD = 5;
export const DINNER_MOOD = 5;
export const DINNER_GUESTS = 20;
export const DINNER_MINUTE = 18 * 60;
export const KURHAUS_BOOST = 1.1;
/** Laune-Grund „Mit dem Inselflieger gekommen“ (Stufe 0.18) */
export const FLIGHT_MOOD = 5;
/** Ziele für Spaziergänge und ihr Laune-Grund */
const STROLL_GOALS: Partial<Record<House["kind"], [GuestNote, number]>> = {
  spielzeugladen: ["spielzeug", SHOP_MOOD],
  blumenladen: ["blumen", SHOP_MOOD],
  leuchtturm: ["leuchtturm", LIGHTHOUSE_MOOD],
};
/** Anteil der freien Zimmer, die an einem Tag gebucht werden (bei 100 % Saison) */
export const BOOKING_RATE = 0.4;
export const SEASON_DEMAND: Record<Season, number> = {
  Sommer: 1,
  Frühling: 0.5,
  Herbst: 0.5,
  Winter: 0.1,
};
export const MIN_NIGHTS = 3;
export const MAX_NIGHTS = 7;
/** Abreise: Unterkunft verlassen um 8 Uhr */
export const LEAVE_MINUTE = 8 * 60;
/** Spaziergang zwischen 9 und 17 Uhr */
const WALK_FROM = 9 * 60;
const WALK_SPAN = 8 * 60;
/** an den Strand zwischen 10 und 13 Uhr, dort 2–4 Stunden */
const BEACH_FROM = 10 * 60;
const BEACH_SPAN = 3 * 60;
const BEACH_STAY_MIN = 2 * 60;
const BEACH_STAY_SPAN = 2 * 60;
/** so weit (Kacheln über Wege) geht ein Spaziergang höchstens */
const STROLL_RANGE = 30;

/** Kacheln je Spielminute nach Wegart */
export const WALK_SPEED: Record<number, number> = {
  [Path.None]: 3,
  [Path.Sand]: 3,
  [Path.Bohlen]: 4,
  [Path.Pflaster]: 5,
};

export type GuestState =
  | "norddeich" // gebucht, wartet in Norddeich
  | "faehre" // an Bord
  | "kommt" // geht vom Anleger zur Unterkunft
  | "zimmer"
  | "spaziert"
  | "zumstrand" // geht an den Strand
  | "strand" // ist am Strand
  | "vomstrand" // geht vom Strand zurück
  | "geht" // geht zum Hafen (Abreise)
  | "wartet"; // wartet am Anleger

export const STATE_TEXT: Record<GuestState, string> = {
  norddeich: "wartet in Norddeich auf die Fähre",
  faehre: "ist auf der Fähre",
  kommt: "geht zur Unterkunft",
  zimmer: "ist im Zimmer",
  spaziert: "macht einen Spaziergang",
  zumstrand: "geht an den Strand",
  strand: "ist am Strand",
  vomstrand: "kommt vom Strand zurück",
  geht: "geht zum Hafen",
  wartet: "wartet am Anleger",
};

export interface Walk {
  tiles: Tile[];
  /** Ankunftszeit an jeder Kachel in Minuten ab Start */
  times: number[];
  t0: number;
}

export interface Guest {
  id: number;
  name: string;
  /** Unterkunft (Haus-ID) oder null nach dem Auszug */
  house: number | null;
  nights: number;
  /** Tag (ab 0) der Abreise; gesetzt bei der Ankunft */
  leaveDay: number;
  state: GuestState;
  /** Schiff, auf dem der Gast ist (bei „faehre“) */
  ship: number;
  /** fährt gerade ab (an Bord ab Juist) */
  leaving: boolean;
  walk: Walk | null;
  /** Tag des letzten Spaziergangs */
  walked: number;
  /** wo er wartet (Anleger) oder am Strand liegt */
  at: Tile | null;
  /** Strandabschnitt (ID) beim Strandbesuch, sonst 0 */
  beach: number;
  /** bis zu dieser Minute bleibt er am Strand */
  until: number;
  /** gemieteter Strandkorb (1–50) oder 0 */
  basket: number;
  /** Laune-Gründe des Aufenthalts (Stufe 0.9) */
  notes: Partial<Record<GuestNote, number>>;
  /** Minuten Warten am Anleger */
  waited: number;
  /** Tag, an dem er ein Rad geliehen hat (sonst −1), und der Verleih (Haus-ID) */
  bike: number;
  bikeAt: number;
}

export interface GuestStats {
  locals: number;
  onIsland: number;
  beds: number;
  freeBeds: number;
  norddeich: number;
  waiting: number;
  arrivedToday: number;
  leftToday: number;
  cancelledToday: number;
  full: boolean;
}

/** gespeicherte Form eines Gasts (Unterkunft als Kachel) */
export interface SavedGuest {
  name: string;
  house: [number, number] | null;
  nights: number;
  leaveDay: number;
  state: GuestState;
  ship: number;
  leaving: boolean;
  walked: number;
  /** ab Stufe 0.9 */
  notes?: Partial<Record<GuestNote, number>>;
  waited?: number;
  /** ab Stufe 0.13: Tag und Verleih (Kachel) des geliehenen Rads */
  bike?: [number, number, number] | null;
}

export interface SavedGuests {
  seed: number;
  last: number;
  list: SavedGuest[];
  loads: [string, number][];
  today: [number, number, number];
}

export const FIRST = [
  "Anna",
  "Ben",
  "Clara",
  "David",
  "Emma",
  "Finn",
  "Greta",
  "Hannes",
  "Ida",
  "Jonas",
  "Karla",
  "Lukas",
  "Mia",
  "Noah",
  "Ole",
  "Paula",
  "Quirin",
  "Rieke",
  "Simon",
  "Tilda",
  "Uwe",
  "Vera",
  "Wiebke",
  "Xaver",
  "Yara",
  "Zoe",
  "Lotta",
  "Mats",
  "Frieda",
  "Theo",
  "Hanna",
  "Jan",
  "Merle",
  "Piet",
  "Sanne",
  "Tjark",
  "Inke",
  "Hauke",
  "Smilla",
  "Bente",
];
export const LAST = [
  "Albers",
  "Brandt",
  "Claßen",
  "Dirks",
  "Eilers",
  "Frerichs",
  "Gerdes",
  "Hinrichs",
  "Janssen",
  "Kruse",
  "Lüken",
  "Meyer",
  "Neumann",
  "Oltmanns",
  "Peters",
  "Rösing",
  "Schmidt",
  "Tammen",
  "Ulrichs",
  "Vogel",
  "Wilts",
  "Ziegler",
  "Becker",
  "Hoffmann",
  "Krüger",
  "Lange",
  "Möller",
  "Schulz",
  "Wagner",
  "Weber",
];

/** kleiner, speicherbarer Zufallsgenerator (mulberry32) */
export function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed + 0x6d2b79f5) | 0;
  let t = state.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function dayHash(id: number, day: number): number {
  let h = Math.imul(id ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(day + 1, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Minute des Spaziergangs eines Gasts an einem Tag (fest, ohne Zufallszustand) */
const strollMinute = (id: number, day: number) => WALK_FROM + (dayHash(id, day) % WALK_SPAN);
/** Minute des Strandbesuchs; Paare (gleiches Zimmer) gehen zusammen */
const beachMinute = (pair: number, day: number) =>
  BEACH_FROM + (dayHash(pair, day + 7919) % BEACH_SPAN);

/** Gäste, die gerade „unterwegs auf der Insel“ zu ihrer Unterkunft gehören */
const AT_HOME: ReadonlySet<GuestState> = new Set([
  "zimmer",
  "spaziert",
  "kommt",
  "zumstrand",
  "strand",
  "vomstrand",
]);

const isWohn = (h: House) => h.kind === "wohnhaus";

/** Einheimische in einem Haus (1 je nicht vermietetem Zimmer im Wohnhaus) */
export const localsIn = (h: House) => (isWohn(h) ? h.rooms - h.rented : 0);

export type RentResult = "ok" | "belegt" | "grenze" | "keins";
export const RENT_TEXT: Record<RentResult, string> = {
  ok: "",
  belegt: "In diesem Zimmer wohnen gerade Gäste – erst nach der Abreise",
  grenze: "Mehr Zimmer hat das Haus nicht",
  keins: "Hier werden alle Zimmer an Gäste vermietet",
};

/** Gehweg über Wege (kürzester Weg, 4 Nachbarn); null, wenn es keinen gibt */
export function findRoute(world: World, from: Tile, to: Tile): Tile[] | null {
  const m = world.map;
  if (!inBounds(m, from.x, from.y) || !inBounds(m, to.x, to.y)) return null;
  const start = idx(m, from.x, from.y);
  const goal = idx(m, to.x, to.y);
  if (start === goal) return [from];
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const x = i % m.w;
    const y = (i - x) / m.w;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(m, nx, ny)) continue;
      const j = idx(m, nx, ny);
      if (prev.has(j)) continue;
      if (j !== goal && !world.walkable(j)) continue;
      prev.set(j, i);
      if (j === goal) return unwind(prev, goal, m.w);
      queue.push(j);
    }
  }
  return null;
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

function unwind(prev: Map<number, number>, end: number, w: number): Tile[] {
  const out: Tile[] = [];
  for (let i = end; i !== -1; i = prev.get(i)!) out.push({ x: i % w, y: Math.floor(i / w) });
  return out.reverse();
}

/** Gehzeiten an jeder Kachel (nach Wegart) */
export function timeWalk(world: World, tiles: Tile[], m: number, speed = 1): Walk {
  const times = [0];
  for (let k = 1; k < tiles.length; k++) {
    const t = tiles[k]!;
    const kind = Number.isInteger(t.x) ? world.pathAt(t.x, t.y) : Path.None;
    const f = kind === Path.None ? 1 : speed;
    times.push(times[k - 1]! + 1 / (WALK_SPEED[kind]! * f));
  }
  return { tiles, times, t0: m };
}

/**
 * Spaziergang von `from` über Wege: hin zu einer zufälligen erreichbaren Wegkachel (4 bis 30
 * Kacheln weit) und zurück; null, wenn es keine gibt.
 */
export function strollTiles(world: World, from: Tile, random: () => number): Tile[] | null {
  const m_ = world.map;
  const start = idx(m_, from.x, from.y);
  const dist = new Map<number, number>([[start, 0]]);
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  const reach: number[] = [];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const d = dist.get(i)!;
    if (d >= STROLL_RANGE) continue;
    const x = i % m_.w;
    const y = (i - x) / m_.w;
    for (const [dx, dy] of DIRS) {
      if (!inBounds(m_, x + dx, y + dy)) continue;
      const j = idx(m_, x + dx, y + dy);
      if (dist.has(j) || !world.paths[j]) continue;
      dist.set(j, d + 1);
      prev.set(j, i);
      queue.push(j);
      if (d + 1 >= 4) reach.push(j);
    }
  }
  if (!reach.length) return null;
  const goal = reach[Math.floor(random() * reach.length)]!;
  const out = unwind(prev, goal, m_.w);
  return [...out, ...out.slice(0, -1).reverse()];
}

/**
 * Spaziergang zu einem Laden oder Wahrzeichen (bis 30 Kacheln über Wege) und zurück; zufällig
 * unter den erreichbaren Zielen; null, wenn keins erreichbar ist.
 */
export function goalStroll(
  world: World,
  from: Tile,
  random: () => number,
): { tiles: Tile[]; goal: House } | null {
  const m_ = world.map;
  const start = idx(m_, from.x, from.y);
  const dist = new Map<number, number>([[start, 0]]);
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  const found = new Map<number, { house: House; at: number }>();
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const d = dist.get(i)!;
    const x = i % m_.w;
    const y = (i - x) / m_.w;
    if (q > 0) {
      for (const [dx, dy] of DIRS) {
        const h = world.houseAt(x + dx, y + dy);
        if (h && STROLL_GOALS[h.kind] && !found.has(h.id)) found.set(h.id, { house: h, at: i });
      }
    }
    if (d >= STROLL_RANGE) continue;
    for (const [dx, dy] of DIRS) {
      if (!inBounds(m_, x + dx, y + dy)) continue;
      const j = idx(m_, x + dx, y + dy);
      if (dist.has(j) || !world.paths[j]) continue;
      dist.set(j, d + 1);
      prev.set(j, i);
      queue.push(j);
    }
  }
  if (!found.size) return null;
  const list = [...found.values()].sort((a, b) => a.house.id - b.house.id);
  const pick = list[Math.floor(random() * list.length)]!;
  const out = unwind(prev, pick.at, m_.w);
  return { tiles: [...out, ...out.slice(0, -1).reverse()], goal: pick.house };
}

/** gerade Linie (querfeldein), wenn es keinen Weg gibt */
export function straight(a: Tile, b: Tile): Tile[] {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
  const out: Tile[] = [];
  for (let k = 0; k <= n; k++) {
    out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

export class Guests {
  readonly list: Guest[] = [];
  private nextId = 1;
  private rng = { seed: 1 };
  /** zuletzt gerechnete Spielminute */
  last = 0;
  /** Gäste je Fahrt („uid:Abfahrt“) */
  readonly loads = new Map<string, number>();
  private today = { arrived: 0, left: 0, cancelled: 0 };
  /** heute vermietete Strandkörbe */
  basketsRented = 0;
  private routes = new Map<string, Tile[]>();
  private routesVersion = -1;
  /** zählt jede Änderung hoch (für die Anzeige) */
  version = 0;
  /** Einheimische als Personen (ab Stufe 0.11); sonst aus den freien Zimmern gezählt */
  localCount: (() => number) | null = null;
  /** Ereignisse für die Inselzeitung */
  onNews: ((e: NewsEvent) => void) | null = null;
  /** fehlen heute Waren aus der Güterhalle? (Stufe 0.19) */
  goodsEmpty: () => boolean = () => false;

  constructor(
    private world: World,
    private fleet: Fleet,
    /** Kasse (Einnahmen, Fahrtkosten, Preisfaktor); fehlt in Tests ohne Geld */
    private econ?: Economy,
  ) {}

  /** Neues Spiel: alles leer, Rechnung ab `minute` */
  reset(minute: number, seed = 1) {
    this.list.length = 0;
    this.nextId = 1;
    this.rng.seed = seed;
    this.last = Math.floor(minute);
    this.loads.clear();
    this.today = { arrived: 0, left: 0, cancelled: 0 };
    this.version++;
  }

  private random(): number {
    return nextRandom(this.rng);
  }

  /** Zimmer eines Hauses, die gerade Gäste belegen (gebucht bis Auszug) */
  usedRooms(h: House): number {
    let n = 0;
    for (const g of this.list) if (g.house === h.id) n++;
    return Math.ceil(n / BEDS_PER_ROOM);
  }

  guestsIn(h: House): number {
    let n = 0;
    for (const g of this.list) {
      if (g.house === h.id && AT_HOME.has(g.state)) n++;
    }
    return n;
  }

  /** vermietete Zimmer eines Wohnhauses einstellen */
  setRented(h: House, n: number): RentResult {
    if (!isWohn(h)) return "keins";
    if (n < 0 || n > h.rooms) return "grenze";
    if (n < this.usedRooms(h)) return "belegt";
    h.rented = n;
    this.world.version++;
    this.version++;
    return "ok";
  }

  stats(): GuestStats {
    let locals = 0;
    let beds = 0;
    let used = 0;
    for (const h of this.world.houses.values()) {
      if (!this.localCount) locals += localsIn(h);
      beds += h.rented * BEDS_PER_ROOM;
      used += Math.min(h.rented, this.usedRooms(h)) * BEDS_PER_ROOM;
    }
    let onIsland = 0;
    let norddeich = 0;
    let waiting = 0;
    for (const g of this.list) {
      if (g.state === "norddeich") norddeich++;
      else if (g.state === "faehre") continue;
      else onIsland++;
      if (g.state === "wartet") waiting++;
    }
    if (this.localCount) locals = this.localCount();
    return {
      locals,
      onIsland,
      beds,
      freeBeds: Math.max(0, beds - used),
      norddeich,
      waiting,
      arrivedToday: this.today.arrived,
      leftToday: this.today.left,
      cancelledToday: this.today.cancelled,
      full: locals + onIsland + norddeich >= MAX_PEOPLE,
    };
  }

  /** Alle Spielminuten bis `now` rechnen */
  advance(now: number) {
    const end = Math.floor(now);
    if (end < this.last) {
      this.last = end;
      return;
    }
    if (this.routesVersion !== this.world.version) {
      this.routes.clear();
      this.routesVersion = this.world.version;
      this.dropMissingHouses();
      this.dropMissingSections();
    }
    for (let m = this.last + 1; m <= end; m++) this.step(m);
    this.last = end;
  }

  private step(m: number) {
    const day = Math.floor(m / MINUTES_PER_DAY);
    const tod = m - day * MINUTES_PER_DAY;
    if (tod === 0) {
      this.econ?.midnight(day);
      this.chargeNight();
      this.today = { arrived: 0, left: 0, cancelled: 0 };
      this.basketsRented = 0;
      this.cancelWaiting();
      this.book(m);
      const st = this.stats();
      this.onNews?.({ k: "day", onIsland: st.onIsland, full: st.full });
    }
    this.ships(m);
    if (tod === DISTRIBUTE_MINUTE && this.goodsEmpty()) this.noBreakfast();
    for (const g of this.list) if (g.state === "wartet") g.waited++;
    // Gehwege zu Ende?
    for (const g of this.list) {
      if (!g.walk) continue;
      const w = g.walk;
      if (m < w.t0 + w.times[w.times.length - 1]!) continue;
      const end = w.tiles[w.tiles.length - 1]!;
      g.walk = null;
      if (g.state === "geht") {
        g.state = "wartet";
        g.at = this.harbor();
      } else if (g.state === "zumstrand") this.arriveBeach(g, end, m);
      else if (g.state === "kommt" || g.state === "spaziert" || g.state === "vomstrand") {
        g.state = "zimmer";
        g.beach = 0;
        g.basket = 0;
      }
      this.version++;
    }
    for (const g of this.list) if (g.state === "strand" && m >= g.until) this.leaveBeach(g, m);
    if (tod === DINNER_MINUTE) this.dinner(day, m);
    if (tod === LEAVE_MINUTE) this.departures(day, m);
    const beachDay = this.world.sections.size > 0 && calendar(m).season !== "Winter";
    for (const g of this.list) {
      if (g.state !== "zimmer" || g.walked === day || g.leaveDay === day) continue;
      if (beachDay) {
        if (tod !== beachMinute(this.pairOf(g), day)) continue;
        g.walked = day;
        if (!this.goToBeach(g, m)) this.stroll(g, m);
        continue;
      }
      if (tod !== strollMinute(g.id, day)) continue;
      g.walked = day;
      this.stroll(g, m);
    }
  }

  /** Paar-Nummer: das ältere Mitglied eines Zimmers (gleiche Unterkunft und Nachname) */
  private pairOf(g: Guest): number {
    return g.id - ((g.id - 1) % BEDS_PER_ROOM);
  }

  /** Gäste auf (oder auf dem Weg zu) einem Abschnitt */
  beachGuests(sec: Section): number {
    let n = 0;
    for (const g of this.list) {
      if (g.beach === sec.id && (g.state === "zumstrand" || g.state === "strand")) n++;
    }
    return n;
  }

  /** Strandkörbe eines Abschnitts, die gerade vermietet sind */
  basketsUsed(sec: Section): number {
    const used = new Set<number>();
    for (const g of this.list) if (g.beach === sec.id && g.basket) used.add(g.basket);
    return used.size;
  }

  /** Zum nächsten erreichbaren Abschnitt mit Platz gehen; false, wenn es keinen gibt */
  private goToBeach(g: Guest, m: number): boolean {
    const home = this.houseTile(g);
    if (!home) return false;
    const partner = this.list.find(
      (o) => o !== g && this.pairOf(o) === this.pairOf(g) && o.beach && o.state === "zumstrand",
    );
    const all = [...this.world.sections.values()];
    const options = all
      .filter((s) => this.beachGuests(s) < SECTION_CAPACITY)
      .map((s) => ({ s, d: Math.hypot(s.tiles[0]!.x - home.x, s.tiles[0]!.y - home.y) }))
      .sort((a, b) => a.d - b.d || a.s.id - b.s.id);
    if (partner) options.sort((a, b) => +(b.s.id === partner.beach) - +(a.s.id === partner.beach));
    if (all.length && !options.length) {
      g.notes.voll = -10;
      this.onNews?.({ k: "beachFull" });
    }
    for (const { s } of options) {
      const spot = s.tiles[this.pairOf(g) % s.tiles.length]!;
      const tiles = findRoute(this.world, home, spot);
      if (!tiles) continue;
      g.state = "zumstrand";
      g.beach = s.id;
      g.basket = 0;
      this.rentBike(g, m);
      g.walk = this.timed(tiles, m, this.bikeSpeed(g, m));
      this.version++;
      return true;
    }
    return false;
  }

  /** Am Strand angekommen: Platz suchen, Korb mieten, Zeit bis zur Rückkehr */
  private arriveBeach(g: Guest, end: Tile, m: number) {
    const sec = this.world.sections.get(g.beach);
    if (!sec) {
      this.goHome(g, end, m);
      return;
    }
    g.state = "strand";
    const k = (this.pairOf(g) * 7 + (g.id % BEDS_PER_ROOM) * 3) % 9;
    g.at = { x: end.x - 0.3 + (k % 3) * 0.3, y: end.y - 0.3 + Math.floor(k / 3) * 0.3 };
    g.until = this.pairUntil(g, m);
    g.basket = 0;
    g.notes.strand = 10;
    if (sec.guard) g.notes.aufsicht = 5;
    if (sec.rental && calendar(m).season !== "Winter") {
      const partner = this.list.find(
        (o) => o !== g && this.pairOf(o) === this.pairOf(g) && o.beach === sec.id && o.basket,
      );
      if (partner) {
        g.basket = partner.basket;
        g.notes.korb = 5;
      } else if (this.basketsUsed(sec) < BASKETS) {
        const used = new Set(this.list.filter((o) => o.beach === sec.id).map((o) => o.basket));
        let b = 1;
        while (used.has(b)) b++;
        g.basket = b;
        g.notes.korb = 5;
        this.econ?.earn("strandkorb", this.econ.prices.strandkorb);
        this.basketsRented++;
      }
    }
  }

  /** Paare bleiben gleich lange (fest aus Paar und Tag) */
  private pairUntil(g: Guest, m: number): number {
    const day = Math.floor(m / MINUTES_PER_DAY);
    const start = day * MINUTES_PER_DAY + beachMinute(this.pairOf(g), day);
    const stay = BEACH_STAY_MIN + (dayHash(this.pairOf(g), day + 104729) % (BEACH_STAY_SPAN + 1));
    return Math.max(m + 1, start + stay);
  }

  private leaveBeach(g: Guest, m: number) {
    const from = g.at ? roundTile(g.at) : null;
    this.goHome(g, from, m);
  }

  private goHome(g: Guest, from: Tile | null, m: number) {
    const home = this.houseTile(g);
    g.at = null;
    g.beach = 0;
    g.basket = 0;
    if (!home || !from) {
      g.walk = null;
      g.state = "zimmer";
    } else {
      g.state = "vomstrand";
      g.walk = this.timed(
        findRoute(this.world, roundTile(from), home) ?? straight(from, home),
        m,
        this.bikeSpeed(g, m),
      );
    }
    this.version++;
  }

  /** Abgerissener Abschnitt: wer dort ist, geht nach Hause */
  private dropMissingSections() {
    for (const g of this.list) {
      if (!g.beach || this.world.sections.has(g.beach)) continue;
      if (g.state === "strand") this.leaveBeach(g, this.last);
      else if (g.state === "zumstrand") {
        const p = this.posAt(g, this.last);
        g.walk = null;
        this.goHome(g, p ? roundTile(p) : null, this.last);
      } else g.beach = 0;
    }
  }

  /** Kurtaxe für die Nacht: jeder Gast mit Unterkunft auf der Insel */
  private chargeNight() {
    if (!this.econ) return;
    let n = 0;
    for (const g of this.list) {
      if (g.house === null || g.state === "norddeich" || g.state === "faehre") continue;
      n++;
    }
    this.econ.earn("kurtaxe", n * this.econ.prices.kurtaxe);
  }

  /** Wer bis Mitternacht keinen Platz auf der Fähre bekommen hat, sagt ab */
  private cancelWaiting() {
    const before = this.list.length;
    for (let i = this.list.length - 1; i >= 0; i--) {
      if (this.list[i]!.state === "norddeich") this.list.splice(i, 1);
    }
    this.today.cancelled += before - this.list.length;
    if (before > this.list.length) this.onNews?.({ k: "cancelled", n: before - this.list.length });
    if (before !== this.list.length) this.version++;
  }

  /** Buchen um 0 Uhr (und beim Start eines neuen Spiels): freie Zimmer × Saison × Rate, in Paaren */
  book(m: number) {
    const season = calendar(m).season;
    const free: House[] = [];
    for (const h of this.world.houses.values()) {
      const n = h.rented - this.usedRooms(h);
      for (let k = 0; k < n; k++) free.push(h);
    }
    const factor =
      (this.econ?.priceFactor() ?? 1) *
      beachFactor(this.world) *
      reputation(guestAverage(this.list)) *
      envFactor(environment(this.world).value) *
      charFactor(character(this.world).value) *
      (this.hasKind("kurhaus") ? KURHAUS_BOOST : 1);
    let rooms = Math.round(free.length * SEASON_DEMAND[season] * BOOKING_RATE * factor);
    const s = this.stats();
    const room = Math.floor((MAX_PEOPLE - s.locals - s.onIsland - s.norddeich) / BEDS_PER_ROOM);
    rooms = Math.max(0, Math.min(rooms, room));
    for (let k = 0; k < rooms && free.length; k++) {
      const j = Math.floor(this.random() * free.length);
      const h = free.splice(j, 1)[0]!;
      const nights = MIN_NIGHTS + Math.floor(this.random() * (MAX_NIGHTS - MIN_NIGHTS + 1));
      const last = LAST[Math.floor(this.random() * LAST.length)]!;
      for (let b = 0; b < BEDS_PER_ROOM; b++) {
        const first = FIRST[Math.floor(this.random() * FIRST.length)]!;
        this.list.push({
          id: this.nextId++,
          name: `${first} ${last}`,
          house: h.id,
          nights,
          leaveDay: -1,
          state: "norddeich",
          ship: 0,
          leaving: false,
          walk: null,
          walked: -1,
          at: null,
          beach: 0,
          until: 0,
          basket: 0,
          notes: {},
          waited: 0,
          bike: -1,
          bikeAt: 0,
        });
      }
    }
    if (rooms) this.version++;
  }

  /** Stufe 0.19: fehlen um 6 Uhr Waren, gibt es in Hotel und Kurhaus kein richtiges Frühstück */
  private noBreakfast() {
    for (const g of this.list) {
      const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
      if (h && (h.kind === "hotel" || h.kind === "kurhaus") && g.state !== "norddeich")
        g.notes.fruehstueck = -EMPTY_MOOD;
    }
    this.version++;
  }

  /** Ab- und Anlegen der Schiffe in Minute m */
  private ships(m: number) {
    this.fleet.ships.forEach((s) => {
      const t = shipType(s.type);
      const dur = tripMinutes(t);
      for (const trip of s.trips) {
        if (trip.dep === m) {
          const cost = shipEcon(s.type).trip;
          if (cost) this.econ?.spend("fahrten", cost);
          this.board(s.uid, trip.from, t.pax, `${s.uid}:${trip.dep}`);
        }
        if (trip.dep + dur === m) this.land(s.uid, trip.from, !!t.air, m);
      }
    });
  }

  private board(uid: number, from: "juist" | "norddeich", seats: number, key: string) {
    let n = 0;
    const want = from === "norddeich" ? "norddeich" : "wartet";
    for (const g of this.list) {
      if (n >= seats) break;
      if (g.state !== want) continue;
      g.state = "faehre";
      g.ship = uid;
      g.leaving = from === "juist";
      g.at = null;
      n++;
    }
    this.loads.set(key, n);
    this.econ?.earn("hafen", n * this.econ.prices.hafen);
    if (n) this.version++;
  }

  private land(uid: number, from: "juist" | "norddeich", air: boolean, m: number) {
    const day = Math.floor(m / MINUTES_PER_DAY);
    const arrive = arrivalTile(this.world, this.fleet, uid);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i]!;
      if (g.state !== "faehre" || g.ship !== uid) continue;
      if (from === "juist") {
        this.onNews?.({ k: "left", waited: g.waited });
        this.list.splice(i, 1);
        this.today.left++;
        continue;
      }
      const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
      g.leaveDay = day + g.nights;
      this.today.arrived++;
      this.onNews?.({ k: "arrived" });
      if (air) {
        // Inselflieger (Stufe 0.18): Flugpreis = 3 × Fahrpreis
        this.econ?.earn("flug", FLIGHT_FARE * this.econ.prices.fahrpreis);
        g.notes.flug = FLIGHT_MOOD;
      } else this.econ?.earn("fahrpreis", this.econ.prices.fahrpreis);
      if (!h) {
        // Unterkunft abgerissen: gleich wieder zum Hafen
        g.house = null;
        g.state = "wartet";
        g.at = this.harbor() ?? arrive;
        continue;
      }
      const start = arrive ?? { x: h.x, y: h.y };
      g.state = "kommt";
      g.walk = this.walkBetween(start, h, m);
      g.notes.weg = wayValue(g.walk.tiles.length - 1);
      if (this.econ) g.notes.preise = priceValue(this.econ.priceFactor());
      g.notes.natur = natureNote(environment(this.world).value);
      g.notes.charakter = charNote(character(this.world).value);
    }
    this.version++;
  }

  /** um 8 Uhr: Abreisende verlassen die Unterkunft und gehen zum Hafen */
  private departures(day: number, m: number) {
    for (const g of this.list) {
      if (g.leaveDay !== day || g.house === null) continue;
      if (!AT_HOME.has(g.state)) continue;
      this.leaveHouse(g, m);
    }
  }

  private leaveHouse(g: Guest, m: number) {
    const from = this.posAt(g, m) ?? this.houseTile(g);
    g.house = null;
    g.beach = 0;
    g.basket = 0;
    const target = this.harbor();
    if (!target || !from) {
      g.walk = null;
      g.state = "wartet";
      g.at = target ?? from;
      return;
    }
    g.state = "geht";
    g.walk = this.walkBetween(roundTile(from), target, m);
    this.version++;
  }

  private houseTile(g: Guest): Tile | null {
    const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
    return h ? { x: h.x, y: h.y } : null;
  }

  /** Abgerissene Unterkunft: wer dort wohnt, reist ab; wer noch bucht, sagt ab */
  private dropMissingHouses() {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i]!;
      if (g.house === null || this.world.houses.has(g.house)) continue;
      if (g.state === "norddeich") {
        this.list.splice(i, 1);
        this.today.cancelled++;
        this.onNews?.({ k: "cancelled", n: 1 });
      } else if (g.state === "faehre") g.house = null;
      else {
        const p = this.posAt(g, this.last);
        const at = p ? roundTile(p) : null;
        g.house = null;
        g.beach = 0;
        g.basket = 0;
        g.walk = null;
        const target = this.harbor();
        if (target && at) {
          g.state = "geht";
          g.walk = this.walkBetween(at, target, this.last);
        } else {
          g.state = "wartet";
          g.at = target ?? at;
        }
      }
      this.version++;
    }
  }

  /** Treffpunkt am Hafen: der erste Anleger */
  private harbor(): Tile | null {
    let best: Pier | null = null;
    for (const p of this.world.piers.values()) if (!best || p.id < best.id) best = p;
    return best ? { x: best.x, y: best.y } : null;
  }

  private hasKind(kind: House["kind"]): boolean {
    for (const h of this.world.houses.values()) if (h.kind === kind) return true;
    return false;
  }

  private stroll(g: Guest, m: number) {
    const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
    if (!h) return;
    // nur wenn es Ziele gibt, damit ältere Spielstände denselben Zufall behalten
    const goals = [...this.world.houses.values()].some((x) => STROLL_GOALS[x.kind]);
    if (goals && this.random() < SHOP_SHARE) {
      const trip = goalStroll(this.world, h, () => this.random());
      if (trip) {
        const [note, value] = STROLL_GOALS[trip.goal.kind]!;
        if (trip.goal.kind !== "leuchtturm" && this.goodsEmpty()) g.notes.regale = -EMPTY_MOOD;
        else g.notes[note] = value;
        if (trip.goal.kind !== "leuchtturm") this.econ?.earn("gewerbe", SHOP_TAX);
        g.state = "spaziert";
        this.rentBike(g, m);
        g.walk = this.timed(trip.tiles, m, this.bikeSpeed(g, m));
        this.version++;
        return;
      }
    }
    const tiles = strollTiles(this.world, h, () => this.random());
    if (!tiles) return;
    g.state = "spaziert";
    this.rentBike(g, m);
    g.walk = this.timed(tiles, m, this.bikeSpeed(g, m));
    this.version++;
  }

  /** 18 Uhr: Gäste in der Nähe gehen ins Restaurant essen (höchstens 20 je Restaurant) */
  private dinner(day: number, m: number) {
    const rests = [...this.world.houses.values()]
      .filter((r) => r.kind === "restaurant")
      .sort((a, b) => a.id - b.id);
    for (const r of rests) {
      const near = this.list
        .filter((g) => {
          if (g.state !== "zimmer" || g.leaveDay === day || g.notes.restaurant) return false;
          const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
          return !!h && Math.max(Math.abs(h.x - r.x), Math.abs(h.y - r.y)) <= STROLL_RANGE;
        })
        .sort((a, b) => dayHash(a.id, day) - dayHash(b.id, day) || a.id - b.id);
      let n = 0;
      for (const g of near) {
        if (n >= DINNER_GUESTS) break;
        const h = this.world.houses.get(g.house!)!;
        const route = findRoute(this.world, h, r);
        if (!route) continue;
        if (this.goodsEmpty()) g.notes.regale = -EMPTY_MOOD;
        else g.notes.restaurant = DINNER_MOOD;
        this.econ?.earn("gewerbe", DINNER_TAX);
        g.state = "spaziert";
        g.walk = this.timed([...route, ...route.slice(0, -1).reverse()], m);
        n++;
      }
      if (n) this.version++;
    }
  }

  private walkBetween(a: Tile, b: Tile, m: number): Walk {
    const key = `${a.x},${a.y}>${b.x},${b.y}`;
    let tiles = this.routes.get(key);
    if (!tiles) {
      tiles = findRoute(this.world, a, b) ?? straight(a, b);
      this.routes.set(key, tiles);
    }
    return this.timed(tiles, m);
  }

  private timed(tiles: Tile[], m: number, speed = 1): Walk {
    return timeWalk(this.world, tiles, m, speed);
  }

  /** Fahrradverleih in Reichweite mit freien Rädern (nächster zuerst) */
  private rentalFor(g: Guest, day: number): House | null {
    const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
    if (!h) return null;
    let best: House | null = null;
    let bestD = Infinity;
    for (const r of this.world.houses.values()) {
      if (r.kind !== "fahrradverleih") continue;
      const d = Math.max(Math.abs(r.x - h.x), Math.abs(r.y - h.y));
      if (d > BIKE_RANGE || d >= bestD) continue;
      if (this.bikesUsed(r, day) >= BIKES) continue;
      best = r;
      bestD = d;
    }
    return best;
  }

  /** Räder eines Verleihs, die an diesem Tag verliehen sind */
  bikesUsed(r: House, day: number): number {
    let n = 0;
    for (const g of this.list) if (g.bikeAt === r.id && g.bike === day) n++;
    return n;
  }

  /** hat der Gast heute ein Rad (und gibt es den Verleih noch)? */
  hasBike(g: Guest, m: number): boolean {
    return g.bike === Math.floor(m / MINUTES_PER_DAY) && this.world.houses.has(g.bikeAt);
  }

  /** morgens beim ersten Losgehen ein Rad leihen (wenn eins frei ist) */
  private rentBike(g: Guest, m: number) {
    const day = Math.floor(m / MINUTES_PER_DAY);
    if (g.bike === day) return;
    const r = this.rentalFor(g, day);
    if (!r) return;
    g.bike = day;
    g.bikeAt = r.id;
    g.notes.rad = BIKE_MOOD;
    this.econ?.earn("radmiete", this.econ.prices.radmiete);
  }

  private bikeSpeed(g: Guest, m: number) {
    return this.hasBike(g, m) ? BIKE_SPEED : 1;
  }

  /** Lage eines Gasts (Kachel, Kommazahlen) oder null, wenn er nicht zu sehen ist */
  posAt(g: Guest, minute: number): Tile | null {
    if (g.walk) {
      const w = g.walk;
      const t = minute - w.t0;
      const ts = w.times;
      if (t <= 0) return { ...w.tiles[0]! };
      if (t >= ts[ts.length - 1]!) return { ...w.tiles[w.tiles.length - 1]! };
      let k = 1;
      while (ts[k]! < t) k++;
      const a = w.tiles[k - 1]!;
      const b = w.tiles[k]!;
      const f = (t - ts[k - 1]!) / (ts[k]! - ts[k - 1]! || 1);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    if (g.state === "strand" && g.at) return { ...g.at };
    if (g.state === "wartet" && g.at) {
      // nebeneinander auf dem Anleger stehen
      const k = g.id % 7;
      return { x: g.at.x + ((k % 3) - 1) * 0.22, y: g.at.y + (Math.floor(k / 3) - 1) * 0.22 };
    }
    return null;
  }

  /** sichtbare Gäste zur Zeit `minute` */
  visible(minute: number): { g: Guest; x: number; y: number }[] {
    const out: { g: Guest; x: number; y: number }[] = [];
    for (const g of this.list) {
      const p = this.posAt(g, minute);
      if (!p) continue;
      // beim Gehen leicht versetzt, damit Gruppen nicht genau übereinander laufen
      const o = g.walk ? ((g.id % 5) - 2) * 0.13 : 0;
      out.push({ g, x: p.x + o, y: p.y - o });
    }
    return out;
  }

  /** Gäste an Bord eines Schiffs */
  aboard(uid: number): number {
    let n = 0;
    for (const g of this.list) if (g.state === "faehre" && g.ship === uid) n++;
    return n;
  }

  get(id: number): Guest | undefined {
    return this.list.find((g) => g.id === id);
  }

  /** Text für das Infofenster eines Gasts */
  describe(
    g: Guest,
    minute: number,
  ): { name: string; lodging: string; nights: string; doing: string } {
    const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
    const lodging = h ? `${HOUSE_NAME[h.kind]} (${h.x}, ${h.y})` : "–";
    const day = Math.floor(minute / MINUTES_PER_DAY);
    let nights = `${g.nights} Nächte`;
    if (g.leaveDay >= 0) {
      const done = Math.min(g.nights, Math.max(1, g.nights - (g.leaveDay - day) + 1));
      nights =
        g.house === null ? `reist ab nach ${g.nights} Nächten` : `Nacht ${done} von ${g.nights}`;
    }
    return { name: g.name, lodging, nights, doing: STATE_TEXT[g.state] };
  }

  /** Fahrten vor gestern vergessen (wie der Fahrplan) */
  prune(now: number) {
    const keep = (Math.floor(now / MINUTES_PER_DAY) - 1) * MINUTES_PER_DAY;
    for (const k of this.loads.keys()) if (Number(k.split(":")[1]) < keep) this.loads.delete(k);
  }

  save(): SavedGuests {
    return {
      seed: this.rng.seed,
      last: this.last,
      list: this.list.map((g) => {
        const h = g.house !== null ? this.world.houses.get(g.house) : undefined;
        return {
          name: g.name,
          house: h ? [h.x, h.y] : null,
          nights: g.nights,
          leaveDay: g.leaveDay,
          state: g.state,
          ship: g.ship,
          leaving: g.leaving,
          walked: g.walked,
          notes: { ...g.notes },
          waited: g.waited,
          bike: (() => {
            const r = this.world.houses.get(g.bikeAt);
            return g.bike >= 0 && r ? ([g.bike, r.x, r.y] as [number, number, number]) : null;
          })(),
        };
      }),
      loads: [...this.loads],
      today: [this.today.arrived, this.today.left, this.today.cancelled],
    };
  }

  /**
   * Gespeicherte Gäste übernehmen. Wer gerade ging, ist danach am Ziel (Wege werden nicht
   * gespeichert): kommt/spaziert/Strand → im Zimmer, geht → wartet am Anleger.
   */
  load(s: SavedGuests) {
    this.reset(s.last, s.seed);
    for (const x of s.loads) this.loads.set(x[0], x[1]);
    this.today = { arrived: s.today[0], left: s.today[1], cancelled: s.today[2] };
    for (const o of s.list) {
      const h = o.house ? this.world.houseAt(o.house[0], o.house[1]) : undefined;
      let state = o.state;
      if (["kommt", "spaziert", "zumstrand", "strand", "vomstrand"].includes(state)) {
        state = "zimmer";
      }
      if (state === "geht") state = "wartet";
      if (!h && state !== "wartet" && state !== "faehre") continue;
      this.list.push({
        id: this.nextId++,
        name: o.name,
        house: h ? h.id : null,
        nights: o.nights,
        leaveDay: o.leaveDay,
        state,
        ship: o.ship,
        leaving: o.leaving,
        walk: null,
        walked: o.walked,
        at: state === "wartet" ? this.harbor() : null,
        beach: 0,
        until: 0,
        basket: 0,
        notes: { ...(o.notes ?? {}) },
        waited: o.waited ?? 0,
        bike: o.bike ? o.bike[0] : -1,
        bikeAt: o.bike ? (this.world.houseAt(o.bike[1], o.bike[2])?.id ?? 0) : 0,
      });
    }
  }
}

export const HOUSE_NAME: Record<House["kind"], string> = {
  wohnhaus: "Wohnhaus",
  ferienhaus: "Ferienhaus",
  fahrradverleih: "Fahrradverleih",
  hotel: "Hotel",
  spielzeugladen: "Spielzeugladen",
  blumenladen: "Blumenladen",
  restaurant: "Restaurant",
  apotheke: "Apotheke",
  leuchtturm: "Leuchtturm",
  kurhaus: "Kurhaus",
  flugplatz: "Flugplatz",
  gueterhalle: "Güterhalle",
};

const roundTile = (t: Tile): Tile => ({ x: Math.round(t.x), y: Math.round(t.y) });

const STATES = Object.keys(STATE_TEXT);
const int = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

/** Prüft gespeicherte Gäste (fremde Daten) */
export function validGuests(x: unknown): x is SavedGuests {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  if (!int(s.seed) || !int(s.last) || !Array.isArray(s.list) || !Array.isArray(s.loads))
    return false;
  if (!Array.isArray(s.today) || s.today.length !== 3 || !s.today.every(int)) return false;
  if (s.list.length > MAX_PEOPLE) return false;
  for (const l of s.loads as unknown[]) {
    if (!Array.isArray(l) || typeof l[0] !== "string" || !int(l[1])) return false;
  }
  for (const g of s.list as unknown[]) {
    const o = (g ?? {}) as Record<string, unknown>;
    if (typeof o.name !== "string" || o.name.length > 40) return false;
    if (!STATES.includes(o.state as string)) return false;
    if (!int(o.nights) || o.nights < MIN_NIGHTS || o.nights > MAX_NIGHTS) return false;
    if (!int(o.leaveDay) || !int(o.ship) || !int(o.walked) || typeof o.leaving !== "boolean")
      return false;
    if (o.house !== null && !(Array.isArray(o.house) && o.house.length === 2 && o.house.every(int)))
      return false;
    if (o.waited !== undefined && (!int(o.waited) || o.waited < 0)) return false;
    if (
      o.bike !== undefined &&
      o.bike !== null &&
      !(Array.isArray(o.bike) && o.bike.length === 3 && o.bike.every(int))
    ) {
      return false;
    }
    if (o.notes !== undefined) {
      if (!o.notes || typeof o.notes !== "object" || Array.isArray(o.notes)) return false;
      for (const [k, v] of Object.entries(o.notes as Record<string, unknown>)) {
        if (!GUEST_NOTE_KEYS.includes(k as GuestNote)) return false;
        if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 100) return false;
      }
    }
  }
  return true;
}
