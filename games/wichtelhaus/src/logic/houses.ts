/**
 * Mehrere Wichtelhäuser (Spec Wichtelhaus, WH-AK-39, Feedback fb_tz6gn433):
 * eine Liste der Häuser, jedes mit eigenem Spielstand; Klang gilt für alle gemeinsam.
 */
import { KEY, load, save, type Store, type World } from "./wichtel.ts";

export const INDEX = "dampf.wichtelhaus.houses";
export const MAX_HOUSES = 6;

export interface HouseIndex {
  ids: string[];
  /** fortlaufende Nummer für neue Häuser */
  next: number;
  /** Klang für alle Häuser gemeinsam */
  volume: number;
  muted: boolean;
}

export const houseKey = (id: string) => `${KEY}.${id}`;

/** Store, der den Spielstand eines Hauses unter seinem eigenen Schlüssel liest und schreibt */
export const houseStore = (s: Store, id: string): Store => ({
  get: (k) => s.get(k === KEY ? houseKey(id) : k),
  set: (k, v) => s.set(k === KEY ? houseKey(id) : k, v),
});

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

function writeIndex(s: Store, idx: HouseIndex) {
  try {
    s.set(INDEX, JSON.stringify(idx));
  } catch {
    /* Speicher gesperrt */
  }
}

/** Häuserliste lesen; ein alter Spielstand (nur ein Wichtel) wird Haus 1 */
export function readIndex(s: Store): HouseIndex {
  try {
    const d = JSON.parse(s.get(INDEX) ?? "null") as Partial<HouseIndex> | null;
    if (d && Array.isArray(d.ids)) {
      const ids = [...new Set(d.ids.filter((x) => typeof x === "string" && /^h\d+$/.test(x)))];
      return {
        ids: ids.slice(0, MAX_HOUSES),
        next: num(d.next) ? d.next : ids.length + 1,
        volume: num(d.volume) ? Math.max(0, Math.min(1, d.volume)) : 0.3,
        muted: d.muted === true,
      };
    }
  } catch {
    /* kaputt → neu */
  }
  const idx: HouseIndex = { ids: [], next: 1, volume: 0.3, muted: false };
  const old = load(s);
  if (old) {
    save(houseStore(s, "h1"), old, old.savedAt);
    idx.ids = ["h1"];
    idx.next = 2;
    idx.volume = old.volume;
    idx.muted = old.muted;
  }
  writeIndex(s, idx);
  return idx;
}

/** alle Häuser mit Spielstand (unlesbare werden übersprungen) */
export function listHouses(s: Store): { id: string; world: World }[] {
  return readIndex(s).ids.flatMap((id) => {
    const world = load(houseStore(s, id));
    return world ? [{ id, world }] : [];
  });
}

/** neues Haus anlegen; null, wenn schon 6 da sind */
export function addHouse(s: Store, w: World): string | null {
  const idx = readIndex(s);
  if (idx.ids.length >= MAX_HOUSES) return null;
  const id = `h${idx.next}`;
  w.volume = idx.volume;
  w.muted = idx.muted;
  save(houseStore(s, id), w);
  idx.ids.push(id);
  idx.next++;
  writeIndex(s, idx);
  return id;
}

/** Auszug: Haus aus der Liste nehmen und den Spielstand leeren */
export function removeHouse(s: Store, id: string) {
  const idx = readIndex(s);
  idx.ids = idx.ids.filter((x) => x !== id);
  writeIndex(s, idx);
  try {
    s.set(houseKey(id), "");
  } catch {
    /* Speicher gesperrt */
  }
}

/** Haus öffnen: Spielstand laden, gemeinsamer Klang */
export function openHouse(s: Store, id: string): World | null {
  const idx = readIndex(s);
  if (!idx.ids.includes(id)) return null;
  const w = load(houseStore(s, id));
  if (!w) return null;
  w.volume = idx.volume;
  w.muted = idx.muted;
  return w;
}

/** Klang für alle Häuser merken */
export function shareSound(s: Store, volume: number, muted: boolean) {
  const idx = readIndex(s);
  idx.volume = volume;
  idx.muted = muted;
  writeIndex(s, idx);
}
