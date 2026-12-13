/**
 * Adventskalender und Weihnachtsbaum (Spec Wichtelhaus, WH-AK-38, Feedback fb_yv7gog25):
 * vom 1. Dezember bis 6. Januar; Türchen von heute und verpasste lassen sich öffnen.
 */
import type { World } from "./wichtel.ts";

export interface Ymd {
  y: number;
  /** Monat 1–12 */
  m: number;
  d: number;
}

export const ymdOf = (t: Date): Ymd => ({
  y: t.getFullYear(),
  m: t.getMonth() + 1,
  d: t.getDate(),
});
/** „JJJJ-MM-TT“ → Datum (null bei Unsinn) */
export function parseYmd(s: string | null): Ymd | null {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) return null;
  const r = { y: +m[1]!, m: +m[2]!, d: +m[3]! };
  return r.m >= 1 && r.m <= 12 && r.d >= 1 && r.d <= 31 ? r : null;
}

/** Baum und Kalender stehen vom 1. Dezember bis 6. Januar */
export const season = (t: Ymd) => t.m === 12 || (t.m === 1 && t.d <= 6);
/** zu welchem Advent der Tag gehört (Januar → Kalender vom Vorjahr) */
export const adventYear = (t: Ymd) => (t.m === 1 ? t.y - 1 : t.y);
/** ab Heiligabend: Geschenke unter dem Baum, alle Türchen offen */
export const christmas = (t: Ymd) => season(t) && (t.m === 1 || t.d >= 24);
/** Türchen n (1–24) darf heute geöffnet werden */
export const openable = (t: Ymd, n: number) =>
  season(t) && n >= 1 && n <= 24 && (christmas(t) || n <= t.d);

type Kind = "schokolade" | "plaetzchen" | "witz" | "tipp";
export const SURPRISE_ICON: Record<Kind, string> = {
  schokolade: "🍫",
  plaetzchen: "🍪",
  witz: "😄",
  tipp: "❄️",
};
const JOKES = [
  "Was ist weiß und rollt den Berg hinauf? Eine Schneekugel mit Heimweh!",
  "Warum kann der Schneemann nicht tanzen? Er hat zwei linke Möhren!",
  "Was sagt der Tannenbaum zum Christbaumschmuck? Häng nicht so rum!",
  "Wie heißt der Weihnachtsmann im Urlaub? Ho-ho-hotel!",
  "Was macht ein Rentier im Schnee? Spuren!",
  "Warum friert der Wichtel nie? Er hat eine Zipfelmütze!",
];
const TIPS = [
  "Wintertipp: Warme Socken machen alles gemütlicher.",
  "Wintertipp: Den Vögeln ein paar Körner hinstreuen – die freuen sich!",
  "Wintertipp: Eine Tasse Kakao wärmt von innen.",
  "Wintertipp: Schneeflocken ganz genau anschauen – jede ist anders!",
  "Wintertipp: Eine Kerze anzünden und still werden.",
  "Wintertipp: Mit Handschuhen kann man prima Schneebälle formen.",
];
/** Was hinter Türchen n steckt (immer gleich) */
export function surprise(n: number): { kind: Kind; text: string } {
  const kinds: Kind[] = ["schokolade", "witz", "plaetzchen", "tipp"];
  const kind = kinds[(n - 1) % 4]!;
  const i = Math.floor((n - 1) / 4);
  const text =
    kind === "schokolade"
      ? "Ein Stück Schokolade! Mmh, danke!"
      : kind === "plaetzchen"
        ? "Ein Plätzchen! Knusper, knusper …"
        : kind === "witz"
          ? JOKES[i % JOKES.length]!
          : TIPS[i % TIPS.length]!;
  return { kind, text };
}

/** Kalender aufs richtige Jahr bringen (neuer Advent = neuer Kalender) */
export function calendar(w: World, t: Ymd) {
  const y = adventYear(t);
  if (w.advent.year !== y) w.advent = { year: y, open: [] };
  return w.advent;
}

/** Türchen öffnen: Überraschung wirkt einmal; zu frühe Türchen bleiben zu */
export function openDoor(w: World, t: Ymd, n: number): { ok: boolean; text: string } {
  if (!season(t)) return { ok: false, text: "Der Adventskalender ist schon weggeräumt." };
  const cal = calendar(w, t);
  if (!openable(t, n)) return { ok: false, text: `Noch nicht – erst am ${n}.!` };
  const s = surprise(n);
  if (cal.open.includes(n)) return { ok: false, text: `Türchen ${n} ist schon offen. ${s.text}` };
  cal.open.push(n);
  const clamp = (v: number) => Math.max(0, Math.min(100, v));
  if (s.kind === "schokolade") w.needs.fun = clamp(w.needs.fun + 15);
  if (s.kind === "plaetzchen") w.needs.hunger = clamp(w.needs.hunger + 15);
  return { ok: true, text: s.text };
}

/** einmal je Weihnachten „Frohe Weihnachten!“ */
export function xmasGreeting(w: World, t: Ymd): string | null {
  if (!christmas(t) || w.xmasSaid === adventYear(t) || w.activity.kind === "schlafen") return null;
  w.xmasSaid = adventYear(t);
  return "Frohe Weihnachten! 🎄";
}
