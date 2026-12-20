import * as THREE from "three";
import type { Bus } from "../logic/bus.ts";
import type { Stop } from "../logic/stops.ts";
import { KERB } from "../logic/tile.ts";

// Schlichter 12-m-Stadtbus (eigenes Low-Poly-Modell, keine Firmenlogos) und Haltestellen-Schilder.
// Der Bus zeigt in lokaler +x-Richtung nach vorn.

const L = 12;
const W = 2.55;

function painted(g: THREE.BufferGeometry, color: string) {
  const geo = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(color);
  const n = geo.getAttribute("position").count;
  const a = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) c.toArray(a, k * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  geo.deleteAttribute("uv");
  return geo;
}
function merge(parts: THREE.BufferGeometry[]) {
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "color"]) {
    const arrays = parts.map((p) => p.getAttribute(name).array as Float32Array);
    const all = new Float32Array(arrays.reduce((s, a) => s + a.length, 0));
    let off = 0;
    for (const a of arrays) {
      all.set(a, off);
      off += a.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  return out;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) =>
  painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

const bodyGeometry = (() => {
  const parts = [
    box(L, 2.1, W, 0, 1.45, 0, "#f2f2ee"), // Aufbau
    box(L - 0.4, 0.25, W - 0.1, 0, 3.05, 0, "#d9dad6"), // Dach
    box(L + 0.02, 0.32, W + 0.02, 0, 0.62, 0, "#2f6db0"), // Zierstreifen
    box(0.1, 0.25, 0.4, L / 2 + 0.02, 0.85, 0.85, "#fff6c8"), // Scheinwerfer
    box(0.1, 0.25, 0.4, L / 2 + 0.02, 0.85, -0.85, "#fff6c8"),
    box(0.1, 0.25, 0.35, -L / 2 - 0.02, 0.95, 0.9, "#c0392b"), // Rücklichter
    box(0.1, 0.25, 0.35, -L / 2 - 0.02, 0.95, -0.9, "#c0392b"),
  ];
  for (const x of [-3.8, 3.6])
    for (const z of [-1.2, 1.2]) {
      const wheel = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10).rotateX(Math.PI / 2);
      parts.push(painted(wheel.translate(x, 0.5, z), "#2b2b2b"));
    }
  return merge(parts);
})();
/** Fensterband: eigenes Material, damit es nachts leuchten kann */
const windowGeometry = (() =>
  merge([
    box(L - 1.2, 1.0, W + 0.04, -0.2, 2.15, 0, "#ffffff"),
    box(0.06, 1.25, W - 0.3, L / 2 + 0.01, 2.0, 0, "#ffffff"),
  ]))();
const bodyMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
export const busWindowMaterial = new THREE.MeshLambertMaterial({
  color: "#3d4a57",
  emissive: "#ffd98a",
  emissiveIntensity: 0,
});

const signs = new Map<string, THREE.MeshBasicMaterial>();
function signMaterial(text: string) {
  let m = signs.get(text);
  if (m) return m;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = "#111";
  g.fillRect(0, 0, 256, 32);
  g.fillStyle = "#ffb000";
  g.font = "bold 22px sans-serif";
  g.textBaseline = "middle";
  g.fillText(text, 8, 17, 240);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshBasicMaterial({ map: tex });
  signs.set(text, m);
  return m;
}
const frontSign = new THREE.PlaneGeometry(W - 0.5, 0.3)
  .rotateY(Math.PI / 2)
  .translate(L / 2 + 0.05, 2.78, 0);

function makeBus(): { group: THREE.Group; sign: THREE.Mesh } {
  const group = new THREE.Group();
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.castShadow = true;
  const win = new THREE.Mesh(windowGeometry, busWindowMaterial);
  const sign = new THREE.Mesh(frontSign, signMaterial("O3"));
  for (const m of [body, win, sign]) m.renderOrder = 34;
  group.add(body, win, sign);
  group.name = "bus";
  return { group, sign };
}

/** Alle gerade fahrenden Busse; ein Pool von Modellen wird wiederverwendet. */
export class BusFleet {
  readonly group = new THREE.Group();
  private pool: { group: THREE.Group; sign: THREE.Mesh }[] = [];
  shown: Bus[] = [];

  /** scale: von weit oben etwas größer, damit man die Busse findet */
  update(buses: Bus[], line: string, scale = 1) {
    while (this.pool.length < buses.length) {
      const b = makeBus();
      this.pool.push(b);
      this.group.add(b.group);
    }
    this.pool.forEach((b, k) => {
      const bus = buses[k];
      b.group.visible = !!bus;
      if (!bus) return;
      b.group.position.set(bus.x, 0, -bus.y);
      b.group.rotation.y = (bus.heading * Math.PI) / 180;
      b.group.scale.setScalar(scale);
      b.sign.material = signMaterial(`${line} ${bus.head}`);
    });
    this.shown = buses;
  }

  /** Welcher Bus liegt unter dem Strahl? */
  pick(ray: THREE.Raycaster): Bus | null {
    const hits = ray.intersectObjects(
      this.pool.filter((b) => b.group.visible).map((b) => b.group),
      true,
    );
    if (!hits.length) return null;
    let o: THREE.Object3D | null = hits[0]!.object;
    while (o && o.name !== "bus") o = o.parent;
    const k = this.pool.findIndex((b) => b.group === o);
    return this.shown[k] ?? null;
  }
}

// --- Haltestellen-Schilder (aus der Nähe) ---
const hTexture = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6c400";
  g.beginPath();
  g.arc(32, 32, 31, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1e8a3c";
  g.beginPath();
  g.arc(32, 32, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f6c400";
  g.font = "bold 40px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("H", 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const hMaterial = new THREE.MeshBasicMaterial({
  map: hTexture,
  transparent: true,
  side: THREE.DoubleSide,
});
const poleMaterial = new THREE.MeshLambertMaterial({ color: "#8a9096" });
const poleGeometry = new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6).translate(0, 1.3, 0);
const hGeometry = new THREE.CircleGeometry(0.3, 20).translate(0, 2.6, 0);

function nameMaterial(name: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 40;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6c400";
  g.fillRect(0, 0, 256, 40);
  g.fillStyle = "#1e3a2a";
  g.font = "bold 28px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(name, 128, 21, 248);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
}
const nameGeometry = new THREE.PlaneGeometry(1.5, 0.26).translate(0, 2.1, 0);

// --- Wartehäuschen (Version 2.4): offene Seite zeigt nach lokal +x ---
const shelterGeometry = merge([
  box(1.7, 0.08, 3.7, 0, 2.35, 0, "#5b6470"),
  ...[-0.65, 0.65].flatMap((x) =>
    [-1.65, 1.65].map((z) => box(0.06, 2.55, 0.06, x, 1.05, z, "#6d7680")),
  ),
  box(0.4, 0.05, 2.4, -0.4, 0.45, 0, "#a0703c"),
  ...[-1, 1].map((z) => box(0.05, 0.6, 0.05, -0.4, 0.15, z, "#555b62")),
]);
const glassGeometry = merge([
  box(0.02, 2.0, 3.3, -0.66, 1.25, 0, "#ffffff"),
  box(1.25, 2.0, 0.02, 0, 1.25, -1.66, "#ffffff"),
]);
const shelterMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
const glassMaterial = new THREE.MeshLambertMaterial({
  color: "#a8d8f0",
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
  side: THREE.DoubleSide,
});

function makeShelter(x: number, y: number, deg: number) {
  const g = new THREE.Group();
  g.add(
    new THREE.Mesh(shelterGeometry, shelterMaterial),
    new THREE.Mesh(glassGeometry, glassMaterial),
  );
  g.position.set(x, KERB, -y);
  g.rotation.y = (deg * Math.PI) / 180;
  g.traverse((o) => (o.renderOrder = 34));
  return g;
}

function makeSign(s: Stop) {
  const obj = new THREE.Group();
  obj.add(
    new THREE.Mesh(poleGeometry, poleMaterial),
    new THREE.Mesh(hGeometry, hMaterial),
    new THREE.Mesh(nameGeometry, nameMaterial(s.name)),
  );
  let { x, y } = s;
  const h = s.shelter;
  if (h && Math.hypot(h.x - x, h.y - y) < 2.5) {
    // Schild neben das Häuschen, nicht hinein
    const r = (h.deg * Math.PI) / 180;
    x = h.x - Math.sin(r) * 2.3 + Math.cos(r) * 0.5;
    y = h.y + Math.cos(r) * 2.3 + Math.sin(r) * 0.5;
  }
  obj.position.set(x, KERB, -y);
  obj.userData.x = x;
  obj.userData.y = y;
  obj.traverse((o) => (o.renderOrder = 34));
  return obj;
}

/** H-Schilder und Wartehäuschen aller Haltestellen; erst gebaut, wenn man in die Nähe kommt. */
export class StopSigns {
  readonly group = new THREE.Group();
  private items: { s: Stop; sign: THREE.Group | null; shelter: THREE.Group | null }[];
  /** gerade gezeichnete Wartehäuschen */
  shelters = 0;

  constructor(stops: Stop[]) {
    this.items = stops.map((s) => ({ s, sign: null, shelter: null }));
  }

  /** In der Nähe (zu Fuß oder tief von oben): zeigen und Schilder zur Kamera drehen; gibt die Zahl zurück */
  update(near: { x: number; y: number } | null, camera: THREE.Camera, dist = 150): number {
    let n = 0;
    this.shelters = 0;
    for (const it of this.items) {
      const { s } = it;
      const on = !!near && Math.hypot(s.x - near.x, s.y - near.y) < dist;
      if (on && !it.sign) {
        it.sign = makeSign(s);
        this.group.add(it.sign);
        if (s.shelter) {
          it.shelter = makeShelter(s.shelter.x, s.shelter.y, s.shelter.deg);
          this.group.add(it.shelter);
        }
      }
      if (it.sign) it.sign.visible = on;
      if (it.shelter) it.shelter.visible = on;
      if (!on) continue;
      n++;
      if (it.shelter) this.shelters++;
      const p = it.sign!.userData as { x: number; y: number };
      it.sign!.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z + p.y);
    }
    return n;
  }
}
