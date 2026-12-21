import Phaser from "phaser";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import { parseIsland, type IslandMeta } from "./logic/terrain.ts";
import { NORDERNEY_RIFFGAT, waterLevel } from "./logic/tide.ts";
import { Clock } from "./logic/clock.ts";
import { calendar, formatClock, tideTime } from "./logic/calendar.ts";
import { MapScene } from "./render/MapScene.ts";
import { createHud } from "./ui/hud.ts";
import { createBuildBar } from "./ui/buildbar.ts";
import { World, findFreeLand } from "./logic/build.ts";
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
const [meta, bin] = await Promise.all([
  fetch(`${base}data/insel.json`).then((r) => r.json() as Promise<IslandMeta>),
  fetch(`${base}data/insel.bin`).then((r) => r.arrayBuffer()),
]);
const map = parseIsland(meta, bin);
const model = NORDERNEY_RIFFGAT;
const clock = new Clock();
const levelAt = (offset: number) => waterLevel(model, tideTime(clock.minute + offset));

const world = new World(map);
const tool = new BuildTool(world);
const channel = computeChannel(map);
const fleet = new Fleet(model, channel.sill, world);
const placer = new ShipPlacer(world, channel);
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
});

/** laufendes Spiel (null = noch keins gestartet) */
let info: GameInfo | null = null;

const hud = createHud({
  stage,
  clock,
  model,
  attribution: `${meta.attribution.split(" (")[0]!} · Pegeldaten: WSV, PEGELONLINE`,
  levelAt,
  zoom: (step) => scene.setZoomIndex(scene.zoomIndex + step),
  onMenu: () => {
    tool.select(null);
    menu.openMenu();
  },
  player: () =>
    info
      ? `${info.name || DEFAULT_NAME} · ${info.mode === "kreativ" ? "Kreativ" : "Wirtschaft"}`
      : "",
});

/** Speichern in den automatischen Stand und den Platz des Spiels */
function save(): boolean {
  if (!info) return false;
  fleet.prune(clock.minute);
  return writeStore(localStorage, snapshot(info, world, clock, fleet), {
    auto: true,
    slot: info.slot,
  });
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
    tool.select(null);
    timetable.close();
    fleet.clear();
    world.clear();
    buildStartTown(world);
    fleet.addShip(START_SHIP);
    clock.minute = START_MINUTE;
    clock.speed = 1;
    clock.paused = false;
    centerOnTown();
    save();
    lastSaveDay = 0;
  },
  onLoad: (s) => {
    tool.select(null);
    timetable.close();
    info = applyState(s, world, clock, fleet);
    centerOnTown();
    lastSaveDay = Math.floor(clock.minute / SAVE_EVERY);
  },
  onSave: save,
  onResume: () => {},
});

/** automatisch alle 2 Spieltage speichern */
const SAVE_EVERY = 2 * 1440;
let lastSaveDay = 0;

const timetable = createTimetable({ layer: hud.layer, fleet, model, clock });
const bar = createBuildBar(hud.layer, tool, () => timetable.toggle());
tool.onChange = () => {
  bar.update();
  scene.markPreview();
};

let last = performance.now();
function loop(now: number) {
  if (!menu.open) clock.tick(now - last);
  last = now;
  if (info && !menu.open) {
    const k = Math.floor(clock.minute / SAVE_EVERY);
    if (k !== lastSaveDay) {
      lastSaveDay = k;
      save();
    }
  }
  hud.update();
  timetable.update();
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
      timetable.toggle();
    }
    return;
  } else if (e.key === "Escape") {
    if (timetable.isOpen) timetable.close();
    else if (tool.pending) tool.cancel();
    else if (tool.active) tool.select(null);
    else if (info) menu.openMenu();
    return;
  } else return;
  hud.update();
});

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
        zoom: game.scene.isActive("map") ? scene.cameras.main.zoom : 0,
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
      };
    },
    freeLand: (w, h) => {
      const [ox, oy] = meta.pois.ort ?? meta.pois.hafen;
      return findFreeLand(world, w, h, { x: ox, y: oy });
    },
    view: (x, y, zoomIndex) => {
      scene.setZoomIndex(zoomIndex);
      scene.centerOn(x, y);
    },
    tileToClient: (x, y) => scene.tileToClient(x, y),
    pathAt: (x, y) => world.pathAt(x, y),
    enoughWater: (uid, dep) => fleet.enoughWater(fleet.typeOf(uid), dep),
    skip: (minutes) => {
      clock.minute += minutes;
      hud.update();
    },
  };
}
