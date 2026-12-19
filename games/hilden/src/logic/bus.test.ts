import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { berlinParts, busesAt, outdated, prepare, serviceRuns, type O3Data } from "./bus.ts";
import type { CityIndex } from "./city.ts";
import { pointInPolygon } from "./view.ts";

const DIR = join(__dirname, "../../public/data");
const raw = JSON.parse(readFileSync(join(DIR, "o3.json"), "utf8")) as O3Data;
const index = JSON.parse(readFileSync(join(DIR, "index.json"), "utf8")) as CityIndex;

function distToPath(pts: [number, number][], x: number, y: number) {
  let best = Infinity;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, ay] = pts[k]!;
    const [bx, by] = pts[k + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const L2 = dx * dx + dy * dy || 1e-9;
    const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    best = Math.min(best, Math.hypot(ax + dx * f - x, ay + dy * f - y));
  }
  return best;
}

describe("HI-AK-39: O3-Daten", () => {
  it("Pflicht-Haltestellen im Gebiet, Datei klein, Quellenangabe", () => {
    const names = raw.stops.map((s) => s[0]);
    for (const n of ["Verwaltungsinstitut", "Hilden S", "Stadtpark", "Erika-Siedlung"])
      expect(names).toContain(n);
    for (const [, x, y] of raw.stops)
      expect(pointInPolygon([x, y], index.boundary) || Math.hypot(x, y) < 4000).toBe(true);
    expect(statSync(join(DIR, "o3.json")).size).toBeLessThanOrEqual(300e3);
    expect(raw.attribution).toMatch(/DELFI.*gtfs\.de/);
    expect(raw.line).toBe("O3");
  });

  it("jede Fahrt hat steigende Zeiten", () => {
    expect(raw.trips.length).toBeGreaterThan(100);
    for (const [pi, , , ti] of raw.trips) {
      const t = raw.timings[ti]!;
      expect(t.length).toBe(raw.patterns[pi]!.stops.length * 2);
      for (let k = 1; k < t.length; k++) expect(t[k]!).toBeGreaterThanOrEqual(t[k - 1]!);
    }
  });

  it("der Linienweg verbindet die Haltestellen (≤ 30 m)", () => {
    for (const p of raw.patterns)
      p.legs.forEach((key, i) => {
        const leg = raw.legs[key]!;
        expect(leg.length).toBeGreaterThanOrEqual(2);
        for (const s of [p.stops[i]!, p.stops[i + 1]!]) {
          const [, x, y] = raw.stops[s]!;
          expect(distToPath(leg, x, y)).toBeLessThanOrEqual(30);
        }
      });
  });
});

// kleiner Fahrplan: A (0,0) → B (100,0) → C (100,100), Mo–Fr, Start 8:00
const mini: O3Data = {
  line: "O3",
  attribution: "Fahrplan: DELFI e.V. / gtfs.de",
  valid: ["20270104", "20270131"],
  stops: [
    ["A", 0, 0],
    ["B", 100, 0],
    ["C", 100, 100],
  ],
  patterns: [{ stops: [0, 1, 2], head: "C", legs: ["a>b", "b>c"] }],
  services: [{ days: "1111100", from: "20270104", to: "20270131", add: [], remove: ["20270106"] }],
  // A ab 0 s, B an 100 s / ab 130 s, C an 230 s
  timings: [[0, 0, 100, 130, 230, 230]],
  trips: [[0, 0, 8 * 3600, 0]],
  legs: {
    "a>b": [
      [0, 0],
      [100, 0],
    ],
    "b>c": [
      [100, 0],
      [100, 100],
    ],
  },
};
const o3 = prepare(mini);
// Montag, 11. Januar 2027 (Winterzeit: UTC+1)
const at = (hms: string, day = "2027-01-11") => new Date(`${day}T${hms}+01:00`);

describe("HI-AK-40: Busposition nach Fahrplan", () => {
  it("deutsche Zeit, Wochentag", () => {
    expect(berlinParts(at("08:00:50"))).toEqual({ ymd: "20270111", weekday: 0, sec: 28850 });
  });

  it("vor der Abfahrt und nach der Ankunft kein Bus", () => {
    expect(busesAt(o3, at("07:59:00"))).toHaveLength(0);
    expect(busesAt(o3, at("08:04:00"))).toHaveLength(0);
  });

  it("zwischen zwei Haltestellen anteilig auf dem Weg, in Fahrtrichtung", () => {
    const [b] = busesAt(o3, at("08:00:50"));
    expect(b!.x).toBeCloseTo(50, 0);
    expect(b!.y).toBeCloseTo(0, 5);
    expect(b!.heading).toBeCloseTo(0);
    expect(b!.atStop).toBeNull();
    expect(b!.nextStop).toBe("B");
    const [c] = busesAt(o3, at("08:03:00"));
    expect(c!.x).toBeCloseTo(100);
    expect(c!.y).toBeCloseTo(50, 0);
    expect(c!.heading).toBeCloseTo(90);
  });

  it("zwischen Ankunft und Abfahrt steht er an der Haltestelle", () => {
    const [b] = busesAt(o3, at("08:01:50"));
    expect(b!.x).toBeCloseTo(100);
    expect(b!.y).toBeCloseTo(0);
    expect(b!.atStop).toBe("B");
    expect(b!.nextStop).toBe("C");
  });

  it("Verkehrstage: Samstag nicht, Ausnahme-Tag nicht", () => {
    expect(busesAt(o3, at("08:00:50", "2027-01-16"))).toHaveLength(0);
    expect(busesAt(o3, at("08:00:50", "2027-01-06"))).toHaveLength(0);
    expect(serviceRuns(mini.services[0]!, "20270111", 0)).toBe(true);
  });

  it("außerhalb des Datenzeitraums kein Bus, „veraltet“", () => {
    expect(busesAt(o3, at("08:00:50", "2027-02-01"))).toHaveLength(0);
    expect(outdated(o3, at("08:00:50", "2027-02-01"))).toBe(true);
    expect(outdated(o3, at("08:00:50"))).toBe(false);
  });

  it("Fahrten nach Mitternacht (Zeiten über 24 Uhr) zählen zum Vortag", () => {
    const late: O3Data = { ...mini, trips: [[0, 0, 24 * 3600 + 600, 0]] };
    // Fahrt vom Montag um 0:10 Uhr am Dienstag
    expect(busesAt(prepare(late), at("00:10:50", "2027-01-12"))).toHaveLength(1);
  });

  it("echte Daten: an einem Werktag um 8 Uhr fahren Busse", () => {
    const real = prepare(raw);
    const day = raw.valid[0];
    // erster Werktag im Datenzeitraum
    let d = new Date(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}T08:00:00+01:00`);
    while (berlinParts(d).weekday > 4) d = new Date(d.getTime() + 86400000);
    const buses = busesAt(real, d);
    expect(buses.length).toBeGreaterThan(0);
    expect(buses.length).toBeLessThanOrEqual(12);
  });
});
