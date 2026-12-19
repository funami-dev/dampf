import { describe, expect, it } from "vitest";
import { EMPTY, KEY, load, save, type KeyValueStore } from "./save.ts";

const mem = (init: Record<string, string> = {}): KeyValueStore & { d: Record<string, string> } => {
  const d = { ...init };
  return {
    d,
    getItem: (k) => d[k] ?? null,
    setItem: (k, v) => void (d[k] = v),
    removeItem: (k) => void delete d[k],
  };
};

describe("Speicherung v2", () => {
  it("Leer → Standard; alter Spielstand wird gelöscht", () => {
    const s = mem({ "dampf.hilden.v1": '{"version":1}' });
    expect(load(s)).toEqual(EMPTY);
    expect(s.d["dampf.hilden.v1"]).toBeUndefined();
    // Spielstände von 2.0 (ohne walk) bleiben gültig
    s.d["dampf.hilden.v2"] = '{"version":2,"view":null,"hour":5}';
    expect(load(s)).toEqual({ version: 2, view: null, hour: 5, walk: null });
  });

  it("Ansicht und Tageszeit überstehen Speichern/Laden", () => {
    const s = mem();
    const data = {
      version: 2 as const,
      view: { x: 1, y: 2, h: 300, tilt: 40, rot: 90 },
      hour: 22,
      walk: { x: 5, y: 6, dir: 45 },
    };
    expect(save(s, data)).toBe(true);
    expect(load(s)).toEqual(data);
    expect(KEY).toBe("dampf.hilden.v2");
  });

  it("Kaputte Daten → Standard", () => {
    expect(load(mem({ [KEY]: "{kaputt" }))).toEqual(EMPTY);
    expect(load(mem({ [KEY]: '{"version":2,"view":{"x":"a"},"hour":99}' }))).toEqual(EMPTY);
    expect(load(null)).toEqual(EMPTY);
  });
});
