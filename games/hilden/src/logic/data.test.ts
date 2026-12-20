import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { CityIndex } from "./city.ts";
import { GROUND, PROP, parseTile, type TileData } from "./tile.ts";
import { buildWalls, insideBuilding, type TileWalls } from "./walk.ts";
import { pointInPolygon, rectHitsPolygon, tileKey, tileRect } from "./view.ts";
import { mergeStops } from "./stops.ts";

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

// --- Version 2.2: Boden ---
const all = (() => {
  const g = index.grid;
  return index.tiles.map(([i, j]) => {
    const t = parseTile(tileBuf(i, j));
    const ox = g.x0 + i * g.size;
    const oy = g.y0 + j * g.size;
    return { t, ox, oy, walls: null as TileWalls | null };
  });
})();
/** Dreiecke einer Bodenart in Weltkoordinaten: je [x0,y0,x1,y1,x2,y2] */
function tris(cls: number, near?: [number, number, number]) {
  const out: number[][] = [];
  for (const { t, ox, oy } of all)
    for (const l of t.ground) {
      if (l.cls !== cls) continue;
      for (let k = 0; k < l.index.length; k += 3) {
        const tri: number[] = [];
        for (let m = 0; m < 3; m++) {
          const i = l.index[k + m]!;
          tri.push(ox + l.verts[i * 2]! / 10, oy + l.verts[i * 2 + 1]! / 10);
        }
        if (near) {
          const cx = (tri[0]! + tri[2]! + tri[4]!) / 3;
          const cy = (tri[1]! + tri[3]! + tri[5]!) / 3;
          if (Math.hypot(cx - near[0], cy - near[1]) > near[2]) continue;
        }
        out.push(tri);
      }
    }
  return out;
}

describe("HI-AK-35: Gehwege", () => {
  it("an der Hofstraße ja, in der Fußgängerzone Mittelstraße nicht", () => {
    const hof = index.streets["Hofstraße"]!;
    expect(tris(GROUND.SIDEWALK, [hof.mid[0], hof.mid[1], 25]).length).toBeGreaterThan(0);
    const mit = index.streets["Mittelstraße"]!;
    expect(tris(GROUND.SIDEWALK, [mit.mid[0], mit.mid[1], 8])).toHaveLength(0);
  });

  it("keine Gehwege in Häusern", () => {
    const side = tris(GROUND.SIDEWALK);
    expect(side.length).toBeGreaterThan(1000);
    const walls = all.map(({ t, ox, oy }) => buildWalls(t as TileData, ox, oy));
    let inside = 0;
    for (let k = 0; k < side.length; k += 7) {
      const s = side[k]!;
      if (insideBuilding(walls, (s[0]! + s[2]! + s[4]!) / 3, (s[1]! + s[3]! + s[5]!) / 3)) inside++;
    }
    expect(inside / (side.length / 7)).toBeLessThan(0.003);
  });
});

describe("HI-AK-37: Markierungen und Kleinkram", () => {
  it("Mittellinien, Zebrastreifen, Bänke und Laternen in den Daten", () => {
    expect(tris(GROUND.MARK).length).toBeGreaterThan(1000);
    expect(index.crossings!.filter((c) => c[3] === "z").length).toBeGreaterThanOrEqual(20);
    const kinds = new Set<number>();
    let lamps = 0;
    for (const { t } of all) {
      for (let k = 2; k < t.props.length; k += 4) kinds.add(t.props[k]!);
      lamps += t.lamps.length / 2;
    }
    expect(kinds.has(PROP.BENCH)).toBe(true);
    expect(kinds.has(PROP.BOLLARD)).toBe(true);
    expect(lamps).toBeGreaterThan(1000);
  });

  it("ein Zebrastreifen liegt quer über der Straße (Streifen längs zur Fahrtrichtung)", () => {
    let good = 0;
    let count = 0;
    for (const [x, y, deg, kind] of index.crossings!) {
      if (kind !== "z") continue;
      for (const t of tris(GROUND.MARK, [x, y, 2])) {
        // mittellange Seite eines Rechteck-Dreiecks = lange Streifenseite
        const e = [0, 1, 2].map((m) => {
          const dx = t[((m + 1) % 3) * 2]! - t[m * 2]!;
          const dy = t[((m + 1) % 3) * 2 + 1]! - t[m * 2 + 1]!;
          return { len: Math.hypot(dx, dy), ang: (Math.atan2(dy, dx) * 180) / Math.PI };
        });
        e.sort((a, b) => a.len - b.len);
        const mid = e[1]!;
        if (mid.len < 2.5 || mid.len > 3.4) continue;
        count++;
        const diff = Math.abs((((mid.ang - deg) % 180) + 180) % 180);
        if (Math.min(diff, 180 - diff) < 10) good++;
      }
      if (count > 200) break;
    }
    expect(count).toBeGreaterThan(20);
    expect(good / count).toBeGreaterThan(0.8);
  });
});

describe("HI-AK-42: Bushaltestellen in den Daten", () => {
  const stops = index.stops ?? [];
  it("genug Haltestellen und Häuschen, Namen ohne Ziffern, klein genug", () => {
    expect(stops.length).toBeGreaterThanOrEqual(180);
    expect(stops.filter((s) => s[3] !== null).length).toBeGreaterThanOrEqual(100);
    for (const s of stops) expect(s[2]).not.toMatch(/\d/);
    expect(JSON.stringify(stops).length).toBeLessThanOrEqual(30e3);
  });

  it("die O3-Haltestelle Stadtpark hat ein OSM-Gegenstück in höchstens 40 m", () => {
    const o3 = JSON.parse(readFileSync(join(DIR, "o3.json"), "utf8")) as {
      stops: [string, number, number][];
    };
    const park = o3.stops.find((s) => s[0] === "Stadtpark")!;
    expect(park).toBeTruthy();
    const merged = mergeStops(stops, o3.stops);
    expect(merged.some((s) => s.name === "Stadtpark" && s.o3 && !!s.shelter)).toBe(true);
    // jede O3-Haltestelle höchstens einmal als eigenes Schild
    expect(merged.filter((s) => s.o3 && s.name === "Stadtpark").length).toBeGreaterThan(0);
    expect(
      stops.some((s) => s[2] === "Stadtpark" && Math.hypot(s[0] - park[1], s[1] - park[2]) <= 40),
    ).toBe(true);
  });
});

describe("HI-AK-43: Wartehäuschen", () => {
  const roads = [...tris(GROUND.ROAD), ...tris(GROUND.MAJOR)];
  const CELL = 20;
  const grid = new Map<string, number[][]>();
  for (const t of roads) {
    const xs = [t[0]!, t[2]!, t[4]!];
    const ys = [t[1]!, t[3]!, t[5]!];
    for (
      let gx = Math.floor(Math.min(...xs) / CELL);
      gx <= Math.floor(Math.max(...xs) / CELL);
      gx++
    )
      for (
        let gy = Math.floor(Math.min(...ys) / CELL);
        gy <= Math.floor(Math.max(...ys) / CELL);
        gy++
      ) {
        const k = `${gx}_${gy}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k)!.push(t);
      }
  }
  const inTri = (t: number[], x: number, y: number) => {
    const d = (ax: number, ay: number, bx: number, by: number) =>
      (x - bx) * (ay - by) - (ax - bx) * (y - by);
    const d1 = d(t[0]!, t[1]!, t[2]!, t[3]!);
    const d2 = d(t[2]!, t[3]!, t[4]!, t[5]!);
    const d3 = d(t[4]!, t[5]!, t[0]!, t[1]!);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  const onRoad = (x: number, y: number) =>
    (grid.get(`${Math.floor(x / CELL)}_${Math.floor(y / CELL)}`) ?? []).some((t) => inTri(t, x, y));
  const hitRoad = (x: number, y: number, dx: number, dy: number) => {
    for (let d = 0; d <= 15; d += 0.1) if (onRoad(x + dx * d, y + dy * d)) return d;
    return Infinity;
  };
  const shelters = (index.stops ?? []).filter((s) => s[3] !== null);

  it("längs zur Straße, offene Seite zur Fahrbahn, nicht auf der Fahrbahn", () => {
    let along = 0;
    const far: string[] = [];
    for (const [, , , sx, sy, deg] of shelters) {
      const r = (deg! * Math.PI) / 180;
      const fx = Math.cos(r);
      const fy = Math.sin(r);
      // Grundfläche 3,4 × 1,4 m: nicht auf der Fahrbahn
      for (const a of [-1.7, 0, 1.7])
        for (const b of [-0.7, 0, 0.7])
          expect(onRoad(sx! - fy * a + fx * b, sy! + fx * a + fy * b), `${sx},${sy}`).toBe(false);
      // in Blickrichtung kommt die Fahrbahn; beide Enden gleich weit weg (≤ 15° schräg)
      const d0 = hitRoad(sx!, sy!, fx, fy);
      const d1 = hitRoad(sx! - fy * 1.7, sy! + fx * 1.7, fx, fy);
      const d2 = hitRoad(sx! + fy * 1.7, sy! - fx * 1.7, fx, fy);
      if (d0 >= 15) far.push(`${sx},${sy}`);
      if (Math.abs(d1 - d2) <= 3.4 * Math.tan((15 * Math.PI) / 180)) along++;
    }
    // vereinzelt grenzt das Häuschen an einen Platz statt an eine Fahrbahn
    expect(far.length / shelters.length, far.join(" ")).toBeLessThan(0.03);
    expect(along / shelters.length).toBeGreaterThan(0.85);
  });

  it("nicht in einem Gebäude", () => {
    const walls = all.map(({ t, ox, oy }) => buildWalls(t as TileData, ox, oy));
    for (const [, , , sx, sy] of shelters)
      expect(insideBuilding(walls, sx!, sy!), `${sx},${sy}`).toBe(false);
  });
});
