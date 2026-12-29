import { frageId, type Frage, type Stufe, type Thema } from "../logic/quiz.ts";
import type { MarioRoh } from "./mario.ts";

/** [Stufe, Frage, richtig, falsch, falsch, falsch, „Wusstest du?“] */
export type Roh = [Stufe, string, string, string, string, string, string];

export function allgemein(thema: Thema, liste: readonly Roh[]): Frage[] {
  return liste.map(([stufe, text, richtig, f1, f2, f3, info]) => ({
    id: frageId(text),
    thema,
    mario: false,
    stufe,
    text,
    richtig,
    falsch: [f1, f2, f3],
    info,
  }));
}

export function marioFragen(liste: readonly MarioRoh[], q1: string, q2: string): Frage[] {
  return liste.map(([stufe, bereich, text, richtig, f1, f2, f3, info]) => ({
    id: frageId(text),
    thema: bereich,
    mario: true,
    stufe,
    text,
    richtig,
    falsch: [f1, f2, f3],
    info,
    quelle: bereich === "film2" ? q2 : q1,
  }));
}
