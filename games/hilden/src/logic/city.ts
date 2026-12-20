import type { Grid, Pt } from "./view.ts";
import type { StopRow } from "./stops.ts";

/** Ort zum Hinspringen (Menü „Orte“); mit `star` ein Wahrzeichen mit Info-Text. */
export interface Place {
  id: string;
  n: string;
  x: number;
  y: number;
  /** Kamera-Abstand beim Hinfliegen */
  h: number;
  star?: boolean;
  info?: string;
}

/** Beschriftung: s Straße (mit Winkel a und Rang p), p Park, e Schule, w Gewässer */
export interface Label {
  t: "s" | "p" | "e" | "w";
  n: string;
  x: number;
  y: number;
  a?: number;
  p?: number;
}

export interface Street {
  /** Länge in OSM (m) */
  len: number;
  /** davon im abgedeckten Gebiet (m) */
  lenIn: number;
  bbox: [number, number, number, number];
  mid: Pt;
}

export interface CityIndex {
  version: 1;
  center: Pt;
  grid: Grid;
  /** [i, j, Gebäude, Bytes] */
  tiles: [number, number, number, number][];
  buildings: number;
  boundary: Pt[];
  places: Place[];
  streets: Record<string, Street>;
  labels: Label[];
  /** Fußgängerüberwege: x, y, Richtung der Straße (Grad), „z“ Zebrastreifen / „d“ Ampel-Furt */
  crossings?: [number, number, number, string][];
  /** Bushaltestellen (Version 2.4), siehe logic/stops.ts */
  stops?: StopRow[];
  attribution: string;
}
