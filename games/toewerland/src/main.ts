import { Bars, guestMood, guestReasons, onIsland, type Bar } from "./logic/mood.ts";
import { Goods } from "./logic/goods.ts";
import {
  arrivingFigures,
  board,
  goodsBox,
  norddeichShips,
  parseNorddeich,
  tourists,
  waitingFigures,
  type NorddeichMeta,
} from "./logic/norddeich.ts";
import { createNorddeich } from "./ui/norddeich.ts";
import { News, type NewsInput } from "./logic/news.ts";
import { createNewspaper } from "./ui/newspaper.ts";
import { DAYS_PER_MONTH } from "./logic/balance.ts";
import Phaser from "phaser";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import { parseIsland, type IslandMeta } from "./logic/terrain.ts";
import { NORDERNEY_RIFFGAT, extrema, waterLevel, windows } from "./logic/tide.ts";
import { Clock } from "./logic/clock.ts";
import { MINUTES_PER_DAY, calendar, formatClock, tideTime } from "./logic/calendar.ts";
import { BASKETS } from "./logic/beach.ts";
import { FIGURE, MapScene, figureScale } from "./render/MapScene.ts";
import { Guests } from "./logic/guests.ts";
import { Locals } from "./logic/locals.ts";
import { environment } from "./logic/env.ts";
import { character } from "./logic/character.ts";
import { createInfo } from "./ui/info.ts";
import { Economy } from "./logic/economy.ts";
import { createMoney } from "./ui/money.ts";
import { euro } from "./logic/balance.ts";
import { tileToScreen } from "./logic/iso.ts";
import { createHud } from "./ui/hud.ts";
import { createBuildBar } from "./ui/buildbar.ts";
import { Path, World, findFreeLand } from "./logic/build.ts";
import { BuildTool } from "./logic/tool.ts";
import { buildStartTown } from "./logic/start.ts";
import {
  DEFAULT_NAME,
  applyState,
  readStore,
  snapshot,
  writeStore,
  type GameInfo,
} from "./logic/save.ts";
import { START_MINUTE } from "./logic/calendar.ts";
import { createMenu } from "./ui/menu.ts";
import { computeChannel } from "./logic/channel.ts";
import { Fleet } from "./logic/fleet.ts";
import { START_SHIP } from "./logic/ships.ts";
import { ShipPlacer } from "./logic/shipview.ts";
import { createTimetable, shipStatus } from "./ui/timetable.ts";
import { debugEnabled } from "./debug.ts";

const stage = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
stage.style.background = "#3a6f99";

const base = import.meta.env.BASE_URL;
const [meta, bin, ndMeta, ndBin] = await Promise.all([
  fetch(`${base}data/insel.json`).then((r) => r.json() as Promise<IslandMeta>),
  fetch(`${base}data/insel.bin`).then((r) => r.arrayBuffer()),
  fetch(`${base}data/norddeich.json`).then((r) => r.json() as Promise<NorddeichMeta>),
  fetch(`${base}data/norddeich.bin`).then((r) => r.arrayBuffer()),
]);
const map = parseIsland(meta, bin);
/** Stufe 0.19: Ansichtskarte Norddeich (nicht bebaubar) */
const ndMap = parseNorddeich(ndMeta, ndBin);
const model = NORDERNEY_RIFFGAT;
const clock = new Clock();
const levelAt = (offset: number) => waterLevel(model, tideTime(clock.minute + offset));

const world = new World(map);
const channel = computeChannel(map);
const fleet = new Fleet(model, channel.sill, world);
const economy = new Economy(world, fleet);
const tool = new BuildTool(world, economy);
const placer = new ShipPlacer(world, channel);
const guests = new Guests(world, fleet, economy);
const locals = new Locals(world, fleet);
guests.localCount = () => locals.count;
locals.othersOnIsland = () => guests.list.length;
locals.context = () => ({
  fahrpreis: economy.prices.fahrpreis,
  hafen: economy.prices.hafen,
  env: environment(world).value,
  char: character(world).value,
});
locals.guestsOnIsland = () => bars.localContext().guests;
const news = new News(world, fleet);
guests.onNews = (e) => news.note(e);
const goods = new Goods(world, fleet, economy);
goods.onEvent = (e) => news.note(e);
guests.goodsEmpty = () => goods.empty;
locals.onNews = (e) => news.note(e);
const bars = new Bars(world, guests, economy, locals);
/** Balken nur neu rechnen, wenn sich etwas geändert hat (höchstens einmal je Spielminute) */
let barCache: { key: string; value: Bar[] } = { key: "", value: [] };
function currentBars(): Bar[] {
  if (!info) return [];
  const key = `${Math.floor(clock.minute)}|${guests.version}|${locals.version}|${world.version}|${economy.version}`;
  if (key !== barCache.key) barCache = { key, value: bars.bars() };
  return barCache.value;
}
/** Einheimische auf der Karte: eigene IDs und dunkelblaue Jacke */
const LOCAL_ID = 1_000_000;
const LOCAL_COLOR = 0x1f3b73;
/** Kleidungsfarben der Gäste */
const COLORS = [0xe4572e, 0x2e86ab, 0xf4c542, 0x76b041, 0xa23b72, 0xff8c42, 0x17bebb, 0xffffff];
const scene = new MapScene();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: stage,
  backgroundColor: "#3a6f99",
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: stage.clientWidth, height: stage.clientHeight },
  banner: false,
});
game.scene.add("map", scene, true, {
  map,
  level: () => levelAt(0),
  world,
  tool,
  frozen: () => menu.open,
  ships: () => placer.positions(fleet, clock.minute),
  people: () =>
    info
      ? guests
          .visible(clock.minute)
          .map((v) => ({
            id: v.g.id,
            x: v.x,
            y: v.y,
            color: COLORS[v.g.id % COLORS.length]!,
            selected: infoBox.guest === v.g.id,
            bike: guests.hasBike(v.g, clock.minute) && v.g.walk !== null,
          }))
          .concat(
            locals.visible(clock.minute).map((v) => ({
              id: LOCAL_ID + v.l.id,
              x: v.x,
              y: v.y,
              color: LOCAL_COLOR,
              selected: infoBox.local === v.l.id,
              bike: false,
            })),
          )
      : [],
  pick: (wx: number, wy: number, tile: { x: number; y: number }) => pick(wx, wy, tile),
  baskets: () => calendar(clock.minute).season !== "Winter",
});

/** Stufe 0.19: zweite Karte „Norddeich“ (nur ansehen); die Simulation läuft weiter */
const ndWorld = new World(ndMap);
const ndScene = new MapScene("norddeich");
let inNorddeich = false;
let ndStarted = false;
const ndData = {
  map: ndMap,
  level: () => levelAt(0),
  world: ndWorld,
  tool: new BuildTool(ndWorld),
  frozen: () => menu.open,
  ships: () => norddeichShips(ndMap, fleet, clock.minute),
  people: () => {
    if (!info) return [];
    const waiting =
      guests.list.filter((g) => g.state === "norddeich").length + locals.waitingInNorddeich();
    return [
      ...waitingFigures(ndMap, waiting),
      ...arrivingFigures(ndMap, fleet, guests.loads, clock.minute),
    ].map((p, k) => ({
      id: 2_000_000 + k,
      x: p.x,
      y: p.y,
      color: COLORS[k % COLORS.length]!,
      selected: false,
      bike: false,
    }));
  },
  pick: () => infoBox.close(),
  baskets: () => false,
  deco: ndMap.deco,
  // weiter herauszoomen als auf Juist: die ganze Norddeich-Karte passt aufs Bild
  zooms: [0.07, 0.12, 0.25, 0.5, 1],
  // Start: Fahrwasser, Hafen, Bahnhof und Ort auf einen Blick (zum Flugplatz weiter rechts schieben)
  start: {
    x: ndMap.meta.route[Math.floor(ndMap.meta.route.length * 0.6)]![0],
    y: ndMap.meta.route[Math.floor(ndMap.meta.route.length * 0.6)]![1],
    zoomIndex: 1,
    // Fahrwasser nicht unter den Kästen rechts
    rightInset: () => ndUi.reserved(),
    keepVisible: ndMap.meta.route,
  },
  crates: () => {
    if (!goods.hasHall()) return null;
    const [x, y] = ndMap.meta.pois.anleger;
    return { x: x + 1, y: y + 1, n: Math.ceil(goods.waiting / 25) };
  },
};
game.scene.add("norddeich", ndScene, false);

/** aktive Kartenszene (Juist oder Norddeich) */
const activeScene = () => (inNorddeich ? ndScene : scene);

function showNorddeich(on: boolean) {
  if (on === inNorddeich) return;
  inNorddeich = on;
  tool.select(null);
  infoBox.close();
  if (on) {
    game.scene.sleep("map");
    if (!ndStarted) {
      ndStarted = true;
      game.scene.start("norddeich", ndData);
    } else game.scene.wake("norddeich");
  } else {
    game.scene.sleep("norddeich");
    game.scene.wake("map");
  }
  bar.setReadOnly(on);
  ndUi.setActive(on);
}

/** Inhalt der Kästen in der Norddeich-Ansicht */
function norddeichInfo() {
  const now = clock.minute;
  const b = board(fleet, now);
  // Ende des nächsten Tide-Fensters für das erste Schiff
  const boat = fleet.boats()[0];
  let tideEnd: string | null = null;
  if (boat) {
    const t0 = tideTime(0);
    const w = windows(
      model,
      tideTime(now),
      tideTime(now + MINUTES_PER_DAY),
      fleet.minLevel(fleet.typeOf(boat.uid)),
    )[0];
    if (w) tideEnd = formatClock(calendar((w.end - t0) / 60000));
  }
  const st = guests.stats();
  return {
    ...b,
    tideEnd,
    tourists: tourists(fleet, now, {
      guests: st.norddeich,
      locals: locals.waitingInNorddeich(),
      cancelled: st.cancelledToday,
    }),
    goods: goodsBox(goods, fleet, now),
  };
}

/** Antippen ohne Werkzeug: Gast (Figur) vor Haus, sonst Fenster zu */
function pick(wx: number, wy: number, tile: { x: number; y: number }) {
  if (!info) return;
  const k = figureScale(scene.cameras.main.zoom);
  let best: { id: number; d: number } | null = null;
  const all = guests
    .visible(clock.minute)
    .map((v) => ({ id: v.g.id, x: v.x, y: v.y }))
    .concat(locals.visible(clock.minute).map((v) => ({ id: LOCAL_ID + v.l.id, x: v.x, y: v.y })));
  for (const v of all) {
    const p = tileToScreen(v.x, v.y);
    const dx = Math.abs(wx - p.sx);
    const top = p.sy - (FIGURE.h + 6) * k;
    if (dx > FIGURE.w * 1.5 * k || wy < top || wy > p.sy + 6 * k) continue;
    const d = dx + Math.abs(wy - (p.sy - (FIGURE.h * k) / 2));
    if (!best || d < best.d) best = { id: v.id, d };
  }
  if (best) {
    if (best.id >= LOCAL_ID) infoBox.showLocal(best.id - LOCAL_ID);
    else infoBox.showGuest(best.id);
    return;
  }
  const h = world.houseAt(tile.x, tile.y);
  if (h) infoBox.showHouse(h);
  else if (tile.y >= map.h - 4 && tile.y < map.h + 2) {
    // Stufe 0.19: am Südrand (Richtung Norddeich, wo die Schiffe verschwinden) zur Norddeich-Karte
    showNorddeich(true);
  } else infoBox.close();
}

/** laufendes Spiel (null = noch keins gestartet) */
let info: GameInfo | null = null;

const hud = createHud({
  stage,
  clock,
  model,
  attribution: `${meta.attribution.split(" (")[0]!} · Pegeldaten: WSV, PEGELONLINE`,
  levelAt,
  zoom: (step) => activeScene().setZoomIndex(activeScene().zoomIndex + step),
  onMenu: () => {
    tool.select(null);
    menu.openMenu();
  },
  player: () =>
    info
      ? `${info.name || DEFAULT_NAME} · ${info.mode === "kreativ" ? "Kreativ" : "Wirtschaft"}`
      : "",
  bars: currentBars,
  cash: () =>
    info && economy.hasCash ? { text: `💰 ${euro(economy.cash)}`, minus: economy.cash < 0 } : null,
  people: () => {
    if (!info) return { line: "", details: [] };
    const s = guests.stats();
    return {
      line: `👥 ${s.locals} · 🧳 ${s.onIsland} · 🛏 ${s.freeBeds} frei${s.full ? " · Insel voll" : ""}`,
      details: [
        `Einheimische: ${s.locals}`,
        `Gäste auf der Insel: ${s.onIsland}`,
        `Gästebetten: ${s.beds} (${s.freeBeds} frei)`,
        `Gebucht, warten in Norddeich: ${s.norddeich}`,
        `Warten am Anleger: ${s.waiting}`,
        `Heute angereist: ${s.arrivedToday} · abgereist: ${s.leftToday} · abgesagt: ${s.cancelledToday}`,
      ],
    };
  },
});

/** Speichern in den automatischen Stand und den Platz des Spiels */
function save(): boolean {
  if (!info) return false;
  fleet.prune(clock.minute);
  guests.prune(clock.minute);
  return writeStore(
    localStorage,
    snapshot(info, world, clock, fleet, guests, economy, bars, locals, news, goods),
    {
      auto: true,
      slot: info.slot,
    },
  );
}

function centerOnTown() {
  const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
  scene.setZoomIndex(1);
  scene.centerOn(ox, oy);
}

const menu = createMenu({
  layer: hud.layer,
  store: () => readStore(localStorage),
  onNew: (i) => {
    info = i;
    showNorddeich(false);
    tool.select(null);
    timetable.close();
    infoBox.close();
    money.close();
    money.closeReport();
    economy.reset(i.mode);
    bars.reset();
    fleet.clear();
    world.clear();
    buildStartTown(world);
    fleet.addShip(START_SHIP);
    // die ersten Gäste buchen gleich beim Start (sonst erst um Mitternacht)
    guests.reset(START_MINUTE);
    guests.book(START_MINUTE);
    locals.reset(START_MINUTE);
    locals.populate();
    news.reset();
    goods.reset(START_MINUTE);
    paper.close();
    clock.minute = START_MINUTE;
    clock.speed = 1;
    clock.paused = false;
    centerOnTown();
    save();
    lastSaveDay = 0;
  },
  onLoad: (s) => {
    showNorddeich(false);
    tool.select(null);
    timetable.close();
    infoBox.close();
    money.close();
    money.closeReport();
    paper.close();
    info = applyState(s, world, clock, fleet, guests, economy, bars, locals, news, goods);
    centerOnTown();
    lastSaveDay = Math.floor(clock.minute / SAVE_EVERY);
  },
  onSave: save,
  onResume: () => {},
});

/** automatisch alle 2 Spieltage speichern */
const SAVE_EVERY = 2 * 1440;
let lastSaveDay = 0;

const timetable = createTimetable({ layer: hud.layer, fleet, model, clock, guests, economy });
const money = createMoney({ layer: hud.layer, economy });
const paper = createNewspaper({ layer: hud.layer, news });
/** erstes Hoch- und Niedrigwasser der nächsten 3 Tage für die Zeitung */
function tideLines(day: number): string[] {
  return ["Heute", "Morgen", "Übermorgen"].map((label, k) => {
    const start = (day + k) * MINUTES_PER_DAY;
    const t0 = tideTime(start);
    const ex = extrema(model, t0, t0 + MINUTES_PER_DAY * 60000);
    const at = (kind: string) => {
      const e = ex.find((x) => x.kind === kind);
      return e ? formatClock(calendar(start + (e.ms - t0) / 60000)) : "–";
    };
    return `${label}: Hochwasser ${at("hoch")}, Niedrigwasser ${at("niedrig")}`;
  });
}
function newsInput(day: number, result: number | null): NewsInput {
  return {
    day,
    bars: bars.bars().map((b) => ({ id: b.id, value: b.value })),
    guests: guests.list
      .filter(onIsland)
      .map((g) => ({ id: g.id, name: g.name, reasons: guestReasons(g) })),
    locals: locals.list
      .filter((l) => l.home !== null && l.state !== "norddeich")
      .map((l) => ({ id: l.id, name: l.name, reasons: locals.mood(l).reasons })),
    tides: tideLines(day),
    result,
  };
}
// Am Monatsende erscheint die Zeitung, danach (nur Wirtschaft) der Monatsbericht
economy.onReport = (r) => {
  if (!info) return;
  news.publish(newsInput(r.month * DAYS_PER_MONTH, economy.hasCash ? r.result : null));
  paper.show(economy.hasCash ? () => money.openReport(r) : null);
};
const infoBox = createInfo({ layer: hud.layer, world, guests, clock, bars, locals });
const bar = createBuildBar(
  hud.layer,
  tool,
  () => {
    money.close();
    timetable.toggle();
  },
  () => {
    timetable.close();
    money.toggle();
  },
  () => {
    timetable.close();
    money.close();
    paper.toggle();
  },
);
const ndUi = createNorddeich({
  layer: hud.layer,
  onToggle: () => {
    if (info) showNorddeich(!inNorddeich);
  },
});
tool.onChange = () => {
  if (tool.active) infoBox.close();
  bar.update();
  scene.markPreview();
};

let last = performance.now();
function loop(now: number) {
  if (!menu.open) clock.tick(now - last);
  last = now;
  if (info && !menu.open) {
    // Waren zuerst: um 6 Uhr wissen die Gäste dann schon, ob etwas fehlt
    goods.advance(clock.minute);
    guests.advance(clock.minute);
    locals.advance(clock.minute);
    bars.tick(clock.minute);
    const k = Math.floor(clock.minute / SAVE_EVERY);
    if (k !== lastSaveDay) {
      lastSaveDay = k;
      save();
    }
  }
  hud.update();
  timetable.update();
  if (inNorddeich) ndUi.update(norddeichInfo());
  infoBox.update();
  money.update();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Fokusverlust pausiert (TW-AK-24)
const pause = () => {
  clock.setSpeed(0);
  hud.update();
};
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pause();
  save();
});
window.addEventListener("pagehide", () => save());

window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (menu.open) {
    if (e.key === "Escape") menu.escape();
    return;
  }
  if (e.key === " ") {
    if (clock.paused) clock.setSpeed(clock.speed);
    else clock.setSpeed(0);
    e.preventDefault();
  } else if (e.key === "1") clock.setSpeed(1);
  else if (e.key === "2") clock.setSpeed(2);
  else if (e.key === "3") clock.setSpeed(4);
  else if (e.key === "f" || e.key === "F") {
    if (info) {
      tool.select(null);
      money.close();
      timetable.toggle();
    }
    return;
  } else if ((e.key === "n" || e.key === "N") && info) {
    showNorddeich(!inNorddeich);
    return;
  } else if ((e.key === "r" || e.key === "R") && tool.canRotate) {
    tool.rotate();
    return;
  } else if (e.key === "Escape") {
    if (paper.isOpen) paper.close();
    else if (money.reportOpen) money.closeReport();
    else if (money.isOpen) money.close();
    else if (timetable.isOpen) timetable.close();
    else if (infoBox.isOpen) infoBox.close();
    else if (tool.pending) tool.cancel();
    else if (tool.active) tool.select(null);
    else if (info) menu.openMenu();
    return;
  } else return;
  hud.update();
});

/** freier Bauplatz am Weg, möglichst nah am Ort (auf Wunsch nur auf einer Düne) */
function site(dune: boolean): { x: number; y: number } | null {
  const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let y = oy - 60; y <= oy + 60; y++) {
    for (let x = ox - 60; x <= ox + 60; x++) {
      if (x < 0 || y < 0 || x >= map.w || y >= map.h) continue;
      if (dune && map.terrain[y * map.w + x] !== 4) continue; // Düne
      if (world.canHouse(x, y) !== "ok") continue;
      const d = (x - ox) ** 2 + (y - oy) ** 2;
      if (d < bestD) {
        bestD = d;
        best = { x, y };
      }
    }
  }
  return best;
}

if (debugEnabled) {
  window.__dampf = {
    ready: () => game.scene.isActive("map"),
    state: () => {
      const c = calendar(clock.minute);
      return {
        minute: clock.minute,
        day: c.day,
        season: c.season,
        clock: formatClock(c),
        speed: clock.speed,
        paused: clock.paused,
        level: levelAt(0),
        zoom: activeScene().cameras?.main?.zoom ?? 0,
        center: game.scene.isActive("map") ? scene.centerTile() : { x: 0, y: 0 },
        tool: tool.tool,
        menuOpen: menu.open,
        player: info,
        paths: world.countPaths(),
        houses: [...world.houses.values()].map((h) => ({ kind: h.kind, x: h.x, y: h.y })),
        piers: [...world.piers.values()].map((p) => ({ size: p.size, x: p.x, y: p.y })),
        ships: fleet.ships.map((s) => ({
          uid: s.uid,
          type: s.type,
          status: shipStatus(fleet, s, clock.minute),
          trips: s.trips.map((t) => ({ dep: t.dep, from: t.from })),
        })),
        visibleShips: placer.positions(fleet, clock.minute).map((p) => p.name),
        view: inNorddeich ? "norddeich" : "juist",
        norddeichShips: norddeichShips(ndMap, fleet, clock.minute).map((p) => p.name),
        goods: {
          hall: goods.hasHall(),
          stock: goods.stock,
          waiting: goods.waiting,
          empty: goods.empty,
          demand: goods.demand(),
        },
        people: guests.stats(),
        guests: guests.list.map((g) => {
          const h = g.house !== null ? world.houses.get(g.house) : undefined;
          return {
            id: g.id,
            name: g.name,
            state: g.state,
            house: h ? [h.x, h.y] : null,
            mood: guestMood(g),
            notes: { ...g.notes },
            bike: guests.hasBike(g, clock.minute),
          };
        }),
        bars: bars.bars().map((b) => ({ id: b.id, value: b.value, trend: b.trend })),
        locals: (() => {
          const ctx = bars.localContext();
          return locals.list.map((l) => {
            const h = l.home !== null ? world.houses.get(l.home) : undefined;
            return {
              id: l.id,
              name: l.name,
              home: h ? { x: h.x, y: h.y } : null,
              job: l.job,
              state: l.state,
              mood: locals.mood(l, ctx).mood,
              badDays: l.badDays,
            };
          });
        })(),
        jobSlots: locals.totalSlots(),
        visibleLocals: locals.visible(clock.minute).map((v) => ({ id: v.l.id, x: v.x, y: v.y })),
        news: { issues: news.issues.length, latest: news.latest, open: paper.isOpen },
        houseMoods: [...world.houses.values()].flatMap((h) => {
          const m = bars.houseMood(h);
          return m ? [{ x: h.x, y: h.y, mood: m.mood }] : [];
        }),
        visibleGuests: guests.visible(clock.minute).map((v) => v.g.id),
        houseRooms: [...world.houses.values()].map((h) => ({ x: h.x, y: h.y, rented: h.rented })),
        money: {
          cash: economy.cash,
          hasCash: economy.hasCash,
          prices: { ...economy.prices },
          factor: economy.priceFactor(),
          month: economy.month,
          reports: economy.reports.map((r) => r.month),
        },
        beach: {
          crossings: [...world.crossings.values()].map((x) => ({ x: x.x, y: x.y })),
          sections: [...world.sections.values()].map((sec) => ({
            tiles: sec.tiles.map((t) => ({ ...t })),
            rental: sec.rental ? { ...sec.rental } : null,
            guard: sec.guard ? { ...sec.guard } : null,
            guests: guests.beachGuests(sec),
            baskets: sec.rental && c.season !== "Winter" ? BASKETS : 0,
            rented: guests.basketsUsed(sec),
          })),
          factor: economy.beachFactor(),
        },
      };
    },
    duneSite: () => site(true),
    houseSite: () => site(false),
    airfieldSite: () => {
      const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
      const r = findFreeLand(world, 17, 3, { x: ox, y: oy });
      if (!r) return null;
      world.placePath(r.x + 16, r.y + 1, Path.Sand);
      return { x: r.x + 15, y: r.y + 1 };
    },
    freeLand: (w, h) => {
      const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
      return findFreeLand(world, w, h, { x: ox, y: oy });
    },
    view: (x, y, zoomIndex) => {
      activeScene().setZoomIndex(zoomIndex);
      activeScene().centerOn(x, y);
    },
    tileToClient: (x, y) => activeScene().tileToClient(x, y),
    guestClient: (id) => {
      const v = guests.visible(clock.minute).find((x) => x.g.id === id);
      if (!v) return null;
      const p = scene.tileToClient(v.x, v.y);
      const k = figureScale(scene.cameras.main.zoom) * scene.cameras.main.zoom;
      return { x: p.x, y: p.y - (FIGURE.h * k) / 2 };
    },
    localClient: (id) => {
      const v = locals.visible(clock.minute).find((x) => x.l.id === id);
      if (!v) return null;
      const p = scene.tileToClient(v.x, v.y);
      const k = figureScale(scene.cameras.main.zoom) * scene.cameras.main.zoom;
      return { x: p.x, y: p.y - (FIGURE.h * k) / 2 };
    },
    setBadDays: (id, days) => {
      const l = locals.get(id);
      if (l) l.badDays = days;
    },
    pathAt: (x, y) => world.pathAt(x, y),
    enoughWater: (uid, dep) => fleet.enoughWater(fleet.typeOf(uid), dep),
    norddeich: (on) => showNorddeich(on),
    hallSite: () => {
      for (const p of world.piers.values()) {
        for (let dy = -11; dy <= 11; dy++)
          for (let dx = -11; dx <= 11; dx++)
            if (world.canHouse(p.x + dx, p.y + dy, "gueterhalle") === "ok")
              return { x: p.x + dx, y: p.y + dy };
      }
      return null;
    },
    skip: (minutes) => {
      clock.minute += minutes;
      hud.update();
    },
  };
}
