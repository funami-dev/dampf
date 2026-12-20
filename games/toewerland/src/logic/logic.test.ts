import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NORDERNEY_RIFFGAT as M, extrema, waterLevel, windows } from "./tide.ts";
import {
  DAYS_PER_YEAR,
  MINUTES_PER_DAY,
  REAL_MS_PER_DAY,
  advance,
  calendar,
  tideTime,
} from "./calendar.ts";
import { screenToTile, tileToScreen, visibleRange } from "./iso.ts";
import {
  FLAG_RUHEZONE,
  TERRAIN_COUNT,
  Terrain,
  canBuildOn,
  idx,
  isWet,
  parseIsland,
  type IslandMeta,
} from "./terrain.ts";

const HOUR = 3600000;
const DAY = 24 * HOUR;
const T0 = tideTime(0);

describe("Kalender", () => {
  it("TW-AK-03: 1 Spieltag = 5 Minuten bei 1×, 2× und 4× doppelt bzw. vierfach so schnell", () => {
    expect(advance(REAL_MS_PER_DAY, 1)).toBeCloseTo(MINUTES_PER_DAY);
    expect(advance(REAL_MS_PER_DAY, 2)).toBeCloseTo(2 * MINUTES_PER_DAY);
    expect(advance(REAL_MS_PER_DAY, 4)).toBeCloseTo(4 * MINUTES_PER_DAY);
    expect(advance(1000, 0)).toBe(0);
  });

  it("TW-AK-03: ein Jahr hat 112 Tage in 4 Jahreszeiten zu 28 Tagen", () => {
    expect(DAYS_PER_YEAR).toBe(112);
    const at = (day: number) => calendar((day - 1) * MINUTES_PER_DAY + 6 * 60);
    expect(at(1)).toMatchObject({ day: 1, year: 1, season: "Frühling", dayOfSeason: 1, hour: 6 });
    expect(at(29).season).toBe("Sommer");
    expect(at(57).season).toBe("Herbst");
    expect(at(85).season).toBe("Winter");
    expect(at(112)).toMatchObject({ season: "Winter", dayOfSeason: 28, year: 1 });
    expect(at(113)).toMatchObject({ season: "Frühling", dayOfSeason: 1, year: 2 });
  });

  it("TW-AK-26: ein Monat ist eine Spielwoche (16 Monate im Jahr)", () => {
    const at = (day: number) => calendar((day - 1) * MINUTES_PER_DAY);
    expect(at(1).month).toBe(1);
    expect(at(7).month).toBe(1);
    expect(at(8).month).toBe(2);
    expect(at(112).month).toBe(16);
  });
});

describe("Gezeiten", () => {
  it("TW-AK-28: Spieltag 1 entspricht fest dem 21. März 2027 (deutsche Zeit)", () => {
    expect(new Date(T0).toISOString()).toBe("2027-03-20T23:00:00.000Z");
    // gleiche Spielminute → gleicher Wasserstand
    expect(waterLevel(M, tideTime(500))).toBe(waterLevel(M, tideTime(500)));
  });

  it("TW-AK-04: halbtägige Tiden mit Periode 12 h 25 min ± 10 min", () => {
    const highs = extrema(M, T0, T0 + 30 * DAY).filter((e) => e.kind === "hoch");
    expect(highs.length).toBeGreaterThanOrEqual(56);
    const gaps = highs.slice(1).map((e, i) => (e.ms - highs[i]!.ms) / 60000);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    expect(Math.abs(mean - 745)).toBeLessThan(10);
    // Hoch- und Niedrigwasser wechseln sich ab
    const all = extrema(M, T0, T0 + 3 * DAY);
    for (let i = 1; i < all.length; i++) expect(all[i]!.kind).not.toBe(all[i - 1]!.kind);
  });

  it("TW-AK-04: Spring- und Nipptiden (Tidenhub schwankt im halben Mondmonat)", () => {
    const ex = extrema(M, T0, T0 + 30 * DAY);
    const ranges: number[] = [];
    for (let i = 1; i < ex.length; i++) ranges.push(Math.abs(ex[i]!.level - ex[i - 1]!.level));
    const max = Math.max(...ranges);
    const min = Math.min(...ranges);
    expect(max / min).toBeGreaterThan(1.4);
    // mittlerer Tidenhub in der Größenordnung von Norddeich (ca. 2,4 m)
    const mean = ranges.reduce((a, b) => a + b, 0) / ranges.length;
    expect(mean).toBeGreaterThan(180);
    expect(mean).toBeLessThan(300);
  });

  it("TW-AK-04: Hoch- und Niedrigwasser treffen die gemessene Prüfliste (Norderney Riffgat)", () => {
    const ref = JSON.parse(
      readFileSync(join(import.meta.dirname, "riffgat-extrema.json"), "utf8"),
    ) as {
      extrema: { t: string; kind: "hoch" | "niedrig"; level: number }[];
    };
    const refs = ref.extrema.map((e) => ({ ...e, ms: Date.parse(e.t) }));
    expect(refs.length).toBeGreaterThanOrEqual(100);
    const pred = extrema(M, refs[0]!.ms - 3 * 3600000, refs[refs.length - 1]!.ms + 3 * 3600000);
    const diffs = refs.map((r) => {
      const best = pred
        .filter((p) => p.kind === r.kind)
        .reduce((a, b) => (Math.abs(b.ms - r.ms) < Math.abs(a.ms - r.ms) ? b : a));
      return Math.abs(best.ms - r.ms) / 60000;
    });
    const within20 = diffs.filter((d) => d <= 20).length / diffs.length;
    // Rest der Abweichung ist Wetter (Windstau), den keine Gezeitenrechnung kennt
    expect(within20).toBeGreaterThanOrEqual(0.75);
    expect(Math.max(...diffs)).toBeLessThanOrEqual(40);
  });

  it("TW-AK-06: Tide-Fenster liegen um Hochwasser und nur dort ist der Wasserstand hoch genug", () => {
    const min = 40;
    const ws = windows(M, T0, T0 + DAY, min);
    expect(ws.length).toBeGreaterThanOrEqual(1);
    expect(ws.length).toBeLessThanOrEqual(3);
    for (const w of ws) {
      expect(w.end).toBeGreaterThan(w.start);
      for (let t = w.start; t <= w.end; t += 10 * 60000) {
        expect(waterLevel(M, t)).toBeGreaterThanOrEqual(min - 0.5);
      }
      // kurz davor bzw. danach zu niedrig (außer am Rand des Tages)
      if (w.start > T0) expect(waterLevel(M, w.start - 2 * 60000)).toBeLessThan(min);
      if (w.end < T0 + DAY) expect(waterLevel(M, w.end + 2 * 60000)).toBeLessThan(min);
    }
  });

  it("TW-AK-07: tieferes Wasser (geringerer Mindeststand) ergibt längere Fenster", () => {
    const len = (min: number) =>
      windows(M, T0, T0 + 7 * DAY, min).reduce((a, w) => a + w.end - w.start, 0);
    expect(len(-20)).toBeGreaterThan(len(40));
    expect(len(40)).toBeGreaterThan(len(100));
  });
});

describe("Iso-Umrechnung", () => {
  it("Kachel → Bildschirm → Kachel ergibt dieselbe Kachel", () => {
    for (const [x, y] of [
      [0, 0],
      [5, 3],
      [100, 7],
      [1153, 237],
    ] as const) {
      const { sx, sy } = tileToScreen(x, y);
      expect(screenToTile(sx, sy)).toEqual({ x, y });
      expect(screenToTile(sx + 30, sy + 5)).toEqual({ x, y });
    }
  });

  it("sichtbarer Bereich bleibt in der Karte", () => {
    const r = visibleRange(-5000, -5000, 5000, 5000, 100, 50);
    expect(r).toEqual({ x0: 0, x1: 99, y0: 0, y1: 49 });
  });
});

describe("Inselkarte", () => {
  const dir = join(import.meta.dirname, "../../public/data");
  const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
  const bin = readFileSync(join(dir, "insel.bin"));
  const map = parseIsland(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));

  it("TW-AK-02: jede Kachel hat eine gültige Geländeart, die Insel ist ca. 17 km lang", () => {
    expect(map.w * 15).toBeGreaterThan(16000);
    expect(map.w * 15).toBeLessThan(19500);
    for (const t of map.terrain) expect(t).toBeLessThan(TERRAIN_COUNT);
    const count = (t: number) => map.terrain.filter((v) => v === t).length;
    const landKm2 =
      ((count(Terrain.Duene) +
        count(Terrain.Wiese) +
        count(Terrain.Gebuesch) +
        count(Terrain.Strand)) *
        225) /
      1e6;
    expect(landKm2).toBeGreaterThan(8);
    expect(landKm2).toBeLessThan(18);
    expect(meta.attribution).toContain("OpenStreetMap");
  });

  it("TW-AK-02: Ruhezonen sind nicht bebaubar, der Ort schon", () => {
    let ruhe = 0;
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (map.flags[idx(map, x, y)]! & FLAG_RUHEZONE) {
          ruhe++;
          expect(canBuildOn(map, x, y, "land")).toBe(false);
          expect(canBuildOn(map, x, y, "strand")).toBe(false);
        }
      }
    }
    expect(ruhe).toBeGreaterThan(1000);
    const [ox, oy] = meta.pois.ort!;
    let buildable = 0;
    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) if (canBuildOn(map, ox + dx, oy + dy, "land")) buildable++;
    expect(buildable).toBeGreaterThan(60);
  });

  it("TW-AK-05: das Watt fällt bei Niedrigwasser trocken, bei Hochwasser ist es überflutet", () => {
    let watt = 0;
    let dryLow = 0;
    let wetHigh = 0;
    let priel = 0;
    let prielWetLow = 0;
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        const t = map.terrain[idx(map, x, y)];
        if (t === Terrain.Watt) {
          watt++;
          if (!isWet(map, x, y, -125)) dryLow++;
          if (isWet(map, x, y, 120)) wetHigh++;
        } else if (t === Terrain.Priel) {
          priel++;
          if (isWet(map, x, y, -125)) prielWetLow++;
        }
      }
    }
    expect(dryLow / watt).toBeGreaterThan(0.8);
    expect(wetHigh / watt).toBeGreaterThan(0.95);
    expect(prielWetLow / priel).toBeGreaterThan(0.95);
  });

  it("der Hafen liegt im Wasser und ist bei Hochwasser tief genug", () => {
    const [hx, hy] = meta.pois.hafen;
    expect(map.terrain[idx(map, hx, hy)]).toBe(Terrain.Priel);
    expect(map.height[idx(map, hx, hy)]).toBeLessThan(-100);
  });
});

describe("Spieluhr", () => {
  it("TW-AK-03: Tempo 2× und 4× rechnen dasselbe Ergebnis schneller; Pause hält an", async () => {
    const { Clock } = await import("./clock.ts");
    const a = new Clock();
    const b = new Clock();
    b.setSpeed(4);
    for (let i = 0; i < 400; i++) a.tick(100);
    for (let i = 0; i < 100; i++) b.tick(100);
    expect(b.minute).toBeCloseTo(a.minute);
    const start = a.minute;
    a.setSpeed(0);
    a.tick(1000);
    expect(a.minute).toBe(start);
    a.setSpeed(2);
    expect(a.paused).toBe(false);
  });
});
