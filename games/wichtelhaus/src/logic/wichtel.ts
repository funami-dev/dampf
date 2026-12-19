/**
 * Wichtelhaus – Spiellogik (Spec: specs/games/wichtelhaus.md, WH-AK-01..06, 11).
 * Reines TypeScript ohne Phaser/DOM, damit alles mit Vitest prüfbar ist.
 */

import { CATEGORIES, type Category } from "./planes.ts";

export const DAY = 360; // Sekunden pro Spieltag
export const NIGHT_FROM = 0.75; // ab 3/4 des Tages ist Nacht …
export const NIGHT_TO = 0.12; // … bis kurz nach Tagesbeginn
export const KEY = "dampf.wichtelhaus.v1";
export const MAX_FOOD = 10;
export const FLOOR_AFTER_ABSENCE = 20;
export const ATTIC_AT = 10; // Freundschaft, ab der der Dachboden aufgeht

export type NeedKey = "hunger" | "energy" | "fun" | "clean";
export type Needs = Record<NeedKey, number>;
export type Pet = "katze" | "igel" | "drache";
export type Trait = "musik" | "basteln" | "lesen" | "schlafen";
export type Food = "brot" | "gemuese" | "obst" | "kuchen" | "suppe";
export type Gift =
  | "buch"
  | "ball"
  | "holz"
  | "blume"
  | "kakao"
  | "socken"
  | "muschel"
  | "kerze"
  | "malkasten"
  | "floete"
  | "puzzle"
  | "teddy"
  | "schal"
  | "gloeckchen"
  | "kekse"
  | "sternkarte"
  | "kreisel"
  | "seife"
  | "pflanze"
  | "flugzeug";
export type Room =
  "kueche" | "bad" | "wohnzimmer" | "musik" | "werkstatt" | "schlafzimmer" | "dachboden";
export type ActivityKind =
  | "essen"
  | "schlafen"
  | "baden"
  | "musik"
  | "basteln"
  | "lesen"
  | "spielen"
  | "schreiben"
  | "traurig"
  | "bummeln"
  | "sterne"
  | "flugzeuge"
  | "leer"
  | "computer"
  | "tuer"
  | "stadt"
  | "modellflug";
export type Request =
  | "musik"
  | "basteln"
  | "vorlesen"
  | "schlafen"
  | "spielen"
  | "baden"
  | "flugzeuge"
  | "computer"
  | "stadt"
  | "modellflug";

export const HAT_COLORS = ["#c0392b", "#2e86c1", "#27ae60", "#8e44ad", "#d68910", "#16a085"];
export const PETS: Record<Pet, string> = { katze: "Katze", igel: "Igel", drache: "kleiner Drache" };
export const TRAITS: Record<Trait, string> = {
  musik: "musikalisch",
  basteln: "bastelt gern",
  lesen: "liest gern",
  schlafen: "Langschläfer",
};
export const FOODS: Record<Food, { name: string; icon: string; hunger: number; fun: number }> = {
  brot: { name: "Brot", icon: "🍞", hunger: 30, fun: 0 },
  gemuese: { name: "Gemüse", icon: "🥕", hunger: 35, fun: 0 },
  obst: { name: "Obst", icon: "🍎", hunger: 25, fun: 5 },
  kuchen: { name: "Kuchen", icon: "🍰", hunger: 25, fun: 25 },
  suppe: { name: "Suppe", icon: "🍲", hunger: 50, fun: 5 },
};
/** Geschenke mit kleiner Wirkung (WH-AK-04, Feedback fb_4eg9mcaw) */
export const GIFTS: Record<Gift, { name: string; icon: string; effect: Partial<Needs> }> = {
  buch: { name: "Buch", icon: "📖", effect: { fun: 20 } },
  ball: { name: "Ball", icon: "⚽", effect: { fun: 20 } },
  holz: { name: "Bastelholz", icon: "🪵", effect: { fun: 15 } },
  blume: { name: "Blume", icon: "🌼", effect: { fun: 15 } },
  kakao: { name: "Tasse Kakao", icon: "☕", effect: { hunger: 15, fun: 10 } },
  socken: { name: "warme Socken", icon: "🧦", effect: { energy: 10, fun: 10 } },
  muschel: { name: "Muschel", icon: "🐚", effect: { fun: 15 } },
  kerze: { name: "Kerze", icon: "🕯️", effect: { energy: 10, fun: 5 } },
  malkasten: { name: "Malkasten", icon: "🎨", effect: { fun: 20 } },
  floete: { name: "Flöte", icon: "🎶", effect: { fun: 20 } },
  puzzle: { name: "Puzzle", icon: "🧩", effect: { fun: 20 } },
  teddy: { name: "Teddy", icon: "🧸", effect: { energy: 10, fun: 15 } },
  schal: { name: "Schal", icon: "🧣", effect: { energy: 5, fun: 10 } },
  gloeckchen: { name: "Glöckchen", icon: "🔔", effect: { fun: 15 } },
  kekse: { name: "Kekse", icon: "🍪", effect: { hunger: 15, fun: 10 } },
  sternkarte: { name: "Sternkarte", icon: "🗺️", effect: { fun: 15 } },
  kreisel: { name: "Kreisel", icon: "🌀", effect: { fun: 15 } },
  seife: { name: "Duftseife", icon: "🧼", effect: { clean: 30 } },
  pflanze: { name: "Pflanze", icon: "🪴", effect: { fun: 10 } },
  // Belohnung für das volle Flugzeugbuch, nur einmal (WH-AK-43, Feedback fb_p3v50wwf)
  flugzeug: { name: "Flugzeugmodell", icon: "✈️", effect: { fun: 20 } },
};

/** Räume: Etage 0 = unten, 1 = oben, 2 = Dachboden; x = Mitte in Raumbreiten */
export const ROOMS: Record<Room, { name: string; floor: number; x: number }> = {
  kueche: { name: "Küche", floor: 0, x: 0 },
  wohnzimmer: { name: "Wohnzimmer", floor: 0, x: 1 },
  werkstatt: { name: "Werkstatt", floor: 0, x: 2 },
  bad: { name: "Bad", floor: 1, x: 0 },
  musik: { name: "Musikzimmer", floor: 1, x: 1 },
  schlafzimmer: { name: "Schlafzimmer", floor: 1, x: 2 },
  dachboden: { name: "Dachboden", floor: 2, x: 1 },
};

/** Abnahme der Bedürfnisse pro Sekunde (100 = gut) */
export const DECAY: Needs = {
  hunger: 100 / 600,
  energy: 100 / 720,
  fun: 100 / 420,
  clean: 100 / 900,
};

const ACT: Record<ActivityKind, { room: Room; seconds: number; text: string }> = {
  essen: { room: "kueche", seconds: 12, text: "Mmh, lecker!" },
  schlafen: { room: "schlafzimmer", seconds: 60, text: "Gähn … gute Nacht." },
  baden: { room: "bad", seconds: 14, text: "Plitsch, platsch!" },
  musik: { room: "musik", seconds: 20, text: "La la la …" },
  basteln: { room: "werkstatt", seconds: 22, text: "Ich bastle etwas Schönes." },
  lesen: { room: "wohnzimmer", seconds: 20, text: "Psst … eine spannende Stelle." },
  spielen: { room: "wohnzimmer", seconds: 16, text: "Komm her, du!" },
  schreiben: { room: "wohnzimmer", seconds: 14, text: "Ich schreibe dir einen Brief." },
  traurig: { room: "kueche", seconds: 15, text: "Ich habe Hunger … der Schrank ist leer." },
  bummeln: { room: "wohnzimmer", seconds: 10, text: "Hm, was mache ich jetzt?" },
  sterne: { room: "dachboden", seconds: 20, text: "So viele Sterne heute!" },
  // Flugzeuge beobachten (WH-AK-23): oben am Fenster, mit Dachboden am Teleskop
  flugzeuge: { room: "schlafzimmer", seconds: 24, text: "Mal sehen, was da oben fliegt …" },
  // Schrank leer zur Mahlzeit (WH-AK-34): kurz beschweren, dann etwas anderes
  leer: { room: "kueche", seconds: 6, text: "Der Schrank ist leer!" },
  // am Computer (WH-AK-37): mit Dachboden oben am Schreibtisch, sonst am Laptop im Wohnzimmer
  computer: { room: "wohnzimmer", seconds: 18, text: "Mal sehen, was am Computer los ist …" },
  // jemand hat dreimal geklopft (WH-AK-36): hoch zur Wichteltür und rausschauen
  tuer: { room: "dachboden", seconds: 7, text: "Wer klopft denn da?" },
  // Stadtbummel (WH-AK-40): hoch, durch die Wichteltür hinaus, zu einem Laden und zurück
  stadt: { room: "dachboden", seconds: 40, text: "Ich geh ein bisschen in die Stadt bummeln!" },
  // mit dem Flugzeugmodell spielen (WH-AK-43)
  modellflug: { room: "wohnzimmer", seconds: 20, text: "Brrrm … mein Flugzeug fliegt!" },
};

/** Fünf Mahlzeiten am Tag zu festen Tageszeiten (Feedback fb_ktqr52mr, WH-AK-34) */
export const MEALS = [
  { at: 0.14, name: "Frühstück", icon: "🥣", say: "Zeit fürs Frühstück!" },
  { at: 0.25, name: "zweites Frühstück", icon: "🍎", say: "Zeit fürs zweite Frühstück!" },
  { at: 0.37, name: "Mittagessen", icon: "🍲", say: "Zeit fürs Mittagessen!" },
  { at: 0.5, name: "Nachmittags-Kaffee", icon: "🍰", say: "Zeit für Kaffee und Kuchen!" },
  { at: 0.64, name: "Abendbrot", icon: "🥪", say: "Zeit fürs Abendbrot!" },
] as const;
/** verpasst er eine Mahlzeit länger als so lange (Anteil am Tag), fällt sie aus */
export const MEAL_LATE = 0.08;
/** so lange wartet eine Mahlzeit, bis er mit seiner Tätigkeit fertig ist */
export const MEAL_WAIT = 0.15;
/** zwischen den Mahlzeiten isst er nur, wenn er sehr hungrig ist */
export const SNACK_BELOW = 20;
export const COMPLAINTS = [
  "Der Schrank ist leer! Und ich hab gar keine Zeit, einkaufen zu gehen …",
  "Nichts mehr da – kannst du für mich einkaufen?",
  "Leerer Schrank … ich hab so viel zu tun, ich komm gar nicht zum Einkaufen!",
  "Mein Bauch knurrt, aber der Schrank ist leer. Gehst du für mich einkaufen?",
];
export const CUPBOARD_FULL = "Der Schrank ist voll!";

/** Nummer der zuletzt fälligen Mahlzeit (Tag × 5 + Mahlzeit) */
export function mealDue(t: number): number {
  const d = timeOfDay(t);
  let i = -1;
  MEALS.forEach((m, k) => {
    if (d >= m.at) i = k;
  });
  return dayOf(t) * MEALS.length + i;
}
export const activityInfo = (k: ActivityKind) => ACT[k];

export interface Activity {
  kind: ActivityKind;
  room: Room;
  /** Restzeit in Sekunden */
  left: number;
  /** gewählter Vorrat beim Essen */
  food?: Food;
  /** Mahlzeit (Index in MEALS), wenn er zur festen Zeit isst */
  meal?: number;
  /** an der Tür (WH-AK-36): was er vorher gemacht hat und danach weitermacht */
  prev?: Activity;
  /** Stadtbummel (WH-AK-40): zu welchem Laden er geht */
  shop?: Shop;
  /** an der Tür (WH-AK-42): es hat geklingelt statt geklopft */
  bell?: boolean;
}

export type Shop = "baeckerei" | "spielzeug";

export interface Letter {
  day: number;
  text: string;
  read: boolean;
}

export interface World {
  v: 1;
  name: string;
  hat: string;
  pet: Pet;
  /** Wichtel-Mädchen (WH-AK-41); fehlt bei alten Spielständen → Junge */
  girl: boolean;
  trait: Trait;
  needs: Needs;
  /** Spielzeit in Sekunden */
  t: number;
  food: Partial<Record<Food, number>>;
  gifts: Gift[];
  lastGiftDay: number;
  /** heute schon geschenkt (jedes Geschenk einmal pro Spieltag) */
  giftsToday: { day: number; given: Gift[] };
  friendship: number;
  crafted: number;
  activity: Activity;
  /** was heute Schönes passiert ist (für den Brief) */
  today: string[];
  letters: Letter[];
  lastLetterDay: number;
  /** echte Zeit beim Speichern (ms) */
  savedAt: number;
  /** Lautstärke 0..1 und stumm (WH-AK-11) */
  volume: number;
  muted: boolean;
  /** Licht je Raum an (WH-AK-24) */
  lights: Partial<Record<Room, boolean>>;
  /** schon gesehene Flugzeug-Sorten (Flugzeugbuch, WH-AK-28) */
  planesSeen: Category[];
  /** zuletzt erledigte Mahlzeit (siehe mealDue, WH-AK-34) */
  lastMeal: number;
  /** Schrank war zur Mahlzeit leer → 🧺 leuchtet, bis eingekauft wird */
  wantsShopping: boolean;
  /** zuletzt gesagte Beschwerde (nie zweimal hintereinander dieselbe) */
  lastComplaint: number;
  /** Mahlzeit, die nach der aktuellen Tätigkeit dran ist (-1 = keine) */
  pendingMeal: number;
  /** Adventskalender (WH-AK-38): Jahr des Kalenders und geöffnete Türchen */
  advent: { year: number; open: number[] };
  /** Jahr, in dem er schon „Frohe Weihnachten!“ gesagt hat */
  xmasSaid: number;
  /** Flugzeugmodell (WH-AK-43): keins, als Belohnung bekommen, dem Wichtel geschenkt */
  planeModel: PlaneModel;
}
export type PlaneModel = "keins" | "belohnung" | "geschenkt";

const clamp = (v: number) => Math.max(0, Math.min(100, v));
export const dayOf = (t: number) => Math.floor(t / DAY);
export const timeOfDay = (t: number) => (((t % DAY) + DAY) % DAY) / DAY;
export const isNight = (t: number) => {
  const d = timeOfDay(t);
  return d >= NIGHT_FROM || d < NIGHT_TO;
};
export const foodCount = (w: World) => Object.values(w.food).reduce((a, b) => a + (b ?? 0), 0);

/** Neuer Wichtel (WH-AK-01) */
export function newWichtel(
  opts: { name?: string; hat?: string; pet?: Pet; girl?: boolean },
  rand: () => number = Math.random,
): World {
  const traits = Object.keys(TRAITS) as Trait[];
  return {
    v: 1,
    name: (opts.name ?? "").trim().slice(0, 12) || "Wichtel",
    hat: opts.hat && HAT_COLORS.includes(opts.hat) ? opts.hat : HAT_COLORS[0]!,
    pet: opts.pet ?? "katze",
    girl: opts.girl === true,
    trait: traits[Math.floor(rand() * traits.length)]!,
    needs: { hunger: 80, energy: 80, fun: 80, clean: 80 },
    t: DAY * 0.2,
    food: { brot: 2, suppe: 1 },
    gifts: [],
    lastGiftDay: -1,
    giftsToday: { day: -1, given: [] },
    friendship: 0,
    crafted: 0,
    activity: { kind: "bummeln", room: "wohnzimmer", left: 5 },
    today: [],
    letters: [],
    lastLetterDay: 0,
    savedAt: Date.now(),
    volume: 0.3,
    muted: false,
    lights: {},
    planesSeen: [],
    lastMeal: mealDue(DAY * 0.2),
    wantsShopping: false,
    lastComplaint: -1,
    pendingMeal: -1,
    advent: { year: 0, open: [] },
    xmasSaid: 0,
    planeModel: "keins",
  };
}

/** Flugzeug-Sorte ins Flugzeugbuch; true, wenn sie neu ist (WH-AK-28) */
export function notePlane(w: World, c: string): boolean {
  if (!(CATEGORIES as string[]).includes(c) || w.planesSeen.includes(c as Category)) return false;
  w.planesSeen.push(c as Category);
  return true;
}

export const REWARD_TEXT = "Das Flugzeugbuch ist voll! Hier – ein Flugzeugmodell für dich!";
/**
 * Belohnung fürs volle Flugzeugbuch (WH-AK-43): einmal das Flugzeugmodell. Gibt den Satz
 * zurück, wenn es gerade freigeschaltet wurde, sonst null.
 */
export function rewardPlaneModel(w: World): string | null {
  if (w.planeModel !== "keins" || !CATEGORIES.every((c) => w.planesSeen.includes(c))) return null;
  w.planeModel = "belohnung";
  return REWARD_TEXT;
}
/** Geschenke, die man gerade auswählen kann (das Modell erst nach der Belohnung) */
export function giftChoices(w: World): Gift[] {
  return (Object.keys(GIFTS) as Gift[]).filter((g) => g !== "flugzeug" || w.planeModel !== "keins");
}
/** kann man das Geschenk gerade nicht geben? (heute schon / Modell gehört ihm schon) */
export function giftUsed(w: World, g: Gift): boolean {
  if (g === "flugzeug") return w.planeModel !== "belohnung";
  return giftedToday(w, g);
}

/** Räume mit Licht (der Dachboden bleibt dunkel zum Sterne-Gucken) */
export const hasLight = (r: Room) => r !== "dachboden";

/** Licht im Raum umschalten; gibt den neuen Zustand zurück (WH-AK-24) */
export function toggleLight(w: World, r: Room): boolean {
  if (!hasLight(r)) return false;
  const on = !w.lights[r];
  if (on) w.lights[r] = true;
  else delete w.lights[r];
  return on;
}

/**
 * Der Wichtel ist für seine Tätigkeit im Raum angekommen: nachts macht er im dunklen Raum Licht an,
 * zum Schlafen macht er es im Schlafzimmer aus. Gibt einen Satz zurück, wenn er geschaltet hat.
 */
export function autoLight(w: World): string | null {
  const a = w.activity;
  if (a.kind === "schlafen") {
    if (!w.lights.schlafzimmer) return null;
    delete w.lights.schlafzimmer;
    return "Licht aus – gute Nacht!";
  }
  if (!isNight(w.t) || !hasLight(a.room) || w.lights[a.room]) return null;
  w.lights[a.room] = true;
  return "Ich mach mal Licht an.";
}

const LIKES: Record<Trait, ActivityKind> = {
  musik: "musik",
  basteln: "basteln",
  lesen: "lesen",
  schlafen: "schlafen",
};

/** Was macht der Wichtel als Nächstes? (WH-AK-02) */
export function chooseActivity(w: World, rand: () => number = Math.random): Activity {
  const n = w.needs;
  const mk = (kind: ActivityKind, food?: Food): Activity => ({
    kind,
    room: ACT[kind].room,
    left: ACT[kind].seconds * (kind === "schlafen" && w.trait === "schlafen" ? 1.3 : 1),
    food,
  });
  const low = (Object.keys(n) as NeedKey[]).sort((a, b) => n[a] - n[b])[0]!;
  if (n[low] < 40 || (isNight(w.t) && n.energy < 90)) {
    if (low === "hunger" && n.hunger < SNACK_BELOW) {
      const f = bestFood(w);
      return f ? mk("essen", f) : mk("traurig");
    }
    if (low === "energy" || isNight(w.t)) return mk("schlafen");
    if (low === "clean") return mk("baden");
    if (low === "fun") return mk(funPick(w, rand));
  }
  if (w.today.length === 0 && rand() < 0.15) return mk("schreiben");
  // ab und zu von selbst in die Stadt (WH-AK-40)
  if (TOWN.auto && townWeather(w) === null && n.energy >= 50 && n.hunger >= 50 && rand() < 0.08)
    return townWalk(w, rand);
  return mk(rand() < 0.2 ? "bummeln" : funPick(w, rand));
}

function funPick(w: World, rand: () => number): ActivityKind {
  const opts: ActivityKind[] = ["musik", "basteln", "lesen", "spielen"];
  if (w.friendship >= ATTIC_AT && isNight(w.t)) opts.push("sterne");
  if (w.planeModel === "geschenkt") opts.push("modellflug");
  const fav = LIKES[w.trait];
  // Vorliebe doppelt gewichtet
  const pool = opts.flatMap((o) => (o === fav ? [o, o] : [o]));
  return pool[Math.floor(rand() * pool.length)]!;
}

/** Mahlzeit beginnen: einen Vorrat nehmen und kochen – oder sich über den leeren Schrank beschweren */
function startMeal(w: World, i: number, rand: () => number): string {
  const f = i === 3 && (w.food.kuchen ?? 0) > 0 ? "kuchen" : bestFood(w);
  if (f) {
    w.activity = { kind: "essen", room: "kueche", left: ACT.essen.seconds, food: f, meal: i };
    return `${MEALS[i]!.icon} ${MEALS[i]!.say}`;
  }
  const n = COMPLAINTS.length;
  const k = w.lastComplaint < 0 ? 0 : (w.lastComplaint + 1 + Math.floor(rand() * (n - 1))) % n;
  w.lastComplaint = k;
  w.wantsShopping = true;
  w.activity = { kind: "leer", room: "kueche", left: ACT.leer.seconds };
  return COMPLAINTS[k]!;
}

function bestFood(w: World): Food | null {
  const have = (Object.keys(FOODS) as Food[]).filter((f) => (w.food[f] ?? 0) > 0);
  if (!have.length) return null;
  return have.sort((a, b) => FOODS[b].hunger - FOODS[a].hunger)[0]!;
}

/** Ergebnis einer beendeten Tätigkeit */
function finish(w: World, a: Activity) {
  const n = w.needs;
  switch (a.kind) {
    case "essen": {
      const f = a.food && (w.food[a.food] ?? 0) > 0 ? a.food : bestFood(w);
      if (!f) break;
      w.food[f] = (w.food[f] ?? 0) - 1;
      n.hunger = clamp(n.hunger + FOODS[f].hunger);
      n.fun = clamp(n.fun + FOODS[f].fun);
      if (f === "kuchen") remember(w, "Danke für den Kuchen!");
      break;
    }
    case "baden":
      n.clean = 100;
      break;
    case "computer":
      n.fun = clamp(n.fun + 10);
      break;
    case "musik":
      n.fun = clamp(n.fun + (w.trait === "musik" ? 40 : 30));
      remember(w, "Heute habe ich ein neues Lied gespielt.");
      break;
    case "basteln":
      n.fun = clamp(n.fun + (w.trait === "basteln" ? 40 : 30));
      w.crafted++;
      remember(w, "In der Werkstatt habe ich etwas Kleines gebastelt.");
      break;
    case "lesen":
      n.fun = clamp(n.fun + (w.trait === "lesen" ? 40 : 30));
      remember(w, "Ich habe in einem Buch gelesen.");
      break;
    case "spielen":
      n.fun = clamp(n.fun + 30);
      remember(w, `Ich habe mit meinem Haustier gespielt.`);
      break;
    case "sterne":
      n.fun = clamp(n.fun + 35);
      remember(w, "Auf dem Dachboden habe ich Sterne gezählt.");
      break;
    case "modellflug":
      n.fun = clamp(n.fun + 15);
      remember(w, "Ich habe mein Flugzeugmodell fliegen lassen.");
      break;
    case "flugzeuge":
      n.fun = clamp(n.fun + 15);
      remember(w, "Wir haben zusammen Flugzeuge beobachtet.");
      break;
    case "schreiben":
    case "traurig":
    case "leer":
    case "bummeln":
    case "schlafen":
      break;
  }
}

function remember(w: World, s: string) {
  if (!w.today.includes(s)) w.today.push(s);
}

/** Ein Zeitschritt (WH-AK-02). Gibt eine Sprechblase zurück, wenn etwas Neues beginnt. */
export function step(w: World, dt: number, rand: () => number = Math.random): string | null {
  const before = dayOf(w.t);
  w.t += dt;
  const n = w.needs;
  const a = w.activity;
  const sleeping = a.kind === "schlafen";
  n.hunger = clamp(n.hunger - DECAY.hunger * dt * (sleeping ? 0.5 : 1));
  n.clean = clamp(n.clean - DECAY.clean * dt);
  n.fun = clamp(n.fun - DECAY.fun * dt * (sleeping ? 0.2 : 1));
  if (sleeping) n.energy = clamp(n.energy + (100 / 50) * dt);
  else n.energy = clamp(n.energy - DECAY.energy * dt * (isNight(w.t) ? 1.6 : 1));
  if (dayOf(w.t) !== before) newDay(w);
  // feste Mahlzeiten (WH-AK-34): nur wach und nicht zu spät; schläft er, fällt sie aus
  const due = mealDue(w.t);
  if (due > w.lastMeal) {
    w.lastMeal = due;
    const i = due - dayOf(w.t) * MEALS.length;
    const late = i >= 0 && timeOfDay(w.t) - MEALS[i]!.at > MEAL_LATE;
    if (i >= 0 && !sleeping && !late) {
      // beim Bummeln geht er gleich, sonst macht er erst fertig, was er gerade tut
      if (a.kind === "bummeln" || a.kind === "traurig") return startMeal(w, i, rand);
      w.pendingMeal = i;
    }
  }
  a.left -= dt;
  if (sleeping && n.energy >= 100 && !isNight(w.t)) a.left = 0;
  if (a.left > 0) return null;
  // zurück vom Stadtbummel (WH-AK-40): Spaß, vielleicht ein Brot, ein Satz für den Brief
  if (a.kind === "stadt") {
    const back = townBack(w, a);
    w.activity = chooseActivity(w, rand);
    return back;
  }
  // niemand an der Tür (WH-AK-36): zurück zu dem, was er vorher gemacht hat
  if (a.kind === "tuer") {
    w.activity = a.prev && a.prev.kind !== "tuer" ? a.prev : chooseActivity(w, rand);
    return a.bell ? RING_NOBODY : NOBODY;
  }
  finish(w, a);
  const pm = w.pendingMeal;
  w.pendingMeal = -1;
  if (pm >= 0 && timeOfDay(w.t) - MEALS[pm]!.at <= MEAL_WAIT && !isNight(w.t))
    return startMeal(w, pm, rand);
  w.activity = chooseActivity(w, rand);
  return ACT[w.activity.kind].text;
}

/** Neuer Tag: ggf. Brief vom Vortag (WH-AK-06) */
function newDay(w: World) {
  const day = dayOf(w.t);
  if (day > w.lastLetterDay) {
    const lines = w.today.slice(0, 2);
    const text = lines.length
      ? `Hallo! ${lines.join(" ")} Bis bald, dein ${w.name}`
      : `Hallo! Heute war ein ruhiger Tag. Ich habe aus dem Fenster geschaut. Bis bald, dein ${w.name}`;
    w.letters.push({ day, text, read: false });
    if (w.letters.length > 30) w.letters.shift();
    w.lastLetterDay = day;
  }
  w.today = [];
}

/** Einkaufen (WH-AK-03) */
export function shop(w: World, f: Food): string {
  if (foodCount(w) >= MAX_FOOD) return CUPBOARD_FULL;
  w.food[f] = (w.food[f] ?? 0) + 1;
  w.wantsShopping = false;
  befriend(w, 0.5);
  return `${FOODS[f].icon} ${FOODS[f].name} liegt im Schrank.`;
}

/** heute schon geschenkt? */
export function giftedToday(w: World, g: Gift): boolean {
  return w.giftsToday.day === dayOf(w.t) && w.giftsToday.given.includes(g);
}

/** Geschenk – jedes einmal pro Spieltag (WH-AK-04) */
export function giveGift(w: World, g: Gift): string {
  const day = dayOf(w.t);
  if (g === "flugzeug") {
    if (w.planeModel === "keins") return "Ein Flugzeugmodell? Das hast du noch gar nicht.";
    if (w.planeModel === "geschenkt") return "Das Flugzeugmodell gehört doch schon mir!";
    w.planeModel = "geschenkt";
  }
  if (w.giftsToday.day !== day) w.giftsToday = { day, given: [] };
  if (w.giftsToday.given.includes(g))
    return `${GIFTS[g].name} hat ${words(w).er} heute schon bekommen. Morgen wieder!`;
  w.giftsToday.given.push(g);
  w.lastGiftDay = day;
  if (!w.gifts.includes(g)) w.gifts.push(g);
  for (const [k, v] of Object.entries(GIFTS[g].effect) as [NeedKey, number][])
    w.needs[k] = clamp(w.needs[k] + v);
  remember(w, `Danke für das Geschenk (${GIFTS[g].name})!`);
  // das erste Geschenk am Tag zählt am meisten
  befriend(w, 2 / w.giftsToday.given.length);
  if (g === "flugzeug") return "✈️ Ein echtes Flugzeug – nur ganz klein! Danke!";
  return `${GIFTS[g].icon} Oh, ${GIFTS[g].name}! Danke!`;
}

const REQ: Record<Request, ActivityKind> = {
  musik: "musik",
  basteln: "basteln",
  vorlesen: "lesen",
  schlafen: "schlafen",
  spielen: "spielen",
  baden: "baden",
  flugzeuge: "flugzeuge",
  computer: "computer",
  stadt: "stadt",
  modellflug: "modellflug",
};

/** Anklopfen und bitten – immer mit Antwort (WH-AK-04) */
export function ask(
  w: World,
  r: Request,
  rand: () => number = Math.random,
): {
  ok: boolean;
  text: string;
} {
  const n = w.needs;
  const kind = REQ[r];
  let ok: boolean;
  let no = "Jetzt gerade nicht, vielleicht gleich.";
  if (r === "modellflug" && w.planeModel !== "geschenkt")
    return { ok: false, text: "Ich habe doch gar kein Flugzeugmodell …" };
  if (r === "schlafen") {
    ok = n.energy < 80 || isNight(w.t);
    no = "Ich bin noch gar nicht müde!";
  } else if (r === "stadt") {
    const why = townWeather(w);
    ok = why === null && n.energy >= 20 && n.hunger >= 20;
    no =
      why ??
      (n.energy < 20 ? "Jetzt nicht, ich bin so müde …" : "Erst brauche ich etwas zu essen.");
  } else if (r === "flugzeuge" || r === "computer") {
    ok = n.energy >= 20;
    no = "Jetzt nicht, ich bin so müde …";
  } else if (r === "baden") {
    ok = n.clean < 95;
    no = "Ich bin doch ganz sauber!";
  } else if (n.energy < 20) {
    ok = false;
    no = "Jetzt nicht, ich bin so müde …";
  } else if (n.hunger < 20) {
    ok = false;
    no = "Erst brauche ich etwas zu essen.";
  } else {
    const mood = (n.hunger + n.energy + n.fun + n.clean) / 4;
    ok = mood > 35 || rand() < 0.5;
  }
  if (!ok) return { ok, text: no };
  // mit offenem Dachboden schaut er durchs Teleskop
  const room =
    (kind === "flugzeuge" || kind === "computer") && atticOpen(w) ? "dachboden" : ACT[kind].room;
  w.activity = kind === "stadt" ? townWalk(w, rand) : { kind, room, left: ACT[kind].seconds };
  befriend(w, 1);
  const yes: Record<Request, string> = {
    musik: "Gern! Ich spiele dir etwas vor.",
    basteln: "Oh ja, ich bastle dir etwas!",
    vorlesen: "Setz dich, ich lese dir vor.",
    schlafen: "Gute Idee … gähn.",
    spielen: "Au ja, wir spielen!",
    baden: "Plitsch, platsch – ab in die Wanne!",
    flugzeuge: "Au ja, ich schau mal raus!",
    computer: "Mal sehen, was am Computer los ist!",
    stadt: "Au ja, ich geh ein bisschen bummeln!",
    modellflug: "Au ja – Brrrm, mein Flugzeug startet!",
  };
  return { ok, text: yes[r] };
}

/** Ruhe-Tätigkeiten und Ruhemoment stärken die Freundschaft ein bisschen */
export function befriend(w: World, by: number) {
  w.friendship = Math.min(100, w.friendship + by);
}
export const atticOpen = (w: World) => w.friendship >= ATTIC_AT;

/** Von selbst bummeln gehen (im Testmodus aus, damit Tests nicht zufällig draußen landen) */
export const TOWN = { auto: true };
/** Regen an manchen Tagen (immer gleich je Spieltag) */
export const rainy = (w: World) => (dayOf(w.t) * 7919 + 13) % 5 === 0;
/** Darf er gerade in die Stadt? null = ja, sonst der freundliche Grund */
export function townWeather(w: World): string | null {
  if (isNight(w.t)) return "Nachts bleibe ich lieber drin.";
  if (rainy(w)) return "Bei dem Regen? Lieber nicht!";
  return null;
}
/** Stadtbummel beginnen: Bäckerei, wenn im Schrank Platz ist (meistens), sonst Spielzeugladen */
export function townWalk(w: World, rand: () => number = Math.random): Activity {
  const shop: Shop = foodCount(w) < MAX_FOOD && rand() < 0.7 ? "baeckerei" : "spielzeug";
  return { kind: "stadt", room: "dachboden", left: ACT.stadt.seconds, shop };
}
/** Was er am Laden sagt */
export const SHOP_LINES: Record<Shop, string> = {
  baeckerei: "Mmh, hier riecht es nach frischen Brezeln!",
  spielzeug: "Oh, ein neuer Kreisel im Schaufenster!",
};
/** wieder da: Spaß +15 %, aus der Bäckerei ein Brot (wenn Platz ist) */
export function townBack(w: World, a: Activity): string {
  w.needs.fun = clamp(w.needs.fun + 15);
  remember(w, "Heute war ich in der Stadt bummeln.");
  if (a.shop === "baeckerei" && foodCount(w) < MAX_FOOD) {
    w.food.brot = (w.food.brot ?? 0) + 1;
    return "Wieder da! Ich habe ein Brot mitgebracht. 🍞";
  }
  return "Wieder da! Das war ein schöner Bummel.";
}

/** Direkt an die Wichteltür klopfen (WH-AK-36) */
export const KNOCK = { times: 3, within: 5, pause: 60 };
export const NOBODY = "Hallo? … Niemand da! Immer diese Klopf-Scherze!";
export const KNOCK_SLEEPY = "Mmh … wer klopft denn da mitten in der Nacht …";
export interface Knocks {
  /** Zeitpunkte der letzten Klopfer (Sekunden, Uhr des Spiels) */
  at: number[];
  /** bis dann macht Klopfen nur das Geräusch */
  pauseUntil: number;
}
export const newKnocks = (): Knocks => ({ at: [], pauseUntil: -Infinity });
/**
 * Einmal klopfen: „klopf“ (nichts weiter), „kommt“ (dritter Klopfer in 5 s – er kommt an
 * die Tür) oder „murmelt“ (schläft und murmelt nur). Freundschaft bleibt, wie sie ist.
 */
export function knockDoor(w: World, k: Knocks, now: number): "klopf" | "kommt" | "murmelt" {
  if (now < k.pauseUntil || w.activity.kind === "tuer") return "klopf";
  k.at = [...k.at.filter((t) => now - t < KNOCK.within), now];
  if (k.at.length < KNOCK.times) return "klopf";
  k.at = [];
  k.pauseUntil = now + KNOCK.pause;
  if (w.activity.kind === "schlafen") return "murmelt";
  w.activity = { kind: "tuer", room: "dachboden", left: ACT.tuer.seconds, prev: w.activity };
  return "kommt";
}

export const RING_NOBODY = "Ding-Dong? … Wieder keiner da! Klingelstreiche sind das!";
export const RING_SLEEPY = "Mmh … wer klingelt denn da mitten in der Nacht …";
/**
 * Klingeln (WH-AK-42): einmal reicht. „ding“ (nur Geräusch, z. B. in der Pause), „kommt“ oder
 * „murmelt“. Klopfen und Klingeln teilen sich die Pause.
 */
export function ringDoor(w: World, k: Knocks, now: number): "ding" | "kommt" | "murmelt" {
  if (now < k.pauseUntil || w.activity.kind === "tuer") return "ding";
  k.at = [];
  k.pauseUntil = now + KNOCK.pause;
  if (w.activity.kind === "schlafen") return "murmelt";
  w.activity = {
    kind: "tuer",
    room: "dachboden",
    left: ACT.tuer.seconds,
    prev: w.activity,
    bell: true,
  };
  return "kommt";
}

/** Wörter passend zu Wichtel-Mädchen oder -Junge (WH-AK-41) */
export function words(w: Pick<World, "girl">) {
  return w.girl
    ? { er: "sie", Er: "Sie", ihm: "ihr", wichtel: "Wichtelin", demWichtel: "der Wichtelin" }
    : { er: "er", Er: "Er", ihm: "ihm", wichtel: "Wichtel", demWichtel: "dem Wichtel" };
}

/** Nächste Ankunft auf der Flugtafel (nur die Teile, die der Wichtel braucht) */
export interface ArrivalsLike {
  arrivals: { time: number; city: string; status: string }[];
}
/** Was er am Computer sagt (WH-AK-37) */
export function computerLine(reply: ArrivalsLike | null): string {
  if (!reply) return "Mal sehen, wer in Düsseldorf landet … oh, das Internet schläft wohl.";
  const next = [...reply.arrivals]
    .filter((a) => a.city && a.status === "im Anflug")
    .sort((a, b) => a.time - b.time)[0];
  if (next) return `Gleich landet ein Flug aus ${next.city}!`;
  const any = reply.arrivals.find((a) => a.city);
  if (any) return `Eben ist ein Flug aus ${any.city} gelandet!`;
  return "Gerade landet niemand in Düsseldorf.";
}

/** Abwesenheit: höchstens ein Spieltag läuft nach, Bedürfnisse nie unter 20 % (WH-AK-05) */
export function catchUp(w: World, nowMs: number, rand: () => number = Math.random): number {
  const away = Math.max(0, (nowMs - w.savedAt) / 1000);
  const sim = Math.min(away, DAY);
  for (let s = 0; s < sim; s += 1) step(w, Math.min(1, sim - s), rand);
  for (const k of Object.keys(w.needs) as NeedKey[])
    w.needs[k] = Math.max(FLOOR_AFTER_ABSENCE, w.needs[k]);
  w.savedAt = nowMs;
  return sim;
}

export interface Store {
  get(k: string): string | null;
  set(k: string, v: string): void;
}

export function save(s: Store, w: World, nowMs = Date.now()) {
  try {
    s.set(KEY, JSON.stringify({ ...w, savedAt: nowMs }));
  } catch {
    /* Speicher gesperrt */
  }
}

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** Laden; kaputte Daten → null (dann neuer Wichtel, WH-AK-01) */
export function load(s: Store): World | null {
  try {
    const d = JSON.parse(s.get(KEY) ?? "null") as World | null;
    if (!d || d.v !== 1 || typeof d.name !== "string" || !num(d.t)) return null;
    if (!d.needs || !(["hunger", "energy", "fun", "clean"] as const).every((k) => num(d.needs[k])))
      return null;
    if (!(d.pet in PETS) || !(d.trait in TRAITS)) return null;
    const w = newWichtel({ name: d.name, hat: d.hat, pet: d.pet });
    return {
      ...w,
      ...d,
      hat: w.hat,
      girl: d.girl === true,
      food: d.food && typeof d.food === "object" ? d.food : {},
      gifts: Array.isArray(d.gifts) ? d.gifts.filter((g) => g in GIFTS) : [],
      giftsToday:
        d.giftsToday && num(d.giftsToday.day) && Array.isArray(d.giftsToday.given)
          ? { day: d.giftsToday.day, given: d.giftsToday.given.filter((g) => g in GIFTS) }
          : // ältere Spielstände: das eine Geschenk von heute zählt mit
            { day: num(d.lastGiftDay) ? d.lastGiftDay : -1, given: [] },
      letters: Array.isArray(d.letters) ? d.letters : [],
      today: Array.isArray(d.today) ? d.today : [],
      // an der Tür wird nicht gespeichert weitergeschaut (WH-AK-36)
      activity:
        d.activity && d.activity.kind in ACT && d.activity.kind !== "tuer"
          ? d.activity
          : w.activity,
      volume: num(d.volume) ? Math.max(0, Math.min(1, d.volume)) : 0.3,
      muted: d.muted === true,
      planesSeen: Array.isArray(d.planesSeen)
        ? [...new Set(d.planesSeen.filter((c) => (CATEGORIES as unknown[]).includes(c)))]
        : [],
      lights:
        d.lights && typeof d.lights === "object"
          ? Object.fromEntries(
              Object.entries(d.lights).filter(
                ([r, on]) => r in ROOMS && hasLight(r as Room) && on === true,
              ),
            )
          : {},
      savedAt: num(d.savedAt) ? d.savedAt : Date.now(),
      lastMeal: num(d.lastMeal) ? d.lastMeal : mealDue(d.t),
      wantsShopping: d.wantsShopping === true,
      lastComplaint: num(d.lastComplaint) ? d.lastComplaint : -1,
      pendingMeal:
        num(d.pendingMeal) && d.pendingMeal >= 0 && d.pendingMeal < MEALS.length
          ? d.pendingMeal
          : -1,
      advent:
        d.advent && num(d.advent.year) && Array.isArray(d.advent.open)
          ? {
              year: d.advent.year,
              open: [
                ...new Set(d.advent.open.filter((n) => Number.isInteger(n) && n >= 1 && n <= 24)),
              ],
            }
          : { year: 0, open: [] },
      xmasSaid: num(d.xmasSaid) ? d.xmasSaid : 0,
      planeModel:
        d.planeModel === "belohnung" || d.planeModel === "geschenkt" ? d.planeModel : "keins",
    };
  } catch {
    return null;
  }
}

/** Kirchenglocke (WH-AK-35): einmal am Tag zur Mittagszeit, kurz vor dem Mittagessen */
export const BELL_AT = 0.36;
/** Läutet sie zwischen `prev` und `now` (Spielzeit in Sekunden)? */
export function bellRings(prev: number, now: number): boolean {
  if (now <= prev || now - prev > DAY / 2) return false;
  const a = timeOfDay(prev);
  const b = timeOfDay(now);
  return a <= b ? a < BELL_AT && b >= BELL_AT : a < BELL_AT || b >= BELL_AT;
}
