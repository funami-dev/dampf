import { hash } from "./strecke.ts";

/**
 * Tageszeit, Wetter und Jahreszeit (SR-AK-05/06/07). Alles hängt nur von Seed und Fahrzeit t
 * (Sekunden) ab und ist deshalb testbar.
 */

/** 24 Minuten = 1 Tag → 1 Minute = 1 Stunde */
export const TAG_S = 24 * 60;
export const JAHRESZEIT_S = 30 * 60;
const UEBERGANG_S = 40;

export type Jahreszeit = "fruehling" | "sommer" | "herbst" | "winter";
export const JAHRESZEITEN: readonly Jahreszeit[] = ["fruehling", "sommer", "herbst", "winter"];
export type Wetter =
  "sonnig" | "bewoelkt" | "nebel" | "niesel" | "regen" | "sturm" | "schnee" | "gewitter";
export const WETTER: readonly Wetter[] = [
  "sonnig",
  "bewoelkt",
  "nebel",
  "niesel",
  "regen",
  "sturm",
  "schnee",
  "gewitter",
];

/** Stärken je Wetter (0..1) */
export interface WetterWerte {
  wolken: number;
  regen: number;
  schnee: number;
  nebel: number;
  wind: number;
  /** Gewitter: ferner Donner und sanftes Aufhellen, keine grellen Blitze */
  donner: number;
}
export const WERTE: Record<Wetter, WetterWerte> = {
  sonnig: { wolken: 0.1, regen: 0, schnee: 0, nebel: 0, wind: 0.15, donner: 0 },
  bewoelkt: { wolken: 0.7, regen: 0, schnee: 0, nebel: 0.1, wind: 0.3, donner: 0 },
  nebel: { wolken: 0.6, regen: 0, schnee: 0, nebel: 1, wind: 0.05, donner: 0 },
  niesel: { wolken: 0.8, regen: 0.3, schnee: 0, nebel: 0.3, wind: 0.2, donner: 0 },
  regen: { wolken: 0.9, regen: 0.75, schnee: 0, nebel: 0.3, wind: 0.4, donner: 0 },
  sturm: { wolken: 1, regen: 0.9, schnee: 0, nebel: 0.25, wind: 1, donner: 0 },
  schnee: { wolken: 0.85, regen: 0, schnee: 0.8, nebel: 0.35, wind: 0.25, donner: 0 },
  gewitter: { wolken: 1, regen: 0.8, schnee: 0, nebel: 0.2, wind: 0.6, donner: 1 },
};

export function erlaubt(w: Wetter, j: Jahreszeit): boolean {
  if (w === "schnee") return j === "winter";
  if (w === "gewitter") return j === "sommer" || j === "fruehling";
  return true;
}

export interface Einstellung {
  /** null = zufällig */
  stunde: number | null;
  wetter: Wetter | null;
  jahreszeit: Jahreszeit | null;
}

export class Himmel {
  /** Startstunde (zufällig 6–20 Uhr) und Start-Jahreszeit (zufällig) */
  readonly startStunde: number;
  readonly startJahreszeit: number;
  private plan: { ab: number; w: Wetter }[] = [];

  constructor(readonly seed: number) {
    this.startStunde = 6 + Math.floor(hash(seed, 1, 21) * 15);
    this.startJahreszeit = Math.floor(hash(seed, 2, 22) * 4);
  }

  /** Uhrzeit in Stunden (0..24) */
  stunde(t: number, e?: Einstellung): number {
    if (e?.stunde != null) return e.stunde;
    return (this.startStunde + t / 60) % 24;
  }

  jahreszeitNr(t: number): number {
    return (this.startJahreszeit + Math.floor(t / JAHRESZEIT_S)) % 4;
  }
  jahreszeit(t: number, e?: Einstellung): Jahreszeit {
    return e?.jahreszeit ?? JAHRESZEITEN[this.jahreszeitNr(t)]!;
  }

  /** Dauer des k-ten Wetters: 3–6 Minuten */
  private dauer(k: number) {
    return 180 + Math.floor(hash(this.seed, k, 23) * 180);
  }

  /** Wetterplan: alle 3–6 Minuten ein neues Wetter, passend zur Jahreszeit */
  private planBis(t: number) {
    if (!this.plan.length) {
      const j = JAHRESZEITEN[this.jahreszeitNr(0)]!;
      this.plan.push({ ab: 0, w: j === "winter" ? "bewoelkt" : "sonnig" });
    }
    while (this.plan[this.plan.length - 1]!.ab <= t) {
      const k = this.plan.length;
      const letzt = this.plan[k - 1]!;
      const ab = letzt.ab + this.dauer(k - 1);
      // muss am Anfang und am Ende passen (z. B. Schnee nie bis in den Frühling)
      const j = JAHRESZEITEN[this.jahreszeitNr(ab)]!;
      const j2 = JAHRESZEITEN[this.jahreszeitNr(ab + this.dauer(k) + UEBERGANG_S)]!;
      let w: Wetter = letzt.w;
      for (let v = 0; w === letzt.w || !erlaubt(w, j) || !erlaubt(w, j2); v++) {
        // freundliches Wetter etwas häufiger
        const r = hash(this.seed, k * 17 + v, 24);
        w = r < 0.25 ? "sonnig" : r < 0.4 ? "bewoelkt" : WETTER[Math.floor(((r - 0.4) / 0.6) * 8)]!;
      }
      this.plan.push({ ab, w });
    }
  }

  /** Wetter zur Zeit t: aktuelles, vorheriges und Übergang 0..1 (1 = ganz aktuelles) */
  wetter(t: number, e?: Einstellung): { jetzt: Wetter; vorher: Wetter; mix: number } {
    if (e?.wetter) return { jetzt: e.wetter, vorher: e.wetter, mix: 1 };
    this.planBis(t);
    let k = this.plan.length - 1;
    while (this.plan[k]!.ab > t) k--;
    const jetzt = this.plan[k]!;
    const vorher = this.plan[k - 1] ?? jetzt;
    const mix = Math.min(1, (t - jetzt.ab) / UEBERGANG_S);
    const w = jetzt.w;
    const v = vorher.w;
    return { jetzt: w, vorher: v, mix: k === 0 ? 1 : mix };
  }

  /** gemischte Wetterwerte */
  werte(t: number, e?: Einstellung): WetterWerte {
    const { jetzt, vorher, mix } = this.wetter(t, e);
    const a = WERTE[vorher];
    const b = WERTE[jetzt];
    const m = (k: keyof WetterWerte) => a[k] + (b[k] - a[k]) * mix;
    return {
      wolken: m("wolken"),
      regen: m("regen"),
      schnee: m("schnee"),
      nebel: m("nebel"),
      wind: m("wind"),
      donner: m("donner"),
    };
  }
}

/** Sonnenhöhe −1..1 (sin der Elevation) aus Uhrzeit und Jahreszeit */
export function sonnenhoehe(stunde: number, j: Jahreszeit): number {
  // Tageslänge: Sommer 16 h, Winter 8 h
  const laenge = { fruehling: 12.5, sommer: 16, herbst: 11.5, winter: 8.5 }[j];
  const auf = 13 - laenge / 2;
  const max = { fruehling: 0.75, sommer: 0.92, herbst: 0.65, winter: 0.42 }[j];
  const phase = ((stunde - auf) / laenge) * Math.PI;
  if (stunde >= auf && stunde <= auf + laenge) return Math.sin(phase) * max;
  // nachts negativ, Tiefpunkt um Mitternacht
  const nacht = 24 - laenge;
  const u = ((stunde - (auf + laenge) + 24) % 24) / nacht;
  return -Math.sin(u * Math.PI) * 0.5;
}

/** Helligkeit 0 (Nacht) .. 1 (heller Tag), sanft um Sonnenauf- und -untergang */
export function tageslicht(stunde: number, j: Jahreszeit): number {
  const h = sonnenhoehe(stunde, j);
  return Math.max(0, Math.min(1, (h + 0.12) / 0.4));
}
