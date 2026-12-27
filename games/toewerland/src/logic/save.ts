/**
 * Spielstände im Browser (Spec Töwerland, „Speicherung“ und „Zweite Stufe“): ein Eintrag
 * `dampf.toewerland.v1` mit dem automatischen Stand und 3 Plätzen. Kaputte Daten → „beschädigt“.
 */
import {
  HOUSE_KINDS,
  HOUSE_ROOMS,
  PIER_SIZES,
  type HouseKind,
  type PierSize,
  type World,
} from "./build.ts";
import type { Clock } from "./clock.ts";
import type { Fleet, Place } from "./fleet.ts";
import { VEHICLE_TYPES } from "./ships.ts";
import { validGuests, type Guests, type SavedGuests } from "./guests.ts";
import { validEconomy, type Economy, type SavedEconomy } from "./economy.ts";
import { validBars, type Bars, type SavedBars } from "./mood.ts";
import { validLocals, type Locals, type SavedLocals } from "./locals.ts";
import { validNews, type News, type SavedNews } from "./news.ts";
import { validGoods, type Goods, type SavedGoods } from "./goods.ts";

export const STORAGE_KEY = "dampf.toewerland.v1";
export const SLOT_COUNT = 3;
export const DEFAULT_NAME = "Bürgermeisterin";

export type Mode = "kreativ" | "wirtschaft";
export type SlotNo = 1 | 2 | 3;

export interface SavedHouse {
  kind: HouseKind;
  x: number;
  y: number;
  rented: number;
  /** gedreht (Flugplatz, Stufe 0.18) */
  rot?: boolean;
}

export interface GameState {
  v: 1;
  name: string;
  mode: Mode;
  slot: SlotNo;
  minute: number;
  speed: 1 | 2 | 4;
  /** Wege als Paare [Kachel-Index, Wegart] hintereinander */
  paths: number[];
  houses: SavedHouse[];
  /** ab Stufe 0.5 */
  piers?: { size: PierSize; x: number; y: number }[];
  ships?: { type: string; start: Place; trips: [number, Place][] }[];
  /** ab Stufe 0.6 */
  guests?: SavedGuests;
  /** ab Stufe 0.7 */
  economy?: SavedEconomy;
  /** ab Stufe 0.8: Strandübergänge [x, y] und Abschnitte */
  crossings?: [number, number][];
  /** ab Stufe 0.9: Balkenwerte für die Tendenz */
  bars?: SavedBars;
  locals?: SavedLocals;
  news?: SavedNews;
  /** Stufe 0.19: Lager, Waren in Norddeich, Waren an Bord */
  goods?: SavedGoods;
  sections?: {
    tiles: [number, number][];
    rental: [number, number] | null;
    guard: [number, number] | null;
  }[];
  savedAt: number;
}

/** Ein Platz: Spielstand, leer oder beschädigt */
export type Entry = GameState | null | "kaputt";

export interface Store {
  auto: Entry;
  slots: Entry[];
}

export interface GameInfo {
  name: string;
  mode: Mode;
  slot: SlotNo;
}

export function snapshot(
  info: GameInfo,
  world: World,
  clock: Clock,
  fleet?: Fleet,
  guests?: Guests,
  economy?: Economy,
  bars?: Bars,
  locals?: Locals,
  news?: News,
  goods?: Goods,
): GameState {
  const paths: number[] = [];
  world.paths.forEach((k, i) => {
    if (k) paths.push(i, k);
  });
  return {
    v: 1,
    name: info.name,
    mode: info.mode,
    slot: info.slot,
    minute: Math.floor(clock.minute),
    speed: clock.speed,
    paths,
    houses: [...world.houses.values()].map((h) => ({
      kind: h.kind,
      x: h.x,
      y: h.y,
      rented: h.rented,
      ...(h.rot ? { rot: true } : {}),
    })),
    piers: [...world.piers.values()].map((p) => ({ size: p.size, x: p.x, y: p.y })),
    crossings: [...world.crossings.values()].map((c) => [c.x, c.y]),
    sections: [...world.sections.values()].map((sec) => ({
      tiles: sec.tiles.map((t) => [t.x, t.y]),
      rental: sec.rental ? [sec.rental.x, sec.rental.y] : null,
      guard: sec.guard ? [sec.guard.x, sec.guard.y] : null,
    })),
    ships: (fleet?.ships ?? []).map((s) => ({
      type: s.type,
      start: s.start,
      trips: s.trips.map((t) => [t.dep, t.from] as [number, Place]),
    })),
    ...(guests ? { guests: guests.save() } : {}),
    ...(economy ? { economy: economy.save() } : {}),
    ...(bars ? { bars: bars.save() } : {}),
    ...(locals ? { locals: locals.save() } : {}),
    ...(news ? { news: news.save() } : {}),
    ...(goods ? { goods: goods.save() } : {}),
    savedAt: Date.now(),
  };
}

/** Spielstand in Welt und Uhr übernehmen */
export function applyState(
  s: GameState,
  world: World,
  clock: Clock,
  fleet?: Fleet,
  guests?: Guests,
  economy?: Economy,
  bars?: Bars,
  locals?: Locals,
  news?: News,
  goods?: Goods,
): GameInfo {
  fleet?.clear();
  world.clear();
  const n = world.paths.length;
  for (let j = 0; j + 1 < s.paths.length; j += 2) {
    const i = s.paths[j]!;
    const k = s.paths[j + 1]!;
    if (i >= 0 && i < n && k >= 1 && k <= 3) world.paths[i] = k;
  }
  for (const h of s.houses) {
    world.restoreHouse({
      kind: h.kind,
      x: h.x,
      y: h.y,
      rooms: HOUSE_ROOMS[h.kind],
      rented: h.rented,
      ...(h.rot ? { rot: true } : {}),
    });
  }
  for (const p of s.piers ?? []) world.restorePier(p.size, p.x, p.y);
  for (const [x, y] of s.crossings ?? []) world.restoreCrossing(x, y);
  const tile = (p: [number, number] | null) => (p ? { x: p[0], y: p[1] } : null);
  for (const sec of s.sections ?? []) {
    world.restoreSection(
      sec.tiles.map(([x, y]) => ({ x, y })),
      tile(sec.rental),
      tile(sec.guard),
    );
  }
  for (const sh of s.ships ?? []) {
    fleet?.addShip(
      sh.type,
      sh.trips.map(([dep, from]) => ({ dep, from })).sort((a, b) => a.dep - b.dep),
      sh.start,
    );
  }
  world.version++;
  economy?.load(s.mode, s.economy);
  bars?.load(s.bars);
  if (guests) {
    if (s.guests) guests.load(s.guests);
    else guests.reset(s.minute);
  }
  if (locals) {
    if (s.locals) locals.load(s.locals);
    else {
      locals.reset(s.minute);
      locals.populate();
    }
  }
  news?.load(s.news);
  goods?.load(s.goods, s.minute);
  clock.minute = s.minute;
  clock.speed = s.speed;
  clock.paused = false;
  return { name: s.name, mode: s.mode, slot: s.slot };
}

const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

/** Prüft fremde Daten; null, wenn etwas nicht stimmt */
export function validate(x: unknown): GameState | null {
  if (!x || typeof x !== "object") return null;
  const s = x as Record<string, unknown>;
  if (s.v !== 1) return null;
  if (typeof s.name !== "string" || s.name.length > 40) return null;
  if (s.mode !== "kreativ" && s.mode !== "wirtschaft") return null;
  if (s.slot !== 1 && s.slot !== 2 && s.slot !== 3) return null;
  if (typeof s.minute !== "number" || !Number.isFinite(s.minute) || s.minute < 0) return null;
  if (s.speed !== 1 && s.speed !== 2 && s.speed !== 4) return null;
  if (!Array.isArray(s.paths) || s.paths.length % 2 !== 0 || !s.paths.every(isInt)) return null;
  if (!Array.isArray(s.houses)) return null;
  for (const h of s.houses as unknown[]) {
    if (!h || typeof h !== "object") return null;
    const o = h as Record<string, unknown>;
    if (!HOUSE_KINDS.includes(o.kind as HouseKind)) return null;
    if (!isInt(o.x) || !isInt(o.y) || !isInt(o.rented)) return null;
    if (o.rot !== undefined && typeof o.rot !== "boolean") return null;
  }
  if (s.piers !== undefined) {
    if (!Array.isArray(s.piers)) return null;
    for (const p of s.piers as unknown[]) {
      const o = (p ?? {}) as Record<string, unknown>;
      if (!PIER_SIZES.includes(o.size as PierSize) || !isInt(o.x) || !isInt(o.y)) return null;
    }
  }
  const pair = (v: unknown) => Array.isArray(v) && v.length === 2 && isInt(v[0]) && isInt(v[1]);
  if (s.crossings !== undefined) {
    if (!Array.isArray(s.crossings) || !s.crossings.every(pair)) return null;
  }
  if (s.sections !== undefined) {
    if (!Array.isArray(s.sections) || s.sections.length > 10_000) return null;
    for (const sec of s.sections as unknown[]) {
      const o = (sec ?? {}) as Record<string, unknown>;
      if (!Array.isArray(o.tiles) || o.tiles.length > 100 || !o.tiles.every(pair)) return null;
      if (!(o.rental === null || pair(o.rental)) || !(o.guard === null || pair(o.guard))) {
        return null;
      }
    }
  }
  if (s.ships !== undefined) {
    if (!Array.isArray(s.ships)) return null;
    const place = (v: unknown) => v === "juist" || v === "norddeich";
    for (const sh of s.ships as unknown[]) {
      const o = (sh ?? {}) as Record<string, unknown>;
      if (!VEHICLE_TYPES.some((t) => t.id === o.type) || !place(o.start)) return null;
      if (!Array.isArray(o.trips)) return null;
      for (const t of o.trips as unknown[]) {
        if (!Array.isArray(t) || t.length !== 2 || !isInt(t[0]) || !place(t[1])) return null;
      }
    }
  }
  if (s.guests !== undefined && !validGuests(s.guests)) return null;
  if (s.economy !== undefined && !validEconomy(s.economy)) return null;
  if (s.bars !== undefined && !validBars(s.bars)) return null;
  if (s.locals !== undefined && !validLocals(s.locals)) return null;
  if (s.news !== undefined && !validNews(s.news)) return null;
  if (s.goods !== undefined && !validGoods(s.goods)) return null;
  if (typeof s.savedAt !== "number") return null;
  return s as unknown as GameState;
}

const entry = (x: unknown): Entry => (x == null ? null : (validate(x) ?? "kaputt"));

export function readStore(storage: Pick<Storage, "getItem">): Store {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  const empty: Store = { auto: null, slots: [null, null, null] };
  if (raw == null) return empty;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { auto: "kaputt", slots: ["kaputt", "kaputt", "kaputt"] };
  }
  if (!data || typeof data !== "object")
    return { auto: "kaputt", slots: ["kaputt", "kaputt", "kaputt"] };
  const d = data as { auto?: unknown; slots?: unknown };
  const slots = Array.isArray(d.slots) ? d.slots : [];
  return {
    auto: entry(d.auto),
    slots: Array.from({ length: SLOT_COUNT }, (_, i) => entry(slots[i])),
  };
}

/** Schreibt einen Stand in den automatischen Platz und/oder einen Speicherplatz */
export function writeStore(
  storage: Pick<Storage, "getItem" | "setItem">,
  state: GameState,
  where: { auto?: boolean; slot?: SlotNo },
): boolean {
  const cur = readStore(storage);
  const clean = (e: Entry) => (e === "kaputt" ? null : e);
  const next = { auto: clean(cur.auto), slots: cur.slots.map(clean) };
  if (where.auto) next.auto = state;
  if (where.slot) next.slots[where.slot - 1] = state;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
