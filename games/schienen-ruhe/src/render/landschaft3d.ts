import * as THREE from "three";
import { hash, type Punkt, type Strecke } from "../logic/strecke.ts";
import { ABSCHNITT, type Landschaft, type Welt } from "../logic/welt.ts";
import type { Jahreszeit } from "../logic/himmel.ts";
import { Bauer, FORM, faerben } from "./bauer.ts";

/** Ein Abschnitt der Welt als 3D-Gruppe (Ursprung = Streckenpunkt am Anfang des Abschnitts). */

const QUER = [
  -340, -240, -160, -105, -70, -45, -28, -16, -8, -4, 4, 8, 16, 28, 45, 70, 105, 160, 240, 340,
];
const SCHRITT = 10;

const AMP: Record<Landschaft, number> = {
  wiese: 7,
  wald: 9,
  felder: 3,
  huegel: 32,
  see: 5,
  kueste: 4,
  dorf: 3,
};

type Palette = {
  gras: string;
  laub: string[];
  nadel: string;
  feld: string[];
  dach: string;
  boden: string;
};
const PAL: Record<Jahreszeit, Palette> = {
  fruehling: {
    gras: "#7aa95a",
    laub: ["#78b04f", "#8cbf5e", "#e6c3cf"],
    nadel: "#355f3e",
    feld: ["#8dbb5a", "#6f9f45", "#a6905e"],
    dach: "#7b3b2e",
    boden: "#6e5b47",
  },
  sommer: {
    gras: "#5d8f3f",
    laub: ["#3f7a33", "#4b8a3a", "#56913f"],
    nadel: "#2e563a",
    feld: ["#cdb85a", "#93b04f", "#c2a24a"],
    dach: "#7b3b2e",
    boden: "#6e5b47",
  },
  herbst: {
    gras: "#8f9147",
    laub: ["#c46e2c", "#d39b37", "#9e4329", "#b8a040"],
    nadel: "#2f5139",
    feld: ["#9c7a48", "#b99c58", "#7f6438"],
    dach: "#6e3a2e",
    boden: "#5e4b3a",
  },
  winter: {
    gras: "#e4eaec",
    laub: [],
    nadel: "#56705f",
    feld: ["#e6ecee", "#dbe2e4"],
    dach: "#eef2f3",
    boden: "#cfd6d8",
  },
};

// --- Rauschen -----------------------------------------------------------------------------
function rauschen(seed: number, x: number, z: number): number {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const fx = x - xi;
  const fz = z - zi;
  const h = (a: number, b: number) => hash(seed, a * 73856093 + b * 19349663, 31);
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = h(xi, zi) + (h(xi + 1, zi) - h(xi, zi)) * sx;
  const b = h(xi, zi + 1) + (h(xi + 1, zi + 1) - h(xi, zi + 1)) * sx;
  return a + (b - a) * sz;
}
export function huegel(seed: number, x: number, z: number): number {
  return (
    rauschen(seed, x / 260, z / 260) * 0.6 +
    rauschen(seed + 1, x / 90, z / 90) * 0.3 +
    rauschen(seed + 2, x / 35, z / 35) * 0.1 -
    0.45
  );
}

export interface Kontext {
  seed: number;
  strecke: Strecke;
  welt: Welt;
  jahreszeit: Jahreszeit;
  material: {
    welt: THREE.Material;
    boden: THREE.Material;
    gras: THREE.Material;
    wasser: THREE.Material;
    lichter: THREE.Material;
    tunnel: THREE.Material;
  };
}

/** Gewichte der Landschaften an Streckenposition s (stetig über Abschnittsgrenzen) */
function gewichte(k: Kontext, s: number): Map<Landschaft, number> {
  const u = s / ABSCHNITT - 0.5;
  const j = Math.floor(u);
  const t = u - j;
  const tt = t * t * (3 - 2 * t);
  const m = new Map<Landschaft, number>();
  const a = k.welt.landschaft(Math.max(0, j));
  const b = k.welt.landschaft(Math.max(0, j + 1));
  m.set(a, (m.get(a) ?? 0) + 1 - tt);
  m.set(b, (m.get(b) ?? 0) + tt);
  return m;
}
function amp(g: Map<Landschaft, number>) {
  let a = 0;
  for (const [l, w] of g) a += AMP[l] * w;
  return a;
}
function wasserAnteil(g: Map<Landschaft, number>) {
  return (g.get("see") ?? 0) + (g.get("kueste") ?? 0);
}

const links = (p: Punkt) => new THREE.Vector3(Math.cos(p.richtung), 0, -Math.sin(p.richtung));

/** Geländehöhe (absolut) an Streckenposition s, d Meter links (+) bzw. rechts (−) der Strecke */
export function gelaendeHoehe(
  k: Kontext,
  s: number,
  d: number,
  p = k.strecke.bei(s),
  g = gewichte(k, s),
) {
  const l = links(p);
  const a = amp(g);
  const w = wasserAnteil(g);
  const i = Math.floor(s / ABSCHNITT);
  const wSeite = k.welt.seite(i);
  const x = p.x + l.x * d;
  const z = p.z + l.z * d;
  const ad = Math.abs(d);
  const rampe = Math.min(1, Math.max(0, (ad - 6) / 60));
  let y = p.y - 0.45 + (ad > 4 ? huegel(k.seed, x, z) * a * rampe + 0.25 : 0);
  if (ad >= 8 && a > 20) y += rampe * 4; // Hügel: Strecke liegt im Tal
  // Wasser auf einer Seite
  if (w > 0 && d * wSeite > 22) {
    const ufer = Math.min(1, (d * wSeite - 22) / 25);
    y = y * (1 - ufer * w) + (p.y - 4) * ufer * w;
  }
  if (k.welt.besonderes(i) === "bruecke") {
    const f = Math.max(0, 1 - Math.abs(s - (i * ABSCHNITT + ABSCHNITT / 2)) / 24);
    y -= 8 * f * f * (3 - 2 * f);
  }
  return y;
}

export interface Abschnitt3D {
  gruppe: THREE.Group;
  rotoren: THREE.Object3D[];
  dispose(): void;
}

export function baueAbschnitt(k: Kontext, i: number): Abschnitt3D {
  const s0 = i * ABSCHNITT;
  const O = k.strecke.bei(s0);
  const ursprung = new THREE.Vector3(O.x, O.y, O.z);
  const pal = PAL[k.jahreszeit];
  const zufall = (n: number, salt: number) => hash(k.seed, i * 1000 + n, salt);
  const besonders = k.welt.besonderes(i);
  const art = k.welt.landschaft(i);
  const seite = k.welt.seite(i);

  const gelaende = new Bauer();
  const dinge = new Bauer();
  const lichter = new Bauer();
  const wasser = new Bauer();
  const tunnel = new Bauer();
  const rotoren: THREE.Object3D[] = [];
  const gruppe = new THREE.Group();
  gruppe.position.copy(ursprung);

  // Tunnel: Abschnitte, die zum Tunnel gehören
  const tunnelHier = besonders === "tunnel";
  // Brücke: Fluss quer in der Mitte
  const flussMitte = besonders === "bruecke" ? s0 + ABSCHNITT / 2 : null;

  // --- Gelände ---------------------------------------------------------------------------
  const reihen: { p: Punkt; v: THREE.Vector3[]; c: THREE.Color[] }[] = [];
  for (let s = s0; s <= s0 + ABSCHNITT + 0.01; s += SCHRITT) {
    const p = k.strecke.bei(s);
    const l = links(p);
    const g = gewichte(k, s);
    const w = wasserAnteil(g);
    const wSeite = k.welt.seite(Math.floor(s / ABSCHNITT));
    const v: THREE.Vector3[] = [];
    const c: THREE.Color[] = [];
    for (const d of QUER) {
      const x = p.x + l.x * d;
      const z = p.z + l.z * d;
      const ad = Math.abs(d);
      const y = gelaendeHoehe(k, s, d, p, g);
      v.push(new THREE.Vector3(x, y, z).sub(ursprung));
      // Farbe
      let col = new THREE.Color(pal.gras);
      if (ad <= 4) col = new THREE.Color("#867c70");
      else if ((g.get("felder") ?? 0) > 0.5 && ad > 12) {
        const zelle = Math.floor(x / 60) * 7 + Math.floor(z / 45) * 13;
        col = new THREE.Color(pal.feld[Math.abs(zelle) % pal.feld.length]!);
      } else if (w > 0.5 && d * wSeite > 18)
        col = new THREE.Color(k.jahreszeit === "winter" ? "#dfe5e6" : "#cdbf8f");
      col.offsetHSL(0, 0, (rauschen(k.seed + 5, x / 20, z / 20) - 0.5) * 0.06);
      c.push(col);
    }
    reihen.push({ p, v, c });
  }
  for (let r = 0; r < reihen.length - 1; r++) {
    const A = reihen[r]!;
    const B = reihen[r + 1]!;
    for (let q = 0; q < QUER.length - 1; q++) {
      const a = A.v[q]!;
      const b = A.v[q + 1]!;
      const c = B.v[q]!;
      const d = B.v[q + 1]!;
      gelaende.dreieck(a, c, b, A.c[q]!, B.c[q]!, A.c[q + 1]!);
      gelaende.dreieck(b, c, d, A.c[q + 1]!, B.c[q]!, B.c[q + 1]!);
    }
  }

  // Wasserflächen (See/Küste)
  for (let r = 0; r < reihen.length - 1; r++) {
    const A = reihen[r]!;
    const B = reihen[r + 1]!;
    const gA = wasserAnteil(gewichte(k, s0 + r * SCHRITT));
    if (gA <= 0.01) continue;
    const ws = seite;
    const mk = (p: Punkt, d: number) =>
      new THREE.Vector3(p.x + links(p).x * d * ws, p.y - 1.6, p.z + links(p).z * d * ws).sub(
        ursprung,
      );
    const farbe = new THREE.Color("#2f5a6c");
    for (const [d1, d2] of [
      [20, 60],
      [60, 160],
      [160, 360],
    ] as const) {
      const a = mk(A.p, d1);
      const b = mk(A.p, d2);
      const c = mk(B.p, d1);
      const d = mk(B.p, d2);
      if (ws > 0) {
        wasser.dreieck(a, c, b, farbe);
        wasser.dreieck(b, c, d, farbe);
      } else {
        wasser.dreieck(a, b, c, farbe);
        wasser.dreieck(b, d, c, farbe);
      }
    }
  }

  // --- Gleis: Schotter, Schwellen, Schienen ------------------------------------------------
  const schotter = new THREE.Color("#8d857b");
  for (let r = 0; r < reihen.length - 1; r++) {
    const A = reihen[r]!.p;
    const B = reihen[r + 1]!.p;
    const pt = (p: Punkt, d: number, h: number) =>
      new THREE.Vector3(p.x + links(p).x * d, p.y + h, p.z + links(p).z * d).sub(ursprung);
    for (const [d1, h1, d2, h2] of [
      [-3.2, -0.45, -1.9, 0],
      [-1.9, 0, 1.9, 0],
      [1.9, 0, 3.2, -0.45],
    ] as const) {
      gelaende.dreieck(pt(A, d1, h1), pt(B, d1, h1), pt(A, d2, h2), schotter);
      gelaende.dreieck(pt(A, d2, h2), pt(B, d1, h1), pt(B, d2, h2), schotter);
    }
  }
  const schwelle = new THREE.Color(k.jahreszeit === "winter" ? "#6d625a" : "#5a4636");
  for (let s = s0; s < s0 + ABSCHNITT; s += 0.7) {
    const p = k.strecke.bei(s);
    dinge.form(FORM.box, schwelle, p.x - O.x, p.y - O.y + 0.06, p.z - O.z, {
      sx: 2.6,
      sy: 0.14,
      sz: 0.24,
      ry: p.richtung,
    });
  }
  const schiene = new THREE.Color("#7e8086");
  for (let s = s0; s < s0 + ABSCHNITT; s += 5) {
    const a = k.strecke.bei(s);
    const b = k.strecke.bei(s + 5);
    for (const d of [-0.72, 0.72]) {
      const la = links(a);
      const lb = links(b);
      const x = (a.x + b.x) / 2 + ((la.x + lb.x) / 2) * d - O.x;
      const z = (a.z + b.z) / 2 + ((la.z + lb.z) / 2) * d - O.z;
      const y = (a.y + b.y) / 2 - O.y + 0.2;
      dinge.form(FORM.box, schiene, x, y, z, {
        sx: 0.08,
        sy: 0.14,
        sz: 5.05,
        ry: (a.richtung + b.richtung) / 2,
        rx: -Math.atan((b.y - a.y) / 5),
      });
    }
  }

  // --- Dinge in der Landschaft -------------------------------------------------------------
  const anStelle = (s: number, d: number) => {
    const p = k.strecke.bei(s);
    const l = links(p);
    // Höhe aus dem Gelände (gleiche Formel wie oben, vereinfacht über die nächste Reihe)
    const r = Math.min(reihen.length - 1, Math.max(0, Math.round((s - s0) / SCHRITT)));
    const reihe = reihen[r]!;
    let q = 0;
    while (q < QUER.length - 2 && QUER[q + 1]! < d) q++;
    const t = Math.max(0, Math.min(1, (d - QUER[q]!) / (QUER[q + 1]! - QUER[q]!)));
    const y = reihe.v[q]!.y + (reihe.v[q + 1]!.y - reihe.v[q]!.y) * t;
    return { x: p.x + l.x * d - O.x, y, z: p.z + l.z * d - O.z, richtung: p.richtung };
  };

  const baum = (s: number, d: number, n: number) => {
    const st = anStelle(s, d);
    if (st.y < k.strecke.bei(s).y - O.y - 1.5) return; // im Wasser
    const h = 6 + zufall(n, 41) * 8;
    const nadel = art === "wald" ? zufall(n, 42) < 0.45 : zufall(n, 42) < 0.25;
    if (nadel) {
      dinge.form(FORM.zyl, "#4a3a2a", st.x, st.y + h * 0.12, st.z, {
        sx: 0.25,
        sy: h * 0.25,
        sz: 0.25,
      });
      const c = new THREE.Color(pal.nadel).offsetHSL(0, 0, (zufall(n, 43) - 0.5) * 0.06);
      dinge.form(FORM.kegel, c, st.x, st.y + h * 0.6, st.z, {
        sx: h * 0.22,
        sy: h * 0.85,
        sz: h * 0.22,
        ry: zufall(n, 44) * 3,
        wiegen: 0.5,
      });
      if (k.jahreszeit === "winter")
        dinge.form(FORM.kegel, "#eef3f4", st.x, st.y + h * 0.85, st.z, {
          sx: h * 0.12,
          sy: h * 0.35,
          sz: h * 0.12,
          wiegen: 0.6,
        });
    } else {
      dinge.form(FORM.zyl, "#5a4632", st.x, st.y + h * 0.25, st.z, {
        sx: 0.3,
        sy: h * 0.5,
        sz: 0.3,
      });
      if (pal.laub.length) {
        const c = new THREE.Color(pal.laub[Math.floor(zufall(n, 45) * pal.laub.length)]!).offsetHSL(
          0,
          0,
          (zufall(n, 46) - 0.5) * 0.08,
        );
        dinge.form(FORM.kugel, c, st.x, st.y + h * 0.7, st.z, {
          sx: h * 0.32,
          sy: h * 0.3,
          sz: h * 0.32,
          ry: zufall(n, 47) * 3,
          wiegen: 1,
        });
      } else {
        // kahle Äste im Winter
        for (let a = 0; a < 3; a++)
          dinge.form(FORM.zyl, "#5f5246", st.x, st.y + h * 0.6, st.z, {
            sx: 0.08,
            sy: h * 0.4,
            sz: 0.08,
            rz: 0.5,
            ry: a * 2.1,
            wiegen: 0.4,
          });
      }
    }
  };

  const dichte: Record<Landschaft, number> = {
    wiese: 10,
    wald: 120,
    felder: 6,
    huegel: 22,
    see: 16,
    kueste: 4,
    dorf: 10,
  };
  const zahl = dichte[art];
  for (let n = 0; n < zahl; n++) {
    const s = s0 + zufall(n, 50) * ABSCHNITT;
    const sideSign = zufall(n, 51) < 0.5 ? -1 : 1;
    const d = sideSign * (11 + Math.pow(zufall(n, 52), 1.6) * 320);
    if (tunnelHier && Math.abs(d) < 70) continue;
    if (flussMitte !== null && Math.abs(s - flussMitte) < 28) continue;
    baum(s, d, n);
  }

  if (art === "wiese" && !besonders) {
    // Schafe oder Kühe auf einer Weide
    const schafe = zufall(1, 60) < 0.55;
    const d0 = (zufall(2, 60) < 0.5 ? -1 : 1) * (35 + zufall(3, 60) * 60);
    for (let n = 0; n < 7; n++) {
      const st = anStelle(s0 + 20 + zufall(n, 61) * 60, d0 + (zufall(n, 62) - 0.5) * 30);
      const ry = zufall(n, 63) * 6;
      if (schafe) {
        dinge.form(FORM.kugel1, "#e9e6dc", st.x, st.y + 0.6, st.z, {
          sx: 0.55,
          sy: 0.45,
          sz: 0.75,
          ry,
        });
        dinge.form(
          FORM.box,
          "#3b3633",
          st.x + Math.sin(ry) * 0.75,
          st.y + 0.75,
          st.z + Math.cos(ry) * 0.75,
          { sx: 0.25, sy: 0.3, sz: 0.35, ry },
        );
      } else {
        const fell = zufall(n, 64) < 0.5 ? "#6b4a32" : "#e8e3da";
        dinge.form(FORM.box, fell, st.x, st.y + 1.0, st.z, { sx: 0.8, sy: 0.75, sz: 1.8, ry });
        dinge.form(
          FORM.box,
          "#3c2f26",
          st.x + Math.sin(ry) * 1.1,
          st.y + 1.2,
          st.z + Math.cos(ry) * 1.1,
          { sx: 0.45, sy: 0.45, sz: 0.5, ry },
        );
        for (const [lx, lz] of [
          [-0.3, -0.6],
          [0.3, -0.6],
          [-0.3, 0.6],
          [0.3, 0.6],
        ] as const)
          dinge.form(
            FORM.box,
            "#3c2f26",
            st.x + lx * Math.cos(ry) + lz * Math.sin(ry),
            st.y + 0.3,
            st.z - lx * Math.sin(ry) + lz * Math.cos(ry),
            { sx: 0.15, sy: 0.6, sz: 0.15 },
          );
      }
    }
    // Blumen
    if (k.jahreszeit === "fruehling" || k.jahreszeit === "sommer")
      for (let n = 0; n < 50; n++) {
        const st = anStelle(
          s0 + zufall(n, 65) * ABSCHNITT,
          (zufall(n, 66) < 0.5 ? -1 : 1) * (5 + zufall(n, 67) * 14),
        );
        const c = ["#e3d27a", "#ece8f2", "#c98a9a", "#a79ccb"][n % 4]!;
        dinge.form(FORM.kugel, c, st.x, st.y + 0.18, st.z, {
          sx: 0.1,
          sy: 0.08,
          sz: 0.1,
          wiegen: 0.2,
        });
      }
  }
  if (art === "felder" && (k.jahreszeit === "sommer" || k.jahreszeit === "herbst"))
    for (let n = 0; n < 8; n++) {
      const st = anStelle(
        s0 + zufall(n, 70) * ABSCHNITT,
        (zufall(n, 71) < 0.5 ? -1 : 1) * (20 + zufall(n, 72) * 120),
      );
      dinge.form(FORM.zyl, "#c8a45a", st.x, st.y + 0.7, st.z, {
        sx: 0.8,
        sy: 1.2,
        sz: 0.8,
        rz: Math.PI / 2,
        ry: zufall(n, 73) * 3,
      });
    }
  // Windräder auf Feldern und Hügeln
  if ((art === "felder" || art === "huegel") && zufall(0, 80) < 0.35 && !besonders) {
    const st = anStelle(s0 + 50, (zufall(1, 80) < 0.5 ? -1 : 1) * (120 + zufall(2, 80) * 120));
    dinge.form(FORM.zyl, "#e8e8e6", st.x, st.y + 30, st.z, { sx: 1.1, sy: 60, sz: 1.1 });
    const rotor = new THREE.Group();
    rotor.position.set(st.x, st.y + 60, st.z);
    rotor.rotation.y = st.richtung + Math.PI / 2;
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 22, 0.25), k.material.welt);
    for (let b = 0; b < 3; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI * 2) / 3;
      const m = blatt.clone();
      m.position.y = 11;
      arm.add(m);
      rotor.add(arm);
    }
    faerben(blatt, "#ececea", [0.4, 0]);
    gruppe.add(rotor);
    rotoren.push(rotor);
  }
  // Leuchtturm an der Küste
  if (art === "kueste" && zufall(0, 90) < 0.3) {
    const st = anStelle(s0 + 50, seite * 70);
    const y = k.strecke.bei(s0 + 50).y - O.y - 1;
    for (let r = 0; r < 6; r++)
      dinge.form(FORM.zyl, r % 2 ? "#b8403a" : "#efece6", st.x, y + 2.5 + r * 4, st.z, {
        sx: 2.6 - r * 0.2,
        sy: 4,
        sz: 2.6 - r * 0.2,
      });
    dinge.form(FORM.zyl, "#3a3a3a", st.x, y + 27.5, st.z, { sx: 1.8, sy: 2, sz: 1.8 });
    lichter.form(FORM.kugel1, "#ffffff", st.x, y + 27.5, st.z, { sx: 1.2, sy: 1, sz: 1.2 });
  }
  // Schilf am See
  if (art === "see")
    for (let n = 0; n < 40; n++) {
      const st = anStelle(s0 + zufall(n, 95) * ABSCHNITT, seite * (18 + zufall(n, 96) * 10));
      dinge.form(
        FORM.kegel,
        k.jahreszeit === "winter" ? "#c9bfa4" : "#8a9a52",
        st.x,
        st.y + 0.9,
        st.z,
        { sx: 0.12, sy: 1.8, sz: 0.12, wiegen: 0.6 },
      );
    }

  // Häuser im Dorf
  const haus = (
    st: { x: number; y: number; z: number; richtung: number },
    n: number,
    groesse = 1,
  ) => {
    const w = (6 + zufall(n, 101) * 4) * groesse;
    const l = (8 + zufall(n, 102) * 5) * groesse;
    const h = (4 + zufall(n, 103) * 3) * groesse;
    const ry = st.richtung + (zufall(n, 104) < 0.5 ? 0 : Math.PI / 2);
    const wand = ["#d8ccb4", "#c7b59a", "#b9a58c", "#d2c2a8"][n % 4]!;
    dinge.form(FORM.box, wand, st.x, st.y + h / 2, st.z, { sx: w, sy: h, sz: l, ry });
    dinge.form(FORM.dach, pal.dach, st.x, st.y + h, st.z, {
      sx: w * 1.12,
      sy: w * 0.55,
      sz: l * 1.06,
      ry,
    });
    // Fenster (nachts hell)
    for (let f = -1; f <= 1; f += 2)
      lichter.form(
        FORM.box,
        "#ffffff",
        st.x + Math.cos(ry) * (w / 2 + 0.02) * f,
        st.y + h * 0.55,
        st.z - Math.sin(ry) * (w / 2 + 0.02) * f,
        { sx: 0.05, sy: 1.1, sz: 1.3, ry },
      );
  };
  if (art === "dorf") {
    for (let n = 0; n < 9; n++) {
      const d = (zufall(n, 105) < 0.5 ? -1 : 1) * (22 + zufall(n, 106) * 130);
      if (besonders === "bahnhof" && d > 0 && d < 30) continue;
      haus(anStelle(s0 + zufall(n, 107) * ABSCHNITT, d), n);
    }
  }
  if (besonders === "bahnhof") {
    for (let s = s0 + 15; s < s0 + 85; s += 5) {
      const p = k.strecke.bei(s);
      const l = links(p);
      dinge.form(
        FORM.box,
        "#9a948a",
        p.x + l.x * 4.3 - O.x,
        p.y - O.y + 0.45,
        p.z + l.z * 4.3 - O.z,
        { sx: 3.6, sy: 0.9, sz: 5.05, ry: p.richtung },
      );
    }
    const mitte = anStelle(s0 + 50, 12);
    const bh = k.strecke.bei(s0 + 50).y - O.y;
    dinge.form(FORM.box, "#b98a6a", mitte.x, bh + 2.5, mitte.z, {
      sx: 7,
      sy: 5,
      sz: 14,
      ry: mitte.richtung,
    });
    dinge.form(FORM.dach, pal.dach, mitte.x, bh + 5, mitte.z, {
      sx: 8,
      sy: 3,
      sz: 15,
      ry: mitte.richtung,
    });
    for (const s of [s0 + 25, s0 + 50, s0 + 75]) {
      const st = anStelle(s, 5.8);
      const y = k.strecke.bei(s).y - O.y;
      dinge.form(FORM.zyl, "#3b3b3b", st.x, y + 2.2, st.z, { sx: 0.08, sy: 3.6, sz: 0.08 });
      lichter.form(FORM.kugel1, "#ffffff", st.x, y + 4.1, st.z, { sx: 0.25, sy: 0.25, sz: 0.25 });
    }
  }
  // Bahnübergang mit einer Person (Silhouette)
  if (besonders === "uebergang") {
    const s = s0 + 50;
    for (let q = 0; q < QUER.length - 1; q++) {
      const r = reihen[5]!;
      const pa = r.v[q]!.clone();
      const pb = r.v[q + 1]!.clone();
      const p = k.strecke.bei(s);
      const f = new THREE.Vector3(Math.sin(p.richtung), 0, Math.cos(p.richtung)).multiplyScalar(3);
      const strasse = new THREE.Color("#5b5852");
      pa.y += 0.08;
      pb.y += 0.08;
      dinge.dreieck(pa.clone().sub(f), pa.clone().add(f), pb.clone().sub(f), strasse);
      dinge.dreieck(pb.clone().sub(f), pa.clone().add(f), pb.clone().add(f), strasse);
    }
    for (const d of [-5, 5]) {
      const st = anStelle(s + d * 0.8, d);
      dinge.form(FORM.zyl, "#e9e6e0", st.x, st.y + 1.3, st.z, { sx: 0.07, sy: 2.6, sz: 0.07 });
      dinge.form(FORM.box, "#b8403a", st.x, st.y + 2.5, st.z, {
        sx: 0.06,
        sy: 0.18,
        sz: 1.3,
        ry: st.richtung + 0.7,
      });
      dinge.form(FORM.box, "#b8403a", st.x, st.y + 2.5, st.z, {
        sx: 0.06,
        sy: 0.18,
        sz: 1.3,
        ry: st.richtung - 0.7,
      });
    }
    const st = anStelle(s - 6, 7);
    dinge.form(FORM.zyl, "#3a3d44", st.x, st.y + 0.75, st.z, { sx: 0.25, sy: 1.5, sz: 0.25 });
    dinge.form(FORM.kugel1, "#3a3d44", st.x, st.y + 1.68, st.z, { sx: 0.17, sy: 0.2, sz: 0.17 });
  }
  // Brücke über den Fluss
  if (flussMitte !== null) {
    for (let s = flussMitte - 30; s < flussMitte + 30; s += 5) {
      const p = k.strecke.bei(s + 2.5);
      const l = links(p);
      const x = p.x - O.x;
      const z = p.z - O.z;
      const y = p.y - O.y;
      dinge.form(FORM.box, "#6f6a63", x, y - 0.5, z, {
        sx: 4.2,
        sy: 0.9,
        sz: 5.05,
        ry: p.richtung,
      });
      for (const d of [-2.2, 2.2]) {
        dinge.form(FORM.box, "#4d5157", x + l.x * d, y + 1.0, z + l.z * d, {
          sx: 0.2,
          sy: 0.12,
          sz: 5.05,
          ry: p.richtung,
        });
        dinge.form(FORM.box, "#4d5157", x + l.x * d, y + 0.5, z + l.z * d, {
          sx: 0.12,
          sy: 1.0,
          sz: 0.12,
          ry: p.richtung,
        });
      }
    }
    for (const off of [-15, 15]) {
      const p = k.strecke.bei(flussMitte + off);
      dinge.form(FORM.box, "#7d776e", p.x - O.x, p.y - O.y - 5, p.z - O.z, {
        sx: 3.4,
        sy: 9,
        sz: 2.4,
        ry: p.richtung,
      });
    }
    // Fluss
    const p = k.strecke.bei(flussMitte);
    const l = links(p);
    const f = new THREE.Vector3(Math.sin(p.richtung), 0, Math.cos(p.richtung)).multiplyScalar(17);
    const c = new THREE.Vector3(p.x - O.x, p.y - O.y - 6.2, p.z - O.z);
    const a = c.clone().addScaledVector(l, -340);
    const b = c.clone().addScaledVector(l, 340);
    const farbe = new THREE.Color("#2f5a6c");
    wasser.dreieck(a.clone().sub(f), b.clone().sub(f), a.clone().add(f), farbe);
    wasser.dreieck(a.clone().add(f), b.clone().sub(f), b.clone().add(f), farbe);
  }
  // Tunnel: Hügel über der Strecke, Röhre innen, Portale an den Enden
  if (tunnelHier) {
    const istAnfang = k.welt.besonderes(i - 1) !== "tunnel";
    const istEnde = k.welt.besonderes(i + 1) !== "tunnel";
    const profil = [-70, -50, -30, -15, -6, 0, 6, 15, 30, 50, 70];
    const hoehe = (d: number) =>
      6.5 + 16 * Math.pow(Math.cos((Math.PI / 2) * Math.min(1, Math.abs(d) / 70)), 1.3);
    const fels = new THREE.Color(k.jahreszeit === "winter" ? "#dfe5e6" : "#6f7a52");
    const tReihen: THREE.Vector3[][] = [];
    for (let s = s0; s <= s0 + ABSCHNITT + 0.01; s += SCHRITT) {
      const p = k.strecke.bei(s);
      const l = links(p);
      tReihen.push(
        profil.map(
          (d) =>
            new THREE.Vector3(
              p.x + l.x * d - O.x,
              p.y - O.y + (Math.abs(d) >= 70 ? -1 : hoehe(d)),
              p.z + l.z * d - O.z,
            ),
        ),
      );
    }
    for (let r = 0; r < tReihen.length - 1; r++)
      for (let q = 0; q < profil.length - 1; q++) {
        const a = tReihen[r]![q]!;
        const b = tReihen[r]![q + 1]!;
        const c = tReihen[r + 1]![q]!;
        const d = tReihen[r + 1]![q + 1]!;
        dinge.dreieck(a, c, b, fels);
        dinge.dreieck(b, c, d, fels);
      }
    // Röhre (innen dunkel)
    for (let s = s0; s < s0 + ABSCHNITT; s += 5) {
      const p = k.strecke.bei(s + 2.5);
      for (let w = 0; w <= 8; w++) {
        const a = (w / 8) * Math.PI;
        const l = links(p);
        const d = Math.cos(a) * 3.4;
        const h = Math.sin(a) * 3.4 + 1.6;
        tunnel.form(FORM.box, "#3a3633", p.x + l.x * d - O.x, p.y - O.y + h, p.z + l.z * d - O.z, {
          sx: 1.4,
          sy: 0.3,
          sz: 5.05,
          ry: p.richtung,
          rz: a - Math.PI / 2,
        });
      }
    }
    // Portale
    for (const [s, ja] of [
      [s0, istAnfang],
      [s0 + ABSCHNITT, istEnde],
    ] as const) {
      if (!ja) continue;
      const p = k.strecke.bei(s);
      const l = links(p);
      const x = p.x - O.x;
      const z = p.z - O.z;
      const y = p.y - O.y;
      const stein = "#7b766d";
      for (const d of [-1, 1])
        dinge.form(FORM.box, stein, x + l.x * d * 11, y + 6, z + l.z * d * 11, {
          sx: 15,
          sy: 14,
          sz: 1.2,
          ry: p.richtung,
        });
      dinge.form(FORM.box, stein, x, y + 10.5, z, { sx: 8, sy: 5, sz: 1.2, ry: p.richtung });
    }
  }

  const meshes: THREE.Mesh[] = [];
  const add = (b: Bauer, m: THREE.Material, schatten = true, uv = false) => {
    if (b.leer) return;
    const mesh = new THREE.Mesh(b.geometrie(uv ? { ursprung, massstab: 0.06 } : undefined), m);
    mesh.castShadow = schatten;
    mesh.receiveShadow = true;
    meshes.push(mesh);
    gruppe.add(mesh);
  };
  add(gelaende, k.material.boden);
  add(dinge, k.material.welt);
  add(wasser, k.material.wasser, false, true);
  add(lichter, k.material.lichter, false);
  add(tunnel, k.material.tunnel);
  return {
    gruppe,
    rotoren,
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      for (const r of rotoren)
        r.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
    },
  };
}

// --------------------------------------------------------------------------- Gras
const GRAS: Partial<Record<Jahreszeit, string>> = {
  fruehling: "#7fae58",
  sommer: "#6b9a44",
  herbst: "#9d9a52",
};
const GRAS_DICHTE: Record<Landschaft, number> = {
  wiese: 1,
  wald: 0.35,
  felder: 0.6,
  huegel: 0.8,
  see: 0.9,
  kueste: 0.5,
  dorf: 0.5,
};

/** Ein Halm: schmal, spitz zulaufend, unten dunkel, oben hell; wiegt nur oben */
const halm = (() => {
  const g = new THREE.BufferGeometry();
  const w = 0.06;
  const p = [-w, 0, 0, w, 0, 0, -w * 0.6, 0.5, 0, w * 0.6, 0.5, 0, 0, 1, 0];
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  // Normalen nach oben: Halme werden wie der Boden beleuchtet und wirken weich
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute([0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.2, 0, 1, 0.2, 0, 1, 0], 3),
  );
  const c = [0.72, 0.72, 0.72, 0.72, 0.72, 0.72, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1.1, 1.1, 1.0];
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute("wiegen", new THREE.Float32BufferAttribute([0, 0, 0.08, 0.08, 0.22], 1));
  g.setAttribute(
    "rm",
    new THREE.Float32BufferAttribute([0.9, 0, 0.9, 0, 0.85, 0, 0.85, 0, 0.8, 0], 2),
  );
  return g;
})();

/** Gras nahe der Strecke für Abschnitt i; null, wenn hier keins wächst (Winter, Dorfplatz …) */
export function baueGras(
  k: Kontext,
  i: number,
  anzahl: number,
  breite: number,
): THREE.InstancedMesh | null {
  const farbe = GRAS[k.jahreszeit];
  if (!farbe || anzahl <= 0) return null;
  const s0 = i * ABSCHNITT;
  const O = k.strecke.bei(s0);
  const art = k.welt.landschaft(i);
  const b = k.welt.besonderes(i);
  if (b === "tunnel") return null;
  const n = Math.round(anzahl * GRAS_DICHTE[art]);
  const mesh = new THREE.InstancedMesh(halm, k.material.gras, n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const sc = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const basis = new THREE.Color(farbe);
  const c = new THREE.Color();
  let z = 0;
  for (let j = 0; j < n; j++) {
    const s = s0 + hash(k.seed, i * 100000 + j, 201) * ABSCHNITT;
    const seite = hash(k.seed, i * 100000 + j, 202) < 0.5 ? -1 : 1;
    const d = seite * (3.6 + Math.pow(hash(k.seed, i * 100000 + j, 203), 1.4) * breite);
    if (b === "bruecke" && Math.abs(s - (s0 + 50)) < 30) continue;
    if (b === "bahnhof" && d > 0 && d < 7) continue;
    const p = k.strecke.bei(s);
    const y = gelaendeHoehe(k, s, d, p);
    if (y < p.y - 1.2) continue; // im Wasser oder am Ufer
    const l = links(p);
    pos.set(p.x + l.x * d - O.x, y - O.y - 0.05, p.z + l.z * d - O.z);
    const h = 0.3 + hash(k.seed, j, 204) * 0.5;
    e.set(
      (hash(k.seed, j, 205) - 0.5) * 0.5,
      hash(k.seed, j, 206) * Math.PI * 2,
      (hash(k.seed, j, 207) - 0.5) * 0.5,
    );
    q.setFromEuler(e);
    sc.set(1, h, 1);
    m.compose(pos, q, sc);
    mesh.setMatrixAt(z, m);
    c.copy(basis).offsetHSL(
      (hash(k.seed, j, 208) - 0.5) * 0.04,
      0,
      (hash(k.seed, j, 209) - 0.5) * 0.12,
    );
    mesh.setColorAt(z, c);
    z++;
  }
  mesh.count = z;
  mesh.position.set(O.x, O.y, O.z);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
