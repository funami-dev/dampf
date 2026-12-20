/**
 * Lese- und Test-Schnittstelle für E2E-Tests. Nur aktiv mit ?e2e in der URL, damit der normale
 * Spielbetrieb keine Abkürzungen anbietet.
 */
export interface DebugHooks {
  ready(): boolean;
  state(): {
    minute: number;
    day: number;
    season: string;
    clock: string;
    speed: number;
    paused: boolean;
    level: number;
    zoom: number;
    center: { x: number; y: number };
  };
  /** Spielzeit vorspulen (Minuten) */
  skip(minutes: number): void;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
