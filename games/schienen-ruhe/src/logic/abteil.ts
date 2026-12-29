import type { Jahreszeit, Wetter } from "./himmel.ts";
import type { Landschaft } from "./welt.ts";

/** Innenraum und Führerstand (SR-AK-09/13): kleine Handgriffe ohne Aufgabe. */

export type Ding =
  | "tee"
  | "ofen"
  | "pflanze"
  | "lampe"
  | "fenster"
  | "decke"
  | "platte"
  | "buch"
  | "kohle"
  | "pfeife";
export const SALON_DINGE: readonly Ding[] = [
  "tee",
  "ofen",
  "pflanze",
  "lampe",
  "fenster",
  "decke",
  "platte",
  "buch",
];
export const LOK_DINGE: readonly Ding[] = ["kohle", "pfeife"];
export const DING_NAME: Record<Ding, string> = {
  tee: "Tee kochen",
  ofen: "Holz nachlegen",
  pflanze: "Pflanze gießen",
  lampe: "Lampe",
  fenster: "Fenster",
  decke: "Decke",
  platte: "Plattenspieler",
  buch: "Buch",
  kohle: "Kohle nachlegen",
  pfeife: "Pfeife ziehen",
};

export type TeePhase = "aus" | "kocht" | "pfeift" | "fertig";
export const TEE_KOCHEN_S = 20;
const TEE_PFEIFEN_S = 3;
const TEE_TASSE_S = 90;

export interface Abteil {
  tee: TeePhase;
  teeSeit: number;
  /** Ofenglut 0..1 */
  ofen: number;
  /** Pflanze: Wasser 0..1 */
  pflanze: number;
  lampe: boolean;
  fenster: boolean;
  decke: boolean;
  platte: boolean;
  buch: string | null;
  /** Lokfeuer 0..1 */
  feuer: number;
  /** dunkle Rauchfahne nach dem Nachlegen (Sekunden übrig) */
  rauch: number;
  pfiffe: number;
  pfeifeBis: number;
}

export function neuesAbteil(): Abteil {
  return {
    tee: "aus",
    teeSeit: 0,
    ofen: 0.5,
    pflanze: 0.6,
    lampe: false,
    fenster: false,
    decke: false,
    platte: false,
    buch: null,
    feuer: 0.7,
    rauch: 0,
    pfiffe: 0,
    pfeifeBis: 0,
  };
}

export interface Umgebung {
  t: number;
  landschaft: Landschaft;
  wetter: Wetter;
  jahreszeit: Jahreszeit;
  stunde: number;
}

/** Benutzt ein Ding; gibt zurück, ob sich etwas geändert hat. */
export function benutzen(a: Abteil, d: Ding, u: Umgebung): boolean {
  switch (d) {
    case "tee":
      if (a.tee === "kocht" || a.tee === "pfeift") return false;
      a.tee = "kocht";
      a.teeSeit = u.t;
      return true;
    case "ofen":
      a.ofen = 1;
      return true;
    case "pflanze":
      a.pflanze = 1;
      return true;
    case "lampe":
      a.lampe = !a.lampe;
      return true;
    case "fenster":
      a.fenster = !a.fenster;
      return true;
    case "decke":
      a.decke = !a.decke;
      return true;
    case "platte":
      a.platte = !a.platte;
      return true;
    case "buch":
      a.buch = a.buch ? null : beobachtung(u);
      return true;
    case "kohle":
      a.feuer = 1;
      a.rauch = 6;
      return true;
    case "pfeife":
      a.pfiffe++;
      a.pfeifeBis = u.t + 2.2;
      return true;
  }
}

/** Zeit vergeht (dt in Sekunden) */
export function schritt(a: Abteil, t: number, dt: number) {
  if (a.tee === "kocht" && t - a.teeSeit >= TEE_KOCHEN_S) a.tee = "pfeift";
  if (a.tee === "pfeift" && t - a.teeSeit >= TEE_KOCHEN_S + TEE_PFEIFEN_S) a.tee = "fertig";
  if (a.tee === "fertig" && t - a.teeSeit >= TEE_KOCHEN_S + TEE_PFEIFEN_S + TEE_TASSE_S)
    a.tee = "aus";
  a.ofen = Math.max(0.2, a.ofen - dt / 600);
  a.pflanze = Math.max(0.2, a.pflanze - dt / 900);
  a.feuer = Math.max(0.5, a.feuer - dt / 300);
  a.rauch = Math.max(0, a.rauch - dt);
}

const LAND_TEXT: Record<Landschaft, string[]> = {
  wiese: ["Draußen ziehen Wiesen vorbei.", "Am Rand grasen Schafe."],
  wald: ["Der Zug fährt durch einen Wald.", "Zwischen den Stämmen fällt Licht."],
  felder: ["Felder bis zum Horizont.", "Heuballen liegen auf dem Feld."],
  huegel: ["Die Strecke schlängelt sich durch Hügel.", "In der Ferne liegen Berge."],
  see: ["Ein See glitzert neben den Gleisen.", "Das Wasser liegt still."],
  kueste: ["Das Meer ist ganz nah.", "Ein Leuchtturm steht an der Küste."],
  dorf: ["Ein kleines Dorf zieht vorbei.", "Der Bahnhof ist leer und still."],
};
const WETTER_TEXT: Record<Wetter, string> = {
  sonnig: "Die Sonne scheint.",
  bewoelkt: "Wolken ziehen langsam.",
  nebel: "Nebel liegt über dem Land.",
  niesel: "Es nieselt leise.",
  regen: "Regen trommelt aufs Dach.",
  sturm: "Draußen stürmt es.",
  schnee: "Es schneit.",
  gewitter: "In der Ferne grollt ein Gewitter.",
};

/** kurze, ruhige Beobachtung für das Buch */
export function beobachtung(u: Umgebung): string {
  const l = LAND_TEXT[u.landschaft];
  const satz = l[Math.floor(u.t / 7) % l.length]!;
  const zeit =
    u.stunde < 5 || u.stunde >= 22
      ? "Es ist Nacht."
      : u.stunde < 9
        ? "Es ist früh am Morgen."
        : u.stunde >= 18
          ? "Es wird Abend."
          : "";
  return [satz, WETTER_TEXT[u.wetter], zeit].filter(Boolean).join(" ");
}
