/**
 * Leuchtturmwärter und Schlossgespenst (Spec „Der Leuchtturm und sein Wärter“ und „Das
 * Schlossgespenst“, WL-AK-93/94): Texte, Zahlen und reine Rechnungen ohne Spielzustand.
 */

export const LIGHTHOUSE = {
  /** Felder bis zum Turm für „Rufen“ */
  see: 3,
  /** Sekunden, bis der Korb wieder herunterkommt */
  basket: 30,
  /** Lichtstrahl: Länge in Feldern, Sekunden je Runde, halbe Breite (Bogenmaß) */
  beamLen: 12,
  beamPeriod: 8,
  beamHalf: 0.2,
};

export const LIGHTHOUSE_FOUND = "🗼 Ein Leuchtturm! Oben am Fenster bewegt sich jemand …";

/** Ausreden des Wärters – er kommt nie herunter */
export const EXCUSES = [
  "Keine Zeit, hab zu tun! Die Lampe muss geputzt werden!",
  "Ich zähle gerade die Möwen! … 47, 48 … jetzt hab ich mich verzählt!",
  "Mein Tee wird kalt!",
  "Ich muss die Treppe zählen. Es sind immer noch 213 Stufen!",
  "Gerade nicht! Ich poliere mein Fernglas.",
  "Ich schreibe ins Logbuch: „Heute: viel Wasser.“",
  "Später! Ich muss die Wolken sortieren.",
  "Ich halte Ausschau nach Schiffen. Bis jetzt: keins. Wie gestern.",
  "Keine Zeit! Ich übe Leuchtturm-Lieder.",
  "Ich muss das Fenster putzen. Von innen UND von außen!",
  "Psst! Da hinten ist ein Wal … oder ein Stein.",
  "Ich ziehe gerade die große Uhr auf. Tick, tack!",
  "Ich muss die Glühbirne trösten, sie ist so müde.",
  "Nicht jetzt, ich zähle die Wellen!",
];

/** Was man in den Korb legen kann (je 1 Stück) */
export const BASKET_KINDS = ["fish", "berries", "apples", "mushrooms", "coconuts", "wood"] as const;
export type BasketKind = (typeof BASKET_KINDS)[number];
export const BASKET_ICON: Record<BasketKind, string> = {
  fish: "🐟",
  berries: "🫐",
  apples: "🍎",
  mushrooms: "🍄",
  coconuts: "🥥",
  wood: "🪵",
};
export const BASKET_THANKS: Record<BasketKind, string> = {
  fish: "Danke für den Fisch!",
  berries: "Danke für die Beere!",
  apples: "Danke für den Apfel!",
  mushrooms: "Danke für den Pilz!",
  coconuts: "Danke für die Kokosnuss!",
  wood: "Danke für das Holz!",
};
export const BASKET_GIFTS = ["rockets", "cans", "battery", "tea"] as const;
export type BasketGift = (typeof BASKET_GIFTS)[number];
export const GIFT_TEXT: Record<BasketGift, string> = {
  rockets: "eine 🚀 Rakete",
  cans: "eine 🥫 Dose",
  battery: "eine 🔋 Batterie für deine Lampe",
  tea: "einen 🍵 Tee",
};
export const BASKET_DONE = "Der Korb ist heute schon oben gewesen. Morgen wieder!";
export const BASKET_UP = "🧺 Der Korb wird hochgezogen …";
export const BASKET_BUSY = "Der Korb ist gerade oben – gleich kommt er wieder runter.";

/** Winkel des Lichtstrahls (Bogenmaß, in Kachel-Koordinaten) zur Spielzeit */
export const beamAngle = (total: number) =>
  ((total % LIGHTHOUSE.beamPeriod) / LIGHTHOUSE.beamPeriod) * Math.PI * 2;

/** Liegt (x, y) gerade im Lichtstrahl des Leuchtturms? */
export function inBeam(lh: { x: number; y: number }, total: number, x: number, y: number) {
  const dx = x - (lh.x + 0.5);
  const dy = y - (lh.y + 0.5);
  const d = Math.hypot(dx, dy);
  if (d > LIGHTHOUSE.beamLen) return false;
  if (d < 1) return true;
  let a = Math.atan2(dy, dx) - beamAngle(total);
  a = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.abs(a) <= LIGHTHOUSE.beamHalf;
}

// --- Schlossgespenst ------------------------------------------------------------------

export const GHOST = {
  /** Felder bis zum Gespenst für das Gespräch */
  see: 3,
  /** verlorene Sachen sieht man erst aus dieser Nähe */
  itemSee: 4,
  /** so weit schwebt es um die Hofmitte */
  float: 1.2,
};

export const GHOST_ITEMS = [
  { icon: "👑", name: "Krone" },
  { icon: "🥄", name: "Löffel" },
  { icon: "🧦", name: "Socke" },
  { icon: "🗝️", name: "Schlüssel" },
  { icon: "👓", name: "Brille" },
] as const;

export const GHOST_DAY = "Psst … tagsüber schläft hier jemand im Turm.";
export const GHOST_ASK = "Huuu … ich habe meine Sachen verloren! Hilfst du mir suchen?";

/** Fünf Teile der Geschichte, der Reihe nach – egal, welches Ding zurückkommt */
export const GHOST_STORY = [
  "Huuu, danke! Weißt du, vor langer Zeit war ich der Koch in dieser Burg. Ich habe die beste Suppe der ganzen Insel gekocht!",
  "Eines Nachts wollte ich nur kurz einen Löffel Suppe naschen … da bin ich über meine eigene Socke gestolpert. Plumps!",
  "Seitdem bin ich ein Gespenst. Das ist gar nicht schlimm – man muss nie mehr Zähne putzen. Aber ich bin sooo vergesslich!",
  "Der Wind hat meine Sachen über die ganze Insel geweht. Den Schlüssel hat bestimmt eine Elster mitgenommen!",
  "Und die Krone … die gehörte eigentlich dem König. Aber der hat sie mir geschenkt, weil meine Suppe so lecker war!",
];
export const GHOST_DONE =
  "👑 Jetzt bin ich wieder ein richtiges Schlossgespenst! Danke! Heute Nacht zünde ich Laternen für dich an.";

/** Wo das Gespenst gerade schwebt (Hofmitte der Burg + langsames Kreisen) */
export function ghostSpot(chest: { x: number; y: number }, total: number) {
  return {
    x: chest.x + 0.5 + Math.cos(total / 6) * GHOST.float,
    y: chest.y + 0.5 + Math.sin(total / 4) * GHOST.float,
  };
}
