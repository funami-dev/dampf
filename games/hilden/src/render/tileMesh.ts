import * as THREE from "three";
import { GROUND, type TileData } from "../logic/tile.ts";

// Wände aus den Dachkanten: Jede Dachkante, die nicht an eine andere Dachfläche desselben
// Gebäudes grenzt, wird senkrecht bis zum Boden heruntergezogen (so entstehen auch Giebel).

const WALLS = [
  ["#f3e3c7", "#eed9b8", "#f6ecdc", "#ead2b4", "#f1dcc9", "#efe4d3", "#e8d8c3", "#f4e6d0"],
  ["#e3e4e2", "#dcdfe1", "#e9e4da", "#d9dcd6", "#e6e0d3"],
  ["#f0d9a8", "#ead2a2", "#f2e0bb"],
  ["#d8d2c8", "#cfcac0", "#ddd7cd"],
].map((list) => list.map((c) => new THREE.Color(c)));
const STEEP = ["#b4523a", "#a5452f", "#9a4c36", "#c0644a", "#8a4a3a", "#a95a40"].map(
  (c) => new THREE.Color(c),
);
const FLAT = ["#a3a6a8", "#aeaea9", "#979c9e", "#b4b3ad"].map((c) => new THREE.Color(c));

const GROUND_COLORS: Record<number, string> = {
  [GROUND.GRASS]: "#a9d18e",
  [GROUND.FOREST]: "#7fb06c",
  [GROUND.FARM]: "#cfdf9f",
  [GROUND.WATER]: "#8cc4e8",
  [GROUND.PAVE]: "#e9dcc6",
  [GROUND.ROAD]: "#f7f6f2",
  [GROUND.MAJOR]: "#fff4d6",
  [GROUND.PATH]: "#e6d6b8",
  [GROUND.RAIL]: "#8d8a86",
  [GROUND.GREY]: "#dedad2",
  [GROUND.PITCH]: "#9fcf8a",
  [GROUND.PARKING]: "#e4e1db",
};
/** Zeichenreihenfolge am Boden (später = oben) */
const GROUND_ORDER = [
  GROUND.FARM,
  GROUND.GREY,
  GROUND.GRASS,
  GROUND.FOREST,
  GROUND.PITCH,
  GROUND.PARKING,
  GROUND.PAVE,
  GROUND.WATER,
  GROUND.PATH,
  GROUND.ROAD,
  GROUND.MAJOR,
  GROUND.RAIL,
];

export const groundMaterials = new Map<number, THREE.MeshLambertMaterial>();
for (const [cls, color] of Object.entries(GROUND_COLORS)) {
  const m = new THREE.MeshLambertMaterial({ color, depthWrite: false, depthTest: false });
  groundMaterials.set(Number(cls), m);
}
export const groundRenderOrder = (cls: number) => 2 + GROUND_ORDER.indexOf(cls as never);
export const BUILDING_ORDER = 30;

/** Uniforms für alle Gebäude: Fensterlicht-Stärke */
export const windowUniforms = { uGlow: { value: 0 } };

export const buildingMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
buildingMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.uGlow = windowUniforms.uGlow;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec3 aWin;\nvarying vec3 vWin;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWin = aWin;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float uGlow;\nvarying vec3 vWin;")
    .replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      if (vWin.z >= 0.0 && vWin.y > 0.4) {
        vec2 cell = vec2(vWin.x / 2.7, vWin.y / 3.0);
        vec2 f = fract(cell);
        float inWin = step(0.28, f.x) * step(f.x, 0.72) * step(0.32, f.y) * step(f.y, 0.78);
        vec3 p3 = fract(vec3(floor(cell), floor(vWin.z * 997.0)) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 33.33);
        float r = fract((p3.x + p3.y) * p3.z);
        diffuseColor.rgb *= 1.0 - inWin * 0.22 * (1.0 - uGlow);
        totalEmissiveRadiance += uGlow * inWin * step(r, 0.4) * vec3(1.0, 0.76, 0.4);
      }`,
    );
};

export const treeMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
const lampTexture = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,240,200,1)");
  grad.addColorStop(0.25, "rgba(255,200,110,0.8)");
  grad.addColorStop(1, "rgba(255,170,60,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
export const lampMaterial = new THREE.PointsMaterial({
  size: 14,
  map: lampTexture,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  opacity: 0,
});

const treeGeometry = (() => {
  const crown = new THREE.IcosahedronGeometry(0.42, 0).toNonIndexed();
  crown.scale(1, 1.1, 1);
  crown.translate(0, 0.62, 0);
  const trunk = new THREE.CylinderGeometry(0.05, 0.07, 0.4, 5).toNonIndexed();
  trunk.translate(0, 0.2, 0);
  const paint = (g: THREE.BufferGeometry, c: string) => {
    const col = new THREE.Color(c);
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) col.toArray(a, k * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    g.deleteAttribute("uv");
    return g;
  };
  const parts = [paint(crown, "#5f9e4f"), paint(trunk, "#7a5a3c")];
  const merged = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "color"]) {
    const arrays = parts.map((p) => p.getAttribute(name).array as Float32Array);
    const all = new Float32Array(arrays.reduce((s, a) => s + a.length, 0));
    let off = 0;
    for (const a of arrays) {
      all.set(a, off);
      off += a.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  return merged;
})();

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface TileMesh {
  group: THREE.Group;
  buildings: THREE.Mesh;
  trees: THREE.InstancedMesh | null;
  lamps: THREE.Points | null;
  /** Ecken-Zahl der großen Gebäude (für die vereinfachte Stufe) */
  bigVerts: number;
  totalVerts: number;
  buildingCount: number;
  bigCount: number;
  lod: 0 | 1;
}

export function buildTile(t: TileData, ox: number, oy: number, seed: number): TileMesh {
  const group = new THREE.Group();
  group.position.set(ox, 0, -oy);

  // --- Gebäude ---
  const pos: number[] = [];
  const col: number[] = [];
  const win: number[] = [];
  let bigVerts = 0;
  const tmp = new THREE.Color();
  const pushTri = (
    a: number[],
    b: number[],
    c: number[],
    color: THREE.Color,
    wa: number[],
    wb: number[],
    wc: number[],
  ) => {
    for (const p of [a, b, c]) pos.push(p[0]!, p[2]!, -p[1]!);
    for (let k = 0; k < 3; k++) col.push(color.r, color.g, color.b);
    win.push(...wa, ...wb, ...wc);
  };
  const NO_WIN = [0, 0, -1];

  t.buildings.forEach((b, k) => {
    const s = hash(seed * 7919 + k);
    const walls = WALLS[b.kind] ?? WALLS[0]!;
    const wall = walls[Math.floor(s * walls.length)]!;
    const winSeed = b.kind === 3 || b.height < 3 ? -1 : s;
    const V = (i: number) => [
      b.verts[i * 3]! / 10,
      b.verts[i * 3 + 1]! / 10,
      b.verts[i * 3 + 2]! / 10,
    ];
    const edges = new Map<number, number>();
    const rings: number[][] = [];
    for (const roof of b.roofs) {
      const outer = roof[0]!;
      // Newell-Normale
      let nx = 0;
      let ny = 0;
      let nz = 0;
      for (let i = 0; i < outer.length; i++) {
        const p = V(outer[i]!);
        const q = V(outer[(i + 1) % outer.length]!);
        nx += (p[1]! - q[1]!) * (p[2]! + q[2]!);
        ny += (p[2]! - q[2]!) * (p[0]! + q[0]!);
        nz += (p[0]! - q[0]!) * (p[1]! + q[1]!);
      }
      const flip = nz < 0;
      const rr = roof.map((r) => (flip ? [...r].reverse() : r));
      if (flip) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const len = Math.hypot(nx, ny, nz) || 1;
      const slope = nz / len;
      const roofCol = slope > 0.96 || b.kind === 3 ? FLAT : STEEP;
      tmp.copy(roofCol[Math.floor(hash(s * 31 + 1) * roofCol.length)]!);
      if (slope < 0.96 && b.kind !== 3) tmp.offsetHSL(0, 0, (slope - 0.8) * 0.15);
      const color = tmp.clone();
      // Projektion auf die Ebene mit der größten Normalen-Komponente
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const az = Math.abs(nz);
      const to2 = (p: number[]) =>
        az >= ax && az >= ay
          ? new THREE.Vector2(p[0], p[1])
          : ax >= ay
            ? new THREE.Vector2(p[1], p[2])
            : new THREE.Vector2(p[0], p[2]);
      const pts3 = rr.map((r) => r.map(V));
      const contour = pts3[0]!.map(to2);
      const holes = pts3.slice(1).map((h) => h.map(to2));
      const flat = pts3.flat();
      let faces: number[][];
      try {
        faces = THREE.ShapeUtils.triangulateShape(contour, holes);
      } catch {
        faces = [];
      }
      for (const [i, j, l] of faces) {
        let a = flat[i!]!;
        let c = flat[l!]!;
        const bb = flat[j!]!;
        const ux = bb[0]! - a[0]!;
        const uy = bb[1]! - a[1]!;
        const uz = bb[2]! - a[2]!;
        const vx = c[0]! - a[0]!;
        const vy = c[1]! - a[1]!;
        const vz = c[2]! - a[2]!;
        const d = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
        if (d < 0) [a, c] = [c, a];
        pushTri(a, bb, c, color, NO_WIN, NO_WIN, NO_WIN);
      }
      for (const r of rr) {
        rings.push(r);
        for (let i = 0; i < r.length; i++) {
          const a = r[i]!;
          const c = r[(i + 1) % r.length]!;
          const key = a < c ? a * 65536 + c : c * 65536 + a;
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      }
    }
    let u = s * 50;
    for (const r of rings) {
      for (let i = 0; i < r.length; i++) {
        const ia = r[i]!;
        const ib = r[(i + 1) % r.length]!;
        const key = ia < ib ? ia * 65536 + ib : ib * 65536 + ia;
        if (edges.get(key) !== 1) continue;
        const a = V(ia);
        const c = V(ib);
        if (a[2]! <= 0.05 && c[2]! <= 0.05) continue;
        const L = Math.hypot(c[0]! - a[0]!, c[1]! - a[1]!);
        if (L < 0.05) continue;
        const a0 = [a[0]!, a[1]!, 0];
        const c0 = [c[0]!, c[1]!, 0];
        // leichte Schattierung je nach Himmelsrichtung macht die Wände lebendiger
        tmp.copy(wall);
        const w = (x: number, z: number) => [x, z, winSeed];
        pushTri(a0, c0, c, tmp, w(u, 0), w(u + L, 0), w(u + L, c[2]!));
        pushTri(a0, c, a, tmp, w(u, 0), w(u + L, c[2]!), w(u, a[2]!));
        u += L;
      }
    }
    if (k === t.big - 1) bigVerts = pos.length / 3;
  });
  if (t.big === 0) bigVerts = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aWin", new THREE.Float32BufferAttribute(win, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const buildings = new THREE.Mesh(geo, buildingMaterial);
  buildings.castShadow = true;
  buildings.receiveShadow = true;
  buildings.renderOrder = BUILDING_ORDER;
  buildings.name = "gebaeude";
  group.add(buildings);

  // --- Boden ---
  for (const layer of t.ground) {
    const n = layer.verts.length / 2;
    const p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      p[k * 3] = layer.verts[k * 2]! / 10;
      p[k * 3 + 2] = -layer.verts[k * 2 + 1]! / 10;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const nrm = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) nrm[k * 3 + 1] = 1;
    g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
    g.setIndex(new THREE.BufferAttribute(layer.index, 1));
    const m = new THREE.Mesh(g, groundMaterials.get(layer.cls) ?? groundMaterials.get(1)!);
    m.receiveShadow = true;
    m.renderOrder = groundRenderOrder(layer.cls);
    group.add(m);
  }

  // --- Bäume ---
  let trees: THREE.InstancedMesh | null = null;
  const nt = t.trees.length / 3;
  if (nt > 0) {
    trees = new THREE.InstancedMesh(treeGeometry, treeMaterial, nt);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    for (let k = 0; k < nt; k++) {
      const size = t.trees[k * 3 + 2]!;
      const h = hash(seed * 131 + k);
      v.set(t.trees[k * 3]! / 10, 0, -t.trees[k * 3 + 1]! / 10);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), h * 6.28);
      sc.set(size * (0.9 + h * 0.3), size, size * (0.9 + h * 0.3));
      m.compose(v, q, sc);
      trees.setMatrixAt(k, m);
      c.setHSL(0.22 + h * 0.09, 0.45 + h * 0.15, 0.75 + h * 0.3);
      trees.setColorAt(k, c);
    }
    trees.castShadow = true;
    trees.receiveShadow = true;
    trees.renderOrder = BUILDING_ORDER + 1;
    trees.computeBoundingSphere();
    group.add(trees);
  }

  // --- Laternen ---
  let lamps: THREE.Points | null = null;
  const nl = t.lamps.length / 2;
  if (nl > 0) {
    const p = new Float32Array(nl * 3);
    for (let k = 0; k < nl; k++) {
      p[k * 3] = t.lamps[k * 2]! / 10;
      p[k * 3 + 1] = 4;
      p[k * 3 + 2] = -t.lamps[k * 2 + 1]! / 10;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    lamps = new THREE.Points(g, lampMaterial);
    lamps.renderOrder = BUILDING_ORDER + 5;
    lamps.visible = false;
    group.add(lamps);
  }

  return {
    group,
    buildings,
    trees,
    lamps,
    bigVerts,
    totalVerts: pos.length / 3,
    buildingCount: t.buildings.length,
    bigCount: t.big,
    lod: 0,
  };
}

export function setLod(tm: TileMesh, lod: 0 | 1) {
  tm.lod = lod;
  tm.buildings.geometry.setDrawRange(0, lod === 1 ? tm.bigVerts : Infinity);
  if (tm.trees) tm.trees.visible = lod === 0;
  tm.buildings.castShadow = lod === 0;
}

export function disposeTile(tm: TileMesh) {
  tm.group.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      if (o.geometry !== treeGeometry) o.geometry.dispose();
    }
  });
  tm.trees?.dispose();
}
