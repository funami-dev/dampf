import type { View } from "./logic/view.ts";

export interface HildenState {
  ready: boolean;
  view: View;
  hash: string;
  /** gezeichnete Kacheln und Gebäude */
  tiles: number;
  buildings: number;
  loading: number;
  paused: boolean;
  overlay: string | null;
  info: string | null;
  hour: number;
  realTime: boolean;
  night: number;
  lightsOn: boolean;
  sunElevation: number;
  labels: string[];
  flying: boolean;
  mode: "oben" | "zu-fuss";
  walker: { x: number; y: number; dir: number; pitch: number } | null;
  shoulder: boolean;
  figureVisible: boolean;
  /** Kamerahöhe (m) */
  camY: number;
  /** Abstand zur nächsten Wand zu Fuß (bis 5 m) */
  wallDist: number | null;
  inside: boolean;
  /** Kamera fährt gerade hinunter / Startpunkt wird gesucht */
  transition: boolean;
  /** gezeichnete Gehweg-/Markierungsdreiecke und sichtbarer Kleinkram (Version 2.2) */
  detail: { sidewalks: number; marks: number; props: number };
  /** fahrende O3-Busse, Fahrplan veraltet, sichtbare Haltestellen-Schilder (Version 2.3) */
  buses: number;
  busOutdated: boolean | null;
  stopSigns: number;
  /** H-Markierungen von oben, gezeichnete Wartehäuschen (Version 2.4) */
  stopMarkers: number;
  shelters: number;
}

export interface DebugHooks {
  state(): HildenState;
  /** Bildschirm-Position (CSS-Pixel) eines Orts aus dem Menü „Orte“ */
  placeScreen(id: string): [number, number] | null;
  /** Ort in Metern (x Ost, y Nord) */
  place(id: string): [number, number] | null;
  setView(v: View): void;
  /** Zu Fuß: zur nächsten Wand drehen, gibt deren Abstand zurück */
  faceWall(): number | null;
  /** Zu Fuß bei (x, y) beginnen (nächster freier Punkt auf einer Straße) */
  walkTo(x: number, y: number, dir: number): void;
  /** Uhrzeit für die Busse vorgeben (ISO-Zeit, null = echte Zeit) */
  setBusTime(iso: string | null): void;
  /** Bildschirmpunkt des i-ten Busses */
  busPoint(i: number): [number, number] | null;
  /** O3-Haltestellen: Name, x, y */
  stops(): [string, number, number][];
  /** Bildschirmpunkt (CSS-Pixel) der i-ten H-Markierung */
  markerPoint(i: number): [number, number] | null;
  /** Haltestellen mit Wartehäuschen: x, y */
  shelterStops(): [number, number][];
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
