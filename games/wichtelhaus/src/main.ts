import Phaser from "phaser";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import "./ui/style.css";
import { Sound } from "./audio.ts";
import {
  BREATH_CYCLE,
  IDLE_CYCLES,
  REDUCED_MOTION_SLOWDOWN,
  newStairLight,
  stepStairLight,
  breathPhase,
  lanternLevel,
  sway,
} from "./logic/calm.ts";
import {
  DAY,
  CUPBOARD_FULL,
  FOODS,
  GIFTS,
  HAT_COLORS,
  MAX_FOOD,
  mealDue,
  PETS,
  ROOMS,
  activityInfo,
  ask,
  atticOpen,
  KEY,
  rainy,
  TOWN,
  SHOP_LINES,
  computerLine,
  knockDoor,
  ringDoor,
  RING_NOBODY,
  RING_SLEEPY,
  words,
  newKnocks,
  KNOCK_SLEEPY,
  NOBODY,
  autoLight,
  befriend,
  catchUp,
  dayOf,
  foodCount,
  giftChoices,
  giftUsed,
  giveGift,
  hasLight,
  isNight,
  notePlane,
  rewardPlaneModel,
  newWichtel,
  bellRings,
  save,
  shop,
  step,
  timeOfDay,
  toggleLight,
  type Food,
  type Gift,
  type Pet,
  type Request,
  type Room,
  type Store,
  type World,
  type Shop,
} from "./logic/wichtel.ts";
import { debugEnabled } from "./debug.ts";
import {
  MAX_HOUSES,
  addHouse,
  houseStore,
  listHouses,
  openHouse,
  readIndex,
  removeHouse,
  shareSound,
} from "./logic/houses.ts";
import {
  SURPRISE_ICON,
  calendar,
  christmas,
  openDoor,
  parseYmd,
  season,
  surprise,
  xmasGreeting,
  ymdOf,
  type Ymd,
} from "./logic/advent.ts";
import { createBoard, type BoardReply, type BoardView } from "./ui/board.ts";
import {
  colX,
  fit,
  houseWidth,
  layoutFor,
  stairLeft,
  stairMid,
  stairOffset,
  type Layout,
} from "./logic/layout.ts";
import { FLOOR_Y, FURNITURE, itemBox } from "./logic/furniture.ts";
import { furnitureArt, petArt, roomArt, sleeperArt, wichtelArt, windowRect } from "./art/art.ts";
import { PLANE_ART, planeCanvas } from "./art/planes.ts";
import {
  describe as describePlane,
  newSky,
  planePos,
  setReply,
  updateSky,
  watchRemark,
  nameOf,
  CATEGORIES,
  CATEGORY_NAMES,
  type Category,
  type FlightsReply,
} from "./logic/planes.ts";

const stage = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
stage.style.background = "#2b2233";

const raw: Store = {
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
      /* gesperrt */
    }
  },
};
/** Mehrere Häuser (WH-AK-39): der Spielstand des offenen Hauses liegt unter seinem Schlüssel */
let houseId: string | null = null;
const store: Store = {
  get: (k) => (houseId ? houseStore(raw, houseId) : raw).get(k),
  set: (k, v) => {
    if (k === KEY && !houseId) return; // ohne offenes Haus wird nichts gespeichert
    (houseId ? houseStore(raw, houseId) : raw).set(k, v);
  },
};
const sound = new Sound();

// --- Flugzeuge über dem Haus (WH-AK-19/20): Live-Daten vom Dampf-Worker --------------------
const traffic = newSky();
// im Testmodus nur mit ?flights=… (sonst geben die Tests die Daten selbst vor)
const FLIGHTS_URL = debugEnabled
  ? (new URLSearchParams(location.search).get("flights") ?? "")
  : ((import.meta.env.VITE_FLIGHTS_URL as string | undefined) ?? "");
/** Flugtafel am Computer auf dem Dachboden (WH-AK-30); im Testmodus nur mit ?board=… */
const BOARD_URL = debugEnabled
  ? (new URLSearchParams(location.search).get("board") ?? "")
  : ((import.meta.env.VITE_BOARD_URL as string | undefined) ?? "");
TOWN.auto = !debugEnabled;
/** Datum fürs Weihnachtliche (WH-AK-38); im Testmodus nur mit ?datum=JJJJ-MM-TT */
const TEST_DATE = debugEnabled ? parseYmd(new URLSearchParams(location.search).get("datum")) : null;
const today = (): Ymd | null => (debugEnabled ? TEST_DATE : ymdOf(new Date()));
const inSeason = () => {
  const t = today();
  return !!t && season(t);
};
/** Adventskalender an der Wohnzimmerwand zum Antippen */
let calHit: { x: number; y: number; w: number; h: number } | null = null;
/** in Tests vorgegebene Daten: dann wird nichts abgerufen */
let injected = false;
let planeHits: { x: number; y: number; w: number; h: number; text: string; cat: Category }[] = [];
/** Treppenhaus-Licht (WH-AK-27) */
const stairLight = newStairLight();
/** Beobachten: zu welcher Tätigkeit schon etwas gesagt wurde, und ob der Himmel leer war */
const watch: { activity: unknown; empty: boolean } = { activity: null, empty: false };
async function fetchFlights() {
  if (injected || !FLIGHTS_URL || document.hidden || paused) return;
  try {
    const res = await fetch(FLIGHTS_URL, { cache: "no-store" });
    const data = (await res.json()) as FlightsReply;
    if (!injected) setReply(traffic, data && Array.isArray(data.flights) ? data : null);
  } catch {
    if (!injected) setReply(traffic, null); // keine Daten → leerer Himmel
  }
  refreshCredit();
}
function refreshCredit() {
  const el = document.querySelector<HTMLElement>(".wh-credit");
  if (el) el.hidden = !traffic.reply;
}
if (FLIGHTS_URL) {
  void fetchFlights();
  window.setInterval(() => void fetchFlights(), 20_000);
}
const reduced =
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const slow = reduced ? REDUCED_MOTION_SLOWDOWN : 1;

let world: World | null = null;
let paused = false;
let bubble = "";
let bubbleUntil = 0;
let calm: { kind: "ruhemoment"; started: number } | null = null;
let overlay: HTMLElement | null = null;
let saveTimer = 0;
let ambientTimer = 0;
let clock = 0; // Sekunden seit Start (für Animationen)

// --- Oberfläche ----------------------------------------------------------------
const layer = document.createElement("div");
layer.className = "wh-layer";
layer.innerHTML = `
  <div class="wh-credit" hidden>Flugdaten: adsb.lol (ODbL) · Strecken: adsbdb.com</div>
  <div class="wh-planetip" role="status" hidden></div>
  <figure class="wh-scope" role="img" aria-label="Teleskop-Blick" hidden><img alt=""><figcaption></figcaption></figure>
  <div class="wh-top" hidden>
    <div class="wh-needs" role="status" aria-label="So geht es dem Wichtel">
      <span data-n="hunger" title="Hunger">🍲<i><b></b></i></span>
      <span data-n="energy" title="Müdigkeit">💤<i><b></b></i></span>
      <span data-n="fun" title="Spaß">😊<i><b></b></i></span>
      <span data-n="clean" title="Sauberkeit">🧼<i><b></b></i></span>
    </div>
    <div class="wh-side">
      <span class="wh-day" data-h="day"></span>
      <span class="wh-heart" data-h="heart" title="Freundschaft">💛 0</span>
      <button class="wh-btn wh-small" type="button" data-b="sound" aria-label="Klang">🔈</button>
    </div>
  </div>
  <button class="wh-btn wh-fab" type="button" data-b="menu" aria-label="Menü" aria-expanded="false" hidden><img class="wh-fab-img" alt="" data-h="fabimg"><span class="wh-dot" data-h="dot" hidden></span></button>
  <div class="wh-zoombar" hidden>
    <button class="wh-btn wh-icon" type="button" data-b="zoomlight" aria-label="Licht" title="Licht">💡</button>
    <button class="wh-btn wh-icon" type="button" data-b="zoomclose" aria-label="Zurück zum Haus" title="Zurück zum Haus">✕</button>
  </div>
  <div class="wh-bar" id="wh-actions" hidden>
    <button class="wh-btn wh-icon" type="button" data-b="shop" aria-label="Einkaufen" title="Einkaufen">🧺</button>
    <button class="wh-btn wh-icon" type="button" data-b="gift" aria-label="Geschenk" title="Geschenk">🎁</button>
    <button class="wh-btn wh-icon" type="button" data-b="knock" aria-label="Anklopfen" title="Anklopfen">🚪</button>
    <button class="wh-btn wh-icon" type="button" data-b="calm" aria-label="Ruhe" title="Ruhe">🕯️</button>
    <button class="wh-btn wh-icon" type="button" data-b="book" aria-label="Flugzeugbuch" title="Flugzeugbuch">✈️</button>
    <button class="wh-btn wh-icon" type="button" data-b="computer" aria-label="💻 Computer" title="Computer" hidden>💻</button>
    <button class="wh-btn wh-icon" type="button" data-b="letters" aria-label="Briefe" title="Briefe">✉️<span class="wh-badge" data-h="unread" hidden></span></button>
    <button class="wh-btn wh-icon" type="button" data-b="advent" aria-label="📅 Adventskalender" title="Adventskalender" hidden>📅</button>
    <button class="wh-btn wh-icon" type="button" data-b="houses" aria-label="🏠 Häuser" title="Häuser">🏠</button>
  </div>`;
stage.append(layer);
const $ = <E extends HTMLElement>(s: string) => layer.querySelector<E>(s)!;
const h = (k: string) => $(`[data-h="${k}"]`);

const escapeHtml = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const say = (t: string, secs = 5) => {
  bubble = t;
  bubbleUntil = clock + secs;
};

function drawer(html: string, label: string) {
  overlay?.remove();
  const el = document.createElement("section");
  el.className = "wh-drawer";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", label);
  el.innerHTML = `${html}<button class="wh-btn wh-close" type="button" data-x>Schließen</button>`;
  layer.append(el);
  overlay = el;
  el.querySelector("[data-x]")!.addEventListener("click", closeDrawer);
  return el;
}
function closeDrawer() {
  overlay?.remove();
  overlay = null;
  calm = null;
}
const tap = (fn: () => void) => () => {
  sound.start();
  setMenu(false);
  fn();
};

// Menü-Knopf auf schmalen Bildschirmen (WH-AK-14): öffnet die Aktionen als Liste
function setMenu(open: boolean) {
  const bar = $(".wh-bar");
  bar.classList.toggle("open", open);
  $('[data-b="menu"]').setAttribute("aria-expanded", String(open));
}
const menuOpen = () => $(".wh-bar").classList.contains("open");

// --- Einzug (WH-AK-01/07) ---------------------------------------------------------
function openSetup() {
  let hat = HAT_COLORS[0]!;
  let pet: Pet = "katze";
  let girl = false;
  const el = drawer(
    `<h2>Wer zieht ein?</h2>
    <div class="wh-choices" role="group" aria-label="Mädchen oder Junge">
      <button type="button" class="wh-btn" data-g="w" aria-pressed="false">👧 Wichtel-Mädchen</button>
      <button type="button" class="wh-btn" data-g="m" aria-pressed="true">👦 Wichtel-Junge</button>
    </div>
    <label class="wh-field">Name des Wichtels <input type="text" maxlength="12" placeholder="Wichtel" autocomplete="off" /></label>
    <div class="wh-choices" role="group" aria-label="Mützenfarbe">${HAT_COLORS.map(
      (c) =>
        `<button type="button" class="wh-color" data-c="${c}" style="background:${c}" aria-label="Mütze ${c}" aria-pressed="${c === hat}"></button>`,
    ).join("")}</div>
    <div class="wh-choices" role="group" aria-label="Haustier">${(Object.keys(PETS) as Pet[])
      .map(
        (p) =>
          `<button type="button" class="wh-btn" data-p="${p}" aria-pressed="${p === pet}">${PETS[p]}</button>`,
      )
      .join("")}</div>
    <button class="wh-btn wh-primary" type="button" data-go>Einziehen!</button>`,
    "Wer zieht ein?",
  );
  // gibt es schon Häuser, geht es zurück zur Liste (WH-AK-39)
  const back = el.querySelector<HTMLButtonElement>("[data-x]")!;
  if (readIndex(raw).ids.length) {
    back.textContent = "← Zurück";
    back.addEventListener("click", () => openHouses());
  } else back.remove();
  el.querySelectorAll<HTMLButtonElement>("[data-c]").forEach((b) =>
    b.addEventListener("click", () => {
      hat = b.dataset.c!;
      el.querySelectorAll("[data-c]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
    }),
  );
  el.querySelectorAll<HTMLButtonElement>("[data-g]").forEach((b) =>
    b.addEventListener("click", () => {
      girl = b.dataset.g === "w";
      el.querySelectorAll("[data-g]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
    }),
  );
  el.querySelectorAll<HTMLButtonElement>("[data-p]").forEach((b) =>
    b.addEventListener("click", () => {
      pet = b.dataset.p as Pet;
      el.querySelectorAll("[data-p]").forEach((x) =>
        x.setAttribute("aria-pressed", String(x === b)),
      );
    }),
  );
  el.querySelector("[data-go]")!.addEventListener(
    "click",
    tap(() => {
      const name = el.querySelector<HTMLInputElement>("input")!.value;
      const w = newWichtel({ name, hat, pet, girl });
      const id = addHouse(raw, w);
      if (!id) return;
      houseId = id;
      world = w;
      resetRuntime();
      sound.setVolume(w.volume, w.muted);
      closeDrawer();
      showUi(true);
      say(`Hallo! Ich bin ${world.name}. ${GREET[world.trait]}`, 7);
    }),
  );
}

// --- Mehrere Wichtelhäuser (WH-AK-39) --------------------------------------------------
/** Startbildschirm: alle Häuser als Karten, dazu „➕ Neues Wichtelhaus“ */
function openHouses() {
  if (world && houseId) {
    save(store, world);
    shareSound(raw, world.volume, world.muted);
  }
  world = null;
  houseId = null;
  resetRuntime();
  closeBoard();
  showUi(false);
  const list = listHouses(raw);
  if (!list.length) {
    openSetup();
    return;
  }
  const full = list.length >= MAX_HOUSES;
  const el = drawer(
    `<h2>🏠 Deine Wichtelhäuser</h2>
    <ul class="wh-houses">${list
      .map(
        ({ id, world: w }) => `<li>
        <button class="wh-btn wh-house" type="button" data-open="${id}" aria-label="${escapeHtml(w.name)} öffnen">
          <img alt="" src="${wichtelArt(w.hat, "stand", w.girl).toDataURL()}">
          <span><b>${escapeHtml(w.name)}</b><small>${w.girl ? "👧" : "👦"} · ${PETS[w.pet]} · Tag ${dayOf(w.t) + 1} · ❤️ ${Math.round(w.friendship)}</small></span>
        </button>
        <button class="wh-btn wh-icon" type="button" data-del="${id}" aria-label="${escapeHtml(w.name)} ausziehen">🗑️</button>
      </li>`,
      )
      .join("")}</ul>
    <button class="wh-btn wh-primary" type="button" data-new ${full ? "disabled" : ""}>➕ Neues Wichtelhaus</button>
    ${full ? `<p class="wh-hint">Höchstens ${MAX_HOUSES} Häuser.</p>` : ""}`,
    "Wichtelhäuser",
  );
  el.querySelector("[data-x]")!.remove();
  el.classList.add("wh-scroll", "wh-solid");
  el.querySelectorAll<HTMLButtonElement>("[data-open]").forEach((b) =>
    b.addEventListener(
      "click",
      tap(() => enterHouse(b.dataset.open!)),
    ),
  );
  el.querySelectorAll<HTMLButtonElement>("[data-del]").forEach((b) =>
    b.addEventListener(
      "click",
      tap(() => confirmMoveOut(b.dataset.del!)),
    ),
  );
  el.querySelector("[data-new]")!.addEventListener("click", tap(openSetup));
}
function confirmMoveOut(id: string) {
  const w = listHouses(raw).find((x) => x.id === id)?.world;
  if (!w) return;
  const el = drawer(
    `<h2>🗑️ Ausziehen?</h2><p>Soll ${escapeHtml(w.name)} wirklich ausziehen? Das kann man nicht rückgängig machen.</p>
    <div class="wh-choices"><button class="wh-btn" type="button" data-yes>Ja, ausziehen</button>
    <button class="wh-btn wh-primary" type="button" data-no>Nein</button></div>`,
    "Ausziehen",
  );
  el.querySelector("[data-x]")!.remove();
  el.querySelector("[data-yes]")!.addEventListener(
    "click",
    tap(() => {
      removeHouse(raw, id);
      openHouses();
    }),
  );
  el.querySelector("[data-no]")!.addEventListener("click", tap(openHouses));
}
function enterHouse(id: string) {
  const w = openHouse(raw, id);
  if (!w) return;
  catchUp(w, Date.now());
  houseId = id;
  world = w;
  resetRuntime();
  closeDrawer();
  showUi(true);
  sound.setVolume(w.volume, w.muted);
  // altes volles Flugzeugbuch: Belohnung beim Laden (WH-AK-43)
  const reward = rewardPlaneModel(w);
  say(reward ?? `Schön, dass du wieder da bist!`, reward ? 7 : 5);
}
let mineSaidAt = -Infinity;
/** beim Hauswechsel: alles Vorübergehende vom vorigen Haus vergessen */
function resetRuntime() {
  walker.init = false;
  task = null;
  calm = null;
  arrivedFor = null;
  lightFor = null;
  peeking = false;
  nobodyFor = null;
  toks.length = 0;
  knocks.at = [];
  knocks.pauseUntil = -Infinity;
  doorOpenUntil = 0;
  doorZoomUntil = 0;
  bubble = "";
  bubbleUntil = 0;
  followOff = null;
  outsideX = null;
  followBox = null;
  wasFollowing = false;
  doorZoomUntil = 0;
  closeZoom();
  $(".wh-zoombar").hidden = true;
}

function showUi(on: boolean) {
  // Menü-Knopf zeigt den eigenen Wichtel (Feedback fb_0h1ppn9r)
  if (on && world)
    h("fabimg").setAttribute("src", wichtelArt(world.hat, "stand", world.girl).toDataURL());
  if (on && world)
    $(".wh-needs").setAttribute("aria-label", `So geht es ${words(world).demWichtel}`);
  $(".wh-top").hidden = !on;
  $(".wh-bar").hidden = !on;
  $('[data-b="menu"]').hidden = !on;
  if (!on) setMenu(false);
}

const GREET: Record<World["trait"], string> = {
  musik: "Ich mache gern Musik.",
  basteln: "Ich bastle gern.",
  lesen: "Ich lese gern.",
  schlafen: "Ich schlafe gern lange.",
};

// --- Helfen ---------------------------------------------------------------------
function openShop() {
  if (!world) return;
  const w = world;
  const el = drawer(
    `<h2>🧺 Einkaufen</h2><p data-h="cupboard"></p>
    <div class="wh-choices">${(Object.keys(FOODS) as Food[])
      .map(
        (f) =>
          `<button class="wh-btn" type="button" data-f="${f}">${FOODS[f].icon} ${FOODS[f].name}</button>`,
      )
      .join("")}</div>`,
    "Einkaufen",
  );
  // voll ist voll (WH-AK-34): Sachen ausgegraut und ein Satz
  const refresh = () => {
    const full = foodCount(w) >= MAX_FOOD;
    el.querySelector("[data-h=cupboard]")!.textContent = full
      ? `Schrank: ${foodCount(w)} von ${MAX_FOOD} – ${CUPBOARD_FULL}`
      : `Schrank: ${foodCount(w)} von ${MAX_FOOD}`;
    el.querySelectorAll<HTMLButtonElement>("[data-f]").forEach((b) => (b.disabled = full));
  };
  el.querySelectorAll<HTMLButtonElement>("[data-f]").forEach((b) =>
    b.addEventListener("click", () => {
      say(shop(w, b.dataset.f as Food), 3);
      refresh();
      sound.page();
    }),
  );
  refresh();
}

function openGift() {
  if (!world) return;
  const w = world;
  const all = giftChoices(w);
  const left = all.filter((g) => !giftUsed(w, g)).length;
  const el = drawer(
    `<h2>🎁 Geschenk</h2><p>${left ? "Was möchtest du schenken? Jedes Geschenk einmal am Tag." : `Heute hat ${words(w).er} schon alles bekommen. Morgen wieder!`}</p>
    <div class="wh-choices wh-gifts">${all
      .map(
        (g) =>
          `<button class="wh-btn" type="button" data-g="${g}" ${giftUsed(w, g) ? "disabled" : ""}>${GIFTS[g].icon} ${GIFTS[g].name}${g === "flugzeug" && w.planeModel === "geschenkt" ? ` – gehört jetzt ${words(w).demWichtel} ✓` : ""}</button>`,
      )
      .join("")}</div>`,
    "Geschenk",
  );
  el.querySelectorAll<HTMLButtonElement>("[data-g]").forEach((b) =>
    b.addEventListener("click", () => {
      say(giveGift(w, b.dataset.g as Gift), 5);
      sound.knock();
      closeDrawer();
    }),
  );
}

/**
 * Stadtbummel-Ablauf (WH-AK-40) aus der Restzeit: an der Tür, hin zum Laden, dort stehen,
 * zurück, wieder an der Tür. along = 0 (Tür) … 1 (Laden).
 */
function townPhase(a: { left: number }) {
  const p = Math.max(0, Math.min(1, 1 - a.left / activityInfo("stadt").seconds));
  const along =
    p < 0.08 ? 0 : p < 0.4 ? (p - 0.08) / 0.32 : p < 0.6 ? 1 : p < 0.92 ? 1 - (p - 0.6) / 0.32 : 0;
  return {
    p,
    along,
    walking: (p >= 0.08 && p < 0.4) || (p >= 0.6 && p < 0.92),
    atShop: p >= 0.4 && p < 0.6,
  };
}

/** Tür im Bild angetippt: klopfen; beim dritten Mal in 5 s kommt er (WH-AK-36) */
function knockAt() {
  if (!world) return;
  sound.knock();
  doorWiggleUntil = clock + WIGGLE;
  toks.push({ at: clock, side: tokCount++ % 2 ? 1 : -1 });
  if (toks.length > 3) toks.shift();
  const r = knockDoor(world, knocks, clock);
  if (r === "kommt") say(activityInfo("tuer").text, 4);
  else if (r === "murmelt") say(KNOCK_SLEEPY, 5);
}

/** Klingelknopf neben der Tür (WH-AK-42): einmal reicht */
function ringAt() {
  if (!world) return;
  sound.ring();
  toks.push({ at: clock, side: 1, bell: true });
  if (toks.length > 3) toks.shift();
  const r = ringDoor(world, knocks, clock);
  if (r === "kommt") say("Wer klingelt denn da?", 4);
  else if (r === "murmelt") say(RING_SLEEPY, 5);
}

function openKnock() {
  if (!world) return;
  const w = world;
  sound.knock();
  // Wichteltür in der Kirchenstufe: kurz hinzoomen, sie geht einen Spalt auf (WH-AK-35)
  closeZoom();
  doorZoomUntil = clock + 3;
  doorOpenUntil = clock + 4;
  const asks: [Request, string][] = [
    ["musik", "🎵 Spiel etwas vor!"],
    ["basteln", "🔨 Bastel etwas!"],
    ["vorlesen", "📖 Lies vor!"],
    [
      "spielen",
      `🐾 Spiel mit ${PETS[w.pet] === "kleiner Drache" ? "dem Drachen" : PETS[w.pet] === "Igel" ? "dem Igel" : "der Katze"}!`,
    ],
    ["schlafen", "🌙 Geh schlafen!"],
    ["baden", "🛁 Geh doch baden!"],
    ["flugzeuge", "✈️ Schau mal die Flugzeuge!"],
    ["computer", "💻 Benutz den Computer!"],
    ["stadt", "🏙️ Geh in die Stadt!"],
    // nur, wenn er das Flugzeugmodell hat (WH-AK-43)
    ...(w.planeModel === "geschenkt"
      ? ([["modellflug", "✈️ Spiel mit dem Flugzeug!"]] as [Request, string][])
      : []),
  ];
  const el = drawer(
    `<h2>🚪 Anklopfen</h2><p>Worum möchtest du ${escapeHtml(w.name)} bitten?</p>
    <div class="wh-choices">${asks.map(([r, t]) => `<button class="wh-btn" type="button" data-r="${r}">${t}</button>`).join("")}</div>`,
    "Anklopfen",
  );
  el.querySelectorAll<HTMLButtonElement>("[data-r]").forEach((b) =>
    b.addEventListener("click", () => {
      const r = ask(w, b.dataset.r as Request);
      say(r.text, 5);
      if (r.ok && b.dataset.r === "musik") sound.melody();
      // am Computer (WH-AK-37): etwas zur nächsten Ankunft auf der Flugtafel
      if (r.ok && b.dataset.r === "computer") {
        const act = w.activity;
        void fetchBoard().then((rep) => {
          if (rep) boardReply = rep;
          if (world === w && w.activity === act) say(computerLine(rep), 5);
        });
      }
      closeDrawer();
    }),
  );
}

const TASKS: [string, string, () => void][] = [
  ["buersten", "🪮 Haustier bürsten", () => sound.brush()],
  ["giessen", "🪴 Pflanzen gießen", () => sound.water()],
  ["sortieren", "📚 Bücher sortieren", () => sound.page()],
  ["putzen", "🪟 Fenster putzen", () => sound.brush()],
];
let task: { id: string; started: number; done: boolean } | null = null;

/** Sorte ins Flugzeugbuch; ist es damit voll, gibt es das Flugzeugmodell (WH-AK-28/43) */
function seePlane(w: World, c: Category) {
  if (!notePlane(w, c)) return;
  const reward = rewardPlaneModel(w);
  say(`Neu im Flugzeugbuch: ${CATEGORY_NAMES[c]}!${reward ? ` ${reward}` : ""}`, reward ? 7 : 4);
  save(store, w);
}

/** Flugzeugbuch: alle Sorten, gesehene mit Bild (WH-AK-28) */
const planePics = new Map<Category, string>();
function openPlaneBook() {
  if (!world) return;
  const seen = world.planesSeen;
  const pic = (c: Category) => {
    if (!planePics.has(c)) planePics.set(c, planeCanvas(c, false).toDataURL());
    return planePics.get(c)!;
  };
  const el = drawer(
    `<h2>✈️ Flugzeugbuch</h2><p>${seen.length} von ${CATEGORIES.length} gesehen</p>
    <ul class="wh-planebook">${CATEGORIES.map((c) => {
      const has = seen.includes(c);
      return `<li class="${has ? "seen" : ""}"><img src="${pic(c)}" alt=""><span>${
        has ? CATEGORY_NAMES[c] : "?"
      }</span></li>`;
    }).join("")}</ul>
    ${
      world.planeModel === "keins"
        ? ""
        : `<p class="wh-reward">🎁 Belohnung: Flugzeugmodell ✈️${
            world.planeModel === "geschenkt" ? ` – gehört jetzt ${words(world).demWichtel}` : ""
          }</p>`
    }
    <p><small>Tipp ein Flugzeug am Himmel an, dann kommt es ins Buch.</small></p>`,
    "Flugzeugbuch",
  );
  sound.page();
  el.classList.add("wh-scroll");
}

function openCalm() {
  if (!world) return;
  const w = world;
  const el = drawer(
    `<h2>🕯️ Ruhe</h2>
    <button class="wh-btn wh-primary" type="button" data-m>Ruhemoment: Atme mit ${escapeHtml(w.name)}</button>
    <p class="wh-hint">Halte einen Knopf gedrückt – ganz in Ruhe.</p>
    <div class="wh-choices">${TASKS.map(([id, t]) => `<button class="wh-btn wh-hold" type="button" data-hold data-t="${id}">${t}<span class="wh-prog"></span></button>`).join("")}</div>`,
    "Ruhe",
  );
  el.querySelector("[data-m]")!.addEventListener("click", openBreath);
  el.querySelectorAll<HTMLButtonElement>("[data-t]").forEach((b) => {
    const id = b.dataset.t!;
    const start = (e: PointerEvent) => {
      e.preventDefault();
      sound.start();
      b.setPointerCapture?.(e.pointerId);
      task = { id, started: clock, done: false };
      TASKS.find((t) => t[0] === id)![2]();
    };
    const stop = () => {
      if (task?.id === id && !task.done) task = null;
      b.style.setProperty("--p", "0");
    };
    b.addEventListener("pointerdown", start);
    b.addEventListener("pointerup", stop);
    b.addEventListener("pointercancel", stop);
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
}

/** Ruhemoment: Laterne 5 s heller, 5 s dunkler (WH-AK-12) */
function openBreath() {
  calm = { kind: "ruhemoment", started: clock };
  const el = drawer(
    `<h2>Atme mit ${words(world ?? { girl: false }).demWichtel}</h2>
    <div class="wh-lantern" aria-hidden="true"><i></i></div>
    <p class="wh-breath" aria-live="polite">Einatmen</p>
    <button class="wh-btn wh-primary" type="button" data-done>Fertig</button>`,
    "Ruhemoment",
  );
  el.classList.add("wh-calm");
  el.querySelector("[data-x]")!.remove();
  el.querySelector("[data-done]")!.addEventListener("click", () => {
    if (world) befriend(world, 1);
    say("Das tat gut. Danke!", 4);
    closeDrawer();
  });
  calm = { kind: "ruhemoment", started: clock };
}

function openLetters() {
  if (!world) return;
  const w = world;
  const items = [...w.letters].reverse();
  const el = drawer(
    `<h2>✉️ Briefe</h2>${
      items.length
        ? `<ol class="wh-letters">${items
            .map(
              (l) =>
                `<li class="${l.read ? "" : "new"}"><b>Tag ${l.day}</b><p>${escapeHtml(l.text)}</p></li>`,
            )
            .join("")}</ol>`
        : "<p>Noch keine Briefe. Morgen vielleicht!</p>"
    }`,
    "Briefe",
  );
  sound.page();
  for (const l of w.letters) l.read = true;
  el.classList.add("wh-scroll");
}

/** Adventskalender: 24 Türchen, heute und verpasste gehen auf (WH-AK-38) */
function openAdvent() {
  const t = today();
  if (!world || !t || !season(t)) return;
  const w = world;
  const cal = calendar(w, t);
  const doors = Array.from({ length: 24 }, (_, i) => i + 1)
    .map((n) => {
      const o = cal.open.includes(n);
      return `<button class="wh-btn${o ? " open" : ""}" type="button" data-n="${n}" aria-label="Türchen ${n}${
        o ? " (offen)" : ""
      }">${o ? SURPRISE_ICON[surprise(n).kind] : n}</button>`;
    })
    .join("");
  const el = drawer(
    `<h2>📅 Adventskalender</h2><p>Jeden Tag ein Türchen – verpasste kannst du nachholen.</p>
    <div class="wh-advent">${doors}</div>`,
    "Adventskalender",
  );
  el.querySelectorAll<HTMLButtonElement>("[data-n]").forEach((b) =>
    b.addEventListener("click", () => {
      const r = openDoor(w, t, Number(b.dataset.n));
      say(r.text, 6);
      if (!r.ok) return;
      sound.page();
      save(store, w);
      openAdvent();
    }),
  );
}

function openSound() {
  if (!world) return;
  const w = world;
  const el = drawer(
    `<h2>🔈 Klang</h2>
    <label class="wh-field">Lautstärke <input type="range" min="0" max="100" value="${Math.round(w.volume * 100)}" aria-label="Lautstärke" /></label>
    <label class="wh-check"><input type="checkbox" ${w.muted ? "checked" : ""} aria-label="Stumm" /> Stumm</label>
    <p class="wh-hint">🎧 Am schönsten mit Kopfhörern.</p>`,
    "Klang",
  );
  const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
  const mute = el.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const apply = () => {
    w.volume = Number(range.value) / 100;
    w.muted = mute.checked;
    sound.setVolume(w.volume, w.muted);
    save(store, w);
    shareSound(raw, w.volume, w.muted);
  };
  range.addEventListener("input", apply);
  mute.addEventListener("change", apply);
}

$('[data-b="shop"]').addEventListener("click", tap(openShop));
$('[data-b="gift"]').addEventListener("click", tap(openGift));
$('[data-b="knock"]').addEventListener("click", tap(openKnock));
$('[data-b="calm"]').addEventListener("click", tap(openCalm));
$('[data-b="book"]').addEventListener("click", tap(openPlaneBook));
$('[data-b="letters"]').addEventListener("click", tap(openLetters));
$('[data-b="computer"]').addEventListener("click", tap(openBoard));
$('[data-b="advent"]').addEventListener("click", tap(openAdvent));
$('[data-b="houses"]').addEventListener("click", tap(openHouses));
$('[data-b="sound"]').addEventListener("click", tap(openSound));
$('[data-b="menu"]').addEventListener("click", (e) => {
  e.stopPropagation();
  sound.start();
  setMenu(!menuOpen());
});
// Tipp daneben schließt das Menü
window.addEventListener("pointerdown", (e) => {
  const t = e.target as HTMLElement;
  if (menuOpen() && !t.closest(".wh-bar") && !t.closest('[data-b="menu"]')) setMenu(false);
});

window.addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement)?.tagName === "INPUT") return;
  if (e.code === "Escape") {
    if (boardView) return closeBoard();
    if (paused) return setPaused(false);
    if (menuOpen()) return setMenu(false);
    if (overlay && world) return closeDrawer();
    if (zoom.room) closeZoom();
    return;
  }
  if (!world || overlay || paused) return;
  const k = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].indexOf(e.code);
  if (k >= 0) [openShop, openGift, openKnock, openCalm, openLetters][k]!();
});

// --- Computer auf dem Dachboden: Flugtafel Düsseldorf (WH-AK-30) ---------------------
let boardView: BoardView | null = null;
let boardTimer = 0;
/** Test-Hook: gestellte Antwort (undefined = echt abfragen) */
let boardStub: BoardReply | null | undefined;
let boardReply: BoardReply | null = null;
/** Schreibtisch mit Computer (Bildschirm-Rechteck zum Antippen), nur mit offenem Dachboden */
let deskHit: { x: number; y: number; w: number; h: number } | null = null;
async function fetchBoard(): Promise<BoardReply | null> {
  if (boardStub !== undefined) return boardStub;
  if (!BOARD_URL) return null;
  try {
    const r = await fetch(BOARD_URL, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as BoardReply;
    return j && Array.isArray(j.arrivals) && Array.isArray(j.departures) ? j : null;
  } catch {
    return null;
  }
}
async function refreshBoard() {
  const view = boardView;
  if (!view) return;
  const r = await fetchBoard();
  boardReply = r;
  if (boardView === view) view.show(r, Date.now());
}
function openBoard() {
  // seit 1.15 auch ohne Dachboden (WH-AK-37)
  if (!world || paused || boardView) return;
  closeDrawer();
  const view = createBoard(closeBoard);
  boardView = view;
  layer.append(view.el);
  view.el.querySelector<HTMLButtonElement>('[data-a="close"]')!.focus();
  view.show(boardReply, Date.now());
  void refreshBoard();
  boardTimer = window.setInterval(() => void refreshBoard(), 30_000);
  if (world.activity.kind !== "schlafen" && Math.random() < 0.5)
    say("Mal sehen, wer gerade in Düsseldorf landet!", 4);
}
function closeBoard() {
  window.clearInterval(boardTimer);
  boardView?.el.remove();
  boardView = null;
}

// --- Pause ----------------------------------------------------------------------
const pauseEl = document.createElement("div");
pauseEl.className = "wh-pause";
pauseEl.hidden = true;
pauseEl.innerHTML = `<button class="wh-btn wh-primary" type="button">Weiterspielen</button>`;
pauseEl.querySelector("button")!.addEventListener("click", () => setPaused(false));
layer.append(pauseEl);
function setPaused(v: boolean) {
  if (!world) return;
  paused = v;
  pauseEl.hidden = !v;
  if (v) {
    save(store, world);
    task = null;
  }
}
window.addEventListener("blur", () => setPaused(true));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPaused(true);
});
window.addEventListener("pagehide", () => world && save(store, world));

// --- Zeit ------------------------------------------------------------------------
function tick(dt: number) {
  clock += dt;
  // solange die Flugtafel offen ist, ist das Spiel pausiert (WH-AK-30)
  if (!world || paused || boardView) return;
  const w = world;
  // Die Tätigkeit läuft erst, wenn er angekommen ist (sonst wäre sie bei langen Wegen schon vorbei)
  const before = w.activity;
  const prevT = w.t;
  const text = step(w, dt);
  // Kirchenglocke zur Mittagszeit, einmal je Spieltag (WH-AK-35)
  if (bellRings(prevT, w.t)) {
    bells++;
    sound.bell();
  }
  if (walker.moving && w.activity === before) before.left += dt;
  // Mahlzeiten und der leere Schrank sind wichtig: die sagt er immer (WH-AK-34)
  const important =
    w.activity !== before &&
    (w.activity.kind === "leer" ||
      w.activity.meal !== undefined ||
      before.kind === "tuer" ||
      before.kind === "stadt");
  // Stadtbummel (WH-AK-40): Tür auf beim Raus- und Reingehen, am Laden etwas sagen, ✕ zeigen
  const out =
    w.activity.kind === "stadt" && arrivedFor === w.activity ? townPhase(w.activity) : null;
  if (out && (out.p < 0.1 || out.p > 0.9)) doorOpenUntil = Math.max(doorOpenUntil, clock + 0.3);
  if (out && out.atShop && shopSaidFor !== w.activity && w.activity.shop) {
    shopSaidFor = w.activity;
    say(SHOP_LINES[w.activity.shop], 5);
  }
  const fol = following();
  if (fol !== wasFollowing) {
    wasFollowing = fol;
    $(".wh-zoombar").hidden = !fol && !zoom.room;
    if (fol) $('[data-b="zoomlight"]').hidden = true;
  }
  // an der Tür angekommen: Tür auf, hinzoomen, rausschauen (WH-AK-36)
  peeking = w.activity.kind === "tuer" && arrivedFor === w.activity;
  if (peeking) {
    doorOpenUntil = Math.max(doorOpenUntil, clock + 0.6);
    doorZoomUntil = Math.max(doorZoomUntil, clock + 0.6);
    // erst links und rechts schauen, dann (noch an der Tür) schimpfen
    if (w.activity.left < 3.5 && nobodyFor !== w.activity) {
      nobodyFor = w.activity;
      say(w.activity.bell ? RING_NOBODY : NOBODY, 5);
    }
  }
  // „Niemand da“ hat er schon an der Tür gesagt (WH-AK-36)
  const saidAtDoor = (text === NOBODY || text === RING_NOBODY) && nobodyFor === before;
  if (text && !saidAtDoor && (clock > bubbleUntil || important)) say(text, important ? 5 : 4);
  // Heiligabend: einmal „Frohe Weihnachten!“ (WH-AK-38)
  const td = today();
  const xmas = td ? xmasGreeting(w, td) : null;
  if (xmas) say(xmas, 5);
  // leerer Schrank zur Mahlzeit: 🧺 leuchtet sanft, bis eingekauft wird (WH-AK-34)
  for (const b of ["shop", "menu"])
    $(`[data-b="${b}"]`).classList.toggle("wh-glow", w.wantsShopping);
  // angekommen: nachts Licht an, zum Schlafen aus (WH-AK-24)
  if (arrivedFor === w.activity && lightFor !== w.activity) {
    lightFor = w.activity;
    const said = autoLight(w);
    if (said) {
      sound.click();
      say(said, 3);
    }
  }
  // Flugzeuge: ruhig weiterziehen lassen; der Wichtel sagt ab und zu etwas dazu
  const before2 = traffic.planes.length;
  const remark = updateSky(traffic, dt);
  if (traffic.planes.length > before2) sound.plane();
  if (remark && clock > bubbleUntil && w.activity.kind !== "schlafen") say(remark, 4);
  // Flugzeuge beobachten (WH-AK-23): angekommen → zum echten Flugzeug etwas sagen; war der
  // Himmel leer und kommt dann eins, noch einmal
  if (w.activity.kind === "flugzeuge" && arrivedFor === w.activity) {
    const n = traffic.planes.length;
    if (watch.activity !== w.activity || (watch.empty && n > 0)) {
      watch.activity = w.activity;
      watch.empty = n === 0;
      say(watchRemark(traffic.planes, isNight(w.t), w.activity.room === "dachboden"), 6);
    }
  }
  // mit dem Modell spielen, während ein echtes Flugzeug vorbeizieht (WH-AK-43)
  if (
    w.activity.kind === "modellflug" &&
    arrivedFor === w.activity &&
    traffic.planes.length > 0 &&
    clock - mineSaidAt > 120 &&
    clock > bubbleUntil
  ) {
    mineSaidAt = clock;
    say("Guck, genau wie meins!", 4);
  }
  updateScope(w);
  // Ruhe-Tätigkeit durch Halten (3 s)
  if (task && !task.done) {
    const p = Math.min(1, (clock - task.started) / 3);
    overlay
      ?.querySelector<HTMLElement>(`[data-t="${task.id}"]`)
      ?.style.setProperty("--p", String(p));
    if (p >= 1) {
      task.done = true;
      befriend(w, 0.5);
      if (task.id === "buersten") w.needs.fun = Math.min(100, w.needs.fun + 5);
      say(
        task.id === "buersten"
          ? "Schnurr … das mag es."
          : task.id === "giessen"
            ? "Die Pflanzen freuen sich."
            : task.id === "sortieren"
              ? "So ordentlich!"
              : "Jetzt sieht man die Wolken wieder.",
        4,
      );
    }
  }
  // leise Umgebung
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = 4 + Math.random() * 6;
    const d = timeOfDay(w.t);
    if (d > 0.12 && d < 0.35) sound.bird();
    else if (d > 0.62 && d < 0.75) sound.cricket();
    if (w.activity.kind === "lesen" || isNight(w.t))
      for (let k = 0; k < 3; k++) setTimeout(() => sound.crackle(), k * 220);
  }
  sound.setRain(rainy(w));
  saveTimer += dt;
  if (saveTimer > 5) {
    saveTimer = 0;
    save(store, w);
  }
  updateHud();
}

/** Wetter je Tag (immer gleich für denselben Tag) */

function updateHud() {
  const w = world!;
  for (const k of ["hunger", "energy", "fun", "clean"] as const) {
    const el = $(`[data-n="${k}"]`);
    el.querySelector<HTMLElement>("b")!.style.width = `${Math.round(w.needs[k])}%`;
    el.classList.toggle("low", w.needs[k] < 25);
  }
  const d = timeOfDay(w.t);
  h("day").textContent =
    `${isNight(w.t) ? "🌙" : d < 0.25 ? "🌅" : d > 0.62 ? "🌇" : "☀️"} Tag ${dayOf(w.t) + 1}`;
  h("heart").textContent = `💛 ${Math.floor(w.friendship)}`;
  const unread = w.letters.filter((l) => !l.read).length;
  h("unread").hidden = unread === 0;
  h("dot").hidden = unread === 0;
  h("unread").textContent = String(unread);
  if (calm && overlay) {
    const s = clock - calm.started;
    const lvl = lanternLevel(s / slow);
    overlay.querySelector<HTMLElement>(".wh-lantern i")!.style.opacity = String(0.25 + 0.75 * lvl);
    overlay.querySelector<HTMLElement>(".wh-lantern i")!.style.transform =
      `scale(${0.85 + 0.25 * lvl})`;
    overlay.querySelector<HTMLElement>(".wh-breath")!.textContent = breathPhase(s / slow);
  }
}

/** Teleskop-Blick (WH-AK-29): beim Beobachten vom Dachboden das erste Flugzeug groß */
const scopePics = new Map<string, string>();
let scopeKey = "";
function updateScope(w: World) {
  const el = $(".wh-scope");
  const pl = traffic.planes[0];
  const show =
    w.activity.kind === "flugzeuge" &&
    w.activity.room === "dachboden" &&
    arrivedFor === w.activity &&
    !!pl;
  if (!show || !pl) {
    el.hidden = true;
    scopeKey = "";
    return;
  }
  const night = isNight(w.t);
  const key = `${pl.id}-${night}`;
  el.hidden = false;
  if (key === scopeKey) return;
  scopeKey = key;
  const pic = `${pl.flight.cat}-${night}`;
  if (!scopePics.has(pic)) scopePics.set(pic, planeCanvas(pl.flight.cat, night).toDataURL());
  const img = el.querySelector("img")!;
  img.src = scopePics.get(pic)!;
  img.style.transform = pl.dir < 0 ? "scaleX(-1)" : "";
  el.classList.toggle("night", night);
  const n = nameOf(pl.flight);
  const name = `${n.charAt(0).toUpperCase()}${n.slice(1)}`;
  el.querySelector("figcaption")!.textContent = pl.flight.airline
    ? `${name} · ${pl.flight.airline}`
    : name;
}

// --- Grafik ---------------------------------------------------------------------
/** Wichteltür in der untersten Kirchenstufe (WH-AK-35): Fläche fürs Zoomen, offen bis */
let doorHit: { x: number; y: number; w: number; h: number } | null = null;
let bellHit: { x: number; y: number; w: number; h: number } | null = null;
let doorOpenUntil = 0;
let doorZoomUntil = 0;
let doorP = 0;
/** Wichteltür in Hausplan-Koordinaten (unten Mitte), fürs Rausschauen (WH-AK-36) */
let doorAt: { x: number; y: number } | null = null;
/** dreimal klopfen (WH-AK-36): Klopfer, Wackeln, schaut er gerade raus? */
const knocks = newKnocks();
let doorWiggleUntil = 0;
const WIGGLE = 0.6;
/** Comic-Blasen „TOK!“ je Klopfer (WH-AK-36), abwechselnd links und rechts */
const TOK_SECONDS = 0.9;
const toks: { at: number; side: number; bell?: boolean }[] = [];
let tokCount = 0;
let peeking = false;
/** Stadtbummel (WH-AK-40): wo er draußen gerade ist (null = drinnen), Folgen abgeschaltet für */
let outsideX: number | null = null;
let followOff: unknown = null;
let followBox: { x: number; y: number; w: number; h: number } | null = null;
let shopSaidFor: unknown = null;
let wasFollowing = false;
const following = () => outsideX !== null && !!world && followOff !== world.activity;
let nobodyFor: unknown = null;
/** Laptop im Wohnzimmer zum Antippen (WH-AK-37) */
let laptopHit: { x: number; y: number; w: number; h: number } | null = null;
/** spielt er gerade sichtbar mit dem Flugzeugmodell? (Test-Hook, WH-AK-44) */
let planeFlying = false;

/**
 * Kleines Flugzeugmodell (WH-AK-43): weiß mit rotem Streifen, ~14 Einheiten lang.
 * (cx, by) = Mitte unten, dir = Flugrichtung (1 rechts, -1 links).
 */
function modelPlane(
  F: (x: number, y: number, w: number, h: number, c: number, a?: number) => void,
  cx: number,
  by: number,
  dir: number,
) {
  const R = (x: number, y: number, w: number, h: number, c: number) =>
    F(dir > 0 ? cx + x : cx - x - w, by + y, w, h, c);
  R(-7, -5, 14, 3, 0xf4f6f7); // Rumpf
  R(7, -4, 1, 2, 0xdfe4e8); // Nase
  R(-7, -8, 2, 3, 0xc0392b); // Leitwerk
  R(-6, -3, 12, 1, 0xc0392b); // Streifen
  R(-1, -2, 5, 2, 0x9aa7b0); // Flügel
  for (let i = 0; i < 3; i++) R(1 + i * 2, -5, 1, 1, 0x5dade2); // Fenster
}
/** wie oft die Glocke geläutet hat (Test-Hook) */
let bells = 0;
type Rect = (x: number, y: number, w: number, h: number, c: number, a?: number) => void;

/** Wo die Läden stehen (Mitte, Hausplan-Koordinaten), für den Stadtbummel (WH-AK-40) */
const shopX = (shop: Shop, W0: number) => (shop === "baeckerei" ? 33 : W0 - 35);
/** Kleine Stadt: Bäckerei links, Spielzeugladen rechts, dazwischen Stadthäuser; frei gezeichnet */
function drawTown(
  R: Rect,
  g: Phaser.GameObjects.Graphics,
  X: (x: number) => number,
  Y: (y: number) => number,
  W0: number,
  cx: number,
  surf: number,
  night: boolean,
  december: boolean,
) {
  const warm = 0xffd98a;
  const glass = night ? warm : 0xbcd8ec;
  const house = (x: number, w: number, h: number, wall: number, roof: number) => {
    R(x, surf - h, w, h, night ? mixDark(wall) : wall);
    g.fillStyle(night ? mixDark(roof) : roof, 1);
    g.fillTriangle(
      X(x - 3),
      Y(surf - h),
      X(x + w / 2),
      Y(surf - h - w * 0.42),
      X(x + w + 3),
      Y(surf - h),
    );
    R(x + 6, surf - h + 7, 8, 8, glass, night ? 0.9 : 1);
    R(x + w - 14, surf - h + 7, 8, 8, glass, night ? 0.9 : 1);
    R(x + w / 2 - 5, surf - 14, 10, 14, 0x6b4a2e);
  };
  // Bäckerei mit Brezel-Schild
  house(6, 54, 46, 0xf0d9a8, 0xb5532f);
  R(10, surf - 22, 14, 10, glass);
  R(11, surf - 15, 4, 2, 0xc58a3a);
  R(17, surf - 15, 5, 2, 0xc58a3a);
  g.lineStyle(2, 0x9a5a22, 1);
  g.strokeCircle(X(48), Y(surf - 28), 4);
  R(45, surf - 34, 6, 1, 0x3a3a44);
  // Spielzeugladen mit bunten Sachen im Fenster
  const tx = W0 - 62;
  house(tx, 54, 42, 0xcfe0f0, 0x3f6fb5);
  R(tx + 34, surf - 20, 16, 11, glass);
  R(tx + 36, surf - 14, 4, 4, 0xe04b4b);
  R(tx + 42, surf - 15, 3, 5, 0xf6c400);
  R(tx + 46, surf - 13, 3, 3, 0x27ae60);
  // weitere Stadthäuser, wo Platz ist (Querformat)
  const leftEnd = cx - 134;
  if (leftEnd - 66 >= 44) {
    if (december) {
      // Weihnachtsmarkt-Stand mit Lichterkette
      const mx = 70;
      R(mx, surf - 18, 40, 18, 0x8a5a2e);
      g.fillStyle(0xc0392b, 1);
      g.fillTriangle(X(mx - 4), Y(surf - 18), X(mx + 20), Y(surf - 34), X(mx + 44), Y(surf - 18));
      for (let i = 0; i < 6; i++)
        R(mx + 2 + i * 7, surf - 19, 2, 2, [warm, 0xff5a5a, 0x4fc3f7][i % 3]!);
      R(mx + 6, surf - 12, 28, 3, 0xf2e2c0);
    } else house(70, Math.min(54, leftEnd - 72), 52, 0xe8c9b0, 0x7a4a3a);
  }
  const rightStart = cx + 118;
  if (tx - 6 - rightStart >= 44)
    house(rightStart, Math.min(54, tx - 8 - rightStart), 50, 0xd9e2c4, 0x6a7a3a);
}
const mixDark = (c: number) => {
  const r = (c >> 16) & 255;
  const g = (c >> 8) & 255;
  const b = c & 255;
  return (Math.round(r * 0.45) << 16) | (Math.round(g * 0.45) << 8) | Math.round(b * 0.5);
};

/** Reformationskirche mit Stufen und Wichteltür; frei gezeichnet (WH-AK-35) */
function drawChurch(
  R: Rect,
  g: Phaser.GameObjects.Graphics,
  X: (x: number) => number,
  Y: (y: number) => number,
  k: number,
  cx: number,
  surf: number,
  night: boolean,
) {
  const stone = night ? 0x7d7468 : 0xe2d6bd;
  const stoneDark = night ? 0x5e574e : 0xc2b496;
  const joint = night ? 0x4e483f : 0xb9aa8c;
  const warm = 0xffd98a;
  // Turm rechts (hinter der Fassade), mit Spitzdach und Uhr
  const tx0 = cx + 70;
  const tw = 42;
  const tTop = surf - 40 - 150;
  R(tx0, tTop, tw, 150, stoneDark);
  for (let y = tTop + 6; y < surf - 40; y += 8) R(tx0, y, tw, 1, joint);
  g.fillStyle(night ? 0x2f4a48 : 0x4f7d74, 1);
  g.fillTriangle(X(tx0 - 4), Y(tTop), X(tx0 + tw / 2), Y(tTop - 56), X(tx0 + tw + 4), Y(tTop));
  R(tx0 + tw / 2 - 1, tTop - 66, 2, 12, night ? 0x8a7a40 : 0xc9a227);
  R(tx0 + tw / 2 - 4, tTop - 62, 8, 2, night ? 0x8a7a40 : 0xc9a227);
  g.fillStyle(night ? 0xcfc6b0 : 0xf4f0e6, 1);
  g.fillCircle(X(tx0 + tw / 2), Y(tTop + 24), 9 * k);
  g.lineStyle(1.5 * k, 0x3a3a44, 1);
  g.lineBetween(X(tx0 + tw / 2), Y(tTop + 24), X(tx0 + tw / 2), Y(tTop + 18));
  g.lineBetween(X(tx0 + tw / 2), Y(tTop + 24), X(tx0 + tw / 2 + 5), Y(tTop + 24));
  R(tx0 + tw / 2 - 3, tTop + 46, 6, 16, night ? warm : 0x3a3a50, night ? 0.75 : 1);
  // Fassade mit Giebel
  const fx0 = cx - 85;
  const fw = 170;
  const fTop = surf - 40 - 88;
  R(fx0, fTop, fw, 88, stone);
  for (let y = fTop + 7, row = 0; y < surf - 40; y += 8, row++) {
    R(fx0, y, fw, 1, joint);
    for (let x = fx0 + (row % 2) * 8; x < fx0 + fw; x += 16) R(x, y - 7, 1, 7, joint, 0.6);
  }
  g.fillStyle(stone, 1);
  g.fillTriangle(X(fx0 - 4), Y(fTop + 1), X(cx), Y(fTop - 42), X(fx0 + fw + 4), Y(fTop + 1));
  R(fx0 - 4, fTop - 2, fw + 8, 3, stoneDark);
  // Fenster: hohe Bogenfenster links und rechts, Rundfenster über dem Portal
  const glass = night ? warm : 0x6f8fb8;
  for (const wx of [cx - 58, cx + 46]) {
    R(wx, fTop + 22, 12, 36, glass, night ? 0.8 : 1);
    g.fillStyle(glass, night ? 0.8 : 1);
    g.fillCircle(X(wx + 6), Y(fTop + 22), 6 * k);
    R(wx + 5, fTop + 16, 2, 42, stoneDark);
  }
  g.fillStyle(stoneDark, 1);
  g.fillCircle(X(cx), Y(fTop - 8), 12 * k);
  g.fillStyle(glass, night ? 0.85 : 1);
  g.fillCircle(X(cx), Y(fTop - 8), 9 * k);
  R(cx - 9, fTop - 9, 18, 2, stoneDark);
  R(cx - 1, fTop - 17, 2, 18, stoneDark);
  if (night) {
    g.fillStyle(warm, 0.1);
    g.fillCircle(X(cx), Y(fTop + 30), 70 * k);
  }
  // Hauptportal mit Bogen
  const py = surf - 40;
  g.fillStyle(stoneDark, 1);
  g.fillCircle(X(cx), Y(py - 42), 21 * k);
  R(cx - 21, py - 42, 42, 42, stoneDark);
  g.fillStyle(night ? 0x4a2e18 : 0x7a4a26, 1);
  g.fillCircle(X(cx), Y(py - 40), 17 * k);
  R(cx - 17, py - 40, 34, 40, night ? 0x4a2e18 : 0x7a4a26);
  R(cx - 1, py - 56, 2, 56, night ? 0x2e1c10 : 0x5a3418);
  for (const hy of [py - 30, py - 12]) {
    R(cx - 15, hy, 12, 2, 0x3a3a44);
    R(cx + 3, hy, 12, 2, 0x3a3a44);
  }
  R(cx - 5, py - 22, 2, 3, 0xc9a227);
  R(cx + 3, py - 22, 2, 3, 0xc9a227);
  // Treppenstufen zum Portal: unten eine hohe Stufe (mit Wichteltür), darüber drei flache
  const steps = [
    [256, 16],
    [228, 8],
    [204, 8],
    [180, 8],
  ] as const;
  let sy = surf;
  for (const [sw, sh] of steps) {
    R(cx - sw / 2, sy - sh, sw, sh, stoneDark);
    R(cx - sw / 2, sy - sh, sw, 2, stone);
    sy -= sh;
  }
  // Wichteltür in der untersten Stufe, links vom Portal
  // Klopfen (WH-AK-36): die Tür wackelt deutlich hin und her (3 Schwünge je Sekunde, klingt ab)
  const wl = doorWiggleUntil - clock;
  const wig = wl > 0 ? 2.4 * Math.sin((WIGGLE - wl) * 2 * Math.PI * 3) * (wl / WIGGLE) : 0;
  const dx = cx - 70 + wig;
  const open = clock < doorOpenUntil;
  doorAt = { x: cx - 70, y: surf };
  g.fillStyle(night ? 0x3a2a1c : 0x5a3a22, 1);
  g.fillCircle(X(dx), Y(surf - 9), 6.5 * k);
  R(dx - 6.5, surf - 9, 13, 9, night ? 0x3a2a1c : 0x5a3a22);
  if (open) {
    g.fillStyle(warm, 0.95);
    g.fillCircle(X(dx), Y(surf - 9), 5 * k);
    R(dx - 5, surf - 9, 10, 9, warm, 0.95);
    R(dx - 5, surf - 13, 4, 13, night ? 0x6a4424 : 0x8a5a2e);
  } else {
    g.fillStyle(night ? 0x6a4424 : 0x8a5a2e, 1);
    g.fillCircle(X(dx), Y(surf - 9), 5 * k);
    R(dx - 5, surf - 9, 10, 9, night ? 0x6a4424 : 0x8a5a2e);
    R(dx - 0.5, surf - 13, 1, 13, night ? 0x4a2e18 : 0x6a4424);
    R(dx + 2, surf - 6, 2, 2, 0xc9a227);
  }
  // Klingelknopf links neben der Tür (WH-AK-42)
  const rung = toks.some((t) => t.bell && clock - t.at < 0.3);
  R(cx - 70 - 12, surf - 11, 4, 5, 0xb08d3c);
  g.fillStyle(rung ? 0xfff3a0 : 0xf2c94c, 1);
  g.fillCircle(X(cx - 70 - 10), Y(surf - 8.5), 1.3 * k);
  bellHit = { x: X(cx - 70 - 22), y: Y(surf - 20), w: 20 * k, h: 22 * k };
  // Laterne neben der Tür
  R(dx + 9, surf - 15, 4, 5, night ? warm : 0xf2e2a0, night ? 0.95 : 0.8);
  R(dx + 9, surf - 16, 4, 1, 0x3a3a44);
  if (night || open) {
    g.fillStyle(warm, night ? 0.18 : 0.12);
    g.fillCircle(X(dx + 6), Y(surf - 10), 16 * k);
  }
  doorHit = { x: X(cx - 70 - 34), y: Y(surf - 44), w: 68 * k, h: 52 * k };
}

// Hausplan je nach Bildformat (WH-AK-13); wird in draw() neu bestimmt
let L: Layout = layoutFor(480, 600);
let GROUND = 520;
const houseW = () => houseWidth(L);
const floorY = (f: number) => GROUND - (f + 1) * L.floorH; // Oberkante der Etage
const roomX = (r: Room) => colX(L, L.rooms[r].col);
const roomCenter = (r: Room) => ({
  x: r === "dachboden" ? L.width / 2 : roomX(r) + L.roomW / 2,
  y: floorY(L.rooms[r].floor) + L.floorH - 8,
});
const stairX = () => stairMid(L);
/** Raumflächen im Bild zum Antippen (Raum-Ansicht, WH-AK-33) */
let roomHits: { r: Room; x: number; y: number; w: number; h: number }[] = [];
let atticHit: { r: Room; x: number; y: number; w: number; h: number } | null = null;
/** für welche Tätigkeit er schon angekommen ist bzw. schon Licht gemacht hat */
let arrivedFor: unknown = null;
let lightFor: unknown = null;
/** wie oft er gerade im Treppenhaus war (für Tests) */
let stairSteps = 0;
const WALLS: Record<Room, number> = {
  kueche: 0xe9d8b4,
  wohnzimmer: 0xd9c6a5,
  werkstatt: 0xcdb48e,
  bad: 0xc9dde0,
  musik: 0xe2cfe0,
  schlafzimmer: 0xc9cfe8,
  dachboden: 0xb89a74,
};
const mix = (a: number, b: number, t: number) => {
  const ca = Phaser.Display.Color.IntegerToColor(a);
  const cb = Phaser.Display.Color.IntegerToColor(b);
  return Phaser.Display.Color.GetColor(
    Math.round(ca.red + (cb.red - ca.red) * t),
    Math.round(ca.green + (cb.green - ca.green) * t),
    Math.round(ca.blue + (cb.blue - ca.blue) * t),
  );
};
/** Zahl der gezeigten Bilder (WH-AK-16, für Tests) */
let spritesShown = 0;
/** sitzt er gerade in der Wanne? (WH-AK-17, für Tests) */
let bathingShown = false;
const walker = { x: 0, y: 0, init: false, facing: 1, moving: false, climbing: false };

/** Vorrat als kleines Bild im Schrank (WH-AK-34) */
function pantryItem(
  F: (x: number, y: number, w: number, h: number, c: number, a?: number) => void,
  f: Food,
  x: number,
  y: number,
) {
  switch (f) {
    case "brot":
      F(x, y + 2, 4, 4, 0xc68642);
      F(x + 1, y + 1, 2, 1, 0xd9a066);
      break;
    case "gemuese":
      F(x + 1, y + 2, 2, 4, 0xe67e22);
      F(x + 1, y, 2, 2, 0x3f8a3a);
      break;
    case "obst":
      F(x, y + 2, 4, 4, 0xc0392b);
      F(x + 2, y + 1, 1, 1, 0x5b3a1e);
      F(x + 1, y + 3, 1, 1, 0xf5b7b1);
      break;
    case "kuchen":
      F(x, y + 3, 4, 3, 0xf5cba7);
      F(x, y + 2, 4, 1, 0xf78fb3);
      F(x + 1, y + 1, 1, 1, 0xc0392b);
      break;
    case "suppe":
      F(x, y + 1, 4, 5, 0xf1c40f);
      F(x, y + 1, 4, 1, 0xc0392b);
      F(x, y + 3, 1, 2, 0xfbe08a);
      break;
  }
}

/** Raum-Ansicht (Feedback fb_or7jv764, WH-AK-33): weich auf einen Raum zoomen, alles läuft live */
const zoom = { room: null as Room | null, p: 0, dir: 0 as -1 | 0 | 1, greeted: -999 };
const ZOOM_SECONDS = 0.8;
function openZoom(r: Room) {
  zoom.room = r;
  zoom.dir = 1;
  if (reduced) zoom.p = 1;
  $(".wh-zoombar").hidden = false;
  $('[data-b="zoomlight"]').hidden = !hasLight(r);
  sound.click();
  // ist er gerade dort, grüßt er (höchstens einmal je Minute)
  if (
    world &&
    world.activity.room === r &&
    clock - zoom.greeted > 60 &&
    arrivedFor === world.activity
  ) {
    zoom.greeted = clock;
    say("Oh, hallo! Schaust du mir zu?", 3);
  }
}
function closeZoom() {
  if (!zoom.room) return;
  zoom.dir = -1;
  if (reduced) zoom.p = 0;
  $(".wh-zoombar").hidden = true;
}
$('[data-b="zoomclose"]').addEventListener("click", (e) => {
  e.stopPropagation();
  // beim Stadtbummel: nicht mehr folgen, wieder das ganze Bild (WH-AK-40)
  if (following() && world) {
    followOff = world.activity;
    if (!zoom.room) $(".wh-zoombar").hidden = true;
    return;
  }
  closeZoom();
});
$('[data-b="zoomlight"]').addEventListener("click", (e) => {
  e.stopPropagation();
  if (!world || !zoom.room) return;
  toggleLight(world, zoom.room);
  sound.click();
  save(store, world);
});
let mainCam: Phaser.Cameras.Scene2D.Camera | null = null;
/** Hausbild → Bildschirmpunkt (berücksichtigt die Raum-Ansicht) */
function toScreen(x: number, y: number) {
  const c = document.querySelector("canvas")!.getBoundingClientRect();
  const cam = mainCam;
  if (!cam) return { x: c.left + x, y: c.top + y };
  return {
    x: c.left + (x - cam.worldView.x) * cam.zoom,
    y: c.top + (y - cam.worldView.y) * cam.zoom,
  };
}
/** Lichtschalter zum Antippen (größer als gezeichnet, damit man ihn trifft) */
let switchHits: { r: Room; x: number; y: number; w: number; h: number }[] = [];

class HouseScene extends Phaser.Scene {
  g!: Phaser.GameObjects.Graphics;
  fg!: Phaser.GameObjects.Graphics;
  /** vor dem Wichtel: Wannenrand und Schaum (WH-AK-17) */
  fx!: Phaser.GameObjects.Graphics;
  bubble!: Phaser.GameObjects.Text;
  tokTexts: Phaser.GameObjects.Text[] = [];
  imgs = new Map<string, Phaser.GameObjects.Image>();
  seen = new Set<string>();
  constructor() {
    super("house");
  }
  create() {
    mainCam = this.cameras.main;
    this.g = this.add.graphics().setDepth(0);
    this.fg = this.add.graphics().setDepth(2.5);
    this.fx = this.add.graphics().setDepth(3.5);
    // Flugzeug antippen → kleine Sprechblase mit Typ und Landung/Start
    const tip = document.querySelector<HTMLElement>(".wh-planetip")!;
    let tipTimer = 0;
    this.game.canvas.addEventListener("pointerdown", (e) => {
      const r = this.game.canvas.getBoundingClientRect();
      // bei der Raum-Ansicht ist die Kamera gezoomt: Bildschirm → Hausbild
      const wp = this.cameras.main.getWorldPoint(
        ((e.clientX - r.left) * this.scale.width) / r.width,
        ((e.clientY - r.top) * this.scale.height) / r.height,
      );
      const x = wp.x;
      const y = wp.y;
      const hit = planeHits.find((p) => Math.abs(p.x - x) < p.w && Math.abs(p.y - y) < p.h);
      const box = (q: { x: number; y: number; w: number; h: number } | null) =>
        !!q && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
      // direkt an die Wichteltür klopfen (WH-AK-36)
      if (!hit && world && !paused && box(bellHit)) {
        ringAt();
        return;
      }
      if (!hit && world && !paused && box(doorHit)) {
        knockAt();
        return;
      }
      // Adventskalender an der Wand (WH-AK-38)
      if (!hit && world && !paused && box(calHit)) {
        sound.click();
        openAdvent();
        return;
      }
      // Laptop im Wohnzimmer öffnet die Flugtafel (WH-AK-37)
      if (!hit && world && !paused && box(laptopHit)) {
        sound.start();
        openBoard();
        return;
      }
      if (!hit && deskHit && world && !paused) {
        const d = deskHit;
        if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) {
          sound.start();
          openBoard();
          return;
        }
      }
      if (!hit) {
        if (!world || paused) return;
        const inside = (q: { x: number; y: number; w: number; h: number }) =>
          x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
        // Lichtschalter: Licht an/aus (WH-AK-25)
        const sw = switchHits.find(inside);
        if (sw) {
          toggleLight(world, sw.r);
          sound.click();
          save(store, world);
          return;
        }
        // Raum antippen: Raum-Ansicht; in der Raum-Ansicht schließt ein Tipp auf den Rand sie
        const room = roomHits.find(inside);
        if (zoom.room && zoom.dir >= 0) {
          if (!room || room.r !== zoom.room) closeZoom();
          return;
        }
        if (room) openZoom(room.r);
        return;
      }
      tip.textContent = `✈️ ${hit.text}`;
      if (world) seePlane(world, hit.cat);
      tip.style.left = `${Math.max(8, Math.min(r.width - 290, hit.x - 140))}px`;
      tip.style.top = `${Math.max(60, hit.y + 18)}px`;
      tip.hidden = false;
      window.clearTimeout(tipTimer);
      tipTimer = window.setTimeout(() => (tip.hidden = true), 4000);
    });
    this.bubble = this.add
      .text(0, 0, "", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "13px",
        color: "#3a2f45",
        backgroundColor: "#fff8ee",
        padding: { x: 8, y: 5 },
        wordWrap: { width: 200 },
        align: "center",
      })
      .setOrigin(0.5, 1)
      .setDepth(10);
    this.tokTexts = [0, 1, 2].map(() =>
      this.add
        .text(0, 0, "TOK!", {
          fontFamily: "Impact, 'Arial Black', system-ui, sans-serif",
          fontSize: "20px",
          fontStyle: "bold",
          color: "#15151c",
        })
        .setOrigin(0.5)
        .setDepth(9)
        .setVisible(false),
    );
  }

  /** Comic-Blasen „TOK!“ neben der Wichteltür (WH-AK-36): Zacken-Blase, poppt auf, verblasst */
  drawToks(X: (x: number) => number, Y: (y: number) => number, k: number) {
    const f = this.fx;
    const live = doorAt ? toks.filter((t) => clock - t.at < TOK_SECONDS) : [];
    this.tokTexts.forEach((tx, i) => {
      const t = live[i];
      if (!t || !doorAt) {
        tx.setVisible(false);
        return;
      }
      const a = clock - t.at;
      const s = a < 0.12 ? 0.6 + (a / 0.12) * 0.5 : 1.1 - Math.min(0.1, a - 0.12);
      const alpha = a > TOK_SECONDS - 0.25 ? (TOK_SECONDS - a) / 0.25 : 1;
      const cx = X(doorAt.x + t.side * (t.bell ? 40 : 28));
      const cy = Y(doorAt.y - 34);
      const r = 22 * k * s;
      const pts: Phaser.Math.Vector2[] = [];
      for (let j = 0; j < 24; j++) {
        const rr = j % 2 ? r * 0.72 : r;
        const ang = (j / 24) * Math.PI * 2 + t.side * 0.2;
        pts.push(
          new Phaser.Math.Vector2(
            cx + Math.cos(ang) * rr * (t.bell ? 2.6 : 1.35),
            cy + Math.sin(ang) * rr,
          ),
        );
      }
      // „DING-DONG!“ beim Klingeln (WH-AK-42): breiter und hellblau
      f.fillStyle(t.bell ? 0x9fd8ff : 0xffd23f, alpha);
      f.fillPoints(pts, true);
      f.lineStyle(Math.max(2, 2.5 * k), 0x15151c, alpha);
      f.strokePoints(pts, true, true);
      tx.setVisible(true)
        .setText(t.bell ? "DING-DONG!" : "TOK!")
        .setPosition(cx, cy)
        .setScale(k * s * (t.bell ? 0.6 : 0.8))
        .setAngle(t.side * -8)
        .setAlpha(alpha);
    });
  }
  override update(_t: number, delta: number) {
    const dt = Math.min(0.1, delta / 1000);
    tick(dt);
    this.draw();
    this.camera(dt);
  }
  /** Raum-Ansicht: Kamera weich auf den Raum (WH-AK-33) */
  camera(dt: number) {
    const cam = this.cameras.main;
    const Wd = this.scale.width;
    const Hd = this.scale.height;
    if (zoom.dir !== 0) {
      zoom.p = Math.max(0, Math.min(1, zoom.p + (zoom.dir * dt) / ZOOM_SECONDS));
      if (zoom.dir < 0 && zoom.p === 0) {
        zoom.dir = 0;
        zoom.room = null;
      }
    }
    // Anklopfen (WH-AK-35): kurz auf die Wichteltür, hat Vorrang vor der Raum-Ansicht
    const fol = following() && !!followBox;
    const toDoor = clock < doorZoomUntil || fol ? 1 : 0;
    doorP = reduced
      ? toDoor
      : Math.max(0, Math.min(1, doorP + ((toDoor ? 1 : -1) * dt) / ZOOM_SECONDS));
    if (doorP > 0 && doorHit) {
      // beim Stadtbummel folgt die Ansicht ihm (WH-AK-40)
      const q = fol && followBox ? followBox : doorHit;
      const e = doorP * doorP * (3 - 2 * doorP);
      const Z = Math.min(3, Wd / (q.w * 1.12), Hd / (q.h * 1.12));
      cam.setZoom(1 + (Z - 1) * e);
      cam.centerOn(Wd / 2 + (q.x + q.w / 2 - Wd / 2) * e, Hd / 2 + (q.y + q.h / 2 - Hd / 2) * e);
      return;
    }
    const q = zoom.room ? roomHits.find((h) => h.r === zoom.room) : null;
    if (!q || zoom.p === 0) {
      if (cam.zoom !== 1 || cam.scrollX || cam.scrollY) cam.setZoom(1).setScroll(0, 0);
      return;
    }
    const e = zoom.p * zoom.p * (3 - 2 * zoom.p);
    const Z = Math.min(Wd / (q.w * 1.12), Hd / (q.h * 1.12));
    cam.setZoom(1 + (Z - 1) * e);
    cam.centerOn(Wd / 2 + (q.x + q.w / 2 - Wd / 2) * e, Hd / 2 + (q.y + q.h / 2 - Hd / 2) * e);
  }
  draw() {
    const g = this.g;
    const Wd = this.scale.width;
    const Hd = this.scale.height;
    const next = layoutFor(Wd, Hd);
    if (next.portrait !== L.portrait) walker.init = false; // neuer Plan: Wichtel neu hinstellen
    L = next;
    const fitted = fit(L, Wd, Hd);
    const k = fitted.k;
    const ox = fitted.ox;
    const oy = 0;
    GROUND = fitted.ground;
    const W0 = L.width;
    g.clear();
    const w = world;
    const t = w ? timeOfDay(w.t) : 0.3;
    const night = w ? isNight(w.t) : false;
    // Himmel: Morgen, Tag, Abend, Nacht weich ineinander
    const sky = night
      ? 0x1d2440
      : t < 0.2
        ? mix(0xf3c6a5, 0x9fc8e8, (t - 0.12) / 0.08)
        : t > 0.62
          ? mix(0x9fc8e8, 0xe9a27a, Math.min(1, (t - 0.62) / 0.13))
          : 0x9fc8e8;
    g.fillStyle(sky, 1);
    g.fillRect(0, 0, Wd, Hd);
    const X = (x: number) => ox + x * k;
    const Y = (y: number) => oy + y * k;
    const R = (x: number, y: number, ww: number, hh: number, c: number, a = 1) => {
      g.fillStyle(c, a);
      g.fillRect(X(x), Y(y), ww * k, hh * k);
    };
    // Sterne nachts, sanft (kein Blinken)
    if (night)
      for (let i = 0; i < 40; i++) {
        const sx = (i * 97) % W0;
        const sy = (i * 53) % Math.max(60, floorY(L.floors - 1) - L.roofH);
        R(sx, sy, 2, 2, 0xffffff, 0.35 + 0.35 * sway(clock / slow, 9, i * 0.13));
      }
    // Unter der Reformationskirche (WH-AK-35): oben Wiese mit Kirche, darunter Erde
    const top = floorY(L.floors - 1);
    const cx = W0 / 2;
    const hx0 = L.houseX;
    const hx1 = L.houseX + houseW();
    const surf = top - L.roofH;
    // die Stadt links und rechts der Kirche (WH-AK-40)
    const td = today();
    drawTown(R, g, X, Y, W0, cx, surf, night, !!td && td.m === 12);
    // Bäume ganz außen, falls Platz ist (Querformat)
    for (const [tx, s] of [
      [-30, 1],
      [W0 + 30, 0.9],
    ] as const) {
      const sw = (sway(clock / slow, IDLE_CYCLES.baeume!, tx / 100) - 0.5) * 4;
      R(tx - 3, surf - 40 * s, 6, 40 * s, 0x6b4a2e);
      g.fillStyle(night ? 0x1f3a26 : 0x4f8a43, 1);
      g.fillCircle(X(tx + sw), Y(surf - 52 * s), 22 * s * k);
    }
    // Regen (langsam fallende, dünne Striche)
    if (w && rainy(w)) {
      g.lineStyle(1 * k, 0xcfe3f2, 0.35);
      for (let i = 0; i < 60; i++) {
        const rx = (i * 41) % W0;
        const ry = ((i * 67 + clock * 90) % (surf + 40)) - 20;
        g.lineBetween(X(rx), Y(ry), X(rx - 3), Y(ry + 10));
      }
    }
    drawChurch(R, g, X, Y, k, cx, surf, night);
    // Erde mit Steinen und Wurzeln, oben ein Streifen Gras
    g.fillStyle(night ? 0x2e2219 : 0x6b4a32, 1);
    g.fillRect(0, Y(surf), Wd, Hd - Y(surf));
    for (let i = 0; i < 70; i++) {
      const sx = (i * 89) % W0;
      const sy = surf + 8 + ((i * 47) % Math.max(40, GROUND + 60 - surf));
      if (sx > hx0 - 6 && sx < hx1 + 6 && sy > surf + 14 && sy < GROUND + 4) continue;
      R(sx, sy, 5 + (i % 3) * 2, 3 + (i % 2) * 2, night ? 0x3d3026 : 0x8a7058);
    }
    g.lineStyle(1.5 * k, night ? 0x3a2a1c : 0x4e3420, 0.8);
    for (let i = 0; i < 8; i++) {
      const rx = (i * 131) % W0;
      if (rx > hx0 - 10 && rx < hx1 + 10) continue;
      g.lineBetween(X(rx), Y(surf + 2), X(rx + 6 - (i % 3) * 6), Y(surf + 26 + (i % 4) * 8));
    }
    g.fillStyle(night ? 0x2c3b2a : 0x6a9a58, 1);
    g.fillRect(0, Y(surf - 3), Wd, 5 * k);
    // schmaler Gang von der Wichteltür hinunter zur Kammer unter den Stufen
    {
      const gx = cx - 70;
      const apex = top - L.roofH + 20;
      const d = Math.abs(gx - cx) / (cx - (hx0 + 18));
      const yEnd = apex + (top - apex) * d;
      R(gx - 5, surf, 10, yEnd - surf + 2, night ? 0x1e1610 : 0x3a2a20);
      for (let y = surf + 5; y < yEnd; y += 6) R(gx - 4, y, 8, 1, night ? 0x4a3a2a : 0x8a6a4a);
      R(gx - 5, surf, 1, yEnd - surf, night ? 0x4a3a2a : 0x8a6a4a);
      R(gx + 4, surf, 1, yEnd - surf, night ? 0x4a3a2a : 0x8a6a4a);
    }
    const dim = night ? 0.55 : 1;
    // Dachboden
    const attic = w ? atticOpen(w) : false;
    g.fillStyle(mix(0x3a2a20, WALLS.dachboden, attic ? dim : 0.35), 1);
    g.fillTriangle(X(hx0 + 18), Y(top), X(cx), Y(top - L.roofH + 20), X(hx1 - 18), Y(top));
    // Bretter im Dachboden
    {
      const apex = top - L.roofH + 20;
      const hw0 = cx - (hx0 + 18);
      for (let x = hx0 + 30; x < hx1 - 24; x += 12) {
        const d = Math.abs(x - cx) / hw0;
        const yTop = apex + (top - apex) * d;
        R(x, yTop, 1, top - yTop, 0x000000, 0.18);
      }
      R(hx0 + 18, top - 2, hx1 - hx0 - 36, 2, 0x5a4434);
    }
    deskHit = null;
    atticHit = null;
    // „💻 Computer“ ist immer da (WH-AK-37)
    const cb = $('[data-b="computer"]');
    if (cb.hidden) cb.hidden = false;
    // 📅 nur vom 1. Dezember bis 6. Januar (WH-AK-38)
    const ab = $('[data-b="advent"]');
    const advent = inSeason();
    if (ab.hidden === advent) ab.hidden = !advent;
    if (attic) {
      // Teleskop
      R(cx + 30, top - 28, 4, 28, 0x55433a);
      g.lineStyle(5 * k, 0x8a7a6a, 1);
      g.lineBetween(X(cx + 32), Y(top - 28), X(cx + 52), Y(top - 44));
      // Schreibtisch mit Computer (WH-AK-30): Bildschirm leuchtet sanft gelb, nachts schimmert er
      const dx = cx - 58;
      R(dx, top - 14, 30, 3, 0x8a5a2e);
      R(dx + 2, top - 11, 3, 11, 0x5b3a1e);
      R(dx + 25, top - 11, 3, 11, 0x5b3a1e);
      R(dx + 7, top - 32, 18, 14, 0x3a3a44);
      R(dx + 14, top - 18, 4, 4, 0x3a3a44);
      R(dx + 9, top - 30, 14, 10, 0x0b0b10);
      // benutzt er ihn gerade (WH-AK-37), leuchtet der Bildschirm heller
      const using = w?.activity.kind === "computer" && w.activity.room === "dachboden";
      if (using) R(dx + 9, top - 30, 14, 10, 0x2a2a1a);
      const glow = using ? 1 : 0.75 + 0.25 * Math.sin(clock * 0.8);
      R(dx + 10, top - 28, 8, 1, 0xf6c400, glow);
      R(dx + 10, top - 25, 11, 1, 0xf6c400, glow);
      R(dx + 10, top - 22, 6, 1, 0xf6c400, glow);
      R(dx + 8, top - 16, 14, 2, 0xd9d4c7);
      if (night) {
        g.fillStyle(0xf6c400, 0.12 + 0.05 * Math.sin(clock * 0.8));
        g.fillCircle(X(dx + 16), Y(top - 25), 16 * k);
      }
      deskHit = { x: X(dx), y: Y(top - 34), w: 30 * k, h: 34 * k };
      atticHit = {
        r: "dachboden",
        x: X(hx0 + 18),
        y: Y(top - L.roofH + 20),
        w: (hx1 - hx0 - 36) * k,
        h: (L.roofH - 20) * k,
      };
    } else {
      g.lineStyle(3 * k, 0x2a1d16, 0.8);
      g.lineBetween(X(cx - 36), Y(top - 8), X(cx + 36), Y(top - 34));
      g.lineBetween(X(cx - 36), Y(top - 34), X(cx + 36), Y(top - 8));
    }
    // Fensterglas zeigt den Himmel; die Raumbilder haben dort ein Loch
    const glass = night ? 0x2a3560 : mix(sky, 0xffffff, 0.35);
    // nachts mit Licht: warm getöntes Glas (WH-AK-24, Version 1.8)
    const litGlass = mix(0x2a3560, 0xffc870, 0.45);
    const lit = (r: Room) => night && !!w?.lights[r];
    for (const r of Object.keys(ROOMS) as Room[]) {
      if (r === "dachboden") continue;
      const wr = windowRect(L.roomW);
      R(roomX(r) + wr.x, floorY(L.rooms[r].floor) + wr.y, wr.w, wr.h, lit(r) ? litGlass : glass);
    }
    const f = this.fg;
    f.clear();
    this.fx.clear();
    const tint = night ? 0x8a8aa8 : t > 0.62 ? 0xf2dcc8 : 0xffffff;
    // je Raum: nachts dunkel ohne Licht, warm mit Licht (WH-AK-24)
    const roomTint = (r: Room) =>
      night && hasLight(r) ? (w?.lights[r] ? 0xffe6c4 : 0x5e5e80) : tint;
    this.seen.clear();
    // Flugzeuge hoch über dem Haus (hinter dem Haus, vor dem Himmel)
    planeHits = [];
    calHit = null;
    const skyLow = Math.max(40, top - L.roofH - 30);
    for (const pl of traffic.planes) {
      const pos = planePos(pl);
      const art = PLANE_ART[pl.flight.cat];
      const px = -50 + pos.x * (W0 + 100);
      const py = 16 + (1 - pos.y) * (skyLow - 16);
      const scale = k * 1.6;
      this.img(`plane:${pl.id}`, `pl-${pl.flight.cat}-${night ? "n" : "d"}`, () =>
        planeCanvas(pl.flight.cat, night),
      )
        .setOrigin(0.5, 0.5)
        .setPosition(X(px), Y(py))
        .setScale(scale)
        .setFlipX(pl.dir < 0)
        .setDepth(0.5)
        .clearTint();
      planeHits.push({
        x: X(px),
        y: Y(py),
        w: Math.max(28, (art.w * scale) / 2 + 10),
        h: Math.max(22, (art.h * scale) / 2 + 10),
        text: describePlane(pl.flight, pl.dir),
        cat: pl.flight.cat,
      });
    }
    roomHits = atticHit ? [atticHit] : [];
    switchHits = [];
    for (const r of Object.keys(ROOMS) as Room[]) {
      if (r === "dachboden") continue;
      const rx = roomX(r);
      const ry = floorY(L.rooms[r].floor);
      const rt = roomTint(r);
      roomHits.push({ r, x: X(rx), y: Y(ry), w: L.roomW * k, h: L.floorH * k });
      this.img(`room:${r}`, `room-${r}-${L.roomW}`, () => roomArt(r, L.roomW, L.floorH))
        .setOrigin(0, 0)
        .setPosition(X(rx), Y(ry))
        .setScale(k)
        .setDepth(1)
        .setTint(rt);
      for (const it of FURNITURE[r]) {
        const b = itemBox(it, L.roomW);
        this.img(`f:${r}:${it.key}`, `f-${it.key}`, () => furnitureArt(it.key, it.w, it.h))
          .setOrigin(0, 0)
          .setPosition(X(rx + b.x), Y(ry + b.y))
          .setScale(k)
          .setDepth(2)
          .setTint(rt);
      }
      this.details(r, rx, ry, X, Y, k, night);
      this.lamp(r, rx, ry, X, Y, k, night, !!w?.lights[r]);
      if (lit(r)) {
        // weicher Schein ums Fenster
        const wr = windowRect(L.roomW);
        for (const [pad, a] of [
          [10, 0.06],
          [5, 0.1],
        ] as const) {
          this.fg.fillStyle(0xffc870, a);
          this.fg.fillRoundedRect(
            X(rx + wr.x - pad),
            Y(ry + wr.y - pad),
            (wr.w + 2 * pad) * k,
            (wr.h + 2 * pad) * k,
            pad * k,
          );
        }
      }
    }
    // Außenwand rechts; Treppenhaus in der Mitte mit Zickzack-Treppe und Leiter (WH-AK-13)
    const F = (x: number, y: number, ww: number, hh: number, c: number, a = 1) => {
      f.fillStyle(c, a);
      f.fillRect(X(x), Y(y), ww * k, hh * k);
    };
    F(hx1 - 3, top, 3, L.floorH * L.floors, 0x5a4434);
    {
      const sl = stairLeft(L);
      const sm = stairX();
      const run = (L.stairW - 14) / 2;
      // Rückwand (hinter den Stufen) und Wände zu den Räumen
      // nachts dunkel, mit Treppenhaus-Licht warm (WH-AK-27)
      const sLvl = stairLight.level;
      R(
        sl,
        top,
        L.stairW,
        L.floorH * L.floors,
        mix(mix(0x3a2a20, 0xc4a882, night ? 0.5 : 1), 0xe8c48c, night ? sLvl * 0.55 : 0),
      );
      for (let y = top + 4; y < GROUND; y += 10) R(sl, y, L.stairW, 1, 0x000000, 0.06);
      F(sl, top, 2, L.floorH * L.floors, 0x6b4f37);
      F(sl + L.stairW - 2, top, 2, L.floorH * L.floors, 0x6b4f37);
      const step = night ? 0x4a3826 : 0x6b4f37;
      const edge = night ? 0x5e4a36 : 0x8a6a4a;
      for (let fl = 0; fl < L.floors; fl++) {
        const yb = floorY(fl) + L.floorH;
        const dir = fl % 2 === 0 ? 1 : -1;
        if (fl < L.floors - 1) {
          // Zickzack: gerade Etagen nach rechts oben, ungerade nach links oben
          const n = 11;
          for (let i = 0; i < n; i++) {
            const p = (i + 0.5) / n;
            const sx = sm + dir * (p * 2 - 1) * run;
            const sy = yb - ((i + 1) * L.floorH) / n;
            F(sx - 6, sy, 12, 3, step);
            F(sx - 6, sy, 12, 1, edge);
          }
          // Decke mit Öffnung, wo die Treppe ankommt
          const gx = dir > 0 ? sm : sl + 2;
          F(dir > 0 ? sl + 2 : sm, floorY(fl) - 1, L.stairW / 2 - 2, 3, 0x5a4434);
          F(gx, floorY(fl) - 1, L.stairW / 2 - 2, 1, 0x000000, 0.25);
        } else {
          // Leiter zum Dachboden
          F(sm - 6, floorY(fl), 2, L.floorH, 0x7a5a3a);
          F(sm + 4, floorY(fl), 2, L.floorH, 0x7a5a3a);
          for (let y = floorY(fl) + 6; y < yb; y += 9) F(sm - 6, y, 12, 2, 0x8a6a4a);
        }
        // Boden der Etage
        F(sl + 2, yb - 2, L.stairW - 4, 2, 0x5a4434);
        // Wandlampe je Etage
        const ly = floorY(fl) + 14;
        const lx = dir > 0 ? sl + 5 : sl + L.stairW - 9;
        if (night && sLvl > 0) {
          f.fillStyle(0xffd98a, 0.18 * sLvl);
          f.fillCircle(X(lx + 2), Y(ly + 2), 18 * k);
        }
        F(lx, ly, 4, 4, 0x6b4f37);
        F(lx + 1, ly + 1, 2, 2, night && sLvl > 0.5 ? 0xfff2b0 : 0x9a8a70);
      }
    }
    // Wichtel und Haustier
    if (w) this.wichtel(w, X, Y, k, tint);
    else this.bubble.setVisible(false);
    this.drawToks(X, Y, k);
    for (const [id, im] of this.imgs) if (!this.seen.has(id)) im.setVisible(false);
    spritesShown = this.seen.size;
  }

  /** Deckenlampe und Lichtschalter an der Wand zum Treppenhaus (WH-AK-24) */
  lamp(
    r: Room,
    rx: number,
    ry: number,
    X: (x: number) => number,
    Y: (y: number) => number,
    k: number,
    night: boolean,
    on: boolean,
  ) {
    const f = this.fg;
    const F = (x: number, y: number, ww: number, hh: number, c: number, a = 1) => {
      f.fillStyle(c, a);
      f.fillRect(X(x), Y(y), ww * k, hh * k);
    };
    const left = L.rooms[r].col === 0;
    const lx = rx + Math.round(L.roomW * (left ? 0.28 : 0.72));
    if (on) {
      // weicher Lichtschein (nachts kräftiger)
      f.fillStyle(0xffd98a, night ? 0.14 : 0.06);
      f.fillCircle(X(lx), Y(ry + 18), 46 * k);
      f.fillStyle(0xffe7a8, night ? 0.16 : 0.06);
      f.fillCircle(X(lx), Y(ry + 16), 22 * k);
    }
    F(lx, ry + 2, 1, 7, 0x3a2f2a);
    F(lx - 6, ry + 9, 13, 3, 0x9a5a3a);
    F(lx - 5, ry + 8, 11, 1, 0xb86e48);
    F(lx - 2, ry + 12, 5, 2, on ? 0xfff2b0 : 0x8a7a68);
    // Schalter an der Wand zum Treppenhaus
    const sx = left ? rx + L.roomW - 9 : rx + 5;
    const sy = ry + Math.round(L.floorH * 0.48);
    F(sx, sy, 5, 7, 0xf2ead8);
    F(sx, sy + 6, 5, 1, 0x8a7a68);
    // zum Antippen mindestens 28 Punkte groß
    const hw = Math.max(28, 13 * k);
    switchHits.push({ r, x: X(sx + 2.5) - hw / 2, y: Y(sy + 3.5) - hw / 2, w: hw, h: hw });
    F(sx + 1.5, on ? sy + 1 : sy + 4, 2, 2, on ? 0xe0a030 : 0x6a5a48);
  }

  /** Bild holen oder anlegen; die Textur entsteht nur einmal */
  img(id: string, key: string, make: () => HTMLCanvasElement) {
    this.seen.add(id);
    if (!this.textures.exists(key)) this.textures.addCanvas(key, make());
    let im = this.imgs.get(id);
    if (!im) {
      im = this.add.image(0, 0, key);
      this.imgs.set(id, im);
    } else if (im.texture.key !== key) im.setTexture(key);
    return im.setVisible(true);
  }

  /** Weihnachtsbaum und Adventskalender im Wohnzimmer (WH-AK-38) */
  christmas(
    w: World,
    rx: number,
    ry: number,
    X: (x: number) => number,
    Y: (y: number) => number,
    k: number,
    night: boolean,
    F: (x: number, y: number, ww: number, hh: number, c: number, a?: number) => void,
  ) {
    const f = this.fg;
    const t = today()!;
    const floor = ry + FLOOR_Y;
    // Tanne links vor dem Sofa
    const cx = rx + 13;
    F(cx - 5, floor - 5, 10, 5, 0xa33a2a);
    F(cx - 1, floor - 8, 2, 3, 0x5b3a1e);
    f.fillStyle(0x2f6b3a, 1);
    for (const [w0, y0, h0] of [
      [11, 8, 12],
      [9, 17, 11],
      [6, 25, 10],
    ] as const)
      f.fillTriangle(
        X(cx - w0),
        Y(floor - y0),
        X(cx),
        Y(floor - y0 - h0),
        X(cx + w0),
        Y(floor - y0),
      );
    // Stern
    F(cx - 1.5, floor - 37, 3, 3, 0xf6c400);
    F(cx - 0.5, floor - 38.5, 1, 6, 0xf6c400);
    F(cx - 3, floor - 35.5, 6, 1, 0xf6c400);
    // Kugeln
    for (const [bx, by, c] of [
      [-6, 11, 0xc0392b],
      [4, 13, 0x2e86c1],
      [-3, 20, 0xd68910],
      [3, 21, 0xc0392b],
      [0, 28, 0x8e44ad],
    ] as const)
      F(cx + bx - 1, floor - by - 1, 2, 2, c);
    // Lichterkette: schimmert langsam (6 s), kein Blinken
    const l = sway(clock / slow, IDLE_CYCLES.kerze!);
    for (const [lx, ly] of [
      [-8, 9],
      [-2, 10],
      [7, 9],
      [-5, 18],
      [5, 17],
      [-2, 26],
      [2, 25],
    ] as const)
      F(cx + lx - 0.5, floor - ly - 0.5, 1.5, 1.5, 0xffe9a0, 0.55 + 0.4 * l);
    if (night) {
      f.fillStyle(0xffd98a, 0.1 + 0.06 * l);
      f.fillCircle(X(cx), Y(floor - 18), 22 * k);
    }
    // Geschenke unter dem Baum ab Heiligabend
    if (christmas(t)) {
      F(cx + 7, floor - 6, 7, 6, 0xc0392b);
      F(cx + 10, floor - 6, 1, 6, 0xf6c400);
      F(cx + 14, floor - 5, 6, 5, 0x2e86c1);
      F(cx + 14, floor - 3, 6, 1, 0xffffff);
      F(cx - 14, floor - 5, 6, 5, 0x27ae60);
      F(cx - 12, floor - 5, 1, 5, 0xc0392b);
    }
    // Adventskalender an der Wand: 24 Türchen, offene dunkel
    const kx = rx + 14;
    const ky = ry + 48;
    const cal = calendar(w, t);
    F(kx, ky, 26, 18, 0xa33a2a);
    F(kx, ky, 26, 1, 0xc0503a);
    for (let n = 1; n <= 24; n++) {
      const i = n - 1;
      const dx = kx + 1.5 + (i % 6) * 4;
      const dy = ky + 1.5 + Math.floor(i / 6) * 4;
      const open = cal.open.includes(n);
      F(dx, dy, 3, 3, open ? 0x4a2418 : 0xf2e2c0);
      if (open) F(dx + 1, dy + 1, 1, 1, 0xf6c400);
    }
    calHit = { x: X(kx - 2), y: Y(ky - 2), w: 30 * k, h: 22 * k };
  }

  /** bewegte Kleinigkeiten über den Möbeln: Vorräte, Feuer, Basteleien, Noten, Laterne */
  details(
    r: Room,
    rx: number,
    ry: number,
    X: (x: number) => number,
    Y: (y: number) => number,
    k: number,
    night: boolean,
  ) {
    const f = this.fg;
    const w = world;
    const at = (key: string) => {
      const it = FURNITURE[r as Exclude<Room, "dachboden">].find((i) => i.key === key)!;
      const b = itemBox(it, L.roomW);
      return { x: rx + b.x, y: ry + b.y, w: b.w, h: b.h };
    };
    const F = (x: number, y: number, ww: number, hh: number, c: number, a = 1) => {
      f.fillStyle(c, a);
      f.fillRect(X(x), Y(y), ww * k, hh * k);
    };
    const has = (g: Gift) => !!w?.gifts.includes(g);
    switch (r) {
      case "kueche": {
        // Blume in der Vase auf dem Tisch (Geschenk)
        if (has("blume")) {
          const t = at("tisch");
          F(t.x + 13, t.y - 7, 6, 7, 0x5b8fc7);
          F(t.x + 13, t.y - 7, 1, 7, 0x8ab4e0);
          F(t.x + 15, t.y - 12, 1, 5, 0x3f8a3a);
          F(t.x + 13, t.y - 15, 5, 3, 0xf6d55c);
          F(t.x + 15, t.y - 14, 1, 1, 0xe67e22);
        }
        // Vorräte im Schrank, jeder an seinem Bild (je Fach fünf, WH-AK-34)
        const s = at("schrank");
        const items = w
          ? (Object.keys(FOODS) as Food[]).flatMap((fd) => Array<Food>(w.food[fd] ?? 0).fill(fd))
          : [];
        items.slice(0, MAX_FOOD).forEach((fd, i) => {
          const jx = s.x + 4 + (i % 5) * 5;
          const jy = s.y + 9 + Math.floor(i / 5) * 12;
          pantryItem(F, fd, jx, jy);
        });
        // Kochen: Topf auf dem Herd dampft sanft
        if (w?.activity.kind === "essen" && arrivedFor === w.activity) {
          const hd = at("herd");
          const px = hd.x + hd.w / 2 - 6;
          F(px, hd.y - 6, 12, 6, 0x5a5a66);
          F(px - 2, hd.y - 6, 16, 1, 0x7a7a86);
          for (let i = 0; i < 3; i++) {
            const ph = (clock / (4 * slow) + i / 3) % 1;
            F(px + 2 + i * 4, hd.y - 8 - ph * 14, 2, 2, 0xffffff, 0.5 * (1 - ph));
          }
        }
        break;
      }
      case "wohnzimmer": {
        if (w && inSeason()) this.christmas(w, rx, ry, X, Y, k, night, F);
        // Pflanze auf der Fensterbank (Geschenk)
        if (has("pflanze")) {
          const wr = windowRect(L.roomW);
          const sill = ry + wr.y + wr.h + 2;
          const px = rx + wr.x + 4;
          F(px, sill - 5, 7, 5, 0xb5651d);
          F(px, sill - 5, 7, 1, 0xd2843a);
          for (const [dx, dy, ww, hh] of [
            [1, -11, 2, 6],
            [4, -12, 2, 7],
            [-1, -9, 3, 2],
            [5, -9, 3, 2],
          ] as const)
            F(px + dx, sill + dy, ww, hh, 0x3f8a3a);
        }
        // Flugzeugmodell oben auf dem Regal (WH-AK-43), außer er spielt gerade damit
        if (
          w?.planeModel === "geschenkt" &&
          !(w.activity.kind === "modellflug" && arrivedFor === w.activity)
        ) {
          const rg = at("regal");
          modelPlane(F, rg.x + rg.w / 2, rg.y - 1, 1);
        }
        // ruhiges Kaminfeuer (Zyklus 6 s, kein Flackern)
        const kz = at("kamin");
        const fl = sway(clock / slow, IDLE_CYCLES.kerze!);
        const base = kz.y + kz.h - 6;
        f.fillStyle(0xe67e22, 0.65 + 0.25 * fl);
        f.fillTriangle(
          X(kz.x + 8),
          Y(base),
          X(kz.x + 14),
          Y(base - 14 - 3 * fl),
          X(kz.x + 20),
          Y(base),
        );
        f.fillStyle(0xf9d56e, 0.7 + 0.2 * fl);
        f.fillTriangle(
          X(kz.x + 11),
          Y(base),
          X(kz.x + 14),
          Y(base - 8 - 2 * fl),
          X(kz.x + 17),
          Y(base),
        );
        if (night) {
          f.fillStyle(0xffb35c, 0.12 + 0.06 * fl);
          f.fillCircle(X(kz.x + 14), Y(base - 6), 26 * k);
        }
        break;
      }
      case "werkstatt": {
        const s = at("wandregal");
        const n = Math.min(8, w?.crafted ?? 0);
        for (let i = 0; i < n; i++) {
          const c = [0xe67e22, 0x16a085, 0x8e44ad][i % 3]!;
          F(s.x + 2 + i * 4.5, s.y - 8, 4, 8, c);
          F(s.x + 2 + i * 4.5, s.y - 8, 1, 8, 0xffffff, 0.35);
        }
        break;
      }
      case "musik": {
        if (w?.activity.kind === "musik") {
          const p0 = at("klavier");
          // drei Noten steigen nacheinander langsam auf (6 s)
          for (let n = 0; n < 3; n++) {
            const p = ((clock / slow + n * 2) % 6) / 6;
            const a = Math.max(0, 1 - p) * 0.8;
            const nx = p0.x + 34 + p * 30 + n * 4;
            const ny = p0.y - 6 - p * 30;
            f.fillStyle(0x3a2f45, a);
            f.fillEllipse(X(nx), Y(ny), 4 * k, 3 * k);
            F(nx + 1.5, ny - 9, 1, 9, 0x3a2f45, a);
          }
        }
        break;
      }
      case "schlafzimmer": {
        // Teddy auf dem Bett (Geschenk)
        if (has("teddy")) {
          const b = at("bett");
          const tx = b.x + 22; // neben dem Kissen
          F(tx, b.y + 3, 8, 8, 0xa0683a);
          F(tx - 1, b.y + 1, 3, 3, 0xa0683a);
          F(tx + 6, b.y + 1, 3, 3, 0xa0683a);
          F(tx + 2, b.y + 6, 4, 3, 0xd9a877);
          F(tx + 2, b.y + 4, 1, 1, 0x2b2b2b);
          F(tx + 5, b.y + 4, 1, 1, 0x2b2b2b);
        }
        // Laterne mit langsamem Atem-Rhythmus (10 s)
        const l = sway(clock / slow, IDLE_CYCLES.laterne!);
        const la = at("laterne");
        f.fillStyle(0xffd27a, 0.18 + 0.22 * l);
        f.fillCircle(X(la.x + la.w / 2), Y(la.y + la.h / 2), (8 + 4 * l) * k);
        break;
      }
    }
  }

  wichtel(w: World, X: (x: number) => number, Y: (y: number) => number, k: number, tint: number) {
    const f = this.fg;
    const target = roomCenter(w.activity.room);
    const tub = itemBox(FURNITURE.bad[0]!, L.roomW);
    const bathing = w.activity.kind === "baden" && w.activity.room === "bad";
    const tx =
      w.activity.kind === "musik" && w.activity.room === "musik"
        ? roomX("musik") + 36 // am Klavier auf dem Hocker
        : w.activity.kind === "computer" && w.activity.room === "dachboden"
          ? target.x - 43 // am Schreibtisch mit Computer (WH-AK-37)
          : bathing
            ? roomX("bad") + tub.x + tub.w / 2 // in der Wanne
            : target.x + (w.activity.kind === "schlafen" ? 20 : -14);
    const ty = target.y;
    if (!walker.init) {
      walker.x = tx;
      walker.y = ty;
      walker.init = true;
    }
    // langsam laufen; Etagenwechsel über die Treppe
    const speed = 40 / slow;
    const dt = 1 / 60;
    walker.moving = false;
    walker.climbing = false;
    if (Math.abs(walker.y - ty) > 1) {
      const sx = stairX();
      if (Math.abs(walker.x - sx) > 1) {
        walker.facing = Math.sign(sx - walker.x);
        walker.x += Math.sign(sx - walker.x) * Math.min(speed * dt, Math.abs(sx - walker.x));
      } else {
        // im Treppenhaus die Stufen hinauf oder hinunter
        const up = ty < walker.y;
        walker.y += Math.sign(ty - walker.y) * Math.min(speed * dt, Math.abs(ty - walker.y));
        walker.climbing = true;
        stairSteps++;
        const so = stairOffset(L, GROUND, walker.y);
        walker.facing = up ? so.dir : -so.dir;
      }
      walker.moving = true;
    } else if (Math.abs(walker.x - tx) > 1) {
      walker.facing = Math.sign(tx - walker.x);
      walker.x += Math.sign(tx - walker.x) * Math.min(speed * dt, Math.abs(tx - walker.x));
      walker.moving = true;
    }
    const sleeping = w.activity.kind === "schlafen" && !walker.moving;
    const breath = sway(clock / slow, IDLE_CYCLES.atmen!); // 10 s
    const bob = walker.moving ? Math.abs(Math.sin(clock * 4)) * 1.5 : breath * 1.2;
    if (!walker.moving) arrivedFor = w.activity;
    stepStairLight(
      stairLight,
      Math.abs(walker.x - stairX()) < L.stairW / 2 && Math.abs(walker.y - ty) > 1,
      isNight(w.t),
      dt,
    );
    const x = walker.climbing ? walker.x + stairOffset(L, GROUND, walker.y).dx : walker.x;
    const y = walker.y - bob;
    const flip = walker.facing < 0;
    if (sleeping) {
      // liegt im Bett, Zzz sanft
      this.img("wichtel", `sleep-${w.hat}${w.girl ? "-g" : ""}`, () => sleeperArt(w.hat, w.girl))
        .setOrigin(0.5, 1)
        .setPosition(X(x), Y(walker.y - 10))
        .setScale(k)
        .setFlipX(false)
        .setDepth(3)
        .setTint(tint);
      f.fillStyle(0x3a2f45, 0.4 + 0.4 * breath);
      f.fillCircle(X(x + 18), Y(walker.y - 30 - breath * 6), 2.5 * k);
    } else {
      const frame = walker.moving ? (Math.floor(clock * 4) % 2 ? "walk0" : "walk1") : "stand";
      const inTub = bathing && !walker.moving;
      this.img("wichtel", `w-${w.hat}${w.girl ? "-g" : ""}-${frame}`, () =>
        wichtelArt(w.hat, frame, w.girl),
      )
        .setOrigin(0.5, 1)
        .setPosition(X(x), Y(inTub ? walker.y - 6 : y))
        .setScale(k)
        .setFlipX(flip)
        .setDepth(3)
        .setTint(tint);
    }
    // schaut aus der Wichteltür, erst nach links, dann nach rechts (WH-AK-36)
    if (peeking && doorAt) {
      this.img("wichtel", `w-${w.hat}${w.girl ? "-g" : ""}-stand`, () =>
        wichtelArt(w.hat, "stand", w.girl),
      )
        .setOrigin(0.5, 1)
        .setPosition(X(doorAt.x), Y(doorAt.y))
        .setScale(k * 0.32)
        .setFlipX(Math.floor(clock / 2) % 2 === 0);
    }
    // draußen in der Stadt (WH-AK-40): klein auf der Straße, zur Tür hinaus und zurück
    outsideX = null;
    followBox = null;
    const out =
      w.activity.kind === "stadt" && arrivedFor === w.activity && doorAt
        ? townPhase(w.activity)
        : null;
    if (out && doorAt && w.activity.shop) {
      const sx = shopX(w.activity.shop, L.width);
      const ex = doorAt.x + (sx - doorAt.x) * out.along;
      const walking = out.walking;
      const fr = walking ? (Math.floor(clock * 4) % 2 ? "walk0" : "walk1") : "stand";
      const dir = out.p < 0.5 ? Math.sign(sx - doorAt.x) : Math.sign(doorAt.x - sx);
      this.img("wichtel", `w-${w.hat}${w.girl ? "-g" : ""}-${fr}`, () =>
        wichtelArt(w.hat, fr, w.girl),
      )
        .setOrigin(0.5, 1)
        .setPosition(X(ex), Y(doorAt.y - (walking ? Math.abs(Math.sin(clock * 4)) * 0.6 : 0)))
        .setScale(k * 0.32)
        .setFlipX(out.atShop ? sx < doorAt.x : dir < 0);
      outsideX = ex;
      followBox = { x: X(ex - 40), y: Y(doorAt.y - 50), w: 80 * k, h: 60 * k };
    }
    // Flugzeugmodell fliegen lassen (WH-AK-43): weicher Bogen um ihn herum, Zyklus 6 s
    planeFlying = false;
    if (w.activity.kind === "modellflug" && !walker.moving) {
      const ph = ((clock / slow) % 6) / 6;
      const ang = ph * Math.PI * 2;
      const px = walker.x + Math.sin(ang) * 16;
      const py = walker.y - 28 - Math.cos(ang) * 5;
      const T = (xx: number, yy: number, ww: number, hh: number, c: number, a = 1) => {
        f.fillStyle(c, a);
        f.fillRect(X(xx), Y(yy), ww * k, hh * k);
      };
      modelPlane(T, px, py, Math.cos(ang) >= 0 ? 1 : -1);
      planeFlying = true;
    }
    // Laptop im Wohnzimmer, solange er ihn benutzt (WH-AK-37)
    laptopHit = null;
    if (w.activity.kind === "computer" && w.activity.room === "wohnzimmer" && !walker.moving) {
      const lx = walker.x + walker.facing * 14;
      const ly = walker.y;
      const T = (xx: number, yy: number, ww: number, hh: number, c: number, a = 1) => {
        f.fillStyle(c, a);
        f.fillRect(X(xx), Y(yy), ww * k, hh * k);
      };
      T(lx - 9, ly - 12, 18, 2, 0x8a5a2e);
      T(lx - 8, ly - 10, 2, 10, 0x5b3a1e);
      T(lx + 6, ly - 10, 2, 10, 0x5b3a1e);
      T(lx - 6, ly - 14, 12, 2, 0x9aa0a8);
      T(lx - 5, ly - 23, 10, 9, 0x3a3a44);
      T(lx - 4, ly - 22, 8, 7, 0x0b0b10);
      T(lx - 3, ly - 21, 5, 1, 0xf6c400);
      T(lx - 3, ly - 19, 6, 1, 0xf6c400);
      T(lx - 3, ly - 17, 4, 1, 0xf6c400);
      laptopHit = { x: X(lx - 10), y: Y(ly - 26), w: 20 * k, h: 26 * k };
    }
    if (bathing && !walker.moving) {
      // Wannenrand vor ihm, Wasser und ruhig aufsteigender Schaum (6 s)
      const fx = this.fx;
      const bx = roomX("bad") + tub.x;
      const by = walker.y - tub.h + 4;
      const B = (xx: number, yy: number, ww: number, hh: number, c: number, a = 1) => {
        fx.fillStyle(c, a);
        fx.fillRect(X(xx), Y(yy), ww * k, hh * k);
      };
      B(bx, by + 4, tub.w, tub.h - 8, 0xf4f6f7);
      B(bx, by + 4, tub.w, 1, 0xffffff);
      B(bx, by + tub.h - 5, tub.w, 1, 0xc9ced4);
      B(bx + 2, by + 3, tub.w - 4, 2, 0x9fd3e8);
      for (let n = 0; n < 6; n++) {
        const p = (clock / slow / 6 + n / 6) % 1;
        fx.fillStyle(0xffffff, (1 - p) * 0.85);
        fx.fillCircle(
          X(bx + 8 + ((n * 37) % (tub.w - 16)) + Math.sin(p * 6 + n) * 2),
          Y(by + 2 - p * 18),
          (1.5 + (n % 3)) * k,
        );
      }
      bathingShown = true;
    } else bathingShown = false;
    // Haustier folgt gemütlich
    const px = x - walker.facing * 18;
    const pb = sway(clock / slow, IDLE_CYCLES.haustier!) * 1;
    if (!peeking)
      this.img("pet", `pet-${w.pet}`, () => petArt(w.pet))
        .setOrigin(0.5, 1)
        .setPosition(X(px), Y(walker.y - pb))
        .setScale(k)
        .setFlipX(flip)
        .setDepth(3)
        .setTint(tint);
    // Sprechblase
    const show = bubble && clock < bubbleUntil;
    // in der Raum-Ansicht bleibt die Blase gleich groß und im Bild (WH-AK-33)
    const cam = this.cameras.main;
    const z = cam.zoom;
    const view = cam.worldView;
    this.bubble
      .setVisible(!!show)
      .setText(show ? bubble : "")
      .setScale(1 / z);
    const half = this.bubble.displayWidth / 2 + 4 / z;
    let bx = X(Math.max(110, Math.min(L.width - 110, x)));
    if (peeking && doorAt) bx = X(doorAt.x);
    if (outsideX !== null) bx = X(outsideX);
    if (z > 1 && view.width > 0) bx = Math.max(view.x + half, Math.min(view.right - half, bx));
    // an der Tür: Blase über der Tür (WH-AK-36)
    if ((peeking || outsideX !== null) && doorAt) this.bubble.setPosition(bx, Y(doorAt.y - 16));
    else this.bubble.setPosition(bx, Y(y) - (48 * k) / Math.max(1, z * 0.6));
    void BREATH_CYCLE;
    void DAY;
    void activityInfo;
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: stage,
  backgroundColor: "#2b2233",
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: stage.clientWidth, height: stage.clientHeight },
  scene: [HouseScene],
  banner: false,
});

// Start: gibt es schon Häuser, zuerst die Liste (WH-AK-39)
if (readIndex(raw).ids.length) openHouses();
else openSetup();

if (debugEnabled) {
  window.__dampf = {
    state: () => ({
      screen: !world
        ? overlay?.getAttribute("aria-label") === "Wichtelhäuser"
          ? "houses"
          : "setup"
        : paused
          ? "paused"
          : (overlay?.getAttribute("aria-label") ?? "house"),
      name: world?.name ?? null,
      pet: world?.pet ?? null,
      trait: world?.trait ?? null,
      needs: world ? { ...world.needs } : null,
      food: world ? foodCount(world) : 0,
      activity: world?.activity.kind ?? null,
      room: world?.activity.room ?? null,
      friendship: world?.friendship ?? 0,
      letters: world?.letters.length ?? 0,
      unread: world?.letters.filter((l) => !l.read).length ?? 0,
      volume: world?.volume ?? 0.3,
      muted: world?.muted ?? false,
      bubble: clock < bubbleUntil ? bubble : "",
      lantern: calm ? lanternLevel((clock - calm.started) / slow) : null,
      calmSeconds: calm ? clock - calm.started : null,
      reduced,
      sprites: spritesShown,
      bathing: bathingShown,
      planes: traffic.planes.length,
      planeTexts: planeHits.map((p) => p.text),
      credit: !!traffic.reply,
      t: world?.t ?? 0,
      lights: world ? Object.keys(world.lights).sort() : [],
      night: world ? isNight(world.t) : false,
      planesSeen: world ? [...world.planesSeen] : [],
      stairLight: stairLight.level,
      scope: $(".wh-scope").hidden ? "" : ($(".wh-scope figcaption").textContent ?? ""),
      stairSteps,
      walkerY: walker.y,
      desk: !!deskHit,
      board: !!boardView,
      zoomRoom: zoom.dir >= 0 ? zoom.room : null,
      zoom: mainCam?.zoom ?? 1,
      pantry: world ? { ...world.food } : {},
      wantsShopping: world?.wantsShopping ?? false,
      glow: $('[data-b="shop"]').classList.contains("wh-glow"),
      church: !!doorHit,
      door: doorHit
        ? {
            x: doorHit.x + doorHit.w / 2,
            y: doorHit.y + doorHit.h / 2,
            open: clock < doorOpenUntil,
          }
        : null,
      doorZoom: doorP,
      bells,
      peeking,
      outside: outsideX !== null,
      follow: following(),
      toks: toks.filter((t) => clock - t.at < TOK_SECONDS).length,
      dings: toks.filter((t) => t.bell && clock - t.at < TOK_SECONDS).length,
      girl: world?.girl ?? false,
      laptop: !!laptopHit,
      planeModel: world?.planeModel ?? "keins",
      planeFlying,
      advent: {
        season: inSeason(),
        calendar: !!calHit,
        open: world ? [...world.advent.open] : [],
        gifts: (() => {
          const t = today();
          return !!t && christmas(t) && !!calHit;
        })(),
      },
    }),
    setBoard: (r: BoardReply | null) => {
      boardStub = r;
      boardReply = r;
      boardView?.show(r, Date.now());
    },
    bellPoint: () =>
      bellHit ? toScreen(bellHit.x + bellHit.w / 2, bellHit.y + bellHit.h / 2) : null,
    doorPoint: () =>
      doorHit ? toScreen(doorHit.x + doorHit.w / 2, doorHit.y + doorHit.h / 2) : null,
    deskPoint: () => {
      if (!deskHit) return null;
      const c = document.querySelector("canvas")!.getBoundingClientRect();
      return { x: c.left + deskHit.x + deskHit.w / 2, y: c.top + deskHit.y + deskHit.h / 2 };
    },
    /** Flugdaten vorgeben (null = keine Daten) und Flugzeuge sofort starten lassen */
    setFlights: (r: FlightsReply | null) => {
      injected = true;
      setReply(traffic, r);
      traffic.nextSpawn = 0;
      refreshCredit();
    },
    planePoint: (i: number) => {
      const p = planeHits[i];
      if (!p) return null;
      const r = document.querySelector("canvas")!.getBoundingClientRect();
      return { x: r.left + p.x, y: r.top + p.y };
    },
    roomPoint: (r: string) => {
      const q = roomHits.find((h) => h.r === r);
      return q ? toScreen(q.x + q.w * 0.5, q.y + q.h * 0.6) : null;
    },
    switchPoint: (r: string) => {
      const q = switchHits.find((h) => h.r === r);
      return q ? toScreen(q.x + q.w / 2, q.y + q.h / 2) : null;
    },
    setTime: (frac: number) => {
      if (!world) return;
      const day = Math.floor(world.t / DAY);
      world.t = day * DAY + frac * DAY - 0.5;
      world.lastMeal = mealDue(world.t);
      world.pendingMeal = -1;
    },
    setFood: (f: Partial<Record<Food, number>>) => {
      if (world) world.food = { ...f };
    },
    advance: (s: number) => {
      if (world) for (let i = 0; i < s; i++) step(world, 1);
    },
    setNeeds: (n: Partial<World["needs"]>) => {
      if (world) Object.assign(world.needs, n);
    },
    setFriendship: (n: number) => {
      if (world) world.friendship = n;
    },
    fillPlaneBook: () => {
      if (!world) return;
      world.planesSeen = CATEGORIES.slice(0, -1);
      seePlane(world, CATEGORIES[CATEGORIES.length - 1]!);
    },
  };
}
