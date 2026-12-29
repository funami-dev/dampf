import type { Frage } from "../logic/quiz.ts";
import { tiere, natur, koerper, weltall, deutschland, welt } from "./allgemein1.ts";
import { sport, essen, sprache, rechnen } from "./allgemein2.ts";
import { musik, geschichten, flugzeuge, minecraft } from "./allgemein3.ts";
import { allgemein, marioFragen } from "./bauen.ts";
import { mario, QUELLE_FILM1, QUELLE_FILM2 } from "./mario.ts";

/** Der ganze Fragenkatalog (QM-AK-05/11/12). */
export const KATALOG: readonly Frage[] = [
  ...allgemein("tiere", tiere),
  ...allgemein("natur", natur),
  ...allgemein("koerper", koerper),
  ...allgemein("weltall", weltall),
  ...allgemein("deutschland", deutschland),
  ...allgemein("welt", welt),
  ...allgemein("sport", sport),
  ...allgemein("essen", essen),
  ...allgemein("sprache", sprache),
  ...allgemein("rechnen", rechnen),
  ...allgemein("musik", musik),
  ...allgemein("geschichten", geschichten),
  ...allgemein("flugzeuge", flugzeuge),
  ...allgemein("minecraft", minecraft),
  ...marioFragen(mario, QUELLE_FILM1, QUELLE_FILM2),
];

export const THEMA_NAME: Record<string, string> = {
  tiere: "🐾 Tiere",
  natur: "🌳 Natur und Wetter",
  koerper: "🫀 Körper und gesunde Ernährung",
  weltall: "🚀 Weltall",
  deutschland: "🇩🇪 Deutschland",
  welt: "🌍 Welt",
  sport: "⚽ Sport und Spiel",
  essen: "🍎 Essen und Trinken",
  sprache: "🔤 Sprache und Wörter",
  rechnen: "🔢 Rechnen und Formen",
  musik: "🎵 Musik und Kunst",
  geschichten: "📚 Geschichten und Erfindungen",
  flugzeuge: "✈️ Flugzeuge",
  minecraft: "⛏️ Minecraft",
  figuren: "🍄 Mario: Figuren",
  orte: "🍄 Mario: Orte",
  handlung: "🍄 Mario: Film",
  kraefte: "🍄 Mario: Kräfte",
  film2: "🍄 Mario: Galaxy-Film",
};
