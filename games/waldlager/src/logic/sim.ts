import { DAY, START_TIME, isNight, phaseOf } from "./daytime.ts";
import { BEAR, BEARS, SHEEP, SPECIES, UNICORN, speciesById } from "./species.ts";
import { rng } from "./rng.ts";
import { FIREWORK, STYLES, type Firework } from "./fireworks.ts";
import { XMAS, xmasTreesFor, type XmasTree } from "./season.ts";
import { SANTA, santaAt } from "./santa.ts";
import { COAT_COLD, DEFAULT_LOOK, foundText, type Look } from "./look.ts";
import {
  EBENEZER,
  EB_ENOUGH,
  EB_LINES,
  ebenezerPos,
  ebenezerSpot,
  pickLine,
  roamCells,
  tooMany,
  type Cell,
} from "./ebenezer.ts";
import {
  BASKET_BUSY,
  BASKET_DONE,
  BASKET_GIFTS,
  BASKET_KINDS,
  BASKET_THANKS,
  BASKET_UP,
  EXCUSES,
  GHOST,
  GHOST_ASK,
  GHOST_DAY,
  GHOST_DONE,
  GHOST_ITEMS,
  GHOST_STORY,
  GIFT_TEXT,
  LIGHTHOUSE,
  LIGHTHOUSE_FOUND,
  ghostSpot,
  inBeam,
  type BasketGift,
  type BasketKind,
} from "./visitors.ts";
import {
  FULL,
  RATES,
  FREEZE,
  drink,
  eatBerry,
  eatFood,
  fitnessFactor,
  speedFactor,
  stepNeeds,
  type Needs,
} from "./needs.ts";
import {
  BURROW,
  HUT,
  T,
  isFreshWater,
  debrisHint,
  directionName,
  idx,
  inside,
  reachable,
  terrainWalkable,
  type World,
} from "./world.ts";

/** Spielstand einer Welt (Spec: specs/games/waldlager.md). Reine Daten, serialisierbar. */
export const COLORS = ["#e74c3c", "#3498db", "#f1c40f", "#9b59b6", "#e67e22", "#1abc9c"] as const;
/** Gültige Spielerfarbe (WL-AK-31): genau `#rrggbb`, klein geschrieben */
export const isColor = (c: unknown): c is string =>
  typeof c === "string" && /^#[0-9a-f]{6}$/.test(c);
/** Alle Tierarten-IDs (Reihenfolge = Index im Netzwerk-Protokoll) */
export const ANIMALS: readonly string[] = SPECIES.map((x) => x.id);
export type AnimalKind = string;
export const UNICORN_CHANCE = 0.15;
export const LANDING = { seconds: 3, minPlaneDist: 60, bushDist: 6, trees: 10, treeDist: 15 };
export const RADIO_REACH = 2;
/** Hai: taucht in jedem 90-s-Zyklus 30 s lang auf */
export const SHARK = { cycle: 90, up: 30, max: 2 };
export const SIGHT = { day: 5, night: 2.5, fire: 6, hand: 4, flash: 7, lantern: 3, swarm: 1.5 };
/** Taschenlampe (WL-AK-79): leer in 90 s, Sonne lädt in 2 Min., Feuer in 5 Min.; Kegel 50° */
export const FLASH = { drain: 90, solar: 120, fire: 300, half: 25 };
export const HAND_LANTERN = { fireflies: 5 };
export const NIGHT_COLD = 1.5;
export const FLASH_EMPTY =
  "🔦 Der Akku ist leer. Morgen lädt ihn die Sonne wieder auf – oder langsam am Feuer.";

export const LIMITS = { wood: 30, berries: 20, food: 20 };
/** Essen: Sorte → Hunger + Prozent, Anzeige (WL-AK-42); nach Nährwert sortiert (WL-AK-101) */
export const FOODS = {
  mushrooms: { hunger: 8, icon: "🍄", one: "Pilz" },
  berries: { hunger: 12, icon: "🫐", one: "Beere" },
  apples: { hunger: 20, icon: "🍎", one: "Apfel" },
  coconuts: { hunger: 25, icon: "🥥", one: "Kokosnuss" },
  fish: { hunger: 30, icon: "🐟", one: "Fisch" },
  cans: { hunger: 35, icon: "🥫", one: "Dose" },
} as const;
export type FoodKind = keyof typeof FOODS;
export const FOOD_KINDS = Object.keys(FOODS) as FoodKind[];
/** Hütte, Äpfel, Pilze (WL-AK-39..41) */
export const HUT_CANS = { give: 2, refill: DAY };
export const APPLES = { give: 2, regrow: DAY / 2 };
export const MUSHROOMS = { per256: 60, regrow: DAY / 2 };
/** Einhorn-Wiehern: im Mittel alle 2 Minuten, nur wenn es nicht in Sichtweite ist (WL-AK-49) */
export const NEIGH = { every: 120, minDist: 12 };
export const COSTS = { tent: 8, fire: 3, bridge: 3, rod: 5 };
/** Angeln (WL-AK-54): Reichweite zur Fischstelle, Ruhezeit danach */
export const FISHING = { reach: 2.5, rest: DAY / 2 };
/** Holz ist knapp (WL-AK-87): jeder dritte gefällte Baum gibt 1 Holz */
export const TREE = { hits: 4, wood: 1, every: 3, regrow: DAY };
export const BUSH = { berries: 4, refill: DAY / 2 };
export const FIRE = { burn: 180, stoke: 120, max: 600, warm: 2.5 };
export const SPEED = { walk: 3, run: 5.5 };
/** Regenbogenspur des Einhorns (WL-AK-37): 10 Minuten sichtbar, höchstens 300 Felder */
export const TRAIL = { seconds: DAY, max: 300 };
const RADIUS = 0.3;
const REACH = 1.3;

export interface Player {
  /** Art des Tierfreunds (WL-AK-119), damit er Speichern/Laden übersteht */
  pal?: string;
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  fx: number;
  fy: number;
  needs: Needs;
  wood: number;
  berries: number;
  apples: number;
  mushrooms: number;
  cans: number;
  fish: number;
  /** Kokosnüsse von Palmen (WL-AK-91) */
  coconuts: number;
  /** Angel gebaut (WL-AK-54); die Axt hat man immer */
  rod: boolean;
  /** Hütte schon gesehen (Meldung nur einmal) */
  hutSeen: boolean;
  /** versteckte Hügelhöhle schon gefunden (WL-AK-64) */
  burrowSeen: boolean;
  /** Wichtelring (WL-AK-68): besessen, steckt gerade, verbrauchte Sekunden, abgenommen seit, gesperrt bis */
  ring: boolean;
  ringOn: boolean;
  ringUsed: number;
  ringOffAt: number | null;
  ringBlockedUntil: number | null;
  /** Spielzeit, zu der einem schwindelig wurde (nur fürs Wackeln, nicht gespeichert) */
  dizzyAt?: number;
  /** Feuerwerksraketen in der Tasche (WL-AK-65) */
  rockets: number;
  /** gefällte Bäume seit dem letzten Holz (0–2, WL-AK-87) */
  felled: number;
  /** Notfall-Ausrüstung (WL-AK-79): Akku 0–100, Lampe an, Erklärkarte gesehen */
  battery: number;
  flashOn: boolean;
  kitSeen: boolean;
  /** Handlaterne leuchtet bis (Spielzeit) oder null (WL-AK-86) */
  handLanternUntil: number | null;
  /** Steinkreis und Burgruine schon besucht (WL-AK-80) */
  stonesSeen: boolean;
  castleSeen: boolean;
  /** Leuchtturm (WL-AK-93): schon besucht, letzte Ausrede (nicht gespeichert), Korb */
  lighthouseSeen: boolean;
  excuse?: number;
  /** Ebenezer (WL-AK-98): letzte Antwort und wann gefragt wurde (nicht gespeichert) */
  ebLine?: number;
  ebAsks?: number[];
  basketDay: number;
  basketAt: number | null;
  basketKind: BasketKind | null;
  /** aufgehobene Sachen des Schlossgespensts (Nummern in GHOST_ITEMS, WL-AK-94) */
  relics: number[];
  /** Spieltag des letzten Tages-Hinweises in der Burg (nicht gespeichert) */
  ghostHintDay?: number;
  /** Wichtel-Aufträge (WL-AK-70): aktueller Wunsch, Spieltag des letzten Geschenks, Zahl, Tee */
  wish: Wish | null;
  wishDay: number;
  wishLast: WishKind | null;
  wishesDone: number;
  tea: number;
  /** gefangene Glühwürmchen (WL-AK-71, nicht gespeichert) */
  fireflies: number;
  /** Weihnachtszeit (WL-AK-75): Süßigkeiten, selbst gefundene Bäume und in welchem Jahr */
  sweets: number;
  xmasFound: number;
  xmasYear: number;
  /** Schneebälle in der Tasche (WL-AK-85) */
  snowballs: number;
  /** Spielzeit des letzten Wurfs und bis wann man gepudert ist (nicht gespeichert) */
  lastThrow?: number;
  snowyUntil?: number;
  /** Spielzeit der letzten eigenen Rakete (nicht gespeichert) */
  lastRocket?: number;
  tent: { x: number; y: number } | null;
  /** Aussehen (WL-AK-106) und in dieser Welt gefundene Kleidung (WL-AK-107) */
  look: Look;
  found: string[];
  /** Trinkflasche (WL-AK-102): Schlucke 0–5 */
  flask: number;
  /** Hängematte (WL-AK-103): Feld und die beiden Bäume, an denen sie hängt; null = in der Tasche */
  hammock: Hammock | null;
  sleeping: boolean;
  exhausted: boolean;
  moving: boolean;
  running: boolean;
  chop: { tree: number; hits: number } | null;
  /** Landeplatz (Zuhause ohne Zelt) */
  home: { x: number; y: number };
  /** Funkgerät aus dem Flugzeug (pro Welt) */
  radio: boolean;
  /** Inselkarte vom Leuchtturmwärter oder Hügel-Wichtel (WL-AK-110) */
  islandMap: boolean;
  /** Restzeit der Fallschirm-Landung in Sekunden */
  landing: number;
  /** Hardcore (WL-AK-114): Gefahr mit Grund und Restzeit; null = keine Gefahr */
  doom?: { cause: DoomCause; left: number } | null;
  /** Hardcore: Spiel vorbei mit Grund und überlebten Tagen */
  dead?: { cause: DoomCause; days: number; nights?: number } | null;
  /** Hardcore (WL-AK-118): überlebte Nächte und der Tag, bis zu dem gezählt ist */
  nights?: number;
  nightsDay?: number | null;
}

/** Hardcore (WL-AK-114): woran man stirbt */
export type DoomCause = "hunger" | "thirst" | "cold";
export const HARDCORE = { grace: 60 };
export const DOOM_WARN: Record<DoomCause, string> = {
  hunger: "💀 Du verhungerst! Iss schnell etwas – noch 60 s",
  thirst: "💀 Du verdurstest! Trink schnell etwas – noch 60 s",
  cold: "💀 Du erfrierst! Schnell ans Feuer oder ins Zelt – noch 60 s",
};
export const DOOM_DEAD: Record<DoomCause, string> = {
  hunger: "Du bist verhungert.",
  thirst: "Du bist verdurstet.",
  cold: "Du bist erfroren.",
};
export const DOOM_SAFE = "Puh, gerettet!";
export const doomCause = (n: Needs): DoomCause | null =>
  n.hunger <= 0 ? "hunger" : (n.thirst ?? 100) <= 0 ? "thirst" : n.warmth <= 0 ? "cold" : null;
export const hardcore = (s: State) => s.settings?.hardcore === true;

export interface Hammock {
  x: number;
  y: number;
  /** Baum-Indizes der beiden Bäume */
  a: number;
  b: number;
}

export interface Fire {
  id: number;
  x: number;
  y: number;
  until: number;
}

export interface Animal {
  kind: AnimalKind;
  x: number;
  y: number;
  tx: number;
  ty: number;
  fleeing: boolean;
  /** Nummer der Herde (nur Schafe, WL-AK-63) */
  herd?: number;
  /** Tierfreund von Spieler (id), folgt ihm (WL-AK-119) */
  friend?: string;
}

export interface State {
  total: number;
  /** Baum-Index → Zeitpunkt des Nachwachsens (Baumstumpf) */
  stumps: Record<number, number>;
  /** Beeren je Strauch */
  berries: number[];
  /** Strauch-Index → Zeitpunkt des Nachfüllens */
  refill: Record<number, number>;
  fires: Fire[];
  nextFire: number;
  animals: Animal[];
  players: Record<string, Player>;
  rand: number;
  /** aktueller Spieltag (für das Einhorn) */
  day: number;
  /** gebaute Brückenfelder (Feld-Index → 1) */
  bridges: Record<number, 1>;
  /** Regenbogenspur: Feld-Index → sichtbar bis (Spielzeit), wird nicht gespeichert */
  trail: Record<number, number>;
  /** Apfelbaum-Index → Zeitpunkt, ab dem wieder Äpfel dran sind */
  appleEmpty: Record<number, number>;
  /** Felder mit Pilz */
  mushrooms: number[];
  /** Zeitpunkte, an denen ein neuer Pilz wächst */
  mushroomRespawn: number[];
  /** gemeinsame Truhe in der Hütte (WL-AK-56); Dosen kommen täglich nach (hutRefill) */
  hutChest: Chest;
  hutRefill: number | null;
  /** Truhe je Zelt, nach Besitzer (WL-AK-56) */
  tentChests: Record<string, Chest>;
  /** ruhende Fischstellen: Index in world.fish → wieder da ab (WL-AK-54) */
  fishRest: Record<number, number>;
  /** Mitte je Schafherde (WL-AK-63); wird nicht gespeichert, nur beim Gastgeber gebraucht */
  herds: { x: number; y: number }[];
  /** Raketen in der Feuerwerkskiste der Hütte (WL-AK-65) */
  hutRockets: number;
  /** Schatztruhe in der Burgruine (WL-AK-80): Sachen und Raketen */
  castleChest: Chest;
  castleRockets: number;
  /** Feuerwerke am Himmel (nicht gespeichert) */
  fireworks: Firework[];
  nextFirework: number;
  /** gefangene Glühwürmchen je Schwarm in dieser Nacht (WL-AK-71, nicht gespeichert) */
  swarmCaught: Record<number, number>;
  /** Laternen (WL-AK-71) */
  lanterns: Lantern[];
  nextLantern: number;
  /** Weihnachtszeit (WL-AK-75): Bäume dieses Jahres und wer sie geöffnet hat; null = keine */
  xmas: Xmas | null;
  /** Welt-Einstellungen (WL-AK-111) */
  settings: WorldSettings;
  /** Ebenezer das ganze Jahr (Einstellung an) */
  ebAll: EbState | null;
  /** Geschenk vom Schlitten (WL-AK-117): liegt bis zum Öffnen bzw. zum nächsten */
  santaGift: { x: number; y: number; at: number } | null;
  /** letzte Fahrt, deren Geschenk schon behandelt wurde */
  santaGiftK: number;
  /** Schneemänner (WL-AK-76) */
  snowmen: Snowman[];
  nextSnowman: number;
  /** fliegende Schneebälle und Flocken-Wolken, wo sie zerstoben sind (WL-AK-85, nicht gespeichert) */
  balls: Ball[];
  nextBall: number;
  splashes: { x: number; y: number; at: number }[];
  /** dem Schlossgespenst zurückgegebene Sachen, in der Reihenfolge der Rückgabe (WL-AK-94) */
  ghostBack: number[];
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** schon geflogene Felder */
  dist: number;
  owner: string;
}

/** Einstellungen einer Welt (Version 1.35, WL-AK-111); fehlt ein Wert, gilt das alte Verhalten */
export interface WorldSettings {
  /** Ebenezer: an = ganzes Jahr, aus = nie, fehlt = nur in der Weihnachtszeit */
  ebenezer?: boolean;
  /** Hügelhöhle von Anfang an auf der Karte (Version 1.36, WL-AK-113) */
  burrowMap?: boolean;
  /** Hardcore (WL-AK-114): verhungern, verdursten, erfrieren beendet das Spiel */
  hardcore?: boolean;
  /** Weihnachtsmann fliegt im Dezember (WL-AK-115); fehlt = an */
  santa?: boolean;
  /** Inselkarte von Anfang an (WL-AK-116) */
  mapStart?: boolean;
}

/** Ebenezers Stelle: in der Weihnachtszeit im Xmas-Teil, ganzjährig in `ebAll` */
export interface EbState {
  eb?: Cell | null;
  ebMoves?: number;
  ebCells?: Cell[];
}

export interface Xmas {
  year: number;
  trees: XmasTree[];
  /** Baum-Nummer → wer die Geschenke geöffnet hat */
  opened: Record<number, string>;
  /** Ebenezer (WL-AK-98): aktuelle Stelle und wie oft er schon weggegangen ist */
  eb?: Cell | null;
  ebMoves?: number;
  /** Felder, auf denen er schlendert (aus der Stelle berechnet, nicht gespeichert) */
  ebCells?: Cell[];
}

export interface Snowman {
  id: number;
  x: number;
  y: number;
  owner: string;
  color: string;
  /** Mütze fliegt bis (Spielzeit) – nach einem Schneeball-Treffer */
  hatUntil?: number;
}

export interface Lantern {
  id: number;
  x: number;
  y: number;
  owner: string;
}

export interface Input {
  x: number;
  y: number;
  run: boolean;
}

function nextRand(s: State): number {
  s.rand = (s.rand + 0x6d2b79f5) | 0;
  let t = s.rand;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const COUNT = { haeufig: 3, selten: 2, "sehr-selten": 1 } as const;

/** Liegt das Feld im Lebensraum der Art? (Spawn; Wasser- und Hügeltiere bleiben auch dort) */
export function habitatOk(w: World, kind: string, x: number, y: number, strict = true): boolean {
  if (!inside(w, x, y)) return false;
  const sp = speciesById(kind);
  if (!sp) return false;
  const i = idx(w, x, y);
  switch (sp.habitat) {
    case "wasser":
      return nearWater(w, x, y, 3);
    case "huegel":
      return w.height[i]! >= 2;
    case "meer":
      return w.terrain[i] === T.SEA && nearLand(w, x, y, 5);
    case "strand":
      // Krebse bleiben auf Sand am Meer (fb_6hh2w8h7)
      return w.terrain[i] === T.SAND && nearSea(w, x, y, 3);
    case "wald":
      return !strict || w.terrain[i] === T.FOREST;
    case "wiese":
      return !strict || w.terrain[i] === T.GRASS || w.terrain[i] === T.SAND;
  }
}

function nearSea(w: World, x: number, y: number, r: number): boolean {
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++)
      if (inside(w, x + dx, y + dy) && w.terrain[idx(w, x + dx, y + dy)] === T.SEA) return true;
  return false;
}

function nearLand(w: World, x: number, y: number, r: number): boolean {
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if (inside(w, nx, ny) && w.terrain[idx(w, nx, ny)] !== T.SEA) return true;
    }
  return false;
}

function nearWater(w: World, x: number, y: number, r: number): boolean {
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > r) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (inside(w, nx, ny) && isFreshWater(w.terrain[idx(w, nx, ny)]!)) return true;
    }
  return false;
}

/** Nachtaktive Tiere sind am Morgen und tagsüber versteckt (WL-AK-19) */
export function hiddenAt(kind: string, total: number): boolean {
  if (kind === "hai") return ((total % SHARK.cycle) + SHARK.cycle) % SHARK.cycle >= SHARK.up;
  const ph = phaseOf(total);
  return speciesById(kind)?.time === "nacht" && (ph === "tag" || ph === "morgen");
}

/** Ist die Art gerade unterwegs? (WL-AK-35, fürs Tierbuch) */
export function activeAt(kind: string, total: number): boolean {
  if (kind === "hai") return !hiddenAt(kind, total);
  const ph = phaseOf(total);
  return speciesById(kind)?.time === "nacht"
    ? ph === "nacht" || ph === "daemmerung"
    : ph !== "nacht";
}

function spawn(w: World, s: State, kind: string, far: (x: number, y: number) => boolean): boolean {
  for (let tries = 0; tries < 400; tries++) {
    const x = Math.floor(nextRand(s) * w.size);
    const y = Math.floor(nextRand(s) * w.size);
    const sea = speciesById(kind)?.habitat === "meer";
    if ((!sea && !free(w, s, x, y)) || !habitatOk(w, kind, x, y) || !far(x, y)) continue;
    s.animals.push({ kind, x: x + 0.5, y: y + 0.5, tx: x + 0.5, ty: y + 0.5, fleeing: false });
    return true;
  }
  return false;
}

export function createState(w: World): State {
  const s: State = {
    total: START_TIME,
    stumps: {},
    berries: w.bushes.map(() => BUSH.berries),
    refill: {},
    fires: [],
    nextFire: 1,
    animals: [],
    players: {},
    rand: w.seed ^ 0x5eed,
    day: -1,
    bridges: {},
    trail: {},
    appleEmpty: {},
    mushrooms: [],
    mushroomRespawn: [],
    hutChest: { cans: HUT_CANS.give },
    hutRefill: null,
    tentChests: {},
    fishRest: {},
    herds: [],
    hutRockets: FIREWORK.hutStart,
    castleChest: { cans: CASTLE_START.cans },
    castleRockets: CASTLE_START.rockets,
    fireworks: [],
    nextFirework: 1,
    swarmCaught: {},
    lanterns: [],
    nextLantern: 1,
    xmas: null,
    settings: {},
    ebAll: null,
    santaGift: null,
    santaGiftK: -1,
    snowmen: [],
    nextSnowman: 1,
    balls: [],
    nextBall: 1,
    splashes: [],
    ghostBack: [],
  };
  const awayFromStart = (x: number, y: number) => Math.hypot(x - w.start.x, y - w.start.y) >= 6;
  const scale = Math.max(1, Math.min(4, Math.round(w.size / 128)));
  for (const sp of SPECIES) {
    if (sp.id === UNICORN || sp.id === SHEEP || sp.id === BEAR) continue;
    const n =
      sp.id === "hai"
        ? SHARK.max
        : sp.rarity === "selten"
          ? 1 + Math.floor(nextRand(s) * COUNT.selten)
          : sp.rarity === "haeufig"
            ? COUNT.haeufig * scale
            : COUNT[sp.rarity];
    for (let k = 0; k < n; k++)
      if (!spawn(w, s, sp.id, awayFromStart) && k === 0) spawn(w, s, sp.id, () => true);
  }
  newDay(w, s);
  // Pilze erst danach, damit Tiere und Einhorn gleich bleiben wie vorher (WL-AK-41)
  const shrooms = Math.max(4, Math.round(MUSHROOMS.per256 * (w.size / 256) ** 2));
  for (let k = 0; k < shrooms; k++) growMushroom(w, s);
  spawnHerds(w, s);
  spawnBears(w, s, awayFromStart);
  return s;
}

/** Genau zwei Braunbären im Wald (WL-AK-104); eigener Zufall, damit alles andere gleich bleibt */
function spawnBears(w: World, s: State, far: (x: number, y: number) => boolean) {
  const r = rng(w.seed ^ 0xbea2);
  let n = 0;
  for (let tries = 0; tries < 20000 && n < BEARS; tries++) {
    const x = Math.floor(r() * w.size);
    const y = Math.floor(r() * w.size);
    const strict = tries < 15000;
    if (!free(w, s, x, y) || !habitatOk(w, BEAR, x, y, strict) || (strict && !far(x, y))) continue;
    if (s.animals.some((a) => a.kind === BEAR && Math.hypot(a.x - x, a.y - y) < 20) && strict)
      continue;
    s.animals.push({
      kind: BEAR,
      x: x + 0.5,
      y: y + 0.5,
      tx: x + 0.5,
      ty: y + 0.5,
      fleeing: false,
    });
    n++;
  }
}

export const HERDS = {
  per256: 2,
  min: 7,
  max: 13,
  spread: 3,
  startDist: 15,
  gap: 30,
  step: 2,
  wait: 4,
};

/** Schafherden mit eigenem Zufall, damit alles andere bleibt, wie es war (WL-AK-63) */
function spawnHerds(w: World, s: State) {
  const rand = rng(w.seed ^ 0x53686565);
  const want = Math.max(1, Math.round(HERDS.per256 * (w.size / 256) ** 2));
  const grassFree = (x: number, y: number) =>
    inside(w, x, y) && w.terrain[idx(w, x, y)] === T.GRASS && free(w, s, x, y);
  for (let tries = 0; tries < 4000 && s.herds.length < want; tries++) {
    const cx = Math.floor(rand() * w.size);
    const cy = Math.floor(rand() * w.size);
    if (!grassFree(cx, cy)) continue;
    if (Math.hypot(cx - w.start.x, cy - w.start.y) < HERDS.startDist) continue;
    if (s.herds.some((h) => Math.hypot(h.x - cx - 0.5, h.y - cy - 0.5) < HERDS.gap)) continue;
    const cells: [number, number][] = [];
    for (let dy = -HERDS.spread; dy <= HERDS.spread; dy++)
      for (let dx = -HERDS.spread; dx <= HERDS.spread; dx++)
        if (Math.hypot(dx, dy) <= HERDS.spread && grassFree(cx + dx, cy + dy))
          cells.push([cx + dx, cy + dy]);
    if (cells.length < HERDS.max) continue;
    const n = HERDS.min + Math.floor(rand() * (HERDS.max - HERDS.min + 1));
    const herd = s.herds.length;
    s.herds.push({ x: cx + 0.5, y: cy + 0.5 });
    for (let k = 0; k < n; k++) {
      const [x, y] = cells.splice(Math.floor(rand() * cells.length), 1)[0]!;
      s.animals.push({
        kind: SHEEP,
        x: x + 0.5,
        y: y + 0.5,
        tx: x + 0.5,
        ty: y + 0.5,
        fleeing: false,
        herd,
      });
    }
  }
}

/** Herdenmitte zieht weiter, aber nur über Wiese und erst, wenn die Herde beisammen ist */
function stepHerds(w: World, s: State, dt: number, night: boolean) {
  if (night) return;
  s.herds.forEach((h, k) => {
    if (nextRand(s) >= dt * 0.03) return;
    const members = s.animals.filter((a) => a.herd === k);
    if (members.some((a) => Math.hypot(a.x - h.x, a.y - h.y) > HERDS.wait)) return;
    const ang = nextRand(s) * Math.PI * 2;
    const nx = h.x + Math.cos(ang) * HERDS.step;
    const ny = h.y + Math.sin(ang) * HERDS.step;
    const fx = Math.floor(nx);
    const fy = Math.floor(ny);
    if (inside(w, fx, fy) && w.terrain[idx(w, fx, fy)] === T.GRASS && free(w, s, fx, fy)) {
      h.x = nx;
      h.y = ny;
    }
  });
}

/** Neuer Spieltag: altes Einhorn geht, mit 15 % Chance kommt ein neues (WL-AK-20) */
export function newDay(w: World, s: State) {
  s.day = Math.floor(s.total / DAY);
  s.animals = s.animals.filter((a) => a.kind !== UNICORN);
  if (nextRand(s) >= UNICORN_CHANCE) return;
  const players = Object.values(s.players);
  const far = (x: number, y: number) =>
    w.terrain[idx(w, x, y)] === T.GRASS &&
    players.every((p) => Math.hypot(p.x - x, p.y - y) > 25) &&
    Math.hypot(x - w.start.x, y - w.start.y) > (players.length ? 0 : 25);
  spawn(w, s, UNICORN, far);
}

/** Zufälliger Landeplatz: frei, weit weg vom Flugzeug, Beeren in der Nähe (WL-AK-23) */
export function landingSpot(w: World, s: State): { x: number; y: number } {
  const minDist = Math.min(LANDING.minPlaneDist, w.size * 0.23);
  const treesNear = (x: number, y: number) => {
    let n = 0;
    for (let dy = -LANDING.treeDist; dy <= LANDING.treeDist; dy++)
      for (let dx = -LANDING.treeDist; dx <= LANDING.treeDist; dx++)
        if (
          inside(w, x + dx, y + dy) &&
          w.treeAt[idx(w, x + dx, y + dy)] &&
          dx * dx + dy * dy <= LANDING.treeDist ** 2
        )
          n++;
    return n;
  };
  let fallback: { x: number; y: number } | null = null;
  for (let tries = 0; tries < 5000; tries++) {
    const x = Math.floor(nextRand(s) * w.size);
    const y = Math.floor(nextRand(s) * w.size);
    if (!free(w, s, x, y)) continue;
    const t = w.terrain[idx(w, x, y)];
    if (t === T.FORD || t === T.BRIDGE) continue;
    if (Math.hypot(x - w.plane.x, y - w.plane.y) < minDist) continue;
    if (treesNear(x, y) < LANDING.trees) continue;
    fallback ??= { x, y };
    if (w.bushes.some((b) => Math.hypot(b.x - x, b.y - y) <= LANDING.bushDist)) return { x, y };
  }
  return fallback ?? { x: w.start.x, y: w.start.y };
}

export function addPlayer(
  w: World,
  s: State,
  id: string,
  name: string,
  color: string,
  home = landingSpot(w, s),
): Player {
  const p: Player = {
    id,
    name: name.trim().slice(0, 12) || "Wanderer",
    color,
    x: home.x + 0.5,
    y: home.y + 0.5,
    fx: 1,
    fy: 0,
    needs: { ...FULL },
    wood: 0,
    berries: 0,
    apples: 0,
    mushrooms: 0,
    cans: 0,
    fish: 0,
    coconuts: 0,
    rod: false,
    hutSeen: false,
    burrowSeen: false,
    ring: false,
    ringOn: false,
    ringUsed: 0,
    ringOffAt: null,
    ringBlockedUntil: null,
    rockets: 0,
    felled: 0,
    battery: 100,
    flashOn: false,
    kitSeen: false,
    handLanternUntil: null,
    stonesSeen: false,
    castleSeen: false,
    lighthouseSeen: false,
    basketDay: -1,
    basketAt: null,
    basketKind: null,
    relics: [],
    wish: null,
    wishDay: -1,
    wishLast: null,
    wishesDone: 0,
    tea: 0,
    fireflies: 0,
    sweets: 0,
    xmasFound: 0,
    xmasYear: 0,
    snowballs: 0,
    tent: null,
    flask: FLASK.sips,
    hammock: null,
    look: { ...DEFAULT_LOOK },
    found: [],
    sleeping: false,
    exhausted: false,
    moving: false,
    running: false,
    chop: null,
    home,
    radio: false,
    // Karte von Anfang an (WL-AK-116)
    islandMap: s.settings?.mapStart === true,
    landing: LANDING.seconds,
    doom: null,
    dead: null,
    nights: 0,
    nightsDay: null,
  };
  s.players[id] = p;
  return p;
}

export const isStump = (s: State, tree: number) => s.stumps[tree] !== undefined;
/** Hängen gerade Äpfel am Baum? (WL-AK-40) */
export const hasApples = (w: World, s: State, tree: number) =>
  !!w.trees[tree]?.apple &&
  !isStump(s, tree) &&
  (s.appleEmpty[tree] === undefined || s.appleEmpty[tree]! <= s.total);
/** Hängen gerade Kokosnüsse an der Palme? (WL-AK-91) */
export const hasCoconuts = (w: World, s: State, tree: number) =>
  !!w.trees[tree]?.palm &&
  !isStump(s, tree) &&
  (s.appleEmpty[tree] === undefined || s.appleEmpty[tree]! <= s.total);
export const COCONUTS = { give: 1, regrow: DAY / 2 };
const isHut = (w: World, x: number, y: number) =>
  (w.hut.x === x && w.hut.y === y) || (w.burrow?.x === x && w.burrow?.y === y);

/** Pilz auf einem zufälligen freien Waldfeld wachsen lassen (WL-AK-41) */
export function growMushroom(w: World, s: State): boolean {
  const taken = new Set(s.mushrooms);
  const bush = new Set(w.bushes.map((b) => idx(w, b.x, b.y)));
  for (let k = 0; k < 400; k++) {
    const x = Math.floor(nextRand(s) * w.size);
    const y = Math.floor(nextRand(s) * w.size);
    const i = idx(w, x, y);
    if (w.terrain[i] !== T.FOREST || w.treeAt[i] || bush.has(i) || taken.has(i)) continue;
    if (!free(w, s, x, y)) continue;
    s.mushrooms.push(i);
    return true;
  }
  return false;
}
const fireAt = (s: State, x: number, y: number) => s.fires.find((f) => f.x === x && f.y === y);
const hammockAt = (s: State, x: number, y: number) =>
  Object.values(s.players).some((p) => p.hammock && p.hammock.x === x && p.hammock.y === y);
const tentAt = (s: State, x: number, y: number) =>
  Object.values(s.players).some((p) => p.tent && p.tent.x === x && p.tent.y === y);

/** Feld frei begehbar (WL-AK-02): kein Wasser/Fels, kein stehender Baum, kein Zelt, kein Feuer. */
export function free(w: World, s: State, x: number, y: number): boolean {
  if (!inside(w, x, y)) return false;
  const i = idx(w, x, y);
  if (!terrainWalkable(w.terrain[i]!) && !(w.terrain[i] === T.WATER && s.bridges[i])) return false;
  if (isHut(w, x, y)) return false;
  if (s.lanterns?.some((l) => l.x === x && l.y === y)) return false;
  if (landmarkCells(w).has(i)) return false;
  if (s.snowmen?.some((m) => m.x === x && m.y === y)) return false;
  if (s.xmas?.trees.some((t) => t.x === x && t.y === y)) return false;
  if (s.santaGift && s.santaGift.x === x && s.santaGift.y === y) return false;
  const tree = w.treeAt[i]!;
  // umgeknickte Bäume der Absturz-Schneise sind begehbar (WL-AK-46)
  if (tree && !isStump(s, tree - 1) && !w.trees[tree - 1]!.fallen) return false;
  return !tentAt(s, x, y) && !fireAt(s, x, y) && !hammockAt(s, x, y);
}

function canStand(w: World, s: State, x: number, y: number): boolean {
  for (const [dx, dy] of [
    [-RADIUS, -RADIUS],
    [RADIUS, -RADIUS],
    [-RADIUS, RADIUS],
    [RADIUS, RADIUS],
  ] as const)
    if (!free(w, s, Math.floor(x + dx), Math.floor(y + dy))) return false;
  return true;
}

/** Bewegt mit Gleiten an Hindernissen entlang. */
function moveBody(
  w: World,
  s: State,
  b: { x: number; y: number },
  dx: number,
  dy: number,
  ok: (x: number, y: number) => boolean = () => true,
) {
  if (canStand(w, s, b.x + dx, b.y) && ok(Math.floor(b.x + dx), Math.floor(b.y))) b.x += dx;
  if (canStand(w, s, b.x, b.y + dy) && ok(Math.floor(b.x), Math.floor(b.y + dy))) b.y += dy;
}

/** Bildschirm-Eingabe (rechts/unten) → Kachel-Richtung (isometrisch). */
export function screenToTile(sx: number, sy: number): [number, number] {
  return [(sx + sy) / Math.SQRT2, (sy - sx) / Math.SQRT2];
}

export function movePlayer(w: World, s: State, p: Player, input: Input, dt: number) {
  const len = Math.hypot(input.x, input.y);
  if (p.landing > 0 || p.dead) {
    p.moving = false;
    p.running = false;
    return;
  }
  p.moving = len > 0.15 && !p.sleeping;
  if (len > 0.15 && p.sleeping) wakeUp(w, s, p);
  if (!p.moving) {
    p.running = false;
    return;
  }
  p.chop = null;
  const n = Math.min(1, len);
  const [tx, ty] = screenToTile(input.x / len, input.y / len);
  p.fx = tx;
  p.fy = ty;
  p.running = input.run && !p.exhausted;
  const speed = (p.running ? SPEED.run : SPEED.walk) * speedFactor(p.needs);
  const step = speed * n * dt;
  // kleine Schritte gegen Tunneln
  const parts = Math.ceil(step / 0.2);
  for (let k = 0; k < parts; k++) moveBody(w, s, p, (tx * step) / parts, (ty * step) / parts);
}

export const atFire = (s: State, p: { x: number; y: number }) =>
  s.fires.some(
    (f) => f.until > s.total && Math.hypot(f.x + 0.5 - p.x, f.y + 0.5 - p.y) <= FIRE.warm,
  );

/** Aufstehen: aus der Hängematte aufs Ausstiegsfeld; eingeschlossen → befreien (WL-AK-109) */
export function wakeUp(w: World, s: State, p: Player) {
  if (p.sleeping && p.hammock && nearOwnHammock(p)) {
    const h = p.hammock;
    const out = exitSpot(w, s, h, p);
    p.x = out.x + 0.5;
    p.y = out.y + 0.5;
    p.fx = out.x - h.x;
    p.fy = out.y - h.y;
  }
  p.sleeping = false;
  unstick(w, s, p);
}

/** Kommt man von Feld (x, y) mindestens `far` Felder weit? (WL-AK-109) */
export function canEscape(w: World, s: State, x: number, y: number, far = 10): boolean {
  if (!free(w, s, x, y)) return false;
  const seen = new Set<number>([y * w.size + x]);
  let front: [number, number][] = [[x, y]];
  for (let d = 0; d < far; d++) {
    const next: [number, number][] = [];
    for (const [cx, cy] of front)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = cx + dx;
        const ny = cy + dy;
        const k = ny * w.size + nx;
        if (seen.has(k) || !free(w, s, nx, ny)) continue;
        seen.add(k);
        next.push([nx, ny]);
      }
    if (!next.length) return false;
    if (seen.size > 2000) return true;
    front = next;
  }
  return true;
}

/** Nächstes freies Feld mit Weg nach draußen */
function nearEscape(w: World, s: State, x: number, y: number) {
  for (let r = 0; r < 30; r++) {
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const d = Math.hypot(dx, dy);
        if (d < bd && canEscape(w, s, x + dx, y + dy)) {
          bd = d;
          best = { x: x + dx, y: y + dy };
        }
      }
    if (best) return best;
  }
  return { x: w.start.x, y: w.start.y };
}

/** Steht die Figur eingeschlossen, kommt sie aufs nächste Feld mit Weg nach draußen */
export function unstick(w: World, s: State, p: { x: number; y: number }) {
  const x = Math.floor(p.x);
  const y = Math.floor(p.y);
  if (canEscape(w, s, x, y)) return;
  const o = nearEscape(w, s, x, y);
  p.x = o.x + 0.5;
  p.y = o.y + 0.5;
}

/** Ausstiegsfeld der Hängematte: quer zur Lücke, nie schräg, mit Weg nach draußen */
export function exitSpot(w: World, s: State, h: Hammock, near: { x: number; y: number }) {
  const yAxis = w.trees[h.a]?.x === h.x; // Bäume oben und unten → seitlich aussteigen
  const cand = (
    yAxis
      ? [h.x - 1, h.x + 1].map((x) => ({ x, y: h.y }))
      : [h.y - 1, h.y + 1].map((y) => ({ x: h.x, y }))
  ).sort(
    (a, b) =>
      Math.hypot(a.x + 0.5 - near.x, a.y + 0.5 - near.y) -
      Math.hypot(b.x + 0.5 - near.x, b.y + 0.5 - near.y),
  );
  return cand.find((c) => canEscape(w, s, c.x, c.y)) ?? nearEscape(w, s, h.x, h.y);
}

export interface GameEvent {
  player: string;
  text: string;
  /** leise Meldung: überschreibt keine gerade sichtbare andere Meldung (Duft, WL-AK-92) */
  quiet?: boolean;
}

/** Ein Zeitschritt der Welt: Uhr, Nachwachsen, Feuer, Tiere, Leisten (WL-AK-03..09). */
export function stepWorld(w: World, s: State, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  const players = Object.values(s.players);
  const night = isNight(s.total);
  const allAsleep = players.length > 0 && players.every((p) => p.sleeping);
  s.total += dt * (allAsleep && night ? 4 : 1);
  if (Math.floor(s.total / DAY) !== s.day) {
    newDay(w, s);
    // Morgen: Schwärme wieder voll, gefangene Glühwürmchen fliegen davon (WL-AK-71)
    s.swarmCaught = {};
    for (const p of players)
      if (p.fireflies > 0) {
        p.fireflies = 0;
        events.push({ player: p.id, text: FIREFLIES_GONE });
      }
  }
  s.fireworks = s.fireworks.filter((f) => s.total - f.at < FIREWORK.rise + FIREWORK.burst);
  stepBalls(w, s, dt, events);
  for (const [k, at] of Object.entries(s.stumps)) if (at <= s.total) delete s.stumps[Number(k)];
  for (const [k, at] of Object.entries(s.refill))
    if (at <= s.total) {
      s.berries[Number(k)] = BUSH.berries;
      delete s.refill[Number(k)];
    }
  // Hütte, Äpfel, Pilze (WL-AK-39..41)
  if (s.hutRefill !== null && s.hutRefill <= s.total) {
    const room = CHEST.hut - chestCount(s.hutChest) + (s.hutChest.cans ?? 0);
    s.hutChest.cans = Math.max(s.hutChest.cans ?? 0, Math.min(HUT_CANS.give, room));
    s.hutRefill = null;
  }
  for (const [k, at] of Object.entries(s.appleEmpty))
    if (at <= s.total) delete s.appleEmpty[Number(k)];
  if (s.mushroomRespawn.some((t) => t <= s.total)) {
    const due = s.mushroomRespawn.filter((t) => t <= s.total).length;
    s.mushroomRespawn = s.mushroomRespawn.filter((t) => t > s.total);
    for (let k = 0; k < due; k++) growMushroom(w, s);
  }
  stepAnimals(w, s, dt, night);
  for (const p of players) {
    if (p.dead) continue;
    if (p.landing > 0) p.landing = Math.max(0, p.landing - dt);
    // Funkgerät im Flugzeug (WL-AK-24)
    // Einhorn wiehern hören (Feedback fb_7rnu4uip, WL-AK-49)
    const uni = s.animals.find((a) => a.kind === UNICORN);
    if (
      uni &&
      !p.sleeping &&
      Math.hypot(uni.x - p.x, uni.y - p.y) > NEIGH.minDist &&
      nextRand(s) < dt / NEIGH.every
    )
      events.push({
        player: p.id,
        text: `🦄 Du hörst ein Einhorn wiehern – irgendwo im ${directionName(uni.x - p.x, uni.y - p.y)}!`,
      });
    if (!p.hutSeen && Math.hypot(w.hut.x + 0.5 - p.x, w.hut.y + 0.5 - p.y) <= HUT.see) {
      p.hutSeen = true;
      events.push({
        player: p.id,
        text: "Eine verlassene Hütte! In der Kiste ist vielleicht etwas zu essen.",
      });
    }
    // versteckte Hügelhöhle (WL-AK-64): kein Hinweis vorher, Meldung genau einmal;
    // der Wichtel schenkt jeder Figur einmal einen Ring (WL-AK-68)
    const atBurrow =
      w.burrow &&
      w.burrow.x >= 0 &&
      Math.hypot(w.burrow.x + 0.5 - p.x, w.burrow.y + 0.5 - p.y) <= BURROW.see;
    if (atBurrow && (!p.burrowSeen || !p.ring || !hasMap(p))) {
      const parts: string[] = [];
      if (!p.burrowSeen) parts.push(BURROW_FOUND);
      if (!p.ring) parts.push(RING_GIFT);
      if (!hasMap(p)) {
        parts.push(MAP_FROM_BURROW);
        p.islandMap = true;
      }
      p.burrowSeen = true;
      p.ring = true;
      events.push({ player: p.id, text: parts.join(" ") });
    }
    stepRing(s, p, dt, events);
    // Duft-Hinweis zur Hügelhöhle (WL-AK-92): nur bis zum Fund, nicht nachts, nicht zu nah
    if (
      !p.burrowSeen &&
      !p.sleeping &&
      w.burrow &&
      w.burrow.x >= 0 &&
      !night &&
      Math.hypot(w.burrow.x + 0.5 - p.x, w.burrow.y + 0.5 - p.y) > SCENT.minDist &&
      nextRand(s) < dt / SCENT.every
    )
      events.push({
        player: p.id,
        text: `🍵 Es riecht nach frischem Kräutertee … irgendwo im ${directionName(w.burrow.x + 0.5 - p.x, w.burrow.y + 0.5 - p.y)}.`,
        quiet: true,
      });
    // Steinkreis und Burgruine: Meldung beim ersten Besuch (WL-AK-80)
    const sc = w.stoneCircle;
    if (sc && !p.stonesSeen && Math.hypot(sc.x + 0.5 - p.x, sc.y + 0.5 - p.y) <= LANDMARK_SEE) {
      p.stonesSeen = true;
      events.push({ player: p.id, text: STONES_FOUND });
    }
    const ca = w.castle;
    let castleEv: GameEvent | null = null;
    if (
      ca &&
      !p.castleSeen &&
      Math.hypot(ca.chest.x + 0.5 - p.x, ca.chest.y + 0.5 - p.y) <= LANDMARK_SEE
    ) {
      p.castleSeen = true;
      // tagsüber gleich mit dem Hinweis aufs Gespenst, damit keine Meldung die andere verdrängt
      const hint = !isNight(s.total) && !ghostHappy(s);
      if (hint) p.ghostHintDay = dayOfTotal(s.total);
      castleEv = { player: p.id, text: hint ? `${CASTLE_FOUND} ${GHOST_DAY}` : CASTLE_FOUND };
      events.push(castleEv);
    }
    // Dicke Jacke in der Schatztruhe der Burgruine (WL-AK-107)
    // (gleich mit der Burg-Meldung, damit keine Meldung die andere verdrängt)
    if (chestNear(w, s, p)?.where === "castle" && find(p, "dickjacke")) {
      const t = `In der Schatztruhe liegt eine dicke Jacke! ${foundText("dickjacke")}`;
      if (castleEv) castleEv.text += ` ${t}`;
      else events.push({ player: p.id, text: t });
    }
    stepVisitors(w, s, p, events);
    if (!p.radio && nearPlane(w, p)) {
      p.radio = true;
      events.push({
        player: p.id,
        text: "📻 Du hast ein Funkgerät gefunden – jetzt hast du eine Karte der Insel!",
      });
    }
    // Hängematte fällt, wenn einer ihrer Bäume gefällt wurde (WL-AK-103)
    if (p.hammock && (isStump(s, p.hammock.a) || isStump(s, p.hammock.b))) {
      if (p.sleeping && Math.hypot(p.hammock.x + 0.5 - p.x, p.hammock.y + 0.5 - p.y) <= REACH + 0.3)
        wakeUp(w, s, p);
      p.hammock = null;
      events.push({ player: p.id, text: HAMMOCK_FELL });
    }
    const wasThirsty = (p.needs.thirst ?? 100) <= 0;
    const wasCold = p.needs.warmth < FREEZE;
    p.needs = stepNeeds(p.needs, dt, {
      night,
      running: p.running,
      moving: p.moving,
      sleeping: p.sleeping,
      atFire: atFire(s, p),
      cold: night || phaseOf(s.total) === "daemmerung",
      coldFactor: (night ? NIGHT_COLD : 1) * (p.look.top === "dickjacke" ? COAT_COLD : 1),
    });
    stepFlash(s, p, dt, events);
    if (p.handLanternUntil !== null && p.handLanternUntil <= s.total) p.handLanternUntil = null;
    if (!wasThirsty && p.needs.thirst <= 0) events.push({ player: p.id, text: THIRSTY });
    if (!wasCold && p.needs.warmth < FREEZE)
      events.push({ player: p.id, text: "🥶 Dir ist kalt – mach ein Feuer oder geh ins Zelt!" });
    if (stepDoom(s, p, dt, events)) continue;
    if (p.needs.fitness <= 0) p.exhausted = true;
    if (p.exhausted && p.needs.fitness >= 20) p.exhausted = false;
    if (p.sleeping && p.needs.rest >= 100) {
      wakeUp(w, s, p);
      events.push({ player: p.id, text: "Ausgeschlafen!" });
    }
    if (p.needs.rest <= 0 && !p.sleeping) {
      // WL-AK-04: einschlafen, am Zelt, an der Hängematte (WL-AK-103) bzw. Startpunkt aufwachen
      const home = p.tent
        ? nearFree(w, s, p.tent.x, p.tent.y)
        : p.hammock
          ? nearFree(w, s, p.hammock.x, p.hammock.y)
          : nearFree(w, s, p.home.x, p.home.y, true);
      p.x = home.x + 0.5;
      p.y = home.y + 0.5;
      p.needs = { ...p.needs, rest: 50 };
      p.chop = null;
      events.push({ player: p.id, text: "Du bist vor Müdigkeit eingeschlafen …" });
    }
  }
  return events;
}

/** Abstand zum nächsten Wrack-Feld */
export function nearPlane(w: World, p: { x: number; y: number }): boolean {
  return w.plane.cells.some(
    ([cx, cy]) => Math.max(Math.abs(cx + 0.5 - p.x), Math.abs(cy + 0.5 - p.y)) <= RADIO_REACH + 0.5,
  );
}

function nearFree(w: World, s: State, x: number, y: number, self = false) {
  if (self && free(w, s, x, y)) return { x, y };
  for (let r = 1; r < 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++)
        if (free(w, s, x + dx, y + dy)) return { x: x + dx, y: y + dy };
  return { x: w.start.x, y: w.start.y };
}

/** Einhorn-Spur auf dem Feld (x, y) setzen; Abgelaufenes und Überzähliges fliegt raus (WL-AK-37) */
export function markTrail(w: World, s: State, x: number, y: number) {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  if (!inside(w, fx, fy)) return;
  for (const [k, until] of Object.entries(s.trail)) if (until <= s.total) delete s.trail[Number(k)];
  s.trail[idx(w, fx, fy)] = s.total + TRAIL.seconds;
  const keys = Object.keys(s.trail);
  if (keys.length > TRAIL.max)
    keys
      .map(Number)
      .sort((a, b) => s.trail[a]! - s.trail[b]!)
      .slice(0, keys.length - TRAIL.max)
      .forEach((k) => delete s.trail[k]);
}

function stepAnimals(w: World, s: State, dt: number, night: boolean) {
  const players = Object.values(s.players);
  stepHerds(w, s, dt, night);
  for (const a of s.animals) {
    if (a.friend !== undefined) {
      const owner = s.players[a.friend];
      // nachtaktive Freunde gehen am Morgen ihrer Wege; ohne Spieler keine Freundschaft
      if (!owner || hiddenAt(a.kind, s.total)) {
        if (owner) delete owner.pal;
        delete a.friend;
      } else {
        followOwner(w, s, a, owner, dt);
        continue;
      }
    }
    if (hiddenAt(a.kind, s.total)) continue;
    const h = a.herd !== undefined ? s.herds[a.herd] : undefined;
    // Schafe: Ziel zu weit von der Herdenmitte → neues Ziel bei der Herde
    if (h && !a.fleeing && Math.hypot(a.tx - h.x, a.ty - h.y) > HERDS.spread) {
      a.tx = h.x + (nextRand(s) - 0.5) * 2 * HERDS.spread * 0.7;
      a.ty = h.y + (nextRand(s) - 0.5) * 2 * HERDS.spread * 0.7;
    }
    const sp = speciesById(a.kind);
    const ok = (x: number, y: number) => habitatOk(w, a.kind, x, y, false);
    const sea = sp?.habitat === "meer";
    // mit Wichtelring sehen die Tiere einen nicht (WL-AK-68)
    const near = players.find((p) => !p.ringOn && Math.hypot(p.x - a.x, p.y - a.y) < 4);
    // wer Beeren dabei hat, vor dem bleiben Landtiere neugierig stehen (WL-AK-119)
    if (near && near.berries > 0 && canBefriend(a.kind)) {
      a.tx = a.x;
      a.ty = a.y;
      a.fleeing = false;
      continue;
    }
    if (near) {
      const d = Math.hypot(a.x - near.x, a.y - near.y) || 1;
      a.tx = a.x + ((a.x - near.x) / d) * 5;
      a.ty = a.y + ((a.y - near.y) / d) * 5;
      a.fleeing = true;
    } else if (a.fleeing || Math.hypot(a.tx - a.x, a.ty - a.y) < 0.2 || nextRand(s) < dt * 0.05) {
      a.fleeing = false;
      if (h) {
        a.tx = h.x + (nextRand(s) - 0.5) * 2 * HERDS.spread * 0.7;
        a.ty = h.y + (nextRand(s) - 0.5) * 2 * HERDS.spread * 0.7;
      } else if (nextRand(s) < 0.6) {
        a.tx = a.x + (nextRand(s) - 0.5) * 10;
        a.ty = a.y + (nextRand(s) - 0.5) * 10;
      } else {
        a.tx = a.x;
        a.ty = a.y;
      }
    }
    // Tagaktive ruhen nachts, nachtaktive tagsüber (dann sind sie ohnehin versteckt)
    const resting = sp?.time === "nacht" ? !night && phaseOf(s.total) !== "daemmerung" : night;
    if (resting && !a.fleeing) continue;
    const dx = a.tx - a.x;
    const dy = a.ty - a.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.05) continue;
    const step = Math.min(d, (a.fleeing ? 4 : 1.2) * dt);
    const bx = a.x;
    const by = a.y;
    if (sea) {
      const nx = a.x + (dx / d) * step;
      const ny = a.y + (dy / d) * step;
      if (ok(Math.floor(nx), Math.floor(a.y))) a.x = nx;
      if (ok(Math.floor(a.x), Math.floor(ny))) a.y = ny;
    } else moveBody(w, s, a, (dx / d) * step, (dy / d) * step, ok);
    if (a.kind === UNICORN) markTrail(w, s, a.x, a.y);
    if (a.x === bx && a.y === by) {
      a.tx = a.x;
      a.ty = a.y;
    }
  }
}

/** Tierfreund läuft dem Spieler hinterher (WL-AK-119); zu weit weg → er wartet */
function followOwner(w: World, s: State, a: Animal, p: Player, dt: number) {
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  a.fleeing = false;
  if (d > FRIEND.wait || d < FRIEND.follow) {
    a.tx = a.x;
    a.ty = a.y;
    return;
  }
  a.tx = p.x;
  a.ty = p.y;
  const step = Math.min(d - FRIEND.follow + 0.05, (d > 3 ? 4.5 : 2.2) * dt);
  const bx = a.x;
  const by = a.y;
  moveBody(w, s, a, ((p.x - a.x) / d) * step, ((p.y - a.y) / d) * step);
  // hängt er an einem Hindernis fest, hüpft er nach kurzer Zeit auf ein Feld neben dir
  const stuck = Math.hypot(a.x - bx, a.y - by) < step * 0.3 && d > FRIEND.follow + 0.6;
  stuckFor.set(a, stuck ? (stuckFor.get(a) ?? 0) + dt : 0);
  if ((stuckFor.get(a) ?? 0) < 1.5) return;
  stuckFor.set(a, 0);
  const px = Math.floor(p.x);
  const py = Math.floor(p.y);
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ] as const)
    if (free(w, s, px + dx, py + dy)) {
      a.x = a.tx = px + dx + 0.5;
      a.y = a.ty = py + dy + 0.5;
      return;
    }
}
/** wie lange ein Tierfreund schon festhängt (Sekunden) */
const stuckFor = new WeakMap<Animal, number>();

/** Liegt (x, y) im Lichtkegel der Taschenlampe? (WL-AK-79/86) */
export function inFlashCone(
  p: { x: number; y: number; fx: number; fy: number },
  x: number,
  y: number,
): boolean {
  const dx = x - p.x;
  const dy = y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > SIGHT.flash) return false;
  if (d < 0.5) return true;
  const f = Math.hypot(p.fx, p.fy) || 1;
  const cos = (dx * p.fx + dy * p.fy) / (d * f);
  return cos >= Math.cos((FLASH.half * Math.PI) / 180);
}

/** Tiere, die die Figur gerade sehen kann (WL-AK-21); nachts nur im Licht (WL-AK-86) */
export function visibleAnimals(
  s: State,
  p: {
    x: number;
    y: number;
    fx?: number;
    fy?: number;
    flashOn?: boolean;
    handLanternUntil?: number | null;
  },
  w?: World,
): Animal[] {
  const night = isNight(s.total) || phaseOf(s.total) === "daemmerung";
  const burning = s.fires.filter((f) => f.until > s.total);
  const hand = p.handLanternUntil != null && p.handLanternUntil > s.total;
  const flash = !!p.flashOn && p.fx !== undefined && p.fy !== undefined;
  const swarms = w ? w.fireflies.filter((_, k) => swarmLeft(s, k) > 0) : [];
  return s.animals.filter((a) => {
    if (hiddenAt(a.kind, s.total)) return false;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (!night) return d <= SIGHT.day;
    if (d <= (hand ? SIGHT.hand : SIGHT.night)) return true;
    if (flash && inFlashCone(p as { x: number; y: number; fx: number; fy: number }, a.x, a.y))
      return true;
    if (d > 30) return false;
    // im Lichtstrahl des Leuchtturms (WL-AK-93)
    if (w?.lighthouse && inBeam(w.lighthouse, s.total, a.x, a.y)) return true;
    return (
      burning.some((f) => Math.hypot(f.x + 0.5 - a.x, f.y + 0.5 - a.y) <= SIGHT.fire) ||
      s.lanterns.some((l) => Math.hypot(l.x + 0.5 - a.x, l.y + 0.5 - a.y) <= SIGHT.lantern) ||
      swarms.some((f) => Math.hypot(f.x + 0.5 - a.x, f.y + 0.5 - a.y) <= SIGHT.swarm)
    );
  });
}

export type ActionKind =
  | "chop"
  | "pick"
  | "sleep"
  | "wake"
  | "stoke"
  | "inspect"
  | "shake"
  | "gather"
  | "hutsleep"
  | "fish"
  | "catch"
  | "presents"
  | "snow"
  | "coconut"
  | "relic"
  | "fill"
  | "hang"
  | "hammock"
  | "santagift"
  | "feed";

/** Tierfreund (WL-AK-119): Füttern-Reichweite, Chance, Abstand beim Folgen, Warte-Abstand */
export const FRIEND = { reach: 2, chance: 0.2, follow: 1.6, wait: 12 };
/** Diese Tiere kann man nicht füttern (fliegen, schwimmen, Einhorn, Bär) */
const NO_FRIEND = new Set([
  "fledermaus",
  "waldkauz",
  "uhu",
  "buntspecht",
  "eichelhaeher",
  "rotkehlchen",
  "graureiher",
  "stockente",
  "zitronenfalter",
  "hai",
  UNICORN,
  BEAR,
]);
export const canBefriend = (kind: string) => !NO_FRIEND.has(kind) && !!speciesById(kind);
/** Tierfreund eines Spielers (Index in s.animals) oder -1 */
export const friendOf = (s: State, id: string) => s.animals.findIndex((a) => a.friend === id);

/** Füttern (WL-AK-119): 1 Beere; mit 20 % wird das Tier Tierfreund */
export function feed(s: State, p: Player, k: number): string {
  const a = s.animals[k];
  if (!a || p.berries < 1) return "Du hast keine Beeren.";
  p.berries--;
  a.tx = a.x;
  a.ty = a.y;
  a.fleeing = false;
  if (a.friend === p.id) return "Mmh, lecker! 🫐";
  if (nextRand(s) >= FRIEND.chance) return "Mmh, lecker! 🫐";
  const old = friendOf(s, p.id);
  if (old >= 0) delete s.animals[old]!.friend;
  a.friend = p.id;
  p.pal = a.kind;
  return `❤️ Neuer Tierfreund: ${speciesById(a.kind)?.name ?? "Tier"}!`;
}

/** Fischstelle hat gerade Fische (sonst ruht sie nach einem Fang) */
export const fishHere = (s: State, k: number) => !((s.fishRest[k] ?? 0) > s.total);

/** Was die Aktionstaste gerade tun würde (für Button-Beschriftung). */
export function actionFor(
  w: World,
  s: State,
  p: Player,
): { kind: ActionKind; label: string; target: number } | null {
  if (p.sleeping) return { kind: "wake", label: "Aufstehen", target: -1 };
  const opts: { kind: ActionKind; label: string; target: number; d: number }[] = [];
  // Hütte zuerst: bei gleichem Abstand gewinnt sie (WL-AK-39)
  {
    const d = Math.hypot(w.hut.x + 0.5 - p.x, w.hut.y + 0.5 - p.y);
    if (d <= REACH + 0.3) {
      opts.push({ kind: "hutsleep", label: "In der Hütte schlafen", target: -1, d });
    }
  }
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  for (let y = cy - 2; y <= cy + 2; y++)
    for (let x = cx - 2; x <= cx + 2; x++) {
      if (!inside(w, x, y)) continue;
      const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
      if (d > REACH + 0.3) continue;
      const tree = w.treeAt[idx(w, x, y)]!;
      // Apfelbaum mit Äpfeln: erst schütteln, dann hacken (WL-AK-40)
      if (tree && hasApples(w, s, tree - 1))
        opts.push({ kind: "shake", label: "Äpfel schütteln", target: tree - 1, d });
      // Palme mit Kokosnüssen: erst schütteln, dann hacken (WL-AK-91)
      else if (tree && hasCoconuts(w, s, tree - 1))
        opts.push({ kind: "coconut", label: "🥥 Kokosnuss schütteln", target: tree - 1, d });
      else if (tree && !isStump(s, tree - 1) && !w.trees[tree - 1]!.fallen)
        opts.push({ kind: "chop", label: "Holz hacken", target: tree - 1, d });
    }
  w.bushes.forEach((b, i) => {
    const d = Math.hypot(b.x + 0.5 - p.x, b.y + 0.5 - p.y);
    if (d <= REACH && s.berries[i]! > 0)
      opts.push({ kind: "pick", label: "Beeren pflücken", target: i, d });
  });
  for (const f of s.fires) {
    const d = Math.hypot(f.x + 0.5 - p.x, f.y + 0.5 - p.y);
    if (d <= REACH + 0.3 && p.wood > 0)
      opts.push({
        kind: "stoke",
        label: f.until > s.total ? "Holz nachlegen" : "Feuer anzünden",
        target: f.id,
        d,
      });
  }
  w.debris.forEach((b, i) => {
    const d = Math.hypot(b.x + 0.5 - p.x, b.y + 0.5 - p.y);
    if (d <= REACH) opts.push({ kind: "inspect", label: "Trümmer ansehen", target: i, d });
  });
  // Pilze (WL-AK-41)
  for (const m of s.mushrooms) {
    const d = Math.hypot((m % w.size) + 0.5 - p.x, Math.floor(m / w.size) + 0.5 - p.y);
    if (d <= REACH) opts.push({ kind: "gather", label: "Pilz sammeln", target: m, d });
  }
  // Angeln (WL-AK-54): Schaut man aufs Wasser, hat es Vorrang vor Bäumen usw.
  if (p.rod) {
    const ahead = buildSpot(p);
    const facingWater =
      inside(w, ahead.x, ahead.y) && isFreshWater(w.terrain[idx(w, ahead.x, ahead.y)]!);
    w.fish.forEach((f, k) => {
      const d = Math.hypot(f.x + 0.5 - p.x, f.y + 0.5 - p.y);
      if (d <= FISHING.reach && fishHere(s, k))
        opts.push({ kind: "fish", label: "Angeln", target: k, d: facingWater ? -1 : d });
    });
  }
  if (p.tent) {
    const d = Math.hypot(p.tent.x + 0.5 - p.x, p.tent.y + 0.5 - p.y);
    if (d <= REACH + 0.3) opts.push({ kind: "sleep", label: "Schlafen", target: -1, d });
  }
  // Geschenk vom Schlitten (WL-AK-117), erst wenn es gelandet ist
  const sg = s.santaGift;
  if (sg && s.total - sg.at >= SANTA_GIFT.fall) {
    const d = Math.hypot(sg.x + 0.5 - p.x, sg.y + 0.5 - p.y);
    if (d <= REACH + 0.3)
      opts.push({ kind: "santagift", label: "🎁 Geschenk öffnen", target: 0, d: d - 1.5 });
  }
  // Weihnachtsbäume (WL-AK-75): Geschenke öffnen, solange welche darunter liegen
  s.xmas?.trees.forEach((t, k) => {
    if (s.xmas!.opened[k] !== undefined) return;
    const d = Math.hypot(t.x + 0.5 - p.x, t.y + 0.5 - p.y);
    if (d <= REACH + 0.3)
      opts.push({ kind: "presents", label: "🎁 Geschenke öffnen", target: k, d: d - 0.3 });
  });
  // Glühwürmchen (WL-AK-71): nur in Dämmerung und Nacht, Schwarm mit Glühwürmchen
  if (fireflyTime(s.total) && p.fireflies < SWARM.pocket)
    (w.fireflies ?? []).forEach((f, k) => {
      const d = Math.hypot(f.x + 0.5 - p.x, f.y + 0.5 - p.y);
      if (d <= SWARM.reach && swarmLeft(s, k) > 0)
        opts.push({ kind: "catch", label: "Glühwürmchen fangen", target: k, d: d - 0.5 });
    });
  // Sachen des Schlossgespensts aufheben (WL-AK-94)
  for (const k of relicsOnGround(w, s)) {
    const r = w.relics[k]!;
    const d = Math.hypot(r.x + 0.5 - p.x, r.y + 0.5 - p.y);
    if (d <= REACH + 0.3) opts.push({ kind: "relic", label: "✨ Aufheben", target: k, d: d - 0.5 });
  }
  // Trinkflasche füllen (WL-AK-102): Blick aufs Wasser; Angeln (Blick aufs Wasser) geht vor
  if (p.flask < FLASK.sips) {
    const ahead = buildSpot(p);
    if (inside(w, ahead.x, ahead.y)) {
      const t = w.terrain[idx(w, ahead.x, ahead.y)]!;
      if (isFreshWater(t) || t === T.SEA)
        opts.push({
          kind: "fill",
          label: "💧 Flasche füllen",
          target: t === T.SEA ? 1 : 0,
          d: -0.5,
        });
    }
  }
  // Hängematte (WL-AK-103): eigene → schlafen; zwischen zwei Bäumen → aufhängen
  if (p.hammock) {
    const h = p.hammock;
    const d = Math.hypot(h.x + 0.5 - p.x, h.y + 0.5 - p.y);
    // schaut man auf die eigene Hängematte, geht Schlafen vor (z. B. vor Beeren pflücken)
    const ahead = buildSpot(p);
    const facing = ahead.x === h.x && ahead.y === h.y;
    if (d <= REACH + 0.3)
      opts.push({
        kind: "hammock",
        label: "In der Hängematte schlafen",
        target: -1,
        d: facing ? -1 : d - 0.8,
      });
  }
  {
    // neben der eigenen Hängematte geht Schlafen vor (kein erneutes Aufhängen)
    const spot = nearOwnHammock(p) ? null : hangSpot(w, s, p);
    if (spot) {
      // schaut man in die Lücke (nicht auf einen der Bäume), geht Aufhängen vor Holzhacken
      // und vor sich ein freies Feld hat – kein Baum, Weihnachtsbaum, Schneemann … (dann gilt das)
      const ahead = buildSpot(p);
      const across =
        (spot.axis === "x" ? Math.abs(p.fy) > Math.abs(p.fx) : Math.abs(p.fx) > Math.abs(p.fy)) &&
        free(w, s, ahead.x, ahead.y);
      opts.push({
        kind: "hang",
        label: "🪢 Hängematte aufhängen",
        target: -1,
        d: across ? -0.25 : 9,
      });
    }
  }
  // Tier füttern (WL-AK-119): Landtier in Reichweite und Beeren dabei
  if (p.berries > 0)
    s.animals.forEach((a, k) => {
      if (a.friend === p.id || !canBefriend(a.kind) || hiddenAt(a.kind, s.total)) return;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      // schaut man das Tier an, geht Füttern vor (auch vor dem Aufhängen, −0,25)
      const ahead = buildSpot(p);
      const facing = ahead.x === Math.floor(a.x) && ahead.y === Math.floor(a.y);
      if (d <= FRIEND.reach)
        opts.push({ kind: "feed", label: "🫐 Füttern", target: k, d: facing ? -0.3 : d - 0.6 });
    });
  // Schnee nehmen (WL-AK-85): nur in der Weihnachtszeit, auf Schnee und wenn sonst nichts geht
  if (!opts.length && s.xmas && p.snowballs < SNOWBALL.pocket && snowAt(w, p.x, p.y))
    opts.push({ kind: "snow", label: "❄️ Schnee nehmen", target: -1, d: 0 });
  opts.sort((a, b) => a.d - b.d);
  const best = opts[0];
  return best ? { kind: best.kind, label: best.label, target: best.target } : null;
}

/** Aktion ausführen (WL-AK-05/06/07). Gibt eine Meldung zurück oder null. */
export function act(w: World, s: State, p: Player): string | null {
  const a = actionFor(w, s, p);
  if (!a) return null;
  switch (a.kind) {
    case "wake":
      wakeUp(w, s, p);
      return "Guten Morgen!";
    case "sleep":
      p.sleeping = true;
      p.chop = null;
      return "Gute Nacht …";
    case "chop": {
      if (p.exhausted) return "Zu erschöpft – kurz ausruhen.";
      if (p.wood >= LIMITS.wood) return "Du kannst nicht mehr Holz tragen.";
      const t = w.trees[a.target]!;
      p.fx = t.x + 0.5 - p.x;
      p.fy = t.y + 0.5 - p.y;
      if (!p.chop || p.chop.tree !== a.target) p.chop = { tree: a.target, hits: 0 };
      p.chop.hits++;
      p.needs = {
        ...p.needs,
        fitness: Math.max(0, p.needs.fitness - RATES.chopCost * fitnessFactor(p.needs).cost),
      };
      if (p.needs.fitness <= 0) p.exhausted = true;
      if (p.chop.hits < TREE.hits) return "Tock!";
      p.chop = null;
      s.stumps[a.target] = s.total + TREE.regrow;
      // Holz ist knapp (WL-AK-87): jeder dritte gefällte Baum gibt 1 Holz
      p.felled = (p.felled + 1) % TREE.every;
      if (p.felled !== 0) {
        const left = TREE.every - p.felled;
        return `Der Baum ist gefallen – das Holz ist morsch. Noch ${left === 1 ? "1 Baum" : `${left} Bäume`} bis zum nächsten Holz.`;
      }
      p.wood = Math.min(LIMITS.wood, p.wood + TREE.wood);
      return `+${TREE.wood} Holz`;
    }
    case "feed":
      return feed(s, p, a.target);
    case "pick": {
      if (p.berries >= LIMITS.berries) return "Deine Taschen sind voll.";
      const n = Math.min(s.berries[a.target]!, LIMITS.berries - p.berries);
      p.berries += n;
      s.berries[a.target]! -= n;
      if (s.berries[a.target] === 0) s.refill[a.target] = s.total + BUSH.refill;
      return `+${n} Beeren`;
    }
    case "shake": {
      if (p.apples >= LIMITS.food) return "Deine Taschen sind voll.";
      const n = Math.min(APPLES.give, LIMITS.food - p.apples);
      p.apples += n;
      s.appleEmpty[a.target] = s.total + APPLES.regrow;
      return `+${n} Äpfel`;
    }
    case "coconut": {
      if (p.coconuts >= LIMITS.food) return "Deine Taschen sind voll.";
      p.coconuts += COCONUTS.give;
      s.appleEmpty[a.target] = s.total + COCONUTS.regrow;
      return "🥥 +1 Kokosnuss";
    }
    case "gather": {
      if (p.mushrooms >= LIMITS.food) return "Deine Taschen sind voll.";
      p.mushrooms++;
      s.mushrooms = s.mushrooms.filter((m) => m !== a.target);
      s.mushroomRespawn.push(s.total + MUSHROOMS.regrow);
      return "+1 Pilz";
    }
    case "hutsleep":
      p.sleeping = true;
      p.chop = null;
      return "Gute Nacht in der Hütte …";
    case "inspect": {
      const b = w.debris[a.target]!;
      return withFind(p, "sonnenbrille", debrisHint(w, b.x, b.y).text);
    }
    case "fish": {
      if (p.fish >= LIMITS.food) return "Deine Taschen sind voll.";
      const f = w.fish[a.target]!;
      p.fx = f.x + 0.5 - p.x;
      p.fy = f.y + 0.5 - p.y;
      p.fish++;
      s.fishRest[a.target] = s.total + FISHING.rest;
      return "+1 Fisch 🐟";
    }
    case "presents": {
      const x = s.xmas!;
      const t = x.trees[a.target]!;
      x.opened[a.target] = p.id;
      if (p.xmasYear !== x.year) {
        p.xmasYear = x.year;
        p.xmasFound = 0;
      }
      p.xmasFound++;
      p.sweets = Math.min(XMAS.pocket, p.sweets + t.gifts.length);
      const n = t.gifts.length;
      return withFind(
        p,
        "xmaspulli",
        `🎁 ${n === 1 ? "1 Geschenk" : `${n} Geschenke`}: ${t.gifts.join(" ")}! Du hast schon ${p.xmasFound} von ${x.trees.length} Weihnachtsbäumen gefunden.`,
      );
    }
    case "relic": {
      const it = GHOST_ITEMS[a.target]!;
      p.relics.push(a.target);
      return `✨ Du hast ${it.icon} ${it.name === "Brille" || it.name === "Krone" || it.name === "Socke" ? "eine" : "einen"} ${it.name} gefunden! Gehört das vielleicht jemandem in der Burgruine?`;
    }
    case "fill":
      if (a.target === 1) return SALT_WATER;
      p.flask = FLASK.sips;
      return `Frisches Wasser! 🥤 ${FLASK.sips}/${FLASK.sips}`;
    case "santagift":
      return openSantaGift(s, p);
    case "hang":
      return hang(w, s, p);
    case "hammock":
      p.sleeping = true;
      p.chop = null;
      return "Gute Nacht in der Hängematte …";
    case "snow":
      p.snowballs++;
      return `❄️ Schneeball geformt (${p.snowballs})`;
    case "catch": {
      s.swarmCaught[a.target] = (s.swarmCaught[a.target] ?? 0) + 1;
      p.fireflies++;
      return `✨ Glühwürmchen gefangen (${p.fireflies})`;
    }
    case "stoke": {
      const f = s.fires.find((x) => x.id === a.target)!;
      p.wood--;
      f.until = Math.min(s.total + FIRE.max, Math.max(f.until, s.total) + FIRE.stoke);
      return "Das Feuer brennt.";
    }
  }
}

/** Sorten, die man gerade dabei hat (in der Reihenfolge von FOODS) */
export const foodsOf = (p: Player): FoodKind[] => FOOD_KINDS.filter((k) => p[k] > 0);

/**
 * Essen (WL-AK-42). Ohne Sorte: die einzige vorhandene Sorte; bei mehreren entscheidet die
 * Oberfläche (Auswahl-Leiste) und ruft mit Sorte auf.
 */
export function eat(p: Player, kind?: FoodKind): string {
  const have = foodsOf(p);
  if (!have.length) return "Nichts zu essen dabei – such Beeren, Äpfel oder Pilze!";
  const k = kind ?? have[0]!;
  if (p[k] <= 0) return `Kein ${FOODS[k].one} dabei.`;
  p[k]--;
  p.needs = k === "berries" ? eatBerry(p.needs) : eatFood(p.needs, FOODS[k].hunger);
  return `${FOODS[k].icon} Lecker! +${FOODS[k].hunger} % Hunger`;
}

// --- Kleidung finden (WL-AK-107) ------------------------------------------------------
const SHIRTS = ["dino", "ananas", "rakete"] as const;
/** Teil finden; false, wenn man es schon hat */
function find(p: Player, id: string): boolean {
  if (p.found.includes(id)) return false;
  p.found.push(id);
  return true;
}
const withFind = (p: Player, id: string, text: string) =>
  find(p, id) ? `${text} ${foundText(id)}` : text;

// --- Durst und Trinkflasche (WL-AK-102) ----------------------------------------------
export const FLASK = { sips: 5, drink: 25 };
export const FLASK_EMPTY = "Deine Flasche ist leer – füll sie an einem Fluss oder See!";
export const SALT_WATER =
  "Das ist Salzwasser! Davon bekommt man nur noch mehr Durst. Such lieber einen Fluss oder See.";
export const THIRSTY = "Du hast Durst – füll deine Flasche an einem Fluss oder See!";

/** Ein Schluck aus der Trinkflasche */
export function drinkSip(p: Player): string {
  if (p.flask <= 0) return FLASK_EMPTY;
  p.flask--;
  p.needs = drink(p.needs, FLASK.drink);
  return `💧 Ahh, erfrischend! +${FLASK.drink} % Durst (🥤 ${p.flask}/${FLASK.sips})`;
}

// --- Tarp und Hängematte (WL-AK-103) -------------------------------------------------
const standing = (w: World, s: State, x: number, y: number): number | null => {
  if (!inside(w, x, y)) return null;
  const t = w.treeAt[idx(w, x, y)]!;
  if (!t || isStump(s, t - 1) || w.trees[t - 1]!.fallen) return null;
  return t - 1;
};

/** Hängematten-Platz auf dem Feld der Figur: frei, zwischen zwei gegenüberliegenden Bäumen */
export function hangSpot(
  w: World,
  s: State,
  p: { x: number; y: number },
): (Hammock & { axis: "x" | "y" }) | null {
  const x = Math.floor(p.x);
  const y = Math.floor(p.y);
  if (!inside(w, x, y)) return null;
  const i = idx(w, x, y);
  if (!terrainWalkable(w.terrain[i]!) || w.terrain[i] === T.BRIDGE || w.treeAt[i]) return null;
  if (isHut(w, x, y) || tentAt(s, x, y) || fireAt(s, x, y) || hammockAt(s, x, y)) return null;
  for (const axis of ["x", "y"] as const) {
    const [dx, dy] = axis === "x" ? [1, 0] : [0, 1];
    const a = standing(w, s, x - dx, y - dy);
    const b = standing(w, s, x + dx, y + dy);
    if (a !== null && b !== null) return { x, y, a, b, axis };
  }
  return null;
}

function hang(w: World, s: State, p: Player): string {
  const spot = hangSpot(w, s, p);
  if (!spot) return "Die Hängematte braucht zwei Bäume, einen links und einen rechts von dir.";
  p.hammock = { x: spot.x, y: spot.y, a: spot.a, b: spot.b };
  // die Figur tritt quer zur Lücke zurück, dorthin, wo sie herkam (WL-AK-109)
  const out = exitSpot(w, s, p.hammock, { x: p.x - p.fx, y: p.y - p.fy });
  p.x = out.x + 0.5;
  p.y = out.y + 0.5;
  p.fx = spot.x - out.x;
  p.fy = spot.y - out.y;
  return "🪢 Deine Hängematte hängt!";
}

/** Hängematte abnehmen: sie kommt zurück in die Tasche */
export function unhang(p: Player): string {
  if (!p.hammock) return "Deine Hängematte ist in der Tasche.";
  p.hammock = null;
  p.sleeping = false;
  return "🪢 Hängematte abgenommen – sie ist wieder in der Tasche.";
}

export const nearOwnHammock = (p: Player) =>
  !!p.hammock && Math.hypot(p.hammock.x + 0.5 - p.x, p.hammock.y + 0.5 - p.y) <= REACH + 0.3;
export const HAMMOCK_FELL = "Deine Hängematte ist heruntergefallen!";

/** Feld vor der Figur, auf dem gebaut wird */
export function buildSpot(p: Player) {
  const d = Math.hypot(p.fx, p.fy) || 1;
  return { x: Math.floor(p.x + (p.fx / d) * 1.2), y: Math.floor(p.y + (p.fy / d) * 1.2) };
}

/** Frei, eben, begehbar, ohne Strauch, nicht unter einer Figur */
export function canBuildAt(w: World, s: State, x: number, y: number): boolean {
  if (!free(w, s, x, y)) return false;
  const i = idx(w, x, y);
  if (w.terrain[i] === T.FORD || w.terrain[i] === T.BRIDGE || w.treeAt[i] || s.bridges[i])
    return false;
  if (w.bushes.some((b) => b.x === x && b.y === y)) return false;
  if (s.mushrooms.includes(i)) return false;
  const h = w.height[i];
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const)
    if (inside(w, x + dx, y + dy) && w.height[idx(w, x + dx, y + dy)] !== h) return false;
  return !Object.values(s.players).some((q) => Math.floor(q.x) === x && Math.floor(q.y) === y);
}

/** Brücke: nur auf ein Flussfeld (nicht Meer), das noch keine Brücke hat (WL-AK-28) */
export function canBridgeAt(w: World, s: State, x: number, y: number): boolean {
  if (!inside(w, x, y)) return false;
  const i = idx(w, x, y);
  return w.terrain[i] === T.WATER && !s.bridges[i];
}

export type BuildKind = "tent" | "fire" | "bridge" | "rod" | "lantern" | "snowman" | "handlantern";

/** Was Bauwerk `kind` kostet: Holz und Glühwürmchen (WL-AK-100) */
export function buildCost(kind: BuildKind): { wood: number; fireflies: number } {
  if (kind === "lantern") return { wood: LANTERN.wood, fireflies: LANTERN.fireflies };
  if (kind === "handlantern") return { wood: 0, fireflies: HAND_LANTERN.fireflies };
  if (kind === "snowman") return { wood: XMAS.snowmanWood, fireflies: 0 };
  return { wood: COSTS[kind], fireflies: 0 };
}

/** Was fürs Bauen noch fehlt, z. B. „3 Holz“ oder „1 Holz und 2 ✨“; null = genug (WL-AK-100) */
export function buildMissing(p: Player, kind: BuildKind): string | null {
  const c = buildCost(kind);
  const parts: string[] = [];
  if (p.wood < c.wood) parts.push(`${c.wood - p.wood} Holz`);
  if (p.fireflies < c.fireflies) parts.push(`${c.fireflies - p.fireflies} ✨`);
  return parts.length ? parts.join(" und ") : null;
}

export function build(w: World, s: State, p: Player, kind: BuildKind): string {
  if (kind === "rod" && p.rod) return "Du hast schon eine Angel.";
  if (kind === "snowman" && !s.xmas) return "Schneemänner gibt es nur in der Weihnachtszeit.";
  const missing = buildMissing(p, kind);
  if (missing) return `Dafür brauchst du noch ${missing}.`;
  if (kind === "lantern") return buildLantern(w, s, p);
  if (kind === "snowman") return buildSnowman(w, s, p);
  if (kind === "handlantern") return buildHandLantern(s, p);
  const cost = COSTS[kind];
  if (kind === "rod") {
    p.wood -= cost;
    p.rod = true;
    return "Deine Angel ist fertig! 🎣";
  }
  const { x, y } = buildSpot(p);
  if (kind === "bridge") {
    if (!canBridgeAt(w, s, x, y)) return "Brücken baut man auf das Flusswasser vor dir.";
    p.wood -= cost;
    s.bridges[idx(w, x, y)] = 1;
    return "Ein Stück Brücke steht!";
  }
  if (!canBuildAt(w, s, x, y)) return "Hier ist kein Platz – such ein freies, ebenes Feld.";
  p.wood -= cost;
  if (kind === "tent") {
    p.tent = { x, y };
    return "Dein Zelt steht!";
  }
  s.fires.push({ id: s.nextFire++, x, y, until: s.total + FIRE.burn });
  return "Das Lagerfeuer brennt!";
}

// --- Truhen und Teilen (WL-AK-56/57) -------------------------------------------------
export const CHEST = { hut: 40, tent: 10, castle: 20 };
export const ITEM_KINDS = [
  "wood",
  "berries",
  "apples",
  "mushrooms",
  "cans",
  "fish",
  "coconuts",
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];
export type Chest = Partial<Record<ItemKind, number>>;
export const ITEM_ICON: Record<ItemKind, string> = {
  wood: "🪵",
  berries: FOODS.berries.icon,
  apples: FOODS.apples.icon,
  mushrooms: FOODS.mushrooms.icon,
  cans: FOODS.cans.icon,
  fish: FOODS.fish.icon,
  coconuts: FOODS.coconuts.icon,
};
const ITEM_ONE: Record<ItemKind, string> = {
  wood: "Holz",
  berries: "eine Beere",
  apples: "einen Apfel",
  mushrooms: "einen Pilz",
  cans: "eine Dose",
  fish: "einen Fisch",
  coconuts: "eine Kokosnuss",
};
export const itemLimit = (k: ItemKind) =>
  k === "wood" ? LIMITS.wood : k === "berries" ? LIMITS.berries : LIMITS.food;
export const chestCount = (c: Chest) => Object.values(c).reduce((a: number, b) => a + (b ?? 0), 0);

/** Welche Truhe ist in Reichweite? Hütte vor Zelten, dann das nächste Zelt */
export function chestNear(
  w: World,
  s: State,
  p: Player,
): { where: string; chest: Chest; cap: number; label: string } | null {
  const reach = REACH + 0.6;
  if (Math.hypot(w.hut.x + 0.5 - p.x, w.hut.y + 0.5 - p.y) <= reach)
    return { where: "hut", chest: s.hutChest, cap: CHEST.hut, label: "Truhe in der Hütte" };
  const ca = w.castle;
  if (ca && Math.hypot(ca.chest.x + 0.5 - p.x, ca.chest.y + 0.5 - p.y) <= reach)
    return {
      where: "castle",
      chest: s.castleChest,
      cap: CHEST.castle,
      label: "Schatztruhe in der Burgruine",
    };
  let best: { where: string; d: number } | null = null;
  for (const q of Object.values(s.players)) {
    if (!q.tent) continue;
    const d = Math.hypot(q.tent.x + 0.5 - p.x, q.tent.y + 0.5 - p.y);
    if (d <= reach && (!best || d < best.d)) best = { where: q.id, d };
  }
  if (!best) return null;
  const owner = s.players[best.where]!;
  const chest = (s.tentChests[owner.id] ??= {});
  return {
    where: owner.id,
    chest,
    cap: CHEST.tent,
    label: owner.id === p.id ? "Truhe in deinem Zelt" : `Truhe in ${owner.name}s Zelt`,
  };
}

// --- Wichtel-Aufträge und Tee (WL-AK-70) ---------------------------------------------
export type WishKind = "mushrooms" | "berries" | "apples" | "fish" | "wood" | "cans";
export interface Wish {
  kind: WishKind;
  n: number;
}
export const WISHES: readonly Wish[] = [
  { kind: "mushrooms", n: 3 },
  { kind: "berries", n: 5 },
  { kind: "apples", n: 2 },
  { kind: "fish", n: 1 },
  { kind: "wood", n: 4 },
  { kind: "cans", n: 1 },
];
export const WISH_TEXT: Record<WishKind, (n: number) => string> = {
  mushrooms: (n) => `${n} 🍄 Pilze für meine Suppe`,
  berries: (n) => `${n} 🫐 Beeren für meinen Kuchen`,
  apples: (n) => `${n} 🍎 Äpfel für mein Apfelmus`,
  fish: () => "1 🐟 Fisch zum Abendessen",
  wood: (n) => `${n} 🪵 Holz für meinen Ofen`,
  cans: () => "1 🥫 Dose – ich bin so neugierig, was drin ist",
};
export const TEA = { max: 3, warmth: 40, rest: 15, hunger: 5, thirst: 30 };
export const WISH_THANKS = "Danke! Komm morgen wieder, dann habe ich einen neuen Wunsch.";

export const atBurrow = (w: World, p: { x: number; y: number }) =>
  !!w.burrow &&
  w.burrow.x >= 0 &&
  Math.hypot(w.burrow.x + 0.5 - p.x, w.burrow.y + 0.5 - p.y) <= BURROW.see;

/** Aktueller Wunsch; null, wenn heute schon geschenkt wurde. Neuer Wunsch ≠ letzter */
export function wishFor(s: State, p: Player): Wish | null {
  if (p.wishDay === s.day) return null;
  if (!p.wish) {
    const pool = WISHES.filter((x) => x.kind !== p.wishLast);
    p.wish = { ...pool[Math.floor(nextRand(s) * pool.length)]! };
  }
  return p.wish;
}

/** Wunsch erfüllen: Sachen abgeben, Tee bekommen */
export function giveWish(w: World, s: State, p: Player): string {
  if (!atBurrow(w, p)) return "Der Wichtel wohnt in der Hügelhöhle.";
  const wish = wishFor(s, p);
  if (!wish) return WISH_THANKS;
  if (p[wish.kind] < wish.n)
    return `Dafür brauchst du ${WISH_TEXT[wish.kind](wish.n).split(" für")[0]}.`;
  p[wish.kind] -= wish.n;
  const gift = p.wishesDone === 0 ? 2 : 1;
  const got = Math.min(gift, TEA.max - p.tea);
  p.tea += got;
  p.wishesDone++;
  p.wishDay = s.day;
  p.wishLast = wish.kind;
  p.wish = null;
  if (p.wishesDone === 3 && find(p, "zipfelmuetze"))
    return `🍵 Der Wichtel freut sich so sehr, dass er dir seine Zipfelmütze schenkt! ${foundText("zipfelmuetze")}`;
  return got > 0
    ? `🍵 Der Wichtel freut sich und schenkt dir ${got === 1 ? "einen Tee" : `${got} Tee`}!`
    : "🍵 Der Wichtel freut sich! (Mehr Tee passt nicht in deine Tasche.)";
}

/** Tee trinken: wärmt, macht munter, ein bisschen satt */
export function drinkTea(p: Player): string {
  if (p.tea <= 0) return "Du hast keinen Tee dabei.";
  p.tea--;
  p.needs = {
    ...p.needs,
    warmth: Math.min(100, p.needs.warmth + TEA.warmth),
    rest: Math.min(100, p.needs.rest + TEA.rest),
    hunger: Math.min(100, p.needs.hunger + TEA.hunger),
    thirst: Math.min(100, (p.needs.thirst ?? 100) + TEA.thirst),
  };
  return "🍵 Mmh, warmer Tee!";
}

// --- Glühwürmchen und Laternen (WL-AK-71) ---------------------------------------------
export const SWARM = { size: 6, pocket: 10, reach: 1.6 };
export const LANTERN = { wood: 1, fireflies: 5, max: 5, light: 3 };
export const FIREFLIES_GONE = "Die Glühwürmchen fliegen davon – heute Nacht kommen neue.";
export const fireflyTime = (total: number) => {
  const ph = phaseOf(total);
  return ph === "daemmerung" || ph === "nacht";
};
export const swarmLeft = (s: State, k: number) => Math.max(0, SWARM.size - (s.swarmCaught[k] ?? 0));

function buildLantern(w: World, s: State, p: Player): string {
  if (p.wood < LANTERN.wood || p.fireflies < LANTERN.fireflies)
    return `Für eine Laterne brauchst du ${LANTERN.wood} Holz und ${LANTERN.fireflies} Glühwürmchen.`;
  const { x, y } = buildSpot(p);
  if (!canBuildAt(w, s, x, y)) return "Hier ist kein Platz – such ein freies, ebenes Feld.";
  p.wood -= LANTERN.wood;
  p.fireflies -= LANTERN.fireflies;
  s.lanterns.push({ id: s.nextLantern++, x, y, owner: p.id });
  const mine = s.lanterns.filter((l) => l.owner === p.id);
  if (mine.length > LANTERN.max) {
    const old = mine[0]!;
    s.lanterns = s.lanterns.filter((l) => l !== old);
  }
  return "🏮 Deine Laterne leuchtet!";
}

// --- Weihnachtszeit (WL-AK-75/76) ----------------------------------------------------

/** Felder, auf denen Ebenezer nicht stehen soll */
function ebTaken(w: World, s: State): Set<number> {
  const t = new Set<number>();
  for (const b of w.bushes) t.add(idx(w, b.x, b.y));
  for (const d of w.debris) t.add(idx(w, d.x, d.y));
  for (const [x, y] of w.plane.cells) t.add(idx(w, x, y));
  for (const q of [w.hut, w.burrow, ...(w.fireflies ?? [])])
    if (q && q.x >= 0) t.add(idx(w, q.x, q.y));
  for (const i of landmarkCells(w)) t.add(i);
  for (const x of s.xmas?.trees ?? []) t.add(idx(w, x.x, x.y));
  return t;
}

/** Wo Ebenezer gerade „wohnt“, je nach Welt-Einstellung (WL-AK-111) */
export function ebHome(s: State): EbState | null {
  if (s.settings?.ebenezer === true) return s.ebAll ?? null;
  if (s.settings?.ebenezer === false) return null;
  return s.xmas;
}

/** Ebenezer auf eine Stelle setzen (und seine Schlender-Felder ausrechnen) */
export function setEbenezer(
  w: World,
  s: State,
  at: Cell | null | undefined,
  home: EbState | null = ebHome(s),
) {
  if (!home) return;
  home.eb = at ?? null;
  home.ebCells = at ? roamCells(w, at, (x, y) => free(w, s, x, y)) : [];
}

/** Wo Ebenezer gerade ist (null = nicht da) */
export function ebenezerAt(w: World, s: State) {
  const h = ebHome(s);
  const eb = h?.eb;
  if (!eb) return null;
  return ebenezerPos(w.seed, eb, h.ebCells ?? [eb], s.total);
}

/** Vorauswahl der Einstellungen für eine neue Welt: Ebenezer an, wenn Weihnachtszeit ist */
export const defaultSettings = (xmasYear: number | null): WorldSettings => ({
  ebenezer: xmasYear !== null,
  burrowMap: false,
  hardcore: false,
  santa: true,
  mapStart: false,
});

/** Steht die Hügelhöhle auf der Karte? Nach dem Fund – oder per Einstellung von Anfang an */
export const burrowOnMap = (s: State, p: { burrowSeen: boolean }) =>
  p.burrowSeen || s.settings?.burrowMap === true;

/** Einstellungen übernehmen; ganzjähriger Ebenezer bekommt seine Stelle (WL-AK-111) */
export function applySettings(w: World, s: State, settings: WorldSettings) {
  s.settings = { ...settings };
  if (settings.mapStart === true) for (const p of Object.values(s.players)) p.islandMap = true;
  if (settings.ebenezer !== true) return;
  if (!s.ebAll) s.ebAll = { ebMoves: 0 };
  const cur = s.ebAll.eb;
  setEbenezer(w, s, cur ?? ebenezerSpot(w, 0, s.xmas?.trees ?? [], ebTaken(w, s)), s.ebAll);
}

/** Nah genug zum Reden? */
export function nearEbenezer(w: World, s: State, p: Player): boolean {
  const e = ebenezerAt(w, s);
  return !!e && Math.hypot(e.x - p.x, e.y - p.y) <= EBENEZER.talk + 0.5;
}

/** Ebenezer geht woanders hin (mindestens 6 Felder weiter) */
export function moveEbenezer(w: World, s: State) {
  const x = ebHome(s);
  if (!x?.eb) return;
  const n = (x.ebMoves ?? 0) + 1;
  const spot = ebenezerSpot(w, s.xmas?.year ?? 0, s.xmas?.trees ?? [], ebTaken(w, s), x.eb, n);
  if (!spot) return;
  x.ebMoves = n;
  setEbenezer(w, s, spot, x);
}

/** Mit Ebenezer reden: unfreundliche Antwort; beim dritten Mal in einer Minute geht er */
export function talkEbenezer(w: World, s: State, p: Player): { text: string; gone: boolean } {
  if (!nearEbenezer(w, s, p)) return { text: "Hier ist niemand.", gone: false };
  const asks = [...(p.ebAsks ?? []).filter((t) => s.total - t < EBENEZER.window), s.total];
  if (tooMany(asks, s.total)) {
    p.ebAsks = [];
    moveEbenezer(w, s);
    if (find(p, "zylinder"))
      return {
        text: `🎩 „${EB_ENOUGH} Nimm den und geh!“ Er wirft dir seinen alten Zylinder zu. ${foundText("zylinder")}`,
        gone: true,
      };
    return { text: `🎩 „${EB_ENOUGH}“`, gone: true };
  }
  p.ebAsks = asks;
  p.ebLine = pickLine(nextRand(s), p.ebLine);
  return { text: `🎩 „${EB_LINES[p.ebLine]}“`, gone: false };
}

/** Man kann nicht durch Ebenezer hindurchlaufen: zu nah → sanft wegschieben */
function pushFromEbenezer(w: World, s: State, p: Player) {
  const e = ebenezerAt(w, s);
  if (!e) return;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy);
  const min = 0.7;
  if (d >= min) return;
  const [ux, uy] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
  const nx = e.x + ux * min;
  const ny = e.y + uy * min;
  if (canStand(w, s, nx, ny)) {
    p.x = nx;
    p.y = ny;
  }
}

/**
 * Weihnachtszeit setzen: `year` = Jahr der Weihnachtszeit oder null. Neue Bäume in einem neuen
 * Jahr; außerhalb der Zeit keine Bäume und keine Schneemänner (sie schmelzen).
 */
export function setSeason(w: World, s: State, year: number | null) {
  if (year === null) {
    s.xmas = null;
    s.snowmen = [];
    s.balls = [];
    // Schneebälle schmelzen
    for (const q of Object.values(s.players)) q.snowballs = 0;
    return;
  }
  if (s.xmas?.year === year && s.xmas.trees.length) return;
  const same = s.xmas?.year === year;
  const keep = same ? s.xmas!.opened : {};
  const keepEb = same ? s.xmas!.eb : undefined;
  const keepMoves = same ? (s.xmas!.ebMoves ?? 0) : 0;
  // nur aus Welt und Jahr: alle Geräte und jeder Neustart sehen dieselben Bäume
  const trees = xmasTreesFor(w, year);
  s.xmas = { year, trees, opened: keep, ebMoves: keepMoves };
  setEbenezer(w, s, keepEb ?? ebenezerSpot(w, year, trees, ebTaken(w, s)), s.xmas);
  // ganzjähriger Ebenezer zu nah an einem neuen Weihnachtsbaum → er geht woanders hin
  const all = s.settings?.ebenezer === true ? s.ebAll?.eb : null;
  if (all && trees.some((t) => Math.hypot(t.x - all.x, t.y - all.y) < 5)) moveEbenezer(w, s);
  // wer genau auf einem Baumfeld steht, geht ein Feld zur Seite
  for (const q of Object.values(s.players)) {
    const tx = Math.floor(q.x);
    const ty = Math.floor(q.y);
    if (!trees.some((t) => t.x === tx && t.y === ty)) continue;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, -1],
    ] as const)
      if (free(w, s, tx + dx, ty + dy)) {
        q.x = tx + dx + 0.5;
        q.y = ty + dy + 0.5;
        break;
      }
  }
  // Pilze unter Weihnachtsbäumen verschwinden
  const cells = new Set(trees.map((t) => idx(w, t.x, t.y)));
  s.mushrooms = s.mushrooms.filter((m) => !cells.has(m));
}

/** Noch nicht geöffnete Bäume für die Karte – erst ab 5 selbst gefundenen */
export function xmasOnMap(s: State, p: Player): XmasTree[] {
  if (!s.xmas || p.xmasYear !== s.xmas.year || p.xmasFound < XMAS.mapAfter) return [];
  return s.xmas.trees.filter((_, k) => s.xmas!.opened[k] === undefined);
}

/** Eine Süßigkeit essen: Hunger +10, Fitness +10 */
export function eatSweet(p: Player): string {
  if (p.sweets <= 0) return "Du hast keine Süßigkeiten dabei.";
  p.sweets--;
  p.needs = {
    ...p.needs,
    hunger: Math.min(100, p.needs.hunger + XMAS.sweetHunger),
    fitness: Math.min(100, p.needs.fitness + XMAS.sweetFitness),
  };
  if (p.needs.fitness > 0) p.exhausted = false;
  return "🍬 Mmh, süß – das gibt Kraft!";
}

function buildSnowman(w: World, s: State, p: Player): string {
  if (!s.xmas) return "Schneemänner gibt es nur in der Weihnachtszeit.";
  if (p.wood < XMAS.snowmanWood) return `Für die Arme brauchst du ${XMAS.snowmanWood} Holz.`;
  const { x, y } = buildSpot(p);
  if (!canBuildAt(w, s, x, y)) return "Hier ist kein Platz – such ein freies, ebenes Feld.";
  p.wood -= XMAS.snowmanWood;
  s.snowmen.push({ id: s.nextSnowman++, x, y, owner: p.id, color: p.color });
  const mine = s.snowmen.filter((m) => m.owner === p.id);
  if (mine.length > XMAS.snowmen) s.snowmen = s.snowmen.filter((m) => m !== mine[0]);
  return "⛄ Dein Schneemann steht!";
}

// --- Schneebälle (WL-AK-85) ----------------------------------------------------------
export const SNOWBALL = {
  pocket: 10,
  range: 6,
  speed: 12,
  cooldown: 0.5,
  powder: 3,
  hat: 1.5,
  hit: 0.6,
};
export const snowAt = (w: World, x: number, y: number) => {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  if (!inside(w, fx, fy)) return false;
  const t = w.terrain[idx(w, fx, fy)];
  return t === T.GRASS || t === T.FOREST;
};

/** Schneeball werfen: fliegt in Blickrichtung */
export function throwSnowball(s: State, p: Player): string | null {
  if (!s.xmas) return null;
  if (p.snowballs <= 0) return "Du hast keine Schneebälle – nimm Schnee vom Boden.";
  if (p.sleeping || p.landing > 0) return null;
  if (p.lastThrow !== undefined && s.total - p.lastThrow < SNOWBALL.cooldown) return null;
  const d = Math.hypot(p.fx, p.fy) || 1;
  p.snowballs--;
  p.lastThrow = s.total;
  s.balls.push({
    id: s.nextBall++,
    x: p.x + (p.fx / d) * 0.4,
    y: p.y + (p.fy / d) * 0.4,
    dx: p.fx / d,
    dy: p.fy / d,
    dist: 0,
    owner: p.id,
  });
  return null;
}

/** Hält der Ball an diesem Feld an? (Bäume, Fels, Hütte, Zelte, Feuer …; Wasser nicht) */
function ballBlocked(w: World, s: State, x: number, y: number): boolean {
  const fx = Math.floor(x);
  const fy = Math.floor(y);
  if (!inside(w, fx, fy)) return true;
  const t = w.terrain[idx(w, fx, fy)]!;
  if (t === T.WATER || t === T.LAKE || t === T.SEA || t === T.BRIDGE || t === T.FORD) return false;
  return !free(w, s, fx, fy) && !s.snowmen.some((m) => m.x === fx && m.y === fy);
}

function stepBalls(w: World, s: State, dt: number, events: GameEvent[]) {
  s.splashes = s.splashes.filter((f) => s.total - f.at < 0.8);
  const done = new Set<number>();
  for (const b of s.balls) {
    let left = SNOWBALL.speed * dt;
    while (left > 0 && !done.has(b.id)) {
      const step = Math.min(0.25, left);
      left -= step;
      b.x += b.dx * step;
      b.y += b.dy * step;
      b.dist += step;
      // Mitspieler getroffen (nie Tiere)
      const hit = Object.values(s.players).find(
        (q) =>
          q.id !== b.owner && q.landing <= 0 && Math.hypot(q.x - b.x, q.y - b.y) < SNOWBALL.hit,
      );
      if (hit) {
        hit.snowyUntil = s.total + SNOWBALL.powder;
        const thrower = s.players[b.owner];
        events.push({ player: b.owner, text: "❄️ Treffer!" });
        events.push({
          player: hit.id,
          text: `❄️ ${thrower?.name ?? "Jemand"} hat dich mit einem Schneeball getroffen!`,
        });
        done.add(b.id);
        break;
      }
      const sm = s.snowmen.find((m) => m.x === Math.floor(b.x) && m.y === Math.floor(b.y));
      if (sm) {
        sm.hatUntil = s.total + SNOWBALL.hat;
        done.add(b.id);
        break;
      }
      if (ballBlocked(w, s, b.x, b.y) || b.dist >= SNOWBALL.range) {
        done.add(b.id);
        break;
      }
    }
    if (done.has(b.id)) s.splashes.push({ x: b.x, y: b.y, at: s.total });
  }
  s.balls = s.balls.filter((b) => !done.has(b.id));
}

// --- Notfall-Ausrüstung: Taschenlampe, Handlaterne (WL-AK-79/86) -------------------------

/** Taschenlampe an/aus */
export function toggleFlash(p: Player): string | null {
  if (p.flashOn) {
    p.flashOn = false;
    return null;
  }
  if (p.battery <= 0) return FLASH_EMPTY;
  p.flashOn = true;
  return null;
}

/** Akku: leert sich mit Lampe an; Sonne lädt tagsüber, Feuer nachts langsam (Lampe aus) */
function stepFlash(s: State, p: Player, dt: number, events: GameEvent[]) {
  const ph = phaseOf(s.total);
  if (ph === "morgen" || ph === "tag") p.battery += (dt * 100) / FLASH.solar;
  else if (!p.flashOn && atFire(s, p)) p.battery += (dt * 100) / FLASH.fire;
  if (p.flashOn) p.battery -= (dt * 100) / FLASH.drain;
  p.battery = Math.max(0, Math.min(100, p.battery));
  if (p.flashOn && p.battery <= 0) {
    p.flashOn = false;
    events.push({ player: p.id, text: FLASH_EMPTY });
  }
}

function buildHandLantern(s: State, p: Player): string {
  if (p.fireflies < HAND_LANTERN.fireflies)
    return `Für eine Handlaterne brauchst du ${HAND_LANTERN.fireflies} Glühwürmchen.`;
  p.fireflies -= HAND_LANTERN.fireflies;
  // leuchtet bis zum nächsten Morgen
  p.handLanternUntil = (Math.floor(s.total / DAY) + 1) * DAY;
  return "🏮 Deine Handlaterne leuchtet bis zum Morgen.";
}

// --- Landschaft (WL-AK-80) -----------------------------------------------------------
export const CASTLE_START = { cans: 3, rockets: 5 };
export const LANDMARK_SEE = 4;
export const STONES_FOUND = "🪨 Ein uralter Steinkreis … niemand weiß, wer ihn gebaut hat.";
export const CASTLE_FOUND = "🏰 Eine alte Burgruine! Im Hof steht eine Schatztruhe.";
const landmarkCache = new WeakMap<World, Set<number>>();
/** Felder von Steinen, Burgmauern, Turm und Schatztruhe (nicht begehbar) */
export function landmarkCells(w: World): Set<number> {
  let set = landmarkCache.get(w);
  if (!set) {
    set = new Set<number>();
    for (const [x, y] of w.stoneCircle?.stones ?? []) set.add(idx(w, x, y));
    const c = w.castle;
    if (c) {
      for (const [x, y] of [...c.walls, ...c.tower]) set.add(idx(w, x, y));
      set.add(idx(w, c.chest.x, c.chest.y));
    }
    if (w.lighthouse) set.add(idx(w, w.lighthouse.x, w.lighthouse.y));
    landmarkCache.set(w, set);
  }
  return set;
}

/** Duft-Hinweis zur Hügelhöhle: im Mittel alle 2 Minuten, ab 15 Feldern (WL-AK-92) */
export const SCENT = { every: 120, minDist: 15 };

export const BURROW_FOUND = "🍵 Du hast die versteckte Hügelhöhle gefunden!";
/** Karte der Insel: Funkgerät oder geschenkte Inselkarte (WL-AK-110) */
export const hasMap = (p: { radio: boolean; islandMap?: boolean }) => p.radio || !!p.islandMap;
export const MAP_FROM_LIGHTHOUSE =
  "🗺️ Der Leuchtturmwärter schickt dir eine Inselkarte im Korb – jetzt hast du eine Karte der Insel!";
export const MAP_FROM_BURROW =
  "🗺️ Der Hügel-Wichtel schenkt dir eine Inselkarte – jetzt hast du eine Karte der Insel!";
export const RING_GIFT =
  "💍 Der Hügel-Wichtel schenkt dir einen Wichtelring! Steck ihn an, dann sehen dich die Tiere nicht.";
export const RING = { wear: 60, rest: 300 };
export const RING_DIZZY = "😵 Dir wird schwindelig – du nimmst den Ring ab.";

const mmss = (sec: number) => {
  const t = Math.max(0, Math.ceil(sec));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};
/** Restliche Tragezeit in Sekunden */
export const ringLeft = (p: Player) => Math.max(0, RING.wear - p.ringUsed);
export const ringLabel = (p: Player) => (p.ringOn ? `💍 ${mmss(ringLeft(p))}` : "💍 Ring");

/** Wichtelring anstecken oder abnehmen (WL-AK-68) */
export function toggleRing(s: State, p: Player): string {
  if (!p.ring) return "Du hast keinen Ring.";
  if (p.ringOn) {
    p.ringOn = false;
    p.ringOffAt = s.total;
    return "💍 Ring abgenommen.";
  }
  if (p.ringBlockedUntil !== null && p.ringBlockedUntil > s.total)
    return `😵 Dir ist noch schwindelig – warte noch ${mmss(p.ringBlockedUntil - s.total)}.`;
  if (p.sleeping) return "Im Schlaf geht das nicht.";
  if (p.ringOffAt !== null && s.total - p.ringOffAt >= RING.rest) p.ringUsed = 0;
  p.ringBlockedUntil = null;
  p.ringOn = true;
  return "💍 Ring angesteckt – die Tiere sehen dich nicht.";
}

function stepRing(s: State, p: Player, dt: number, events: GameEvent[]) {
  if (!p.ringOn) {
    if (p.ringOffAt !== null && s.total - p.ringOffAt >= RING.rest) p.ringUsed = 0;
    return;
  }
  if (p.sleeping) {
    p.ringOn = false;
    p.ringOffAt = s.total;
    return;
  }
  p.ringUsed += dt;
  if (p.ringUsed >= RING.wear) {
    p.ringOn = false;
    p.ringUsed = RING.wear;
    p.ringOffAt = s.total;
    p.ringBlockedUntil = s.total + RING.rest;
    p.dizzyAt = s.total;
    events.push({ player: p.id, text: RING_DIZZY });
  }
}

/** Raketen an der Hütte nehmen oder zurücklegen (WL-AK-65) */
export function rocketMove(
  w: World,
  s: State,
  p: Player,
  dir: "put" | "take",
  n: 1 | 5 = 1,
): string {
  // Raketen gibt es in der Hütte und in der Schatztruhe der Burgruine (WL-AK-80)
  const where = chestNear(w, s, p)?.where;
  if (where !== "hut" && where !== "castle") return "Die Feuerwerkskiste steht in der Hütte.";
  const key = where === "hut" ? "hutRockets" : "castleRockets";
  if (dir === "put") {
    if (p.rockets <= 0) return "Du hast keine Raketen dabei.";
    const k = Math.min(n, p.rockets);
    p.rockets -= k;
    s[key] += k;
    return `🚀 ${k === 1 ? "Rakete" : `${k} Raketen`} zurückgelegt`;
  }
  if (s[key] <= 0)
    return where === "hut"
      ? "Die Feuerwerkskiste ist leer."
      : "In der Schatztruhe sind keine Raketen mehr.";
  if (p.rockets >= FIREWORK.pocket) return "Mehr Raketen passen nicht in deine Taschen.";
  const k = Math.min(n, s[key], FIREWORK.pocket - p.rockets);
  p.rockets += k;
  s[key] -= k;
  return `🚀 ${k === 1 ? "Rakete" : `${k} Raketen`} genommen`;
}

export const ROCKET_DAY = "Feuerwerk sieht man nur, wenn es dunkel ist – warte bis zum Abend!";

/** Rakete zünden (WL-AK-66): nur in Dämmerung und Nacht, Stil ist eine Überraschung */
export function launchRocket(
  w: World,
  s: State,
  p: Player,
): { text: string | null; firework?: Firework } {
  if (p.rockets <= 0 || p.sleeping || p.landing > 0) return { text: null };
  const ph = phaseOf(s.total);
  if (ph !== "daemmerung" && ph !== "nacht") return { text: ROCKET_DAY };
  const tx = Math.floor(p.x);
  const ty = Math.floor(p.y);
  const t = inside(w, tx, ty) ? w.terrain[idx(w, tx, ty)]! : T.SEA;
  if (!terrainWalkable(t)) return { text: "Hier kannst du keine Rakete aufstellen." };
  if (p.lastRocket !== undefined && s.total - p.lastRocket < FIREWORK.cooldown)
    return { text: null };
  p.rockets--;
  p.lastRocket = s.total;
  const f: Firework = {
    id: s.nextFirework++,
    x: p.x,
    y: p.y,
    style: STYLES[Math.floor(nextRand(s) * STYLES.length)]!,
    at: s.total,
    seed: Math.floor(nextRand(s) * 0x7fffffff),
  };
  s.fireworks.push(f);
  while (s.fireworks.length > FIREWORK.max) s.fireworks.shift();
  return { text: null, firework: f };
}

/** Ein Stück hineinlegen oder herausnehmen; jeder darf alles nehmen (Feedback fb_7fx13soz) */
export function chestMove(
  w: World,
  s: State,
  p: Player,
  kind: ItemKind,
  dir: "put" | "take",
): string {
  const c = chestNear(w, s, p);
  if (!c) return "Hier ist keine Truhe.";
  const inChest = c.chest[kind] ?? 0;
  if (dir === "put") {
    if (p[kind] <= 0) return "Davon hast du nichts dabei.";
    if (chestCount(c.chest) >= c.cap) return "Die Truhe ist voll.";
    p[kind]--;
    c.chest[kind] = inChest + 1;
    return `${ITEM_ICON[kind]} in die Truhe gelegt`;
  }
  if (inChest <= 0) return "Das ist nicht in der Truhe.";
  if (p[kind] >= itemLimit(kind)) return "Deine Taschen sind voll.";
  p[kind]++;
  c.chest[kind] = inChest - 1;
  if (c.where === "hut" && kind === "cans" && c.chest.cans === 0 && s.hutRefill === null)
    s.hutRefill = s.total + HUT_CANS.refill;
  return `${ITEM_ICON[kind]} aus der Truhe genommen`;
}

/** nächster wacher Mitspieler in Reichweite (zum Essen geben) */
export function nearbyPlayer(s: State, p: Player, reach = 2): Player | null {
  let best: Player | null = null;
  let bd = reach;
  for (const q of Object.values(s.players)) {
    if (q.id === p.id || q.sleeping || q.landing > 0) continue;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d <= bd) {
      bd = d;
      best = q;
    }
  }
  return best;
}

/** Essen geben (WL-AK-57): ein Stück an den Mitspieler daneben */
export function giveFood(
  s: State,
  p: Player,
  kind: FoodKind,
): { text: string; to?: { player: string; text: string } } {
  const q = nearbyPlayer(s, p);
  if (!q) return { text: "Hier ist niemand, dem du etwas geben kannst." };
  if (p[kind] <= 0) return { text: `Kein ${FOODS[kind].one} dabei.` };
  if (q[kind] >= itemLimit(kind)) return { text: `${q.name} kann nichts mehr tragen.` };
  p[kind]--;
  q[kind]++;
  const what = ITEM_ONE[kind];
  return {
    text: `Du hast ${q.name} ${what} gegeben ${FOODS[kind].icon}`,
    to: { player: q.id, text: `${FOODS[kind].icon} ${p.name} hat dir ${what} gegeben!` },
  };
}

// --- Leuchtturmwärter und Schlossgespenst (WL-AK-93/94) --------------------------------

export const dayOfTotal = (total: number) => Math.floor(total / DAY);

export const atLighthouse = (w: World, p: { x: number; y: number }) =>
  !!w.lighthouse &&
  Math.hypot(w.lighthouse.x + 0.5 - p.x, w.lighthouse.y + 0.5 - p.y) <= LIGHTHOUSE.see;

/** Lichtstrahl dreht sich (Dämmerung und Nacht) */
export const beamOn = (w: World, total: number) => {
  const ph = phaseOf(total);
  return !!w.lighthouse && (ph === "nacht" || ph === "daemmerung");
};

/** Wärter rufen: jedes Mal eine andere Ausrede */
export function callKeeper(w: World, s: State, p: Player): string {
  if (!atLighthouse(w, p)) return "Der Wärter wohnt oben im Leuchtturm.";
  let k = Math.floor(nextRand(s) * (EXCUSES.length - 1));
  if (p.excuse !== undefined && k >= p.excuse) k++;
  p.excuse = Math.min(EXCUSES.length - 1, k);
  return `🗼 „${EXCUSES[p.excuse]}“`;
}

/** Korb: heute noch frei? */
export function basketFree(s: State, p: Player): boolean {
  return p.basketAt === null && p.basketDay !== dayOfTotal(s.total);
}

/** Eine Sache in den Korb legen; nach 30 s kommt ein Geschenk herunter */
export function sendBasket(w: World, s: State, p: Player, kind: BasketKind): string {
  if (!atLighthouse(w, p)) return "Der Korb hängt am Leuchtturm.";
  if (!(BASKET_KINDS as readonly string[]).includes(kind)) return "Das passt nicht in den Korb.";
  if (p.basketAt !== null) return BASKET_BUSY;
  if (p.basketDay === dayOfTotal(s.total)) return BASKET_DONE;
  if (p[kind] <= 0) return "Davon hast du nichts dabei.";
  p[kind]--;
  p.basketKind = kind;
  p.basketAt = s.total + LIGHTHOUSE.basket;
  p.basketDay = dayOfTotal(s.total);
  return BASKET_UP;
}

const giftRoom = (p: Player, g: BasketGift) =>
  g === "rockets"
    ? p.rockets < FIREWORK.pocket
    : g === "cans"
      ? p.cans < LIMITS.food
      : g === "battery"
        ? p.battery < 100
        : p.tea < TEA.max;

/** Korb kommt herunter: ein Geschenk, für das noch Platz ist */
function basketDown(s: State, p: Player): string {
  const thanks = p.basketKind ? BASKET_THANKS[p.basketKind] : "Danke!";
  p.basketAt = null;
  p.basketKind = null;
  const pool = BASKET_GIFTS.filter((g) => giftRoom(p, g));
  if (!pool.length)
    return `🧺 Der Korb kommt runter: ${thanks} Aber deine Taschen sind schon voll.`;
  const g = pool[Math.floor(nextRand(s) * pool.length)]!;
  if (g === "battery") p.battery = 100;
  else p[g]++;
  const shirt = SHIRTS.find((x) => !p.found.includes(x));
  const extra =
    shirt && find(p, shirt) ? ` Und ein T-Shirt liegt auch dabei! ${foundText(shirt)}` : "";
  return `🧺 Der Korb kommt runter: ${thanks} Hier, ${GIFT_TEXT[g]}.${extra}`;
}

/** Sachen, die noch auf der Insel liegen: nicht zurückgegeben und von niemandem eingesteckt */
export function relicsOnGround(w: World, s: State): number[] {
  if (!w.castle) return [];
  const held = new Set<number>();
  for (const q of Object.values(s.players)) for (const k of q.relics ?? []) held.add(k);
  const back = new Set(s.ghostBack);
  return w.relics.map((_, k) => k).filter((k) => !held.has(k) && !back.has(k));
}

/** Das Gespenst ist nur nachts da */
export function ghostAt(w: World, s: State): { x: number; y: number } | null {
  if (!w.castle || !isNight(s.total)) return null;
  return ghostSpot(w.castle.chest, s.total);
}

export const ghostHappy = (s: State) => s.ghostBack.length >= GHOST_ITEMS.length;

export function nearGhost(w: World, s: State, p: { x: number; y: number }): boolean {
  const g = ghostAt(w, s);
  return !!g && Math.hypot(g.x - p.x, g.y - p.y) <= GHOST.see;
}

/** Noch fehlende Sachen (für das Gespräch) */
export const ghostMissing = (s: State) =>
  GHOST_ITEMS.map((_, k) => k).filter((k) => !s.ghostBack.includes(k));

/** Eine eingesteckte Sache zurückgeben: nächster Teil der Geschichte und 1 Rakete */
export function returnRelic(w: World, s: State, p: Player): string {
  if (!nearGhost(w, s, p)) return "Das Gespenst kommt nur nachts in die Burgruine.";
  if (ghostHappy(s)) return GHOST_DONE;
  const k = p.relics.shift();
  if (k === undefined) return GHOST_ASK;
  if (!s.ghostBack.includes(k)) s.ghostBack.push(k);
  const it = GHOST_ITEMS[k]!;
  const part = GHOST_STORY[Math.min(GHOST_STORY.length, s.ghostBack.length) - 1]!;
  let text = `👻 ${it.icon} ${part}`;
  if (p.rockets < FIREWORK.pocket) {
    p.rockets++;
    text += " Hier, eine 🚀 Rakete für dich!";
  }
  if (ghostHappy(s)) text += ` ${GHOST_DONE}`;
  return text;
}

/** Je Figur und Zeitschritt: Leuchtturm-Besuch, Korb, Tages-Hinweis in der Burg */
function stepVisitors(w: World, s: State, p: Player, events: GameEvent[]) {
  pushFromEbenezer(w, s, p);
  const lh = w.lighthouse;
  const lhDist = lh ? Math.hypot(lh.x + 0.5 - p.x, lh.y + 0.5 - p.y) : Infinity;
  const parts: string[] = [];
  if (lh && !p.lighthouseSeen && lhDist <= LANDMARK_SEE) {
    p.lighthouseSeen = true;
    parts.push(LIGHTHOUSE_FOUND);
  }
  // Inselkarte im Korb (WL-AK-110): wie das Funkgerät am Flugzeug, zählt nicht als Korb des Tages
  if (lh && !hasMap(p) && lhDist <= LIGHTHOUSE.see) {
    p.islandMap = true;
    parts.push(MAP_FROM_LIGHTHOUSE);
  }
  if (parts.length) events.push({ player: p.id, text: parts.join(" ") });
  if (p.basketAt !== null && p.basketAt <= s.total)
    events.push({ player: p.id, text: basketDown(s, p) });
  const ca = w.castle;
  const day = dayOfTotal(s.total);
  if (
    ca &&
    !isNight(s.total) &&
    !ghostHappy(s) &&
    p.ghostHintDay !== day &&
    Math.hypot(ca.chest.x + 0.5 - p.x, ca.chest.y + 0.5 - p.y) <= LANDMARK_SEE
  ) {
    p.ghostHintDay = day;
    events.push({ player: p.id, text: GHOST_DAY });
  }
}

/** Hardcore (WL-AK-114): bei Hunger, Durst oder Wärme 0 läuft ein Countdown; true = gestorben */
export function stepDoom(s: State, p: Player, dt: number, events: GameEvent[]): boolean {
  if (!hardcore(s)) {
    p.doom = null;
    return false;
  }
  // Nächte-Zähler (WL-AK-118): jeder neue Morgen, den man lebend erreicht, zählt
  const day = dayOfTotal(s.total);
  if (p.nightsDay === undefined || p.nightsDay === null) p.nightsDay = day;
  else if (day > p.nightsDay) {
    p.nights = (p.nights ?? 0) + day - p.nightsDay;
    p.nightsDay = day;
  }
  const cause = doomCause(p.needs);
  if (!cause) {
    if (p.doom) events.push({ player: p.id, text: DOOM_SAFE });
    p.doom = null;
    return false;
  }
  if (!p.doom || p.doom.cause !== cause) {
    p.doom = { cause, left: p.doom?.left ?? HARDCORE.grace };
    if (p.doom.left >= HARDCORE.grace) events.push({ player: p.id, text: DOOM_WARN[cause] });
    return false;
  }
  p.doom.left = Math.max(0, p.doom.left - dt);
  if (p.doom.left > 0) return false;
  p.dead = { cause, days: dayOfTotal(s.total) + 1, nights: p.nights ?? 0 };
  p.doom = null;
  p.sleeping = false;
  p.moving = false;
  p.running = false;
  for (const q of Object.values(s.players))
    if (q.id !== p.id) events.push({ player: q.id, text: `💀 ${p.name} hat es nicht geschafft.` });
  return true;
}

/** Weihnachtsmann-Einstellung (WL-AK-115): fehlt = an */
export const santaOn = (s: State) => s.settings?.santa !== false;

// --- Geschenk vom Schlitten (WL-AK-117) -----------------------------------------------
export const SANTA_GIFT = { every: 3, fall: 2, hat: "weihnachtsmuetze" };
export const SANTA_GIFT_DROP =
  "🎁 Der Weihnachtsmann hat ein Geschenk verloren – schau auf die Karte!";
const reachCache = new WeakMap<World, Uint8Array>();

/** Stelle des Geschenks der Fahrt `k`: jede dritte Fahrt, freies erreichbares Land unter der Route */
export function santaGiftSpot(
  w: World,
  s: State,
  k: number,
): { x: number; y: number; t: number } | null {
  if (k % SANTA_GIFT.every !== 0) return null;
  const reach = reachCache.get(w) ?? reachable(w, true);
  reachCache.set(w, reach);
  const r = santaAt(w.seed, w.size, k * SANTA.flight).route;
  const len = Math.hypot(r.to.x - r.from.x, r.to.y - r.from.y);
  const cells: { x: number; y: number; t: number }[] = [];
  const seen = new Set<number>();
  for (let n = 0; n <= len; n++) {
    const t = n / len;
    if (t < 0.05 || t > 0.95) continue;
    const x = Math.floor(r.from.x + (r.to.x - r.from.x) * t);
    const y = Math.floor(r.from.y + (r.to.y - r.from.y) * t);
    if (!inside(w, x, y)) continue;
    const i = idx(w, x, y);
    if (seen.has(i)) continue;
    seen.add(i);
    if (reach[i] && free(w, s, x, y)) cells.push({ x, y, t });
  }
  if (!cells.length) return null;
  const pick = rng((w.seed ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0);
  return cells[Math.floor(pick() * cells.length)]!;
}

/** Host: Geschenk ablegen, wenn der Schlitten darüber ist; außerhalb der Zeit ist es weg */
export function stepSantaGift(w: World, s: State, active: boolean): GameEvent[] {
  if (!active) {
    s.santaGift = null;
    return [];
  }
  const sa = santaAt(w.seed, w.size, s.total);
  if (sa.k <= s.santaGiftK) return [];
  const spot = santaGiftSpot(w, s, sa.k);
  if (!spot) {
    s.santaGiftK = sa.k;
    return [];
  }
  if ((s.total - sa.k * SANTA.flight) / SANTA.flight < spot.t) return [];
  s.santaGiftK = sa.k;
  s.santaGift = { x: spot.x, y: spot.y, at: s.total };
  for (const p of Object.values(s.players))
    if (Math.floor(p.x) === spot.x && Math.floor(p.y) === spot.y) unstick(w, s, p);
  return Object.values(s.players).map((p) => ({ player: p.id, text: SANTA_GIFT_DROP }));
}

/** Öffnen: erst die Mütze, danach Vorräte; volle Taschen → bleibt liegen */
export function openSantaGift(s: State, p: Player): string {
  if (!s.santaGift) return "Hier ist kein Geschenk.";
  if (find(p, SANTA_GIFT.hat)) {
    s.santaGift = null;
    return `🎁 Ein Geschenk vom Weihnachtsmann! ${foundText(SANTA_GIFT.hat)}`;
  }
  const options = [
    { room: XMAS.pocket - p.sweets, n: 5, add: (k: number) => (p.sweets += k), icon: "🍬" },
    { room: FIREWORK.pocket - p.rockets, n: 3, add: (k: number) => (p.rockets += k), icon: "🚀" },
    { room: LIMITS.food - p.cans, n: 2, add: (k: number) => (p.cans += k), icon: "🥫" },
  ].filter((o) => o.room > 0);
  if (!options.length) return "Deine Taschen sind voll!";
  const o = options[Math.floor(nextRand(s) * options.length)]!;
  const k = Math.min(o.n, o.room);
  o.add(k);
  s.santaGift = null;
  return `🎁 Ein Geschenk vom Weihnachtsmann: ${k} ${o.icon}!`;
}
