import {
  canBefriend,
  HARDCORE,
  COLORS,
  FLASK,
  SNOWBALL,
  hangSpot,
  unstick,
  applySettings,
  TEA,
  WISHES,
  addPlayer,
  free,
  isColor,
  createState,
  type Player,
  type State,
} from "./sim.ts";
import { SIZE, T, generateWorld, idx, inside, type World } from "./world.ts";
import { isChest, isRelics, isWish } from "./protocol.ts";
import { BASKET_KINDS } from "./visitors.ts";
import { FIREWORK } from "./fireworks.ts";
import { XMAS } from "./season.ts";
import { isFindable, sanitizeLook } from "./look.ts";

/** Speicherstand (WL-AK-10), localStorage-Schlüssel dampf.waldlager.v1 */
export const KEY = "dampf.waldlager.v1";

export interface Store {
  get(k: string): string | null;
  set(k: string, v: string): void;
}

export function browserStore(): Store {
  return {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {
        /* Speicher gesperrt: ohne Speichern weiterspielen */
      }
    },
  };
}

export interface Saved {
  v: 1;
  seed: number;
  /** Kartengröße; alte Spielstände ohne Größe (96 × 96) werden nicht übernommen */
  size: number;
  state: State;
  me: string;
}

export function save(store: Store, seed: number, state: State, me: string, size = SIZE) {
  const data: Saved = { v: 1, seed, size, state, me };
  store.set(KEY, JSON.stringify(data));
}

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
/** Vorrat 0–20 (ungültig → 0) */
const food = (x: unknown) => (num(x) ? Math.max(0, Math.min(20, Math.floor(x))) : 0);
const numRecord = (x: unknown): Record<number, number> | null =>
  !!x && typeof x === "object" && !Array.isArray(x) && Object.values(x).every(num)
    ? (x as Record<number, number>)
    : null;

function validPlayer(p: unknown): p is Player {
  const q = p as Player;
  return (
    !!q &&
    typeof q.id === "string" &&
    typeof q.name === "string" &&
    typeof q.color === "string" &&
    num(q.x) &&
    num(q.y) &&
    num(q.wood) &&
    num(q.berries) &&
    !!q.needs &&
    num(q.needs.hunger) &&
    num(q.needs.rest) &&
    num(q.needs.fitness)
  );
}

const onLake = (w: World, x: number, y: number) =>
  inside(w, Math.floor(x), Math.floor(y)) &&
  w.terrain[idx(w, Math.floor(x), Math.floor(y))] === T.LAKE;

/** nächstes freies Feld in wachsenden Ringen */
export function nearestFree(w: World, s: State, x: number, y: number): { x: number; y: number } {
  for (let r = 1; r < w.size; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(w, s, x + dx, y + dy)) return { x: x + dx, y: y + dy };
      }
  return w.start;
}

/** Lädt die eigene Welt; kaputte oder fehlende Daten → null (neue Welt, kein Absturz). */
export function load(store: Store): { world: World; state: State; me: string } | null {
  try {
    const raw = store.get(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Saved;
    if (d?.v !== 1 || !num(d.seed) || typeof d.me !== "string") return null;
    if (d.size !== SIZE && !(num(d.size) && d.size >= 64 && d.size <= SIZE)) return null;
    const s = d.state;
    const old = s as unknown as { hutCans?: unknown };
    if (!s || !num(s.total) || !Array.isArray(s.berries) || !Array.isArray(s.fires)) return null;
    const me = s.players?.[d.me];
    if (!validPlayer(me)) return null;
    // Hardcore (WL-AK-114): wer gestorben ist, kann nicht weiterspielen
    if (me.dead) return null;
    const world = generateWorld(d.seed, d.size);
    if (s.berries.length !== world.bushes.length) return null;
    // Nur die eigene Figur übernehmen (Gäste gehören nicht zur gespeicherten Welt)
    const fresh = createState(world);
    const state: State = {
      ...fresh,
      total: s.total,
      stumps: s.stumps ?? {},
      berries: s.berries,
      refill: s.refill ?? {},
      fires: s.fires.filter((f) => !onLake(world, f.x, f.y)),
      nextFire: num(s.nextFire) ? s.nextFire : 1,
      bridges: s.bridges && typeof s.bridges === "object" ? s.bridges : {},
      // Hütte, Äpfel, Pilze (WL-AK-42); ältere Spielstände: frisch erzeugt
      appleEmpty: numRecord(s.appleEmpty) ?? fresh.appleEmpty,
      mushrooms:
        Array.isArray(s.mushrooms) && s.mushrooms.every((m) => Number.isInteger(m))
          ? s.mushrooms.filter(
              (m) => m >= 0 && m < world.size * world.size && world.terrain[m] !== T.LAKE,
            )
          : fresh.mushrooms,
      mushroomRespawn:
        Array.isArray(s.mushroomRespawn) && s.mushroomRespawn.every(num) ? s.mushroomRespawn : [],
      // Truhen (WL-AK-56); ältere Spielstände hatten nur Dosen in der Kiste
      hutChest: isChest(s.hutChest)
        ? s.hutChest
        : num(old.hutCans)
          ? { cans: Math.max(0, Math.min(2, Math.floor(old.hutCans))) }
          : fresh.hutChest,
      tentChests:
        s.tentChests && isChest(s.tentChests[me.id]) ? { [me.id]: s.tentChests[me.id]! } : {},
      hutRefill: num(s.hutRefill) ? s.hutRefill : null,
      fishRest: numRecord(s.fishRest) ?? {},
      // Feuerwerkskiste (WL-AK-65); ältere Spielstände: volle Kiste
      // Schatztruhe der Burgruine (WL-AK-80); ältere Spielstände: frisch gefüllt
      castleChest: isChest(s.castleChest) ? s.castleChest : fresh.castleChest,
      castleRockets: num(s.castleRockets)
        ? Math.max(0, Math.min(FIREWORK.pocket * 10, Math.floor(s.castleRockets)))
        : fresh.castleRockets,
      hutRockets:
        s.hutRockets === undefined
          ? fresh.hutRockets
          : num(s.hutRockets)
            ? Math.max(0, Math.min(FIREWORK.hutStart, Math.floor(s.hutRockets)))
            : 0,
      // Laternen (WL-AK-71): nur gültige auf freien Feldern
      lanterns: Array.isArray(s.lanterns)
        ? s.lanterns.filter(
            (l) =>
              !!l &&
              num(l.id) &&
              Number.isInteger(l.x) &&
              Number.isInteger(l.y) &&
              typeof l.owner === "string" &&
              inside(world, l.x, l.y) &&
              world.terrain[idx(world, l.x, l.y)] !== T.LAKE,
          )
        : [],
      nextLantern: num(s.nextLantern) ? s.nextLantern : 1,
      // Weihnachtszeit (WL-AK-75/76): Bäume rechnet setSeason neu aus, gemerkt wird, wer
      // welchen Baum geöffnet hat; das Spiel setzt danach die aktuelle Zeit
      xmas:
        s.xmas && num(s.xmas.year) && s.xmas.opened && typeof s.xmas.opened === "object"
          ? {
              year: s.xmas.year,
              trees: [],
              eb:
                s.xmas.eb &&
                Number.isInteger(s.xmas.eb.x) &&
                Number.isInteger(s.xmas.eb.y) &&
                inside(world, s.xmas.eb.x, s.xmas.eb.y)
                  ? { x: s.xmas.eb.x, y: s.xmas.eb.y }
                  : undefined,
              ebMoves: num(s.xmas.ebMoves) ? s.xmas.ebMoves : 0,
              opened: Object.fromEntries(
                Object.entries(s.xmas.opened).filter(
                  ([k, v]) => Number.isInteger(Number(k)) && typeof v === "string",
                ),
              ),
            }
          : null,
      // Geschenk vom Schlitten (WL-AK-117)
      santaGift:
        s.santaGift &&
        Number.isInteger(s.santaGift.x) &&
        Number.isInteger(s.santaGift.y) &&
        num(s.santaGift.at) &&
        inside(world, s.santaGift.x, s.santaGift.y)
          ? { x: s.santaGift.x, y: s.santaGift.y, at: s.santaGift.at }
          : null,
      santaGiftK: num(s.santaGiftK) ? s.santaGiftK : -1,
      snowmen: Array.isArray(s.snowmen)
        ? s.snowmen.filter(
            (m) =>
              !!m &&
              num(m.id) &&
              Number.isInteger(m.x) &&
              Number.isInteger(m.y) &&
              typeof m.owner === "string" &&
              isColor(m.color) &&
              inside(world, m.x, m.y) &&
              world.terrain[idx(world, m.x, m.y)] !== T.LAKE,
          )
        : [],
      nextSnowman: num(s.nextSnowman) ? s.nextSnowman : 1,
      // Schlossgespenst (WL-AK-94)
      ghostBack: isRelics(s.ghostBack) ? s.ghostBack : [],
      players: {},
    };
    const home = { x: Math.floor(me.x), y: Math.floor(me.y) };
    const p = addPlayer(
      world,
      state,
      me.id,
      me.name,
      isColor(me.color) ? me.color : COLORS[0],
      home,
    );
    Object.assign(p, {
      x: me.x,
      y: me.y,
      needs: {
        ...me.needs,
        warmth: num(me.needs.warmth) ? me.needs.warmth : 100,
        // Durst (WL-AK-102): ältere Spielstände starten mit vollem Durst
        thirst: num(me.needs.thirst) ? Math.max(0, Math.min(100, me.needs.thirst)) : 100,
      },
      // Aussehen und gefundene Kleidung (WL-AK-106/107); alte Spielstände → Standardfigur
      look: sanitizeLook(me.look),
      found: Array.isArray(me.found) ? [...new Set(me.found.filter(isFindable))] : [],
      flask: num(me.flask) ? Math.max(0, Math.min(FLASK.sips, Math.floor(me.flask))) : FLASK.sips,
      wood: me.wood,
      berries: me.berries,
      tent: me.tent && !onLake(world, me.tent.x, me.tent.y) ? me.tent : null,
      home:
        me.home && num(me.home.x) && num(me.home.y)
          ? me.home
          : { x: Math.floor(me.x), y: Math.floor(me.y) },
      radio: me.radio === true,
      islandMap: me.islandMap === true,
      apples: food(me.apples),
      coconuts: food(me.coconuts),
      mushrooms: food(me.mushrooms),
      cans: food(me.cans),
      fish: food(me.fish),
      rod: me.rod === true,
      hutSeen: me.hutSeen === true,
      burrowSeen: me.burrowSeen === true,
      // Wichtelring (WL-AK-68): steckt nach dem Laden nicht
      ring: me.ring === true,
      ringOn: false,
      ringUsed: num(me.ringUsed) ? Math.max(0, Math.min(60, me.ringUsed)) : 0,
      ringOffAt: num(me.ringOffAt) ? me.ringOffAt : me.ringOn === true ? s.total : null,
      ringBlockedUntil: num(me.ringBlockedUntil) ? me.ringBlockedUntil : null,
      // Wichtel-Aufträge und Tee (WL-AK-70)
      wish: isWish(me.wish) ? me.wish : null,
      wishDay: num(me.wishDay) ? me.wishDay : -1,
      wishLast: WISHES.some((x) => x.kind === me.wishLast) ? me.wishLast : null,
      wishesDone: num(me.wishesDone) ? Math.max(0, Math.floor(me.wishesDone)) : 0,
      tea: num(me.tea) ? Math.max(0, Math.min(TEA.max, Math.floor(me.tea))) : 0,
      fireflies: 0,
      sweets: num(me.sweets) ? Math.max(0, Math.min(XMAS.pocket, Math.floor(me.sweets))) : 0,
      xmasFound: num(me.xmasFound) ? Math.max(0, Math.min(24, Math.floor(me.xmasFound))) : 0,
      xmasYear: num(me.xmasYear) ? me.xmasYear : 0,
      felled: num(me.felled) ? Math.max(0, Math.min(2, Math.floor(me.felled))) : 0,
      // Notfall-Ausrüstung (WL-AK-79/86): Lampe ist nach dem Laden aus
      battery: num(me.battery) ? Math.max(0, Math.min(100, me.battery)) : 100,
      flashOn: false,
      kitSeen: me.kitSeen === true,
      stonesSeen: me.stonesSeen === true,
      castleSeen: me.castleSeen === true,
      // Leuchtturm und Gespenster-Sachen (WL-AK-93/94)
      lighthouseSeen: me.lighthouseSeen === true,
      basketDay: num(me.basketDay) ? me.basketDay : -1,
      basketAt: num(me.basketAt) ? me.basketAt : null,
      basketKind: (BASKET_KINDS as readonly unknown[]).includes(me.basketKind)
        ? me.basketKind
        : null,
      relics: isRelics(me.relics)
        ? me.relics.filter((k) => !(isRelics(s.ghostBack) ? s.ghostBack : []).includes(k))
        : [],
      handLanternUntil: num(me.handLanternUntil) ? me.handLanternUntil : null,
      snowballs: num(me.snowballs)
        ? Math.max(0, Math.min(SNOWBALL.pocket, Math.floor(me.snowballs)))
        : 0,
      rockets: num(me.rockets) ? Math.max(0, Math.min(FIREWORK.pocket, Math.floor(me.rockets))) : 0,
      landing: 0,
      // Hardcore (WL-AK-114): laufende Gefahr bleibt; Tote haben keinen Spielstand
      doom:
        me.doom &&
        (["hunger", "thirst", "cold"] as unknown[]).includes(me.doom.cause) &&
        num(me.doom.left)
          ? { cause: me.doom.cause, left: Math.max(0, Math.min(HARDCORE.grace, me.doom.left)) }
          : null,
      dead: null,
      nights: num(me.nights) ? Math.max(0, Math.floor(me.nights)) : 0,
      nightsDay: num(me.nightsDay) ? me.nightsDay : null,
    });
    // ältere Spielstände: Wer jetzt in einem neuen See steht, kommt ans Ufer (WL-AK-52)
    if (!free(world, state, Math.floor(p.x), Math.floor(p.y))) {
      const spot = nearestFree(world, state, Math.floor(p.x), Math.floor(p.y));
      p.x = spot.x + 0.5;
      p.y = spot.y + 0.5;
    }
    // Hängematte (WL-AK-103): nur, wenn sie dort noch zwischen zwei Bäumen hängen kann
    const h = me.hammock;
    if (h && num(h.x) && num(h.y)) {
      const spot = hangSpot(world, state, { x: h.x + 0.5, y: h.y + 0.5 });
      const onIt = spot && Math.floor(p.x) === spot.x && Math.floor(p.y) === spot.y;
      if (spot && !onIt) p.hammock = { x: spot.x, y: spot.y, a: spot.a, b: spot.b };
    }
    // Welt-Einstellungen (WL-AK-111); alte Welten ohne → wie bisher
    const set = (
      s as {
        settings?: {
          ebenezer?: unknown;
          burrowMap?: unknown;
          hardcore?: unknown;
          santa?: unknown;
          mapStart?: unknown;
        };
      }
    ).settings;
    const ebenezer = typeof set?.ebenezer === "boolean" ? set.ebenezer : undefined;
    const burrowMap = set?.burrowMap === true;
    const hardcore = set?.hardcore === true;
    const santaOff = set?.santa === false;
    const mapStart = set?.mapStart === true;
    const all = (s as { ebAll?: { eb?: { x?: unknown; y?: unknown } | null; ebMoves?: unknown } })
      .ebAll;
    const cell = all?.eb;
    state.ebAll =
      ebenezer === true
        ? {
            ebMoves: num(all?.ebMoves) ? all.ebMoves : 0,
            eb:
              cell &&
              Number.isInteger(cell.x) &&
              Number.isInteger(cell.y) &&
              inside(world, cell.x as number, cell.y as number)
                ? { x: cell.x as number, y: cell.y as number }
                : null,
          }
        : null;
    applySettings(world, state, {
      ...(ebenezer === undefined ? {} : { ebenezer }),
      ...(burrowMap ? { burrowMap } : {}),
      ...(hardcore ? { hardcore } : {}),
      ...(santaOff ? { santa: false } : {}),
      ...(mapStart ? { mapStart } : {}),
    });
    // eingeschlossen gespeichert (z. B. neben der Hängematte) → befreien (WL-AK-109)
    unstick(world, state, p);
    // Tierfreund (WL-AK-119): kommt neben dem Spieler wieder mit
    if (typeof me.pal === "string" && canBefriend(me.pal)) {
      p.pal = me.pal;
      const spot = nearestFree(world, state, Math.floor(p.x) + 1, Math.floor(p.y));
      state.animals.push({
        kind: me.pal,
        x: spot.x + 0.5,
        y: spot.y + 0.5,
        tx: spot.x + 0.5,
        ty: spot.y + 0.5,
        fleeing: false,
        friend: p.id,
      });
    }
    if (onLake(world, p.home.x, p.home.y)) p.home = { x: Math.floor(p.x), y: Math.floor(p.y) };
    return { world, state, me: me.id };
  } catch {
    return null;
  }
}
