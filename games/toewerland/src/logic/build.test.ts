import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, World, findFreeLand, pathLine, type Tile } from "./build.ts";
import { BuildTool } from "./tool.ts";
import { FLAG_RUHEZONE, Terrain, idx, parseIsland, type IslandMeta } from "./terrain.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

/** Ein Rechteck aus 6 × 3 Wiesen-Kacheln nahe dem Ort */
function findMeadow(): Tile {
  const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
  const t = findFreeLand(new World(map), 6, 3, { x: ox, y: oy });
  if (!t) throw new Error("keine Wiese gefunden");
  return t;
}

function findTerrain(pred: (i: number) => boolean): { x: number; y: number } {
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) if (pred(idx(map, x, y))) return { x, y };
  throw new Error("nicht gefunden");
}

describe("Töwerland Bauen", () => {
  it("TW-AK-29: L-förmige Linie erst längs, dann quer", () => {
    const l = pathLine({ x: 0, y: 0 }, { x: 3, y: -2 });
    expect(l).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: -1 },
      { x: 3, y: -2 },
    ]);
    expect(pathLine({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual([{ x: 5, y: 5 }]);
  });

  it("TW-AK-29: Wege auf erlaubten Kacheln, nicht auf Ruhezone, Wasser, Strand oder Haus", () => {
    const w = new World(map);
    const m = findMeadow();
    expect(w.placePathLine(m, { x: m.x + 5, y: m.y }, Path.Sand)).toBe(6);
    expect(w.countPaths()).toBe(6);
    // gleicher Weg nochmal: nichts passiert; anderer Weg ersetzt
    expect(w.placePath(m.x, m.y, Path.Sand)).toBe(false);
    expect(w.placePath(m.x, m.y, Path.Pflaster)).toBe(true);
    expect(w.pathAt(m.x, m.y)).toBe(Path.Pflaster);

    const ruhe = findTerrain(
      (i) => (map.flags[i]! & FLAG_RUHEZONE) !== 0 && map.terrain[i] === Terrain.Duene,
    );
    expect(w.canPath(ruhe.x, ruhe.y, Path.Bohlen)).toBe("ruhezone");
    const see = findTerrain((i) => map.terrain[i] === Terrain.See);
    expect(w.canPath(see.x, see.y, Path.Sand)).toBe("wasser");
    const strand = findTerrain(
      (i) => map.terrain[i] === Terrain.Strand && !(map.flags[i]! & FLAG_RUHEZONE),
    );
    expect(w.canPath(strand.x, strand.y, Path.Sand)).toBe("strand");
    expect(w.canPath(-1, 0, Path.Sand)).toBe("rand");

    expect(w.placeHouse(m.x + 1, m.y + 1, "wohnhaus")).not.toBeNull();
    expect(w.canPath(m.x + 1, m.y + 1, Path.Sand)).toBe("haus");
  });

  it("TW-AK-10: Häuser nur mit Weganschluss, auf erlaubtem Gelände, nicht doppelt", () => {
    const w = new World(map);
    const m = findMeadow();
    expect(w.canHouse(m.x, m.y + 1)).toBe("kein-weg");
    w.placePathLine(m, { x: m.x + 5, y: m.y }, Path.Sand);
    expect(w.canHouse(m.x, m.y)).toBe("weg");
    // diagonal reicht nicht
    expect(w.canHouse(m.x + 6, m.y + 1)).toBe("kein-weg");
    const h = w.placeHouse(m.x, m.y + 1, "wohnhaus")!;
    expect(h.rooms).toBe(4);
    expect(h.rented).toBe(1);
    const f = w.placeHouse(m.x + 1, m.y + 1, "ferienhaus")!;
    expect(f.rented).toBe(f.rooms);
    expect(w.canHouse(m.x, m.y + 1)).toBe("haus");
    expect(w.houses.size).toBe(2);
  });

  it("TW-AK-10/29: Abriss entfernt erst das Haus, dann den Weg; Haus ohne Weg bleibt stehen", () => {
    const w = new World(map);
    const m = findMeadow();
    w.placePath(m.x, m.y, Path.Sand);
    w.placeHouse(m.x, m.y + 1, "wohnhaus");
    expect(w.demolish(m.x, m.y)).toBe("weg");
    expect(w.houses.size).toBe(1);
    expect(w.demolish(m.x, m.y + 1)).toBe("haus");
    expect(w.demolish(m.x, m.y + 1)).toBeNull();
    expect(w.canDemolish(m.x, m.y + 1)).toBe("leer");
    expect(w.houses.size).toBe(0);
  });

  it("TW-AK-30: Werkzeug mit Maus ziehen, mit Touch antippen und bestätigen", () => {
    const w = new World(map);
    const t = new BuildTool(w);
    const m = findMeadow();
    t.select("sandweg");
    expect(t.active).toBe(true);
    t.mouseDown(m);
    t.hover({ x: m.x + 3, y: m.y });
    expect(t.preview()).toHaveLength(4);
    expect(t.preview().every((p) => p.ok)).toBe(true);
    t.mouseUp({ x: m.x + 3, y: m.y });
    expect(w.countPaths()).toBe(4);

    // Touch: Haus antippen → erst nach ✓ gebaut
    t.select("wohnhaus");
    t.tap({ x: m.x, y: m.y + 1 });
    expect(t.pending).toBe(true);
    expect(w.houses.size).toBe(0);
    t.confirm();
    expect(w.houses.size).toBe(1);

    // Touch-Weg: Anfang, Ende, ✓
    t.select("pflasterweg");
    t.tap({ x: m.x + 4, y: m.y });
    t.tap({ x: m.x + 5, y: m.y + 2 });
    expect(t.preview()).toHaveLength(4);
    t.confirm();
    expect(w.pathAt(m.x + 5, m.y + 2)).toBe(Path.Pflaster);

    // nicht erlaubt → Hinweis mit Grund, ✗ verwirft
    t.select("wohnhaus");
    t.tap({ x: m.x + 5, y: m.y + 2 });
    expect(t.preview()[0]!.ok).toBe(false);
    expect(t.hint).toContain("Weg");
    t.cancel();
    expect(t.pending).toBe(false);

    // gleiches Werkzeug nochmal antippen legt es weg
    t.select("wohnhaus");
    expect(t.active).toBe(false);
  });
});
