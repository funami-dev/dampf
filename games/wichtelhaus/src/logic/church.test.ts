import { describe, expect, it } from "vitest";
import { BELL_AT, DAY, bellRings } from "./wichtel.ts";

describe("WH-AK-35: Kirchenglocke", () => {
  it("läutet einmal je Spieltag zur Mittagszeit", () => {
    let rings = 0;
    for (let t = 0; t < 3 * DAY; t += 0.1) if (bellRings(t, t + 0.1)) rings++;
    expect(rings).toBe(3);
    const at = 2 * DAY + BELL_AT * DAY;
    expect(bellRings(at - 0.05, at + 0.05)).toBe(true);
    expect(bellRings(at + 0.05, at + 1)).toBe(false);
    // Zeitsprünge rückwärts oder über einen halben Tag läuten nicht
    expect(bellRings(at + 1, at - 1)).toBe(false);
    expect(bellRings(at - DAY * 0.6, at + 1)).toBe(false);
  });
});
