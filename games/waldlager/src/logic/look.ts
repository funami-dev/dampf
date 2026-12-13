/**
 * Aussehen der Spielfigur (Feedback fb_w5y6329x, WL-AK-106..108): Haut, Augen, Frisur, Bart,
 * Kleidung und Extras. Gesperrte Teile findet man im Spiel (Kleiderschrank, gilt für alle Welten).
 */

export interface Option {
  id: string;
  name: string;
  /** Farbe (bei Farb-Optionen) */
  hex?: string;
  /** erst nach dem Finden wählbar */
  locked?: boolean;
  icon?: string;
}

const c = (id: string, name: string, hex: string): Option => ({ id, name, hex });

export const SKINS: readonly Option[] = [
  c("s1", "Sehr hell", "#fbe3d0"),
  c("s2", "Hell", "#f2c9a0"),
  c("s3", "Hell-mittel", "#e5b48a"),
  c("s4", "Mittel", "#c99068"),
  c("s5", "Oliv", "#b07e55"),
  c("s6", "Mittel-dunkel", "#8d5a3a"),
  c("s7", "Dunkel", "#6b4029"),
  c("s8", "Sehr dunkel", "#4a2b1b"),
];
export const EYES: readonly Option[] = [
  c("braun", "Braun", "#4a2c16"),
  c("blau", "Blau", "#2f6fd0"),
  c("gruen", "Grün", "#2f8a45"),
  c("grau", "Grau", "#76828c"),
  c("hasel", "Haselnuss", "#8a6a2f"),
];
export const HAIRS: readonly Option[] = [
  { id: "kurz", name: "Kurz" },
  { id: "stoppeln", name: "Stoppeln" },
  { id: "scheitel", name: "Seitenscheitel" },
  { id: "lang", name: "Lang" },
  { id: "zopf", name: "Pferdeschwanz" },
  { id: "zoepfe", name: "Zöpfe" },
  { id: "dutt", name: "Dutt" },
  { id: "locken", name: "Locken" },
  { id: "afro", name: "Afro" },
  { id: "iro", name: "Iro" },
  { id: "glatze", name: "Glatze" },
];
export const HAIR_COLORS: readonly Option[] = [
  c("schwarz", "Schwarz", "#1e1a17"),
  c("dunkelbraun", "Dunkelbraun", "#3b2716"),
  c("braun", "Braun", "#6b4423"),
  c("rotblond", "Rotblond", "#b5562a"),
  c("blond", "Blond", "#e0c068"),
  c("grau", "Grau", "#9a9a9a"),
  c("weiss", "Weiß", "#eeeeee"),
  c("pink", "Pink", "#ff6fae"),
  c("blau", "Blau", "#3d8bff"),
  c("gruen", "Grün", "#3fbf5a"),
  c("lila", "Lila", "#9b59b6"),
];
export const BEARDS: readonly Option[] = [
  { id: "kein", name: "Kein Bart" },
  { id: "stoppeln", name: "Stoppeln" },
  { id: "schnurrbart", name: "Schnurrbart" },
  { id: "kinnbart", name: "Kinnbart" },
  { id: "vollbart", name: "Vollbart" },
];
export const TOPS: readonly Option[] = [
  { id: "jacke", name: "Jacke" },
  { id: "hoodie", name: "Kapuzenpulli" },
  { id: "tshirt", name: "T-Shirt" },
  { id: "hemd", name: "Hemd" },
  { id: "kleid", name: "Kleid" },
  { id: "dickjacke", name: "Dicke Jacke", locked: true, icon: "🧥" },
  { id: "xmaspulli", name: "Weihnachtspulli", locked: true, icon: "🎄" },
  { id: "dino", name: "Dino-T-Shirt", locked: true, icon: "🦖" },
  { id: "ananas", name: "Ananas-T-Shirt", locked: true, icon: "🍍" },
  { id: "rakete", name: "Raketen-T-Shirt", locked: true, icon: "🚀" },
];
export const LEGS: readonly Option[] = [
  { id: "hose", name: "Lange Hose" },
  { id: "kurz", name: "Kurze Hose" },
  { id: "rock", name: "Rock" },
];
export const CLOTH_COLORS: readonly Option[] = [
  c("jeans", "Jeansblau", "#3b4f7c"),
  c("schwarz", "Schwarz", "#2b2b2b"),
  c("khaki", "Khaki", "#8a7a52"),
  c("rot", "Rot", "#b83a3a"),
  c("gruen", "Grün", "#3f7a3f"),
  c("weiss", "Weiß", "#e8e4dc"),
];
export const SHOES: readonly Option[] = [
  { id: "turnschuhe", name: "Turnschuhe" },
  { id: "stiefel", name: "Stiefel" },
  { id: "sandalen", name: "Sandalen" },
  { id: "gummistiefel", name: "Gummistiefel" },
];
export const GLASSES: readonly Option[] = [
  { id: "keine", name: "Keine Brille" },
  { id: "rund", name: "Runde Brille" },
  { id: "eckig", name: "Eckige Brille" },
  { id: "sonnenbrille", name: "Sonnenbrille", locked: true, icon: "😎" },
];
export const HATS: readonly Option[] = [
  { id: "nichts", name: "Nichts" },
  { id: "cap", name: "Basecap" },
  { id: "muetze", name: "Strickmütze" },
  { id: "stirnband", name: "Stirnband" },
  { id: "sonnenhut", name: "Sonnenhut" },
  { id: "schleife", name: "Haarschleife" },
  { id: "zipfelmuetze", name: "Zipfelmütze", locked: true, icon: "🧣" },
  { id: "zylinder", name: "Zylinder", locked: true, icon: "🎩" },
  { id: "weihnachtsmuetze", name: "Weihnachtsmannmütze", locked: true, icon: "🎅" },
];

export interface Look {
  skin: string;
  eyes: string;
  hair: string;
  hairColor: string;
  beard: string;
  top: string;
  legs: string;
  legsColor: string;
  shoes: string;
  shoesColor: string;
  glasses: string;
  hat: string;
  scarf: boolean;
}

/** Felder mit ihren Optionen (Reihenfolge = Anzeige im Editor) */
export const LOOK_FIELDS = {
  skin: SKINS,
  eyes: EYES,
  hair: HAIRS,
  hairColor: HAIR_COLORS,
  beard: BEARDS,
  top: TOPS,
  legs: LEGS,
  legsColor: CLOTH_COLORS,
  shoes: SHOES,
  shoesColor: CLOTH_COLORS,
  glasses: GLASSES,
  hat: HATS,
} as const satisfies Record<Exclude<keyof Look, "scarf">, readonly Option[]>;
export type LookField = keyof typeof LOOK_FIELDS;

/** Standardfigur wie bisher: helle Haut, braune Kurzhaare, Jacke, blaue Hose */
export const DEFAULT_LOOK: Look = {
  skin: "s2",
  eyes: "braun",
  hair: "kurz",
  hairColor: "braun",
  beard: "kein",
  top: "jacke",
  legs: "hose",
  legsColor: "jeans",
  shoes: "turnschuhe",
  shoesColor: "schwarz",
  glasses: "keine",
  hat: "nichts",
  scarf: false,
};

/** Alle Teile, die man finden kann */
export const FINDABLE: readonly Option[] = [...TOPS, ...GLASSES, ...HATS].filter((o) => o.locked);
export const isFindable = (id: unknown): id is string =>
  typeof id === "string" && FINDABLE.some((o) => o.id === id);

const opt = (f: LookField, id: string) => LOOK_FIELDS[f].find((o) => o.id === id);
export const hexOf = (f: LookField, id: string) => opt(f, id)?.hex ?? opt(f, DEFAULT_LOOK[f])!.hex!;

/** Ist die Option wählbar? (gesperrte nur, wenn gefunden) */
export const allowed = (o: Option, found: readonly string[]) => !o.locked || found.includes(o.id);

/** Prüfen: jedes Feld einzeln, ungültige oder gesperrte Werte → Standard */
export function sanitizeLook(x: unknown, found: readonly string[] | null = null): Look {
  const r = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_LOOK };
  for (const f of Object.keys(LOOK_FIELDS) as LookField[]) {
    const o = typeof r[f] === "string" ? opt(f, r[f] as string) : undefined;
    // ohne Liste (Mitspieler) wird alles Bekannte übernommen
    if (o && (found === null || allowed(o, found))) out[f] = o.id;
  }
  out.scarf = r.scarf === true;
  return out;
}

/** Zufällige Figur nur aus Freigeschaltetem */
export function randomLook(rand: () => number, found: readonly string[]): Look {
  const out = { ...DEFAULT_LOOK };
  for (const f of Object.keys(LOOK_FIELDS) as LookField[]) {
    const ok = LOOK_FIELDS[f].filter((o) => allowed(o, found));
    out[f] = ok[Math.floor(rand() * ok.length)]!.id;
  }
  out.scarf = rand() < 0.3;
  return out;
}

/** Kurzer Schlüssel fürs Zwischenspeichern der Grafik */
export const lookKey = (l: Look) =>
  (Object.keys(LOOK_FIELDS) as LookField[]).map((f) => l[f]).join(".") + (l.scarf ? ".s" : "");

export const sameLook = (a: Look, b: Look) => lookKey(a) === lookKey(b);

/** Dicke Jacke wärmt: Wärme sinkt draußen halb so schnell */
export const COAT_COLD = 0.5;

/** Meldung beim Finden */
export const foundText = (id: string) => {
  const o = FINDABLE.find((x) => x.id === id)!;
  return `👕 Gefunden: ${o.icon} ${o.name} – im Editor kannst du es anziehen!`;
};

/** Kleiderschrank (gilt für alle Welten), localStorage */
export const WARDROBE_KEY = "dampf.waldlager.kleider.v1";
export function loadWardrobe(get: (k: string) => string | null): string[] {
  try {
    const d = JSON.parse(get(WARDROBE_KEY) ?? "null") as unknown;
    return Array.isArray(d) ? [...new Set(d.filter(isFindable))] : [];
  } catch {
    return [];
  }
}
export function saveWardrobe(set: (k: string, v: string) => void, found: readonly string[]) {
  try {
    set(WARDROBE_KEY, JSON.stringify([...new Set(found.filter(isFindable))]));
  } catch {
    /* Speicher voll oder gesperrt: dann eben nur für diese Sitzung */
  }
}
