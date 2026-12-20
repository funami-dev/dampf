import Phaser from "phaser";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import { parseIsland, type IslandMeta } from "./logic/terrain.ts";
import { NORDERNEY_RIFFGAT, waterLevel } from "./logic/tide.ts";
import { Clock } from "./logic/clock.ts";
import { calendar, formatClock, tideTime } from "./logic/calendar.ts";
import { MapScene } from "./render/MapScene.ts";
import { createHud } from "./ui/hud.ts";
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
  showRuhezonen: () => false,
});

const hud = createHud({
  stage,
  clock,
  model,
  attribution: `${meta.attribution.split(" (")[0]!} · Pegeldaten: WSV, PEGELONLINE`,
  levelAt,
  zoom: (step) => scene.setZoomIndex(scene.zoomIndex + step),
});

let last = performance.now();
function loop(now: number) {
  clock.tick(now - last);
  last = now;
  hud.update();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Fokusverlust pausiert (TW-AK-24)
const pause = () => {
  clock.setSpeed(0);
  hud.update();
};
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => document.hidden && pause());

window.addEventListener("keydown", (e) => {
  if (e.key === " ") {
    if (clock.paused) clock.setSpeed(clock.speed);
    else clock.setSpeed(0);
    e.preventDefault();
  } else if (e.key === "1") clock.setSpeed(1);
  else if (e.key === "2") clock.setSpeed(2);
  else if (e.key === "3") clock.setSpeed(4);
  else return;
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
      };
    },
    skip: (minutes) => {
      clock.minute += minutes;
      hud.update();
    },
  };
}
