import * as THREE from "three";
import { GROUND, KERB, PROP, type TileData } from "../logic/tile.ts";
import { outlineEdges } from "../logic/walk.ts";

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
  [GROUND.SIDEWALK]: "#e3dfd6",
  [GROUND.MARK]: "#f7f6f2",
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
  GROUND.MARK,
  GROUND.RAIL,
  GROUND.SIDEWALK,
];

/**
 * Nahansicht des Bodens: Farbe und Muster, die in der Nähe der Kamera eingeblendet werden
 * (0 Körnung, 1 Pflaster, 2 Platten, 3 Wiese, 4 Wasser, 5 Kies, 6 Markierung).
 */
const GROUND_NEAR: Record<number, [string, number]> = {
  [GROUND.GRASS]: ["#86b866", 3],
  [GROUND.FOREST]: ["#6f9a55", 3],
  [GROUND.FARM]: ["#b9cc85", 3],
  [GROUND.WATER]: ["#6fa9cf", 4],
  [GROUND.PAVE]: ["#c4b59c", 1],
  [GROUND.ROAD]: ["#8b8e92", 0],
  [GROUND.MAJOR]: ["#7f8286", 0],
  [GROUND.PATH]: ["#cdb995", 5],
  [GROUND.RAIL]: ["#8a8378", 5],
  [GROUND.GREY]: ["#c9c5bd", 0],
  [GROUND.PITCH]: ["#7fb86a", 3],
  [GROUND.PARKING]: ["#9a9c9e", 0],
  [GROUND.SIDEWALK]: ["#cfcac1", 2],
  [GROUND.MARK]: ["#f5f5f0", 6],
};
/** Zeit für das Glitzern des Wassers (Sekunden) */
export const groundUniforms = { uTime: { value: 0 } };

const GROUND_GLSL = `
uniform vec3 uNear;
uniform float uPattern;
uniform float uTime;
varying vec3 vWorld;
float gHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float gNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x),
             mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 groundNear(vec2 p) {
  vec3 c = uNear;
  float grain = gHash(floor(p * 20.0)) - 0.5;
  if (uPattern < 0.5) {
    c *= 1.0 + grain * 0.06 + (gNoise(p * 0.4) - 0.5) * 0.08 + (gNoise(p * 3.0) - 0.5) * 0.05;
  } else if (uPattern < 1.5) {
    vec2 q = p / 0.55;
    q.x += floor(q.y) * 0.5;
    vec2 f = fract(q);
    float gap = step(0.08, f.x) * step(f.x, 0.92) * step(0.1, f.y) * step(f.y, 0.9);
    c *= mix(0.72, 0.9 + gHash(floor(q)) * 0.18, gap) + grain * 0.05;
  } else if (uPattern < 2.5) {
    vec2 f = fract(p / 0.6);
    float gap = step(0.03, f.x) * step(0.03, f.y);
    c *= mix(0.82, 0.96 + gHash(floor(p / 0.6)) * 0.07, gap) + grain * 0.04;
  } else if (uPattern < 3.5) {
    c *= 0.86 + gNoise(p * 0.35) * 0.2 + gNoise(p * 2.0) * 0.08 + grain * 0.1;
  } else if (uPattern < 4.5) {
    float w = sin(p.x * 1.3 + uTime * 1.1) * sin(p.y * 1.1 - uTime * 0.8)
            + sin((p.x + p.y) * 2.3 + uTime * 1.7) * 0.5;
    c *= 0.95 + w * 0.05;
    c += vec3(0.25) * smoothstep(1.2, 1.45, w);
  } else if (uPattern < 5.5) {
    c *= 0.9 + gHash(floor(p * 7.0)) * 0.2;
  }
  return c;
}
`;

function groundMaterial(cls: number, color: string) {
  const [nearColor, pattern] = GROUND_NEAR[cls] ?? ["#cccccc", 0];
  const sidewalk = cls === GROUND.SIDEWALK;
  const m = new THREE.MeshLambertMaterial({
    color,
    depthWrite: sidewalk,
    depthTest: sidewalk,
  });
  const uNear = { value: new THREE.Color(nearColor) };
  const uPattern = { value: pattern };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uNear = uNear;
    shader.uniforms.uPattern = uPattern;
    shader.uniforms.uTime = groundUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GROUND_GLSL)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float gDist = distance(vWorld, cameraPosition);
        float gNearF = 1.0 - smoothstep(60.0, 260.0, gDist);
        if (gNearF > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, groundNear(vec2(vWorld.x, -vWorld.z)), gNearF);`,
      );
  };
  return m;
}

export const groundMaterials = new Map<number, THREE.MeshLambertMaterial>();
for (const [cls, color] of Object.entries(GROUND_COLORS)) {
  groundMaterials.set(Number(cls), groundMaterial(Number(cls), color));
}
export const groundRenderOrder = (cls: number) => 2 + GROUND_ORDER.indexOf(cls as never);
/** Bordsteinkante: etwas dunkler als der Gehweg */
const kerbMaterial = new THREE.MeshLambertMaterial({ color: "#b9b5ad" });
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

/** Mehrere Teile mit je einer Farbe zu einer Geometrie (mit Punktfarben) zusammenfügen */
function mergeParts(parts: [THREE.BufferGeometry, string][]) {
  const geos = parts.map(([g0, c]) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const col = new THREE.Color(c);
    const n = g.getAttribute("position").count;
    const a = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) col.toArray(a, k * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return g;
  });
  const merged = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "color"]) {
    const arrays = geos.map((p) => p.getAttribute(name).array as Float32Array);
    const all = new Float32Array(arrays.reduce((s, a) => s + a.length, 0));
    let off = 0;
    for (const a of arrays) {
      all.set(a, off);
      off += a.length;
    }
    merged.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  return merged;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0: number, r1: number, h: number, y: number, seg = 8) =>
  new THREE.CylinderGeometry(r0, r1, h, seg).translate(0, y, 0);

const treeGeometry = (() => {
  const crown = new THREE.IcosahedronGeometry(0.42, 0);
  crown.scale(1, 1.1, 1);
  crown.translate(0, 0.62, 0);
  return mergeParts([
    [crown, "#5f9e4f"],
    [new THREE.CylinderGeometry(0.05, 0.07, 0.4, 5).translate(0, 0.2, 0), "#7a5a3c"],
  ]);
})();

/** Kleinkram in echter Größe (Meter); Bänke stehen längs der x-Achse */
const PROP_GEOMETRY: Record<number, THREE.BufferGeometry> = {
  [PROP.BENCH]: mergeParts([
    [box(1.7, 0.06, 0.42, 0, 0.45, 0), "#9a6b43"],
    [box(1.7, 0.32, 0.05, 0, 0.72, -0.22), "#9a6b43"],
    [box(0.06, 0.45, 0.45, -0.7, 0.22, -0.02), "#3c4147"],
    [box(0.06, 0.45, 0.45, 0.7, 0.22, -0.02), "#3c4147"],
  ]),
  [PROP.BOLLARD]: mergeParts([
    [cyl(0.08, 0.09, 0.8, 0.4), "#4b5056"],
    [cyl(0.085, 0.085, 0.08, 0.68), "#f0f0ea"],
  ]),
  [PROP.BASKET]: mergeParts([
    [cyl(0.05, 0.05, 0.5, 0.25, 6), "#3c4147"],
    [cyl(0.22, 0.19, 0.5, 0.75), "#3f6b4b"],
  ]),
  [PROP.FOUNTAIN]: mergeParts([
    [cyl(1.6, 1.7, 0.5, 0.25, 16), "#b9b2a6"],
    [cyl(1.45, 1.45, 0.04, 0.44, 16), "#6fa9cf"],
    [cyl(0.25, 0.35, 1.4, 0.7, 8), "#a8a196"],
    [cyl(0.5, 0.2, 0.15, 1.45, 10), "#b9b2a6"],
  ]),
};
/** Laternenmast; die Leuchte (Lichtpunkt) sitzt bei 4 m */
const POST_GEOMETRY = mergeParts([
  [cyl(0.06, 0.09, 4.1, 2.05, 6), "#4a4f55"],
  [box(0.34, 0.14, 0.34, 0, 4.12, 0), "#3c4147"],
  [box(0.28, 0.04, 0.28, 0, 4.03, 0), "#fff3d0"],
]);
const propMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface TileMesh {
  group: THREE.Group;
  buildings: THREE.Mesh;
  trees: THREE.InstancedMesh | null;
  lamps: THREE.Points | null;
  /** Bänke, Poller, Mülleimer, Brunnen und Laternenmasten – nur aus der Nähe sichtbar */
  detail: THREE.Group;
  /** Gehweg- und Markierungsdreiecke, Kleinkram-Stücke */
  counts: { sidewalks: number; marks: number; props: number };
  /** Ecken-Zahl der großen Gebäude (für die vereinfachte Stufe) */
  bigVerts: number;
  totalVerts: number;
  buildingCount: number;
  bigCount: number;
  lod: 0 | 1;
}

/**
 * @param heightAt Bodenhöhe (Welt-Koordinaten) für den Kleinkram, z. B. auf dem Gehweg
 */
export function buildTile(
  t: TileData,
  ox: number,
  oy: number,
  seed: number,
  heightAt: (x: number, y: number) => number = () => 0,
): TileMesh {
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
  const counts = { sidewalks: 0, marks: 0, props: 0 };
  for (const layer of t.ground) {
    const n = layer.verts.length / 2;
    const raised = layer.cls === GROUND.SIDEWALK;
    const y = raised ? KERB : layer.cls === GROUND.MARK ? 0.02 : 0;
    const p = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      p[k * 3] = layer.verts[k * 2]! / 10;
      p[k * 3 + 1] = y;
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
    if (layer.cls === GROUND.MARK) counts.marks += layer.index.length / 3;
    if (!raised) continue;
    counts.sidewalks += layer.index.length / 3;
    m.name = "gehweg";
    // Bordstein: senkrechte Streifen an allen Außenkanten, nach außen gerichtet
    const kp: number[] = [];
    for (const [a, b] of outlineEdges(layer.index, layer.verts)) {
      const ax = layer.verts[a * 2]! / 10;
      const az = -layer.verts[a * 2 + 1]! / 10;
      const bx = layer.verts[b * 2]! / 10;
      const bz = -layer.verts[b * 2 + 1]! / 10;
      kp.push(ax, 0, az, bx, KERB, bz, ax, KERB, az, ax, 0, az, bx, 0, bz, bx, KERB, bz);
    }
    if (kp.length) {
      const kg = new THREE.BufferGeometry();
      kg.setAttribute("position", new THREE.Float32BufferAttribute(kp, 3));
      kg.computeVertexNormals();
      const km = new THREE.Mesh(kg, kerbMaterial);
      km.renderOrder = m.renderOrder;
      km.name = "bordstein";
      group.add(km);
    }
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

  // --- Kleinkram (nur aus der Nähe) ---
  const detail = new THREE.Group();
  detail.name = "kleinkram";
  detail.visible = false;
  group.add(detail);
  const mtx = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const at = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const place = (list: number[][], geo: THREE.BufferGeometry) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, propMaterial, list.length);
    list.forEach(([x, y, deg], k) => {
      at.set(x!, heightAt(ox + x!, oy + y!), -y!);
      quat.setFromAxisAngle(upAxis, (deg! * Math.PI) / 180);
      im.setMatrixAt(k, mtx.compose(at, quat, one));
    });
    im.castShadow = true;
    im.renderOrder = BUILDING_ORDER + 2;
    im.computeBoundingSphere();
    detail.add(im);
    counts.props += list.length;
  };
  const byKind = new Map<number, number[][]>();
  for (let k = 0; k < t.props.length; k += 4) {
    const kind = t.props[k + 2]!;
    if (!PROP_GEOMETRY[kind]) continue;
    if (!byKind.has(kind)) byKind.set(kind, []);
    byKind.get(kind)!.push([t.props[k]! / 10, t.props[k + 1]! / 10, t.props[k + 3]!]);
  }
  for (const [kind, list] of byKind) place(list, PROP_GEOMETRY[kind]!);
  const posts: number[][] = [];
  for (let k = 0; k < t.lamps.length; k += 2)
    posts.push([t.lamps[k]! / 10, t.lamps[k + 1]! / 10, hash(seed + k) * 360]);
  place(posts, POST_GEOMETRY);

  return {
    group,
    detail,
    counts,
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

const SHARED = new Set<THREE.BufferGeometry>([...Object.values(PROP_GEOMETRY), POST_GEOMETRY]);

export function disposeTile(tm: TileMesh) {
  tm.group.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
      if (o.geometry !== treeGeometry && !SHARED.has(o.geometry)) o.geometry.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}
