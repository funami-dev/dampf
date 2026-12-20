/**
 * Spielstände im Browser (Spec Töwerland, „Speicherung“ und „Zweite Stufe“): ein Eintrag
 * `dampf.toewerland.v1` mit dem automatischen Stand und 3 Plätzen. Kaputte Daten → „beschädigt“.
 */
import { HOUSE_KINDS, HOUSE_ROOMS, type HouseKind, type World } from "./build.ts";
import type { Clock } from "./clock.ts";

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

export function snapshot(info: GameInfo, world: World, clock: Clock): GameState {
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
    })),
    savedAt: Date.now(),
  };
}

/** Spielstand in Welt und Uhr übernehmen */
export function applyState(s: GameState, world: World, clock: Clock): GameInfo {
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
    });
  }
  world.version++;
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
  }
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
