import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { CityIndex } from "./city.ts";
import { parseTile } from "./tile.ts";
import { pointInPolygon, rectHitsPolygon, tileKey, tileRect } from "./view.ts";

const DIR = join(__dirname, "../../public/data");
const index = JSON.parse(readFileSync(join(DIR, "index.json"), "utf8")) as CityIndex;
const file = (i: number, j: number) => join(DIR, `t_${i}_${j}.bin`);
const tileBuf = (i: number, j: number) => {
  const b = readFileSync(file(i, j));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

describe("HI-AK-20: Datenumfang", () => {
  it("Kacheln decken das ganze Stadtgebiet ab", () => {
    const have = new Set(index.tiles.map(([i, j]) => tileKey(i, j)));
    const g = index.grid;
    for (let i = 0; i < g.cols; i++)
      for (let j = 0; j < g.rows; j++)
        if (rectHitsPolygon(tileRect(g, i, j), index.boundary))
          expect(have.has(tileKey(i, j)), `Kachel ${i}_${j}`).toBe(true);
  });

  it("mindestens 10.000 Gebäude, Größen eingehalten", () => {
    let total = 0;
    let count = 0;
    for (const [i, j, n, bytes] of index.tiles) {
      const size = statSync(file(i, j)).size;
      expect(size).toBe(bytes);
      expect(size).toBeLessThanOrEqual(1.5e6);
      total += size;
      const t = parseTile(tileBuf(i, j));
      expect(t.buildings).toHaveLength(n);
      count += n;
    }
    expect(count).toBe(index.buildings);
    expect(count).toBeGreaterThanOrEqual(10000);
    expect(total).toBeLessThanOrEqual(15e6);
    const files = readdirSync(DIR).filter((f) => f.endsWith(".bin"));
    expect(files).toHaveLength(index.tiles.length);
  });

  it("keine Adressen oder Hausnummern", () => {
    // Kacheln bestehen nur aus Zahlen-Geometrie: parseTile liest jedes Byte (sonst Fehler).
    for (const [i, j] of index.tiles) expect(() => parseTile(tileBuf(i, j))).not.toThrow();
    // Beschriftungen und Orte enthalten keine Ziffern (Hausnummern, Postleitzahlen)
    for (const l of index.labels) expect(l.n).not.toMatch(/\d/);
    for (const p of index.places) expect(p.n).not.toMatch(/\d/);
    for (const s of Object.keys(index.streets)) expect(s).not.toMatch(/\d/);
    expect(JSON.stringify(index)).not.toMatch(/hausnummer|postcode|housenumber|street_address/i);
  });
});

describe("HI-AK-21: Pflicht-Orte", () => {
  for (const name of ["Hofstraße", "Mittelstraße"]) {
    it(`${name} in ganzer Länge enthalten und beschriftet`, () => {
      const s = index.streets[name]!;
      expect(s).toBeDefined();
      expect(s.len).toBeGreaterThan(300);
      expect(s.lenIn / s.len).toBeGreaterThanOrEqual(0.99);
      expect(index.labels.some((l) => l.t === "s" && l.n === name)).toBe(true);
      const have = new Set(index.tiles.map(([i, j]) => tileKey(i, j)));
      const g = index.grid;
      const [x0, y0, x1, y1] = s.bbox;
      for (let i = 0; i < g.cols; i++)
        for (let j = 0; j < g.rows; j++) {
          const r = tileRect(g, i, j);
          if (r.maxX > x0 && r.minX < x1 && r.maxY > y0 && r.minY < y1)
            expect(have.has(tileKey(i, j))).toBe(true);
        }
    });
  }

  it("Orte vorhanden und im Gebiet", () => {
    const ids = index.places.map((p) => p.id);
    for (const id of [
      "wilhelm-busch-schule",
      "alter-markt",
      "reformationskirche",
      "bahnhof",
      "stadtpark",
      "itter",
      "hofstrasse",
      "mittelstrasse",
    ])
      expect(ids).toContain(id);
    const have = new Set(index.tiles.map(([i, j]) => tileKey(i, j)));
    const g = index.grid;
    for (const p of index.places) {
      const i = Math.floor((p.x - g.x0) / g.size);
      const j = Math.floor((p.y - g.y0) / g.size);
      expect(have.has(tileKey(i, j)), p.id).toBe(true);
      expect(pointInPolygon([p.x, p.y], index.boundary), p.id).toBe(true);
    }
    const stars = index.places.filter((p) => p.star).map((p) => p.id);
    expect(stars).toEqual(expect.arrayContaining(["reformationskirche", "bahnhof"]));
    for (const p of index.places.filter((p) => p.star)) expect(p.info!.length).toBeGreaterThan(20);
  });
});
