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
}

export interface DebugHooks {
  state(): HildenState;
  /** Bildschirm-Position (CSS-Pixel) eines Orts aus dem Menü „Orte“ */
  placeScreen(id: string): [number, number] | null;
  /** Ort in Metern (x Ost, y Nord) */
  place(id: string): [number, number] | null;
  setView(v: View): void;
}

declare global {
  interface Window {
    __dampf?: DebugHooks;
  }
}

export const debugEnabled = new URLSearchParams(location.search).has("e2e");
