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
  lampMaterial,
  setLod,
  windowUniforms,
  type TileMesh,
} from "./render/tileMesh.ts";
import { Labels } from "./render/labels.ts";
import { debugEnabled } from "./debug.ts";

const FOV = 45;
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
  <div class="hi-labels"></div>
  <div class="hi-loading" role="status">Hilden wird gebaut …</div>
  <div class="hi-top"><button class="hi-btn" type="button" data-b="menu">Menü</button></div>
  <div class="hi-info" role="dialog" aria-live="polite" hidden></div>
  <div class="hi-attr">© OpenStreetMap-Mitwirkende · Geobasis NRW</div>`;
const $ = <T extends HTMLElement>(sel: string) => layer.querySelector<T>(sel)!;
const loadingEl = $(".hi-loading");
const infoEl = $(".hi-info");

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

// --- Zustand ---
let index: CityIndex | null = null;
let bounds: Bounds = { minX: -3000, minY: -3000, maxX: 3000, maxY: 3000 };
let view: View = START_VIEW;
let flight: { from: View; to: View; t0: number; dur: number } | null = null;
let paused = false;
let overlay: HTMLElement | null = null;
let dirty = true;
let labels: Labels | null = null;
let sun: Sun = sunPosition(new Date());
let light: Light = lightFor(sun);
let lastSun = 0;
const tiles = new Map<string, { mesh: TileMesh | null; used: number; failed?: boolean }>();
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
  labels = new Labels($(".hi-labels"), index.labels, index.places);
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
        const mesh = buildTile(parseTile(buf), g.x0 + i * g.size, g.y0 + j * g.size, i * 31 + j);
        const entry = tiles.get(key);
        if (!entry) {
          disposeTile(mesh);
          return;
        }
        entry.mesh = mesh;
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
  const picks = selectTiles(view, aspect, FOV, index.grid, available);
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
  stage.classList.toggle("hi-night", light.night > 0.55);
  dirty = true;
}

// --- Kamera ---
function applyCamera() {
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
  const size = Math.min(1500, Math.max(160, view.h * 0.95));
  const sc = sunLight.shadow.camera;
  sc.left = sc.bottom = -size;
  sc.right = sc.top = size;
  sc.near = 10;
  sc.far = 6000;
  sc.updateProjectionMatrix();
  const dir = (sunLight.userData.dir as THREE.Vector3 | undefined) ?? new THREE.Vector3(0, 1, 0);
  sunLight.target.position.set(view.x, 0, -view.y);
  sunLight.position.copy(sunLight.target.position).addScaledVector(dir, 3000);
  sunLight.target.updateMatrixWorld();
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
    const h = viewToHash(view);
    if (location.hash !== h) history.replaceState(null, "", h);
    data = { ...data, view };
    persist();
  }, 250);
}

window.addEventListener("hashchange", () => {
  const v = hashToView(location.hash, bounds);
  if (v && viewToHash(v) !== viewToHash(view)) flyTo(v);
});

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
    if (paused || overlay) return;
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
  if (e.key === "+" || e.key === "-") keys.add(e.key === "+" ? "ZoomIn" : "ZoomOut");
});
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.key === "+" || e.code === "NumpadAdd" || e.code === "Equal") keys.delete("ZoomIn");
  if (e.key === "-" || e.code === "NumpadSubtract" || e.code === "Minus") keys.delete("ZoomOut");
});

function keyInput(dt: number) {
  if (!keys.size || paused || overlay) return;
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

function tap(cx: number, cy: number) {
  if (!index) return;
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
  infoText = p.info ?? p.n;
  infoEl.innerHTML = "";
  const b = document.createElement("b");
  b.textContent = `★ ${p.n}`;
  const t = document.createElement("div");
  t.textContent = infoText;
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
    <h3>Tageszeit</h3>
    <div class="hi-time">
      <input type="range" min="0" max="24" step="0.25" value="${hour}" aria-label="Tageszeit" />
      <output>${formatHour(hour)}</output>
      <button class="hi-btn" type="button" data-a="now">Jetzt</button>
    </div>
    <p><small>${data.hour === null ? "Echte Uhrzeit in Hilden" : "Selbst gewählte Uhrzeit"}</small></p>
    <button class="hi-btn primary hi-wide" type="button" data-a="close">Weiter erkunden</button>
    <p><small>Verschieben: ziehen oder W A S D · Drehen/Neigen: rechte Maustaste oder Q E / R F,
      auf dem Handy mit zwei Fingern · Zoomen: Mausrad, + − oder zwei Finger · ★ antippen</small></p>
    <p><small>Quellen: Gebäude © Geobasis NRW (Datenlizenz Deutschland – Zero 2.0) ·
      Straßen, Wege, Grün, Wasser, Bäume © OpenStreetMap-Mitwirkende (ODbL), über Overture Maps.</small></p>`);
  el.querySelectorAll<HTMLButtonElement>("[data-place]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = index!.places.find((x) => x.id === b.dataset.place)!;
      closeOverlay();
      flyToPlace(p);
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
  if (!dirty && !queue.length && !inFlight) return;
  applyCamera();
  updateTiles();
  drawnTiles = shown.length;
  drawnBuildings = shown.reduce((s, t) => s + (t.lod === 1 ? t.bigCount : t.buildingCount), 0);
  for (const t of shown) if (t.lamps) t.lamps.visible = light.lightsOn;
  renderer.render(scene, camera);
  labels?.update(camera, stage.clientWidth, stage.clientHeight);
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
    }),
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
