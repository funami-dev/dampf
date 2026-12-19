import * as THREE from "three";
import type { Bus } from "../logic/bus.ts";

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

// --- Haltestellen-Schilder (nur zu Fuß) ---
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

export class StopSigns {
  readonly group = new THREE.Group();
  private signs: { x: number; y: number; obj: THREE.Group }[] = [];

  constructor(stops: [string, number, number][]) {
    for (const [name, x, y] of stops) {
      const obj = new THREE.Group();
      obj.add(
        new THREE.Mesh(poleGeometry, poleMaterial),
        new THREE.Mesh(hGeometry, hMaterial),
        new THREE.Mesh(nameGeometry, nameMaterial(name)),
      );
      obj.position.set(x, 0.12, -y);
      obj.visible = false;
      obj.traverse((o) => (o.renderOrder = 34));
      this.group.add(obj);
      this.signs.push({ x, y, obj });
    }
  }

  /** zu Fuß: Schilder in der Nähe zeigen und zur Kamera drehen; gibt die Zahl zurück */
  update(walker: { x: number; y: number } | null, camera: THREE.Camera, dist = 150): number {
    let n = 0;
    for (const s of this.signs) {
      const on = !!walker && Math.hypot(s.x - walker.x, s.y - walker.y) < dist;
      s.obj.visible = on;
      if (!on) continue;
      n++;
      s.obj.rotation.y = Math.atan2(camera.position.x - s.x, camera.position.z + s.y);
    }
    return n;
  }
}
