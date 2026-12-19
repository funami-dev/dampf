import { describe, expect, it } from "vitest";
import {
  FAR,
  LIMITS,
  START_VIEW,
  cameraPos,
  clampView,
  footprint,
  hashToView,
  lerpView,
  roundView,
  selectTiles,
  tileKey,
  viewToHash,
  type Bounds,
  type Grid,
} from "./view.ts";

const B: Bounds = { minX: -3000, minY: -3000, maxX: 3000, maxY: 3000 };
const G: Grid = { x0: -2000, y0: -2000, size: 500, cols: 8, rows: 8 };
const ALL = new Set<string>();
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) ALL.add(tileKey(i, j));

describe("HI-AK-22: Kachel-Auswahl und Grenzen", () => {
  it("Blick senkrecht von oben wählt genau die Kacheln unter der Kamera", () => {
    const v = { x: 250, y: 250, h: 300, tilt: 0, rot: 0 };
    const picks = selectTiles(v, 1, 60, G, ALL);
    // 300 m Abstand, 60° Blickfeld (mit Rand) → etwa ±200 m um (250, 250): nur Kacheln um 0..500
    const keys = picks.map((p) => p.key).sort();
    expect(keys).toEqual(["4_4"]);
    expect(picks[0]!.lod).toBe(0);
  });

  it("Schräger Blick nach Norden: Kacheln vor der Kamera, ferne vereinfacht", () => {
    const v = { x: 0, y: 0, h: 900, tilt: 70, rot: 0 };
    const picks = selectTiles(v, 1.6, 50, G, ALL);
    const cam = cameraPos(v);
    expect(cam[1]).toBeLessThan(0); // Kamera steht südlich
    // nördliche Kacheln (j = 7) sind dabei, südlichste (hinter der Kamera) nicht
    expect(picks.some((p) => p.j === 7)).toBe(true);
    expect(picks.some((p) => p.j === 0)).toBe(false);
    expect(picks.some((p) => p.lod === 1)).toBe(true);
    expect(picks.some((p) => p.lod === 0)).toBe(true);
    // nach Entfernung sortiert
    for (let k = 1; k < picks.length; k++)
      expect(picks[k]!.dist).toBeGreaterThanOrEqual(picks[k - 1]!.dist);
  });

  it("Nur vorhandene Kacheln", () => {
    const v = { x: 250, y: 250, h: 300, tilt: 0, rot: 0 };
    expect(selectTiles(v, 1, 60, G, new Set(["0_0"]))).toEqual([]);
  });

  it("Bodenfläche reicht nie weiter als FAR", () => {
    const v = { x: 0, y: 0, h: 2000, tilt: 72, rot: 45 };
    const cam = cameraPos(v);
    for (const [x, y] of footprint(v, 2, 60))
      expect(Math.hypot(x - cam[0], y - cam[1])).toBeLessThanOrEqual(FAR + 1);
  });

  it("Kamera-Grenzen", () => {
    const v = clampView({ x: 9999, y: -9999, h: 1, tilt: 120, rot: -90 }, B);
    expect(v).toEqual({ x: 3000, y: -3000, h: LIMITS.minH, tilt: LIMITS.maxTilt, rot: 270 });
    expect(clampView({ ...START_VIEW, h: 1e6 }, B).h).toBe(LIMITS.maxH);
  });
});

describe("HI-AK-23: Link-Format", () => {
  it("Ansicht → Link → Ansicht", () => {
    const v = { x: 123.4, y: -456.7, h: 789.2, tilt: 45.26, rot: 359.96 };
    const back = hashToView(viewToHash(v), B);
    expect(back).toEqual(roundView(v));
    expect(viewToHash(back!)).toBe(viewToHash(v));
    expect(viewToHash({ x: 1, y: 2, h: 300, tilt: 40, rot: 90 })).toBe("#1,2,300,40,90");
    // keine Gleitkomma-Reste (353.2 statt 353.20000000000005), auch bei negativer Drehung
    expect(viewToHash({ x: 0, y: 0, h: 300, tilt: 40, rot: -6.8 })).toBe("#0,0,300,40,353.2");
  });

  it("Kaputte Angaben → keine Ansicht (Startansicht)", () => {
    for (const h of ["", "#", "#1,2,3", "#a,b,c,d,e", "#1,2,3,4,5,6", "#1,,3,4,5", "#NaN,1,1,1,1"])
      expect(hashToView(h, B)).toBeNull();
  });

  it("Werte außerhalb werden begrenzt", () => {
    expect(hashToView("#99999,0,5,10,370", B)).toEqual({
      x: 3000,
      y: 0,
      h: LIMITS.minH,
      tilt: 10,
      rot: 10,
    });
  });

  it("Flug: Anfang und Ende stimmen, Drehung auf kurzem Weg", () => {
    const a = { x: 0, y: 0, h: 500, tilt: 40, rot: 350 };
    const b = { x: 1000, y: 0, h: 300, tilt: 50, rot: 10 };
    expect(lerpView(a, b, 0)).toEqual(a);
    const end = lerpView(a, b, 1);
    expect(end.x).toBeCloseTo(1000);
    expect(end.h).toBeCloseTo(300);
    expect(end.rot).toBeCloseTo(10);
    const mid = lerpView(a, b, 0.5);
    expect(mid.rot === 0 || mid.rot > 359 || mid.rot < 1).toBe(true);
  });
});
