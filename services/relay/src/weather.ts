/**
 * Echtes Wetter für „Die Gestrandeten“ (Spec: specs/games/waldlager.md, „Echtes Wetter“,
 * WL-AK-81, Feedback fb_adja9ttr). Ein fester Ort in Deutschland (Standard: Flughafen
 * Düsseldorf, wie bei den Flügen; per Worker-Variablen WEATHER_LAT/WEATHER_LON änderbar).
 * Quelle: Open-Meteo, ohne Schlüssel. Der Standort der Spieler wird nicht benutzt.
 */
import { DUS } from "./flights.ts";

export const WEATHER_PATH = "/weather";
export const WEATHER_CACHE_SECONDS = 15 * 60;
export type WeatherKind = "sonne" | "wolken" | "regen" | "schnee";
export interface WeatherReply {
  kind: WeatherKind;
  /** Temperatur in °C (gerundet) oder null */
  tempC: number | null;
  at: number;
}

export const weatherUrl = (lat = DUS.lat, lon = DUS.lon) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code,temperature_2m`;

/** WMO-Wettercode → Art: Nebel zählt als Wolken, Niesel und Gewitter als Regen */
export function kindOf(code: number): WeatherKind {
  if (code <= 1) return "sonne";
  if (code <= 3 || code === 45 || code === 48) return "wolken";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "schnee";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "regen";
  return "wolken";
}

type Get = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

let memory: { at: number; reply: WeatherReply } | null = null;
export const resetWeatherMemory = () => {
  memory = null;
};

/** GET /weather: merkt sich das Ergebnis 15 Minuten; bei Fehlern Sonne */
export async function handleWeather(
  fetcher: Get,
  now = Date.now(),
  where?: { lat?: number; lon?: number },
): Promise<{ status: number; body: string; headers: Record<string, string> }> {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": `public, max-age=${WEATHER_CACHE_SECONDS}`,
  };
  if (memory && now - memory.at < WEATHER_CACHE_SECONDS * 1000)
    return { status: 200, body: JSON.stringify(memory.reply), headers };
  try {
    const res = await fetcher(weatherUrl(where?.lat, where?.lon));
    if (!res.ok) throw new Error("upstream");
    const d = (await res.json()) as {
      current?: { weather_code?: unknown; temperature_2m?: unknown };
    };
    const code = d.current?.weather_code;
    if (typeof code !== "number") throw new Error("format");
    const t = d.current?.temperature_2m;
    const reply: WeatherReply = {
      kind: kindOf(code),
      tempC: typeof t === "number" ? Math.round(t) : null,
      at: now,
    };
    memory = { at: now, reply };
    return { status: 200, body: JSON.stringify(reply), headers };
  } catch {
    const reply: WeatherReply = { kind: "sonne", tempC: null, at: now };
    return {
      status: 200,
      body: JSON.stringify(reply),
      headers: { ...headers, "Cache-Control": "public, max-age=60" },
    };
  }
}
