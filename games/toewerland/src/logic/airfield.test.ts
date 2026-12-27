import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FLIGHT_FARE } from "./balance.ts";
import { Path, World, findFreeLand } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Economy } from "./economy.ts";
import { environment } from "./env.ts";
import { Fleet } from "./fleet.ts";
import { FLIGHT_MOOD, Guests } from "./guests.ts";
import { JOB_SLOTS } from "./locals.ts";
import { localReasons } from "./mood.ts";
import { FLIGHT_FROM, FLIGHT_TO, PLANE_TYPES, START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { ShipPlacer } from "./shipview.ts";
import { Clock } from "./clock.ts";
import { applyState, snapshot } from "./save.ts";
import { buildStartTown } from "./start.ts";
import { Terrain, idx, parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const channel = computeChannel(map);
const sill = channel.sill;
const DAY = 10;
const D0 = DAY * MINUTES_PER_DAY;

function setup() {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, sill, w);
  f.addShip(START_SHIP);
  const e = new Economy(w, f);
  e.reset("wirtschaft");
  const g = new Guests(w, f, e);
  g.reset(D0 + START_MINUTE);
  return { w, f, e, g };
}

/** Wiesen-Streifen 17 × 3 nahe dem Ort: Weg rechts vom Eingang, Flugplatz davor */
function airfieldSite(w: World, path = true) {
  const [ox, oy] = meta.pois.ort!;
  const r = findFreeLand(w, 17, 3, { x: ox, y: oy });
  if (!r) throw new Error("keine Wiese für den Flugplatz");
  if (path) w.placePath(r.x + 16, r.y + 1, Path.Sand);
  return { x: r.x + 15, y: r.y + 1 };
}

describe("TW-AK-57: Flugplatz", () => {
  it("nur einmal, 16 × 2 Kacheln, drehbar, nur Wiese/Salzwiese, Weg nötig", () => {
    const { w } = setup();
    const bare = airfieldSite(w, false);
    // ohne Weg geht es nicht
    expect(w.canHouse(bare.x, bare.y, "flugplatz")).toBe("kein-weg");
    const s = airfieldSite(w);
    expect(w.footprint(s.x, s.y, "flugplatz")).toHaveLength(32);
    expect(w.footprint(s.x, s.y, "flugplatz", true).map((t) => t.x - s.x)).toContain(-1);
    expect(Math.min(...w.footprint(s.x, s.y, "flugplatz", true).map((t) => t.y - s.y))).toBe(-15);
    const a = w.placeHouse(s.x, s.y, "flugplatz")!;
    expect(a).toBeTruthy();
    expect(w.airfield()).toBe(a);
    expect(w.canHouse(s.x, s.y + 30, "flugplatz")).toBe("steht-schon");
    expect(JOB_SLOTS.flugplatz).toBe(3);
  });

  it("nicht auf Düne", () => {
    const w = new World(map);
    for (let y = 2; y < map.h - 2; y++) {
      for (let x = 20; x < map.w - 2; x++) {
        if (map.terrain[idx(map, x, y)] !== Terrain.Duene) continue;
        w.placePath(x + 1, y, Path.Sand);
        expect(w.canHouse(x, y, "flugplatz")).not.toBe("ok");
        return;
      }
    }
    throw new Error("keine Düne gefunden");
  });

  it("Umwelt −5, Fluglärm für Häuser bis 8 Kacheln", () => {
    const { w } = setup();
    const before = environment(w).value;
    const s = airfieldSite(w);
    w.placeHouse(s.x, s.y, "flugplatz");
    expect(environment(w).value).toBeLessThanOrEqual(before - 5);
    const near =
      w.placeHouse(s.x + 1, s.y + 1, "wohnhaus") ?? w.placeHouse(s.x + 1, s.y - 1, "wohnhaus");
    if (near) {
      const r = localReasons(w, near, {
        guests: 0,
        locals: 30,
        fahrpreis: 40,
        hafen: 1,
        env: 100,
        char: 100,
      }).find((x) => x.text === "Fluglärm");
      expect(r?.value).toBe(-5);
    }
  });
});

describe("TW-AK-58: Flugzeuge und Flugplan", () => {
  it("drei Typen, höchstens 3, nur mit Flugplatz; Flugfenster 8–20 Uhr", () => {
    const { w, f } = setup();
    expect(PLANE_TYPES.map((t) => [t.pax, tripMinutes(t)])).toEqual([
      [4, 10],
      [9, 10],
      [16, 12],
    ]);
    expect(f.canAddPlane()).toBe(false);
    expect(f.addShip("flieger-9")).toBeNull();
    const s = airfieldSite(w);
    w.placeHouse(s.x, s.y, "flugplatz");
    const p = f.addShip("flieger-9")!;
    f.addShip("flieger-4");
    f.addShip("flieger-16");
    expect(f.canAddPlane()).toBe(false);
    expect(f.planes()).toHaveLength(3);
    // Flugplatz lässt sich nicht abreißen, solange Flugzeuge da sind
    expect(w.canDemolish(s.x, s.y)).toBe("flugzeuge");
    // Flugfenster unabhängig von der Tide
    expect(f.check(p.uid, D0 + FLIGHT_FROM - 30, D0)).toBe("flugzeit");
    expect(f.check(p.uid, D0 + FLIGHT_TO, D0)).toBe("flugzeit");
    expect(f.check(p.uid, D0 + 12 * 60, D0)).toBe("ok");
    expect(f.enoughWater(shipType("flieger-9"), D0 + 12 * 60)).toBe(true);
    // Liegeplätze zählen nur Schiffe
    expect(w.berthsNeeded).toBe(1);
  });

  it("Flugzeug ist sichtbar: steht am Flugplatz, rollt und steigt", () => {
    const { w, f } = setup();
    const s = airfieldSite(w);
    w.placeHouse(s.x, s.y, "flugplatz");
    const p = f.addShip("flieger-9")!;
    const dep = D0 + 12 * 60;
    expect(f.addTrip(p.uid, dep, D0)).toBe("ok");
    const placer = new ShipPlacer(w, channel);
    const at = (m: number) => placer.positions(f, m).find((x) => x.uid === p.uid);
    expect(at(dep - 60)?.air).toBe(true);
    expect(at(dep - 60)?.alt).toBe(0);
    expect(at(dep)?.alt).toBe(0);
    expect(at(dep + 3)!.alt!).toBeGreaterThan(0);
  });
});

describe("TW-AK-59: Fluggäste", () => {
  it("Flugpreis = 3 × Fahrpreis, Laune +5, Ankunft am Flugplatz", () => {
    const { w, f, e, g } = setup();
    const s = airfieldSite(w);
    w.placeHouse(s.x, s.y, "flugplatz");
    const p = f.addShip("flieger-16")!;
    const dep = D0 + 12 * 60;
    expect(f.addTrip(p.uid, dep, D0)).toBe("ok");
    // der Rückflug von Norddeich bringt die Gäste
    expect(f.addTrip(p.uid, dep + 30, D0)).toBe("ok");
    const back = f.ships.find((x) => x.uid === p.uid)!.trips.find((t) => t.from === "norddeich");
    expect(back).toBeTruthy();
    g.book(D0);
    for (const x of g.list) x.state = "norddeich";
    const n = Math.min(16, g.list.length);
    expect(n).toBeGreaterThan(0);
    const income = e.month.in.flug;
    g.advance(back!.dep + tripMinutes(shipType("flieger-16")));
    const flown = g.list.filter((x) => x.notes.flug === FLIGHT_MOOD);
    expect(flown.length).toBeGreaterThan(0);
    expect(e.month.in.flug - income).toBe(flown.length * FLIGHT_FARE * e.prices.fahrpreis);
  });
});

describe("TW-AK-57/58: Speichern", () => {
  it("gedrehter Flugplatz, Flugzeuge und Flüge werden mitgespeichert", () => {
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(M, sill, w);
    f.addShip(START_SHIP);
    // gedrehter Flugplatz: Wiese 3 × 17, Weg unter dem Eingang
    const [ox, oy] = meta.pois.ort!;
    const r = findFreeLand(w, 3, 17, { x: ox, y: oy })!;
    w.placePath(r.x + 1, r.y + 16, Path.Sand);
    const a = w.placeHouse(r.x + 1, r.y + 15, "flugplatz", true)!;
    expect(a.rot).toBe(true);
    const p = f.addShip("flieger-4")!;
    expect(f.addTrip(p.uid, D0 + 9 * 60, D0)).toBe("ok");
    const state = JSON.parse(
      JSON.stringify(snapshot({ name: "A", mode: "kreativ", slot: 1 }, w, new Clock(), f)),
    );
    const w2 = new World(map);
    const f2 = new Fleet(M, sill, w2);
    applyState(state, w2, new Clock(), f2);
    expect(w2.airfield()).toMatchObject({ x: a.x, y: a.y, rot: true });
    expect(f2.planes().map((s) => [s.type, s.trips.length])).toEqual([["flieger-4", 1]]);
  });
});
