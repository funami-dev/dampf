import { describe, expect, it } from "vitest";
import { mergeStops, stopMarkers, type StopRow } from "./stops.ts";

const rows: StopRow[] = [
  [0, 0, "Stadtpark", 0, 3, 270],
  [0, 20, "Stadtpark", null, null, null],
  [500, 0, "Hilden Süd S", 500, 3, 270],
];

describe("HI-AK-42: Haltestellen zusammenführen", () => {
  it("O3-Haltestelle mit gleichem Namen in 40 m wird kein eigenes Schild", () => {
    const m = mergeStops(rows, [
      ["Stadtpark", 10, 10],
      ["Süd S", 520, 0],
      ["Kirche", 900, 0],
    ]);
    expect(m).toHaveLength(4);
    expect(m.filter((s) => s.o3).map((s) => s.name)).toEqual([
      "Stadtpark",
      "Stadtpark",
      "Hilden Süd S",
      "Kirche",
    ]);
    expect(m[0]!.shelter).toEqual({ x: 0, y: 3, deg: 270 });
    expect(m[3]!.shelter).toBeNull();
  });

  it("zu weit weg oder anderer Name: eigenes Schild", () => {
    const m = mergeStops(rows, [["Stadtpark", 200, 0]]);
    expect(m).toHaveLength(4);
    expect(m.filter((s) => s.o3)).toHaveLength(1);
  });

  it("Markierungen bündeln beide Straßenseiten", () => {
    const k = stopMarkers(mergeStops(rows, [["Stadtpark", 0, 10]]));
    expect(k).toHaveLength(2);
    expect(k[0]).toEqual({ x: 0, y: 10, name: "Stadtpark", o3: true });
    expect(k[1]!.name).toBe("Hilden Süd S");
  });
});
