import { describe, expect, it } from "vitest";
import { atBerlinHour, berlinHour, formatHour, lightFor, sunPosition } from "./sun.ts";

describe("HI-AK-24: Sonnenstand", () => {
  it("Mittag im Sommer: hoch im Süden", () => {
    const s = sunPosition(new Date("2026-06-21T11:30:00Z")); // 13:30 Sommerzeit
    expect(s.elevation).toBeGreaterThan(55);
    expect(s.elevation).toBeLessThan(64);
    expect(s.azimuth).toBeGreaterThan(150);
    expect(s.azimuth).toBeLessThan(215);
  });

  it("Morgens im Osten, abends im Westen", () => {
    expect(sunPosition(new Date("2026-06-21T05:00:00Z")).azimuth).toBeLessThan(110);
    expect(sunPosition(new Date("2026-06-21T18:00:00Z")).azimuth).toBeGreaterThan(260);
  });

  it("Nachts unter dem Horizont, Lichter an", () => {
    for (const iso of ["2026-06-21T23:00:00Z", "2026-12-21T21:00:00Z", "2026-12-22T03:00:00Z"]) {
      const s = sunPosition(new Date(iso));
      expect(s.elevation).toBeLessThan(-5);
      const l = lightFor(s);
      expect(l.lightsOn).toBe(true);
      expect(l.night).toBeGreaterThan(0.7);
    }
  });

  it("Fensterlichter nur bei Dämmerung/Nacht", () => {
    expect(lightFor({ azimuth: 180, elevation: 40 }).lightsOn).toBe(false);
    expect(lightFor({ azimuth: 180, elevation: 40 }).glow).toBe(0);
    expect(lightFor({ azimuth: 180, elevation: 40 }).night).toBe(0);
    expect(lightFor({ azimuth: 270, elevation: 3 }).lightsOn).toBe(false);
    expect(lightFor({ azimuth: 270, elevation: -3 }).lightsOn).toBe(true);
  });

  it("Tageszeit in deutscher Zeit", () => {
    const now = new Date("2026-12-19T09:15:00Z"); // 10:15 MEZ
    expect(berlinHour(now)).toBeCloseTo(10.25);
    expect(berlinHour(atBerlinHour(now, 22))).toBeCloseTo(22);
    expect(atBerlinHour(now, 22).toISOString()).toBe("2026-12-19T21:00:00.000Z");
    expect(berlinHour(new Date("2026-07-01T10:00:00Z"))).toBeCloseTo(12);
    expect(formatHour(22.5)).toBe("22:30");
    expect(formatHour(24)).toBe("00:00");
  });
});
