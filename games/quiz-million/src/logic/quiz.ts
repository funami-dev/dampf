/**
 * Spiellogik Quiz-Million (Spec specs/games/quiz-million.md): Gewinnleiter, Sicherheitsstufen,
 * Joker, Publikums-Verteilung und Fragenauswahl. Reines TypeScript ohne DOM, testbar.
 */

export type Thema =
  | "tiere"
  | "natur"
  | "koerper"
  | "weltall"
  | "deutschland"
  | "welt"
  | "sport"
  | "essen"
  | "sprache"
  | "rechnen"
  | "musik"
  | "geschichten"
  | "flugzeuge"
  | "minecraft";
export type MarioBereich = "figuren" | "orte" | "handlung" | "kraefte" | "film2";
export type Stufe = 1 | 2 | 3 | 4 | 5;

export const THEMEN: readonly Thema[] = [
  "tiere",
  "natur",
  "koerper",
  "weltall",
  "deutschland",
  "welt",
  "sport",
  "essen",
  "sprache",
  "rechnen",
  "musik",
  "geschichten",
  "flugzeuge",
  "minecraft",
];
export const MARIO_BEREICHE: readonly MarioBereich[] = [
  "figuren",
  "orte",
  "handlung",
  "kraefte",
  "film2",
];

export interface Frage {
  id: string;
  thema: Thema | MarioBereich;
  mario: boolean;
  stufe: Stufe;
  text: string;
  richtig: string;
  falsch: readonly [string, string, string];
  /** „Wusstest du?“-Satz */
  info: string;
  quelle?: string;
}

// --- Gewinnleiter (QM-AK-01/02) --------------------------------------------------------

export const BETRAEGE = [
  50, 100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 500000, 1000000,
] as const;
/** Sicherheitsstufen: Nummer der Frage (1-basiert) */
export const SICHERHEIT = [5, 10] as const;

export type EndArt = "falsch" | "aus" | "million";

/** Gewinn bei Spielende; `richtig` = Zahl der richtig beantworteten Fragen. */
export function gewinn(richtig: number, art: EndArt): number {
  if (art === "million" || richtig >= BETRAEGE.length) return BETRAEGE[BETRAEGE.length - 1]!;
  if (art === "aus") return richtig === 0 ? 0 : BETRAEGE[richtig - 1]!;
  let sicher = 0;
  for (const s of SICHERHEIT) if (richtig >= s) sicher = BETRAEGE[s - 1]!;
  return sicher;
}

/** Stufe der n-ten Frage (1-basiert): 1–3 → 1, 4–6 → 2, … */
export const stufeVon = (nr: number): Stufe => Math.min(5, Math.ceil(nr / 3)) as Stufe;

export const euro = (n: number) => `${n.toLocaleString("de-DE")} €`;

// --- Zufall --------------------------------------------------------------------------

export type Rng = () => number;
/** kleiner, deterministischer Zufallsgenerator (mulberry32) */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export function shuffle<T>(arr: readonly T[], r: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

// --- Antworten mischen (QM-AK-07) -------------------------------------------------------

export interface Gestellt {
  frage: Frage;
  antworten: string[];
  richtigIdx: number;
}
export function mischen(frage: Frage, r: Rng): Gestellt {
  const antworten = shuffle([frage.richtig, ...frage.falsch], r);
  return { frage, antworten, richtigIdx: antworten.indexOf(frage.richtig) };
}

// --- Joker (QM-AK-03/04) ----------------------------------------------------------------

/** 50:50: Indizes der zwei Antworten, die verschwinden (nie die richtige). */
export function fuenfzig(richtigIdx: number, r: Rng): number[] {
  const falsch = [0, 1, 2, 3].filter((i) => i !== richtigIdx);
  return shuffle(falsch, r)
    .slice(0, 2)
    .sort((a, b) => a - b);
}

/**
 * Gespieltes Publikum: Prozente je Antwort (4 Werte, ganze Zahlen, Summe 100); entfernte
 * Antworten bekommen 0. Bei leichten Fragen liegt die richtige klar vorn, ab Frage 11 kann
 * das Publikum in etwa 1 von 5 Fällen danebenliegen.
 */
export function publikum(
  richtigIdx: number,
  entfernt: readonly number[],
  nr: number,
  r: Rng,
): number[] {
  const offen = [0, 1, 2, 3].filter((i) => !entfernt.includes(i));
  const stufe = stufeVon(nr);
  let [lo, hi] = stufe <= 2 ? [60, 85] : stufe === 3 ? [45, 70] : [35, 55];
  lo = Math.max(lo, Math.floor(100 / offen.length) + 1);
  hi = Math.max(hi, lo);
  const irrt = nr >= 11 && r() < 0.2;
  const falsche = offen.filter((i) => i !== richtigIdx);
  const vorn = irrt ? falsche[int(r, 0, falsche.length - 1)]! : richtigIdx;
  const L = int(r, lo, hi);
  const rest = offen.filter((i) => i !== vorn);
  const out = [0, 0, 0, 0];
  out[vorn] = L;
  const verteile = (): number[] => {
    const w = rest.map(() => 0.2 + r());
    const sum = w.reduce((a, b) => a + b, 0);
    const s = w.map((x) => Math.floor(((100 - L) * x) / sum));
    s[0]! += 100 - L - s.reduce((a, b) => a + b, 0);
    return s;
  };
  let s = verteile();
  for (let k = 0; k < 30 && Math.max(...s) >= L; k++) s = verteile();
  if (Math.max(...s) >= L) {
    const each = Math.floor((100 - L) / rest.length);
    s = rest.map(() => each);
    s[0]! += 100 - L - each * rest.length;
  }
  rest.forEach((i, k) => (out[i] = s[k]!));
  return out;
}

// --- Fragenauswahl (QM-AK-06/13) --------------------------------------------------------

export type Modus = "mischung" | "allgemein" | "mario";
/** In der Mischung: so viele der 15 Fragen sind Mario-Fragen (etwa jede vierte). */
export const MARIO_IN_MISCHUNG = 4;

/**
 * Wählt 15 Fragen für ein Spiel. `gesehen` = zuletzt gestellte Fragen (IDs); sie kommen erst
 * wieder, wenn die ungestellten einer Stufe (je Art) aufgebraucht sind. Gibt die Fragen und die
 * neue Menge der gesehenen IDs zurück.
 */
export function waehle(
  katalog: readonly Frage[],
  modus: Modus,
  gesehen: ReadonlySet<string>,
  r: Rng,
): { fragen: Frage[]; gesehen: Set<string> } {
  const seen = new Set(gesehen);
  const marioPos = new Set<number>(
    modus === "mario"
      ? Array.from({ length: 15 }, (_, i) => i + 1)
      : modus === "allgemein"
        ? []
        : shuffle(
            Array.from({ length: 15 }, (_, i) => i + 1),
            r,
          ).slice(0, MARIO_IN_MISCHUNG),
  );
  const fragen: Frage[] = [];
  const themen = new Set<string>();
  for (let nr = 1; nr <= 15; nr++) {
    const mario = marioPos.has(nr);
    const stufe = stufeVon(nr);
    const cands = katalog.filter(
      (f) => f.mario === mario && f.stufe === stufe && !fragen.includes(f),
    );
    let frisch = cands.filter((f) => !seen.has(f.id));
    if (frisch.length === 0) {
      for (const f of cands) seen.delete(f.id);
      frisch = cands;
    }
    const neuesThema = frisch.filter((f) => !themen.has(f.thema));
    const pool = neuesThema.length ? neuesThema : frisch;
    const f = pool[int(r, 0, pool.length - 1)]!;
    fragen.push(f);
    themen.add(f.thema);
    seen.add(f.id);
  }
  return { fragen, gesehen: seen };
}

/** stabile ID aus dem Fragetext */
export function frageId(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

// --- Spielablauf --------------------------------------------------------------------------

export type Phase = "frage" | "auswahl" | "spannung" | "aufgeloest" | "ende";
export interface Spiel {
  gestellt: Gestellt[];
  /** Index der aktuellen Frage (0-basiert) */
  nr: number;
  /** richtig beantwortete Fragen */
  richtig: number;
  phase: Phase;
  gewaehlt: number | null;
  joker: { fuenfzig: boolean; publikum: boolean };
  entfernt: number[];
  stimmen: number[] | null;
  /** letzte Antwort richtig? (in Phase aufgeloest) */
  korrekt: boolean | null;
  ausgestiegen: boolean;
  ende: { art: EndArt; betrag: number } | null;
}

export function neuesSpiel(fragen: readonly Frage[], r: Rng): Spiel {
  return {
    gestellt: fragen.map((f) => mischen(f, r)),
    nr: 0,
    richtig: 0,
    phase: "frage",
    gewaehlt: null,
    joker: { fuenfzig: false, publikum: false },
    entfernt: [],
    stimmen: null,
    korrekt: null,
    ausgestiegen: false,
    ende: null,
  };
}
export const aktuell = (s: Spiel) => s.gestellt[s.nr]!;
const offen = (s: Spiel) => s.phase === "frage" || s.phase === "auswahl";

export function waehlen(s: Spiel, i: number): boolean {
  if (!offen(s) || s.entfernt.includes(i) || i < 0 || i > 3) return false;
  s.gewaehlt = i;
  s.phase = "auswahl";
  return true;
}
export function dochNicht(s: Spiel) {
  if (s.phase !== "auswahl") return;
  s.gewaehlt = null;
  s.phase = "frage";
}
export function einloggen(s: Spiel): boolean {
  if (s.phase !== "auswahl") return false;
  s.phase = "spannung";
  return true;
}
/** nach der Spannungspause: richtig/falsch festlegen */
export function aufloesen(s: Spiel) {
  if (s.phase !== "spannung") return;
  s.korrekt = s.gewaehlt === aktuell(s).richtigIdx;
  if (s.korrekt) s.richtig++;
  s.phase = "aufgeloest";
}
/** „Nächste Frage“ bzw. zum Ergebnis */
export function weiter(s: Spiel) {
  if (s.phase !== "aufgeloest") return;
  if (s.ausgestiegen) return beenden(s, "aus");
  if (!s.korrekt) return beenden(s, "falsch");
  if (s.richtig >= 15) return beenden(s, "million");
  s.nr++;
  s.phase = "frage";
  s.gewaehlt = null;
  s.entfernt = [];
  s.stimmen = null;
  s.korrekt = null;
}
export function aussteigen(s: Spiel): boolean {
  if (!offen(s)) return false;
  s.ausgestiegen = true;
  s.gewaehlt = null;
  s.korrekt = null;
  s.phase = "aufgeloest";
  return true;
}
function beenden(s: Spiel, art: EndArt) {
  s.phase = "ende";
  s.ende = { art, betrag: gewinn(s.richtig, art) };
}
export function jokerFuenfzig(s: Spiel, r: Rng): boolean {
  if (!offen(s) || s.joker.fuenfzig) return false;
  s.joker.fuenfzig = true;
  s.entfernt = fuenfzig(aktuell(s).richtigIdx, r);
  if (s.gewaehlt !== null && s.entfernt.includes(s.gewaehlt)) dochNicht(s);
  if (s.stimmen) {
    // Stimmen der entfernten Antworten gehen an die Antwort, die vorn liegt (Summe bleibt 100)
    const st = s.stimmen;
    let frei = 0;
    for (const i of s.entfernt) {
      frei += st[i]!;
      st[i] = 0;
    }
    const vorn = st.indexOf(Math.max(...st));
    st[vorn]! += frei;
  }
  return true;
}
export function jokerPublikum(s: Spiel, r: Rng): boolean {
  if (!offen(s) || s.joker.publikum) return false;
  s.joker.publikum = true;
  s.stimmen = publikum(aktuell(s).richtigIdx, s.entfernt, s.nr + 1, r);
  return true;
}
