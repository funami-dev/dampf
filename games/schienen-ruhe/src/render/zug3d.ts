import * as THREE from "three";
import type { Ding } from "../logic/abteil.ts";
import { Bauer, FORM, faerben } from "./bauer.ts";

/**
 * Der Zug: Dampflok mit Führerstand, Tender mit Außensims und ein Salonwagen mit Holz-Innenraum.
 * Jedes Fahrzeug: Ursprung auf Schienenhöhe in der Mitte, +z = Fahrtrichtung, +x = links.
 */

export const LAENGE = { lok: 10, tender: 6, wagen: 12.4 };
/** Abstand der Fahrzeugmitten hinter der Lokmitte (Meter) */
export const VERSATZ = { lok: 0, tender: 8.6, wagen: 18.4 };

export interface Zug {
  lok: THREE.Group;
  tender: THREE.Group;
  wagen: THREE.Group;
  /** anklickbare Dinge */
  dinge: THREE.Object3D[];
  raeder: { rad: THREE.Object3D; r: number }[];
  stangen: { obj: THREE.Object3D; mitte: THREE.Vector3; r: number }[];
  /** Weltposition des Schornsteins (lokal in der Lok) */
  schornstein: THREE.Vector3;
  feuerLicht: THREE.PointLight;
  feuerMat: THREE.MeshBasicMaterial;
  ofenMat: THREE.MeshBasicMaterial;
  ofenLicht: THREE.PointLight;
  lampeLicht: THREE.PointLight;
  lampeMat: THREE.MeshBasicMaterial;
  innenLicht: THREE.PointLight;
  stirnMat: THREE.MeshBasicMaterial;
  glas: THREE.ShaderMaterial;
  scheibenL: THREE.Object3D;
  scheibenR: THREE.Object3D;
  platte: THREE.Object3D;
  pflanze: THREE.Object3D;
  deckeAn: THREE.Object3D;
  deckeAus: THREE.Object3D;
  tasse: THREE.Object3D;
  buchOffen: THREE.Object3D;
  buchZu: THREE.Object3D;
  pfeifenzug: THREE.Object3D;
  uhrZeiger: THREE.Object3D;
}

function tropfenTextur(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 256);
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) {
    const x = r() * 256;
    const y = r() * 256;
    const s = 1 + r() * 3.2;
    const grad = g.createRadialGradient(x - s * 0.3, y - s * 0.3, 0, x, y, s);
    grad.addColorStop(0, "rgba(255,255,255,0.85)");
    grad.addColorStop(0.6, "rgba(200,215,225,0.35)");
    grad.addColorStop(1, "rgba(200,215,225,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(x, y, s, s * 1.25, 0, 0, Math.PI * 2);
    g.fill();
    if (r() < 0.25) {
      g.strokeStyle = "rgba(220,230,236,0.25)";
      g.lineWidth = s * 0.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 4, y + 8 + r() * 20);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Wand in der Ebene mit rechteckigen Öffnungen (für Fenster). */
function wand(
  b: Bauer,
  farbe: THREE.ColorRepresentation,
  achse: "x" | "z",
  fest: number,
  von: number,
  bis: number,
  unten: number,
  oben: number,
  loecher: { a: number; b: number; u: number; o: number }[],
  dicke = 0.08,
) {
  const box = (a: number, bb: number, u: number, o: number) => {
    if (bb - a < 0.001 || o - u < 0.001) return;
    const m = (a + bb) / 2;
    const y = (u + o) / 2;
    if (achse === "x") b.form(FORM.box, farbe, fest, y, m, { sx: dicke, sy: o - u, sz: bb - a });
    else b.form(FORM.box, farbe, m, y, fest, { sx: bb - a, sy: o - u, sz: dicke });
  };
  const ls = [...loecher].sort((p, q) => p.a - q.a);
  let x = von;
  for (const l of ls) {
    box(x, l.a, unten, oben);
    box(l.a, l.b, unten, l.u);
    box(l.a, l.b, l.o, oben);
    x = l.b;
  }
  box(x, bis, unten, oben);
}

function rad(
  radius: number,
  breite: number,
  farbe: THREE.ColorRepresentation,
  mat: THREE.Material,
) {
  const b = new Bauer();
  b.form(FORM.zyl12, farbe, 0, 0, 0, { sx: radius, sy: breite, sz: radius, rz: Math.PI / 2 });
  b.form(FORM.zyl12, "#8a8780", 0, 0, 0, {
    sx: radius * 0.25,
    sy: breite * 1.3,
    sz: radius * 0.25,
    rz: Math.PI / 2,
  });
  // Speichen
  for (let i = 0; i < 4; i++)
    b.form(FORM.box, "#2a2a2a", 0, 0, 0, {
      sx: breite * 0.7,
      sy: radius * 1.8,
      sz: radius * 0.12,
      rx: (i * Math.PI) / 4,
    });
  return new THREE.Mesh(b.geometrie(), mat);
}

export function baueZug(mat: THREE.Material): Zug {
  const dinge: THREE.Object3D[] = [];
  const raeder: Zug["raeder"] = [];
  const stangen: Zug["stangen"] = [];
  const glas = glasMaterial(tropfenTextur());
  const feuerMat = new THREE.MeshBasicMaterial({ color: "#ff8a2a" });
  const ofenMat = new THREE.MeshBasicMaterial({ color: "#ff7a22" });
  const lampeMat = new THREE.MeshBasicMaterial({ color: "#ffe2a8" });
  const stirnMat = new THREE.MeshBasicMaterial({ color: "#fff2c8" });
  const ding = (o: THREE.Object3D, d: Ding) => {
    o.userData.ding = d;
    o.traverse((c) => (c.userData.ding = d));
    dinge.push(o);
    return o;
  };
  const mesh = (b: Bauer, m: THREE.Material = mat) => new THREE.Mesh(b.geometrie(), m);

  // ---------------------------------------------------------------- Lok
  const lok = new THREE.Group();
  {
    const b = new Bauer();
    const schwarz = "#24272a";
    const gruen = "#2d4136";
    const messing = "#b08d4a";
    b.form(FORM.box, schwarz, 0, 1.15, 0, { sx: 2.2, sy: 0.4, sz: 10 });
    b.form(FORM.box, "#3a3d40", 0, 1.4, 0.4, { sx: 2.9, sy: 0.08, sz: 9.2 });
    b.form(FORM.box, "#7d2c24", 0, 1.0, 5.05, { sx: 2.7, sy: 0.5, sz: 0.15 });
    // Kessel
    b.form(FORM.zyl12, gruen, 0, 2.3, 0.7, { sx: 0.85, sy: 5.8, sz: 0.85, rx: Math.PI / 2 });
    for (const z of [-1.3, 0.6, 2.4])
      b.form(FORM.zyl12, messing, 0, 2.3, z, { sx: 0.87, sy: 0.07, sz: 0.87, rx: Math.PI / 2 });
    b.form(FORM.zyl12, schwarz, 0, 2.3, 4.15, { sx: 0.9, sy: 1.0, sz: 0.9, rx: Math.PI / 2 });
    b.form(FORM.zyl12, "#1c1e20", 0, 2.3, 4.67, { sx: 0.8, sy: 0.06, sz: 0.8, rx: Math.PI / 2 });
    b.form(FORM.zyl, schwarz, 0, 3.55, 4.15, { sx: 0.26, sy: 0.9, sz: 0.26 });
    b.form(FORM.zyl, schwarz, 0, 4.0, 4.15, { sx: 0.34, sy: 0.12, sz: 0.34 });
    b.form(FORM.zyl, gruen, 0, 3.2, 1.5, { sx: 0.4, sy: 0.6, sz: 0.4 });
    b.form(FORM.kugel1, messing, 0, 3.5, 1.5, { sx: 0.4, sy: 0.2, sz: 0.4 });
    b.form(FORM.zyl, messing, 0, 3.25, -0.6, { sx: 0.18, sy: 0.4, sz: 0.18 });
    // Zylinder
    for (const x of [-1.05, 1.05])
      b.form(FORM.zyl12, schwarz, x, 1.65, 3.4, { sx: 0.38, sy: 1.4, sz: 0.38, rx: Math.PI / 2 });
    // Führerhaus
    const kabine = "#2b3d33";
    const holz = "#6a4a32";
    for (const x of [-1.3, 1.3])
      wand(b, kabine, "x", x, -5, -2.2, 1.44, 3.8, [
        { a: -4.85, b: -4.35, u: 1.44, o: 3.5 },
        { a: -3.9, b: -2.7, u: 2.55, o: 3.45 },
      ]);
    wand(b, kabine, "z", -2.2, -1.3, 1.3, 1.44, 3.8, [
      { a: -1.15, b: -0.55, u: 2.75, o: 3.45 },
      { a: 0.55, b: 1.15, u: 2.75, o: 3.45 },
    ]);
    b.form(FORM.box, kabine, 0, 3.88, -3.5, { sx: 2.9, sy: 0.1, sz: 3.4 });
    b.form(FORM.box, holz, 0, 1.46, -3.6, { sx: 2.5, sy: 0.05, sz: 2.8 });
    // Armaturen
    // ein Manometer seitlich, darunter Ventile
    b.form(FORM.zyl12, "#1c1e20", 0.75, 3.05, -2.28, {
      sx: 0.11,
      sy: 0.04,
      sz: 0.11,
      rx: Math.PI / 2,
    });
    b.form(FORM.zyl12, "#d7d2c4", 0.75, 3.05, -2.31, {
      sx: 0.085,
      sy: 0.02,
      sz: 0.085,
      rx: Math.PI / 2,
    });
    for (const x of [-0.7, -0.5])
      b.form(FORM.box, messing, x, 2.75, -2.3, { sx: 0.06, sy: 0.25, sz: 0.06 });
    b.form(FORM.box, "#3a3d40", -0.6, 2.62, -2.3, { sx: 0.4, sy: 0.05, sz: 0.06 });
    b.form(FORM.box, messing, 0.9, 2.4, -2.4, { sx: 0.06, sy: 0.6, sz: 0.06, rx: 0.4 });
    b.form(FORM.box, "#1c1e20", 0, 2.0, -2.27, { sx: 0.95, sy: 0.75, sz: 0.06 });
    // Stirnlampe
    b.form(FORM.box, schwarz, 0, 3.25, 4.75, { sx: 0.32, sy: 0.32, sz: 0.25 });
    lok.add(mesh(b));
    const stirn = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), stirnMat);
    stirn.position.set(0, 3.25, 4.9);
    lok.add(stirn);
    // Feuertür
    const tuer = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), feuerMat);
    tuer.position.set(0, 2.0, -2.31);
    tuer.rotation.y = Math.PI;
    lok.add(ding(tuer, "kohle"));
    const kohleHaufen = mesh(
      (() => {
        const k = new Bauer();
        k.form(FORM.kugel, "#1b1b1c", -0.2, 1.6, -4.7, { sx: 0.5, sy: 0.3, sz: 0.4 });
        k.form(FORM.box, "#5d4a36", 0.25, 1.75, -4.6, { sx: 0.12, sy: 0.04, sz: 0.9, rx: -0.5 });
        return k;
      })(),
    );
    lok.add(ding(kohleHaufen, "kohle"));
    // Pfeifenzug
    const zugB = new Bauer();
    zugB.form(FORM.zyl, "#d9c9a0", 0, -0.22, 0, { sx: 0.012, sy: 0.44, sz: 0.012 });
    zugB.form(FORM.kugel1, "#6a4a32", 0, -0.47, 0, { sx: 0.045, sy: 0.07, sz: 0.045 });
    const pfeifenzug = mesh(zugB);
    pfeifenzug.position.set(-0.35, 3.82, -2.6);
    lok.add(ding(pfeifenzug, "pfeife"));
    lok.userData.pfeifenzug = pfeifenzug;
    // Räder
    const radMat = mat;
    for (const [z, r] of [
      [3.9, 0.45],
      [2.2, 0.8],
      [0.4, 0.8],
      [-1.4, 0.8],
      [-4.0, 0.5],
    ] as const)
      for (const x of [-0.85, 0.85]) {
        const m = rad(r, 0.14, "#2a2c2e", radMat);
        m.position.set(x, r, z);
        lok.add(m);
        raeder.push({ rad: m, r });
      }
    for (const x of [-1.0, 1.0]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 3.8), mat);
      faerben(st, "#9a9890");
      lok.add(st);
      stangen.push({ obj: st, mitte: new THREE.Vector3(x, 0.8, 0.4), r: 0.32 });
    }
  }
  const feuerLicht = new THREE.PointLight("#ff8a3a", 2.5, 6, 1.6);
  feuerLicht.position.set(0, 2.0, -2.9);
  lok.add(feuerLicht);

  // ---------------------------------------------------------------- Tender mit Sims
  const tender = new THREE.Group();
  {
    const b = new Bauer();
    b.form(FORM.box, "#24272a", 0, 1.0, 0, { sx: 2.2, sy: 0.4, sz: 6 });
    b.form(FORM.box, "#2d4136", 0, 1.85, 0, { sx: 2.0, sy: 1.3, sz: 5.8 });
    b.form(FORM.box, "#b08d4a", 0, 2.35, 0, { sx: 2.03, sy: 0.05, sz: 5.83 });
    for (let i = 0; i < 9; i++)
      b.form(FORM.kugel, "#2b2b2d", -0.6 + (i % 3) * 0.6, 2.5, -2 + Math.floor(i / 3) * 1.6, {
        sx: 0.55,
        sy: 0.22,
        sz: 0.7,
        ry: i,
      });
    // Sims: Laufsteg außen links, verbindet Wagen und Lok
    b.form(FORM.box, "#4a4b48", 1.22, 1.4, 0, { sx: 0.5, sy: 0.06, sz: 7.6 });
    for (let z = -3.6; z <= 3.61; z += 0.9)
      b.form(FORM.zyl, "#2b2d2e", 1.45, 1.93, z, { sx: 0.025, sy: 1.05, sz: 0.025 });
    b.form(FORM.zyl, "#b08d4a", 1.45, 2.45, 0, { sx: 0.03, sy: 7.2, sz: 0.03, rx: Math.PI / 2 });
    b.form(FORM.zyl, "#2b2d2e", 1.45, 1.95, 0, { sx: 0.022, sy: 7.2, sz: 0.022, rx: Math.PI / 2 });
    b.form(FORM.zyl, "#b08d4a", 1.04, 2.2, 0, { sx: 0.025, sy: 5.4, sz: 0.025, rx: Math.PI / 2 });
    tender.add(mesh(b));
    for (const z of [-2, 0, 2])
      for (const x of [-0.85, 0.85]) {
        const m = rad(0.5, 0.14, "#2a2c2e", mat);
        m.position.set(x, 0.5, z);
        tender.add(m);
        raeder.push({ rad: m, r: 0.5 });
      }
  }

  // ---------------------------------------------------------------- Salonwagen
  const wagen = new THREE.Group();
  const innenLicht = new THREE.PointLight("#ffcf8a", 0, 9, 1.5);
  innenLicht.position.set(0, 3.3, 0.5);
  wagen.add(innenLicht);
  const lampeLicht = new THREE.PointLight("#ffc77a", 0, 5, 1.6);
  lampeLicht.position.set(1.1, 2.25, 1.3);
  wagen.add(lampeLicht);
  const ofenLicht = new THREE.PointLight("#ff8a3a", 1, 4, 1.8);
  ofenLicht.position.set(-0.8, 1.6, 3.8);
  wagen.add(ofenLicht);
  let scheibenL!: THREE.Object3D;
  let scheibenR!: THREE.Object3D;
  let platte!: THREE.Object3D;
  let pflanze!: THREE.Object3D;
  let deckeAn!: THREE.Object3D;
  let deckeAus!: THREE.Object3D;
  let tasse!: THREE.Object3D;
  let buchOffen!: THREE.Object3D;
  let buchZu!: THREE.Object3D;
  let uhrZeiger!: THREE.Object3D;
  {
    const b = new Bauer();
    const aussen = "#4f2621";
    const creme = "#d9cbb0";
    const holzDunkel = "#5b3b26";
    const holzHell = "#9a7350";
    // Untergestell, Boden
    b.form(FORM.box, "#24272a", 0, 0.85, -0.6, { sx: 2.4, sy: 0.35, sz: 12.4 });
    b.form(FORM.box, "#6b4a33", 0, 1.08, -0.6, { sx: 2.8, sy: 0.08, sz: 12.4 });
    // Teppich
    b.form(FORM.box, "#6e3530", 0, 1.13, 0.2, { sx: 1.6, sy: 0.02, sz: 8 });
    const fensterSeite = [
      { a: -3.4, b: -2.2, u: 1.85, o: 3.0 },
      { a: -1.55, b: -0.25, u: 1.85, o: 3.0 },
      { a: 0.25, b: 1.55, u: 1.85, o: 3.0 },
      { a: 2.2, b: 3.4, u: 1.85, o: 3.0 },
    ];
    for (const x of [-1.4, 1.4]) {
      // außen: Bordeaux mit Zierlinie; innen: Holzvertäfelung
      wand(b, aussen, "x", x * 1.0, -4.6, 5.0, 1.12, 3.6, fensterSeite, 0.06);
      wand(b, holzDunkel, "x", x * 0.955, -4.6, 5.0, 1.12, 1.85, [], 0.04);
      wand(b, holzHell, "x", x * 0.955, -4.6, 5.0, 1.85, 3.6, fensterSeite, 0.04);
      b.form(FORM.box, "#b08d4a", x * 1.02, 1.8, 0.2, { sx: 0.02, sy: 0.04, sz: 9.6 });
    }
    wand(b, aussen, "z", 5.0, -1.4, 1.4, 1.12, 3.6, [{ a: -0.8, b: 0.8, u: 1.8, o: 3.1 }]);
    wand(
      b,
      holzHell,
      "z",
      4.95,
      -1.36,
      1.36,
      1.12,
      3.6,
      [{ a: -0.8, b: 0.8, u: 1.8, o: 3.1 }],
      0.04,
    );
    wand(b, aussen, "z", -4.6, -1.4, 1.4, 1.12, 3.6, [{ a: -0.9, b: 0.9, u: 1.7, o: 3.1 }]);
    wand(
      b,
      holzHell,
      "z",
      -4.55,
      -1.36,
      1.36,
      1.12,
      3.6,
      [{ a: -0.9, b: 0.9, u: 1.7, o: 3.1 }],
      0.04,
    );
    // Decke und Dach
    b.form(FORM.box, creme, 0, 3.62, -0.6, { sx: 2.8, sy: 0.05, sz: 11.2 });
    b.form(FORM.halbzyl, "#3a3633", 0, 3.64, -0.6, {
      sx: 1.55,
      sy: 12.4,
      sz: 0.4,
      rx: Math.PI / 2,
    });
    // Plattform hinten mit Geländer
    b.form(FORM.box, "#5b4634", 0, 1.1, -5.4, { sx: 2.8, sy: 0.08, sz: 1.6 });
    for (const x of [-1.38, 1.38]) {
      b.form(FORM.zyl, "#b08d4a", x, 2.12, -5.4, { sx: 0.03, sy: 1.6, sz: 0.03, rx: Math.PI / 2 });
      for (const z of [-6.15, -5.4])
        b.form(FORM.zyl, "#2b2d2e", x, 1.62, z, { sx: 0.025, sy: 1.0, sz: 0.025 });
    }
    b.form(FORM.zyl, "#b08d4a", 0, 2.12, -6.18, { sx: 0.03, sy: 2.76, sz: 0.03, rz: Math.PI / 2 });
    b.form(FORM.zyl, "#2b2d2e", 0, 1.62, -6.18, {
      sx: 0.022,
      sy: 2.76,
      sz: 0.022,
      rz: Math.PI / 2,
    });
    for (let x = -1.2; x <= 1.21; x += 0.3)
      b.form(FORM.zyl, "#2b2d2e", x, 1.62, -6.18, { sx: 0.015, sy: 1.0, sz: 0.015 });
    // Übergang zum Sims vorne links
    b.form(FORM.box, "#4a4b48", 1.22, 1.4, 5.6, { sx: 0.5, sy: 0.06, sz: 1.2 });
    // Sitzbank links (Platz 3), Blick zum Fenster, davor ein Tisch
    b.form(FORM.box, "#6e3530", 0.4, 1.5, 0.9, { sx: 0.6, sy: 0.3, sz: 0.9 });
    b.form(FORM.box, "#6e3530", 0.05, 1.95, 0.9, { sx: 0.14, sy: 0.8, sz: 0.9 });
    b.form(FORM.box, holzDunkel, 1.05, 1.85, 0.9, { sx: 0.6, sy: 0.05, sz: 1.0 });
    b.form(FORM.zyl, holzDunkel, 1.05, 1.5, 0.9, { sx: 0.05, sy: 0.7, sz: 0.05 });
    // Sessel rechts (Platz 4), Rücken zur Mitte
    b.form(FORM.box, "#3f4f45", -0.6, 1.5, -0.9, { sx: 0.8, sy: 0.4, sz: 0.8 });
    b.form(FORM.box, "#3f4f45", -0.12, 2.0, -0.9, { sx: 0.16, sy: 0.9, sz: 0.8 });
    b.form(FORM.box, "#3f4f45", -0.55, 1.82, -0.45, { sx: 0.8, sy: 0.25, sz: 0.12 });
    b.form(FORM.box, "#3f4f45", -0.55, 1.82, -1.35, { sx: 0.8, sy: 0.25, sz: 0.12 });
    b.form(FORM.box, holzDunkel, -1.0, 1.55, -2.0, { sx: 0.5, sy: 0.85, sz: 0.5 });
    // Sideboard hinten mit Plattenspieler
    b.form(FORM.box, holzDunkel, -0.75, 1.55, -4.2, { sx: 1.1, sy: 0.85, sz: 0.55 });
    b.form(FORM.box, "#3b2a1e", -0.75, 2.02, -4.2, { sx: 0.6, sy: 0.1, sz: 0.45 });
    b.form(FORM.box, holzDunkel, 0.85, 1.9, -4.3, { sx: 0.6, sy: 1.6, sz: 0.4 });
    for (let i = 0; i < 12; i++)
      b.form(
        FORM.box,
        ["#6d3a2c", "#2f4a5a", "#7a6a3a", "#3f4f45"][i % 4]!,
        0.62 + (i % 6) * 0.08,
        2.3 + Math.floor(i / 6) * 0.42,
        -4.2,
        { sx: 0.06, sy: 0.32, sz: 0.25 },
      );
    // Ofen vorne rechts
    b.form(FORM.box, "#2a2a2b", -0.85, 1.6, 4.3, { sx: 0.65, sy: 0.95, sz: 0.6 });
    b.form(FORM.box, "#3a3a3b", -0.85, 2.1, 4.3, { sx: 0.72, sy: 0.06, sz: 0.66 });
    b.form(FORM.zyl, "#2a2a2b", -0.85, 2.9, 4.5, { sx: 0.09, sy: 1.5, sz: 0.09 });
    // Holzkorb
    b.form(FORM.box, "#6a4a32", -0.3, 1.3, 4.5, { sx: 0.4, sy: 0.3, sz: 0.35 });
    // Uhr
    b.form(FORM.zyl12, holzDunkel, 1.0, 3.2, 4.9, { sx: 0.2, sy: 0.05, sz: 0.2, rx: Math.PI / 2 });
    b.form(FORM.zyl12, "#efe8d8", 1.0, 3.2, 4.87, {
      sx: 0.17,
      sy: 0.02,
      sz: 0.17,
      rx: Math.PI / 2,
    });
    // Deckenlampen
    for (const z of [-2.5, 0.5, 3])
      b.form(FORM.kugel1, "#f2e2c0", 0, 3.5, z, { sx: 0.18, sy: 0.12, sz: 0.18 });
    // Kupplung vorne
    b.form(FORM.box, "#24272a", 0, 1.0, 5.6, { sx: 0.5, sy: 0.3, sz: 1.2 });
    wagen.add(mesh(b));
    for (const z of [-4.2, -2.8, 2.0, 3.4])
      for (const x of [-0.85, 0.85]) {
        const m = rad(0.48, 0.14, "#2a2c2e", mat);
        m.position.set(x, 0.48, z);
        wagen.add(m);
        raeder.push({ rad: m, r: 0.48 });
      }

    // Glas
    const scheibe = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
    for (const x of [-1.4, 1.4])
      for (const f of fensterSeite) {
        const g = new THREE.Mesh(scheibe(f.b - f.a, f.o - f.u), glas);
        g.position.set(x, (f.u + f.o) / 2, (f.a + f.b) / 2);
        g.rotation.y = Math.PI / 2;
        wagen.add(g);
        if (x > 0 && f.a === 0.25) scheibenL = ding(g, "fenster");
        if (x < 0 && f.a === -1.55) scheibenR = ding(g, "fenster");
      }
    for (const [z, w] of [
      [5.0, 1.6],
      [-4.6, 1.8],
    ] as const) {
      const g = new THREE.Mesh(scheibe(w, 1.3), glas);
      g.position.set(0, 2.45, z);
      wagen.add(g);
    }

    // Dinge
    const ofenTuer = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), ofenMat);
    ofenTuer.position.set(-0.85, 1.55, 3.99);
    ofenTuer.rotation.y = Math.PI;
    wagen.add(ding(ofenTuer, "ofen"));
    const holzB = new Bauer();
    for (let i = 0; i < 4; i++)
      holzB.form(FORM.zyl, "#8a6440", (i % 2) * 0.12 - 0.06, 0.08 + Math.floor(i / 2) * 0.1, 0, {
        sx: 0.05,
        sy: 0.32,
        sz: 0.05,
        rx: Math.PI / 2,
      });
    const holz = mesh(holzB);
    holz.position.set(-0.3, 1.42, 4.5);
    wagen.add(ding(holz, "ofen"));

    const kB = new Bauer();
    kB.form(FORM.kugel1, "#8c8a86", 0, 0.12, 0, { sx: 0.17, sy: 0.14, sz: 0.17 });
    kB.form(FORM.zyl, "#8c8a86", 0, 0.05, 0.18, { sx: 0.03, sy: 0.2, sz: 0.03, rx: 1.0 });
    kB.form(FORM.zyl, "#2a2a2b", 0, 0.3, 0, { sx: 0.1, sy: 0.03, sz: 0.1 });
    const kessel = mesh(kB);
    kessel.position.set(-0.85, 2.13, 4.25);
    wagen.add(ding(kessel, "tee"));
    const tB = new Bauer();
    tB.form(FORM.zyl, "#e9e3d6", 0, 0.05, 0, { sx: 0.045, sy: 0.1, sz: 0.045 });
    tB.form(FORM.zyl, "#7a4a2a", 0, 0.1, 0, { sx: 0.04, sy: 0.005, sz: 0.04 });
    tasse = mesh(tB);
    tasse.position.set(0.95, 1.88, 1.05);
    tasse.visible = false;
    wagen.add(ding(tasse, "tee"));

    const pB = new Bauer();
    pB.form(FORM.zyl, "#9a5a3a", 0, 0.15, 0, { sx: 0.14, sy: 0.3, sz: 0.14 });
    const pTopf = mesh(pB);
    pTopf.position.set(1.0, 1.12, 4.4);
    wagen.add(ding(pTopf, "pflanze"));
    const blB = new Bauer();
    for (let i = 0; i < 9; i++)
      blB.form(
        FORM.kegel,
        i % 2 ? "#4f7a45" : "#5f8a52",
        Math.cos(i * 2.4) * 0.1,
        0.35,
        Math.sin(i * 2.4) * 0.1,
        {
          sx: 0.06,
          sy: 0.55 + (i % 3) * 0.12,
          sz: 0.02,
          rz: Math.cos(i * 2.4) * 0.5,
          rx: Math.sin(i * 2.4) * 0.5,
        },
      );
    pflanze = mesh(blB);
    pflanze.position.set(1.0, 1.32, 4.4);
    wagen.add(ding(pflanze, "pflanze"));

    const lB = new Bauer();
    lB.form(FORM.zyl, "#b08d4a", 0, 0.02, 0, { sx: 0.08, sy: 0.04, sz: 0.08 });
    lB.form(FORM.zyl, "#b08d4a", 0, 0.2, 0, { sx: 0.015, sy: 0.36, sz: 0.015 });
    const lampe = mesh(lB);
    lampe.position.set(1.1, 1.88, 1.3);
    wagen.add(ding(lampe, "lampe"));
    const schirm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.14, 0.16, 10, 1, true),
      lampeMat,
    );
    schirm.position.set(1.1, 2.3, 1.3);
    wagen.add(ding(schirm, "lampe"));

    const bzB = new Bauer();
    bzB.form(FORM.box, "#4b3a5a", 0, 0.02, 0, { sx: 0.22, sy: 0.04, sz: 0.3 });
    buchZu = mesh(bzB);
    buchZu.position.set(0.95, 1.88, 0.6);
    wagen.add(ding(buchZu, "buch"));
    const boB = new Bauer();
    boB.form(FORM.box, "#efe8d8", -0.11, 0.01, 0, { sx: 0.21, sy: 0.02, sz: 0.3, rz: 0.08 });
    boB.form(FORM.box, "#efe8d8", 0.11, 0.01, 0, { sx: 0.21, sy: 0.02, sz: 0.3, rz: -0.08 });
    buchOffen = mesh(boB);
    buchOffen.position.set(0.95, 1.88, 0.6);
    buchOffen.rotation.y = Math.PI / 2;
    buchOffen.visible = false;
    wagen.add(ding(buchOffen, "buch"));

    const dB = new Bauer();
    dB.form(FORM.box, "#8a6d4a", 0, 0, 0, { sx: 0.7, sy: 0.06, sz: 0.6 });
    for (let i = -2; i <= 2; i++)
      dB.form(FORM.box, "#6f3d34", i * 0.14, 0.035, 0, { sx: 0.03, sy: 0.005, sz: 0.6 });
    deckeAn = mesh(dB);
    deckeAn.position.set(-0.75, 1.78, -0.9);
    deckeAn.rotation.z = 0.3;
    deckeAn.visible = false;
    wagen.add(ding(deckeAn, "decke"));
    const dzB = new Bauer();
    dzB.form(FORM.box, "#8a6d4a", 0, 0.08, 0, { sx: 0.35, sy: 0.16, sz: 0.3 });
    dzB.form(FORM.box, "#6f3d34", 0, 0.161, 0, { sx: 0.35, sy: 0.005, sz: 0.04 });
    deckeAus = mesh(dzB);
    deckeAus.position.set(-1.0, 1.98, -2.0);
    wagen.add(ding(deckeAus, "decke"));

    const plB = new Bauer();
    plB.form(FORM.zyl12, "#151515", 0, 0, 0, { sx: 0.17, sy: 0.01, sz: 0.17 });
    plB.form(FORM.zyl12, "#9a3a2a", 0, 0.006, 0, { sx: 0.05, sy: 0.01, sz: 0.05 });
    plB.form(FORM.box, "#cfcfcf", 0.12, 0.012, 0, { sx: 0.012, sy: 0.006, sz: 0.012 });
    platte = mesh(plB);
    platte.position.set(-0.85, 2.09, -4.2);
    wagen.add(ding(platte, "platte"));
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.24), mat);
    faerben(arm, "#cfcfcf");
    arm.position.set(-0.6, 2.11, -4.15);
    arm.rotation.y = 0.3;
    wagen.add(ding(arm, "platte"));
    const zeiger = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.005), mat);
    faerben(zeiger, "#222222");
    zeiger.geometry.translate(0, 0.055, 0);
    zeiger.position.set(1.0, 3.2, 4.85);
    wagen.add(zeiger);
    uhrZeiger = zeiger;
  }

  return {
    lok,
    tender,
    wagen,
    dinge,
    raeder,
    stangen,
    schornstein: new THREE.Vector3(0, 4.1, 4.15),
    feuerLicht,
    feuerMat,
    ofenMat,
    ofenLicht,
    lampeLicht,
    lampeMat,
    innenLicht,
    stirnMat,
    glas,
    scheibenL,
    scheibenR,
    platte,
    pflanze,
    deckeAn,
    deckeAus,
    tasse,
    buchOffen,
    buchZu,
    pfeifenzug: lok.userData.pfeifenzug as THREE.Object3D,
    uhrZeiger,
  };
}

/**
 * Fensterglas: fast klar, bei Regen sitzen Tropfen auf der Scheibe und einzelne Tropfen laufen
 * in Spalten verschieden schnell herab. uMenge 0..1, uZeit in Sekunden.
 */
function glasMaterial(tropfen: THREE.Texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTropfen: { value: tropfen },
      uMenge: { value: 0 },
      uZeit: { value: 0 },
      uLicht: { value: 1 },
    },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D uTropfen; uniform float uMenge; uniform float uZeit; uniform float uLicht; varying vec2 vP;
      float h(float n){ return fract(sin(n * 91.7) * 43758.5453); }
      void main(){
        vec2 uv = vP * 0.9;
        float sitzen = texture2D(uTropfen, uv).a;
        float spalte = floor(uv.x * 9.0);
        float tempo = 0.04 + h(spalte) * 0.16;
        float laufen = texture2D(uTropfen, vec2(uv.x + 0.37, uv.y * 0.6 + uZeit * tempo + h(spalte + 3.0))).a;
        laufen *= step(0.55, h(spalte + 7.0));
        float t = clamp((sitzen * 0.9 + laufen) * uMenge, 0.0, 1.0);
        vec3 farbe = mix(vec3(0.55, 0.62, 0.66), vec3(0.9, 0.93, 0.95), t) * mix(0.15, 0.9, uLicht);
        gl_FragColor = vec4(farbe, 0.03 + t * 0.3);
        #include <colorspace_fragment>
      }`,
  });
}
