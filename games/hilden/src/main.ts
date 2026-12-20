import * as THREE from "three";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import "./ui/style.css";
import type { CityIndex, Place } from "./logic/city.ts";
import { parseTile } from "./logic/tile.ts";
import {
  FAR,
  START_VIEW,
  boundsOf,
  cameraPos,
  clampView,
  hashToView,
  lerpView,
  selectTiles,
  tileKey,
  viewToHash,
  type Bounds,
  type View,
} from "./logic/view.ts";
import {
  atBerlinHour,
  berlinHour,
  formatHour,
  lightFor,
  sunPosition,
  type Light,
  type Sun,
} from "./logic/sun.ts";
import { browserStore, load, save, type SaveData } from "./logic/save.ts";
import {
  buildTile,
  disposeTile,
  groundUniforms,
  lampMaterial,
  setLod,
  windowUniforms,
  type TileMesh,
} from "./render/tileMesh.ts";
import { Labels } from "./render/labels.ts";
import { buildFigure } from "./render/figure.ts";
import { BusFleet, StopSigns, busWindowMaterial } from "./render/bus.ts";
import { busesAt, outdated, prepare, type Bus, type O3, type O3Data } from "./logic/bus.ts";
import { mergeStops, stopMarkers, type Stop } from "./logic/stops.ts";
import { StopMarkers } from "./render/stopMarkers.ts";
import {
  EYE,
  PITCH_LIMIT,
  RADIUS,
  RUN_SPEED,
  WALK_FAR,
  WALK_SPEED,
  buildWalls,
  findStart,
  groundHeightAt,
  hashToWalk,
  insideBuilding,
  moveWalker,
  rayDistance,
  tilesAround,
  walkToHash,
  wallDistance,
  type TileWalls,
  type Walker,
} from "./logic/walk.ts";
import { debugEnabled } from "./debug.ts";

const FOV = 45;
const WALK_FOV = 65;
const DATA = `${import.meta.env.BASE_URL}data/`;
const MAX_CACHE = 80;
const isTouch = matchMedia("(pointer: coarse)").matches;

const store = browserStore();
let data: SaveData = load(store);

// --- DOM / Renderer ---
const stage = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
Object.assign(renderer.domElement.style, {
  position: "absolute",
  inset: "0",
  width: "100%",
  height: "100%",
  touchAction: "none",
});
stage.append(renderer.domElement);
const layer = document.createElement("div");
layer.className = "hi-layer";
stage.append(layer);
layer.innerHTML = `
  <div class="hi-stops"></div>
  <div class="hi-labels"></div>
  <div class="hi-loading" role="status">Hilden wird gebaut …</div>
  <div class="hi-top">
    <button class="hi-btn" type="button" data-b="walk">🚶 Zu Fuß</button>
    <button class="hi-btn" type="button" data-b="shoulder" aria-label="Schulterblick" hidden>👀</button>
    <button class="hi-btn" type="button" data-b="menu">Menü</button>
  </div>
  <div class="hi-stick" role="slider" aria-label="Laufen" hidden><div class="hi-knob"></div></div>
  <div class="hi-toast" role="status"></div>
  <div class="hi-info" role="dialog" aria-live="polite" hidden></div>
  <div class="hi-attr">© OpenStreetMap-Mitwirkende · Geobasis NRW</div>`;
const $ = <T extends HTMLElement>(sel: string) => layer.querySelector<T>(sel)!;
const loadingEl = $(".hi-loading");
const infoEl = $(".hi-info");
const walkBtn = $<HTMLButtonElement>('[data-b="walk"]');
const shoulderBtn = $<HTMLButtonElement>('[data-b="shoulder"]');
const stickEl = $(".hi-stick");
const knob = $(".hi-knob");
const toastEl = $(".hi-toast");
let toastTimer = 0;
function toast(text: string, seconds = 3) {
  toastEl.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toastEl.textContent = ""), seconds * 1000);
}

// --- Szene ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 9000);
const hemi = new THREE.HemisphereLight(0xdfefff, 0xb7a98a, 1.2);
const sunLight = new THREE.DirectionalLight(0xfff2dd, 2.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.6;
sunLight.shadow.intensity = 0.55;
scene.add(hemi, sunLight, sunLight.target);
const base = new THREE.Mesh(
  new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2),
  new THREE.MeshLambertMaterial({ color: "#eef0df", depthWrite: false, depthTest: false }),
);
base.renderOrder = 1;
base.receiveShadow = true;
scene.add(base);
scene.fog = new THREE.Fog(0xbfe3ff, 3000, 6000);
scene.background = new THREE.Color(0xbfe3ff);
const figure = buildFigure();
figure.group.visible = false;
scene.add(figure.group);

// --- Zustand ---
let index: CityIndex | null = null;
let bounds: Bounds = { minX: -3000, minY: -3000, maxX: 3000, maxY: 3000 };
let view: View = START_VIEW;
let flight: { from: View; to: View; t0: number; dur: number } | null = null;
let paused = false;
let overlay: HTMLElement | null = null;
let dirty = true;
let labels: Labels | null = null;
// --- Ortsbus O3 (Version 2.3) ---
let o3: O3 | null = null;
const fleet = new BusFleet();
scene.add(fleet.group);
let stopSigns: StopSigns | null = null;
let stopSignsShown = 0;
/** Testzeit für die Busse (null = echte Zeit) */
let busTime: number | null = null;
let busUpdated = -Infinity;
const busNow = () => new Date(busTime ?? Date.now());
async function loadO3() {
  try {
    const r = await fetch(`${DATA}o3.json`);
    if (!r.ok) return;
    o3 = prepare((await r.json()) as O3Data);
  } catch {
    o3 = null;
  } finally {
    buildStops();
  }
}
/** Haltestellen (Version 2.4): OSM-Haltestellen plus O3-Haltestellen ohne Gegenstück */
let stops: Stop[] = [];
let markers: StopMarkers | null = null;
let shelterCount = 0;
function buildStops() {
  if (!index) return;
  stops = mergeStops(index.stops ?? [], o3?.data.stops ?? []);
  stopSigns = new StopSigns(stops);
  scene.add(stopSigns.group);
  markers = new StopMarkers($(".hi-stops"), stopMarkers(stops));
  dirty = true;
}
/** H-Markierungen nur von weiter oben (zu nah: Schilder, zu hoch: zu voll) */
const markersOn = () => !walker && view.h >= 150 && view.h <= 500;
/** Busse bewegen: von nah jedes Bild, von weit oben 5× pro Sekunde */
function updateBuses(now: number) {
  if (!o3 || paused) return;
  const near = !!walker || view.h < 400;
  if (!near && now - busUpdated < 200) return;
  busUpdated = now;
  const buses = busesAt(o3, busNow());
  if (buses.length || fleet.shown.length) dirty = true;
  fleet.update(buses, o3.data.line, walker ? 1 : Math.max(1, Math.min(2.5, view.h / 300)));
}
let sun: Sun = sunPosition(new Date());
let light: Light = lightFor(sun);
let lastSun = 0;
const tiles = new Map<
  string,
  { mesh: TileMesh | null; walls?: TileWalls; used: number; failed?: boolean }
>();
// Zu Fuß
let walker: Walker | null = null;
let pendingWalk: { x: number; y: number; dir: number; exact: boolean } | null = null;
let shoulder = false;
let walkSpeed = 0;
let walkAcc = 0;
let camTrans: { pos: THREE.Vector3; quat: THREE.Quaternion; t0: number } | null = null;
let nearInfo: string | null = null;
const stick = { x: 0, y: 0 };
let available = new Set<string>();
let inFlight = 0;
const queue: string[] = [];
let shown: TileMesh[] = [];

const effectiveDate = () => (data.hour === null ? new Date() : atBerlinHour(new Date(), data.hour));

function persist() {
  save(store, data);
}

// --- Laden ---
async function start() {
  const res = await fetch(`${DATA}index.json`);
  index = (await res.json()) as CityIndex;
  available = new Set(index.tiles.map(([i, j]) => tileKey(i, j)));
  bounds = boundsOf(index.boundary, 150);
  $(".hi-attr").textContent = "© OpenStreetMap-Mitwirkende · Geobasis NRW";
  const fromHash = hashToView(location.hash, bounds);
  view = fromHash ?? (data.view ? clampView(data.view, bounds) : START_VIEW);
  const walkHash = hashToWalk(location.hash, bounds);
  const w = walkHash ?? (fromHash ? null : (data.walk ?? null));
  if (w) {
    pendingWalk = { x: w.x, y: w.y, dir: w.dir, exact: true };
    view = clampView({ x: w.x, y: w.y, h: 300, tilt: 45, rot: w.dir }, bounds);
  }
  labels = new Labels($(".hi-labels"), index.labels, index.places);
  void loadO3();
  dirty = true;
}

function requestTile(key: string) {
  if (tiles.has(key)) return;
  tiles.set(key, { mesh: null, used: performance.now() });
  queue.push(key);
  pump();
}

function pump() {
  while (inFlight < 4 && queue.length) {
    const key = queue.shift()!;
    const [i, j] = key.split("_").map(Number) as [number, number];
    inFlight++;
    fetch(`${DATA}t_${key}.bin`)
      .then((r) => {
        if (!r.ok) throw new Error(`Kachel ${key}: ${r.status}`);
        return r.arrayBuffer();
      })
      .then((buf) => {
        const g = index!.grid;
        const td = parseTile(buf);
        const ox = g.x0 + i * g.size;
        const oy = g.y0 + j * g.size;
        const walls = buildWalls(td, ox, oy);
        const mesh = buildTile(td, ox, oy, i * 31 + j, (x, y) => groundHeightAt([walls], x, y));
        const entry = tiles.get(key);
        if (!entry) {
          disposeTile(mesh);
          return;
        }
        entry.mesh = mesh;
        entry.walls = walls;
        mesh.group.visible = false;
        scene.add(mesh.group);
        dirty = true;
      })
      .catch(() => {
        const entry = tiles.get(key);
        if (entry) entry.failed = true;
      })
      .finally(() => {
        inFlight--;
        pump();
      });
  }
}

function updateTiles() {
  if (!index) return;
  const aspect = camera.aspect;
  const picks = walker
    ? tilesAround(walker.x, walker.y, WALK_FAR, index.grid, available)
    : selectTiles(view, aspect, FOV, index.grid, available);
  const now = performance.now();
  const want = new Set<string>();
  for (const p of picks) {
    want.add(p.key);
    requestTile(p.key);
    const e = tiles.get(p.key)!;
    e.used = now;
    if (e.mesh && e.mesh.lod !== p.lod) setLod(e.mesh, p.lod);
  }
  // Warteschlange: nähere zuerst
  queue.sort((a, b) => picks.findIndex((p) => p.key === a) - picks.findIndex((p) => p.key === b));
  for (let k = queue.length - 1; k >= 0; k--) {
    if (!want.has(queue[k]!)) {
      tiles.delete(queue[k]!);
      queue.splice(k, 1);
    }
  }
  shown = [];
  for (const [key, e] of tiles) {
    if (!e.mesh) continue;
    e.mesh.group.visible = want.has(key);
    if (e.mesh.group.visible) shown.push(e.mesh);
  }
  if (tiles.size > MAX_CACHE) {
    const old = [...tiles.entries()]
      .filter(([k, e]) => !want.has(k) && e.mesh)
      .sort((a, b) => a[1].used - b[1].used);
    for (const [k, e] of old.slice(0, tiles.size - MAX_CACHE)) {
      scene.remove(e.mesh!.group);
      disposeTile(e.mesh!);
      tiles.delete(k);
    }
  }
  const pending = picks.filter((p) => !tiles.get(p.key)?.mesh && !tiles.get(p.key)?.failed).length;
  loadingEl.hidden = pending === 0;
}

// --- Licht / Tageszeit ---
const DAY_SKY = new THREE.Color(0xbfe3ff);
const DUSK_SKY = new THREE.Color(0xf2b98a);
const NIGHT_SKY = new THREE.Color(0x14223d);
const sky = new THREE.Color();

function updateSun(force = false) {
  const now = performance.now();
  if (!force && now - lastSun < 1000) return;
  lastSun = now;
  sun = sunPosition(effectiveDate());
  light = lightFor(sun);
  const dusk = Math.max(0, 1 - Math.abs(sun.elevation - 1) / 9) * (1 - light.night * 0.6);
  sky
    .copy(DAY_SKY)
    .lerp(DUSK_SKY, dusk * 0.7)
    .lerp(NIGHT_SKY, light.night);
  (scene.background as THREE.Color).copy(sky);
  scene.fog!.color.copy(sky);
  const el = Math.max(sun.elevation, 2) * (Math.PI / 180);
  const az = sun.azimuth * (Math.PI / 180);
  sunLight.userData.dir = new THREE.Vector3(
    Math.sin(az) * Math.cos(el),
    Math.sin(el),
    -Math.cos(az) * Math.cos(el),
  );
  const day = 1 - light.night;
  sunLight.intensity = 2.6 * Math.max(0, Math.min(1, sun.elevation / 8)) * day;
  sunLight.color.set(0xfff2dd).lerp(new THREE.Color(0xffb070), dusk * 0.8);
  hemi.intensity = 0.4 + 1.35 * day;
  hemi.color.set(0xdfefff).lerp(new THREE.Color(0x5a74b0), light.night);
  hemi.groundColor.set(0xb7a98a).lerp(new THREE.Color(0x2a2f45), light.night);
  windowUniforms.uGlow.value = light.lightsOn ? Math.max(light.glow, 0.15) : 0;
  lampMaterial.opacity = light.lightsOn ? Math.max(light.glow, 0.15) : 0;
  busWindowMaterial.emissiveIntensity = light.lightsOn ? 0.5 + light.glow * 0.4 : 0;
  stage.classList.toggle("hi-night", light.night > 0.55);
  dirty = true;
}

// --- Kamera ---
function shadowAround(x: number, y: number, size: number) {
  const sc = sunLight.shadow.camera;
  sc.left = sc.bottom = -size;
  sc.right = sc.top = size;
  sc.near = 10;
  sc.far = 6000;
  sc.updateProjectionMatrix();
  const dir = (sunLight.userData.dir as THREE.Vector3 | undefined) ?? new THREE.Vector3(0, 1, 0);
  sunLight.target.position.set(x, 0, -y);
  sunLight.position.copy(sunLight.target.position).addScaledVector(dir, 3000);
  sunLight.target.updateMatrixWorld();
}

/** Kamera zu Fuß: Ego-Sicht oder Schulterblick */
function applyWalkCamera(w: Walker, now: number) {
  const r = (w.dir * Math.PI) / 180;
  const fx = Math.sin(r);
  const fy = Math.cos(r);
  const p = (w.pitch * Math.PI) / 180;
  const gy = groundHeightAt(nearWalls(w.x, w.y, 5), w.x, w.y);
  const eye = EYE + gy;
  if (shoulder) {
    const back = Math.max(
      0.6,
      Math.min(3.4, rayDistance(nearWalls(), w.x, w.y, w.dir + 180, 3.8) - 0.4),
    );
    camera.position.set(w.x - fx * back, 2.2 + gy, -(w.y - fy * back));
    camera.up.set(0, 1, 0);
    camera.lookAt(w.x + fx * 3, 1.5 + gy + Math.tan(p) * 3, -(w.y + fy * 3));
  } else {
    camera.position.set(w.x, eye, -w.y);
    camera.up.set(0, 1, 0);
    camera.lookAt(w.x + fx * Math.cos(p), eye + Math.sin(p), -(w.y + fy * Math.cos(p)));
  }
  if (camTrans) {
    const t = Math.min(1, (now - camTrans.t0) / 1300);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const toPos = camera.position.clone();
    const toQuat = camera.quaternion.clone();
    camera.position.lerpVectors(camTrans.pos, toPos, e);
    camera.quaternion.slerpQuaternions(camTrans.quat, toQuat, e);
    if (t >= 1) camTrans = null;
  }
  camera.fov = WALK_FOV;
  camera.near = 0.1;
  camera.far = WALK_FAR + 300;
  camera.updateProjectionMatrix();
  const fog = scene.fog as THREE.Fog;
  fog.near = 150;
  fog.far = WALK_FAR;
  figure.group.visible = shoulder && !camTrans;
  figure.group.position.set(w.x, gy, -w.y);
  figure.group.rotation.y = Math.PI - r;
  shadowAround(w.x, w.y, 140);
}

function applyCamera() {
  camera.fov = FOV;
  figure.group.visible = false;
  const v = { ...view, tilt: Math.max(view.tilt, 0.05) };
  const [cx, cy, cz] = cameraPos(v);
  camera.position.set(cx, cz, -cy);
  camera.up.set(0, 1, 0);
  camera.lookAt(view.x, 0, -view.y);
  camera.near = Math.max(1, view.h * 0.02);
  camera.far = FAR + view.h * 2 + 1500;
  camera.updateProjectionMatrix();
  const fog = scene.fog as THREE.Fog;
  fog.near = view.h * 0.9 + 1600;
  fog.far = view.h * 1.1 + FAR + 200;
  // Schatten folgen dem Blickpunkt
  shadowAround(view.x, view.y, Math.min(1500, Math.max(160, view.h * 0.95)));
}

function setView(v: View) {
  view = clampView(v, bounds);
  dirty = true;
  scheduleHash();
}

let hashTimer = 0;
function scheduleHash() {
  clearTimeout(hashTimer);
  hashTimer = window.setTimeout(() => {
    const h = walker ? walkToHash(walker) : viewToHash(view);
    if (location.hash !== h) history.replaceState(null, "", h);
    data = {
      ...data,
      view,
      walk: walker ? { x: walker.x, y: walker.y, dir: walker.dir } : null,
    };
    persist();
  }, 250);
}

window.addEventListener("hashchange", () => {
  const w = hashToWalk(location.hash, bounds);
  if (w) {
    if (!walker || walkToHash(walker) !== walkToHash(w)) pendingWalk = { ...w, exact: true };
    return;
  }
  const v = hashToView(location.hash, bounds);
  if (v && (walker || viewToHash(v) !== viewToHash(view))) {
    if (walker) leaveWalk();
    flyTo(v);
  }
});

// --- Kleinkram (Bänke, Poller, Masten) nur aus der Nähe ---
const DETAIL_DIST = 180;
let detailCounts = { sidewalks: 0, marks: 0, props: 0 };
function updateDetail() {
  const near = walker ? { x: walker.x, y: walker.y } : view.h < 150 ? view : null;
  const size = index?.grid.size ?? 500;
  detailCounts = { sidewalks: 0, marks: 0, props: 0 };
  for (const t of shown) {
    const x0 = t.group.position.x;
    const y0 = -t.group.position.z;
    let on = false;
    if (near) {
      const dx = Math.max(x0 - near.x, 0, near.x - (x0 + size));
      const dy = Math.max(y0 - near.y, 0, near.y - (y0 + size));
      on = Math.hypot(dx, dy) < DETAIL_DIST;
    }
    t.detail.visible = on;
    detailCounts.sidewalks += t.counts.sidewalks;
    detailCounts.marks += t.counts.marks;
    if (on) detailCounts.props += t.counts.props;
  }
}

// --- Zu Fuß ---
/** Wände der geladenen Kacheln rund um (x, y) */
function nearWalls(x = walker?.x ?? view.x, y = walker?.y ?? view.y, r = 300): TileWalls[] {
  const out: TileWalls[] = [];
  if (!index) return out;
  const g = index.grid;
  for (const [key, e] of tiles) {
    if (!e.walls) continue;
    const [i, j] = key.split("_").map(Number) as [number, number];
    const x0 = g.x0 + i * g.size;
    const y0 = g.y0 + j * g.size;
    if (x < x0 - r || x > x0 + g.size + r || y < y0 - r || y > y0 + g.size + r) continue;
    out.push(e.walls);
  }
  return out;
}

function tileLoadedAt(x: number, y: number) {
  if (!index) return false;
  const g = index.grid;
  const key = tileKey(Math.floor((x - g.x0) / g.size), Math.floor((y - g.y0) / g.size));
  return available.has(key) && !!tiles.get(key)?.walls;
}

/** Zu Fuß bei (x, y) beginnen; liegt der Punkt nicht frei, auf der nächsten Straße. */
function tryStartWalk(x: number, y: number, dir: number, exact: boolean): boolean {
  if (!tileLoadedAt(x, y)) return false;
  const walls = nearWalls(x, y, 450);
  let p: [number, number] | null = [x, y];
  const free = !insideBuilding(walls, x, y) && wallDistance(walls, x, y, 1) >= RADIUS;
  if (!exact || !free) p = findStart(walls, x, y, 400);
  if (!p) {
    toast("Hier ist kein Weg in der Nähe – schau dir eine Straße an und versuch es noch mal.");
    return true;
  }
  camTrans = {
    pos: camera.position.clone(),
    quat: camera.quaternion.clone(),
    t0: performance.now(),
  };
  walker = { x: p[0], y: p[1], dir, pitch: 0 };
  flight = null;
  hideInfo();
  nearInfo = null;
  updateWalkUi();
  scheduleHash();
  dirty = true;
  return true;
}

function enterWalk() {
  if (!index || walker) return;
  pendingWalk = { x: view.x, y: view.y, dir: view.rot, exact: false };
}

function leaveWalk() {
  if (!walker) return;
  const w = walker;
  walker = null;
  pendingWalk = null;
  camTrans = null;
  shoulder = false;
  hideInfo();
  view = clampView({ x: w.x, y: w.y, h: 60, tilt: 70, rot: w.dir }, bounds);
  flyTo({ x: w.x, y: w.y, h: 380, tilt: 52, rot: w.dir }, 1300);
  updateWalkUi();
  scheduleHash();
}

function updateWalkUi() {
  const walking = !!walker;
  walkBtn.textContent = walking ? "🗺️ Von oben" : "🚶 Zu Fuß";
  shoulderBtn.hidden = !walking;
  stickEl.hidden = !walking;
  stage.classList.toggle("hi-walking", walking);
}

function walkStep(dt: number) {
  const w = walker!;
  const k = (...c: string[]) => c.some((x) => keys.has(x));
  const turn = (k("KeyE") ? 1 : 0) - (k("KeyQ") ? 1 : 0);
  if (turn) w.dir = (((w.dir + turn * 90 * dt) % 360) + 360) % 360;
  let fwd = (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0) - stick.y;
  let side = (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0) + stick.x;
  const len = Math.hypot(fwd, side);
  if (len > 1) {
    fwd /= len;
    side /= len;
  }
  const run = k("ShiftLeft", "ShiftRight") || Math.hypot(stick.x, stick.y) > 0.95;
  const speed = (run ? RUN_SPEED : WALK_SPEED) * Math.min(1, len);
  const r = (w.dir * Math.PI) / 180;
  const vx =
    (Math.sin(r) * fwd + Math.cos(r) * side) * (len > 0.05 ? speed / Math.max(len, 1e-6) : 0);
  const vy =
    (Math.cos(r) * fwd - Math.sin(r) * side) * (len > 0.05 ? speed / Math.max(len, 1e-6) : 0);
  const sx = w.x;
  const sy = w.y;
  walkAcc += dt;
  if (len > 0.05) {
    const walls = nearWalls(w.x, w.y, 30);
    while (walkAcc >= 1 / 60) {
      [w.x, w.y] = moveWalker(walls, w.x, w.y, vx / 60, vy / 60, tileLoadedAt);
      walkAcc -= 1 / 60;
    }
  } else walkAcc = 0;
  walkSpeed = dt > 0 ? Math.hypot(w.x - sx, w.y - sy) / dt : 0;
  figure.animate(dt, walkSpeed);
  if (turn || walkSpeed > 0.01) {
    dirty = true;
    scheduleHash();
  }
  if (camTrans) dirty = true;
  // Wahrzeichen in der Nähe zeigen ihren Info-Text
  for (const p of index!.places) {
    if (!p.star) continue;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d < 25 && nearInfo !== p.id) {
      nearInfo = p.id;
      showInfo(p);
    } else if (d > 35 && nearInfo === p.id) {
      nearInfo = null;
      hideInfo();
    }
  }
}

function look(dxPx: number, dyPx: number) {
  if (!walker) return;
  walker.dir = (((walker.dir + dxPx * 0.25) % 360) + 360) % 360;
  walker.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, walker.pitch - dyPx * 0.2));
  dirty = true;
  scheduleHash();
}

// Joystick (zu Fuß, Touch)
let stickId: number | null = null;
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
walkBtn.addEventListener("click", () => (walker ? leaveWalk() : enterWalk()));
const toggleShoulder = () => {
  if (!walker) return;
  shoulder = !shoulder;
  dirty = true;
};
shoulderBtn.addEventListener("click", toggleShoulder);

function flyTo(to: View, dur = 1400) {
  flight = { from: view, to: clampView(to, bounds), t0: performance.now(), dur };
  dirty = true;
}

function flyToPlace(p: Place) {
  flyTo({ x: p.x, y: p.y, h: p.h, tilt: 50, rot: view.rot });
}

// --- Eingabe ---
const pointers = new Map<number, { x: number; y: number; button: number }>();
let gesture: { dist: number; ang: number; cy: number } | null = null;
let downAt: { x: number; y: number; t: number } | null = null;
let moved = 0;

const metresPerPixel = () =>
  (2 * view.h * Math.tan((FOV * Math.PI) / 360)) / Math.max(1, stage.clientHeight);

function pan(dxPx: number, dyPx: number) {
  const m = metresPerPixel();
  const r = (view.rot * Math.PI) / 180;
  const stretch = Math.min(2.5, 1 / Math.cos((view.tilt * Math.PI) / 180));
  setView({
    ...view,
    x: view.x - Math.cos(r) * dxPx * m + Math.sin(r) * dyPx * m * stretch,
    y: view.y + Math.sin(r) * dxPx * m + Math.cos(r) * dyPx * m * stretch,
  });
}

function twoFinger() {
  const [a, b] = [...pointers.values()];
  if (!a || !b) return { dist: 1, ang: 0, cy: 0 };
  return {
    dist: Math.hypot(b.x - a.x, b.y - a.y),
    ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    cy: (a.y + b.y) / 2,
  };
}

const canvas = renderer.domElement;
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointerdown", (e) => {
  if (paused || overlay) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
  flight = null;
  if (pointers.size === 1) {
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    moved = 0;
  } else {
    downAt = null;
  }
  if (pointers.size === 2) gesture = twoFinger();
});
canvas.addEventListener("pointermove", (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.x = e.clientX;
  p.y = e.clientY;
  moved += Math.hypot(dx, dy);
  if (walker) {
    if (pointers.size === 1) look(dx, dy);
    return;
  }
  if (pointers.size === 1) {
    const rotate = p.button === 2 || e.shiftKey || e.ctrlKey;
    if (rotate) setView({ ...view, rot: view.rot - dx * 0.3, tilt: view.tilt - dy * 0.25 });
    else pan(dx, dy);
  } else if (pointers.size === 2 && gesture) {
    const g = twoFinger();
    let da = g.ang - gesture.ang;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    setView({
      ...view,
      h: view.h * (gesture.dist / Math.max(1, g.dist)),
      rot: view.rot - da,
      tilt: view.tilt - (g.cy - gesture.cy) * 0.3,
    });
    gesture = g;
  }
});
const up = (e: PointerEvent) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) gesture = null;
  if (downAt && pointers.size === 0 && moved < 8 && performance.now() - downAt.t < 600) {
    tap(e.clientX, e.clientY);
  }
  if (pointers.size === 0) downAt = null;
};
canvas.addEventListener("pointerup", up);
canvas.addEventListener("pointercancel", up);
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    if (paused || overlay || walker) return;
    flight = null;
    const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    setView({ ...view, h: view.h * Math.exp(d * 0.0012) });
  },
  { passive: false },
);

const keys = new Set<string>();
window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code))
    e.preventDefault();
  if (overlay) {
    if (e.code === "Escape" && !paused) closeOverlay();
    return;
  }
  if (e.code === "Escape") {
    if (!infoEl.hidden) hideInfo();
    else openMenu();
    return;
  }
  keys.add(e.code);
  if (e.code === "KeyV" && !e.repeat) toggleShoulder();
  if (e.key === "+" || e.key === "-") keys.add(e.key === "+" ? "ZoomIn" : "ZoomOut");
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.key === "+" || e.code === "NumpadAdd" || e.code === "Equal") keys.delete("ZoomIn");
  if (e.key === "-" || e.code === "NumpadSubtract" || e.code === "Minus") keys.delete("ZoomOut");
});

function keyInput(dt: number) {
  if (!keys.size || paused || overlay || walker) return;
  const k = (...c: string[]) => c.some((x) => keys.has(x));
  const speed = (stage.clientHeight || 600) * 0.9 * dt;
  const px = (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0);
  const py = (k("KeyS", "ArrowDown") ? 1 : 0) - (k("KeyW", "ArrowUp") ? 1 : 0);
  if (px || py) pan(-px * speed, -py * speed);
  const rot = (k("KeyE") ? 1 : 0) - (k("KeyQ") ? 1 : 0);
  const tilt = (k("KeyR") ? 1 : 0) - (k("KeyF") ? 1 : 0);
  const zoom =
    (k("ZoomOut", "Minus", "NumpadSubtract") ? 1 : 0) - (k("ZoomIn", "Equal", "NumpadAdd") ? 1 : 0);
  if (rot || tilt || zoom) {
    flight = null;
    setView({
      ...view,
      rot: view.rot + rot * 70 * dt,
      tilt: view.tilt + tilt * 35 * dt,
      h: view.h * Math.exp(zoom * 1.3 * dt),
    });
  }
}

// --- Antippen: Wahrzeichen ---
function screenOf(x: number, y: number): [number, number] | null {
  const v = new THREE.Vector3(x, 0.5, -y).project(camera);
  if (v.z > 1) return null;
  const r = canvas.getBoundingClientRect();
  return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (-v.y * 0.5 + 0.5) * r.height];
}

const tapRay = new THREE.Raycaster();
function busUnder(cx: number, cy: number): Bus | null {
  const r = canvas.getBoundingClientRect();
  tapRay.setFromCamera(
    new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1),
    camera,
  );
  const hit = fleet.pick(tapRay);
  if (hit) return hit;
  // von weit oben ist der Bus winzig: auch knapp daneben zählt
  let best: Bus | null = null;
  let bestD = 30;
  for (const b of fleet.shown) {
    const s = screenOf(b.x, b.y);
    if (!s) continue;
    const d = Math.hypot(s[0] - cx, s[1] - cy);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}
const busText = (b: Bus) =>
  b.atStop && b.atStop !== b.nextStop
    ? `hält gerade: ${b.atStop} · nächster Halt ${b.nextStop}`
    : `nächster Halt ${b.nextStop}`;

function tap(cx: number, cy: number) {
  if (!index) return;
  const bus = busUnder(cx, cy);
  if (bus && o3) {
    showText(`🚌 ${o3.data.line} → ${bus.head}`, busText(bus));
    return;
  }
  if (walker) return;
  const sr = stage.getBoundingClientRect();
  const m = markersOn() ? markers?.at(cx - sr.left, cy - sr.top) : null;
  if (m) {
    showText(
      `🚏 Haltestelle ${m.name}`,
      m.o3 ? `Linie ${o3?.data.line ?? "O3"}` : "Hier halten Busse.",
    );
    return;
  }
  let best: Place | null = null;
  let bestD = 44;
  for (const p of index.places) {
    if (!p.star) continue;
    const s = screenOf(p.x, p.y);
    if (!s) continue;
    const d = Math.hypot(s[0] - cx, s[1] - cy);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) showInfo(best);
  else hideInfo();
}

let infoText: string | null = null;
function showInfo(p: Place) {
  showText(`★ ${p.n}`, p.info ?? p.n);
}
function showText(title: string, text: string) {
  infoText = `${title} · ${text}`;
  infoEl.innerHTML = "";
  const b = document.createElement("b");
  b.textContent = title;
  const t = document.createElement("div");
  t.textContent = text;
  const close = document.createElement("button");
  close.className = "hi-btn";
  close.type = "button";
  close.textContent = "OK";
  close.addEventListener("click", hideInfo);
  infoEl.append(b, t, close);
  infoEl.hidden = false;
}
function hideInfo() {
  infoText = null;
  infoEl.hidden = true;
}

// --- Menü / Pause ---
function panel(html: string, center = false): HTMLElement {
  closeOverlay();
  const el = document.createElement("div");
  el.className = `hi-panel${center ? " hi-center" : ""}`;
  el.innerHTML = html;
  layer.append(el);
  overlay = el;
  return el;
}
function closeOverlay() {
  overlay?.remove();
  overlay = null;
  dirty = true;
}
function setPaused(v: boolean) {
  if (v && !paused) {
    paused = true;
    pointers.clear();
    keys.clear();
    releaseStick();
    const el = panel(
      `<h2>Pause</h2><button class="hi-btn primary" type="button">Weiterspielen</button>`,
      true,
    );
    el.querySelector("button")!.addEventListener("click", () => setPaused(false));
  } else if (!v && paused) {
    paused = false;
    closeOverlay();
  }
}
window.addEventListener("blur", () => setPaused(true));
document.addEventListener("visibilitychange", () => document.hidden && setPaused(true));

function openMenu() {
  if (!index) return;
  hideInfo();
  const hour = data.hour ?? berlinHour(new Date());
  const el = panel(`<h2>Mein Hilden</h2>
    <h3>Orte</h3>
    <div class="hi-places">${index.places
      .map(
        (p) =>
          `<button class="hi-btn" type="button" data-place="${p.id}">${p.star ? "★ " : ""}${p.n}</button>`,
      )
      .join("")}</div>
    ${
      o3
        ? `<h3>Bus</h3><button class="hi-btn" type="button" data-a="bus">🚌 Bus ${o3.data.line} finden</button>${
            outdated(o3, busNow()) ? "<p><small>Fahrplan veraltet</small></p>" : ""
          }`
        : ""
    }
    <h3>Tageszeit</h3>
    <div class="hi-time">
      <input type="range" min="0" max="24" step="0.25" value="${hour}" aria-label="Tageszeit" />
      <output>${formatHour(hour)}</output>
      <button class="hi-btn" type="button" data-a="now">Jetzt</button>
    </div>
    <p><small>${data.hour === null ? "Echte Uhrzeit in Hilden" : "Selbst gewählte Uhrzeit"}</small></p>
    <button class="hi-btn primary hi-wide" type="button" data-a="close">Weiter erkunden</button>
    <p><small>Zu Fuß: W A S D oder Joystick zum Gehen, Umschalt zum Rennen, ziehen oder Q E zum
      Umschauen, V für den Schulterblick.</small></p>
    <p><small>Von oben: Verschieben: ziehen oder W A S D · Drehen/Neigen: rechte Maustaste oder Q E / R F,
      auf dem Handy mit zwei Fingern · Zoomen: Mausrad, + − oder zwei Finger · ★ antippen</small></p>
    <p><small>Quellen: Gebäude © Geobasis NRW (Datenlizenz Deutschland – Zero 2.0) ·
      Straßen, Wege, Grün, Wasser, Bäume © OpenStreetMap-Mitwirkende (ODbL), über Overture Maps.${
        o3 ? ` · ${o3.data.attribution}` : ""
      }</small></p>`);
  el.querySelector('[data-a="bus"]')?.addEventListener("click", () => {
    closeOverlay();
    findBus();
  });
  el.querySelectorAll<HTMLButtonElement>("[data-place]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = index!.places.find((x) => x.id === b.dataset.place)!;
      closeOverlay();
      if (walker) tryStartWalk(p.x, p.y, walker.dir, false);
      else flyToPlace(p);
    }),
  );
  const range = el.querySelector<HTMLInputElement>('input[type="range"]')!;
  const out = el.querySelector("output")!;
  const note = el.querySelectorAll("p small")[0]!;
  range.addEventListener("input", () => {
    data = { ...data, hour: Number(range.value) };
    out.textContent = formatHour(data.hour!);
    note.textContent = "Selbst gewählte Uhrzeit";
    persist();
    updateSun(true);
  });
  el.querySelector('[data-a="now"]')!.addEventListener("click", () => {
    data = { ...data, hour: null };
    persist();
    const h = berlinHour(new Date());
    range.value = String(h);
    out.textContent = formatHour(h);
    note.textContent = "Echte Uhrzeit in Hilden";
    updateSun(true);
  });
  el.querySelector('[data-a="close"]')!.addEventListener("click", closeOverlay);
}
$('[data-b="menu"]').addEventListener("click", () => openMenu());

/** „Bus O3 finden“: zum nächsten fahrenden Bus */
function findBus() {
  if (!o3) return;
  const buses = busesAt(o3, busNow());
  const from = walker ?? view;
  const b = buses.sort(
    (p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y),
  )[0];
  if (!b) {
    showText(`🚌 ${o3.data.line}`, "Gerade fährt kein O3.");
    return;
  }
  if (walker) tryStartWalk(b.x, b.y, walker.dir, false);
  else flyTo({ x: b.x, y: b.y, h: 160, tilt: 50, rot: view.rot });
  showText(`🚌 ${o3.data.line} → ${b.head}`, busText(b));
}

// --- Schleife ---
function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  dirty = true;
}
new ResizeObserver(resize).observe(stage);
resize();

let last = performance.now();
let drawnTiles = 0;
let drawnBuildings = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (paused || !index) return;
  if (pendingWalk && !walker) {
    const pw = pendingWalk;
    if (tryStartWalk(pw.x, pw.y, pw.dir, pw.exact)) pendingWalk = null;
    else dirty = true;
  }
  if (walker && !overlay) walkStep(dt);
  keyInput(dt);
  if (flight) {
    const t = Math.min(1, (now - flight.t0) / flight.dur);
    view = clampView(lerpView(flight.from, flight.to, t), bounds);
    if (t >= 1) {
      view = flight.to;
      flight = null;
    }
    dirty = true;
    scheduleHash();
  }
  updateSun();
  updateBuses(now);
  if (!dirty && !queue.length && !inFlight) return;
  if (walker) applyWalkCamera(walker, now);
  else applyCamera();
  updateTiles();
  drawnTiles = shown.length;
  drawnBuildings = shown.reduce((s, t) => s + (t.lod === 1 ? t.bigCount : t.buildingCount), 0);
  for (const t of shown) if (t.lamps) t.lamps.visible = light.lightsOn;
  updateDetail();
  stopSignsShown = stopSigns?.update(walker ?? (view.h < 150 ? view : null), camera) ?? 0;
  shelterCount = stopSigns?.shelters ?? 0;
  groundUniforms.uTime.value = now / 1000;
  lampMaterial.size = walker ? 2.2 : 14;
  renderer.render(scene, camera);
  labels?.update(camera, stage.clientWidth, stage.clientHeight, !!walker);
  markers?.update(camera, stage.clientWidth, stage.clientHeight, markersOn());
  dirty = false;
}

start()
  .then(() => {
    updateSun(true);
    requestAnimationFrame(frame);
  })
  .catch(() => {
    loadingEl.textContent = "Hilden konnte nicht geladen werden – bitte neu laden.";
  });

if (debugEnabled) {
  window.__dampf = {
    state: () => ({
      ready: !!index,
      view: { ...view },
      hash: location.hash,
      tiles: drawnTiles,
      buildings: drawnBuildings,
      loading: queue.length + inFlight,
      paused,
      overlay: overlay ? (overlay.querySelector("h2")?.textContent ?? "") : null,
      info: infoText,
      hour: data.hour ?? berlinHour(new Date()),
      realTime: data.hour === null,
      night: light.night,
      lightsOn: light.lightsOn,
      sunElevation: sun.elevation,
      labels: labels?.shownTexts() ?? [],
      flying: !!flight,
      mode: walker ? "zu-fuss" : "oben",
      walker: walker ? { ...walker } : null,
      shoulder,
      figureVisible: figure.group.visible,
      camY: camera.position.y,
      wallDist: walker ? wallDistance(nearWalls(), walker.x, walker.y, 5) : null,
      inside: walker ? insideBuilding(nearWalls(), walker.x, walker.y) : false,
      transition: !!camTrans || !!pendingWalk,
      detail: { ...detailCounts },
      buses: fleet.shown.length,
      busOutdated: o3 ? outdated(o3, busNow()) : null,
      stopSigns: stopSignsShown,
      stopMarkers: markers?.shown.length ?? 0,
      shelters: shelterCount,
    }),
    faceWall: () => {
      if (!walker) return null;
      const walls = nearWalls();
      let best = { dir: 0, d: Infinity };
      for (let a = 0; a < 360; a += 5) {
        const d = rayDistance(walls, walker.x, walker.y, a, 60);
        if (d < best.d) best = { dir: a, d };
      }
      if (!Number.isFinite(best.d) || best.d >= 60) return null;
      walker.dir = best.dir;
      walker.pitch = 0;
      dirty = true;
      return best.d;
    },
    setBusTime: (iso) => {
      busTime = iso === null ? null : Date.parse(iso);
      busUpdated = -Infinity;
      dirty = true;
    },
    busPoint: (i) => {
      const b = fleet.shown[i];
      if (!b) return null;
      const s = screenOf(b.x, b.y);
      return s ? [s[0], s[1] - 0] : null;
    },
    stops: () => (o3 ? o3.data.stops.map(([n, x, y]) => [n, x, y]) : []),
    markerPoint: (i) => {
      const c = markers?.shown[i];
      if (!c) return null;
      const r = stage.getBoundingClientRect();
      return [r.left + c.sx, r.top + c.sy];
    },
    shelterStops: () => stops.filter((s) => s.shelter).map((s) => [s.x, s.y]),
    walkTo: (x, y, dir) => {
      pendingWalk = { x, y, dir, exact: false };
      if (walker) {
        walker = null;
        updateWalkUi();
      }
      view = clampView({ ...view, x, y }, bounds);
      dirty = true;
    },
    placeScreen: (id) => {
      const p = index?.places.find((x) => x.id === id);
      return p ? screenOf(p.x, p.y) : null;
    },
    place: (id) => {
      const p = index?.places.find((x) => x.id === id);
      return p ? [p.x, p.y] : null;
    },
    setView: (v) => {
      flight = null;
      setView(v);
    },
  };
}
