import type { View } from "./view.ts";

export const KEY = "dampf.hilden.v2";
export const OLD_KEYS = ["dampf.hilden.v1"];

export interface SaveData {
  version: 2;
  view: View | null;
  /** Gewählte Tageszeit (0–24) oder null = echte Zeit */
  hour: number | null;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const EMPTY: SaveData = Object.freeze({ version: 2, view: null, hour: null }) as SaveData;

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export function load(store: KeyValueStore | null): SaveData {
  try {
    for (const k of OLD_KEYS) store?.removeItem(k);
    const raw = store?.getItem(KEY);
    if (!raw) return EMPTY;
    const d = JSON.parse(raw) as Partial<SaveData> | null;
    if (!d || d.version !== 2) return EMPTY;
    const v = d.view as Partial<View> | null | undefined;
    const view =
      v && num(v.x) && num(v.y) && num(v.h) && num(v.tilt) && num(v.rot)
        ? { x: v.x, y: v.y, h: v.h, tilt: v.tilt, rot: v.rot }
        : null;
    const hour = num(d.hour) && d.hour >= 0 && d.hour <= 24 ? d.hour : null;
    return { version: 2, view, hour };
  } catch {
    return EMPTY;
  }
}

export function save(store: KeyValueStore | null, data: SaveData): boolean {
  if (!store) return false;
  try {
    store.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function browserStore(): KeyValueStore | null {
  try {
    const s = window.localStorage;
    s.setItem(`${KEY}.probe`, "1");
    s.removeItem(`${KEY}.probe`);
    return s;
  } catch {
    return null;
  }
}
