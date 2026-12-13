import { inside, type World } from "./world.ts";
import { FIREWORK, STYLES, type Firework } from "./fireworks.ts";
import { BASKET_KINDS, GHOST_ITEMS, type BasketKind } from "./visitors.ts";
import { isFindable, sanitizeLook, type Look } from "./look.ts";
import {
  ANIMALS,
  FLASK,
  FOOD_KINDS,
  ITEM_KINDS,
  WISHES,
  isColor,
  type Animal,
  type Lantern,
  type Snowman,
  type Ball,
  setSeason,
  setEbenezer,
  type Wish,
  type Chest,
  type ItemKind,
  type Fire,
  type Hammock,
  type DoomCause,
  type FoodKind,
  type Player,
  type State,
} from "./sim.ts";

/** Netzwerk-Protokoll (WL-AK-12): JSON mit Versionsnummer, ungültige Nachrichten → null. */
export const VERSION = 1;

export type GuestMsg =
  | { v: 1; k: "hello"; name: string; color: string; look?: Look }
  | { v: 1; k: "look"; look: Look }
  | {
      v: 1;
      k: "move";
      x: number;
      y: number;
      fx: number;
      fy: number;
      moving: boolean;
      running: boolean;
    }
  | { v: 1; k: "act" }
  | { v: 1; k: "eat"; food?: FoodKind }
  | {
      v: 1;
      k: "build";
      kind: "tent" | "fire" | "bridge" | "rod" | "lantern" | "snowman" | "handlantern";
    }
  | { v: 1; k: "chest"; kind: ItemKind; dir: "put" | "take" }
  | { v: 1; k: "give"; food: FoodKind }
  | { v: 1; k: "rocket"; dir: "put" | "take"; n: 1 | 5 }
  | { v: 1; k: "launch" }
  | { v: 1; k: "ring" }
  | { v: 1; k: "wish" }
  | { v: 1; k: "tea" }
  | { v: 1; k: "sweet" }
  | { v: 1; k: "throw" }
  | { v: 1; k: "flash" }
  | { v: 1; k: "keeper" }
  | { v: 1; k: "basket"; kind: BasketKind }
  | { v: 1; k: "ghost" }
  | { v: 1; k: "ebenezer" }
  | { v: 1; k: "sip" }
  | { v: 1; k: "unhang" };

export interface PlayerSnap {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  fx: number;
  fy: number;
  moving: boolean;
  sleeping: boolean;
  tent: { x: number; y: number } | null;
  /** warmth/thirst fehlen bei älteren Gastgebern → 100 */
  needs: { hunger: number; rest: number; fitness: number; warmth?: number; thirst?: number };
  /** Trinkflasche und Hängematte (WL-AK-102/103; fehlen bei älteren Gastgebern) */
  flask?: number;
  hammock?: Hammock | null;
  /** Aussehen und gefundene Kleidung (WL-AK-106/107; fehlen bei älteren Gastgebern) */
  look?: Look;
  found?: string[];
  wood: number;
  berries: number;
  /** Vorräte (fehlen bei älteren Gastgebern → 0) */
  apples?: number;
  /** Kokosnüsse (WL-AK-91; fehlen bei älteren Gastgebern) */
  coconuts?: number;
  mushrooms?: number;
  cans?: number;
  /** Angeln (WL-AK-54; fehlen bei älteren Gastgebern) */
  fish?: number;
  rod?: boolean;
  /** Feuerwerksraketen (WL-AK-65; fehlen bei älteren Gastgebern) */
  rockets?: number;
  /** Wichtelring (WL-AK-68; fehlen bei älteren Gastgebern) */
  ring?: boolean;
  ringOn?: boolean;
  ringUsed?: number;
  ringBlockedUntil?: number | null;
  /** Wichtel-Aufträge, Tee, Glühwürmchen (WL-AK-70/71; fehlen bei älteren Gastgebern) */
  wish?: Wish | null;
  wishDay?: number;
  wishesDone?: number;
  tea?: number;
  fireflies?: number;
  /** Weihnachtszeit (WL-AK-75; fehlen bei älteren Gastgebern) */
  sweets?: number;
  xmasFound?: number;
  xmasYear?: number;
  /** Schneebälle (WL-AK-85; fehlen bei älteren Gastgebern) */
  snowballs?: number;
  snowyUntil?: number;
  /** Taschenlampe und Handlaterne (WL-AK-79/86; fehlen bei älteren Gastgebern) */
  battery?: number;
  flashOn?: boolean;
  handLanternUntil?: number | null;
  /** Leuchtturm-Korb und Gespenster-Sachen (WL-AK-93/94; fehlen bei älteren Gastgebern) */
  basketDay?: number;
  basketAt?: number | null;
  relics?: number[];
  radio: boolean;
  /** fehlt bei älteren Gastgebern (WL-AK-110) */
  islandMap?: boolean;
  landing: number;
  /** Hardcore (WL-AK-114); fehlt bei älteren Gastgebern */
  doom?: { cause: DoomCause; left: number } | null;
  dead?: { cause: DoomCause; days: number; nights?: number } | null;
  /** Nächte-Zähler (WL-AK-118) */
  nights?: number;
}

const isCause = (c: unknown): c is DoomCause => c === "hunger" || c === "thirst" || c === "cold";

/** Nur was in der Nähe der Gäste liegt wird geschickt (große Insel, max. 16 KB je Nachricht) */
export const SNAP_RADIUS = 30;

export interface Snap {
  v: 1;
  k: "snap";
  total: number;
  stumps: number[];
  /** [Strauch-Index, Beeren] der Sträucher in der Nähe */
  berries: [number, number][];
  fires: Fire[];
  /** gebaute Brückenfelder (Feld-Index) */
  bridges: number[];
  /** Regenbogenspur rund um die Gäste: [Feld-Index, sichtbar bis] (fehlt bei älteren Gastgebern) */
  trail?: [number, number][];
  /** [Art-Index, x, y] */
  animals: [number, number, number][];
  players: PlayerSnap[];
  /** Hütte und Essen (WL-AK-42; fehlen bei älteren Gastgebern) */
  appleEmpty?: [number, number][];
  mushrooms?: number[];
  /** ältere Gastgeber (vor der Truhe) */
  hutCans?: number;
  /** Truhen (WL-AK-56) */
  hutChest?: Chest;
  tentChests?: Record<string, Chest>;
  /** ruhende Fischstellen [Index, bis] (WL-AK-54) */
  fishRest?: [number, number][];
  /** Feuerwerk (WL-AK-65/66; fehlen bei älteren Gastgebern) */
  hutRockets?: number;
  /** Schatztruhe der Burgruine (WL-AK-80) */
  castleChest?: Chest;
  castleRockets?: number;
  fireworks?: Firework[];
  /** Glühwürmchen und Laternen (WL-AK-71) */
  swarmCaught?: [number, number][];
  lanterns?: Lantern[];
  /** Weihnachtszeit (WL-AK-75/76): Jahr und geöffnete Bäume [Nummer, wer]; null = keine */
  xmas?: {
    year: number;
    opened: [number, string][];
    /** Ebenezer (WL-AK-98): Stelle x, y und wie oft er weggegangen ist */
    eb?: [number, number, number] | null;
  } | null;
  snowmen?: Snowman[];
  /** Schneebälle in der Luft und Flocken-Wolken (WL-AK-85) */
  balls?: Ball[];
  splashes?: { x: number; y: number; at: number }[];
  /** dem Schlossgespenst zurückgegebene Sachen (WL-AK-94) */
  ghostBack?: number[];
  /** Welt-Einstellungen und ganzjähriger Ebenezer (WL-AK-111; fehlen bei älteren Gastgebern) */
  settings?: {
    ebenezer?: boolean;
    burrowMap?: boolean;
    hardcore?: boolean;
    santa?: boolean;
    mapStart?: boolean;
  };
  ebAll?: [number, number, number] | null;
  /** Geschenk vom Schlitten [x, y, at] (WL-AK-117); fehlt bei älteren Gastgebern */
  santaGift?: [number, number, number] | null;
}

export type HostMsg =
  { v: 1; k: "welcome"; seed: number } | Snap | { v: 1; k: "toast"; text: string; quiet?: boolean };

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const str = (x: unknown, max = 200): x is string => typeof x === "string" && x.length <= max;
const bool = (x: unknown): x is boolean => typeof x === "boolean";
const obj = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);

export function parseGuest(d: unknown): GuestMsg | null {
  if (!obj(d) || d.v !== VERSION) return null;
  switch (d.k) {
    case "hello":
      return str(d.name, 12) && isColor(d.color)
        ? {
            v: 1,
            k: "hello",
            name: d.name,
            color: d.color,
            ...(d.look !== undefined ? { look: sanitizeLook(d.look) } : {}),
          }
        : null;
    case "look":
      // Aussehen (WL-AK-106): ungültige Werte einzeln → Standard
      return obj(d.look) ? { v: 1, k: "look", look: sanitizeLook(d.look) } : null;
    case "move":
      return num(d.x) && num(d.y) && num(d.fx) && num(d.fy) && bool(d.moving) && bool(d.running)
        ? {
            v: 1,
            k: "move",
            x: d.x,
            y: d.y,
            fx: d.fx,
            fy: d.fy,
            moving: d.moving,
            running: d.running,
          }
        : null;
    case "act":
      return { v: 1, k: "act" };
    case "eat":
      if (d.food === undefined) return { v: 1, k: "eat" };
      return (FOOD_KINDS as unknown[]).includes(d.food)
        ? { v: 1, k: "eat", food: d.food as FoodKind }
        : null;
    case "build":
      return d.kind === "tent" ||
        d.kind === "fire" ||
        d.kind === "bridge" ||
        d.kind === "rod" ||
        d.kind === "lantern" ||
        d.kind === "snowman" ||
        d.kind === "handlantern"
        ? { v: 1, k: "build", kind: d.kind }
        : null;
    case "chest":
      return (ITEM_KINDS as readonly unknown[]).includes(d.kind) &&
        (d.dir === "put" || d.dir === "take")
        ? { v: 1, k: "chest", kind: d.kind as ItemKind, dir: d.dir }
        : null;
    case "rocket":
      return (d.dir === "put" || d.dir === "take") && (d.n === 1 || d.n === 5)
        ? { v: 1, k: "rocket", dir: d.dir, n: d.n }
        : null;
    case "launch":
      return { v: 1, k: "launch" };
    case "ring":
      return { v: 1, k: "ring" };
    case "wish":
      return { v: 1, k: "wish" };
    case "tea":
      return { v: 1, k: "tea" };
    case "sweet":
      return { v: 1, k: "sweet" };
    case "throw":
      return { v: 1, k: "throw" };
    case "flash":
      return { v: 1, k: "flash" };
    case "keeper":
      return { v: 1, k: "keeper" };
    case "basket":
      return (BASKET_KINDS as readonly unknown[]).includes(d.kind)
        ? { v: 1, k: "basket", kind: d.kind as BasketKind }
        : null;
    case "ghost":
      return { v: 1, k: "ghost" };
    case "ebenezer":
      return { v: 1, k: "ebenezer" };
    case "sip":
      return { v: 1, k: "sip" };
    case "unhang":
      return { v: 1, k: "unhang" };
    case "give":
      return (FOOD_KINDS as unknown[]).includes(d.food)
        ? { v: 1, k: "give", food: d.food as FoodKind }
        : null;
    default:
      return null;
  }
}

const isHammock = (h: unknown): h is Hammock =>
  obj(h) && num(h.x) && num(h.y) && num(h.a) && num(h.b);

function playerSnap(p: unknown): p is PlayerSnap {
  if (!obj(p) || !obj(p.needs)) return false;
  const t = p.tent;
  return (
    str(p.id, 20) &&
    str(p.name, 12) &&
    isColor(p.color) &&
    num(p.x) &&
    num(p.y) &&
    num(p.fx) &&
    num(p.fy) &&
    bool(p.moving) &&
    bool(p.sleeping) &&
    (t === null || (obj(t) && num(t.x) && num(t.y))) &&
    num(p.needs.hunger) &&
    num(p.needs.rest) &&
    num(p.needs.fitness) &&
    (p.needs.warmth === undefined || num(p.needs.warmth)) &&
    (p.needs.thirst === undefined || num(p.needs.thirst)) &&
    (p.flask === undefined || num(p.flask)) &&
    (p.hammock === undefined || p.hammock === null || isHammock(p.hammock)) &&
    num(p.wood) &&
    num(p.berries) &&
    (["apples", "mushrooms", "cans", "fish", "coconuts"] as const).every(
      (k) => p[k] === undefined || num(p[k]),
    ) &&
    (p.rod === undefined || bool(p.rod)) &&
    (p.rockets === undefined || num(p.rockets)) &&
    (p.ring === undefined || bool(p.ring)) &&
    (p.ringOn === undefined || bool(p.ringOn)) &&
    (p.ringUsed === undefined || num(p.ringUsed)) &&
    (p.ringBlockedUntil === undefined || p.ringBlockedUntil === null || num(p.ringBlockedUntil)) &&
    (p.wish === undefined || p.wish === null || isWish(p.wish)) &&
    (
      [
        "wishDay",
        "wishesDone",
        "tea",
        "fireflies",
        "sweets",
        "xmasFound",
        "xmasYear",
        "snowballs",
        "snowyUntil",
        "battery",
      ] as const
    ).every((k) => p[k] === undefined || num(p[k])) &&
    (p.flashOn === undefined || bool(p.flashOn)) &&
    (p.handLanternUntil === undefined || p.handLanternUntil === null || num(p.handLanternUntil)) &&
    (p.basketDay === undefined || num(p.basketDay)) &&
    (p.basketAt === undefined || p.basketAt === null || num(p.basketAt)) &&
    (p.relics === undefined || isRelics(p.relics)) &&
    bool(p.radio) &&
    (p.islandMap === undefined || bool(p.islandMap)) &&
    num(p.landing) &&
    (p.doom === undefined ||
      p.doom === null ||
      (obj(p.doom) && isCause(p.doom.cause) && num(p.doom.left))) &&
    (p.dead === undefined ||
      p.dead === null ||
      (obj(p.dead) &&
        isCause(p.dead.cause) &&
        num(p.dead.days) &&
        (p.dead.nights === undefined || num(p.dead.nights)))) &&
    (p.nights === undefined || num(p.nights))
  );
}

export function parseHost(d: unknown): HostMsg | null {
  if (!obj(d) || d.v !== VERSION) return null;
  if (d.k === "welcome") return num(d.seed) ? { v: 1, k: "welcome", seed: d.seed } : null;
  if (d.k === "toast")
    return str(d.text)
      ? { v: 1, k: "toast", text: d.text, ...(d.quiet === true ? { quiet: true } : {}) }
      : null;
  if (d.k !== "snap") return null;
  if (
    !num(d.total) ||
    !Array.isArray(d.stumps) ||
    !d.stumps.every(num) ||
    !Array.isArray(d.berries) ||
    !d.berries.every((b) => Array.isArray(b) && b.length === 2 && b.every(num)) ||
    !Array.isArray(d.bridges) ||
    !d.bridges.every(num) ||
    (d.trail !== undefined &&
      (!Array.isArray(d.trail) ||
        !d.trail.every((t) => Array.isArray(t) && t.length === 2 && t.every(num)))) ||
    (d.appleEmpty !== undefined &&
      (!Array.isArray(d.appleEmpty) ||
        !d.appleEmpty.every((t) => Array.isArray(t) && t.length === 2 && t.every(num)))) ||
    (d.mushrooms !== undefined && (!Array.isArray(d.mushrooms) || !d.mushrooms.every(num))) ||
    (d.hutCans !== undefined && !num(d.hutCans)) ||
    (d.hutChest !== undefined && !isChest(d.hutChest)) ||
    (d.tentChests !== undefined &&
      (!obj(d.tentChests) || !Object.values(d.tentChests).every(isChest))) ||
    (d.fishRest !== undefined &&
      (!Array.isArray(d.fishRest) ||
        !d.fishRest.every((t) => Array.isArray(t) && t.length === 2 && t.every(num)))) ||
    (d.hutRockets !== undefined && !num(d.hutRockets)) ||
    (d.castleChest !== undefined && !isChest(d.castleChest)) ||
    (d.castleRockets !== undefined && !num(d.castleRockets)) ||
    (d.swarmCaught !== undefined &&
      (!Array.isArray(d.swarmCaught) ||
        !d.swarmCaught.every((t) => Array.isArray(t) && t.length === 2 && t.every(num)))) ||
    (d.xmas !== undefined &&
      d.xmas !== null &&
      (!obj(d.xmas) ||
        !num(d.xmas.year) ||
        !Array.isArray(d.xmas.opened) ||
        !d.xmas.opened.every(
          (t) => Array.isArray(t) && t.length === 2 && num(t[0]) && str(t[1], 20),
        ) ||
        (d.xmas.eb !== undefined &&
          d.xmas.eb !== null &&
          (!Array.isArray(d.xmas.eb) ||
            d.xmas.eb.length !== 3 ||
            !d.xmas.eb.every((n) => Number.isInteger(n) && (n as number) >= 0))))) ||
    (d.snowmen !== undefined &&
      (!Array.isArray(d.snowmen) ||
        !d.snowmen.every(
          (m) =>
            obj(m) &&
            num(m.id) &&
            num(m.x) &&
            num(m.y) &&
            str(m.owner, 20) &&
            isColor(m.color) &&
            (m.hatUntil === undefined || num(m.hatUntil)),
        ))) ||
    (d.balls !== undefined &&
      (!Array.isArray(d.balls) ||
        d.balls.length > 100 ||
        !d.balls.every(
          (b) =>
            obj(b) &&
            ["id", "x", "y", "dx", "dy", "dist"].every((k) => num(b[k])) &&
            str(b.owner, 20),
        ))) ||
    (d.splashes !== undefined &&
      (!Array.isArray(d.splashes) ||
        d.splashes.length > 100 ||
        !d.splashes.every((f) => obj(f) && num(f.x) && num(f.y) && num(f.at)))) ||
    (d.lanterns !== undefined &&
      (!Array.isArray(d.lanterns) ||
        !d.lanterns.every(
          (l) => obj(l) && num(l.id) && num(l.x) && num(l.y) && str(l.owner, 20),
        ))) ||
    (d.fireworks !== undefined &&
      (!Array.isArray(d.fireworks) ||
        d.fireworks.length > FIREWORK.max ||
        !d.fireworks.every(
          (f) =>
            obj(f) &&
            num(f.id) &&
            num(f.x) &&
            num(f.y) &&
            num(f.at) &&
            num(f.seed) &&
            (STYLES as readonly unknown[]).includes(f.style),
        ))) ||
    (d.ghostBack !== undefined && !isRelics(d.ghostBack)) ||
    (d.settings !== undefined &&
      (!obj(d.settings) ||
        Object.values(d.settings).some((v) => v !== undefined && typeof v !== "boolean"))) ||
    (d.santaGift !== undefined &&
      d.santaGift !== null &&
      (!Array.isArray(d.santaGift) ||
        d.santaGift.length !== 3 ||
        !d.santaGift.every((n) => num(n)))) ||
    (d.ebAll !== undefined &&
      d.ebAll !== null &&
      (!Array.isArray(d.ebAll) ||
        d.ebAll.length !== 3 ||
        !d.ebAll.every((n) => Number.isInteger(n) && (n as number) >= 0))) ||
    !Array.isArray(d.fires) ||
    !d.fires.every((f) => obj(f) && num(f.id) && num(f.x) && num(f.y) && num(f.until)) ||
    !Array.isArray(d.animals) ||
    !d.animals.every(
      (a) =>
        Array.isArray(a) && a.length === 3 && a.every(num) && ANIMALS[a[0] as number] !== undefined,
    ) ||
    !Array.isArray(d.players) ||
    !d.players.every(playerSnap)
  )
    return null;
  return d as unknown as Snap;
}

/** Gastgeber: Zustand → Schnappschuss (nur rund um die angegebenen Orte, meist die Gäste) */
export function toSnap(w: World, s: State, focus: { x: number; y: number }[]): Snap {
  const near = (x: number, y: number) =>
    focus.some((f) => Math.abs(f.x - x) <= SNAP_RADIUS && Math.abs(f.y - y) <= SNAP_RADIUS);
  return {
    v: 1,
    k: "snap",
    total: s.total,
    stumps: Object.keys(s.stumps)
      .map(Number)
      .filter((k) => {
        const t = w.trees[k];
        return !!t && near(t.x, t.y);
      }),
    berries: w.bushes.flatMap((b, i): [number, number][] =>
      near(b.x, b.y) ? [[i, s.berries[i]!]] : [],
    ),
    fires: s.fires.filter((f) => near(f.x, f.y)).map((f) => ({ ...f })),
    bridges: Object.keys(s.bridges).map(Number),
    trail: Object.entries(s.trail)
      .map(([k, until]): [number, number] => [Number(k), until])
      .filter(([k, until]) => until > s.total && near(k % w.size, Math.floor(k / w.size))),
    appleEmpty: Object.entries(s.appleEmpty)
      .map(([k, until]): [number, number] => [Number(k), until])
      .filter(([k]) => {
        const t = w.trees[k];
        return !!t && near(t.x, t.y);
      }),
    mushrooms: s.mushrooms.filter((m) => near(m % w.size, Math.floor(m / w.size))),
    hutChest: { ...s.hutChest },
    tentChests: Object.fromEntries(
      Object.entries(s.tentChests).filter(([id]) => {
        const t = s.players[id]?.tent;
        return !!t && near(t.x, t.y);
      }),
    ),
    fishRest: Object.entries(s.fishRest)
      .map(([k, until]): [number, number] => [Number(k), until])
      .filter(([k, until]) => {
        const f = w.fish[k];
        return until > s.total && !!f && near(f.x, f.y);
      }),
    hutRockets: s.hutRockets,
    castleChest: { ...s.castleChest },
    castleRockets: s.castleRockets,
    swarmCaught: Object.entries(s.swarmCaught).map(([k, n]): [number, number] => [Number(k), n]),
    lanterns: s.lanterns.map((l) => ({ ...l })),
    xmas: s.xmas
      ? {
          year: s.xmas.year,
          opened: Object.entries(s.xmas.opened).map(([k, v]): [number, string] => [Number(k), v]),
          eb: s.xmas.eb ? [s.xmas.eb.x, s.xmas.eb.y, s.xmas.ebMoves ?? 0] : null,
        }
      : null,
    snowmen: s.snowmen.map((m) => ({ ...m })),
    balls: s.balls.map((b) => ({ ...b })),
    splashes: s.splashes.map((f) => ({ ...f })),
    ghostBack: [...s.ghostBack],
    settings: { ...s.settings },
    santaGift: s.santaGift ? [s.santaGift.x, s.santaGift.y, s.santaGift.at] : null,
    ebAll: s.ebAll?.eb ? [s.ebAll.eb.x, s.ebAll.eb.y, s.ebAll.ebMoves ?? 0] : null,
    // Feuerwerk sieht man von weit her: alle schicken
    fireworks: s.fireworks.map((f) => ({ ...f })),
    animals: s.animals
      .filter((a) => near(a.x, a.y))
      .map((a) => [ANIMALS.indexOf(a.kind), +a.x.toFixed(2), +a.y.toFixed(2)]),
    players: Object.values(s.players).map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      x: +p.x.toFixed(2),
      y: +p.y.toFixed(2),
      fx: +p.fx.toFixed(2),
      fy: +p.fy.toFixed(2),
      moving: p.moving,
      sleeping: p.sleeping,
      tent: p.tent,
      needs: p.needs,
      flask: p.flask,
      hammock: p.hammock,
      look: p.look,
      found: [...p.found],
      wood: p.wood,
      berries: p.berries,
      apples: p.apples,
      coconuts: p.coconuts,
      mushrooms: p.mushrooms,
      cans: p.cans,
      fish: p.fish,
      rod: p.rod,
      rockets: p.rockets,
      ring: p.ring,
      ringOn: p.ringOn,
      ringUsed: +p.ringUsed.toFixed(1),
      ringBlockedUntil: p.ringBlockedUntil,
      wish: p.wish,
      wishDay: p.wishDay,
      wishesDone: p.wishesDone,
      tea: p.tea,
      fireflies: p.fireflies,
      sweets: p.sweets,
      xmasFound: p.xmasFound,
      xmasYear: p.xmasYear,
      snowballs: p.snowballs,
      ...(p.snowyUntil !== undefined ? { snowyUntil: p.snowyUntil } : {}),
      battery: Math.round(p.battery),
      flashOn: p.flashOn,
      handLanternUntil: p.handLanternUntil,
      basketDay: p.basketDay,
      basketAt: p.basketAt,
      relics: [...p.relics],
      radio: p.radio,
      islandMap: p.islandMap,
      landing: +p.landing.toFixed(2),
      doom: p.doom ? { cause: p.doom.cause, left: Math.ceil(p.doom.left) } : null,
      dead: p.dead ?? null,
      nights: p.nights ?? 0,
    })),
  };
}

/** Gast: Schnappschuss übernehmen; die eigene Position bleibt lokal. */
/** `w` (die Welt) braucht es für die Weihnachtsbäume; ohne Welt bleiben sie, wie sie sind */
export function applySnap(s: State, snap: Snap, me: string, first: boolean, w?: World) {
  s.total = snap.total;
  s.stumps = Object.fromEntries(snap.stumps.map((k) => [k, Infinity]));
  for (const [i, n] of snap.berries) if (i >= 0 && i < s.berries.length) s.berries[i] = n;
  s.fires = snap.fires;
  s.bridges = Object.fromEntries(snap.bridges.map((i) => [i, 1 as const]));
  s.trail = Object.fromEntries(snap.trail ?? []);
  s.appleEmpty = Object.fromEntries(snap.appleEmpty ?? []);
  s.mushrooms = snap.mushrooms ?? [];
  if (snap.hutChest) s.hutChest = snap.hutChest;
  else if (snap.hutCans !== undefined) s.hutChest = { cans: snap.hutCans };
  if (snap.tentChests) s.tentChests = snap.tentChests;
  s.fishRest = Object.fromEntries(snap.fishRest ?? []);
  if (snap.hutRockets !== undefined) s.hutRockets = Math.max(0, Math.floor(snap.hutRockets));
  if (snap.castleChest) s.castleChest = snap.castleChest;
  if (snap.castleRockets !== undefined)
    s.castleRockets = Math.max(0, Math.floor(snap.castleRockets));
  s.fireworks = snap.fireworks ?? [];
  s.swarmCaught = Object.fromEntries(snap.swarmCaught ?? []);
  if (snap.lanterns) s.lanterns = snap.lanterns;
  if (snap.snowmen) s.snowmen = snap.snowmen;
  if (snap.santaGift !== undefined)
    s.santaGift = snap.santaGift
      ? { x: snap.santaGift[0], y: snap.santaGift[1], at: snap.santaGift[2] }
      : null;
  s.balls = snap.balls ?? [];
  s.splashes = snap.splashes ?? [];
  if (snap.ghostBack) s.ghostBack = [...snap.ghostBack];
  // Gastgeber bestimmt die Weihnachtszeit; Bäume rechnet der Gast selbst aus (gleicher Seed)
  if (snap.xmas !== undefined && w) {
    setSeason(w, s, snap.xmas ? snap.xmas.year : null);
    if (s.xmas && snap.xmas) {
      s.xmas.opened = Object.fromEntries(snap.xmas.opened);
      const e = snap.xmas.eb;
      const cur = s.xmas.eb;
      if (e === null) setEbenezer(w, s, null, s.xmas);
      else if (e && inside(w, e[0], e[1]) && (!cur || cur.x !== e[0] || cur.y !== e[1])) {
        s.xmas.ebMoves = e[2];
        setEbenezer(w, s, { x: e[0], y: e[1] }, s.xmas);
      }
    }
  }
  // Welt-Einstellungen und ganzjähriger Ebenezer vom Gastgeber (WL-AK-111)
  if (snap.settings && w) {
    s.settings = { ...snap.settings };
    if (snap.settings.ebenezer === true) {
      if (!s.ebAll) s.ebAll = { ebMoves: 0 };
      const e = snap.ebAll;
      const cur = s.ebAll.eb;
      if (e === null) setEbenezer(w, s, null, s.ebAll);
      else if (e && inside(w, e[0], e[1]) && (!cur || cur.x !== e[0] || cur.y !== e[1])) {
        s.ebAll.ebMoves = e[2];
        setEbenezer(w, s, { x: e[0], y: e[1] }, s.ebAll);
      }
    }
  }
  s.animals = snap.animals.map(([k, x, y], i): Animal => {
    const prev = s.animals[i];
    return prev && prev.kind === ANIMALS[k]
      ? Object.assign(prev, { x, y, tx: x, ty: y })
      : { kind: ANIMALS[k]!, x, y, tx: x, ty: y, fleeing: false };
  });
  const keep = new Set<string>();
  for (const q of snap.players) {
    keep.add(q.id);
    const p: Player =
      s.players[q.id] ??
      (s.players[q.id] = {
        ...q,
        islandMap: q.islandMap === true,
        needs: { ...q.needs, warmth: q.needs.warmth ?? 100, thirst: q.needs.thirst ?? 100 },
        apples: 0,
        coconuts: 0,
        mushrooms: 0,
        cans: 0,
        fish: 0,
        rod: false,
        flask: FLASK.sips,
        hammock: null,
        look: sanitizeLook(q.look),
        found: [],
        hutSeen: true,
        burrowSeen: true,
        rockets: 0,
        ring: false,
        ringOn: false,
        ringUsed: 0,
        ringOffAt: null,
        ringBlockedUntil: null,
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
        felled: 0,
        battery: 100,
        flashOn: false,
        kitSeen: true,
        handLanternUntil: null,
        stonesSeen: true,
        castleSeen: true,
        lighthouseSeen: true,
        basketDay: -1,
        basketAt: null,
        basketKind: null,
        relics: [],
        exhausted: false,
        running: false,
        chop: null,
        home: { x: Math.floor(q.x), y: Math.floor(q.y) },
      });
    const local = q.id === me && !first;
    Object.assign(p, {
      name: q.name,
      color: q.color,
      tent: q.tent,
      flask: q.flask ?? FLASK.sips,
      hammock: q.hammock ?? null,
      look: sanitizeLook(q.look),
      found: Array.isArray(q.found) ? q.found.filter(isFindable) : [],
      needs: { ...q.needs, warmth: q.needs.warmth ?? 100, thirst: q.needs.thirst ?? 100 },
      wood: q.wood,
      berries: q.berries,
      apples: q.apples ?? 0,
      coconuts: q.coconuts ?? 0,
      mushrooms: q.mushrooms ?? 0,
      cans: q.cans ?? 0,
      fish: q.fish ?? 0,
      rod: q.rod === true,
      rockets: q.rockets ?? 0,
      ring: q.ring === true,
      ringOn: q.ringOn === true,
      ringUsed: q.ringUsed ?? 0,
      ringBlockedUntil: q.ringBlockedUntil ?? null,
      wish: q.wish ?? null,
      wishDay: q.wishDay ?? -1,
      wishesDone: q.wishesDone ?? 0,
      tea: q.tea ?? 0,
      fireflies: q.fireflies ?? 0,
      sweets: q.sweets ?? 0,
      xmasFound: q.xmasFound ?? 0,
      xmasYear: q.xmasYear ?? 0,
      snowballs: q.snowballs ?? 0,
      snowyUntil: q.snowyUntil,
      battery: q.battery ?? 100,
      flashOn: q.flashOn === true,
      handLanternUntil: q.handLanternUntil ?? null,
      basketDay: q.basketDay ?? -1,
      basketAt: q.basketAt ?? null,
      relics: q.relics ? [...q.relics] : [],
      radio: q.radio,
      islandMap: q.islandMap === true,
      landing: q.landing,
      doom: q.doom ?? null,
      dead: q.dead ?? null,
      nights: q.nights ?? 0,
      sleeping: local ? p.sleeping && q.sleeping : q.sleeping,
    });
    if (!local) Object.assign(p, { x: q.x, y: q.y, fx: q.fx, fy: q.fy, moving: q.moving });
  }
  for (const id of Object.keys(s.players)) if (!keep.has(id)) delete s.players[id];
}

/** Truhen-Inhalt: nur bekannte Sachen mit Zahlen */
export function isChest(c: unknown): c is Chest {
  return (
    obj(c) &&
    Object.entries(c).every(
      ([k, v]) => (ITEM_KINDS as readonly string[]).includes(k) && num(v) && v >= 0,
    )
  );
}

/** Wunsch des Wichtels: bekannte Sorte und Zahl */
export function isWish(x: unknown): x is Wish {
  return obj(x) && WISHES.some((w) => w.kind === x.kind) && num(x.n) && x.n > 0 && x.n <= 20;
}

/** Nummern der Gespenster-Sachen: höchstens 5, ohne Doppelte (WL-AK-94) */
export function isRelics(x: unknown): x is number[] {
  return (
    Array.isArray(x) &&
    x.length <= GHOST_ITEMS.length &&
    x.every((k) => Number.isInteger(k) && k >= 0 && k < GHOST_ITEMS.length) &&
    new Set(x).size === x.length
  );
}
