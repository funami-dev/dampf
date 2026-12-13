import { describe, expect, it } from "vitest";
import {
  INDEX,
  MAX_HOUSES,
  addHouse,
  houseKey,
  listHouses,
  openHouse,
  readIndex,
  removeHouse,
  shareSound,
} from "./houses.ts";
import { save, newWichtel, type Store } from "./wichtel.ts";

const mem = (): Store & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};
const elf = (name: string) => newWichtel({ name, pet: "igel" }, () => 0.2);

describe("WH-AK-39: mehrere Wichtelhäuser", () => {
  it("alter Spielstand wird Haus 1", () => {
    const s = mem();
    const old = elf("Pip");
    old.friendship = 7;
    old.volume = 0.6;
    save(s, old);
    const idx = readIndex(s);
    expect(idx.ids).toEqual(["h1"]);
    expect(idx.volume).toBe(0.6);
    expect(s.m.has(houseKey("h1"))).toBe(true);
    expect(listHouses(s).map((h) => [h.world.name, h.world.friendship])).toEqual([["Pip", 7]]);
    // zweimal lesen legt nichts doppelt an
    expect(readIndex(s).ids).toEqual(["h1"]);
  });

  it("ohne Spielstand ist die Liste leer", () => {
    const s = mem();
    expect(readIndex(s).ids).toEqual([]);
    expect(s.m.has(INDEX)).toBe(true);
  });

  it("anlegen, öffnen, ausziehen, höchstens 6", () => {
    const s = mem();
    const a = addHouse(s, elf("Pip"))!;
    const b = addHouse(s, elf("Mo"))!;
    expect(listHouses(s).map((h) => h.world.name)).toEqual(["Pip", "Mo"]);
    expect(openHouse(s, b)?.name).toBe("Mo");
    removeHouse(s, a);
    expect(listHouses(s).map((h) => h.world.name)).toEqual(["Mo"]);
    expect(openHouse(s, a)).toBeNull();
    for (let i = 0; i < 10; i++) addHouse(s, elf(`W${i}`));
    expect(readIndex(s).ids).toHaveLength(MAX_HOUSES);
    expect(addHouse(s, elf("Zu viel"))).toBeNull();
    // neue Nummern werden nicht wiederverwendet
    expect(new Set(readIndex(s).ids).size).toBe(MAX_HOUSES);
  });

  it("Klang gilt für alle Häuser", () => {
    const s = mem();
    const a = addHouse(s, elf("Pip"))!;
    const b = addHouse(s, elf("Mo"))!;
    shareSound(s, 0.8, true);
    expect(openHouse(s, a)).toMatchObject({ volume: 0.8, muted: true });
    expect(openHouse(s, b)).toMatchObject({ volume: 0.8, muted: true });
    const c = addHouse(s, elf("Neu"))!;
    expect(openHouse(s, c)).toMatchObject({ volume: 0.8, muted: true });
  });
});
