import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, World } from "./build.ts";
import { Clock } from "./clock.ts";
import {
  STORAGE_KEY,
  applyState,
  readStore,
  snapshot,
  validate,
  writeStore,
  type GameState,
} from "./save.ts";
import { START_HOUSES, buildStartTown } from "./start.ts";
import { computeChannel } from "./channel.ts";
import { Fleet } from "./fleet.ts";
import { START_SHIP } from "./ships.ts";
import { Guests } from "./guests.ts";
import { Economy } from "./economy.ts";
import { START_CAPITAL } from "./balance.ts";
import { NORDERNEY_RIFFGAT } from "./tide.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
}

describe("Töwerland Startort", () => {
  it("TW-AK-31: Weg vom Hafen zum Ort, Hotel und 10 Wohnhäuser mit Weganschluss, immer gleich", () => {
    const w = new World(map);
    buildStartTown(w);
    const houses = [...w.houses.values()];
    expect(houses.filter((h) => h.kind === "hotel")).toHaveLength(1);
    expect(houses.filter((h) => h.kind === "wohnhaus")).toHaveLength(START_HOUSES);
    for (const h of houses) expect(w.hasRoadAccess(h.x, h.y)).toBe(true);
    // Weg reicht vom Hafen bis in den Ort
    const [hx, hy] = meta.pois.hafen;
    const [ox, oy] = meta.pois.ort!;
    let nearH = Infinity;
    let nearO = Infinity;
    w.paths.forEach((k, i) => {
      if (!k) return;
      const x = i % map.w;
      const y = Math.floor(i / map.w);
      nearH = Math.min(nearH, Math.hypot(x - hx, y - hy));
      nearO = Math.min(nearO, Math.hypot(x - ox, y - oy));
    });
    expect(nearH).toBeLessThan(15);
    expect(nearO).toBeLessThan(3);
    expect(w.countPaths()).toBeGreaterThan(20);

    const w2 = new World(map);
    buildStartTown(w2);
    expect([...w2.houses.values()]).toEqual(houses);
    expect(w2.paths).toEqual(w.paths);
  });
});

describe("Töwerland Speichern", () => {
  it("TW-AK-32: Spielstand speichern und laden stellt Zeit, Wege, Häuser, Name und Modus her", () => {
    const w = new World(map);
    buildStartTown(w);
    const clock = new Clock();
    clock.minute = 3 * 1440 + 615;
    clock.speed = 4;
    const store = new MemoryStorage();
    const s = snapshot({ name: "Anna", mode: "wirtschaft", slot: 2 }, w, clock);
    expect(writeStore(store, s, { auto: true, slot: 2 })).toBe(true);

    const r = readStore(store);
    expect(r.slots[0]).toBeNull();
    expect(r.slots[2]).toBeNull();
    const loaded = r.slots[1];
    expect(loaded).not.toBeNull();
    expect(r.auto).toEqual(loaded);

    const w2 = new World(map);
    w2.placePath(1, 1, Path.Sand);
    const c2 = new Clock();
    const info = applyState(loaded as NonNullable<typeof s>, w2, c2);
    expect(info).toEqual({ name: "Anna", mode: "wirtschaft", slot: 2 });
    expect(c2.minute).toBe(3 * 1440 + 615);
    expect(c2.speed).toBe(4);
    expect(w2.paths).toEqual(w.paths);
    expect([...w2.houses.values()].map((h) => [h.kind, h.x, h.y])).toEqual(
      [...w.houses.values()].map((h) => [h.kind, h.x, h.y]),
    );
  });

  it("TW-AK-32/33: Anleger, Flotte und Fahrplan werden mitgespeichert", () => {
    const sill = computeChannel(map).sill;
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(NORDERNEY_RIFFGAT, sill, w);
    const ship = f.addShip(START_SHIP)!;
    const clock = new Clock();
    f.suggest(ship.uid, 0, clock.minute);
    const store = new MemoryStorage();
    writeStore(store, snapshot({ name: "A", mode: "kreativ", slot: 1 }, w, clock, f), { slot: 1 });
    const loaded = readStore(store).slots[0];
    expect(loaded).not.toBe("kaputt");
    const w2 = new World(map);
    const f2 = new Fleet(NORDERNEY_RIFFGAT, sill, w2);
    applyState(loaded as GameState, w2, new Clock(), f2);
    expect([...w2.piers.values()].map((p) => [p.size, p.x, p.y])).toEqual(
      [...w.piers.values()].map((p) => [p.size, p.x, p.y]),
    );
    expect(f2.ships.map((s) => [s.type, s.start, s.trips])).toEqual(
      f.ships.map((s) => [s.type, s.start, s.trips]),
    );
    // alter Spielstand ohne Hafen-Daten bleibt gültig
    const old = { ...(loaded as object) } as Record<string, unknown>;
    delete old.piers;
    delete old.ships;
    expect(validate(old)).not.toBeNull();
    expect(validate({ ...old, ships: [{ type: "u-boot", start: "juist", trips: [] }] })).toBeNull();
  });

  it("TW-AK-36: Gäste und vermietete Zimmer werden mitgespeichert", () => {
    const sill = computeChannel(map).sill;
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(NORDERNEY_RIFFGAT, sill, w);
    const ship = f.addShip(START_SHIP)!;
    const clock = new Clock();
    const g = new Guests(w, f);
    g.reset(clock.minute);
    const wohn = [...w.houses.values()].find((h) => h.kind === "wohnhaus")!;
    g.setRented(wohn, 3);
    g.book(clock.minute);
    f.suggest(ship.uid, 0, clock.minute);
    clock.minute += 8 * 60;
    g.advance(clock.minute);
    const store = new MemoryStorage();
    writeStore(store, snapshot({ name: "A", mode: "kreativ", slot: 1 }, w, clock, f, g), {
      slot: 1,
    });
    const loaded = readStore(store).slots[0];
    expect(loaded).not.toBe("kaputt");
    const w2 = new World(map);
    const f2 = new Fleet(NORDERNEY_RIFFGAT, sill, w2);
    const g2 = new Guests(w2, f2);
    applyState(loaded as GameState, w2, new Clock(), f2, g2);
    expect(w2.houseAt(wohn.x, wohn.y)!.rented).toBe(3);
    expect(g2.list.map((x) => x.name)).toEqual(g.list.map((x) => x.name));
    expect(g2.stats().onIsland).toBe(g.stats().onIsland);
    // kaputte Gäste-Daten → beschädigt
    const bad = {
      ...(loaded as object),
      guests: { seed: 1, last: 0, list: [{}], loads: [], today: [0, 0, 0] },
    };
    expect(validate(bad)).toBeNull();
  });

  it("TW-AK-39: Kasse, Regler und Berichte werden mitgespeichert", () => {
    const sill = computeChannel(map).sill;
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(NORDERNEY_RIFFGAT, sill, w);
    const e = new Economy(w, f);
    e.reset("wirtschaft");
    e.spend("bau", 1_234_567);
    e.setPrice("kurtaxe", 3.3);
    e.midnight(7);
    const clock = new Clock();
    const info = { name: "A", mode: "wirtschaft" as const, slot: 1 as const };
    const state = JSON.parse(JSON.stringify(snapshot(info, w, clock, f, undefined, e)));
    expect(validate(state)).not.toBeNull();
    const w2 = new World(map);
    const f2 = new Fleet(NORDERNEY_RIFFGAT, sill, w2);
    const e2 = new Economy(w2, f2);
    applyState(state, w2, new Clock(), f2, undefined, e2);
    expect(e2.cash).toBeCloseTo(e.cash);
    expect(e2.prices.kurtaxe).toBe(3.3);
    expect(e2.reports).toHaveLength(1);
    expect(e2.hasCash).toBe(true);
    // alter Spielstand ohne Geld: Startkapital
    delete state.economy;
    applyState(state, w2, new Clock(), f2, undefined, e2);
    expect(e2.cash).toBe(START_CAPITAL);
    expect(validate({ ...state, economy: { cash: 1 } })).toBeNull();
  });

  it("TW-AK-32: kaputte oder fremde Daten gelten als beschädigt, ohne Absturz", () => {
    const store = new MemoryStorage();
    expect(readStore(store)).toEqual({ auto: null, slots: [null, null, null] });
    store.setItem(STORAGE_KEY, "{kaputt");
    expect(readStore(store)).toEqual({ auto: "kaputt", slots: ["kaputt", "kaputt", "kaputt"] });
    store.setItem(STORAGE_KEY, JSON.stringify({ auto: { v: 1, name: 5 }, slots: [null, 7, null] }));
    expect(readStore(store)).toEqual({ auto: "kaputt", slots: [null, "kaputt", null] });
    expect(validate({ v: 2 })).toBeNull();
    // Schreiben über beschädigte Daten klappt und macht den Platz wieder gültig
    const s = snapshot({ name: "", mode: "kreativ", slot: 1 }, new World(map), new Clock());
    writeStore(store, s, { slot: 1 });
    const r = readStore(store);
    expect(r.slots[0]).not.toBe("kaputt");
    expect(r.auto).toBeNull();
    // Speicher voll / gesperrt → false statt Absturz
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceeded");
      },
    };
    expect(writeStore(full, s, { auto: true })).toBe(false);
  });
});
