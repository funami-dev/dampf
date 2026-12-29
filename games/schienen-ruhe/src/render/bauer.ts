import * as THREE from "three";

/**
 * Sammelt viele einfache Formen in einer Geometrie (eine Zeichen-Anweisung pro Abschnitt).
 * Jede Ecke bekommt eine Farbe und einen „wiegen“-Wert (0 = fest, 1 = wiegt im Wind).
 */
export class Bauer {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private wie: number[] = [];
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
    } = {},
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(farbe);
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
    }
    if (g !== geo) g.dispose();
  }

  /** Dreiecke direkt (für Gelände und Strecke) */
  dreieck(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: THREE.Color, cb = ca, cc = ca) {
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
    }
  }

  get leer() {
    return this.pos.length === 0;
  }

  geometrie(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("wiegen", new THREE.Float32BufferAttribute(this.wie, 1));
    g.computeBoundingSphere();
    return g;
  }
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

/** Material mit Vertex-Farben, das im Wind wiegt (uWind, uZeit) */
export function wiegeMaterial(uniforms: { uWind: { value: number }; uZeit: { value: number } }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = uniforms.uWind;
    sh.uniforms.uZeit = uniforms.uZeit;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float wiegen;\nuniform float uWind;\nuniform float uZeit;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
         float ph = uZeit * (1.2 + uWind * 1.5) + position.x * 0.07 + position.z * 0.05;
         float amp = wiegen * (0.15 + uWind * 0.9);
         transformed.x += sin(ph) * amp;
         transformed.z += cos(ph * 0.8) * amp * 0.6;`,
      );
  };
  return m;
}
