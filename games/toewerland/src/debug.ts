import type { Issue } from "./logic/news.ts";
import type { SliderId } from "./logic/balance.ts";
import type { Ledger } from "./logic/economy.ts";
import type { GuestState, GuestStats } from "./logic/guests.ts";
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
    tool: string | null;
    menuOpen: boolean;
    player: { name: string; mode: string; slot: number } | null;
    paths: number;
    houses: { kind: string; x: number; y: number }[];
    piers: { size: string; x: number; y: number }[];
    ships: { uid: number; type: string; status: string; trips: { dep: number; from: string }[] }[];
    /** Namen der Schiffe, die gerade auf der Karte zu sehen sind */
    visibleShips: string[];
    /** Stufe 0.19: welche Karte, Schiffe auf der Norddeich-Karte, Waren */
    view: "juist" | "norddeich";
    norddeichShips: string[];
    goods: { hall: boolean; stock: number; waiting: number; empty: boolean; demand: number };
    people: GuestStats;
    guests: {
      id: number;
      name: string;
      state: GuestState;
      house: number[] | null;
      mood: number;
      notes: Record<string, number>;
      bike: boolean;
    }[];
    bars: { id: string; value: number | null; trend: string }[];
    locals: {
      id: number;
      name: string;
      home: { x: number; y: number } | null;
      job: string | null;
      state: string;
      mood: number;
      badDays: number;
    }[];
    jobSlots: number;
    visibleLocals: { id: number; x: number; y: number }[];
    /** Inselzeitung: Anzahl Ausgaben im Archiv, neueste Ausgabe, Fenster offen */
    news: { issues: number; latest: Issue | null; open: boolean };
    houseMoods: { x: number; y: number; mood: number }[];
    /** IDs der Gäste, die gerade auf der Karte zu sehen sind */
    visibleGuests: number[];
    houseRooms: { x: number; y: number; rented: number }[];
    money: {
      cash: number;
      hasCash: boolean;
      prices: Record<SliderId, number>;
      factor: number;
      month: Ledger;
      reports: number[];
    };
    beach: {
      crossings: { x: number; y: number }[];
      sections: {
        tiles: { x: number; y: number }[];
        rental: { x: number; y: number } | null;
        guard: { x: number; y: number } | null;
        guests: number;
        baskets: number;
        rented: number;
      }[];
      factor: number;
    };
  };
  /** Bildschirm-Position (Körpermitte) einer sichtbaren Gast-Figur */
  guestClient(id: number): { x: number; y: number } | null;
  /** Bildschirmpunkt einer sichtbaren einheimischen Person */
  localClient(id: number): { x: number; y: number } | null;
  /** schlechte Tage einer Person setzen (für den Wegzug-Test) */
  setBadDays(id: number, days: number): void;
  /** Liegt eine Fahrt mit dieser Abfahrt ganz im Tide-Fenster? */
  enoughWater(uid: number, dep: number): boolean;
  /** freie Dünenkachel am Weg (für ein Haus), möglichst nah am Ort */
  duneSite(): { x: number; y: number } | null;
  /** freier Bauplatz am Weg nahe dem Ort */
  houseSite(): { x: number; y: number } | null;
  /** Bauplatz für den Flugplatz (legt einen Sandweg vor den Eingang), Eingangskachel */
  airfieldSite(): { x: number; y: number } | null;
  /** freies Wiesen-Rechteck (w × h) nahe dem Ort */
  freeLand(w: number, h: number): { x: number; y: number } | null;
  /** Ansicht auf Kachel setzen (Zoomstufe 0–2) */
  view(x: number, y: number, zoomIndex: number): void;
  /** Fensterposition einer Kachelmitte */
  tileToClient(x: number, y: number): { x: number; y: number };
  /** Wegart auf einer Kachel (0 = keiner) */
  pathAt(x: number, y: number): number;
  /** Stufe 0.19: Karte wechseln */
  norddeich(on: boolean): void;
  /** Bauplatz für die Güterhalle direkt am Anleger (vordere Ecke) */
  hallSite(): { x: number; y: number } | null;
  /** Spielzeit vorspulen (Minuten) */
  skip(minutes: number): void;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
