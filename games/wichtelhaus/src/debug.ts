/** Test-Schnittstelle, nur mit ?e2e in der URL */
export interface DebugHooks {
  state(): Record<string, unknown>;
  /** Spielzeit um s Sekunden weiterlaufen lassen */
  advance(s: number): void;
  setNeeds(n: Partial<Record<"hunger" | "energy" | "fun" | "clean", number>>): void;
  /** Freundschaft setzen (z. B. Dachboden öffnen, WH-AK-29) */
  setFriendship(n: number): void;
  /** Flugdaten vorgeben (WH-AK-20) */
  setFlights(r: unknown): void;
  planePoint(i: number): { x: number; y: number } | null;
  /** Antwort der Flugtafel vorgeben (null = keine Verbindung, WH-AK-30) */
  setBoard(r: unknown): void;
  /** Bildschirmpunkt des Computers auf dem Dachboden (WH-AK-30) */
  deskPoint(): { x: number; y: number } | null;
  doorPoint(): { x: number; y: number } | null;
  /** Bildschirmpunkt des Klingelknopfs (WH-AK-42) */
  bellPoint(): { x: number; y: number } | null;
  /** Bildschirmpunkt in einem Raum (zum Antippen, WH-AK-25) */
  roomPoint(r: string): { x: number; y: number } | null;
  /** Bildschirmpunkt des Lichtschalters eines Raums (WH-AK-25) */
  switchPoint(r: string): { x: number; y: number } | null;
  /** Tageszeit setzen (Anteil am Tag, z. B. kurz vor einer Mahlzeit, WH-AK-34) */
  setTime(frac: number): void;
  /** Flugzeugbuch bis auf eine Sorte füllen und die letzte „sehen“ (WH-AK-44) */
  fillPlaneBook(): void;
  /** Vorräte setzen (WH-AK-34) */
  setFood(f: Record<string, number>): void;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
