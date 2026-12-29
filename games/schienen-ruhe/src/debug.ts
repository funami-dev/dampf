export interface DebugHooks {
  state(): Record<string, unknown>;
  /** Fahrzeit vorspulen (Sekunden) */
  vorspulen(sek: number): void;
  /** Tageszeit, Wetter, Jahreszeit fest einstellen (null = zufällig) */
  einstellen(e: {
    stunde?: number | null;
    wetter?: string | null;
    jahreszeit?: string | null;
  }): void;
  /** Kamera fest einstellen (Welt- oder Lok-Koordinaten), z. B. für Vorschaubilder */
  foto(
    von: [number, number, number] | null,
    nach?: [number, number, number],
    lokal?: boolean,
  ): void;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
