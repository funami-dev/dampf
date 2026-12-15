import Phaser from "phaser";
import type { Needs } from "./logic/needs.ts";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import "./ui/style.css";
import { clockOf, darkness, phaseOf } from "./logic/daytime.ts";
import {
  COLORS,
  COSTS,
  FIRE,
  act,
  actionFor,
  activeAt,
  addPlayer,
  isColor,
  markTrail,
  FISHING,
  FOODS,
  ITEM_ICON,
  ITEM_KINDS,
  chestCount,
  chestMove,
  chestNear,
  foodsOf,
  giveFood,
  nearbyPlayer,
  type ItemKind,
  hasApples,
  hasCoconuts,
  type FoodKind,
  build,
  buildSpot,
  canBridgeAt,
  canBuildAt,
  createState,
  eat,
  fishHere,
  free,
  FRIEND,
  canBefriend,
  friendOf,
  hiddenAt,
  isStump,
  visibleAnimals,
  movePlayer,
  stepWorld,
  type ActionKind,
  type GameEvent,
  type BuildKind,
  buildMissing,
  type Player,
  type State,
  launchRocket,
  LANTERN,
  WISH_TEXT,
  WISH_THANKS,
  atBurrow,
  eatSweet,
  setSeason,
  throwSnowball,
  toggleFlash,
  HAND_LANTERN,
  xmasOnMap,
  fireflyTime,
  swarmLeft,
  drinkTea,
  drinkSip,
  unhang,
  nearOwnHammock,
  applySettings,
  defaultSettings,
  burrowOnMap,
  DOOM_DEAD,
  hardcore,
  santaOn,
  stepSantaGift,
  santaGiftSpot,
  SANTA_GIFT,
  type WorldSettings,
  hasMap,
  hangSpot,
  FLASK,
  giveWish,
  wishFor,
  ringLabel,
  rocketMove,
  toggleRing,
  atLighthouse,
  ebenezerAt,
  nearEbenezer,
  talkEbenezer,
  basketFree,
  beamOn,
  callKeeper,
  ghostAt,
  ghostHappy,
  ghostMissing,
  nearGhost,
  relicsOnGround,
  returnRelic,
  sendBasket,
} from "./logic/sim.ts";
import { EBENEZER, MUMBLES } from "./logic/ebenezer.ts";
import {
  BASKET_DONE,
  BASKET_ICON,
  BASKET_KINDS,
  GHOST,
  GHOST_ASK,
  GHOST_DONE,
  GHOST_ITEMS,
  LIGHTHOUSE,
  beamAngle,
} from "./logic/visitors.ts";
import { FIREWORK, particleAt, particlesFor, type Particle } from "./logic/fireworks.ts";
import { NO_TRACKS, TRACKS, Tracks, XMAS, dayOf, seasonYear } from "./logic/season.ts";
import { KEY, browserStore, load, save } from "./logic/save.ts";
import { santaAt, santaDay } from "./logic/santa.ts";
import { applySnap, parseGuest, parseHost, toSnap, type GuestMsg } from "./logic/protocol.ts";
import { HABITAT_TEXT, SPECIES, TIME_TEXT, UNICORN, speciesById } from "./logic/species.ts";
import { discover, loadBook, saveBook } from "./logic/tierbuch.ts";
import { BURROW, T, generateWorld, idx, inside, isFreshWater, type World } from "./logic/world.ts";
import { bearing, mapPoint, wreckHintOpacity } from "./logic/compass.ts";
import { rockPeak, treeKind } from "./logic/looks.ts";
import { HS, isoX, isoY, tileX, tileY } from "./render/iso.ts";
import {
  addChute,
  addSnowman,
  addPlayerTex,
  addTent,
  addHammock,
  addSanta,
  addSantaShadow,
  addGiftBox,
  SANTA_TEX,
  addTextures,
  speciesCanvas,
  tileKey,
} from "./render/textures.ts";
import { debugEnabled } from "./debug.ts";
import { createBoard, type BoardReply, type BoardView } from "./ui/board.ts";
import { mountEditor } from "./ui/editor.ts";
import { DEFAULT_LOOK, loadWardrobe, saveWardrobe, type Look } from "./logic/look.ts";

const store = browserStore();
/** Online-Server (WL-AK-16): ohne Adresse nur Einzelspieler */
const params = new URLSearchParams(location.search);
const RELAY_URL = (
  debugEnabled && params.has("relay")
    ? params.get("relay")!
    : ((import.meta.env.VITE_RELAY_URL as string | undefined) ?? "")
).replace(/\/$/, "");

/** Flugtafel am Computer des Wichtels (WL-AK-97): ohne Adresse „keine Verbindung“ */
const BOARD_URL =
  debugEnabled && params.has("board")
    ? params.get("board")!
    : ((import.meta.env.VITE_BOARD_URL as string | undefined) ?? "");

/** Echtes Wetter (WL-AK-81, fb_adja9ttr): im Testmodus nur mit ?wetter=… bzw. per Test-Hook */
type WeatherKind = "sonne" | "wolken" | "regen" | "schnee";
const WEATHER_KINDS: WeatherKind[] = ["sonne", "wolken", "regen", "schnee"];
const WEATHER_ICON: Record<WeatherKind, string> = {
  sonne: "☀️",
  wolken: "☁️",
  regen: "🌧️",
  schnee: "❄️",
};
const WEATHER_URL = debugEnabled
  ? ""
  : ((import.meta.env.VITE_WEATHER_URL as string | undefined) ?? "");
const WEATHER_KEY = "dampf.waldlager.wetter";
let weatherLive: WeatherKind =
  debugEnabled && WEATHER_KINDS.includes(params.get("wetter") as WeatherKind)
    ? (params.get("wetter") as WeatherKind)
    : "sonne";
let weatherOn = store.get(WEATHER_KEY) !== "aus";
/** was das Spiel zeigt: ausgeschaltet immer Sonne */
const weather = (): WeatherKind => (weatherOn ? weatherLive : "sonne");
async function fetchWeather() {
  if (!WEATHER_URL) return;
  try {
    const r = await fetch(WEATHER_URL);
    if (!r.ok) return;
    const j = (await r.json()) as { kind?: unknown };
    if (WEATHER_KINDS.includes(j.kind as WeatherKind)) weatherLive = j.kind as WeatherKind;
  } catch {
    /* ohne Verbindung bleibt es, wie es war (anfangs Sonne) */
  }
}
void fetchWeather();
setInterval(() => void fetchWeather(), 15 * 60 * 1000);

// --- Seite und Bedienelemente ------------------------------------------
const stage = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
stage.style.background = "#1e3a1a";
const layer = document.createElement("div");
layer.className = "wl-layer";
layer.innerHTML = `
  <canvas class="wl-night"></canvas>
  <div class="wl-top">
    <div class="wl-hud" role="status">
      <div class="wl-bar" data-n="hunger"><span><em aria-hidden="true">🍗</em><u>Hunger</u></span><i><b></b></i></div>
      <div class="wl-bar" data-n="thirst"><span><em aria-hidden="true">💧</em><u>Durst</u></span><i><b></b></i></div>
      <div class="wl-bar" data-n="rest"><span><em aria-hidden="true">😴</em><u>Müdigkeit</u></span><i><b></b></i></div>
      <div class="wl-bar" data-n="fitness"><span><em aria-hidden="true">💪</em><u>Fitness</u></span><i><b></b></i></div>
      <div class="wl-bar" data-n="warmth" hidden><span><em aria-hidden="true">🔥</em><u>Wärme</u></span><i><b></b></i></div>
      <div class="wl-doom" data-h="doom" hidden></div>
      <div class="wl-inv"><span data-h="wood">🪵 0</span> <span data-h="berries">🫐 0</span> <span data-h="flask">🥤 5/5</span> <span data-h="apples" hidden></span> <span data-h="mushrooms" hidden></span> <span data-h="cans" hidden></span> <span data-h="fish" hidden></span> <span data-h="coconuts" hidden></span> <span data-h="rockets" hidden></span> <span data-h="tea" hidden></span> <span data-h="fireflies" hidden></span> <span data-h="sweets" hidden></span> <span data-h="snowballs" hidden></span> <span data-h="relics" hidden></span></div>
      <div class="wl-inv wl-tools" aria-label="Werkzeuge"><button class="wl-bag" type="button" data-b="bag" aria-label="🎒 Vorräte" aria-expanded="false">🎒</button> <span data-h="axe" title="Axt">🪓</span> <span data-h="rod" title="Angel" hidden>🎣</span> <span data-h="hand" hidden title="Handlaterne">🏮</span> <span data-h="battery" title="Akku der Taschenlampe">🔦 100%</span></div>
    </div>
    <div class="wl-side">
      <div class="wl-clock" data-h="clock">07:00</div>
      <div class="wl-compass" role="img" aria-label="Kompass, Norden oben">
        <b class="n">N</b><b class="o">O</b><b class="s">S</b><b class="w">W</b>
        <i class="wl-needle" hidden><span>🏠</span></i>
        <i class="wl-needle wl-wreck" hidden><span>✈️</span></i>
      </div>
      <div class="wl-room" data-h="room" hidden></div>
      <div class="wl-away" data-h="away" role="status" hidden></div>
      <button class="wl-btn wl-menu" type="button" data-b="menu" aria-label="Menü"><span class="e" aria-hidden="true">☰</span><span class="t">Menü</span></button>
    </div>
  </div>
  <div class="wl-toast" role="status"></div>
  <div class="wl-buildbar" hidden>
    <button class="wl-btn" type="button" data-b="tent" aria-label="Zelt (${COSTS.tent} Holz)"><span class="e" aria-hidden="true">⛺ ${COSTS.tent}🪵</span><span class="t">Zelt (${COSTS.tent} Holz)</span></button>
    <button class="wl-btn" type="button" data-b="fire" aria-label="Lagerfeuer (${COSTS.fire} Holz)"><span class="e" aria-hidden="true">🔥 ${COSTS.fire}🪵</span><span class="t">Lagerfeuer (${COSTS.fire} Holz)</span></button>
    <button class="wl-btn" type="button" data-b="bridge" aria-label="Brücke (${COSTS.bridge} Holz)"><span class="e" aria-hidden="true">🌉 ${COSTS.bridge}🪵</span><span class="t">Brücke (${COSTS.bridge} Holz)</span></button>
    <button class="wl-btn" type="button" data-b="rod" aria-label="Angel (${COSTS.rod} Holz)"><span class="e" aria-hidden="true">🎣 ${COSTS.rod}🪵</span><span class="t">Angel (${COSTS.rod} Holz)</span></button>
    <button class="wl-btn" type="button" data-b="handlantern" aria-label="🏮 Handlaterne (${HAND_LANTERN.fireflies} ✨)"><span class="e" aria-hidden="true">🏮 ${HAND_LANTERN.fireflies}✨</span><span class="t">🏮 Handlaterne (${HAND_LANTERN.fireflies} ✨)</span></button>
    <button class="wl-btn" type="button" data-b="snowman" aria-label="⛄ Schneemann (${XMAS.snowmanWood} Holz)" hidden><span class="e" aria-hidden="true">⛄ ${XMAS.snowmanWood}🪵</span><span class="t">⛄ Schneemann (${XMAS.snowmanWood} Holz)</span></button>
    <button class="wl-btn" type="button" data-b="lantern" aria-label="🏮 Laterne (${LANTERN.wood} Holz + ${LANTERN.fireflies} ✨)"><span class="e" aria-hidden="true">🏮 ${LANTERN.wood}🪵${LANTERN.fireflies}✨</span><span class="t">🏮 Laterne (${LANTERN.wood} Holz + ${LANTERN.fireflies} ✨)</span></button>
    <button class="wl-btn" type="button" data-b="cancel">✕</button>
  </div>
  <div class="wl-buildbar wl-eatbar" role="group" aria-label="Was möchtest du essen?" hidden></div>
  <div class="wl-bottom">
    <div class="wl-stick" role="slider" aria-label="Laufen"><svg class="wl-rings" viewBox="-88 -88 176 176" aria-hidden="true"></svg><div class="wl-knob"></div></div>
    <div class="wl-actions">
      <button class="wl-btn" type="button" data-b="radio" aria-label="🗺️ Karte" hidden><span class="e" aria-hidden="true">🗺️</span><span class="t">🗺️ Karte</span></button>
      <button class="wl-btn" type="button" data-b="wish" aria-label="🍵 Wichtel" hidden><span class="e" aria-hidden="true">🍵</span><span class="t">🍵 Wichtel</span></button>
      <button class="wl-btn" type="button" data-b="computer" aria-label="💻 Computer" hidden><span class="e" aria-hidden="true">💻</span><span class="t">💻 Computer</span></button>
      <button class="wl-btn" type="button" data-b="ebenezer" aria-label="🎩 Reden" hidden><span class="e" aria-hidden="true">🎩</span><span class="t">🎩 Reden</span></button>
      <button class="wl-btn" type="button" data-b="keeper" aria-label="🗼 Rufen" hidden><span class="e" aria-hidden="true">🗼</span><span class="t">🗼 Rufen</span></button>
      <button class="wl-btn" type="button" data-b="ghost" aria-label="👻 Gespenst" hidden><span class="e" aria-hidden="true">👻</span><span class="t">👻 Gespenst</span></button>
      <button class="wl-btn" type="button" data-b="unhang" aria-label="🪢 Abnehmen" hidden><span class="e" aria-hidden="true">🪢</span><span class="t">🪢 Abnehmen</span></button>
      <button class="wl-btn" type="button" data-b="chest" aria-label="📦 Truhe" hidden><span class="e" aria-hidden="true">📦</span><span class="t">📦 Truhe</span></button>
      <button class="wl-btn" type="button" data-b="give" aria-label="🤝 Geben" hidden><span class="e" aria-hidden="true">🤝</span><span class="t">🤝 Geben</span></button>
      <button class="wl-btn" type="button" data-b="lamp" aria-label="🔦 Lampe"><span class="e" aria-hidden="true">🔦</span><span class="t">🔦 Lampe</span></button>
      <button class="wl-btn" type="button" data-b="throw" aria-label="❄️ Werfen" hidden><span class="e" aria-hidden="true">❄️</span><span class="t">❄️ Werfen</span></button>
      <button class="wl-btn" type="button" data-b="rocket" aria-label="🚀 Zünden" hidden><span class="e" aria-hidden="true">🚀</span><span class="t">🚀 Zünden</span></button>
      <button class="wl-btn" type="button" data-b="ring" aria-label="💍 Ring" hidden>💍 Ring</button>
      <button class="wl-btn" type="button" data-b="build" aria-label="Bauen"><span class="e" aria-hidden="true">🔨</span><span class="t">Bauen</span></button>
      <button class="wl-btn" type="button" data-b="eat" aria-label="Essen"><span class="e" aria-hidden="true">🍽️</span><span class="t">Essen</span></button>
      <button class="wl-btn primary wl-act" type="button" data-b="act" aria-label="Aktion">Aktion</button>
    </div>
  </div>`;
stage.append(layer);
const $ = <E extends HTMLElement>(s: string) => layer.querySelector<E>(s)!;
const hud = (k: string) => $(`[data-h="${k}"]`);
const toastEl = $(".wl-toast");
const actBtn = $<HTMLButtonElement>('[data-b="act"]');
const buildBar = $(".wl-buildbar");
const night = $<HTMLCanvasElement>(".wl-night");
const needle = $(".wl-needle:not(.wl-wreck)");
const wreckNeedle = $(".wl-wreck");
/** Zeitpunkt der Landung (Sekunden, performance) für die Wrack-Nadel (WL-AK-59) */
let landedAt = -Infinity;
let hutAngle: number | null = null;
/** Sprechblase des Hügel-Wichtels sichtbar (WL-AK-64) */
let burrowTalk = false;
/** Schreibtisch mit Computer neben der Hügelhöhle gezeichnet (WL-AK-97) */
let deskShown = false;
/** Ebenezer (WL-AK-98): gezeichnet? Murmeln: nächster Zeitpunkt, Text, bis wann sichtbar */
let ebShown = false;
let ebNext = 0;
let ebSay = "";
let ebSayUntil = 0;
/** Bau-Vorschau: "ok" (grün), "bad" (rot) oder null (Test-Hook, WL-AK-83) */
let ghostShown: "ok" | "bad" | null = null;
/** Deckkraft der eigenen Figur (Test-Hook, WL-AK-69) */
let meAlpha = 1;
const nightCtx = night.getContext("2d")!;

// --- Spielzustand -------------------------------------------------------
let world: World;
let state: State;
let meId = "me";
let screen: "menu" | "play" = "menu";
let paused = false;
let overlay: HTMLElement | null = null;
let building = false;
let toastUntil = 0;
let saveTimer = 0;
let chopTimer = 0;
let bushAt: Map<number, number> | null = null;
// Mehrspieler
let mode: "solo" | "host" | "guest" = "solo";
let ws: WebSocket | null = null;
let roomCode: string | null = null;
let netTimer = 0;
let gotSnap = false;
let worldReady = true;
let nextOpenTry = 0;
/** Wiederverbinden (WL-AK-60): Geräte-Schlüssel, Token des eigenen Raums, Versuche */
const DEVICE_KEY = (() => {
  const k = "dampf.waldlager.key";
  try {
    const old = localStorage.getItem(k);
    if (old && /^[A-Za-z0-9]{8,32}$/.test(old)) return old;
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const n = Array.from({ length: 16 }, () =>
      abc.charAt(Math.floor(Math.random() * abc.length)),
    ).join("");
    localStorage.setItem(k, n);
    return n;
  } catch {
    return "";
  }
})();
const RECONNECT = { graceMs: 115_000, firstMs: 1000, maxMs: 8000 };
let roomToken: string | null = null;
/** läuft gerade ein Wiederverbinden? Zeitpunkt des Abrisses, nächster Versuch */
let lost: { since: number; nextTry: number; wait: number; code: string } | null = null;
/** Gäste: wartet der Gastgeber gerade? */
let hostAway = false;
let metaTimer = 0;
let lobby: { code: string; host: string; players: string[]; count: number; max: number }[] | null =
  null;
let lobbyError = false;
let lobbyTimer: ReturnType<typeof setInterval> | null = null;
// Tierbuch
const book = loadBook(store);
let seeTimer = 0;
let wasLanding = false;
const me = (): Player => state.players[meId]!;

let profile = { name: "", color: COLORS[1] as string, look: { ...DEFAULT_LOOK } as Look };
/** Kleiderschrank: gefundene Kleidung für alle Welten (WL-AK-107) und was seit dem letzten Öffnen neu ist */
let wardrobe = loadWardrobe((k) => store.get(k));
let freshFound: string[] = [];
function syncWardrobe() {
  const p = state.players[meId];
  if (!p) return;
  const add = p.found.filter((id) => !wardrobe.includes(id));
  if (!add.length) return;
  wardrobe = [...wardrobe, ...add];
  freshFound = [...freshFound, ...add];
  saveWardrobe((k, v) => store.set(k, v), wardrobe);
}
/** Editor „👕 Figur gestalten“ (WL-AK-108); `back` öffnet danach das vorige Fenster */
function openEditor(back: () => void) {
  syncWardrobe();
  const inGame = screen === "play";
  const el = panel("");
  mountEditor(el, {
    color: profile.color,
    look: profile.look,
    found: wardrobe,
    fresh: freshFound,
    // Gäste behalten die Farbe, die der Gastgeber kennt
    colors: inGame && mode === "guest" ? null : [...COLORS],
    onDone(look, color) {
      freshFound = [];
      profile.look = look;
      profile.color = color;
      if (inGame) {
        const p = me();
        p.look = look;
        if (mode !== "guest") p.color = color;
        else guestSend({ v: 1, k: "look", look });
        persist();
      }
      back();
    },
  });
}
let saved: ReturnType<typeof load> = null;

/** Große Insel erzeugen dauert einen Moment: erst Hinweis zeigen, dann rechnen */
function withLoading(fn: () => void) {
  panel(`<h2>Die Insel entsteht …</h2><p>Gleich geht's los.</p>`);
  setTimeout(fn, 40);
}

/** Weihnachtszeit nach Gerätedatum; für Tests ?e2e&datum=JJJJ-MM-TT (WL-AK-74) */
const testDate = debugEnabled ? params.get("datum") : null;
/** im Testmodus ohne `datum` keine Weihnachtszeit, damit ältere Tests gleich bleiben */
const seasonNow = () =>
  debugEnabled && !testDate
    ? null
    : seasonYear(dayOf(testDate ?? new Date()) ?? dayOf(new Date())!);
let seasonTimer = 0;
/** Weihnachtsmann (WL-AK-115): 12.–25.12. nach Gerätedatum, im Testmodus nur mit `datum` */
const SANTA_HOHO = "🎅 Ho ho ho! Der Weihnachtsmann fliegt über die Insel!";
const SANTA_HEIGHT = 90;
let santaHoho = -1;
let santaShown: {
  x: number;
  y: number;
  nx: number;
  ny: number;
  img: CanvasImageSource;
  left: boolean;
  rot: number;
} | null = null;
function santaNow() {
  if (!world || !state || !santaOn(state)) return null;
  if (!santaDay(debugEnabled && !testDate ? null : dayOf(testDate ?? new Date()))) return null;
  return santaAt(world.seed, world.size, state.total);
}
/** Gastgeber und allein: Weihnachtszeit prüfen (Gäste übernehmen sie vom Gastgeber) */
function checkSeason() {
  if (mode !== "guest") setSeason(world, state, seasonNow());
}
const tracks = new Tracks();
/** Emoji je Aktion für den großen Knopf auf dem Handy (WL-AK-78) */
const ACTION_EMOJI: Record<ActionKind, string> = {
  chop: "🪓",
  pick: "🫐",
  shake: "🍎",
  gather: "🍄",
  sleep: "😴",
  hutsleep: "😴",
  wake: "☀️",
  stoke: "🔥",
  inspect: "🔍",
  fish: "🎣",
  catch: "✨",
  presents: "🎁",
  snow: "❄️",
  coconut: "🥥",
  relic: "✨",
  fill: "💧",
  hang: "🪢",
  hammock: "😴",
  santagift: "🎁",
  feed: "🫐",
};
/** Texturen mit Schnee-Variante (`key~s`) */
const snowKeys = new Set<string>();
/** Schnee liegt in der Weihnachtszeit (WL-AK-76) */
const snowy = () => !!state.xmas || weather() === "schnee";
const sk = (key: string) => (snowy() && snowKeys.has(key) ? `${key}~s` : key);

/** feste Insel für Tests (?e2e&seed=…) */
const testSeed = debugEnabled ? Number(params.get("seed")) || 0 : 0;
function newWorld(seed = testSeed || Date.now() & 0x7fffffff || 1) {
  world = generateWorld(seed);
  state = createState(world);
  meId = "me";
  addPlayer(world, state, meId, profile.name, profile.color);
  bushAt = null;
  minimap = null;
  checkSeason();
}

/** `quiet`: nur zeigen, wenn gerade keine andere Meldung sichtbar ist (Duft, WL-AK-92) */
const toast = (t: string | null, s = 2.2, quiet = false) => {
  if (!t) return;
  if (quiet && performance.now() < toastUntil && toastEl.textContent) return;
  toastEl.textContent = t;
  toastUntil = performance.now() + s * 1000;
};

// --- Eingabe ------------------------------------------------------------
const keys = new Set<string>();
const stick = { x: 0, y: 0 };
let stickId: number | null = null;
const stickEl = $(".wl-stick");
const knob = $(".wl-knob");
const moveStick = (e: PointerEvent) => {
  const r = stickEl.getBoundingClientRect();
  const rad = r.width / 2;
  let dx = (e.clientX - (r.left + rad)) / rad;
  let dy = (e.clientY - (r.top + rad)) / rad;
  const len = Math.hypot(dx, dy);
  if (len > 1) {
    dx /= len;
    dy /= len;
  }
  stick.x = dx;
  stick.y = dy;
  knob.style.transform = `translate(${dx * rad * 0.6}px, ${dy * rad * 0.6}px)`;
};
stickEl.addEventListener("pointerdown", (e) => {
  stickId = e.pointerId;
  stickEl.setPointerCapture(e.pointerId);
  moveStick(e);
});
stickEl.addEventListener("pointermove", (e) => e.pointerId === stickId && moveStick(e));
const releaseStick = () => {
  stickId = null;
  stick.x = stick.y = 0;
  knob.style.transform = "";
};
stickEl.addEventListener("pointerup", releaseStick);
stickEl.addEventListener("pointercancel", releaseStick);

// Joystick kurz antippen = empfohlene Aktion (WL-AK-78)
let stickTap: { t: number; x: number; y: number; moved: number } | null = null;
stickEl.addEventListener("pointerdown", (e) => {
  stickTap = { t: performance.now(), x: e.clientX, y: e.clientY, moved: 0 };
});
stickEl.addEventListener("pointermove", (e) => {
  if (stickTap)
    stickTap.moved = Math.max(
      stickTap.moved,
      Math.hypot(e.clientX - stickTap.x, e.clientY - stickTap.y),
    );
});
stickEl.addEventListener("pointerup", (e) => {
  const tp = stickTap;
  stickTap = null;
  if (!tp) return;
  const moved = Math.max(tp.moved, Math.hypot(e.clientX - tp.x, e.clientY - tp.y));
  if (performance.now() - tp.t < 250 && moved < 10) doAct();
});

// --- Handy-Bedienung (WL-AK-78): Aktionsrad, Emoji-Knöpfe, kompakte Anzeige ---------
const phoneQuery = matchMedia("(pointer: coarse), (max-width: 699px)");
const setPhone = () => layer.classList.toggle("wl-mobile", phoneQuery.matches);
setPhone();
phoneQuery.addEventListener("change", setPhone);
/** Reihenfolge der kleinen Knöpfe im Rad */
const WHEEL = [
  "eat",
  "build",
  "radio",
  "chest",
  "give",
  "throw",
  "rocket",
  "ring",
  "wish",
  "computer",
  "ebenezer",
  "keeper",
  "ghost",
  "lamp",
];
const WHEEL_BOX = 230;
const WHEEL_MAIN = 84;
const WHEEL_SMALL = 52;
/** Rad beim Laufen kleiner und näher (WL-AK-88): erst ¼ s nach dem Stehenbleiben wieder auf */
let wheelMovingUntil = 0;
function layoutWheel() {
  // solange ein Finger auf dem Rad liegt, bewegt sich nichts (WL-AK-90)
  if ([...wheelPresses.values()].some((p) => p.b.closest(".wl-actions"))) return;
  const walking = me().moving || Math.hypot(stick.x, stick.y) > 0.15;
  // nach dem Stehenbleiben bleibt das Rad noch 1,5 s klein: wer gleich tippt, trifft
  if (walking) wheelMovingUntil = performance.now() + WHEEL_SETTLE;
  const small = performance.now() < wheelMovingUntil;
  layer.classList.toggle("wl-walking", small);
  const btns = WHEEL.map((k) => layer.querySelector<HTMLButtonElement>(`[data-b="${k}"]`)).filter(
    (b): b is HTMLButtonElement => !!b,
  );
  if (!layer.classList.contains("wl-mobile")) {
    for (const b of btns) b.style.left = b.style.top = "";
    return;
  }
  const shown = btns.filter((b) => !b.hidden);
  const c = WHEEL_BOX - WHEEL_MAIN / 2;
  // innen höchstens 4, außen höchstens 6 Knöpfe: so liegen sie nie übereinander (WL-AK-90)
  const rings = [shown.slice(0, 4), shown.slice(4, 10)];
  rings.forEach((ring, r) => {
    // Abstände so, dass sich keine Knöpfe überdecken (WL-AK-90): Bögen 62 px auseinander,
    // beim Laufen nur auf 80 % zusammen
    const rad = (r === 0 ? 106 : 168) * (small ? 0.8 : 1);
    ring.forEach((b, i) => {
      // außen erst ab 195° (Abstand zum Joystick), nur bei mehr als 5 Knöpfen der volle Bogen
      const from = r === 1 && ring.length <= 5 ? 195 / 180 - 1 : 0;
      const span = 0.5 - from;
      const a = Math.PI * (1 + (ring.length === 1 ? 0.25 : from + (span * i) / (ring.length - 1)));
      b.style.left = `${Math.round(c + Math.cos(a) * rad - WHEEL_SMALL / 2)}px`;
      b.style.top = `${Math.round(c + Math.sin(a) * rad - WHEEL_SMALL / 2)}px`;
    });
  });
}
// Zuverlässiges Tippen (WL-AK-90): Ein Tipp zählt, wenn der Finger auf dem Knopf aufsetzt und
// wieder loslässt – auch wenn der Knopf sich dazwischen bewegt. Der eingebaute Klick des Browsers
// wird dann unterdrückt, damit nichts doppelt passiert.
const WHEEL_SETTLE = 1500;
const wheelPresses = new Map<number, { b: HTMLButtonElement; t: number }>();
/** Spiel-Knöpfe mit eigener Tipp-Erkennung bei Touch: Rad, Bau-/Essens-Leiste, oben ☰ und 🎒 */
const TAP_BUTTONS = ".wl-actions .wl-btn, .wl-buildbar .wl-btn, .wl-top button";
let ownClick = false;
/** den eingebauten Klick nur für den gerade selbst ausgelösten Knopf unterdrücken */
let blockClick: { b: HTMLButtonElement; until: number } | null = null;
layer.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>(TAP_BUTTONS);
  if (!b) return;
  wheelPresses.set(e.pointerId, { b, t: performance.now() });
  try {
    b.setPointerCapture(e.pointerId);
  } catch {
    /* ältere Browser */
  }
});
layer.addEventListener("pointerup", (e) => {
  const press = wheelPresses.get(e.pointerId);
  if (!press) return;
  wheelPresses.delete(e.pointerId);
  // im Aktionsrad lange gedrückt: nur den Namen zeigen
  const inWheel = !!press.b.closest(".wl-actions");
  if (inWheel && layer.classList.contains("wl-mobile") && performance.now() - press.t >= 500)
    return;
  if (press.b.disabled || press.b.hidden || !press.b.isConnected) return;
  blockClick = { b: press.b, until: performance.now() + 600 };
  ownClick = true;
  press.b.click();
  ownClick = false;
});
layer.addEventListener("pointercancel", (e) => wheelPresses.delete(e.pointerId));
layer.addEventListener(
  "click",
  (e) => {
    if (ownClick || !blockClick || performance.now() > blockClick.until) return;
    if ((e.target as HTMLElement).closest(TAP_BUTTONS) !== blockClick.b) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  },
  true,
);

// lange drücken zeigt den Namen eines Knopfes
let pressTimer: ReturnType<typeof setTimeout> | null = null;
layer.addEventListener("pointerdown", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".wl-actions .wl-btn");
  if (!b || !layer.classList.contains("wl-mobile")) return;
  if (pressTimer) clearTimeout(pressTimer);
  pressTimer = setTimeout(() => toast(b.getAttribute("aria-label") ?? b.textContent, 1.2), 500);
});
for (const ev of ["pointerup", "pointercancel", "pointerleave"])
  layer.addEventListener(ev, () => {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
  });

const canPlay = () => screen === "play" && !paused && !overlay;
function doAct() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "act" });
  const m = act(world, state, me());
  toast(m, m?.startsWith("❤️") ? 3 : 1.2);
}
/** Tierfreund (WL-AK-119): wann das Herz über dem Tier verschwindet */
const heartUntil = new WeakMap<object, number>();
const friendSeen = new WeakMap<object, string | undefined>();
/** Essen (WL-AK-42): eine Sorte → direkt; mehrere → Auswahl-Leiste */
type EatKind = FoodKind | "tea" | "sweets" | "sip";
/** Schluck aus der Flasche bietet die Essen-Leiste an, sobald man etwas Durst hat (WL-AK-102) */
const canSip = (p: Player) => p.flask > 0 && p.needs.thirst <= 95;
/** Einträge der Essen-Leiste: Essen nach Nährwert, dann Trinken, Tee, Süßes (WL-AK-101) */
function eatChoices(p: Player): { k: EatKind; html: string; label: string }[] {
  const out: { k: EatKind; html: string; label: string }[] = foodsOf(p).map((k) => ({
    k,
    html: `${FOODS[k].icon} ${FOODS[k].one} (${p[k]}) <b>+${FOODS[k].hunger} %</b>`,
    label: `${FOODS[k].one} essen (${p[k]}), +${FOODS[k].hunger} % Hunger`,
  }));
  if (canSip(p))
    out.push({
      k: "sip",
      html: `💧 Schluck (${p.flask}) <b>+${FLASK.drink} %</b>`,
      label: `Schluck trinken (${p.flask}), +${FLASK.drink} % Durst`,
    });
  if (p.tea > 0)
    out.push({
      k: "tea",
      html: `🍵 Tee (${p.tea})`,
      label: `Tee trinken (${p.tea})`,
    });
  if (p.sweets > 0)
    out.push({
      k: "sweets",
      html: `🍬 Süßigkeit (${p.sweets}) <b>+${XMAS.sweetHunger} %</b>`,
      label: `Süßigkeit essen (${p.sweets}), +${XMAS.sweetHunger} % Hunger`,
    });
  return out;
}
function doEat(kind?: EatKind) {
  if (!canPlay()) return;
  const p = me();
  const choices = eatChoices(p);
  if (!kind && choices.length > 1) return toggleEat(!!eatBar.hidden);
  if (!kind && !foodsOf(p).length) kind = choices[0]?.k;
  toggleEat(false);
  // Schluck aus der Trinkflasche (WL-AK-102)
  if (kind === "sip") {
    if (mode === "guest") return guestSend({ v: 1, k: "sip" });
    return toast(drinkSip(p), 1.5);
  }
  // Süßigkeiten aus der Weihnachtszeit (WL-AK-75)
  if (kind === "sweets") {
    if (mode === "guest") return guestSend({ v: 1, k: "sweet" });
    return toast(eatSweet(p), 1.5);
  }
  // Tee vom Wichtel (WL-AK-70)
  if (kind === "tea") {
    if (mode === "guest") return guestSend({ v: 1, k: "tea" });
    return toast(drinkTea(p), 1.5);
  }
  if (mode === "guest")
    return guestSend(kind ? { v: 1, k: "eat", food: kind } : { v: 1, k: "eat" });
  toast(eat(me(), kind), 1.5);
}
const eatBar = $(".wl-eatbar");
function toggleEat(on: boolean) {
  if (on && !canPlay()) return;
  if (on) {
    toggleBuild(false);
    const p = me();
    eatBar.dataset.mode = "eat";
    eatBar.innerHTML =
      eatChoices(p)
        .map(
          (c, i) =>
            `<button class="wl-btn" type="button" data-food="${c.k}" aria-label="${c.label}">${c.html}${i < 9 ? `<small> ${i + 1}</small>` : ""}</button>`,
        )
        .join("") +
      `<button class="wl-btn" type="button" data-food="x" aria-label="Schließen">✕</button>`;
    eatBar
      .querySelectorAll<HTMLButtonElement>("[data-food]")
      .forEach((b) =>
        b.addEventListener("click", () =>
          b.dataset.food === "x" ? toggleEat(false) : doEat(b.dataset.food as EatKind),
        ),
      );
  }
  eatBar.hidden = !on;
}
/** Essen geben (WL-AK-57): Sorte wählen, ein Stück geht an den Mitspieler daneben */
function toggleGive(on: boolean) {
  if (on && !canPlay()) return;
  const p = me();
  const q = nearbyPlayer(state, p);
  if (on && !q) return toast("Hier ist niemand, dem du etwas geben kannst.", 2);
  if (on) {
    toggleBuild(false);
    eatBar.dataset.mode = "give";
    eatBar.innerHTML =
      `<span class="wl-give-to">An ${escapeHtml(q!.name)}:</span>` +
      foodsOf(p)
        .map(
          (k) =>
            `<button class="wl-btn" type="button" data-give="${k}" aria-label="${FOODS[k].one} geben (${p[k]})">${FOODS[k].icon} ${p[k]}</button>`,
        )
        .join("") +
      `<button class="wl-btn" type="button" data-give="x" aria-label="Schließen">✕</button>`;
    eatBar.querySelectorAll<HTMLButtonElement>("[data-give]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.give === "x") return toggleEat(false);
        doGive(b.dataset.give as FoodKind);
        toggleEat(false);
      }),
    );
  }
  eatBar.hidden = !on;
}
function doGive(kind: FoodKind) {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "give", food: kind });
  const r = giveFood(state, me(), kind);
  toast(r.text, 2.5);
  if (r.to) onEvent(r.to);
}

/** Truhe in Hütte oder Zelt (WL-AK-56): hineinlegen und herausnehmen */
let chestTimer: ReturnType<typeof setInterval> | null = null;
function openChest() {
  if (!canPlay()) return;
  if (!chestNear(world, state, me())) return toast("Hier ist keine Truhe.", 2);
  toggleBuild(false);
  toggleEat(false);
  const el = panel(`<h2>📦 <span data-c="title"></span></h2>
    <div class="wl-chest">
      <div><h3>Du hast</h3><div data-c="mine"></div></div>
      <div><h3>In der Truhe <small data-c="count"></small></h3><div data-c="box"></div></div>
    </div>
    <div class="wl-rockets" data-c="rockets" hidden></div>
    <button class="wl-btn primary" type="button" data-a="back">Fertig</button>`);
  el.classList.add("wl-panel-scroll");
  const draw = () => {
    if (!el.isConnected) {
      if (chestTimer) clearInterval(chestTimer);
      chestTimer = null;
      return;
    }
    const p = me();
    const c = chestNear(world, state, p);
    if (!c) return resume();
    el.querySelector("[data-c=title]")!.textContent = c.label;
    el.querySelector("[data-c=count]")!.textContent = `${chestCount(c.chest)}/${c.cap}`;
    const row = (k: ItemKind, n: number, dir: "put" | "take") =>
      `<button class="wl-btn" type="button" data-move="${dir}" data-k="${k}" ${n > 0 ? "" : "disabled"} aria-label="${dir === "put" ? "Hineinlegen" : "Nehmen"}: ${ITEM_ICON[k]}">${ITEM_ICON[k]} ${n} ${dir === "put" ? "➡" : "⬅"}</button>`;
    const set = (sel: string, html: string) => {
      const box = el.querySelector<HTMLElement>(sel)!;
      // nur neu zeichnen, wenn sich etwas geändert hat (sonst gehen Klicks verloren)
      if (box.dataset.html !== html) {
        box.dataset.html = html;
        box.innerHTML = html;
      }
    };
    set("[data-c=mine]", ITEM_KINDS.map((k) => row(k, p[k], "put")).join(""));
    set("[data-c=box]", ITEM_KINDS.map((k) => row(k, c.chest[k] ?? 0, "take")).join(""));
    // Feuerwerkskiste nur in der Hütte (WL-AK-65)
    const rk = el.querySelector<HTMLElement>("[data-c=rockets]")!;
    rk.hidden = c.where !== "hut" && c.where !== "castle";
    if (c.where === "hut" || c.where === "castle") {
      const left = c.where === "hut" ? state.hutRockets : state.castleRockets;
      const full = p.rockets >= FIREWORK.pocket;
      const none = left <= 0;
      set(
        "[data-c=rockets]",
        `<h3>🚀 Feuerwerk (${left})</h3>
        <div class="wl-row">
          <button class="wl-btn" type="button" data-rocket="take" data-n="1" ${none || full ? "disabled" : ""} aria-label="Nehmen: 🚀">🚀 ⬅</button>
          <button class="wl-btn" type="button" data-rocket="take" data-n="5" ${none || full ? "disabled" : ""}>5 nehmen</button>
          <button class="wl-btn" type="button" data-rocket="put" data-n="1" ${p.rockets > 0 ? "" : "disabled"} aria-label="Zurücklegen: 🚀">🚀 ${p.rockets} ➡</button>
        </div>`,
      );
    }
  };
  // ein Klick-Handler für alle Knöpfe
  el.addEventListener("click", (e) => {
    const r = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-rocket]");
    if (r && !r.disabled) {
      const dir = r.dataset.rocket as "put" | "take";
      const n = r.dataset.n === "5" ? 5 : 1;
      if (mode === "guest") guestSend({ v: 1, k: "rocket", dir, n });
      else toast(rocketMove(world, state, me(), dir, n), 1.2);
      draw();
      return;
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-move]");
    if (!b || b.disabled) return;
    const kind = b.dataset.k as ItemKind;
    const dir = b.dataset.move as "put" | "take";
    if (mode === "guest") guestSend({ v: 1, k: "chest", kind, dir });
    else toast(chestMove(world, state, me(), kind, dir), 1.2);
    draw();
  });
  draw();
  if (chestTimer) clearInterval(chestTimer);
  chestTimer = setInterval(draw, 500);
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
}

/** Wunsch des Hügel-Wichtels (WL-AK-70) */
let wishTimer: ReturnType<typeof setInterval> | null = null;
function openWish() {
  if (!canPlay() || !atBurrow(world, me())) return;
  toggleBuild(false);
  toggleEat(false);
  const el = panel(`<h2>🍵 Hügel-Wichtel</h2>
    <p data-c="text"></p>
    <p data-c="have"></p>
    <div class="wl-row"><button class="wl-btn primary" type="button" data-a="give">Schenken</button>
    <button class="wl-btn" type="button" data-a="computer">💻 Computer</button>
    <button class="wl-btn" type="button" data-a="back">Tschüss</button></div>`);
  el.querySelector('[data-a="computer"]')!.addEventListener("click", () => openBoard());
  const draw = () => {
    if (!el.isConnected) {
      if (wishTimer) clearInterval(wishTimer);
      wishTimer = null;
      return;
    }
    const p = me();
    if (!atBurrow(world, p)) return resume();
    // Gäste: der Wunsch kommt vom Gastgeber
    const w = mode === "guest" ? (p.wishDay === state.day ? null : p.wish) : wishFor(state, p);
    const give = el.querySelector<HTMLButtonElement>('[data-a="give"]')!;
    el.querySelector("[data-c=text]")!.innerHTML = w
      ? `„Ich hätte so gern <b>${WISH_TEXT[w.kind](w.n)}</b>!“`
      : `„${WISH_THANKS}“`;
    el.querySelector("[data-c=have]")!.textContent = w
      ? `Du hast ${p[w.kind]} von ${w.n} dabei.`
      : p.tea > 0
        ? `Du hast ${p.tea} 🍵 Tee dabei.`
        : "";
    give.hidden = !w;
    give.disabled = !w || p[w.kind] < w.n;
  };
  el.querySelector('[data-a="give"]')!.addEventListener("click", () => {
    if (mode === "guest") guestSend({ v: 1, k: "wish" });
    else toast(giveWish(world, state, me()), 3);
    draw();
  });
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
  draw();
  if (wishTimer) clearInterval(wishTimer);
  wishTimer = setInterval(draw, 500);
}

/** Leuchtturmwärter rufen und Korb am Seil (WL-AK-93) */
let keeperTimer: ReturnType<typeof setInterval> | null = null;
function openKeeper() {
  if (!canPlay() || !atLighthouse(world, me())) return;
  toggleBuild(false);
  toggleEat(false);
  let said = "Der Wärter ruft von oben etwas herunter …";
  if (mode === "guest") guestSend({ v: 1, k: "keeper" });
  else said = callKeeper(world, state, me());
  const el = panel(`<h2>🗼 Leuchtturm</h2>
    <p data-c="text"></p>
    <p>🧺 Leg was in den Korb!</p>
    <div class="wl-row" data-c="items"></div>
    <p data-c="state"></p>
    <div class="wl-row"><button class="wl-btn" type="button" data-a="back">Tschüss</button></div>`);
  el.querySelector("[data-c=text]")!.textContent = said;
  const items = el.querySelector<HTMLElement>("[data-c=items]")!;
  for (const k of BASKET_KINDS) {
    const b = document.createElement("button");
    b.className = "wl-btn";
    b.type = "button";
    b.dataset.k = k;
    b.textContent = `${BASKET_ICON[k]} hineinlegen`;
    b.setAttribute("aria-label", `${BASKET_ICON[k]} in den Korb`);
    b.addEventListener("click", () => {
      if (mode === "guest") guestSend({ v: 1, k: "basket", kind: k });
      else toast(sendBasket(world, state, me(), k), 3);
      draw();
    });
    items.append(b);
  }
  const draw = () => {
    if (!el.isConnected) {
      if (keeperTimer) clearInterval(keeperTimer);
      keeperTimer = null;
      return;
    }
    const p = me();
    if (!atLighthouse(world, p)) return resume();
    const free = basketFree(state, p);
    for (const b of items.querySelectorAll<HTMLButtonElement>("button")) {
      const k = b.dataset.k as (typeof BASKET_KINDS)[number];
      b.hidden = p[k] <= 0;
      b.disabled = !free;
    }
    el.querySelector("[data-c=state]")!.textContent =
      p.basketAt !== null
        ? `Der Korb ist oben … noch ${Math.max(0, Math.ceil(p.basketAt - state.total))} s.`
        : !free
          ? BASKET_DONE
          : BASKET_KINDS.some((k) => p[k] > 0)
            ? ""
            : "Du hast nichts dabei, was in den Korb passt (🐟 🫐 🍎 🍄 🥥 🪵).";
  };
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
  draw();
  if (keeperTimer) clearInterval(keeperTimer);
  keeperTimer = setInterval(draw, 500);
}

/** Ebenezer, der Griesgram: mit ihm reden (WL-AK-98/99) */
function openEbenezer() {
  if (!canPlay() || !nearEbenezer(world, state, me())) return;
  toggleBuild(false);
  toggleEat(false);
  const el = panel(`<h2>🎩 Ebenezer</h2>
    <p data-c="text"></p>
    <div class="wl-row"><button class="wl-btn" type="button" data-a="again">Nochmal fragen</button>
    <button class="wl-btn" type="button" data-a="back">Tschüss</button></div>`);
  const text = el.querySelector<HTMLElement>("[data-c=text]")!;
  const ask = () => {
    if (mode === "guest") {
      // Gäste: der Gastgeber antwortet (als Meldung) und lässt ihn ggf. weggehen
      guestSend({ v: 1, k: "ebenezer" });
      text.textContent = "🎩 „Hmpf …“";
      return;
    }
    const r = talkEbenezer(world, state, me());
    if (r.gone) {
      resume();
      toast(r.text, 3);
      return;
    }
    text.textContent = r.text;
  };
  el.querySelector('[data-a="again"]')!.addEventListener("click", () => {
    if (!nearEbenezer(world, state, me())) return resume();
    ask();
  });
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
  ask();
}

/** Schlossgespenst: verlorene Sachen zurückgeben (WL-AK-94) */
let ghostTimer: ReturnType<typeof setInterval> | null = null;
function openGhost() {
  if (!canPlay() || !nearGhost(world, state, me())) return;
  toggleBuild(false);
  toggleEat(false);
  const el = panel(`<h2>👻 Schlossgespenst</h2>
    <p data-c="text"></p>
    <p data-c="missing"></p>
    <p data-c="have"></p>
    <div class="wl-row"><button class="wl-btn primary" type="button" data-a="give">Zurückgeben</button>
    <button class="wl-btn" type="button" data-a="back">Tschüss</button></div>`);
  let story = "";
  const draw = () => {
    if (!el.isConnected) {
      if (ghostTimer) clearInterval(ghostTimer);
      ghostTimer = null;
      return;
    }
    const p = me();
    if (!nearGhost(world, state, p)) return resume();
    const happy = ghostHappy(state);
    el.querySelector("[data-c=text]")!.textContent = story || (happy ? GHOST_DONE : GHOST_ASK);
    const missing = ghostMissing(state);
    el.querySelector("[data-c=missing]")!.textContent = missing.length
      ? `Es fehlen noch: ${missing.map((k) => `${GHOST_ITEMS[k]!.icon} ${GHOST_ITEMS[k]!.name}`).join(", ")}`
      : "";
    el.querySelector("[data-c=have]")!.textContent = p.relics.length
      ? `Du hast dabei: ${p.relics.map((k) => GHOST_ITEMS[k]!.icon).join(" ")}`
      : happy
        ? ""
        : "Du hast nichts davon dabei. Die Sachen glitzern irgendwo auf der Insel.";
    const give = el.querySelector<HTMLButtonElement>('[data-a="give"]')!;
    give.hidden = happy;
    give.disabled = !p.relics.length;
  };
  el.querySelector('[data-a="give"]')!.addEventListener("click", () => {
    if (mode === "guest") guestSend({ v: 1, k: "ghost" });
    else story = returnRelic(world, state, me());
    draw();
  });
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
  draw();
  if (ghostTimer) clearInterval(ghostTimer);
  ghostTimer = setInterval(draw, 500);
}

/** Wichtelring anstecken/abnehmen (WL-AK-68) */
function doRing() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "ring" });
  toast(toggleRing(state, me()), 2.5);
}

/** Hängematte abnehmen (WL-AK-103) */
function doUnhang() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "unhang" });
  toast(unhang(me()), 2.5);
}

/** Taschenlampe an/aus (WL-AK-79) */
function doFlash() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "flash" });
  const t = toggleFlash(me());
  if (t) toast(t, 3);
}

/** Erklärkarte der Notfall-Ausrüstung (WL-AK-79) */
function openKit(back: () => void = () => resume()) {
  const el = panel(`<h2>🎒 Am Fallschirm hing deine Notfall-Ausrüstung</h2>
    <ul class="wl-kit">
      <li>🪓 <b>Axt</b> – zum Holzhacken</li>
      <li>🔦 <b>Taschenlampe</b> – für die Nacht</li>
      <li>☀️ <b>Solarpanel</b> – lädt die Lampe auf</li>
      <li>🥤 <b>Trinkflasche</b> – fürs Wasser aus Fluss und See</li>
      <li>🪢 <b>Tarp und Hängematte</b> – zum Schlafen zwischen zwei Bäumen</li>
    </ul>
    <button class="wl-btn primary" type="button" data-a="go">Los geht's</button>`);
  el.querySelector('[data-a="go"]')!.addEventListener("click", () => back());
}

/** Welt-Einstellungen vor einer neuen Welt (WL-AK-112); im Testmodus nur mit &einstellungen */
const askSettings = () => !debugEnabled || params.has("einstellungen");
const SETTINGS: { key: keyof WorldSettings; icon: string; name: string; text: string }[] = [
  {
    key: "ebenezer",
    icon: "🎩",
    name: "Ebenezer",
    text: "Ein grummeliger Herr im Zylinder schlendert über die Insel.",
  },
  {
    key: "burrowMap",
    icon: "🍵",
    name: "Hügelhöhle auf der Karte",
    text: "Die versteckte Höhle des Hügel-Wichtels ist von Anfang an auf der Karte.",
  },
  {
    key: "hardcore",
    icon: "💀",
    name: "Überleben (Hardcore)",
    text: "Wer verhungert, verdurstet oder erfriert, für den ist das Spiel vorbei.",
  },
  {
    key: "santa",
    icon: "🎅",
    name: "Weihnachtsmann",
    text: "Vom 12. bis 25. Dezember fliegt er mit Schlitten und Rentieren über die Insel.",
  },
  {
    key: "mapStart",
    icon: "🗺️",
    name: "Karte von Anfang an",
    text: "Du hast die Inselkarte gleich dabei, ohne erst das Flugzeug zu suchen.",
  },
];
function openWorldSettings(go: (s: WorldSettings) => void, back: () => void) {
  const set: WorldSettings = defaultSettings(seasonNow());
  const el = panel(`<h2>🌍 Neue Welt</h2>
    <p>Wie soll deine Insel sein?</p>
    <ul class="wl-settings">${SETTINGS.map(
      (o) => `<li><span class="wl-set-icon" aria-hidden="true">${o.icon}</span>
        <span class="wl-set-text"><b>${o.name}</b><small>${o.text}</small></span>
        <button class="wl-switch" type="button" role="switch" data-k="${o.key}" aria-label="${o.icon} ${o.name}" aria-checked="${!!set[o.key]}"><i></i></button></li>`,
    ).join("")}</ul>
    <button class="wl-btn primary" type="button" data-a="go">Los geht's</button>
    <button class="wl-btn" type="button" data-a="back">Zurück</button>`);
  el.classList.add("wl-newworld");
  el.querySelectorAll<HTMLButtonElement>(".wl-switch").forEach((b) =>
    b.addEventListener("click", () => {
      const k = b.dataset.k as keyof WorldSettings;
      set[k] = !set[k];
      b.setAttribute("aria-checked", String(!!set[k]));
    }),
  );
  el.querySelector('[data-a="go"]')!.addEventListener("click", () => go({ ...set }));
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => back());
}

/** Schneeball werfen (WL-AK-85) */
function doThrow() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "throw" });
  const t = throwSnowball(state, me());
  if (t) toast(t, 2.5);
}

/** Rakete zünden (WL-AK-66) */
function doRocket() {
  if (!canPlay()) return;
  if (mode === "guest") return guestSend({ v: 1, k: "launch" });
  const r = launchRocket(world, state, me());
  if (r.text) toast(r.text, 3);
}

const BUILD_KINDS: BuildKind[] = [
  "tent",
  "fire",
  "bridge",
  "rod",
  "handlantern",
  "snowman",
  "lantern",
];
function toggleBuild(on = !building) {
  if (!canPlay() && on) return;
  if (on) toggleEat(false);
  building = on;
  buildBar.hidden = !on;
}
function doBuild(kind: BuildKind) {
  if (!canPlay()) return;
  if (mode === "guest") {
    guestSend({ v: 1, k: "build", kind });
    toggleBuild(false);
    return;
  }
  if (kind === "tent") addTent(game.textures, me().color);
  const msg = build(world, state, me(), kind);
  toast(msg);
  // Brücken baut man Stück für Stück: Bau-Leiste bleibt offen
  if (kind !== "bridge" && /steht|brennt|fertig|leuchtet/.test(msg)) toggleBuild(false);
}

actBtn.addEventListener("click", () => doAct());
$('[data-b="eat"]').addEventListener("click", () => doEat());
$('[data-b="radio"]').addEventListener("click", () => openRadio());
$('[data-b="chest"]').addEventListener("click", () => openChest());
$('[data-b="give"]').addEventListener("click", () => toggleGive(true));
$('[data-b="rocket"]').addEventListener("click", () => doRocket());
$('[data-b="throw"]').addEventListener("click", () => doThrow());
$('[data-b="lamp"]').addEventListener("click", () => doFlash());
// 🎒 Beutel: Vorräte auf- und zuklappen, das Spiel läuft weiter (WL-AK-89)
$('[data-b="bag"]').addEventListener("click", () => {
  const hudEl = $(".wl-hud");
  const open = !hudEl.classList.contains("wl-bag-open");
  hudEl.classList.toggle("wl-bag-open", open);
  $('[data-b="bag"]').setAttribute("aria-expanded", String(open));
});
$('[data-b="handlantern"]').addEventListener("click", () => doBuild("handlantern"));
$('[data-b="ring"]').addEventListener("click", () => doRing());
$('[data-b="build"]').addEventListener("click", () => toggleBuild());
$('[data-b="tent"]').addEventListener("click", () => doBuild("tent"));
$('[data-b="fire"]').addEventListener("click", () => doBuild("fire"));
$('[data-b="bridge"]').addEventListener("click", () => doBuild("bridge"));
$('[data-b="rod"]').addEventListener("click", () => doBuild("rod"));
$('[data-b="lantern"]').addEventListener("click", () => doBuild("lantern"));
$('[data-b="snowman"]').addEventListener("click", () => doBuild("snowman"));
$('[data-b="wish"]').addEventListener("click", () => openWish());
$('[data-b="keeper"]').addEventListener("click", () => openKeeper());
$('[data-b="ghost"]').addEventListener("click", () => openGhost());
$('[data-b="computer"]').addEventListener("click", () => openBoard());
$('[data-b="ebenezer"]').addEventListener("click", () => openEbenezer());
$('[data-b="unhang"]').addEventListener("click", () => doUnhang());
$('[data-b="cancel"]').addEventListener("click", () => toggleBuild(false));
$('[data-b="menu"]').addEventListener("click", () => openMenu());

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code))
    e.preventDefault();
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  keys.add(e.code);
  if (overlay) {
    if (e.code === "Escape" && screen === "play") resume();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyE" || e.code === "Space") {
    doAct();
    chopTimer = 0.45;
  }
  if (e.code === "KeyQ") doEat();
  if (e.code === "KeyF" && screen === "play" && hasMap(me())) openRadio();
  if (e.code === "KeyT" && screen === "play") {
    toggleBuild(false);
    openBook(() => resume());
  }
  if (e.code === "KeyB") toggleBuild();
  if (e.code === "KeyC") openChest();
  if (e.code === "KeyR" && screen === "play" && me().rockets > 0) doRocket();
  if (e.code === "KeyX" && screen === "play" && me().snowballs > 0) doThrow();
  if (e.code === "KeyL" && screen === "play") doFlash();
  if (e.code === "KeyI" && screen === "play" && me().ring) doRing();
  if (e.code === "KeyH" && screen === "play") {
    if (atLighthouse(world, me())) openKeeper();
    else if (nearGhost(world, state, me())) openGhost();
    else if (nearEbenezer(world, state, me())) openEbenezer();
    else openWish();
  }
  if (e.code === "KeyK" && screen === "play") openBoard();
  if (e.code === "KeyG") toggleGive(eatBar.hidden === true);
  if (!eatBar.hidden && eatBar.dataset.mode === "eat" && /^Digit[1-9]$/.test(e.code)) {
    const c = eatChoices(me())[Number(e.code.slice(5)) - 1];
    if (c) doEat(c.k);
    return;
  }
  if (building && e.code === "Digit1") doBuild("tent");
  if (building && e.code === "Digit2") doBuild("fire");
  if (building && e.code === "Digit3") doBuild("bridge");
  if (building && e.code === "Digit4") doBuild("rod");
  if (e.code === "Escape") {
    if (!eatBar.hidden) toggleEat(false);
    else if (building) toggleBuild(false);
    else openMenu();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  setPaused(true);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    setPaused(true);
    persist();
  }
});
window.addEventListener("pagehide", () => persist());

function persist() {
  if (state && world && mode !== "guest") save(store, world.seed, state, meId, world.size);
}

const me0Seen = () => !!state.players[meId]?.burrowSeen;
/** Computer des Wichtels: Flugtafel Düsseldorf im Vollbild (WL-AK-97) */
let boardView: BoardView | null = null;
let boardTimer: ReturnType<typeof setInterval> | null = null;
/** Test-Hook: gestellte Antwort (undefined = echt abfragen) */
let boardStub: BoardReply | null | undefined;
let boardReply: BoardReply | null = null;
async function fetchBoard(): Promise<BoardReply | null> {
  if (boardStub !== undefined) return boardStub;
  if (!BOARD_URL) return null;
  try {
    const r = await fetch(BOARD_URL);
    if (!r.ok) return null;
    const j = (await r.json()) as BoardReply;
    return j && Array.isArray(j.arrivals) && Array.isArray(j.departures) ? j : null;
  } catch {
    return null;
  }
}
function openBoard() {
  // auch aus dem Wichtel-Dialog heraus
  if (screen !== "play" || paused || !atBurrow(world, me())) return;
  toggleBuild(false);
  toggleEat(false);
  closeOverlay();
  const view = createBoard(() => resume());
  boardView = view;
  layer.append(view.el);
  overlay = view.el;
  view.el.querySelector<HTMLButtonElement>('[data-a="close"]')!.focus();
  view.show(boardReply, Date.now());
  const refresh = async () => {
    if (!view.el.isConnected) {
      if (boardTimer) clearInterval(boardTimer);
      boardTimer = null;
      if (boardView === view) boardView = null;
      return;
    }
    boardReply = await fetchBoard();
    if (view.el.isConnected) view.show(boardReply, Date.now());
  };
  if (boardTimer) clearInterval(boardTimer);
  boardTimer = setInterval(refresh, 30_000);
  void refresh();
}

// --- Menüs --------------------------------------------------------------
function panel(html: string) {
  closeOverlay();
  const el = document.createElement("div");
  el.className = "wl-panel";
  el.innerHTML = html;
  layer.append(el);
  overlay = el;
  return el;
}
function closeOverlay() {
  overlay?.remove();
  overlay = null;
}
function resume() {
  screen = "play";
  paused = false;
  closeOverlay();
}
function setPaused(v: boolean) {
  if (screen !== "play") return;
  if (v && !paused) {
    paused = true;
    panel(`<h2>Pause</h2><button class="wl-btn primary" type="button">Weiterspielen</button>`)
      .querySelector("button")!
      .addEventListener("click", () => resume());
  } else if (!v) resume();
}

const isPreset = (c: string) => (COLORS as readonly string[]).includes(c);
const escapeHtml = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function openStart() {
  screen = "menu";
  const hasSave = !!saved;
  const el = panel(`<h2>Die Gestrandeten</h2>
    <p>Hack Holz, bau dein Zelt und ein Lagerfeuer, such Beeren – und entdecke alle Tiere des Waldes. Die Tiere tun dir nichts, und du ihnen auch nicht.</p>
    <label class="wl-field">Dein Name <input type="text" maxlength="12" value="${escapeHtml(profile.name)}" placeholder="Wanderer" autocomplete="off" /></label>
    ${RELAY_URL ? `<p class="wl-hint">Dein Name ist für alle sichtbar – nimm einen Spitznamen.</p>` : ""}
    <button class="wl-btn" type="button" data-a="look">👕 Figur gestalten</button>
    <div class="wl-colors" role="group" aria-label="Farbe">${COLORS.map(
      (c) =>
        `<button type="button" class="wl-color" data-c="${c}" style="background:${c}" aria-label="Farbe ${c}" aria-pressed="${c === profile.color}"></button>`,
    ).join(
      "",
    )}<label class="wl-color-pick${isPreset(profile.color) ? "" : " on"}" title="Eigene Farbe"${isPreset(profile.color) || !isColor(profile.color) ? "" : ` style="background:${profile.color}"`}><input type="color" value="${isColor(profile.color) ? profile.color : COLORS[1]}" aria-label="Eigene Farbe" /><span aria-hidden="true">🎨</span></label></div>
    <button class="wl-btn primary" type="button" data-a="play">${hasSave ? "Weiterspielen" : "Los geht's"}</button>
    ${hasSave ? `<button class="wl-btn" type="button" data-a="new">Neue Welt</button>` : ""}
    <button class="wl-btn" type="button" data-a="book">Tierbuch</button>
    ${RELAY_URL ? `<section class="wl-lobby" aria-label="Offene Welten"><h3>Offene Welten</h3><div class="wl-rooms" role="list"></div></section>` : ""}
    <p><small>Laufen: WASD/Pfeile · Rennen: Umschalt · Aktion: E · Essen: Q · Bauen: B · Tierbuch: T</small></p>`);
  const input = el.querySelector("input")!;
  const takeName = () => (profile.name = input.value.trim().slice(0, 12) || "Wanderer");
  const pick = el.querySelector<HTMLInputElement>(".wl-color-pick input")!;
  const choose = (c: string, b: Element | null) => {
    profile.color = c;
    el.querySelectorAll(".wl-color").forEach((x) =>
      x.setAttribute("aria-pressed", String(x === b)),
    );
    pick.parentElement!.classList.toggle("on", !b);
    pick.parentElement!.style.background = b ? "" : c;
  };
  el.querySelectorAll<HTMLButtonElement>(".wl-color").forEach((b) =>
    b.addEventListener("click", () => choose(b.dataset.c!, b)),
  );
  // WL-AK-31/32: eigene Farbe über den Farbwähler
  const custom = () => {
    const c = pick.value.toLowerCase();
    if (isColor(c)) choose(c, el.querySelector(`.wl-color[data-c="${c}"]`));
  };
  pick.addEventListener("input", custom);
  pick.addEventListener("change", custom);
  const start = (fresh: boolean) => {
    takeName();
    // neue Welt (auch das erste „Los geht's“): erst die Einstellungen (WL-AK-112)
    if ((fresh || !hasSave) && askSettings())
      return openWorldSettings(
        (set) => (fresh ? withLoading(() => go(true, set)) : go(false, set)),
        () => openStart(),
      );
    if (fresh) return withLoading(() => go(true));
    go(false);
  };
  const go = (fresh: boolean, set?: WorldSettings) => {
    // nach „Spiel vorbei“ (WL-AK-114) gibt es nur eine neue Welt
    if (fresh || state.players[meId]?.dead) {
      newWorld();
      saved = null;
    }
    if (set) applySettings(world, state, set);
    const p = me();
    p.name = profile.name;
    p.color = profile.color;
    p.look = profile.look;
    // schon Gefundenes gilt in jeder Welt (WL-AK-107)
    p.found = [...new Set([...p.found, ...wardrobe])];
    persist();
    resume();
    if (p.landing <= 0)
      toast(`Hallo ${p.name}! Irgendwo auf der Insel liegt ein abgestürztes Flugzeug.`, 4);
  };
  el.querySelector('[data-a="play"]')!.addEventListener("click", () => start(false));
  el.querySelector('[data-a="look"]')!.addEventListener("click", () => {
    takeName();
    openEditor(() => openStart());
  });
  el.querySelector('[data-a="new"]')?.addEventListener("click", () => start(true));
  el.querySelector('[data-a="book"]')!.addEventListener("click", () => {
    takeName();
    openBook(() => openStart());
  });
  const rooms = el.querySelector<HTMLElement>(".wl-rooms");
  if (rooms) {
    rooms.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-room]");
      if (!b || b.disabled) return;
      takeName();
      joinWorld(b.dataset.room!);
    });
    startLobby(rooms);
  }
}

/** Liste offener Welten: alle 5 Sekunden neu laden (WL-AK-15) */
function startLobby(list: HTMLElement) {
  stopLobby();
  const render = () => {
    if (!list.isConnected) return stopLobby();
    const rooms = (lobby ?? []).filter((r) => r.code !== roomCode);
    list.innerHTML = lobbyError
      ? `<p class="wl-muted">${OFFLINE}</p>`
      : !lobby
        ? `<p class="wl-muted">Suche offene Welten …</p>`
        : !rooms.length
          ? `<p class="wl-muted">Gerade ist keine andere Welt offen.</p>`
          : rooms
              .map((r) => {
                const full = r.count >= r.max;
                return `<div class="wl-room-item" role="listitem">
                  <div><b>${escapeHtml(r.host)}s Welt</b><br><small>${r.players.map(escapeHtml).join(", ")} · ${r.count} / ${r.max}</small></div>
                  <button class="wl-btn" type="button" data-room="${escapeHtml(r.code)}" ${full ? "disabled" : ""} aria-label="${escapeHtml(r.host)}s Welt beitreten">${full ? "Voll" : "Beitreten"}</button>
                </div>`;
              })
              .join("");
  };
  const load = async () => {
    try {
      const res = await fetch(`${RELAY_URL.replace(/^ws/, "http")}/rooms`, { cache: "no-store" });
      lobby = (await res.json()) as typeof lobby;
      lobbyError = !Array.isArray(lobby);
    } catch {
      lobbyError = true;
    }
    render();
  };
  render();
  void load();
  lobbyTimer = setInterval(() => void load(), 5000);
}
function stopLobby() {
  if (lobbyTimer) clearInterval(lobbyTimer);
  lobbyTimer = null;
}

/** Tierbuch (WL-AK-21/22) */
function openBook(back: () => void) {
  const items = SPECIES.map((sp) => {
    const seen = book.has(sp.id);
    const img = speciesCanvas(sp, 3).toDataURL();
    const hint =
      sp.id === UNICORN ? "Sehr selten …" : `${TIME_TEXT[sp.time]} ${HABITAT_TEXT[sp.habitat]}`;
    // WL-AK-35/36: ist die Art gerade unterwegs? (nicht beim unentdeckten Einhorn)
    const on = activeAt(sp.id, state.total);
    const now =
      !seen && sp.id === UNICORN
        ? ""
        : `<br><span class="wl-active${on ? " on" : ""}">${
            sp.id === "hai"
              ? on
                ? "🟢 Flosse ist gerade zu sehen"
                : "🌊 Gerade abgetaucht"
              : on
                ? "🟢 Jetzt unterwegs"
                : "💤 Schläft gerade"
          }</span>`;
    return `<li class="wl-animal${seen ? "" : " unseen"}" data-id="${sp.id}">
      <img src="${img}" alt="${seen ? sp.name : "unbekanntes Tier"}" />
      <div><b>${seen ? sp.name : "???"}</b><br><small>${seen ? `${TIME_TEXT[sp.time]} ${HABITAT_TEXT[sp.habitat]} · ${sp.fact}` : hint}</small>${now}</div>
    </li>`;
  }).join("");
  const el = panel(`<h2>Tierbuch</h2>
    <p class="wl-count">${book.size} / ${SPECIES.length} entdeckt</p>
    <label class="wl-field wl-search">Tier suchen <input type="search" placeholder="z. B. Hase" autocomplete="off" enterkeyhint="search" /></label>
    <ul class="wl-book">${items}</ul>
    <p class="wl-empty" hidden>Kein entdecktes Tier heißt so.</p>
    <button class="wl-btn primary" type="button" data-a="back">Zurück</button>`);
  el.classList.add("wl-panel-scroll");
  // WL-AK-33: Suche nur über entdeckte Namen – verrät nichts über unentdeckte Tiere
  const search = el.querySelector<HTMLInputElement>(".wl-search input")!;
  const rows = [...el.querySelectorAll<HTMLElement>(".wl-animal")];
  const empty = el.querySelector<HTMLElement>(".wl-empty")!;
  search.addEventListener("input", () => {
    const q = search.value.trim().toLocaleLowerCase("de");
    let shown = 0;
    SPECIES.forEach((sp, i) => {
      const ok = !q || (book.has(sp.id) && sp.name.toLocaleLowerCase("de").includes(q));
      rows[i]!.hidden = !ok;
      if (ok) shown++;
    });
    empty.hidden = shown > 0;
  });
  el.querySelector('[data-a="back"]')!.addEventListener("click", back);
}

/** angesengte Felder (je Welt einmal als Menge) */
let scorchFor: World | null = null;
let scorchCache = new Set<number>();
function scorchSet() {
  if (scorchFor !== world) {
    scorchFor = world;
    scorchCache = new Set(world.scorch);
  }
  return scorchCache;
}
let smokeShown = 0;
let ripplesShown = 0;

/** Inselkarte (einmal je Welt gezeichnet) */
let minimap: HTMLCanvasElement | null = null;
function islandMap(): HTMLCanvasElement {
  if (minimap) return minimap;
  const c = document.createElement("canvas");
  c.width = world.size;
  c.height = world.size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(world.size, world.size);
  const col: Record<number, [number, number, number]> = {
    [T.SEA]: [31, 79, 143],
    [T.WATER]: [58, 123, 213],
    [T.FORD]: [95, 155, 216],
    [T.BRIDGE]: [139, 90, 43],
    [T.SAND]: [217, 197, 138],
    [T.GRASS]: [106, 168, 79],
    [T.FOREST]: [47, 95, 39],
    [T.ROCK]: [141, 141, 141],
    [T.WRECK]: [200, 200, 200],
    [T.LAKE]: [47, 111, 184],
  };
  for (let i = 0; i < world.terrain.length; i++) {
    const [r, gg, b] = col[world.terrain[i]!] ?? [0, 0, 0];
    const k = 1 - world.height[i]! * 0.06;
    img.data[i * 4] = r * k;
    img.data[i * 4 + 1] = gg * k;
    img.data[i * 4 + 2] = b * k;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  minimap = c;
  return c;
}

/** Orte für die Karte (WL-AK-95): Hügelhöhle erst nach dem Fund */
function mapPois(): { icon: string; name: string; x: number; y: number; seen: boolean }[] {
  const p = me();
  const out = [
    { icon: "🏠", name: "Hütte", x: world.hut.x, y: world.hut.y, seen: p.hutSeen },
    { icon: "✈", name: "Flugzeug", x: world.plane.x, y: world.plane.y, seen: p.radio },
  ];
  if (world.lighthouse)
    out.push({ icon: "🗼", name: "Leuchtturm", ...world.lighthouse, seen: p.lighthouseSeen });
  if (world.castle)
    out.push({ icon: "🏰", name: "Burgruine", ...world.castle.chest, seen: p.castleSeen });
  if (world.stoneCircle)
    out.push({
      icon: "🪨",
      name: "Steinkreis",
      x: world.stoneCircle.x,
      y: world.stoneCircle.y,
      seen: p.stonesSeen,
    });
  // per Welt-Einstellung schon vor dem Fund, dann blasser (WL-AK-113)
  if (burrowOnMap(state, p) && world.burrow.x >= 0)
    out.push({ icon: "🍵", name: "Hügelhöhle", ...world.burrow, seen: p.burrowSeen });
  return out;
}

/** Funkgerät: alle Spieler mit Koordinaten und Inselkarte (WL-AK-25) */
let radioTimer: ReturnType<typeof setInterval> | null = null;
function openRadio() {
  if (screen !== "play" || !hasMap(me())) return;
  toggleBuild(false);
  const el = panel(`<h2>🗺️ Karte</h2>
    <ul class="wl-radio" aria-label="Spieler"></ul>
    <canvas class="wl-map" width="256" height="256" aria-label="Inselkarte"></canvas>
    <ul class="wl-legend" aria-label="Legende"></ul>
    <button class="wl-btn primary" type="button" data-a="back">Zurück</button>`);
  el.classList.add("wl-panel-scroll");
  const list = el.querySelector<HTMLElement>(".wl-radio")!;
  const cv = el.querySelector<HTMLCanvasElement>(".wl-map")!;
  const legendEl = el.querySelector<HTMLElement>(".wl-legend")!;
  const g = cv.getContext("2d")!;
  const draw = () => {
    if (!el.isConnected) {
      if (radioTimer) clearInterval(radioTimer);
      radioTimer = null;
      return;
    }
    list.innerHTML = Object.values(state.players)
      .map(
        (q) =>
          `<li class="${q.id === meId ? "me" : ""}"><i style="background:${q.color}"></i><b>${escapeHtml(q.name)}</b> · X ${Math.floor(q.x)} · Y ${Math.floor(q.y)}</li>`,
      )
      .join("");
    // wie das Spielbild gedreht: Norden oben (WL-AK-44)
    const W = cv.width;
    const P = (x: number, y: number) => mapPoint(x, y, world.size, W);
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#1f4f8f";
    g.fillRect(0, 0, W, W);
    g.save();
    g.translate(W / 2, W / 2);
    g.rotate(Math.PI / 4);
    g.scale(W / (world.size * Math.SQRT2), W / (world.size * Math.SQRT2));
    g.translate(-world.size / 2, -world.size / 2);
    g.drawImage(islandMap(), 0, 0);
    g.restore();
    g.fillStyle = "#fff";
    g.font = "bold 16px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    // Orte: immer da, noch nicht besuchte blasser (WL-AK-95)
    const pois = mapPois();
    for (const o of pois) {
      g.globalAlpha = o.seen ? 1 : 0.65;
      g.font = o.icon === "✈" ? "bold 18px system-ui" : "18px system-ui";
      g.fillText(o.icon, ...P(o.x + 0.5, o.y + 0.5));
    }
    g.globalAlpha = 1;
    const legend =
      pois.map((o) => `<li class="${o.seen ? "" : "new"}">${o.icon} ${o.name}</li>`).join("") +
      (santaNow() ? `<li>🛷 Weihnachtsmann</li>` : "") +
      (state.santaGift ? `<li>🎁 Geschenk vom Schlitten</li>` : "");
    if (legendEl.innerHTML !== legend) legendEl.innerHTML = legend;
    // übrige Weihnachtsbäume ab 5 gefundenen (WL-AK-75)
    g.font = "11px system-ui";
    for (const t of xmasOnMap(state, me())) g.fillText("🎄", ...P(t.x + 0.5, t.y + 0.5));
    // Route des Weihnachtsmanns, nur auf der Karte (WL-AK-115)
    const sa = santaNow();
    if (sa) {
      g.save();
      g.strokeStyle = "#ff3b3b";
      g.lineWidth = 2;
      g.setLineDash([6, 4]);
      g.beginPath();
      g.moveTo(...P(sa.route.from.x, sa.route.from.y));
      g.lineTo(...P(sa.route.to.x, sa.route.to.y));
      g.stroke();
      g.restore();
      g.font = "16px system-ui";
      g.fillText("🛷", ...P(sa.x, sa.y));
    }
    if (state.santaGift) {
      g.font = "16px system-ui";
      g.fillText("🎁", ...P(state.santaGift.x + 0.5, state.santaGift.y + 0.5));
    }
    g.font = "15px system-ui";
    for (const q of Object.values(state.players)) {
      const [px, py] = P(q.x, q.y);
      g.fillStyle = q.color;
      g.strokeStyle = "#fff";
      g.lineWidth = q.id === meId ? 2.5 : 1.5;
      g.beginPath();
      g.arc(px, py, q.id === meId ? 5 : 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    // Windrose
    g.fillStyle = "rgba(0,0,0,0.45)";
    g.beginPath();
    g.arc(W - 26, 26, 20, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.font = "bold 11px system-ui";
    g.fillText("N", W - 26, 12);
    g.fillText("S", W - 26, 40);
    g.fillText("W", W - 40, 26);
    g.fillText("O", W - 12, 26);
    g.fillStyle = "#e74c3c";
    g.beginPath();
    g.moveTo(W - 26, 18);
    g.lineTo(W - 22, 27);
    g.lineTo(W - 30, 27);
    g.closePath();
    g.fill();
  };
  draw();
  if (radioTimer) clearInterval(radioTimer);
  radioTimer = setInterval(draw, 500);
  el.querySelector('[data-a="back"]')!.addEventListener("click", () => resume());
}

function openMenu() {
  if (screen !== "play") return;
  toggleBuild(false);
  const el = panel(`<h2>Menü</h2>
    <button class="wl-btn primary" type="button" data-a="resume">Weiterspielen</button>
    <button class="wl-btn" type="button" data-a="book">Tierbuch</button>
    <button class="wl-btn" type="button" data-a="kit">🎒 Ausrüstung</button>
    <button class="wl-btn" type="button" data-a="look">👕 Figur gestalten</button>
    <button class="wl-btn" type="button" role="switch" aria-checked="${weatherOn}" data-a="weather">🌦️ Echtes Wetter: ${weatherOn ? "an" : "aus"}</button>
    ${mode === "guest" ? `<button class="wl-btn" type="button" data-a="leave">Welt verlassen</button>` : ""}
    ${mode !== "guest" ? `<button class="wl-btn" type="button" data-a="new">Neue Welt</button>` : ""}
    <button class="wl-btn" type="button" data-a="main">Hauptmenü</button>
    <p><small>Laufen: WASD/Pfeile oder Joystick · Rennen: Umschalt · Aktion: E · Essen: Q · Bauen: B (1 Zelt, 2 Feuer) · Tierbuch: T</small></p>`);
  el.querySelector('[data-a="resume"]')!.addEventListener("click", () => resume());
  el.querySelector('[data-a="book"]')!.addEventListener("click", () => openBook(() => openMenu()));
  el.querySelector('[data-a="kit"]')!.addEventListener("click", () => openKit(() => openMenu()));
  el.querySelector('[data-a="look"]')!.addEventListener("click", () => openEditor(() => resume()));
  el.querySelector('[data-a="weather"]')!.addEventListener("click", () => {
    weatherOn = !weatherOn;
    store.set(WEATHER_KEY, weatherOn ? "an" : "aus");
    openMenu();
  });
  el.querySelector('[data-a="new"]')?.addEventListener("click", () =>
    confirmLeave(() => {
      const make = (set?: WorldSettings) => {
        closeWorld();
        withLoading(() => {
          newWorld();
          if (set) applySettings(world, state, set);
          persist();
          resume();
        });
      };
      if (askSettings()) openWorldSettings(make, () => openMenu());
      else make();
    }),
  );
  el.querySelector('[data-a="leave"]')?.addEventListener("click", () => leaveGuest(null));
  el.querySelector('[data-a="main"]')!.addEventListener("click", () => {
    if (mode === "guest") leaveGuest(null);
    else
      confirmLeave(() => {
        closeWorld();
        persist();
        openStart();
      });
  });
}

/** Gastgeber mit Mitspielern: erst fragen, bevor die Welt für alle endet (WL-AK-61) */
function confirmLeave(go: () => void) {
  const n = mode === "host" ? guests().length : 0;
  if (!n) return go();
  const el = panel(`<h2>Welt verlassen?</h2>
    <p>Wenn du gehst, endet die Welt für ${n === 1 ? "1 Mitspieler" : `${n} Mitspieler`}. Wirklich verlassen?</p>
    <button class="wl-btn" type="button" data-a="stay">Hierbleiben</button>
    <button class="wl-btn primary" type="button" data-a="go">Ja, verlassen</button>`);
  el.querySelector('[data-a="stay"]')!.addEventListener("click", () => openMenu());
  el.querySelector('[data-a="go"]')!.addEventListener("click", go);
}

// --- Mehrspieler über WebSocket (Raum-Server) ----------------------------
const OFFLINE = "Online gerade nicht möglich – spiel einfach allein weiter.";

function connect(
  path: string,
  onMsg: (m: Record<string, unknown>) => void,
  onEnd: (opened: boolean, code: number) => void,
) {
  let opened = false;
  let sock: WebSocket;
  try {
    sock = new WebSocket(RELAY_URL + path);
  } catch {
    onEnd(false, 0);
    return null;
  }
  sock.addEventListener("open", () => (opened = true));
  sock.addEventListener("message", (e) => {
    try {
      onMsg(JSON.parse(String(e.data)) as Record<string, unknown>);
    } catch {
      /* ungültig: ignorieren */
    }
  });
  let ended = false;
  const end = (code: number) => {
    if (ended) return;
    ended = true;
    if (ws === sock) ws = null;
    onEnd(opened, code);
  };
  sock.addEventListener("close", (e) => end(e.code));
  sock.addEventListener("error", () => end(0));
  return sock;
}

function hostSend(to: string | undefined, d: unknown) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ t: "to", to, d }));
}
function guestSend(d: GuestMsg) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(d));
}
const guests = () => Object.keys(state.players).filter((id) => id !== meId);
function dropGuests() {
  for (const id of guests()) delete state.players[id];
}

/** Gastgeber: die eigene Welt ist immer offen (automatisch, sobald man spielt) */
function openWorld() {
  if (!RELAY_URL || mode !== "solo") return;
  mode = "host";
  roomCode = null;
  roomToken = null;
  ws = hostSocket("/host");
}

/** Verbindung des Gastgebers; nach einem Abriss mit Code und Token zurück in denselben Raum */
function hostSocket(path: string) {
  return connect(
    path,
    (m) => {
      if (m.t === "room" && typeof m.code === "string") {
        const back = m.resumed === true;
        if (!back && lost) dropGuests(); // alter Raum ist weg: Gäste auch
        if (lost) toast(back ? "Wieder verbunden – alle sind noch da." : "Wieder online.", 3);
        lost = null;
        roomCode = m.code;
        if (typeof m.token === "string") roomToken = m.token;
        sendMeta();
      } else if (m.t === "from" && typeof m.id === "string") onGuestMsg(m.id, m.d);
      else if (m.t === "peer-leave" && typeof m.id === "string") {
        const p = state.players[m.id];
        if (p && !p.dead) toast(`${p.name} ist gegangen.`);
        delete state.players[m.id];
        sendMeta();
      } else if (m.t === "peer-away" && typeof m.id === "string") {
        const p = state.players[m.id];
        if (p) toast(`${p.name} ist kurz weg …`, 3);
      }
    },
    (opened, code) => {
      if (mode !== "host") return;
      if (code === 4003) {
        // dieselbe Welt ist jetzt in einem anderen Fenster offen
        mode = "solo";
        roomCode = null;
        lost = null;
        dropGuests();
        toast("Deine Welt ist jetzt in einem anderen Fenster offen.", 4);
        return;
      }
      if ((opened || lost) && roomCode && roomToken) {
        startReconnect(roomCode);
        return;
      }
      mode = "solo";
      roomCode = null;
      dropGuests();
      nextOpenTry = now() + 30_000;
      if (opened) toast("Verbindung zum Raum-Server verloren – du spielst allein weiter.", 4);
    },
  );
}

/** Verbindung weg: in Abständen neu versuchen, höchstens die Gnadenfrist lang (WL-AK-60) */
function startReconnect(code: string) {
  if (!lost) {
    lost = { since: now(), nextTry: now() + RECONNECT.firstMs, wait: RECONNECT.firstMs, code };
    toast("Verbindung weg – verbinde neu …", 3);
  } else {
    lost.wait = Math.min(RECONNECT.maxMs, lost.wait * 2);
    lost.nextTry = now() + lost.wait;
  }
}
function reconnectTick() {
  if (!lost || ws) return;
  if (now() - lost.since > RECONNECT.graceMs) {
    const wasGuest = mode === "guest";
    lost = null;
    if (wasGuest) leaveGuest("Die Verbindung zur Welt ist abgerissen.");
    else {
      mode = "solo";
      roomCode = null;
      dropGuests();
      toast("Die Verbindung kam nicht zurück – du spielst allein weiter.", 4);
    }
    return;
  }
  if (now() < lost.nextTry) return;
  lost.nextTry = now() + 60_000; // bis der Versuch endet
  if (mode === "host" && roomToken)
    ws = hostSocket(`/host?resume=${lost.code}&token=${encodeURIComponent(roomToken)}`);
  else if (mode === "guest") ws = guestSocket(lost.code);
}
// eigener Takt (läuft auch, wenn das Bild gerade nicht gezeichnet wird)
setInterval(() => {
  reconnectTick();
  // Hinweis, solange die Verbindung weg ist oder der Gastgeber kurz fehlt
  const away = lost
    ? "Verbindung weg – verbinde neu …"
    : mode === "guest" && hostAway
      ? "Der Gastgeber ist kurz weg … wir warten."
      : "";
  const el = hud("away");
  if (el.textContent !== away) el.textContent = away;
  el.hidden = !away;
}, 250);
// wieder da (App im Vordergrund, Fenster aktiv, Netz zurück): sofort neu versuchen
const retryNow = () => {
  if (lost && !ws) lost.nextTry = 0;
};
window.addEventListener("online", retryNow);
window.addEventListener("focus", retryNow);
document.addEventListener("visibilitychange", () => !document.hidden && retryNow());

/** Name und Spieler für die Liste offener Welten melden */
function sendMeta() {
  if (mode !== "host" || ws?.readyState !== WebSocket.OPEN) return;
  ws.send(
    JSON.stringify({
      t: "meta",
      host: me().name,
      players: Object.values(state.players).map((p) => p.name),
    }),
  );
}

function closeWorld() {
  if (mode !== "host") return;
  mode = "solo";
  roomCode = null;
  lost = null;
  const s = ws;
  ws = null;
  // bewusst gehen: Raum sofort schließen (keine Gnadenfrist)
  if (s?.readyState === WebSocket.OPEN) s.send(JSON.stringify({ t: "bye" }));
  s?.close();
  dropGuests();
}

function onGuestMsg(id: string, d: unknown) {
  const g = parseGuest(d);
  if (!g) return;
  if (g.k === "hello") {
    if (!state.players[id]) {
      if (Object.keys(state.players).length >= 6) return;
      addPlayer(world, state, id, g.name, g.color);
      if (g.look) state.players[id]!.look = g.look;
      toast(`${state.players[id]!.name} ist in deine Welt gekommen!`, 3);
      sendMeta();
    }
    hostSend(id, { v: 1, k: "welcome", seed: world.seed });
    hostSend(id, toSnap(world, state, [state.players[id]!]));
    return;
  }
  const p = state.players[id];
  if (!p) return;
  const say = (text: string | null) => text && hostSend(id, { v: 1, k: "toast", text });
  switch (g.k) {
    case "move":
      if (inside(world, Math.floor(g.x), Math.floor(g.y))) {
        p.x = g.x;
        p.y = g.y;
      }
      p.fx = g.fx;
      p.fy = g.fy;
      p.moving = g.moving;
      p.running = g.running && !p.exhausted;
      if (g.moving) {
        p.sleeping = false;
        p.chop = null;
      }
      break;
    case "look":
      p.look = g.look;
      break;
    case "act":
      say(act(world, state, p));
      break;
    case "eat":
      say(eat(p, g.food));
      break;
    case "build":
      say(build(world, state, p, g.kind));
      break;
    case "chest":
      say(chestMove(world, state, p, g.kind, g.dir));
      break;
    case "rocket":
      say(rocketMove(world, state, p, g.dir, g.n));
      break;
    case "launch":
      say(launchRocket(world, state, p).text);
      break;
    case "ring":
      say(toggleRing(state, p));
      break;
    case "wish":
      say(giveWish(world, state, p));
      break;
    case "tea":
      say(drinkTea(p));
      break;
    case "sweet":
      say(eatSweet(p));
      break;
    case "throw":
      say(throwSnowball(state, p));
      break;
    case "flash":
      say(toggleFlash(p));
      break;
    case "keeper":
      say(callKeeper(world, state, p));
      break;
    case "ebenezer":
      say(talkEbenezer(world, state, p).text);
      break;
    case "sip":
      say(drinkSip(p));
      break;
    case "unhang":
      say(unhang(p));
      break;
    case "basket":
      say(sendBasket(world, state, p, g.kind));
      break;
    case "ghost":
      say(returnRelic(world, state, p));
      break;
    case "give": {
      const r = giveFood(state, p, g.food);
      say(r.text);
      if (r.to) onEvent(r.to);
      break;
    }
  }
}

/** Gast: einer fremden Welt beitreten */
function joinWorld(code: string) {
  if (!RELAY_URL) return;
  stopLobby();
  closeWorld();
  persist();
  mode = "guest";
  gotSnap = false;
  hostAway = false;
  lost = null;
  joinedId = "";
  ws = guestSocket(code);
}
let joinedId = "";

/** Verbindung des Gastes; mit Geräte-Schlüssel, damit man nicht doppelt in der Welt ist */
function guestSocket(code: string) {
  const key = DEVICE_KEY ? `?key=${DEVICE_KEY}` : "";
  return connect(
    `/join/${code}${key}`,
    (m) => {
      if (m.t === "joined" && typeof m.id === "string") {
        if (lost) toast("Wieder verbunden!", 2);
        lost = null;
        joinedId = m.id;
        guestSend({
          v: 1,
          k: "hello",
          name: profile.name || "Wanderer",
          color: profile.color,
          look: profile.look,
        });
      } else if (m.t === "error") {
        leaveGuest(
          lost
            ? "Der Gastgeber hat die Welt verlassen."
            : m.reason === "full"
              ? "Diese Welt ist schon voll (6 Spieler)."
              : "Diesen Raum gibt es nicht – prüf den Code.",
        );
      } else if (m.t === "closed") leaveGuest("Der Gastgeber hat die Welt verlassen.");
      else if (m.t === "replaced") leaveGuest("Du spielst jetzt in einem anderen Fenster weiter.");
      else if (m.t === "host-away") hostAway = true;
      else if (m.t === "host-back") {
        hostAway = false;
        toast("Der Gastgeber ist zurück!", 2);
      } else if (m.t === "msg") {
        const h = parseHost(m.d);
        if (!h) return;
        if (h.k === "welcome") {
          // nach dem Wiederverbinden: gleiche Welt, nichts neu erzeugen
          if (worldReady && world.seed === h.seed && meId === joinedId && state.players[meId])
            return;
          worldReady = false;
          withLoading(() => {
            world = generateWorld(h.seed);
            state = createState(world);
            state.players = {};
            meId = joinedId;
            addPlayer(world, state, meId, profile.name, profile.color);
            bushAt = null;
            minimap = null;
            worldReady = true;
            resume();
          });
        } else if (h.k === "snap" && meId === joinedId && worldReady) {
          applySnap(state, h, meId, !gotSnap, world);
          if (!state.players[meId]) addPlayer(world, state, meId, profile.name, profile.color);
          gotSnap = true;
        } else if (h.k === "toast") toast(h.text, 1.5, h.quiet);
      }
    },
    (opened, closeCode) => {
      if (mode !== "guest") return;
      if (closeCode === 4001) return leaveGuest("Der Gastgeber hat die Welt verlassen.");
      if (closeCode === 4003)
        return leaveGuest("Du spielst jetzt in einem anderen Fenster weiter.");
      if (!opened && !lost) return leaveGuest(OFFLINE);
      startReconnect(code);
    },
  );
}

/** Nächte-Zähler (WL-AK-118) */
const nightsText = (n: number) => (n === 1 ? "1 Nacht" : `${n} Nächte`);
const hardcoreLabel = (n: number) => (n > 0 ? `💀 🌙 ${nightsText(n)}` : "💀 Hardcore");

/** Hardcore (WL-AK-114): „Spiel vorbei“; Gastgeber: Welt endet für alle, Spielstand weg */
function gameOver(dead: { cause: keyof typeof DOOM_DEAD; days: number; nights?: number }) {
  keys.clear();
  if (mode === "guest") {
    // als Gast: die fremde Welt verlassen, zurück in die eigene
    const s = ws;
    mode = "solo";
    lost = null;
    hostAway = false;
    ws = null;
    if (s?.readyState === WebSocket.OPEN) s.send(JSON.stringify({ t: "bye" }));
    s?.close();
    const own = load(store);
    if (own) {
      world = own.world;
      state = own.state;
      meId = own.me;
      bushAt = null;
      checkSeason();
    } else newWorld();
    minimap = null;
  } else {
    // die tote Figur bleibt bis zur neuen Welt; so ein Spielstand lädt nicht (WL-AK-114)
    closeWorld();
    store.set(KEY, "");
    saved = null;
  }
  showGameOver(dead);
}

function showGameOver(dead: { cause: keyof typeof DOOM_DEAD; days: number; nights?: number }) {
  screen = "menu";
  const days = dead.days === 1 ? "1 Tag" : `${dead.days} Tage`;
  const el = panel(`<h2>💀 Spiel vorbei</h2>
    <p role="alert">${DOOM_DEAD[dead.cause]}</p>
    <p>Du hast <b>${days}</b> auf der Insel überlebt.</p>
    <p>🌙 ${nightsText(dead.nights ?? 0)} überlebt</p>
    <button class="wl-btn primary" type="button" data-a="new">🌍 Neue Welt</button>
    <button class="wl-btn" type="button" data-a="main">Hauptmenü</button>`);
  el.classList.add("wl-gameover");
  el.querySelector('[data-a="main"]')!.addEventListener("click", () => openStart());
  el.querySelector('[data-a="new"]')!.addEventListener("click", () => {
    const make = (set?: WorldSettings) =>
      withLoading(() => {
        newWorld();
        if (set) applySettings(world, state, set);
        const p = me();
        p.name = profile.name;
        p.color = profile.color;
        p.look = profile.look;
        p.found = [...new Set([...p.found, ...wardrobe])];
        persist();
        saved = load(store);
        resume();
      });
    if (askSettings()) openWorldSettings(make, () => showGameOver(dead));
    else make();
  });
}

function leaveGuest(reason: string | null) {
  if (mode !== "guest") return;
  mode = "solo";
  lost = null;
  hostAway = false;
  const s = ws;
  ws = null;
  // bewusst gehen: Platz sofort freigeben
  if (s?.readyState === WebSocket.OPEN) s.send(JSON.stringify({ t: "bye" }));
  s?.close();
  const own = load(store);
  if (own) {
    world = own.world;
    state = own.state;
    meId = own.me;
    bushAt = null;
    checkSeason();
  } else newWorld();
  minimap = null;
  if (!reason) return openStart();
  screen = "menu";
  panel(`<h2>Welt verlassen</h2><p role="alert">${reason}</p>
    <button class="wl-btn primary" type="button">Zum Menü</button>`)
    .querySelector("button")!
    .addEventListener("click", () => openStart());
}

function netTick(dt: number) {
  netTimer += dt;
  if (netTimer < 0.1) return;
  netTimer = 0;
  if (mode === "host" && guests().length)
    hostSend(
      undefined,
      toSnap(
        world,
        state,
        guests().map((id) => state.players[id]!),
      ),
    );
  metaTimer += 0.1;
  if (metaTimer >= 10) {
    metaTimer = 0;
    sendMeta();
  }
  if (mode === "guest" && gotSnap) {
    const p = me();
    guestSend({
      v: 1,
      k: "move",
      x: p.x,
      y: p.y,
      fx: p.fx,
      fy: p.fy,
      moving: p.moving,
      running: p.running,
    });
  }
}

// --- Darstellung (Phaser) ----------------------------------------------
let debrisAt: Map<number, number> | null = null;
let debrisWorld: World | null = null;
const debrisIndex = () => {
  if (!debrisAt || debrisWorld !== world) {
    debrisAt = new Map();
    debrisWorld = world;
    world.debris.forEach((d, i) => debrisAt!.set(idx(world, d.x, d.y), i));
  }
  return debrisAt;
};
const bushIndex = () => {
  if (!bushAt) {
    bushAt = new Map();
    world.bushes.forEach((b, i) => bushAt!.set(idx(world, b.x, b.y), i));
  }
  return bushAt;
};
const hAt = (x: number, y: number) => {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  return inside(world, cx, cy) ? world.height[idx(world, cx, cy)]! : 0;
};
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

class WorldScene extends Phaser.Scene {
  ground: Phaser.GameObjects.Image[] = [];
  objects: Phaser.GameObjects.Image[] = [];
  dyn = new Map<string, Phaser.GameObjects.Image>();
  labels = new Map<string, Phaser.GameObjects.Text>();
  burrowBubble: Phaser.GameObjects.Text | null = null;
  ebBubble: Phaser.GameObjects.Text | null = null;
  /** Spuren im Schnee (WL-AK-76) */
  prints!: Phaser.GameObjects.Graphics;
  ghost!: Phaser.GameObjects.Image;
  ghostIcon: Phaser.GameObjects.Text | null = null;
  prevX = new WeakMap<object, number>();

  constructor() {
    super("world");
  }

  /** Spuren im Schnee merken und zeichnen (WL-AK-76) */
  drawPrints(time: number) {
    const g = this.prints;
    g.clear();
    if (!snowy()) {
      if (tracks.prints.length) tracks.clear();
      return;
    }
    const t = time / 1000;
    const onSnow = (x: number, y: number) => {
      const fx = Math.floor(x);
      const fy = Math.floor(y);
      if (!inside(world, fx, fy)) return false;
      const ter = world.terrain[idx(world, fx, fy)];
      return ter === T.GRASS || ter === T.FOREST;
    };
    for (const q of Object.values(state.players))
      if (!q.sleeping && q.landing <= 0) tracks.step(`p:${q.id}`, q.x, q.y, t, onSnow(q.x, q.y));
    state.animals.forEach((a, k) => {
      if (NO_TRACKS.has(a.kind) || hiddenAt(a.kind, state.total)) return;
      tracks.step(`a:${k}`, a.x, a.y, t, onSnow(a.x, a.y));
    });
    tracks.prune(t);
    const p = me();
    for (const pr of tracks.prints) {
      if (Math.abs(pr.x - p.x) > 26 || Math.abs(pr.y - p.y) > 26) continue;
      const alpha = 0.55 * (1 - (t - pr.at) / TRACKS.life);
      if (alpha <= 0) continue;
      // zwei kleine Abdrücke links und rechts der Laufrichtung
      const nx = -pr.dy * 0.12;
      const ny = pr.dx * 0.12;
      g.fillStyle(0x7d8fa6, alpha);
      for (const sgn of [1, -1]) {
        const x = pr.x + nx * sgn;
        const y = pr.y + ny * sgn;
        g.fillRect(Math.round(isoX(x, y)) - 1, Math.round(isoY(x, y, hAt(x, y))), 2, 1);
      }
    }
  }

  create() {
    addTextures(this.textures);
    for (const k of this.textures.getTextureKeys())
      if (k.endsWith("~s")) snowKeys.add(k.slice(0, -2));
    this.prints = this.add.graphics().setDepth(-5e5);
    this.ghost = this.add.image(0, 0, "ghost").setOrigin(0.5, 0).setVisible(false);
    this.cameras.main.setRoundPixels(true);
    this.scale.on("resize", () => this.fitZoom());
    this.fitZoom();
  }

  fitZoom() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setZoom(Math.max(2, Math.min(4, Math.round(Math.min(w, h * 1.2) / 280))));
  }

  pool(list: Phaser.GameObjects.Image[], i: number) {
    let im = list[i];
    if (!im) {
      im = this.add.image(0, 0, "stump");
      list.push(im);
    }
    im.setVisible(true);
    return im;
  }

  sprite(id: string, key: string) {
    let s = this.dyn.get(id);
    if (!s) {
      s = this.add.image(0, 0, key);
      this.dyn.set(id, s);
    }
    if (s.texture.key !== key) s.setTexture(key);
    s.setVisible(true);
    return s;
  }

  override update(time: number, delta: number) {
    tick(Math.min(0.1, delta / 1000));
    const p = me();
    const cam = this.cameras.main;
    const lift = p.landing > 0 ? (p.landing / 3) * 100 : 0;
    cam.centerOn(
      Math.round(isoX(p.x, p.y)),
      Math.round(isoY(p.x, p.y, hAt(p.x, p.y)) - 10 - lift * 0.6),
    );
    const v = cam.worldView;
    const corners = [
      [v.x, v.y],
      [v.right, v.y],
      [v.x, v.bottom + 4 * HS],
      [v.right, v.bottom + 4 * HS],
    ] as const;
    const xs = corners.map(([a, b]) => tileX(a, b));
    const ys = corners.map(([a, b]) => tileY(a, b));
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1);
    const x1 = Math.min(world.size - 1, Math.ceil(Math.max(...xs)) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1);
    const y1 = Math.min(world.size - 1, Math.ceil(Math.max(...ys)) + 1);
    let gi = 0;
    let oi = 0;
    const bushes = bushIndex();
    const shrooms = new Set(state.mushrooms);
    const xmasCells = new Map<number, number>();
    state.xmas?.trees.forEach((t, k) => xmasCells.set(idx(world, t.x, t.y), k));
    const scorched = scorchSet();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const sx = isoX(x, y);
        const i = idx(world, x, y);
        const h = world.height[i]!;
        const sy = isoY(x, y, h);
        if (sx < v.x - 20 || sx > v.right + 20 || sy < v.y - 50 || sy > v.bottom + 10) continue;
        const t = world.terrain[i]!;
        this.pool(this.ground, gi++)
          .setTexture(sk(tileKey(state.bridges[i] ? T.BRIDGE : t, hash(x, y) % 3)))
          .setOrigin(0.5, 0)
          .setPosition(sx, sy)
          .setDepth(-1e6 + (x + y) * 4 + h);
        const cx = isoX(x + 0.5, y + 0.5);
        const cy = isoY(x + 0.5, y + 0.5, h);
        if (scorched.has(i))
          this.pool(this.ground, gi++)
            .setTexture("scorch")
            .setOrigin(0.5, 0)
            .setPosition(sx, sy)
            .setDepth(-1e6 + (x + y) * 4 + h + 1);
        // Felsgipfel: Berge sehen höher aus (WL-AK-51)
        if (t === T.ROCK)
          this.pool(this.objects, oi++)
            .setTexture(sk(`peak${rockPeak(x, y)}`))
            .setOrigin(0.5, 0.86)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        const tree = world.treeAt[i]!;
        if (tree && world.trees[tree - 1]!.fallen && !isStump(state, tree - 1)) {
          // umgeknickter, angekohlter Stamm in der Absturz-Schneise (WL-AK-46)
          this.pool(this.objects, oi++)
            .setTexture(`fallen${hash(x, y) & 1}`)
            .setOrigin(0.5, 0.7)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        } else if (tree) {
          const stump = isStump(state, tree - 1);
          this.pool(this.objects, oi++)
            .setTexture(
              stump
                ? "stump"
                : sk(
                    `${hasApples(world, state, tree - 1) ? "apple" : world.trees[tree - 1]!.palm && !hasCoconuts(world, state, tree - 1) ? "palmeleer" : treeKind(world, tree - 1)}${hash(x, y) & 1}`,
                  ),
            )
            .setOrigin(0.5, stump ? 0.7 : 0.94)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        }
        const db = debrisIndex().get(i);
        if (db !== undefined)
          this.pool(this.objects, oi++)
            .setTexture(`debris${db % 3}`)
            .setOrigin(0.5, 0.7)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        if (x === world.hut.x && y === world.hut.y)
          this.pool(this.objects, oi++)
            .setTexture(sk("hut"))
            .setOrigin(0.5, 0.82)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        // versteckte Hügelhöhle mit Wichtel (WL-AK-64) und Schreibtisch mit Computer (WL-AK-97)
        if (x === world.burrow.x && y === world.burrow.y) {
          this.pool(this.objects, oi++)
            .setTexture(sk("burrow"))
            .setOrigin(0.5, 0.8)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
          this.pool(this.objects, oi++)
            .setTexture(Math.floor(time / 500) % 4 === 0 ? "desk1" : "desk0")
            .setOrigin(0.5, 1)
            .setPosition(cx - 22, cy + 6)
            .setDepth((x + y + 1) * 10 + 1);
          deskShown = true;
        }
        // Leuchtturm, oben schaut der Wärter heraus (WL-AK-93)
        if (world.lighthouse && x === world.lighthouse.x && y === world.lighthouse.y)
          this.pool(this.objects, oi++)
            .setTexture(Math.floor(time / 3000) % 3 === 2 ? "leuchtturm1" : "leuchtturm0")
            .setOrigin(0.5, 0.94)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        // Steinkreis, Burgruine, Wasserfall (WL-AK-80)
        const lm = landmarkAt().get(i);
        if (lm)
          this.pool(this.objects, oi++)
            .setTexture(lm === "fall" ? `fall${Math.floor(time / 140) % 3}` : lm)
            .setOrigin(0.5, lm === "fall" ? 0.15 : lm === "treasure" ? 0.8 : 0.88)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10 + (lm === "fall" ? -5 : 0));
        // Weihnachtsbaum mit Geschenken (WL-AK-75)
        const xt = xmasCells.get(i);
        if (xt !== undefined)
          this.pool(this.objects, oi++)
            .setTexture(
              `xmas${state.xmas!.opened[xt] !== undefined ? 0 : state.xmas!.trees[xt]!.gifts.length}`,
            )
            .setOrigin(0.5, 0.94)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        if (shrooms.has(i))
          this.pool(this.objects, oi++)
            .setTexture("mushroom")
            .setOrigin(0.5, 0.8)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
        const b = bushes.get(i);
        if (b !== undefined)
          this.pool(this.objects, oi++)
            .setTexture(sk(state.berries[b]! > 0 ? "bush" : "bushEmpty"))
            .setOrigin(0.5, 0.85)
            .setPosition(cx, cy)
            .setDepth((x + y + 1) * 10);
      }
    for (let k = gi; k < this.ground.length; k++) this.ground[k]!.setVisible(false);
    for (let k = oi; k < this.objects.length; k++) this.objects[k]!.setVisible(false);

    // Bewegliches: Zelte, Feuer, Figuren, Tiere
    const seen = new Set<string>();
    const place = (id: string, key: string, x: number, y: number, oy = 1) => {
      seen.add(id);
      return this.sprite(id, key)
        .setOrigin(0.5, oy)
        .setPosition(Math.round(isoX(x, y)), Math.round(isoY(x, y, hAt(x, y))))
        .setDepth((x + y) * 10 + 1);
    };
    for (const q of Object.values(state.players)) {
      if (q.tent)
        place(`tent:${q.id}`, addTent(this.textures, q.color), q.tent.x + 0.5, q.tent.y + 0.5, 0.8);
    }
    // Tarp und Hängematte (WL-AK-103): Bäume oben/unten → gespiegelt
    for (const q of Object.values(state.players)) {
      const h = q.hammock;
      if (!h) continue;
      const busy = q.sleeping && Math.hypot(h.x + 0.5 - q.x, h.y + 0.5 - q.y) <= 1.8;
      const yAxis = world.trees[h.a]?.x === h.x;
      place(
        `hammock:${q.id}`,
        addHammock(this.textures, q.color, busy, q.look),
        h.x + 0.5,
        h.y + 0.5,
        0.85,
      ).setFlipX(yAxis);
    }
    for (const l of state.lanterns) place(`lantern:${l.id}`, "lantern", l.x + 0.5, l.y + 0.5, 0.95);
    // Geschenk vom Schlitten (WL-AK-117): schwebt herab, glitzert
    const sg = state.santaGift;
    if (sg) {
      const fall = Math.max(0, 1 - (state.total - sg.at) / SANTA_GIFT.fall);
      const gs = place("santagift", addGiftBox(this.textures), sg.x + 0.5, sg.y + 0.5, 0.9);
      gs.y -= Math.round(fall * SANTA_HEIGHT);
      if (fall > 0) gs.setDepth(1e6);
      const tw = place("santagift:spark", "giftSpark", sg.x + 0.5, sg.y + 0.5, 0.9);
      tw.setPosition(gs.x + Math.round(Math.sin(time / 230) * 5), gs.y - 12)
        .setAlpha(Math.max(0, Math.sin(time / 180)))
        .setDepth(gs.depth + 1);
    }
    for (const m of state.snowmen) {
      const flying = m.hatUntil !== undefined && m.hatUntil > state.total;
      const body = place(
        `snowman:${m.id}`,
        addSnowman(this.textures, m.color, flying),
        m.x + 0.5,
        m.y + 0.5,
        0.92,
      );
      // Mütze fliegt nach einem Schneeball-Treffer kurz hoch (WL-AK-85)
      if (flying) {
        const k = 1 - (m.hatUntil! - state.total) / 1.5;
        const hat = place(`hat:${m.id}`, `hat${m.color}`, m.x + 0.5, m.y + 0.5, 0.5);
        hat
          .setPosition(body.x + Math.sin(k * 6) * 3, body.y - 26 - Math.sin(Math.PI * k) * 18)
          .setAngle(k * 360)
          .setDepth(body.depth + 1);
      }
    }
    // Schneebälle in der Luft mit Schatten, Flocken-Wolken (WL-AK-85)
    for (const b of state.balls) {
      const arc = Math.sin((Math.PI * Math.min(b.dist, 6)) / 6) * 10 + 8;
      place(`bshadow:${b.id}`, "ballShadow", b.x, b.y, 0.5).setDepth((b.x + b.y) * 10);
      const ball = place(`ball:${b.id}`, "snowball", b.x, b.y, 0.5);
      ball.setPosition(ball.x, ball.y - arc).setDepth(1e5);
    }
    for (const f of state.splashes) {
      const k = Math.min(1, (state.total - f.at) / 0.8);
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + f.x;
        const sp = place(`splash:${f.at}:${f.x}:${j}`, "snowball", f.x, f.y, 0.5);
        sp.setPosition(sp.x + Math.cos(a) * 8 * k, sp.y - 6 + Math.sin(a) * 4 * k - 6 * k)
          .setScale(0.6)
          .setAlpha(1 - k)
          .setDepth(1e5);
      }
    }
    this.drawPrints(time);
    const flick = Math.floor(time / 160) % 2;
    for (const f of state.fires)
      place(
        `fire:${f.id}`,
        f.until > state.total ? `fire${flick}` : "ash",
        f.x + 0.5,
        f.y + 0.5,
        0.9,
      );
    // Flugzeugwrack mit Rauchsäule (WL-AK-47)
    const pl = world.plane;
    smokeShown = 0;
    if (Math.abs(pl.x - p.x) < 60 && Math.abs(pl.y - p.y) < 60) {
      if (Math.abs(pl.x - p.x) < 40 && Math.abs(pl.y - p.y) < 40)
        place("wreck", "wreck", pl.x + 0.5, pl.y + 0.5, 0.72).setDepth((pl.x + pl.y + 3) * 10);
      const N = 14;
      for (let k = 0; k < N; k++) {
        const ph = (time / 9000 + k / N) % 1;
        const sp = place(`smoke:${k}`, "smoke", pl.x + 0.5, pl.y + 0.5, 0.5);
        sp.setPosition(sp.x + 6 + ph * 40 + Math.sin(ph * 6 + k) * 4, sp.y - 18 - ph * 190)
          .setScale(0.6 + ph * 2.4)
          .setAlpha((1 - ph) * 0.75)
          .setDepth(1e6 - 10);
        smokeShown++;
      }
    }
    // Fische: ruhige Wasserringe und Bläschen (WL-AK-52), Zyklus 5–7 s
    ripplesShown = 0;
    world.fish.forEach((f, k) => {
      if (Math.abs(f.x - p.x) > 22 || Math.abs(f.y - p.y) > 22) return;
      if (!fishHere(state, k)) return; // Stelle ruht nach einem Fang (WL-AK-54)
      const cycle = 5000 + ((k * 397) % 2000);
      const ph = ((time + k * 1733) % cycle) / cycle;
      const r = place(`ripple:${k}`, "ripple", f.x + 0.5, f.y + 0.5, 0.5);
      r.setScale(0.25 + ph * 0.9)
        .setAlpha(ph < 0.6 ? (1 - ph / 0.6) * 0.8 : 0)
        .setDepth((f.x + f.y) * 10 + 2);
      ripplesShown++;
      for (let b = 0; b < 3; b++) {
        const bp = (ph * 1.6 - b * 0.2) % 1;
        const s = place(`bubble:${k}:${b}`, "bubble", f.x + 0.5, f.y + 0.5, 0.5);
        s.setPosition(s.x + (b - 1) * 4, s.y - bp * 10)
          .setAlpha(bp > 0 && bp < 0.5 ? (1 - bp * 2) * 0.9 : 0)
          .setDepth((f.x + f.y) * 10 + 3);
      }
    });
    for (const q of Object.values(state.players)) {
      if (q.sleeping) continue;
      const s = place(`p:${q.id}`, addPlayerTex(this.textures, q.color, q.look), q.x, q.y);
      if (q.landing > 0) {
        // Fallschirm: schwebt von oben herab
        s.y -= Math.round((q.landing / 3) * 100);
        s.x += Math.round(Math.sin(time / 300) * 3);
        const c = place(`chute:${q.id}`, addChute(this.textures, q.color), q.x, q.y);
        c.setPosition(s.x, s.y - 16).setDepth(s.depth + 1);
      }
      if (q.moving) s.y -= Math.floor(time / 120) % 2;
      // Wichtelring: durchsichtig; schwindelig: kurz wackeln (WL-AK-68)
      s.setAlpha(q.ringOn ? 0.45 : 1);
      // vom Schneeball gepudert: flackert weiß (WL-AK-85)
      if (q.snowyUntil !== undefined && q.snowyUntil > state.total && Math.floor(time / 140) % 2) {
        s.setTint(0xffffff);
        s.tintMode = Phaser.TintModes.FILL;
      } else s.clearTint();
      const dz = q.dizzyAt !== undefined ? state.total - q.dizzyAt : Infinity;
      s.setAngle(dz >= 0 && dz < 2.5 ? Math.sin(time / 60) * 12 * (1 - dz / 2.5) : 0);
      if (q.id === meId) meAlpha = s.alpha;
      if (q.moving || q.chop) s.setFlipX(isoX(q.fx, q.fy) < 0);
      if (q.id !== meId) {
        seen.add(`l:${q.id}`);
        let l = this.labels.get(q.id);
        if (!l) {
          l = this.add.text(0, 0, q.name, {
            fontFamily: "system-ui",
            fontSize: "8px",
            color: "#fff",
          });
          l.setOrigin(0.5, 1).setResolution(4);
          this.labels.set(q.id, l);
        }
        l.setPosition(s.x, s.y - 24)
          .setDepth(1e6)
          .setVisible(true);
      }
    }
    // Hügel-Wichtel grüßt, wenn man nah genug ist (WL-AK-64)
    burrowTalk =
      world.burrow.x >= 0 &&
      Math.hypot(world.burrow.x + 0.5 - p.x, world.burrow.y + 0.5 - p.y) <= BURROW.see;
    if (burrowTalk) {
      if (!this.burrowBubble)
        this.burrowBubble = this.add
          .text(0, 0, "Guten Tag!", {
            fontFamily: "system-ui",
            fontSize: "8px",
            color: "#2b2233",
            backgroundColor: "#fffdf5",
            padding: { x: 3, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setResolution(4);
      const [bx, by] = [world.burrow.x + 0.5, world.burrow.y + 0.5];
      this.burrowBubble
        .setPosition(
          Math.round(isoX(bx, by)) - 6,
          Math.round(isoY(bx, by, hAt(bx, by))) - 28 - (Math.floor(time / 400) % 2),
        )
        .setDepth(1e6)
        .setVisible(true);
    } else this.burrowBubble?.setVisible(false);
    // Regenbogenspur des Einhorns (WL-AK-37), nur in der Nähe der Figur
    for (const [k, until] of Object.entries(state.trail)) {
      const left = until - state.total;
      const i = Number(k);
      const tx = i % world.size;
      const ty = Math.floor(i / world.size);
      if (left <= 0 || Math.abs(tx - p.x) > TRAIL_VIEW || Math.abs(ty - p.y) > TRAIL_VIEW) continue;
      place(`tr:${k}`, "rainbow", tx + 0.5, ty + 0.5, 0.5)
        .setDepth((tx + ty) * 10 - 2)
        .setScale(1.4)
        .setAlpha(Math.min(1, left / 60) * (0.75 + 0.25 * Math.sin(time / 250 + i)));
    }
    state.animals.forEach((a, k) => {
      if (hiddenAt(a.kind, state.total)) return;
      const s = place(`a:${k}`, `animal:${a.kind}`, a.x, a.y);
      if (a.kind === UNICORN) {
        s.setAlpha(0.85 + Math.sin(time / 200) * 0.15);
        const sp = place(`sp:${k}`, "sparkle", a.x + Math.sin(time / 300) * 0.6, a.y - 0.4);
        sp.setAlpha(0.5 + 0.5 * Math.sin(time / 150)).setDepth(s.depth + 1);
      } else s.setAlpha(1);
      // ❤️ über dem neuen Tierfreund (WL-AK-119)
      if (a.friend !== undefined && friendSeen.get(a) !== a.friend) heartUntil.set(a, time + 2000);
      friendSeen.set(a, a.friend);
      const love = a.friend !== undefined ? (heartUntil.get(a) ?? 0) - time : 0;
      if (love > 0)
        place(`hz:${k}`, "heart", a.x, a.y - 0.2 - (1 - love / 2000) * 0.6)
          .setDepth(s.depth + 2)
          .setAlpha(Math.min(1, love / 500));
      const prev = this.prevX.get(a);
      const sx = isoX(a.x, a.y);
      if (prev !== undefined && Math.abs(sx - prev) > 0.01) s.setFlipX(sx < prev);
      this.prevX.set(a, sx);
    });
    // Ebenezer schlendert und murmelt (WL-AK-98)
    const eb = ebenezerAt(world, state);
    ebShown = !!eb;
    if (eb) {
      place(
        "eb",
        eb.moving && Math.floor(time / 260) % 2 ? "ebenezer1" : "ebenezer0",
        eb.x,
        eb.y,
      ).setFlipX(eb.left);
      const near = Math.hypot(eb.x - p.x, eb.y - p.y) < EBENEZER.mumbleSee;
      const now = performance.now();
      if (!near) ebNext = 0;
      else if (ebNext === 0) ebNext = now + 800;
      else if (now >= ebNext) {
        ebSay = MUMBLES[Math.random() < 0.6 ? 0 : 1 + Math.floor(Math.random() * 2)]!;
        ebSayUntil = now + 2200;
        ebNext = now + 8000 + Math.random() * 4000;
      }
      if (near && now < ebSayUntil) {
        if (!this.ebBubble)
          this.ebBubble = this.add
            .text(0, 0, "", {
              fontFamily: "system-ui",
              fontSize: "8px",
              fontStyle: "italic",
              color: "#2b2233",
              backgroundColor: "#f2f2f5",
              padding: { x: 3, y: 2 },
            })
            .setOrigin(0.5, 1)
            .setResolution(4);
        this.ebBubble
          .setText(ebSay)
          .setPosition(
            Math.round(isoX(eb.x, eb.y)),
            Math.round(isoY(eb.x, eb.y, hAt(eb.x, eb.y))) - 30,
          )
          .setDepth(1e6)
          .setVisible(true);
      } else this.ebBubble?.setVisible(false);
    } else this.ebBubble?.setVisible(false);
    // Weihnachtsmann fliegt über allem (WL-AK-115)
    santaShown = null;
    const sa = santaNow();
    if (sa) {
      const gx = Math.round(isoX(sa.x, sa.y));
      const gy = Math.round(isoY(sa.x, sa.y, 0));
      const sdx = isoX(sa.dx, sa.dy);
      const sdy = isoY(sa.dx, sa.dy, 0) - isoY(0, 0, 0);
      const left = sdx < 0;
      const ang = Math.max(-0.45, Math.min(0.45, Math.atan2(sdy, Math.abs(sdx) || 0.001)));
      const rot = left ? -ang : ang;
      seen.add("santaShadow");
      this.sprite("santaShadow", addSantaShadow(this.textures))
        .setOrigin(0.5)
        .setPosition(gx, gy)
        .setAlpha(0.18)
        .setDepth(1e6 - 2);
      const sx = gx;
      const sy = gy - SANTA_HEIGHT + Math.round(Math.sin(time / 400) * 3);
      seen.add("santa");
      const sk = addSanta(this.textures, (Math.floor(time / 180) % 2) as 0 | 1);
      this.sprite("santa", sk)
        .setOrigin(0.5)
        .setPosition(sx, sy)
        .setFlipX(left)
        .setRotation(rot)
        .setDepth(1e6 + 1);
      const nx = (SANTA_TEX.nose.x - SANTA_TEX.w / 2) * (left ? -1 : 1);
      const ny = SANTA_TEX.nose.y - SANTA_TEX.h / 2;
      santaShown = {
        x: sx,
        y: sy,
        nx: sx + nx * Math.cos(rot) - ny * Math.sin(rot),
        ny: sy + nx * Math.sin(rot) + ny * Math.cos(rot),
        img: this.textures.get(sk).getSourceImage() as CanvasImageSource,
        left,
        rot,
      };
      if (screen === "play" && santaHoho !== sa.k && cam.worldView.contains(sx, sy)) {
        santaHoho = sa.k;
        toast(SANTA_HOHO, 3, true);
      }
    }
    for (const [id, s] of this.dyn) if (!seen.has(id)) s.setVisible(false);
    for (const [id, l] of this.labels) if (!seen.has(`l:${id}`)) l.setVisible(false);

    // Bauplatz anzeigen
    if (building && screen === "play") {
      const spot = buildSpot(p);
      const ok =
        canBuildAt(world, state, spot.x, spot.y) || canBridgeAt(world, state, spot.x, spot.y);
      const gx = isoX(spot.x, spot.y);
      const gy = isoY(spot.x, spot.y, hAt(spot.x, spot.y));
      // kräftiger Rahmen, sanft pulsierend, mit 🔨 darüber (WL-AK-83)
      this.ghost
        .setTexture(ok ? "ghost" : "ghostBad")
        .setPosition(gx, gy)
        .setDepth(-1e5)
        .setAlpha(0.75 + 0.25 * Math.sin(time / 220))
        .setVisible(true);
      if (!this.ghostIcon)
        this.ghostIcon = this.add
          .text(0, 0, "🔨", { fontFamily: "system-ui", fontSize: "10px" })
          .setOrigin(0.5, 1)
          .setResolution(4);
      this.ghostIcon
        .setPosition(gx, gy - 2 - Math.abs(Math.sin(time / 300)) * 2)
        .setDepth(1e6)
        .setVisible(true);
      ghostShown = ok ? "ok" : "bad";
    } else {
      this.ghost.setVisible(false);
      this.ghostIcon?.setVisible(false);
      ghostShown = null;
    }

    drawNight(cam, time);
  }
}

/** Dämmerung und Nacht mit Lichtkreisen um Feuer und Figur (WL-AK-08) */
function drawNight(cam: Phaser.Cameras.Scene2D.Camera, time: number) {
  const { dark, dusk } = darkness(state.total);
  const w = Math.ceil(stage.clientWidth / 3);
  const h = Math.ceil(stage.clientHeight / 3);
  if (night.width !== w || night.height !== h) {
    night.width = w;
    night.height = h;
  }
  nightCtx.globalCompositeOperation = "source-over";
  nightCtx.clearRect(0, 0, w, h);
  lastDark = dark;
  const v = cam.worldView;
  const scale = cam.zoom / 3;
  beamShown = false;
  castleGhostShown = false;
  if (dark <= 0.01 && dusk <= 0.01) {
    drawRelics(v, scale, time);
    drawFireworks(v, scale, time, () => {});
    drawWeather(w, h, time, v, scale);
    drawFlakes(w, h, time);
    return;
  }
  nightCtx.fillStyle = `rgba(255,110,40,${dusk * 0.22})`;
  nightCtx.fillRect(0, 0, w, h);
  // dunkle Nacht (WL-AK-86): außerhalb von Licht fast schwarz
  nightCtx.fillStyle = `rgba(6,9,26,${Math.min(0.97, dark * 1.24)})`;
  nightCtx.fillRect(0, 0, w, h);
  nightCtx.globalCompositeOperation = "destination-out";
  const light = (x: number, y: number, r: number) => {
    const sx = (isoX(x, y) - v.x) * scale;
    const sy = (isoY(x, y, hAt(x, y)) - 8 - v.y) * scale;
    const rr = r * 16 * scale;
    const g = nightCtx.createRadialGradient(sx, sy, rr * 0.15, sx, sy, rr);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    nightCtx.fillStyle = g;
    nightCtx.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
  };
  for (const f of state.fires)
    if (f.until > state.total) light(f.x + 0.5, f.y + 0.5, 6 + Math.sin(time / 90) * 0.3);
  for (const q of Object.values(state.players)) {
    if (q.sleeping) continue;
    const hand = q.handLanternUntil !== null && q.handLanternUntil > state.total;
    light(q.x, q.y, hand ? 4 : 2.5);
    if (q.flashOn) flashCone(q, v, scale);
  }
  // die Brandstelle glimmt nachts (WL-AK-47)
  light(world.plane.x + 0.5, world.plane.y + 0.5, 2.2 + Math.sin(time / 140) * 0.25);
  // der Bildschirm des Wichtel-Computers schimmert (WL-AK-97), erst wenn die Höhle bekannt ist
  if (world.burrow.x >= 0 && me0Seen())
    light(world.burrow.x + 0.1, world.burrow.y + 0.9, 1.1 + Math.sin(time / 300) * 0.1);
  {
    const ex = (isoX(world.plane.x + 0.5, world.plane.y + 0.5) - v.x) * scale;
    const ey =
      (isoY(world.plane.x + 0.5, world.plane.y + 0.5, hAt(world.plane.x, world.plane.y)) - v.y) *
      scale;
    const rr = 2.6 * 16 * scale;
    nightCtx.globalCompositeOperation = "source-over";
    const og = nightCtx.createRadialGradient(ex, ey, 0, ex, ey, rr);
    og.addColorStop(0, `rgba(255,120,30,${0.28 * dark + 0.06 * Math.sin(time / 120)})`);
    og.addColorStop(1, "rgba(255,120,30,0)");
    nightCtx.fillStyle = og;
    nightCtx.fillRect(ex - rr, ey - rr, rr * 2, rr * 2);
  }
  // die Regenbogenspur leuchtet auch nachts (WL-AK-37)
  nightCtx.globalCompositeOperation = "destination-out";
  const me0 = state.players[meId];
  if (me0)
    for (const [k, until] of Object.entries(state.trail)) {
      const i = Number(k);
      const tx = i % world.size;
      const ty = Math.floor(i / world.size);
      if (
        until > state.total &&
        Math.abs(tx - me0.x) <= TRAIL_VIEW &&
        Math.abs(ty - me0.y) <= TRAIL_VIEW
      )
        light(tx + 0.5, ty + 0.5, 0.9);
    }
  // Laternen leuchten (WL-AK-71)
  nightCtx.globalCompositeOperation = "destination-out";
  for (const l of state.lanterns) light(l.x + 0.5, l.y + 0.5, LANTERN.light);
  if (state.santaGift) light(state.santaGift.x + 0.5, state.santaGift.y + 0.5, 1.4);
  // Weihnachtsmann sichtbar, Rudolphs Nase leuchtet rot (WL-AK-115)
  if (santaShown) {
    const glow = (x: number, y: number, r: number, color: string) => {
      const sx = (x - v.x) * scale;
      const sy = (y - v.y) * scale;
      const rr = r * scale;
      const g = nightCtx.createRadialGradient(sx, sy, rr * 0.1, sx, sy, rr);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      nightCtx.fillStyle = g;
      nightCtx.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    };
    // nachts über der Dunkelheit gezeichnet, nur etwas abgedunkelt
    nightCtx.globalCompositeOperation = "source-over";
    nightCtx.save();
    nightCtx.imageSmoothingEnabled = false;
    nightCtx.translate((santaShown.x - v.x) * scale, (santaShown.y - v.y) * scale);
    nightCtx.rotate(santaShown.rot);
    nightCtx.scale((santaShown.left ? -1 : 1) * scale, scale);
    nightCtx.filter = `brightness(${1 - 0.45 * dark})`;
    nightCtx.drawImage(santaShown.img, -SANTA_TEX.w / 2, -SANTA_TEX.h / 2);
    nightCtx.restore();
    const pulse = 0.6 + Math.sin(time / 160) * 0.2;
    glow(santaShown.nx, santaShown.ny, 14, `rgba(255,40,40,${pulse * Math.max(dark, dusk)})`);
    nightCtx.globalCompositeOperation = "destination-out";
  }
  drawFireflies(v, scale, time, light);
  drawXmasLights(v, scale, time, light);
  drawStoneGlow(v, scale, time);
  drawBeam(v, scale);
  drawCastleGhost(v, scale, time, light);
  drawRelics(v, scale, time);
  drawFireworks(v, scale, time, (x, y, r) => {
    nightCtx.globalCompositeOperation = "destination-out";
    light(x, y, r);
  });
  drawWeather(w, h, time, v, scale);
  drawFlakes(w, h, time);
}

/**
 * Regen und Wolken über dem Bild (WL-AK-81): Regen = schräge Tropfen und etwas dunkler,
 * Wolken = langsam ziehende Schatten und etwas grauer. Nur Aussehen.
 */
function drawWeather(w: number, h: number, time: number, v: Phaser.Geom.Rectangle, scale: number) {
  const k = weather();
  drops = 0;
  ripples = 0;
  if (k !== "regen" && k !== "wolken") return;
  const t = time / 1000;
  nightCtx.globalCompositeOperation = "source-over";
  nightCtx.fillStyle = k === "regen" ? "rgba(30,40,62,0.2)" : "rgba(70,72,84,0.12)";
  nightCtx.fillRect(0, 0, w, h);
  if (k === "wolken" || k === "regen") {
    // große, weiche Wolkenschatten, die langsam übers Bild ziehen
    for (let c = 0; c < 3; c++) {
      const r = Math.max(w, h) * (0.35 + c * 0.08);
      const x = ((c * w * 0.45 + t * (3 + c)) % (w + 2 * r)) - r;
      const y = h * (0.2 + c * 0.3);
      const g = nightCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
      g.addColorStop(0, "rgba(20,24,36,0.16)");
      g.addColorStop(1, "rgba(20,24,36,0)");
      nightCtx.fillStyle = g;
      nightCtx.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  if (k !== "regen") return;
  const n = Math.round((w * h) / 450);
  nightCtx.strokeStyle = "rgba(190,215,240,0.55)";
  nightCtx.lineWidth = 1;
  nightCtx.beginPath();
  for (let i = 0; i < n; i++) {
    const speed = 70 + (i % 4) * 12;
    const x = ((((i * 61.7 + t * 18) % (w + 10)) + w + 10) % (w + 10)) - 5;
    const y = ((i * 37.3 + t * speed) % (h + 8)) - 4;
    nightCtx.moveTo(x, y);
    nightCtx.lineTo(x - 1.5, y + 4);
  }
  nightCtx.stroke();
  drops = n;
  drawRipples(v, scale, t);
}
let drops = 0;
let ripples = 0;

/** Regen-Ringe auf Flüssen und Seen rund um die eigene Figur (WL-AK-81) */
function drawRipples(v: Phaser.Geom.Rectangle, scale: number, t: number) {
  const me0 = state.players[meId];
  if (!me0) return;
  nightCtx.strokeStyle = "rgba(210,230,250,0.6)";
  nightCtx.lineWidth = 1;
  nightCtx.beginPath();
  for (let i = 0; i < 90; i++) {
    // jeder Ring springt zu einem neuen Feld, sobald er ausgelaufen ist
    const life = t * 0.9 + i * 0.137;
    const cycle = Math.floor(life);
    const ph = life - cycle;
    const seed = Math.sin(i * 12.9898 + cycle * 78.233) * 43758.5453;
    const r1 = seed - Math.floor(seed);
    const r2 = (seed * 7.13) % 1;
    const x = Math.floor(me0.x) - 12 + Math.floor(r1 * 25);
    const y = Math.floor(me0.y) - 12 + Math.floor(Math.abs(r2) * 25);
    if (x < 0 || y < 0 || x >= world.size || y >= world.size) continue;
    if (world.terrain[idx(world, x, y)] !== T.WATER) continue;
    const gx = (isoX(x + r1, y + Math.abs(r2)) - v.x) * scale;
    const gy = (isoY(x + r1, y + Math.abs(r2), hAt(x, y)) - v.y) * scale;
    const rad = (1 + ph * 6) * scale * 3;
    nightCtx.moveTo(gx + rad, gy);
    nightCtx.ellipse(gx, gy, rad, rad * 0.5, 0, 0, Math.PI * 2);
    ripples++;
  }
  nightCtx.globalAlpha = 0.7;
  nightCtx.stroke();
  nightCtx.globalAlpha = 1;
}

/** Lichtkegel der Taschenlampe in Blickrichtung (WL-AK-79/86) */
function flashCone(
  q: { x: number; y: number; fx: number; fy: number },
  v: Phaser.Geom.Rectangle,
  scale: number,
) {
  const S = (x: number, y: number): [number, number] => [
    (isoX(x, y) - v.x) * scale,
    (isoY(x, y, hAt(x, y)) - 8 - v.y) * scale,
  ];
  const a = Math.atan2(q.fy, q.fx);
  const half = (25 * Math.PI) / 180;
  const [cx, cy] = S(q.x, q.y);
  const pts: [number, number][] = [[cx, cy]];
  for (let k = 0; k <= 8; k++) {
    const b = a - half + (2 * half * k) / 8;
    pts.push(S(q.x + Math.cos(b) * 7, q.y + Math.sin(b) * 7));
  }
  const rr = Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const g = nightCtx.createRadialGradient(cx, cy, rr * 0.1, cx, cy, rr);
  g.addColorStop(0, "rgba(0,0,0,0.95)");
  g.addColorStop(0.75, "rgba(0,0,0,0.75)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  nightCtx.globalCompositeOperation = "destination-out";
  nightCtx.fillStyle = g;
  nightCtx.beginPath();
  nightCtx.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) nightCtx.lineTo(x, y);
  nightCtx.closePath();
  nightCtx.fill();
}

/** Lichterketten an den Weihnachtsbäumen (WL-AK-75) */
function drawXmasLights(
  v: Phaser.Geom.Rectangle,
  scale: number,
  time: number,
  light: (x: number, y: number, r: number) => void,
) {
  const p = state.players[meId];
  if (!state.xmas || !p) return;
  const cols = ["#ff5d5d", "#ffd84a", "#5dc8ff", "#7dff8a", "#ff8af0"];
  for (const t of state.xmas.trees) {
    if (Math.abs(t.x - p.x) > 24 || Math.abs(t.y - p.y) > 24) continue;
    nightCtx.globalCompositeOperation = "destination-out";
    light(t.x + 0.5, t.y + 0.5, 1.6);
    nightCtx.globalCompositeOperation = "source-over";
    const bx = (isoX(t.x + 0.5, t.y + 0.5) - v.x) * scale;
    const by = (isoY(t.x + 0.5, t.y + 0.5, hAt(t.x, t.y)) - v.y) * scale;
    for (let k = 0; k < 9; k++) {
      const fy = 8 + k * 3.3;
      const fx = Math.sin(k * 2.4) * (2 + k * 1.2);
      const on = Math.sin(time / 300 + k * 1.9 + t.x) > -0.2;
      if (!on) continue;
      nightCtx.fillStyle = cols[k % cols.length]!;
      nightCtx.fillRect(Math.round(bx + fx * scale), Math.round(by - (44 - fy) * scale), 1, 1);
    }
    nightCtx.fillStyle = "#fff6c8";
    nightCtx.fillRect(Math.round(bx), Math.round(by - 42 * scale), 1, 1);
  }
}

/** Schneeflocken über dem Bild, ruhig und wenige (WL-AK-76) */
function drawFlakes(w: number, h: number, time: number) {
  if (!snowy()) {
    flakes = 0;
    return;
  }
  nightCtx.globalCompositeOperation = "source-over";
  const t = time / 1000;
  const n = Math.round((w * h) / 900);
  for (let k = 0; k < n; k++) {
    const speed = 6 + (k % 5) * 2;
    const x = (((k * 97.3 + Math.sin(t * 0.6 + k) * 6) % w) + w) % w;
    const y = ((k * 53.7 + t * speed) % (h + 4)) - 2;
    nightCtx.globalAlpha = 0.55 + (k % 3) * 0.15;
    nightCtx.fillStyle = "#ffffff";
    nightCtx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  nightCtx.globalAlpha = 1;
  flakes = n;
}
let flakes = 0;
const TRAIL_VIEW = 24;
let lastDark = 0;
// --- Statusring um den Joystick (WL-AK-84) ---------------------------------------------
/** fünf Teile à 72° (WL-AK-102): Hunger, Durst, Müdigkeit, Fitness, Wärme */
const RING_SPAN = 72;
const RING_PARTS = [
  { k: "hunger", emoji: "🍗", color: "#7bd35a", from: -90 },
  { k: "thirst", emoji: "💧", color: "#4fc3f7", from: -90 + RING_SPAN },
  { k: "rest", emoji: "😴", color: "#7fb3ff", from: -90 + 2 * RING_SPAN },
  { k: "fitness", emoji: "💪", color: "#f6c344", from: -90 + 3 * RING_SPAN },
  { k: "warmth", emoji: "🔥", color: "#ff9f43", from: -90 + 4 * RING_SPAN },
] as const;
const RING_R = 68;
/** Füllung je Viertel 0–1 (Test-Hook), null = nicht gezeigt */
let ringInfo: Record<string, { fill: number; low: boolean } | null> = {};
let ringKey = "";
const arc = (from: number, frac: number) => {
  const a0 = ((from + 3) * Math.PI) / 180;
  const a1 = ((from + 3 + (RING_SPAN - 6) * frac) * Math.PI) / 180;
  const p = (a: number) =>
    `${(Math.cos(a) * RING_R).toFixed(1)} ${(Math.sin(a) * RING_R).toFixed(1)}`;
  return `M ${p(a0)} A ${RING_R} ${RING_R} 0 0 1 ${p(a1)}`;
};
function drawRings(p: { needs: Needs }) {
  const svg = layer.querySelector<SVGSVGElement>(".wl-rings")!;
  const warm = !$('[data-n="warmth"]').hidden;
  const info: typeof ringInfo = {};
  let html = "";
  for (const r of RING_PARTS) {
    if (r.k === "warmth" && !warm) {
      info[r.k] = null;
      continue;
    }
    const v = Math.max(0, Math.min(100, p.needs[r.k]));
    const fill = Math.round(v) / 100;
    const low = v < 25;
    info[r.k] = { fill, low };
    const mid = ((r.from + RING_SPAN / 2) * Math.PI) / 180;
    html +=
      `<path class="bg" d="${arc(r.from, 1)}" />` +
      (fill > 0.005
        ? `<path class="fg${low ? " low" : ""}" data-k="${r.k}" stroke="${low ? "#ff5b5b" : r.color}" d="${arc(r.from, fill)}" />`
        : "") +
      `<text x="${(Math.cos(mid) * 80).toFixed(1)}" y="${(Math.sin(mid) * 80 + 4).toFixed(1)}">${r.emoji}</text>`;
  }
  ringInfo = info;
  if (html !== ringKey) {
    ringKey = html;
    svg.innerHTML = html;
  }
}

/** Feld → Bild für Steine, Mauern, Turm, Schatztruhe und Wasserfälle (WL-AK-80) */
let landmarkMap: Map<number, string> | null = null;
let landmarkWorld: World | null = null;
function landmarkAt(): Map<number, string> {
  if (landmarkMap && landmarkWorld === world) return landmarkMap;
  const m = new Map<number, string>();
  for (const [x, y] of world.stoneCircle?.stones ?? []) m.set(idx(world, x, y), "stone");
  const c = world.castle;
  if (c) {
    for (const [x, y] of c.walls) m.set(idx(world, x, y), "castleWall");
    for (const [x, y] of c.tower) m.set(idx(world, x, y), "castleTower");
    m.set(idx(world, c.chest.x, c.chest.y), "treasure");
  }
  for (const f of world.waterfalls) m.set(idx(world, f.x, f.y), "fall");
  landmarkMap = m;
  landmarkWorld = world;
  return m;
}

/** Lichtstrahl des Leuchtturms (WL-AK-93) */
let beamShown = false;
function drawBeam(v: Phaser.Geom.Rectangle, scale: number) {
  const lh = world.lighthouse;
  const p = state.players[meId];
  if (!lh || !p || !beamOn(world, state.total)) return;
  if (Math.abs(lh.x - p.x) > 40 || Math.abs(lh.y - p.y) > 40) return;
  const S = (x: number, y: number, up = 8): [number, number] => [
    (isoX(x, y) - v.x) * scale,
    (isoY(x, y, hAt(lh.x, lh.y)) - up - v.y) * scale,
  ];
  const a = beamAngle(state.total);
  const [cx, cy] = S(lh.x + 0.5, lh.y + 0.5, 44);
  const pts: [number, number][] = [];
  for (let k = 0; k <= 6; k++) {
    const b = a - LIGHTHOUSE.beamHalf + (2 * LIGHTHOUSE.beamHalf * k) / 6;
    pts.push(
      S(
        lh.x + 0.5 + Math.cos(b) * LIGHTHOUSE.beamLen,
        lh.y + 0.5 + Math.sin(b) * LIGHTHOUSE.beamLen,
      ),
    );
  }
  const rr = Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const fill = (comp: GlobalCompositeOperation, c0: string, c1: string) => {
    const g = nightCtx.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    nightCtx.globalCompositeOperation = comp;
    nightCtx.fillStyle = g;
    nightCtx.beginPath();
    nightCtx.moveTo(cx, cy);
    for (const [x, y] of pts) nightCtx.lineTo(x, y);
    nightCtx.closePath();
    nightCtx.fill();
  };
  fill("destination-out", "rgba(0,0,0,0.9)", "rgba(0,0,0,0)");
  fill("source-over", "rgba(255,240,170,0.22)", "rgba(255,240,170,0)");
  // die Lampe oben glüht
  const g = nightCtx.createRadialGradient(cx, cy, 0, cx, cy, 6 * scale);
  g.addColorStop(0, "rgba(255,245,190,0.9)");
  g.addColorStop(1, "rgba(255,245,190,0)");
  nightCtx.fillStyle = g;
  nightCtx.fillRect(cx - 6 * scale, cy - 6 * scale, 12 * scale, 12 * scale);
  beamShown = true;
}

/** Schlossgespenst schwebt nachts durch den Hof; glücklich mit Krone und Laternen (WL-AK-94) */
let castleGhostShown = false;
function drawCastleGhost(
  v: Phaser.Geom.Rectangle,
  scale: number,
  time: number,
  light: (x: number, y: number, r: number) => void,
) {
  const c = world.castle;
  const p = state.players[meId];
  if (!c || !p || Math.abs(c.chest.x - p.x) > 30 || Math.abs(c.chest.y - p.y) > 30) return;
  const happy = ghostHappy(state);
  if (happy && lastDark > 0.05) {
    // Laternen auf den Mauern
    const spots = [...c.tower.slice(0, 1), ...c.walls.filter((_, k) => k % 4 === 0)];
    for (const [x, y] of spots) {
      nightCtx.globalCompositeOperation = "destination-out";
      light(x + 0.5, y + 0.5, 1.8);
      const lx = (isoX(x + 0.5, y + 0.5) - v.x) * scale;
      const ly = (isoY(x + 0.5, y + 0.5, hAt(x, y)) - 26 - v.y) * scale;
      const rr = 5 * scale;
      const g = nightCtx.createRadialGradient(lx, ly, 0, lx, ly, rr);
      g.addColorStop(0, "rgba(255,210,110,0.85)");
      g.addColorStop(1, "rgba(255,210,110,0)");
      nightCtx.globalCompositeOperation = "source-over";
      nightCtx.fillStyle = g;
      nightCtx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
    }
  }
  const at = ghostAt(world, state);
  if (!at) return;
  nightCtx.globalCompositeOperation = "destination-out";
  light(at.x, at.y, 1.6);
  const bob = Math.sin(time / 400) * 2;
  const gx = (isoX(at.x, at.y) - v.x) * scale;
  const gy = (isoY(at.x, at.y, hAt(Math.floor(at.x), Math.floor(at.y))) - 22 + bob - v.y) * scale;
  const r = 6 * scale;
  nightCtx.globalCompositeOperation = "source-over";
  const glow = nightCtx.createRadialGradient(gx, gy, 0, gx, gy, r * 2.4);
  glow.addColorStop(0, happy ? "rgba(255,225,120,0.45)" : "rgba(210,230,255,0.4)");
  glow.addColorStop(1, "rgba(210,230,255,0)");
  nightCtx.fillStyle = glow;
  nightCtx.fillRect(gx - r * 2.4, gy - r * 2.4, r * 4.8, r * 4.8);
  // Körper: runder Kopf, welliger Saum
  nightCtx.fillStyle = "rgba(245,248,255,0.82)";
  nightCtx.beginPath();
  nightCtx.arc(gx, gy, r, Math.PI, 0);
  nightCtx.lineTo(gx + r, gy + r * 1.3);
  for (let k = 0; k < 4; k++) {
    const x0 = gx + r - (k + 0.5) * (r / 2);
    const wave = Math.sin(time / 180 + k) * r * 0.15;
    nightCtx.quadraticCurveTo(x0, gy + r * 0.9 + wave, x0 - r / 4, gy + r * 1.3);
  }
  nightCtx.closePath();
  nightCtx.fill();
  nightCtx.fillStyle = "#1b2240";
  nightCtx.fillRect(gx - r * 0.45, gy - r * 0.25, Math.max(1, r * 0.25), Math.max(1, r * 0.35));
  nightCtx.fillRect(gx + r * 0.2, gy - r * 0.25, Math.max(1, r * 0.25), Math.max(1, r * 0.35));
  if (happy) {
    nightCtx.fillStyle = "#ffd84a";
    nightCtx.beginPath();
    nightCtx.moveTo(gx - r * 0.6, gy - r * 0.8);
    nightCtx.lineTo(gx - r * 0.6, gy - r * 1.5);
    nightCtx.lineTo(gx - r * 0.3, gy - r * 1.1);
    nightCtx.lineTo(gx, gy - r * 1.6);
    nightCtx.lineTo(gx + r * 0.3, gy - r * 1.1);
    nightCtx.lineTo(gx + r * 0.6, gy - r * 1.5);
    nightCtx.lineTo(gx + r * 0.6, gy - r * 0.8);
    nightCtx.closePath();
    nightCtx.fill();
  }
  castleGhostShown = true;
}

/** Verlorene Sachen glitzern, erst aus 4 Feldern Nähe (WL-AK-94) */
let relicGlints = 0;
function drawRelics(v: Phaser.Geom.Rectangle, scale: number, time: number) {
  relicGlints = 0;
  const p = state.players[meId];
  if (!p) return;
  nightCtx.globalCompositeOperation = "source-over";
  for (const k of relicsOnGround(world, state)) {
    const r = world.relics[k]!;
    if (Math.hypot(r.x + 0.5 - p.x, r.y + 0.5 - p.y) > GHOST.itemSee) continue;
    const sx = (isoX(r.x + 0.5, r.y + 0.5) - v.x) * scale;
    const sy = (isoY(r.x + 0.5, r.y + 0.5, hAt(r.x, r.y)) - 3 - v.y) * scale;
    const a = 0.45 + 0.55 * Math.abs(Math.sin(time / 300 + k * 1.3));
    const len = (2 + 2 * a) * scale;
    nightCtx.globalAlpha = a;
    nightCtx.fillStyle = "#fff6c2";
    nightCtx.fillRect(sx - len, sy - 0.5, len * 2, 1);
    nightCtx.fillRect(sx - 0.5, sy - len, 1, len * 2);
    nightCtx.fillStyle = "#ffffff";
    nightCtx.fillRect(sx - 1, sy - 1, 2, 2);
    relicGlints++;
  }
  nightCtx.globalAlpha = 1;
}

/** Steinkreis leuchtet nachts leise blau (WL-AK-80) */
function drawStoneGlow(v: Phaser.Geom.Rectangle, scale: number, time: number) {
  const sc = world.stoneCircle;
  const p = state.players[meId];
  if (!sc || !p || Math.abs(sc.x - p.x) > 26 || Math.abs(sc.y - p.y) > 26) return;
  nightCtx.globalCompositeOperation = "source-over";
  for (const [x, y] of sc.stones) {
    const sx = (isoX(x + 0.5, y + 0.5) - v.x) * scale;
    const sy = (isoY(x + 0.5, y + 0.5, hAt(x, y)) - 12 - v.y) * scale;
    const rr = 6 * scale;
    const g = nightCtx.createRadialGradient(sx, sy, 0, sx, sy, rr);
    g.addColorStop(0, `rgba(120,180,255,${0.35 + 0.15 * Math.sin(time / 600 + x)})`);
    g.addColorStop(1, "rgba(120,180,255,0)");
    nightCtx.fillStyle = g;
    nightCtx.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
  }
}

/** Glühwürmchen-Schwärme und Laternen-Schimmer (WL-AK-71) */
function drawFireflies(
  v: Phaser.Geom.Rectangle,
  scale: number,
  time: number,
  light: (x: number, y: number, r: number) => void,
) {
  if (!fireflyTime(state.total)) return;
  const me0 = state.players[meId];
  if (!me0) return;
  const t = time / 1000;
  const dots: [number, number, number][] = [];
  world.fireflies.forEach((f, k) => {
    if (Math.abs(f.x - me0.x) > 22 || Math.abs(f.y - me0.y) > 22) return;
    const n = swarmLeft(state, k);
    if (n <= 0) return;
    nightCtx.globalCompositeOperation = "destination-out";
    light(f.x + 0.5, f.y + 0.5, 1.2);
    const gx = (isoX(f.x + 0.5, f.y + 0.5) - v.x) * scale;
    const gy = (isoY(f.x + 0.5, f.y + 0.5, hAt(f.x, f.y)) - 12 - v.y) * scale;
    for (let j = 0; j < n; j++) {
      const ph = k * 1.7 + j * 2.1;
      const x = gx + Math.sin(t * 0.9 + ph) * 9 * scale + Math.sin(t * 2.3 + ph * 3) * 2 * scale;
      const y =
        gy + Math.cos(t * 0.7 + ph * 1.3) * 5 * scale - Math.abs(Math.sin(t + ph)) * 6 * scale;
      dots.push([x, y, 0.55 + 0.45 * Math.sin(t * 4 + ph * 5)]);
    }
  });
  // Laternen: kleine schwebende Punkte im Glas
  nightCtx.globalCompositeOperation = "source-over";
  for (const [x, y, a] of dots) {
    nightCtx.globalAlpha = a * 0.35;
    nightCtx.fillStyle = "#d8f25c";
    nightCtx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    nightCtx.globalAlpha = a;
    nightCtx.fillStyle = "#f4ffb0";
    nightCtx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  for (const l of state.lanterns) {
    if (Math.abs(l.x - me0.x) > 24 || Math.abs(l.y - me0.y) > 24) continue;
    const lx = (isoX(l.x + 0.5, l.y + 0.5) - v.x) * scale;
    const ly = (isoY(l.x + 0.5, l.y + 0.5, hAt(l.x, l.y)) - 17 - v.y) * scale;
    const rr = 7 * scale;
    const g = nightCtx.createRadialGradient(lx, ly, 0, lx, ly, rr);
    g.addColorStop(0, "rgba(230,255,140,0.55)");
    g.addColorStop(1, "rgba(230,255,140,0)");
    nightCtx.globalAlpha = 1;
    nightCtx.fillStyle = g;
    nightCtx.fillRect(lx - rr, ly - rr, rr * 2, rr * 2);
  }
  nightCtx.globalAlpha = 1;
  fireflyDots = dots.length;
}
let fireflyDots = 0;

/** Partikel im letzten Bild (Test-Hook, WL-AK-67) */
let fireworkParticles = 0;
const fireworkCache = new Map<number, Particle[]>();

/** Feuerwerk auf die Nacht-Ebene malen: leuchtet über der Dunkelheit (WL-AK-66) */
function drawFireworks(
  v: Phaser.Geom.Rectangle,
  scale: number,
  time: number,
  light: (x: number, y: number, r: number) => void,
) {
  let shown = 0;
  const alive = new Set<number>();
  for (const f of state.fireworks) {
    alive.add(f.id);
    const t = state.total - f.at;
    if (t < 0 || t >= FIREWORK.rise + FIREWORK.burst) continue;
    const gx = (isoX(f.x, f.y) - v.x) * scale;
    const gy = (isoY(f.x, f.y, hAt(f.x, f.y)) - 10 - v.y) * scale;
    const top = gy - FIREWORK.height * scale;
    nightCtx.globalCompositeOperation = "source-over";
    if (t < FIREWORK.rise) {
      // Rakete mit Funkenschweif steigt auf
      const k = t / FIREWORK.rise;
      const e = 1 - (1 - k) ** 2;
      const y = gy + (top - gy) * e;
      const wob = Math.sin(t * 9 + f.id) * 0.6;
      for (let j = 0; j < 7; j++) {
        nightCtx.fillStyle = j === 0 ? "#ffffff" : `rgba(255,${200 - j * 18},80,${0.9 - j * 0.12})`;
        nightCtx.fillRect(Math.round(gx + wob * (j / 3)), Math.round(y + j * 1.6 * scale), 1, 1);
      }
      shown++;
      continue;
    }
    const u = t - FIREWORK.rise;
    if (u < 0.5) {
      light(f.x, f.y, 6 * (1 - u / 0.5) + 1);
      nightCtx.globalCompositeOperation = "source-over";
      // kurzer Lichtschein am Himmel
      const rr = FIREWORK.radius * 1.6 * scale;
      const gl = nightCtx.createRadialGradient(gx, top, 0, gx, top, rr);
      gl.addColorStop(0, `rgba(255,240,200,${0.35 * (1 - u / 0.5)})`);
      gl.addColorStop(1, "rgba(255,240,200,0)");
      nightCtx.fillStyle = gl;
      nightCtx.fillRect(gx - rr, top - rr, rr * 2, rr * 2);
    }
    let parts = fireworkCache.get(f.id);
    if (!parts) fireworkCache.set(f.id, (parts = particlesFor(f.style, f.seed)));
    nightCtx.globalCompositeOperation = "source-over";
    parts.forEach((p, i) => {
      if (shown >= FIREWORK.maxParticles) return;
      const q = particleAt(p, u);
      const tw = 0.65 + 0.35 * Math.sin(time / 60 + i * 1.7);
      const a = q.alpha * (u > 1 ? tw : 1);
      if (a <= 0.02) return;
      const px = Math.round(gx + q.x * scale);
      const py = Math.round(top + q.y * scale);
      nightCtx.fillStyle = p.color;
      // Leuchtrand, dann heller Kern
      nightCtx.globalAlpha = a * 0.3;
      nightCtx.fillRect(px - 1, py - 1, 3, 3);
      nightCtx.globalAlpha = a;
      nightCtx.fillRect(px, py, u < 1.5 ? 2 : 1, u < 1.5 ? 2 : 1);
      // kleiner Schweif nach innen
      if (u < 1.2) {
        nightCtx.globalAlpha = a * 0.45;
        nightCtx.fillRect(
          Math.round(gx + q.x * scale * 0.86),
          Math.round(top + q.y * scale * 0.86),
          1,
          1,
        );
      }
      shown++;
    });
    nightCtx.globalAlpha = 1;
  }
  for (const id of fireworkCache.keys()) if (!alive.has(id)) fireworkCache.delete(id);
  fireworkParticles = shown;
}

// --- Spielschleife ---------------------------------------------------------
/** Gastgeber/allein: Welt und Geschenk vom Schlitten (WL-AK-117) */
function stepAll(dt: number) {
  for (const ev of stepWorld(world, state, dt)) onEvent(ev);
  for (const ev of stepSantaGift(world, state, !!santaNow())) onEvent(ev);
}
function tick(dt: number) {
  if (now() > toastUntil) toastEl.textContent = "";
  if (canPlay()) {
    const k = (...c: string[]) => c.some((x) => keys.has(x));
    const ix = (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0) + stick.x;
    const iy = (k("KeyS", "ArrowDown") ? 1 : 0) - (k("KeyW", "ArrowUp") ? 1 : 0) + stick.y;
    const run = k("ShiftLeft", "ShiftRight") || Math.hypot(stick.x, stick.y) > 0.95;
    movePlayer(world, state, me(), { x: ix, y: iy, run }, dt);
    // Aktionstaste gedrückt halten: weiter hacken
    if (k("KeyE", "Space") && actionFor(world, state, me())?.kind === "chop") {
      chopTimer -= dt;
      if (chopTimer <= 0) {
        doAct();
        chopTimer = 0.45;
      }
    }
    if (mode !== "guest") stepAll(dt);
    seasonTimer += dt;
    if (seasonTimer > 30) {
      seasonTimer = 0;
      checkSeason();
    }
    saveTimer += dt;
    if (saveTimer > 5) {
      saveTimer = 0;
      persist();
    }
  } else if (screen === "play") {
    movePlayer(world, state, me(), { x: 0, y: 0, run: false }, dt);
    // Mit anderen läuft die Welt weiter (WL-AK-17)
    if (mode === "host" && guests().length) stepAll(dt);
  }
  if (mode !== "solo") netTick(dt);

  // Welt immer offen: im Hintergrund verbinden bzw. alle 30 s neu versuchen
  if (RELAY_URL && mode === "solo" && screen === "play" && now() >= nextOpenTry) {
    nextOpenTry = now() + 30_000;
    openWorld();
  }
  // Hardcore (WL-AK-114): Spiel vorbei
  if (screen === "play" && state.players[meId]?.dead) gameOver(me().dead!);
  // Nach der Fallschirm-Landung
  if (screen === "play" && state.players[meId]) {
    const landing = me().landing > 0;
    if (wasLanding && !landing) landedAt = now() / 1000;
    if (wasLanding && !landing)
      toast(
        "Gelandet! Irgendwo auf der Insel liegt ein abgestürztes Flugzeug – dort findest du ein Funkgerät.",
        5,
      );
    // Erklärkarte der Notfall-Ausrüstung beim ersten Landen (im Testmodus nur mit &ausruestung)
    if (wasLanding && !landing && !me().kitSeen && (!debugEnabled || params.has("ausruestung"))) {
      me().kitSeen = true;
      openKit();
    }
    wasLanding = landing;
  }
  // Tiere entdecken
  seeTimer += dt;
  if (screen === "play" && seeTimer >= 0.25 && (mode !== "guest" || gotSnap)) {
    seeTimer = 0;
    const fresh = discover(
      book,
      visibleAnimals(state, me(), world).map((a) => a.kind),
    );
    if (fresh.length) {
      saveBook(store, book);
      const sp = speciesById(fresh[fresh.length - 1]!)!;
      toast(sp.id === UNICORN ? "✨ Ein Einhorn! ✨" : `Neu entdeckt: ${sp.name}!`, 3.5);
    }
  }
  updateHud();
}
const now = () => performance.now();
function onEvent(ev: GameEvent) {
  if (ev.player === meId) toast(ev.text, 3, ev.quiet);
  else if (mode === "host")
    hostSend(ev.player, { v: 1, k: "toast", text: ev.text, ...(ev.quiet ? { quiet: true } : {}) });
}

function updateHud() {
  const p = me();
  // Wärme nur in Dämmerung/Nacht oder solange sie nicht voll ist (WL-AK-48)
  const ph = phaseOf(state.total);
  $('[data-n="warmth"]').hidden = !(ph === "nacht" || ph === "daemmerung" || p.needs.warmth < 99.5);
  for (const k of ["hunger", "thirst", "rest", "fitness", "warmth"] as const) {
    const el = $(`[data-n="${k}"]`);
    const v = Math.round(p.needs[k]);
    el.querySelector<HTMLElement>("b")!.style.width = `${v}%`;
    el.classList.toggle("low", v <= 20);
    el.title = `${v} %`;
  }
  // Hardcore (WL-AK-114): 💀 und Countdown neben den Balken
  const doom = hud("doom");
  doom.hidden = !hardcore(state);
  doom.classList.toggle("danger", !!p.doom);
  doom.textContent = p.doom ? `💀 noch ${Math.ceil(p.doom.left)} s` : hardcoreLabel(p.nights ?? 0);
  syncWardrobe();
  hud("wood").textContent = `🪵 ${p.wood}`;
  hud("flask").textContent = `🥤 ${p.flask}/${FLASK.sips}`;
  $<HTMLButtonElement>('[data-b="unhang"]').hidden = !nearOwnHammock(p);
  hud("berries").textContent = `🫐 ${p.berries}`;
  hud("rod").hidden = !p.rod;
  layoutWheel();
  hud("battery").textContent = `🔦 ${Math.round(p.battery)}%`;
  hud("battery").classList.toggle("low", p.battery < 20);
  hud("hand").hidden = !(p.handLanternUntil !== null && p.handLanternUntil > state.total);
  $('[data-b="lamp"]').classList.toggle("primary", p.flashOn);
  hud("snowballs").hidden = p.snowballs <= 0;
  hud("snowballs").textContent = `❄️ ${p.snowballs}`;
  $<HTMLButtonElement>('[data-b="throw"]').hidden = !state.xmas || p.snowballs <= 0;
  drawRings(p);
  hud("sweets").hidden = p.sweets <= 0;
  hud("sweets").textContent = `🍬 ${p.sweets}`;
  $<HTMLButtonElement>('[data-b="snowman"]').hidden = !state.xmas;
  // Zu teure Sachen sind blasser (WL-AK-100); Antippen sagt, was fehlt
  if (building)
    for (const k of BUILD_KINDS)
      $('[data-b="' + k + '"]').classList.toggle("wl-poor", !!buildMissing(p, k));
  hud("tea").hidden = p.tea <= 0;
  hud("tea").textContent = `🍵 ${p.tea}`;
  hud("fireflies").hidden = p.fireflies <= 0;
  hud("fireflies").textContent = `✨ ${p.fireflies}`;
  $<HTMLButtonElement>('[data-b="wish"]').hidden = !atBurrow(world, p);
  $<HTMLButtonElement>('[data-b="computer"]').hidden = !atBurrow(world, p);
  $<HTMLButtonElement>('[data-b="ebenezer"]').hidden = !nearEbenezer(world, state, p);
  $<HTMLButtonElement>('[data-b="keeper"]').hidden = !atLighthouse(world, p);
  $<HTMLButtonElement>('[data-b="ghost"]').hidden = !nearGhost(world, state, p);
  hud("relics").hidden = !p.relics.length;
  hud("relics").textContent = p.relics.map((k) => GHOST_ITEMS[k]!.icon).join("");
  hud("rockets").hidden = p.rockets <= 0;
  hud("rockets").textContent = `🚀 ${p.rockets}`;
  $<HTMLButtonElement>('[data-b="rocket"]').hidden = p.rockets <= 0;
  {
    const rb = $<HTMLButtonElement>('[data-b="ring"]');
    rb.hidden = !p.ring;
    const label = ringLabel(p);
    if (rb.textContent !== label) rb.textContent = label;
    rb.classList.toggle("primary", p.ringOn);
  }
  for (const k of ["apples", "mushrooms", "cans", "fish", "coconuts"] as const) {
    const el = hud(k);
    el.hidden = p[k] <= 0;
    el.textContent = `${FOODS[k].icon} ${p[k]}`;
  }
  hud("clock").textContent =
    `${phaseOf(state.total) === "nacht" ? "🌙" : "☀️"} ${clockOf(state.total)} ${WEATHER_ICON[weather()]}`;
  // Kompass: Nadel zur Hütte, sobald man das Funkgerät (mit Karte) hat (WL-AK-44/45)
  hutAngle = p.radio ? bearing(world.hut.x + 0.5 - p.x, world.hut.y + 0.5 - p.y) : null;
  needle.hidden = hutAngle === null;
  if (hutAngle !== null) needle.style.transform = `rotate(${hutAngle.toFixed(1)}deg)`;
  // Wrack-Nadel kurz nach der Landung
  const wreckOp = wreckHintOpacity(now() / 1000 - landedAt);
  wreckNeedle.hidden = wreckOp <= 0;
  if (wreckOp > 0) {
    const a = bearing(world.plane.x + 0.5 - p.x, world.plane.y + 0.5 - p.y);
    wreckNeedle.style.transform = `rotate(${a.toFixed(1)}deg)`;
    wreckNeedle.style.opacity = wreckOp.toFixed(2);
  }
  const room = hud("room");
  room.hidden = mode === "solo" || (mode === "host" && !roomCode);
  room.textContent =
    mode === "host"
      ? `Online · ${Object.keys(state.players).length}`
      : `Gast · ${Object.keys(state.players).length}`;
  $<HTMLButtonElement>('[data-b="radio"]').hidden = !hasMap(p);
  $<HTMLButtonElement>('[data-b="chest"]').hidden = !chestNear(world, state, p);
  $<HTMLButtonElement>('[data-b="give"]').hidden =
    !nearbyPlayer(state, p) || foodsOf(p).length === 0;
  const a = screen === "play" ? actionFor(world, state, p) : null;
  const html = `<span class="e" aria-hidden="true">${a ? ACTION_EMOJI[a.kind] : "✋"}</span><span class="t">${a ? a.label : "Aktion"}</span>`;
  if (actBtn.dataset.html !== html) {
    actBtn.dataset.html = html;
    actBtn.innerHTML = html;
  }
  actBtn.disabled = !a;
}

// --- Start --------------------------------------------------------------
panel(`<h2>Die Insel entsteht …</h2><p>Gleich geht's los.</p>`);
await new Promise((r) => setTimeout(r, 40));
saved = load(store);
if (saved) {
  world = saved.world;
  state = saved.state;
  meId = saved.me;
  profile = { name: me().name, color: me().color, look: me().look };
  checkSeason();
} else newWorld();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: stage,
  backgroundColor: "#1e3a1a",
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: stage.clientWidth, height: stage.clientHeight },
  scene: [WorldScene],
  banner: false,
});
openStart();

/** Welche Aktion gäbe es an (x, y)? (nur für Test-Hilfen) */
function actionAt(x: number, y: number) {
  const p = me();
  const [ox, oy] = [p.x, p.y];
  p.x = x;
  p.y = y;
  const a = actionFor(world, state, p)?.kind ?? null;
  p.x = ox;
  p.y = oy;
  return a;
}
function standFor(
  tx: number,
  ty: number,
  kinds: string[],
): [number, number, number, number] | null {
  for (const [dx, dy] of [
    [-1, 0],
    [0, -1],
    [1, 0],
    [0, 1],
  ] as const) {
    const sx = tx + dx;
    const sy = ty + dy;
    if (!free(world, state, sx, sy)) continue;
    const a = actionAt(sx + 0.5, sy + 0.5);
    if (a && kinds.includes(a)) return [tx, ty, sx, sy];
  }
  return null;
}

if (debugEnabled) {
  window.__dampf = {
    state: () => {
      const p = me();
      return {
        screen: paused ? "paused" : overlay && screen === "play" ? "menu" : screen,
        total: state.total,
        trail: Object.keys(state.trail).length,
        hutAngle,
        wreckNeedle: wreckNeedle.hidden ? 0 : Number(wreckNeedle.style.opacity || 0),
        smoke: smokeShown,
        ripples: ripplesShown,
        hut: world.hut,
        burrow: world.burrow,
        burrowTalk,
        desk: deskShown,
        ebenezer: (() => {
          const e = ebenezerAt(world, state);
          return e && ebShown ? { x: e.x, y: e.y } : null;
        })(),
        ebMumble: performance.now() < ebSayUntil ? ebSay : "",
        boardOpen: !!boardView?.el.isConnected,
        ghost: ghostShown,
        hutRockets: state.hutRockets,
        fireworks: state.fireworks.map((f) => f.style),
        fireworkParticles,
        fireflyDots,
        landscape: {
          waterfalls: world.waterfalls.length,
          stones: world.stoneCircle?.stones.length ?? 0,
          castle: !!world.castle,
          palms: world.trees.filter((t) => t.palm).length,
        },
        castleRockets: state.castleRockets,
        lighthouse: world.lighthouse,
        mapPois: mapPois().map((o) => ({ icon: o.icon, seen: o.seen })),
        beam: beamShown,
        castleGhost: castleGhostShown,
        relics: {
          ground: relicsOnGround(world, state).length,
          held: p.relics.length,
          back: state.ghostBack.length,
          glints: relicGlints,
        },
        basket: { day: p.basketDay, at: p.basketAt },
        flashCones: Object.values(state.players).filter((q) => q.flashOn).length,
        xmas: state.xmas
          ? {
              year: state.xmas.year,
              trees: state.xmas.trees.length,
              opened: Object.keys(state.xmas.opened).length,
            }
          : null,
        snow: snowy(),
        flakes,
        weather: { kind: weather(), on: weatherOn, drops, ripples },
        friend: (() => {
          const k = friendOf(state, meId);
          const a = state.animals[k];
          const p = state.players[meId];
          return a && p ? { kind: a.kind, dist: Math.hypot(a.x - p.x, a.y - p.y) } : null;
        })(),
        prints: tracks.prints.length,
        snowmen: state.snowmen.length,
        balls: state.balls.length,
        rings: ringInfo,
        lanterns: state.lanterns.length,
        santaGift: state.santaGift,
        herds: state.herds.map((h, k) => ({
          x: h.x,
          y: h.y,
          sheep: state.animals.filter((a) => a.herd === k).length,
        })),
        santa: (() => {
          const sa = santaNow();
          return sa ? { x: sa.x, y: sa.y, route: sa.route } : null;
        })(),
        clock: clockOf(state.total),
        phase: phaseOf(state.total),
        dark: lastDark,
        seed: world.seed,
        start: world.start,
        me: {
          name: p.name,
          color: p.color,
          x: p.x,
          y: p.y,
          needs: p.needs,
          wood: p.wood,
          berries: p.berries,
          apples: p.apples,
          mushrooms: p.mushrooms,
          cans: p.cans,
          fish: p.fish,
          rod: p.rod,
          tent: p.tent,
          flask: p.flask,
          hammock: p.hammock,
          look: p.look,
          found: p.found,
          wardrobe,
          sleeping: p.sleeping,
          doom: p.doom ?? null,
          nights: p.nights ?? 0,
          dead: p.dead ?? null,
          inHammock: p.sleeping && nearOwnHammock(p),
          radio: p.radio,
          islandMap: p.islandMap,
          settings: { ...state.settings },
          landing: p.landing,
          home: p.home,
          burrowSeen: p.burrowSeen,
          rockets: p.rockets,
          ring: p.ring,
          ringOn: p.ringOn,
          ringUsed: p.ringUsed,
          alpha: meAlpha,
          tea: p.tea,
          sweets: p.sweets,
          snowballs: p.snowballs,
          battery: Math.round(p.battery),
          flashOn: p.flashOn,
          handLantern: p.handLanternUntil !== null && p.handLanternUntil > state.total,
          kitSeen: p.kitSeen,
          xmasFound: p.xmasFound,
          fireflies: p.fireflies,
          wish: p.wish,
        },
        action: actionFor(world, state, p)?.kind ?? null,
        fires: state.fires.map((f) => ({
          x: f.x,
          y: f.y,
          burning: f.until > state.total,
          left: f.until - state.total,
        })),
        stumps: Object.keys(state.stumps).length,
        animals: state.animals.length,
        building,
        fireBurn: FIRE.burn,
        mode,
        roomCode,
        meId,
        lost: !!lost,
        hostAway,
        players: Object.values(state.players).map((q) => ({
          id: q.id,
          name: q.name,
          x: q.x,
          y: q.y,
        })),
        stumpList: Object.keys(state.stumps).map(Number),
        book: [...book],
        debris: world.debris,
        bridges: Object.keys(state.bridges).map(Number),
        plane: { x: world.plane.x, y: world.plane.y, cells: world.plane.cells },
        size: world.size,
        lobby,
        lobbyError,
        visible: visibleAnimals(state, p).map((a) => a.kind),
      };
    },
    dropNet: () => {
      // Netz-Abriss nachstellen: Verbindung ohne „bye“ schließen
      const s = ws;
      ws = null;
      s?.close();
    },
    teleport: (x, y, fx, fy) => {
      const p = me();
      p.x = x;
      p.y = y;
      if (fx !== undefined && fy !== undefined) {
        p.fx = fx;
        p.fy = fy;
      }
    },
    finishLanding: () => {
      me().landing = 0;
    },
    markTrail: (x, y) => markTrail(world, state, x, y),
    cell: (x, y) => ({
      terrain: inside(world, x, y) ? world.terrain[idx(world, x, y)]! : -1,
      free: free(world, state, x, y),
      tree: inside(world, x, y) ? world.treeAt[idx(world, x, y)]! : 0,
    }),
    give: (items: Partial<Record<string, number>>) => {
      Object.assign(me(), items);
    },
    waterSpot: (kind) => {
      // freies Ufer-Feld, Blick auf See/Fluss bzw. Meer (WL-AK-102): [x, y, fx, fy]
      const p = me();
      const want = (t: number) => (kind === "sea" ? t === T.SEA : isFreshWater(t));
      let best: [number, number, number, number] | null = null;
      let bd = Infinity;
      for (let y = 1; y < world.size - 1; y++)
        for (let x = 1; x < world.size - 1; x++) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d >= bd || !free(world, state, x, y)) continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const) {
            if (!want(world.terrain[idx(world, x + dx, y + dy)]!)) continue;
            const [ox, oy, ofx, ofy] = [p.x, p.y, p.fx, p.fy];
            Object.assign(p, { x: x + 0.5, y: y + 0.5, fx: dx, fy: dy });
            const ok = actionFor(world, state, p)?.kind === "fill" || p.flask >= FLASK.sips;
            Object.assign(p, { x: ox, y: oy, fx: ofx, fy: ofy });
            if (!ok) continue;
            bd = d;
            best = [x, y, dx, dy];
            break;
          }
        }
      return best;
    },
    hammockSpot: () => {
      // Feld zwischen zwei Bäumen, auf dem „Hängematte aufhängen“ die Aktion ist (WL-AK-103)
      const p = me();
      let best: [number, number, number, number] | null = null;
      let bd = Infinity;
      for (let y = 1; y < world.size - 1; y++)
        for (let x = 1; x < world.size - 1; x++) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d >= bd) continue;
          const spot = hangSpot(world, state, { x: x + 0.5, y: y + 0.5 });
          if (!spot) continue;
          const [fx, fy] = spot.axis === "x" ? [0, 1] : [1, 0];
          const [ox, oy, ofx, ofy] = [p.x, p.y, p.fx, p.fy];
          Object.assign(p, { x: x + 0.5, y: y + 0.5, fx, fy });
          const ok = actionFor(world, state, p)?.kind === "hang";
          Object.assign(p, { x: ox, y: oy, fx: ofx, fy: ofy });
          if (!ok) continue;
          bd = d;
          best = [x, y, fx, fy];
        }
      return best;
    },
    fishSpot: () => {
      // freies Feld in Angel-Reichweite einer Fischstelle, Blick aufs Wasser: [x, y, fx, fy]
      const p = me();
      let best: [number, number, number, number] | null = null;
      let bd = Infinity;
      world.fish.forEach((f, k) => {
        if (!fishHere(state, k)) return;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const x = f.x + dx;
            const y = f.y + dy;
            if (Math.hypot(dx, dy) > FISHING.reach - 0.3 || !free(world, state, x, y)) continue;
            // Blick zur Fischstelle, das Feld davor muss Wasser sein
            const n = Math.hypot(dx, dy) || 1;
            const ax = Math.floor(x + 0.5 - (dx / n) * 1.2);
            const ay = Math.floor(y + 0.5 - (dy / n) * 1.2);
            if (!inside(world, ax, ay) || !isFreshWater(world.terrain[idx(world, ax, ay)]!))
              continue;
            const d = Math.hypot(x - p.x, y - p.y);
            if (d < bd) {
              bd = d;
              best = [x, y, -dx, -dy];
            }
          }
      });
      return best;
    },
    lakeSpot: () => {
      // freies Ufer-Feld neben einem See mit Fischstelle: [x, y, seeX, seeY]
      for (const f of world.fish) {
        if (world.terrain[idx(world, f.x, f.y)] !== T.LAKE) continue;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          let r = 1;
          while (r < 8 && world.terrain[idx(world, f.x + dx * r, f.y + dy * r)] === T.LAKE) r++;
          const x = f.x + dx * r;
          const y = f.y + dy * r;
          if (free(world, state, x, y))
            return [x, y, x - dx, y - dy] as [number, number, number, number];
        }
      }
      return null;
    },
    riverSpot: () => {
      // freies Ufer-Feld mit Flusswasser direkt daneben, möglichst nah: [x, y, fx, fy]
      const p = me();
      let best: [number, number, number, number] | null = null;
      let bd = Infinity;
      for (let y = 1; y < world.size - 1; y++)
        for (let x = 1; x < world.size - 1; x++) {
          if (world.terrain[idx(world, x, y)] !== T.WATER) continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const) {
            const bx = x + dx;
            const by = y + dy;
            if (!free(world, state, bx, by) || world.terrain[idx(world, bx, by)] === T.WATER)
              continue;
            // über den Fluss (höchstens 4 Wasserfelder) muss ein freies Landfeld folgen
            let k = 0;
            while (k < 5 && world.terrain[idx(world, x - dx * k, y - dy * k)] === T.WATER) k++;
            const ex = x - dx * k;
            const ey = y - dy * k;
            if (k > 4 || !inside(world, ex, ey) || !free(world, state, ex, ey)) continue;
            const d = Math.hypot(bx - p.x, by - p.y);
            if (d < bd) {
              bd = d;
              best = [bx, by, -dx, -dy];
            }
          }
        }
      return best;
    },
    friendSpot: () => {
      const p = me();
      const list = state.animals
        .filter((a) => canBefriend(a.kind) && a.kind !== "schaf" && !hiddenAt(a.kind, state.total))
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      for (const a of list)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const x = Math.floor(a.x) + dx;
          const y = Math.floor(a.y) + dy;
          if (free(world, state, x, y)) return [x, y, -dx, -dy] as [number, number, number, number];
        }
      return null;
    },
    setFriendChance: (c: number) => {
      FRIEND.chance = c;
    },
    nearestAnimal: () => {
      const p = me();
      let best: [number, number, string] | null = null;
      let bd = Infinity;
      for (const a of state.animals) {
        if (hiddenAt(a.kind, state.total) || book.has(a.kind)) continue;
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d < bd) {
          bd = d;
          best = [a.x, a.y, a.kind];
        }
      }
      return best;
    },
    setWeather: (k: string) => {
      if (WEATHER_KINDS.includes(k as WeatherKind)) weatherLive = k as WeatherKind;
    },
    setTime: (t) => {
      state.total = t;
    },
    nextSantaGift: () => {
      // nächste Fahrt mit Geschenk: Zeitpunkt kurz nach dem Ablegen und Stehfeld daneben
      const k0 = Math.floor(state.total / 60) + 1;
      for (let k = k0; k < k0 + 60; k++) {
        const spot = santaGiftSpot(world, state, k);
        if (!spot) continue;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          if (free(world, state, spot.x + dx, spot.y + dy))
            return [k * 60 + spot.t * 60 + 0.5, spot.x, spot.y, spot.x + dx, spot.y + dy];
      }
      return null;
    },
    setDoomLeft: (sec) => {
      const d = me().doom;
      if (d) d.left = sec;
    },
    setNeeds: (n) => {
      Object.assign(me().needs, n);
    },
    nearestTree: () => {
      const p = me();
      let best: [number, number, number, number] | null = null;
      let bd = Infinity;
      world.trees.forEach((t, k) => {
        if (isStump(state, k)) return;
        for (const [dx, dy] of [
          [-1, 0],
          [0, -1],
          [1, 0],
          [0, 1],
        ] as const) {
          if (!free(world, state, t.x + dx, t.y + dy)) continue;
          // kein Strauch in Reichweite, sonst wäre „pflücken“ die nähere Aktion
          if (world.bushes.some((b) => Math.hypot(b.x - (t.x + dx), b.y - (t.y + dy)) < 2.5))
            continue;
          const d = Math.hypot(t.x - p.x, t.y - p.y);
          if (d >= bd) continue;
          // von dort muss „Holz hacken“ die Aktion sein (nicht Äpfel/Pilz)
          if (actionAt(t.x + dx + 0.5, t.y + dy + 0.5) !== "chop") continue;
          bd = d;
          best = [t.x, t.y, t.x + dx, t.y + dy];
        }
      });
      return best;
    },
    // Hütte und Apfelbaum (WL-AK-43): Stehfeld, von dem aus die Aktion passt
    fallenTree: () => {
      const t = world.trees.find((q) => q.fallen);
      return t ? [t.x, t.y] : null;
    },
    hutSpot: () => standFor(world.hut.x, world.hut.y, ["hutsleep"]),
    // Feuerwerk mit festem Stil (nur Test-Hilfe, z. B. für Vorschau-Bilder)
    firework: (style, dx = 0, dy = 0, delay = 0) => {
      const p = me();
      state.fireworks.push({
        id: state.nextFirework++,
        x: p.x + dx,
        y: p.y + dy,
        style,
        at: state.total + delay,
        seed: Math.floor(Math.random() * 1e9),
      });
    },
    castleSpot: () => {
      // freies Feld neben der Schatztruhe der Burgruine: [x, y]
      const c = world.castle;
      if (!c) return null;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (free(world, state, c.chest.x + dx, c.chest.y + dy))
          return [c.chest.x + dx, c.chest.y + dy];
      return null;
    },
    stoneSpot: () => (world.stoneCircle ? [world.stoneCircle.x, world.stoneCircle.y] : null),
    lighthouseSpot: () => {
      // freies Feld neben dem Leuchtturm: [x, y]
      const lh = world.lighthouse;
      if (!lh) return null;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const)
        if (free(world, state, lh.x + dx, lh.y + dy)) return [lh.x + dx, lh.y + dy];
      return null;
    },
    relicSpot: () => {
      // Stehfeld neben einer liegenden Sache des Gespensts: [x, y, Stehfeld x, y]
      for (const k of relicsOnGround(world, state)) {
        const r = world.relics[k]!;
        if (free(world, state, r.x, r.y) && actionAt(r.x + 0.5, r.y + 0.5) === "relic")
          return [r.x, r.y, r.x, r.y];
        const s = standFor(r.x, r.y, ["relic"]);
        if (s) return s;
      }
      return null;
    },
    palmSpot: () => {
      // Stehfeld neben der nächsten Palme mit Kokosnüssen: [Palme x, y, Stehfeld x, y]
      const p = me();
      const list = world.trees
        .map((t, k) => ({ t, k, d: Math.hypot(t.x - p.x, t.y - p.y) }))
        .filter((o) => hasCoconuts(world, state, o.k))
        .sort((a, b) => a.d - b.d);
      for (const { t } of list) {
        const r = standFor(t.x, t.y, ["coconut"]);
        if (r) return r;
      }
      return null;
    },
    snowSpot: () => {
      // Feld nahe der Figur, auf dem „Schnee nehmen“ die Aktion ist: [x, y]
      const p = me();
      const [ox, oy] = [p.x, p.y];
      for (let r = 0; r < 25; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = Math.floor(ox) + dx;
            const y = Math.floor(oy) + dy;
            if (!free(world, state, x, y)) continue;
            p.x = x + 0.5;
            p.y = y + 0.5;
            const ok = actionFor(world, state, p)?.kind === "snow";
            p.x = ox;
            p.y = oy;
            if (ok) return [x, y];
          }
      return null;
    },
    xmasSpot: () => {
      // Stehfeld neben dem nächsten Weihnachtsbaum mit Geschenken: [Baum x, y, Stehfeld x, y]
      const p = me();
      const x = state.xmas;
      if (!x) return null;
      const list = x.trees
        .map((t, k) => ({ t, k, d: Math.hypot(t.x - p.x, t.y - p.y) }))
        .filter((o) => x.opened[o.k] === undefined)
        .sort((a, b) => a.d - b.d);
      for (const { t } of list) {
        const r = standFor(t.x, t.y, ["presents"]);
        if (r) return r;
      }
      return null;
    },
    swarmSpot: () => {
      // freies Feld neben dem nächsten Glühwürmchen-Schwarm: [x, y]
      const p = me();
      const list = world.fireflies
        .map((f, k) => ({ f, k, d: Math.hypot(f.x - p.x, f.y - p.y) }))
        .sort((a, b) => a.d - b.d);
      for (const { f } of list)
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          if (free(world, state, f.x + dx, f.y + dy)) return [f.x + dx, f.y + dy];
      return null;
    },
    board: (reply) => {
      boardStub = reply;
      boardReply = reply;
      if (boardView?.el.isConnected) boardView.show(reply, Date.now());
    },
    ebenezerSpot: () => {
      // Feld direkt neben Ebenezer: [x, y]
      const e = ebenezerAt(world, state);
      if (!e) return null;
      const ex = Math.floor(e.x);
      const ey = Math.floor(e.y);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ] as const)
        if (free(world, state, ex + dx, ey + dy)) return [ex + dx, ey + dy];
      return null;
    },
    burrowSpot: () => {
      const { x, y } = world.burrow;
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const)
        if (free(world, state, x + dx, y + dy)) return [x, y, x + dx, y + dy];
      return null;
    },
    appleSpot: () => {
      const p = me();
      const trees = world.trees
        .map((t, k) => ({ t, k, d: Math.hypot(t.x - p.x, t.y - p.y) }))
        .filter((o) => hasApples(world, state, o.k))
        .sort((a, b) => a.d - b.d);
      for (const o of trees) {
        const r = standFor(o.t.x, o.t.y, ["shake"]);
        if (r) return r;
      }
      return null;
    },
    nearestBush: () => {
      const p = me();
      let best: [number, number] | null = null;
      let bd = Infinity;
      world.bushes.forEach((b, k) => {
        if (state.berries[k]! <= 0) return;
        for (const [dx, dy] of [
          [0, -1],
          [-1, 0],
          [1, 0],
          [0, 1],
        ] as const)
          if (
            free(world, state, b.x + dx, b.y + dy) &&
            // dort muss „Beeren pflücken“ die nächste Aktion sein (kein Baum näher)
            actionFor(world, state, { ...p, x: b.x + dx + 0.5, y: b.y + dy + 0.5 })?.kind === "pick"
          ) {
            const d = Math.hypot(b.x - p.x, b.y - p.y);
            if (d < bd) {
              bd = d;
              best = [b.x + dx, b.y + dy];
            }
            break;
          }
      });
      return best;
    },
    buildSpot: () => {
      const p = me();
      for (let r = 0; r < 20; r++)
        for (let y = Math.floor(p.y) - r; y <= Math.floor(p.y) + r; y++)
          for (let x = Math.floor(p.x) - r; x <= Math.floor(p.x) + r; x++)
            if (
              free(world, state, x, y) &&
              canBuildAt(world, state, x + 1, y) &&
              !world.trees.some((t, k) => !isStump(state, k) && Math.hypot(t.x - x, t.y - y) < 2.5)
            )
              return [x, y, 1, 0];
      return null;
    },
  };
}
