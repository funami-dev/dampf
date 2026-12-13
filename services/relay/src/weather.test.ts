import { beforeEach, describe, expect, it } from "vitest";
import { handleWeather, kindOf, resetWeatherMemory, WEATHER_CACHE_SECONDS } from "./weather.ts";

const reply = (code: number, t = 4.4) => ({
  ok: true,
  json: async () => ({ current: { weather_code: code, temperature_2m: t } }),
});

describe("WL-AK-81: echtes Wetter", () => {
  beforeEach(resetWeatherMemory);

  it("übersetzt Wettercodes", () => {
    expect([0, 1].map(kindOf)).toEqual(["sonne", "sonne"]);
    expect([2, 3, 45, 48].map(kindOf)).toEqual(["wolken", "wolken", "wolken", "wolken"]);
    expect([51, 55, 61, 65, 66, 80, 82, 95, 99].map(kindOf).every((k) => k === "regen")).toBe(true);
    expect([71, 73, 75, 77, 85, 86].map(kindOf).every((k) => k === "schnee")).toBe(true);
  });

  it("liefert Art und Temperatur, ohne Token", async () => {
    const asked: string[] = [];
    const r = await handleWeather(async (u) => {
      asked.push(u);
      return reply(63, 3.6);
    }, 1000);
    expect(r.status).toBe(200);
    expect(JSON.parse(r.body)).toEqual({ kind: "regen", tempC: 4, at: 1000 });
    expect(r.headers["Access-Control-Allow-Origin"]).toBe("*");
    expect(asked[0]).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/);
    expect(asked[0]).not.toMatch(/key|token/i);
  });

  it("merkt sich das Ergebnis 15 Minuten", async () => {
    let calls = 0;
    const get = async () => {
      calls++;
      return reply(calls === 1 ? 0 : 73);
    };
    await handleWeather(get, 0);
    const again = await handleWeather(get, (WEATHER_CACHE_SECONDS - 1) * 1000);
    expect(JSON.parse(again.body).kind).toBe("sonne");
    expect(calls).toBe(1);
    const later = await handleWeather(get, (WEATHER_CACHE_SECONDS + 1) * 1000);
    expect(JSON.parse(later.body).kind).toBe("schnee");
    expect(calls).toBe(2);
  });

  it("bei Fehlern Sonne", async () => {
    const bad = await handleWeather(async () => ({ ok: false, json: async () => ({}) }), 5);
    expect(JSON.parse(bad.body).kind).toBe("sonne");
    const broken = await handleWeather(async () => {
      throw new Error("offline");
    }, 6);
    expect(JSON.parse(broken.body)).toMatchObject({ kind: "sonne", tempC: null });
  });
});
