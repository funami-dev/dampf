import type { FireworkStyle } from "./logic/fireworks.ts";

export interface DebugHooks {
  state(): Record<string, unknown>;
  /** Figur versetzen (Kachel-Koordinaten) */
  /** Netz-Abriss nachstellen (WL-AK-60) */
  dropNet: () => void;
  teleport(x: number, y: number, fx?: number, fy?: number): void;
  /** Stehfeld neben der Hütte bzw. einem Apfelbaum mit Äpfeln: [x, y, Stehfeld x, y] */
  /** ein umgeknickter Baum der Absturz-Schneise: [x, y] */
  fallenTree(): [number, number] | null;
  hutSpot(): [number, number, number, number] | null;
  /** freies Feld neben der Hügelhöhle: [x, y, Stehfeld x, y] (WL-AK-64) */
  burrowSpot(): [number, number, number, number] | null;
  /** freies Feld direkt neben Ebenezer (WL-AK-99) */
  ebenezerSpot(): [number, number] | null;
  /** Antwort der Flugtafel vorgeben (null = keine Verbindung, WL-AK-97) */
  board(reply: import("./ui/board.ts").BoardReply | null): void;
  /** freies Feld an einem Glühwürmchen-Schwarm (WL-AK-73) */
  swarmSpot(): [number, number] | null;
  /** Stehfeld neben einem Weihnachtsbaum mit Geschenken (WL-AK-77) */
  xmasSpot(): [number, number, number, number] | null;
  /** Feld, auf dem „Schnee nehmen“ die Aktion ist (WL-AK-85) */
  snowSpot(): [number, number] | null;
  /** Stehfeld neben einer Palme mit Kokosnüssen (WL-AK-91) */
  palmSpot(): [number, number, number, number] | null;
  /** Feld neben der Schatztruhe bzw. Mitte des Steinkreises (WL-AK-80) */
  castleSpot(): [number, number] | null;
  stoneSpot(): [number, number] | null;
  lighthouseSpot(): [number, number] | null;
  relicSpot(): [number, number, number, number] | null;
  /** Feuerwerk mit festem Stil zünden (Test-Hilfe, WL-AK-67) */
  firework(style: FireworkStyle, dx?: number, dy?: number, delay?: number): void;
  appleSpot(): [number, number, number, number] | null;
  /** Fallschirm-Landung sofort beenden (Test-Hilfe) */
  finishLanding(): void;
  /** Regenbogenspur auf ein Feld legen (Test-Hilfe, WL-AK-37) */
  markTrail(x: number, y: number): void;
  /** Feld-Infos (für Tests) */
  cell(x: number, y: number): { terrain: number; free: boolean; tree: number };
  /** Ufer-Feld mit Flusswasser daneben: [x, y, Blickrichtung fx, fy] */
  riverSpot(): [number, number, number, number] | null;
  lakeSpot(): [number, number, number, number] | null;
  fishSpot(): [number, number, number, number] | null;
  /** Ufer-Feld mit Blick auf See/Fluss bzw. Meer: [x, y, fx, fy] (WL-AK-102) */
  waterSpot(kind: "fresh" | "sea"): [number, number, number, number] | null;
  /** Feld zwischen zwei Bäumen, Blick in die Lücke: [x, y, fx, fy] (WL-AK-103) */
  hammockSpot(): [number, number, number, number] | null;
  /** Inventar setzen (Holz, Beeren, Fische) */
  give(items: Partial<Record<string, number>>): void;
  /** Stehfeld neben einem fütterbaren Tier: [x, y, Blick fx, fy] (WL-AK-119) */
  friendSpot(): [number, number, number, number] | null;
  /** Chance auf einen Tierfreund setzen (Test-Hilfe, WL-AK-119) */
  setFriendChance(c: number): void;
  /** nächstes sichtbares, noch nicht entdecktes Tier: [x, y, Art] */
  nearestAnimal(): [number, number, string] | null;
  /** Weltzeit setzen (Sekunden, 600 = ein Tag) */
  setTime(total: number): void;
  /** Wetter vorgeben (WL-AK-81) */
  setWeather(kind: string): void;
  /** Leisten setzen */
  /** Geschenk vom Schlitten (WL-AK-117): [Zeit, x, y, Stehfeld x, y] der nächsten Fahrt */
  nextSantaGift(): [number, number, number, number, number] | null;
  /** Hardcore (WL-AK-114): Restzeit des Countdowns setzen */
  setDoomLeft(sec: number): void;
  setNeeds(n: {
    hunger?: number;
    thirst?: number;
    rest?: number;
    fitness?: number;
    warmth?: number;
  }): void;
  /** nächster stehender Baum mit freiem Feld daneben: [Baum x, y, Stehfeld x, y] */
  nearestTree(): [number, number, number, number] | null;
  /** nächster Strauch mit Beeren und freiem Feld daneben: [Stehfeld x, y] */
  nearestBush(): [number, number] | null;
  /** freies, ebenes Feld zum Bauen: [Stehfeld x, y, Blickrichtung fx, fy] */
  buildSpot(): [number, number, number, number] | null;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
