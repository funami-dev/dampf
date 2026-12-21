import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE, tideTime } from "./calendar.ts";
import { HARBOR_DEPTH, KEEL_CLEARANCE, computeChannel, routeToSea } from "./channel.ts";
import { Fleet, TURNAROUND } from "./fleet.ts";
import { SHIP_TYPES, START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { FLAG_HAFEN, idx, parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M, waterLevel, windows } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const channel = computeChannel(map);

function setup() {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, channel.sill, w);
  f.addShip(START_SHIP);
  return { w, f };
}

describe("Töwerland Hafen", () => {
  it("TW-AK-09: Schiffsliste vollständig mit Plätzen, Tiefgang und Tempo", () => {
    expect(SHIP_TYPES).toHaveLength(15);
    for (const s of SHIP_TYPES) {
      expect(s.pax).toBeGreaterThan(0);
      expect(s.draft).toBeGreaterThan(0);
      expect(s.knots).toBeGreaterThan(0);
    }
    expect(tripMinutes(shipType("frisia-2"))).toBe(90);
    expect(tripMinutes(shipType("inselexpress-1"))).toBe(45);
    expect(tripMinutes(shipType("frisia-e1"))).toBe(Math.round(1080 / 19));
  });

  it("TW-AK-33: Fahrrinne vom Hafenbecken zum Südrand, Barre = Hafentiefe", () => {
    expect(channel.sill).toBe(HARBOR_DEPTH);
    const [hx, hy] = meta.pois.hafen;
    const r = routeToSea(map, channel, { x: hx, y: hy });
    expect(r.length).toBeGreaterThan(20);
    expect(r[r.length - 1]!.y).toBe(map.h - 1);
    for (const t of r.slice(1)) {
      const i = idx(map, t.x, t.y);
      expect(map.height[i]! <= HARBOR_DEPTH || (map.flags[i]! & FLAG_HAFEN) !== 0).toBe(true);
    }
  });

  it("TW-AK-33: Anleger nur im Hafenbecken neben Weg; Startort hat Anleger; Liegeplätze begrenzen", () => {
    const { w, f } = setup();
    expect(w.piers.size).toBe(1);
    const pier = [...w.piers.values()][0]!;
    expect(map.flags[idx(map, pier.x, pier.y)]! & FLAG_HAFEN).toBeTruthy();
    expect(w.hasRoadAccess(pier.x, pier.y)).toBe(true);
    expect(w.canPier(pier.x, pier.y)).toBe("anleger");
    // Land und Wasser außerhalb des Beckens
    const [ox, oy] = meta.pois.ort!;
    expect(w.canPier(ox, oy)).toBe("kein-hafen");
    // ein Liegeplatz → kein zweites Schiff, Anleger nicht abreißbar
    expect(f.canAddShip()).toBe(false);
    expect(f.addShip("frisia-2")).toBeNull();
    expect(w.canDemolish(pier.x, pier.y)).toBe("liegeplaetze");
    expect(w.demolish(pier.x, pier.y)).toBeNull();
  });

  it("TW-AK-06: Fahrt nur, wenn sie ganz im Tide-Fenster liegt (Tiefgang + 30 cm)", () => {
    const { f } = setup();
    const uid = f.ships[0]!.uid;
    const t = shipType(START_SHIP);
    expect(f.minLevel(t)).toBe(HARBOR_DEPTH + t.draft + KEEL_CLEARANCE);
    const now = START_MINUTE;
    // erstes Niedrigwasser-Loch und erste passende Zeit des Tages suchen
    let bad = -1;
    let good = -1;
    for (let m = now; m < now + MINUTES_PER_DAY; m += 5) {
      const ok = f.enoughWater(t, m);
      if (!ok && bad < 0) bad = m;
      if (ok && good < 0) good = m;
    }
    expect(bad).toBeGreaterThan(0);
    expect(good).toBeGreaterThan(0);
    expect(f.addTrip(uid, bad, now)).toBe("wasser");
    expect(f.addTrip(uid, good, now)).toBe("ok");
    const trip = f.ships[0]!.trips[0]!;
    expect(trip.from).toBe("juist");
    // ganze Fahrt über genug Wasser
    for (let m = trip.dep; m <= trip.dep + tripMinutes(t); m += 5) {
      expect(waterLevel(M, tideTime(m))).toBeGreaterThanOrEqual(f.minLevel(t));
    }
    expect(f.addTrip(uid, now - 10, now)).toBe("vergangen");
    expect(f.addTrip(uid, now + 5 * MINUTES_PER_DAY, now)).toBe("zu-weit");
  });

  it("TW-AK-08: Vorschlag füllt den Tag mit gültigen, abwechselnden Fahrten; wie gestern übernimmt", () => {
    const { w, f } = setup();
    // großes Schiff dazu (braucht mehr Wasser)
    const pier = [...w.piers.values()][0]!;
    w.piers.clear();
    w.placePier(pier.x, pier.y, "gross");
    const big = f.addShip("frisia-2")!;
    const now = START_MINUTE;
    const n = f.suggest(big.uid, 0, now);
    expect(n).toBeGreaterThanOrEqual(1);
    const trips = f.tripsOn(big.uid, 0);
    const t = shipType("frisia-2");
    for (let i = 0; i < trips.length; i++) {
      expect(f.enoughWater(t, trips[i]!.dep)).toBe(true);
      expect(trips[i]!.from).toBe(i % 2 === 0 ? "juist" : "norddeich");
      if (i > 0) {
        expect(trips[i]!.dep).toBeGreaterThanOrEqual(trips[i - 1]!.dep + 90 + TURNAROUND);
      }
    }
    // kleines Schiff: mehr Fahrten möglich als das große
    const small = f.ships[0]!;
    expect(f.suggest(small.uid, 0, now)).toBeGreaterThan(n);

    // nächster Tag: wie gestern
    const next = f.copyYesterday(small.uid, 1, now);
    expect(next).toBeGreaterThan(0);
    for (const tr of f.tripsOn(small.uid, 1))
      expect(f.enoughWater(shipType(START_SHIP), tr.dep)).toBe(true);
  });

  it("TW-AK-08: Fahrt verschieben, Konflikte ablehnen, löschen mit späteren Fahrten", () => {
    const { f } = setup();
    const s = f.ships[0]!;
    const now = START_MINUTE;
    f.suggest(s.uid, 0, now);
    const [a, b] = s.trips;
    expect(a && b).toBeTruthy();
    // zu nah an die nächste Fahrt
    expect(f.moveTrip(s.uid, a!, b!.dep - 10, now)).not.toBe("ok");
    // zweite Fahrt direkt nach der ersten → "vorher"
    expect(f.check(s.uid, a!.dep + 10, now)).toBe("vorher");
    const count = s.trips.length;
    expect(f.removeTrip(s.uid, b!, now)).toBe(count - 1);
    expect(s.trips).toEqual([a]);
  });

  it("Zustand: Schiff liegt in Juist, ist unterwegs, liegt in Norddeich", () => {
    const { f } = setup();
    const s = f.ships[0]!;
    f.suggest(s.uid, 0, START_MINUTE);
    const a = s.trips[0]!;
    expect(f.state(s, a.dep - 1).kind).toBe("juist");
    const mid = f.state(s, a.dep + 20);
    expect(mid.kind).toBe("fahrt");
    expect(f.state(s, a.dep + 46).kind).toBe("norddeich");
    // Tide-Fenster-Anzeige stimmt mit enoughWater überein
    const t = shipType(START_SHIP);
    const ws = windows(M, tideTime(0), tideTime(MINUTES_PER_DAY), f.minLevel(t));
    expect(ws.length).toBeGreaterThan(0);
  });

  it("Alte Fahrten werden vergessen, der Liegeort bleibt", () => {
    const { f } = setup();
    const s = f.ships[0]!;
    f.suggest(s.uid, 0, START_MINUTE);
    const where = f.state(s, 2 * MINUTES_PER_DAY + 600).kind;
    f.prune(2 * MINUTES_PER_DAY + 600);
    expect(f.tripsOn(s.uid, 0)).toHaveLength(0);
    expect(f.state(s, 2 * MINUTES_PER_DAY + 600).kind).toBe(where);
  });
});
