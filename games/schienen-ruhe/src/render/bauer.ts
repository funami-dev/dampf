import * as THREE from "three";

/**
 * Sammelt viele einfache Formen in einer Geometrie (eine Zeichen-Anweisung pro Abschnitt).
 * Jede Ecke bekommt eine Farbe, einen „wiegen“-Wert (0 = fest, 1 = wiegt im Wind) und einen
 * Glanz (Rauheit, Metall) für realistische Materialien.
 */

export type Glanz = [rauheit: number, metall: number];

/** Glanz nach Farbe: so bekommen Messing, Eisen, Lack und Holz ihr Material ohne Extra-Angaben */
const GLANZ: Record<string, Glanz> = {
  "#b08d4a": [0.32, 0.95], // Messing
  "#24272a": [0.5, 0.55], // schwarzes Eisen
  "#2a2c2e": [0.5, 0.6],
  "#1c1e20": [0.45, 0.6],
  "#2b2d2e": [0.4, 0.7],
  "#3a3d40": [0.55, 0.5],
  "#2d4136": [0.32, 0.15], // grüner Lack
  "#2b3d33": [0.4, 0.1],
  "#4f2621": [0.35, 0.05], // Bordeaux-Lack
  "#7e8086": [0.28, 0.95], // Schienen
  "#9a9890": [0.35, 0.9],
  "#8a8780": [0.35, 0.9],
  "#cfcfcf": [0.3, 0.9],
  "#8c8a86": [0.3, 0.9], // Kessel für Tee
  "#4d5157": [0.45, 0.7], // Brückengeländer
  "#9a7350": [0.55, 0], // Holz hell (lackiert)
  "#5b3b26": [0.5, 0],
  "#6b4a33": [0.6, 0],
  "#151515": [0.25, 0], // Schallplatte
  "#e9e3d6": [0.2, 0], // Porzellan
  "#efe8d8": [0.3, 0],
  "#2a2a2b": [0.6, 0.5], // Ofen
};
export const MATT: Glanz = [0.88, 0];

export class Bauer {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private wie: number[] = [];
  private rm: number[] = [];
  private m = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private n = new THREE.Vector3();
  private nm = new THREE.Matrix3();

  form(
    geo: THREE.BufferGeometry,
    farbe: THREE.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    opt: {
      sx?: number;
      sy?: number;
      sz?: number;
      ry?: number;
      rx?: number;
      rz?: number;
      wiegen?: number;
      glanz?: Glanz;
    } = {},
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(farbe);
    const gl =
      opt.glanz ?? (typeof farbe === "string" ? GLANZ[farbe.toLowerCase()] : undefined) ?? MATT;
    this.m.compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(opt.rx ?? 0, opt.ry ?? 0, opt.rz ?? 0)),
      new THREE.Vector3(opt.sx ?? 1, opt.sy ?? 1, opt.sz ?? 1),
    );
    this.nm.getNormalMatrix(this.m);
    const p = g.getAttribute("position");
    const nn = g.getAttribute("normal");
    const w = opt.wiegen ?? 0;
    for (let i = 0; i < p.count; i++) {
      this.v.fromBufferAttribute(p, i).applyMatrix4(this.m);
      this.pos.push(this.v.x, this.v.y, this.v.z);
      this.n.fromBufferAttribute(nn, i).applyMatrix3(this.nm).normalize();
      this.nor.push(this.n.x, this.n.y, this.n.z);
      this.col.push(c.r, c.g, c.b);
      this.wie.push(w);
      this.rm.push(gl[0], gl[1]);
    }
    if (g !== geo) g.dispose();
  }

  /** Dreiecke direkt (für Gelände und Strecke) */
  dreieck(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    ca: THREE.Color,
    cb = ca,
    cc = ca,
    glanz: Glanz = MATT,
  ) {
    const n = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a))
      .normalize();
    for (const [p, col] of [
      [a, ca],
      [b, cb],
      [c, cc],
    ] as const) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(col.r, col.g, col.b);
      this.wie.push(0);
      this.rm.push(glanz[0], glanz[1]);
    }
  }

  get leer() {
    return this.pos.length === 0;
  }

  /** uvWelt: UV aus Weltkoordinaten (x, z) · Maßstab, z. B. für Wasserwellen */
  geometrie(uvWelt?: { ursprung: THREE.Vector3; massstab: number }): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("wiegen", new THREE.Float32BufferAttribute(this.wie, 1));
    g.setAttribute("rm", new THREE.Float32BufferAttribute(this.rm, 2));
    if (uvWelt) {
      const uv: number[] = [];
      const { ursprung: o, massstab: k } = uvWelt;
      for (let i = 0; i < this.pos.length; i += 3)
        uv.push(((this.pos[i]! + o.x) % 4000) * k, ((this.pos[i + 2]! + o.z) % 4000) * k);
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    }
    g.computeBoundingSphere();
    return g;
  }
}

/** Einfarbige Einzelgeometrie mit allen Attributen, die das Weltmaterial erwartet */
export function faerben(m: THREE.Mesh, farbe: THREE.ColorRepresentation, glanz?: Glanz) {
  const c = new THREE.Color(farbe);
  const gl = glanz ?? (typeof farbe === "string" ? GLANZ[farbe.toLowerCase()] : undefined) ?? MATT;
  const n = m.geometry.getAttribute("position").count;
  const a = new Float32Array(n * 3);
  const r = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    c.toArray(a, i * 3);
    r[i * 2] = gl[0];
    r[i * 2 + 1] = gl[1];
  }
  m.geometry.setAttribute("color", new THREE.BufferAttribute(a, 3));
  m.geometry.setAttribute("wiegen", new THREE.BufferAttribute(new Float32Array(n), 1));
  m.geometry.setAttribute("rm", new THREE.BufferAttribute(r, 2));
}

/** Grundformen (einmal erzeugt, oft benutzt) */
export const FORM = {
  box: new THREE.BoxGeometry(1, 1, 1),
  kegel: new THREE.ConeGeometry(1, 1, 7),
  zyl: new THREE.CylinderGeometry(1, 1, 1, 8),
  zyl12: new THREE.CylinderGeometry(1, 1, 1, 14),
  /** obere Hälfte eines liegenden Zylinders (nach rx = π/2) */
  halbzyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, Math.PI / 2, Math.PI),
  kugel: new THREE.IcosahedronGeometry(1, 0),
  kugel1: new THREE.IcosahedronGeometry(1, 1),
  dach: (() => {
    // Satteldach: Prisma, Breite 1, Höhe 1, Länge 1 (entlang z)
    const s = new THREE.Shape();
    s.moveTo(-0.5, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0, 1);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    return g;
  })(),
};

export interface WindUniforms {
  uWind: { value: number };
  uZeit: { value: number };
}

/** Feine, kachelbare Bodenstruktur (Körnung und Flecken), linear, ohne Farbe */
export function bodenTextur(): THREE.CanvasTexture {
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgb(128,128,128)";
  g.fillRect(0, 0, n, n);
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // große weiche Flecken, dann Körnung; an den Rändern wiederholt, damit die Kachel nahtlos ist
  const fleck = (x: number, y: number, rad: number, hell: number, a: number) => {
    for (const dx of [-n, 0, n])
      for (const dy of [-n, 0, n]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        const v = Math.round(hell * 255);
        gr.addColorStop(0, `rgba(${v},${v},${v},${a})`);
        gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = gr;
        g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
  };
  for (let i = 0; i < 90; i++) fleck(r() * n, r() * n, 10 + r() * 40, r() < 0.5 ? 0.3 : 0.75, 0.25);
  for (let i = 0; i < 2600; i++) {
    const v = Math.round((0.2 + r() * 0.65) * 255);
    g.fillStyle = `rgba(${v},${v},${v},${0.35 + r() * 0.4})`;
    const s = 1 + r() * 2.2;
    g.fillRect(r() * n, r() * n, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/**
 * Realistisches Material (PBR) mit Vertex-Farben, Glanz je Ecke und Wind.
 * boden: feine Struktur aus Weltkoordinaten; gras: Halme ohne Flachschattierung.
 */
export function weltMaterial(u: WindUniforms, opt: { boden?: THREE.Texture; gras?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: !opt.gras,
    roughness: 1,
    metalness: 1,
    side: opt.gras ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.envMapIntensity = 0.8;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = u.uWind;
    sh.uniforms.uZeit = u.uZeit;
    if (opt.boden) sh.uniforms.uBoden = { value: opt.boden };
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         attribute float wiegen;
         attribute vec2 rm;
         varying vec2 vRm;
         varying vec3 vWeltPos;
         uniform float uWind;
         uniform float uZeit;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         vRm = rm.x > 0.0 ? rm : vec2(0.88, 0.0);
         vec3 wurzel = position;
         #ifdef USE_INSTANCING
           wurzel += instanceMatrix[3].xyz;
         #endif
         vec3 welt0 = (modelMatrix * vec4(wurzel, 1.0)).xyz;
         // Böen laufen als Welle über das Land
         float boee = 0.6 + 0.4 * sin(uZeit * 0.6 - welt0.x * 0.03 - welt0.z * 0.02);
         float ph = uZeit * (1.2 + uWind * 1.5) + welt0.x * 0.07 + welt0.z * 0.05;
         float amp = wiegen * (0.15 + uWind * 0.9 * boee);
         transformed.x += sin(ph) * amp;
         transformed.z += cos(ph * 0.8) * amp * 0.6;`,
      )
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vec4 wp2 = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           wp2 = instanceMatrix * wp2;
         #endif
         vWeltPos = (modelMatrix * wp2).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec2 vRm;
         varying vec3 vWeltPos;
         ${opt.boden ? "uniform sampler2D uBoden;" : ""}`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vRm.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vRm.y;");
    if (opt.boden)
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float b1 = texture2D(uBoden, vWeltPos.xz * 0.31).r;
         float b2 = texture2D(uBoden, vWeltPos.xz * 0.043 + 0.37).r;
         float b3 = texture2D(uBoden, vWeltPos.xz * 1.7).r;
         diffuseColor.rgb *= 0.55 + 0.9 * (b1 * 0.45 + b2 * 0.35 + b3 * 0.2);`,
      );
  };
  // eigener Schlüssel je Variante, sonst teilen sich Materialien das Programm
  m.customProgramCacheKey = () => `welt-${opt.boden ? "b" : ""}${opt.gras ? "g" : ""}`;
  return m;
}
