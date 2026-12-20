/** Spielzeit und Kalender (Spec Töwerland, Abschnitt „Zeit und Kalender“). */

export const MINUTES_PER_DAY = 1440;
/** Bei Tempo 1 dauert ein Spieltag 5 echte Minuten. */
export const REAL_MS_PER_DAY = 5 * 60 * 1000;
export const REAL_MS_PER_GAME_MINUTE = REAL_MS_PER_DAY / MINUTES_PER_DAY;
export const DAYS_PER_SEASON = 28;
export const DAYS_PER_WEEK = 7;
export const SEASONS = ["Frühling", "Sommer", "Herbst", "Winter"] as const;
export type Season = (typeof SEASONS)[number];
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length; // 112
export const SPEEDS = [0, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

/** Spieltag 1 entspricht für die Gezeiten fest dem 21. März 2027, 00:00 deutscher Zeit (MEZ). */
export const TIDE_EPOCH_MS = Date.UTC(2027, 2, 20, 23, 0, 0);
/** Ein neues Spiel beginnt um 06:00 Uhr. */
export const START_MINUTE = 6 * 60;

export interface CalendarInfo {
  /** Spieltag ab 1 */
  day: number;
  year: number;
  season: Season;
  /** Tag in der Jahreszeit (1–28) */
  dayOfSeason: number;
  /** Monat = Spielwoche, 1–16 im Jahr */
  month: number;
  hour: number;
  minute: number;
}

/** Kalenderangaben für die Spielminute (0 = Spieltag 1, 00:00). */
export function calendar(gameMinute: number): CalendarInfo {
  const m = Math.max(0, Math.floor(gameMinute));
  const dayIndex = Math.floor(m / MINUTES_PER_DAY);
  const inDay = m % MINUTES_PER_DAY;
  const dayOfYear = dayIndex % DAYS_PER_YEAR;
  return {
    day: dayIndex + 1,
    year: Math.floor(dayIndex / DAYS_PER_YEAR) + 1,
    season: SEASONS[Math.floor(dayOfYear / DAYS_PER_SEASON)]!,
    dayOfSeason: (dayOfYear % DAYS_PER_SEASON) + 1,
    month: Math.floor(dayOfYear / DAYS_PER_WEEK) + 1,
    hour: Math.floor(inDay / 60),
    minute: inDay % 60,
  };
}

/** Echte Zeit (ms, UTC) für die Gezeitenrechnung zur Spielminute. */
export function tideTime(gameMinute: number): number {
  return TIDE_EPOCH_MS + gameMinute * 60000;
}

/** Spielminuten, die in realMs echter Zeit beim Tempo speed vergehen. */
export function advance(realMs: number, speed: Speed): number {
  return (realMs / REAL_MS_PER_GAME_MINUTE) * speed;
}

export function formatClock(c: CalendarInfo): string {
  return `${String(c.hour).padStart(2, "0")}:${String(c.minute).padStart(2, "0")}`;
}
