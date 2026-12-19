import { describe, expect, it } from "vitest";
import { GROUND, type TileData } from "./tile.ts";
import {
  RADIUS,
  buildWalls,
  findStart,
  hashToWalk,
  insideBuilding,
  moveWalker,
  rayDistance,
  tilesAround,
  walkToHash,
  wallEdges,
} from "./walk.ts";
import { tileKey } from "./view.ts";

// Ein Haus 10 m × 10 m (0..10, 0..10) mit Satteldach (zwei Dachflächen, First bei x = 5),
// daneben eine Straße (x −20..−2, y −20..30)
const house = {
  kind: 0,
  height: 9,
  verts: new Int16Array([0, 0, 60, 50, 0, 90, 50, 100, 90, 0, 100, 60, 100, 0, 60, 100, 100, 60]),
  roofs: [[[0, 1, 2, 3]], [[1, 4, 5, 2]]],
};
const tile: TileData = {
  buildings: [house],
  big: 1,
  ground: [
    {
      cls: GROUND.ROAD,
      verts: new Int16Array([-200, -200, -20, -200, -20, 300, -200, 300]),
      index: new Uint16Array([0, 1, 2, 0, 2, 3]),
    },
  ],
  trees: new Float32Array(0),
  lamps: new Int16Array(0),
};
const walls = [buildWalls(tile, 0, 0)];

describe("HI-AK-30: Kollision und Startpunkt", () => {
  it("Wände nur an den Außenkanten (First ist keine Wand)", () => {
    expect(wallEdges(house)).toHaveLength(6);
    expect(walls[0]!.segs.length / 4).toBe(6);
  });

  it("Gegen die Wand laufen: bleibt davor stehen", () => {
    const [x, y] = moveWalker(walls, -3, 5, 10, 0);
    expect(x).toBeCloseTo(-RADIUS, 1);
    expect(y).toBeCloseTo(5, 5);
    expect(insideBuilding(walls, x, y)).toBe(false);
  });

  it("Schräg an der Wand: rutscht entlang", () => {
    const [x, y] = moveWalker(walls, -1, 2, 3, 4);
    expect(x).toBeLessThanOrEqual(-RADIUS + 0.01);
    expect(y).toBeGreaterThan(5.5);
  });

  it("Frei: unbehindert", () => {
    const [x, y] = moveWalker(walls, -15, -10, 3, 4);
    expect(x).toBeCloseTo(-12, 5);
    expect(y).toBeCloseTo(-6, 5);
  });

  it("Gebietsrand sperrt", () => {
    const [x] = moveWalker(walls, -15, 0, -10, 0, (px) => px > -18);
    expect(x).toBeGreaterThan(-18.1);
  });

  it("Startpunkt auf der Straße, nicht im Haus", () => {
    expect(insideBuilding(walls, 5, 5)).toBe(true);
    const p = findStart(walls, 5, 5)!;
    expect(p).not.toBeNull();
    expect(insideBuilding(walls, p[0], p[1])).toBe(false);
    expect(p[0]).toBeLessThanOrEqual(-2);
    expect(p[0]).toBeGreaterThan(-3);
    expect(findStart(walls, 5000, 5000)).toBeNull();
  });

  it("Blick-Strahl trifft die Hauswand", () => {
    expect(rayDistance(walls, -4, 5, 90, 20)).toBeCloseTo(4, 3);
    expect(rayDistance(walls, -4, 5, 270, 20)).toBe(20);
  });

  it("Kacheln im Umkreis", () => {
    const g = { x0: -1000, y0: -1000, size: 500, cols: 4, rows: 4 };
    const all = new Set<string>();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) all.add(tileKey(i, j));
    const p = tilesAround(10, 10, 600, g, all);
    expect(p[0]!.key).toBe("2_2");
    expect(p.some((t) => t.lod === 1)).toBe(true);
    expect(p.every((t) => t.dist <= 600)).toBe(true);
  });
});

describe("HI-AK-31: Link zu Fuß", () => {
  const B = { minX: -3000, minY: -3000, maxX: 3000, maxY: 3000 };
  it("Zustand → Link → Zustand", () => {
    const h = walkToHash({ x: 12.34, y: -56.78, dir: 365.4, pitch: 10 });
    expect(h).toBe("#zu-fuss,12.3,-56.8,5");
    expect(hashToWalk(h, B)).toEqual({ x: 12.3, y: -56.8, dir: 5, pitch: 0 });
  });
  it("Kaputt → keine Fußposition", () => {
    for (const h of ["#zu-fuss", "#zu-fuss,1,2", "#zu-fuss,a,2,3", "#1,2,3,4", "#zu-fuss,9999,0,0"])
      expect(hashToWalk(h, B)).toBeNull();
  });
});
