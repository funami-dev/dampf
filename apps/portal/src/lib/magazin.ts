import { formatDate } from "@dampf/game-kit";
import liste from "../../../../magazin/ausgaben.json";

/** Eine Ausgabe des Dampf-Magazins (Spec 005, magazin/ausgaben.json) */
export interface Ausgabe {
  nr: number;
  /** Erscheinungstag (Sonntag), JJJJ-MM-TT */
  datum: string;
  /** Titelgeschichte */
  titel: string;
  /** weitere Themen */
  themen: string[];
  seiten: number;
}

const nn = (nr: number) => String(nr).padStart(2, "0");
export const pdfUrl = (a: Pick<Ausgabe, "nr">) => `/magazin/dampf-${nn(a.nr)}.pdf`;
export const titelbildUrl = (a: Pick<Ausgabe, "nr">) => `/magazin/dampf-${nn(a.nr)}.jpg`;
export const datumText = (a: Pick<Ausgabe, "datum">) => formatDate(a.datum);

/** Alle Ausgaben, neueste zuerst (MAG-AK-08) */
export const neuesteZuerst = (alle: readonly Ausgabe[]) => [...alle].sort((a, b) => b.nr - a.nr);

export const getAusgaben = (): Ausgabe[] => neuesteZuerst(liste as Ausgabe[]);
