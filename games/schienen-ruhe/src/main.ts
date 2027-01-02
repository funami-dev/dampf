import * as THREE from "three";
import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import "./style.css";
import { Strecke, TEMPO } from "./logic/strecke.ts";
import { ABSCHNITT, HINTEN, Welt, abgleich, fenster } from "./logic/welt.ts";
import {
  Himmel,
  JAHRESZEITEN,
  WETTER,
  sonnenhoehe,
  tageslicht,
  type Einstellung,
  type Jahreszeit,
  type Wetter,
} from "./logic/himmel.ts";
import { ORTE, PLAETZE, begrenzen, weg, type Ort } from "./logic/plaetze.ts";
import {
  DING_NAME,
  LOK_DINGE,
  SALON_DINGE,
  benutzen,
  neuesAbteil,
  schritt as abteilSchritt,
  type Ding,
} from "./logic/abteil.ts";
import { baueAbschnitt, baueGras, type Abschnitt3D, type Kontext } from "./render/landschaft3d.ts";
import { baueZug, VERSATZ, LAENGE } from "./render/zug3d.ts";
import { Dampf, Himmel3D } from "./render/himmel3d.ts";
import { bodenTextur, weltMaterial } from "./render/bauer.ts";
import { Grafik, type Wahl } from "./render/grafik.ts";
import { Klang } from "./audio.ts";
import { debugEnabled } from "./debug.ts";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
const START_S = 220;

// --------------------------------------------------------------------------- Bühne
const stage = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
stage.style.background = "#1c2636";
const mobil = matchMedia("(pointer: coarse)").matches;
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  stencil: false,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobil ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
Object.assign(renderer.domElement.style, {
  position: "absolute",
  inset: "0",
  width: "100%",
  height: "100%",
  touchAction: "none",
});
stage.append(renderer.domElement);
const scene = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(62, 1, 0.08, 1200);

const uniforms = { uWind: { value: 0.2 }, uZeit: { value: 0 } };
const weltMat = weltMaterial(uniforms);
const lichterMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: "#555" });
const wellen = wellenTextur();
const wasserMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.06,
  metalness: 0,
  normalMap: wellen,
  normalScale: new THREE.Vector2(0.35, 0.35),
  transparent: true,
  opacity: 0.93,
});
const material: Kontext["material"] = {
  welt: weltMat,
  boden: weltMaterial(uniforms, { boden: bodenTextur() }),
  gras: weltMaterial(uniforms, { gras: true }),
  wasser: wasserMat,
  lichter: lichterMat,
  tunnel: new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.9,
  }),
};

/** Wellen als Normal-Textur aus überlagerten Sinuswellen (kachelbar) */
function wellenTextur() {
  const n = 128;
  const h = (x: number, y: number) => {
    const u = (x / n) * Math.PI * 2;
    const v = (y / n) * Math.PI * 2;
    return (
      Math.sin(u * 3 + v * 2) * 0.5 +
      Math.sin(u * 7 - v * 5) * 0.25 +
      Math.sin(-u * 11 + v * 13) * 0.12
    );
  };
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = h(x + 1, y) - h(x - 1, y);
      const dy = h(x, y + 1) - h(x, y - 1);
      const v = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize();
      const i = (y * n + x) * 4;
      d[i] = (v.x * 0.5 + 0.5) * 255;
      d[i + 1] = (v.y * 0.5 + 0.5) * 255;
      d[i + 2] = (v.z * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const strecke = new Strecke(seed);
const welt = new Welt(seed);
const himmel = new Himmel(seed);
const himmel3d = new Himmel3D(scene);
const dampf = new Dampf(scene);
const zug = baueZug(weltMat);
scene.add(zug.lok, zug.tender, zug.wagen);
for (const f of [zug.lok, zug.tender, zug.wagen])
  f.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial)) {
      o.castShadow = o.material === weltMat;
      o.receiveShadow = true;
    }
  });
const klang = new Klang();
const grafikWahl = (params.get("grafik") as Wahl | null) ?? "auto";
const grafik = new Grafik(renderer, scene, kamera, himmel3d, mobil, grafikWahl);
grafik.beiWechsel = () => {
  for (const m of [weltMat, material.boden, material.gras, wasserMat, material.tunnel])
    m.needsUpdate = true;
};
const gras = new Map<number, { mesh: THREE.InstancedMesh | null; key: string }>();

// --------------------------------------------------------------------------- Zustand
let screen: "start" | "fahrt" | "menu" = "start";
let t = 0;
let s = START_S;
const einstellung: Einstellung = { stunde: null, wetter: null, jahreszeit: null };
const abteil = neuesAbteil();
let platz: Ort = 1;
let gier = 0;
let neigung = -0.05;
const plan: Ort[] = [];
let wechsel: { von: Ort; nach: Ort; start: number; gier0: number; neig0: number } | null = null;
const WECHSEL_S = 1.5;
let nurSchauen = false;
const abschnitte = new Map<number, Abschnitt3D & { jz: Jahreszeit }>();
let letzterStoss = Math.floor(s / 15);
let naechsterTakt = 0;
let takt = 0;
let blitz = 0;
let naechsterBlitz = 20;
let gepfiffenBei = -1;
let foto: { von: THREE.Vector3; nach: THREE.Vector3; lokal: boolean } | null = null;

// --------------------------------------------------------------------------- Oberfläche
const WETTER_NAME: Record<Wetter, string> = {
  sonnig: "Sonnig",
  bewoelkt: "Bewölkt",
  nebel: "Nebel",
  niesel: "Niesel",
  regen: "Regen",
  sturm: "Sturm",
  schnee: "Schnee",
  gewitter: "Gewitter",
};
const JZ_NAME: Record<Jahreszeit, string> = {
  fruehling: "Frühling",
  sommer: "Sommer",
  herbst: "Herbst",
  winter: "Winter",
};
const LAND_NAME = {
  wiese: "Wiesen",
  wald: "Wald",
  felder: "Felder",
  huegel: "Hügel",
  see: "See",
  kueste: "Küste",
  dorf: "Dorf",
};

const layer = document.createElement("div");
layer.className = "sr-layer";
stage.append(layer);
const ortName = (o: Ort) => PLAETZE[o].name;
layer.innerHTML = `
  <div class="sr-info" data-h="info" aria-live="off"></div>
  <div class="sr-buch" data-h="buch" role="note" hidden></div>
  <div class="sr-unten" data-h="unten">
    <div class="sr-dinge" role="group" aria-label="Dinge" data-h="dinge"></div>
    <div class="sr-leiste">
      <div class="sr-orte" role="group" aria-label="Plätze">
        ${ORTE.map((o) => `<button type="button" class="sr-ort" data-ort="${o}" title="Taste ${o}"><span>${o}</span> ${ortName(o)}</button>`).join("")}
      </div>
      <button type="button" class="sr-knopf" data-b="schauen" title="Taste H">Nur schauen</button>
      <button type="button" class="sr-knopf" data-b="menu" aria-label="Einstellungen" title="Esc">⚙</button>
    </div>
  </div>
  <div class="sr-start" data-h="start">
    <div class="sr-karte">
      <h1>Schienen-Ruhe</h1>
      <p>Eine ruhige Fahrt mit der Dampflok, ohne Ziel und ohne Eile. Schau aus dem Fenster, koch dir einen Tee oder geh über den Sims nach vorn zur Lok.</p>
      <p class="sr-klein">Mit Kopfhörern am schönsten.</p>
      <button type="button" class="sr-gross" data-b="einsteigen">Einsteigen</button>
      <p class="sr-klein">Ziehen oder Pfeiltasten: umschauen · 1–7: Platz · E: benutzen · H: nur schauen</p>
    </div>
  </div>
  <div class="sr-menu" data-h="menu" role="dialog" aria-label="Einstellungen" hidden>
    <div class="sr-karte">
      <h2>Einstellungen</h2>
      <label>Fahrt <input type="range" min="0" max="1" step="0.05" data-v="fahrt"></label>
      <label>Natur <input type="range" min="0" max="1" step="0.05" data-v="natur"></label>
      <label>Musik <input type="range" min="0" max="1" step="0.05" data-v="musik"></label>
      <label class="sr-zeile"><input type="checkbox" data-v="stumm"> Stumm</label>
      <label>Tageszeit <select data-e="stunde">
        <option value="">Zufällig</option><option value="7">Morgen</option><option value="12.5">Mittag</option>
        <option value="18.5">Abend</option><option value="23">Nacht</option></select></label>
      <label>Wetter <select data-e="wetter"><option value="">Zufällig</option>
        ${WETTER.map((w) => `<option value="${w}">${WETTER_NAME[w]}</option>`).join("")}</select></label>
      <label>Grafik <select data-g="stufe">
        <option value="auto">Automatisch</option><option value="einfach">Einfach</option>
        <option value="mittel">Mittel</option><option value="hoch">Hoch</option></select></label>
      <label class="sr-zeile"><input type="checkbox" data-g="fokus"> Filmischer Fokus</label>
      <label>Jahreszeit <select data-e="jahreszeit"><option value="">Zufällig</option>
        ${JAHRESZEITEN.map((j) => `<option value="${j}">${JZ_NAME[j]}</option>`).join("")}</select></label>
      <button type="button" class="sr-gross" data-b="weiter">Weiter</button>
    </div>
  </div>`;
const q = <T extends HTMLElement>(sel: string) => layer.querySelector<T>(sel)!;
const infoEl = q('[data-h="info"]');
const buchEl = q('[data-h="buch"]');
const dingeEl = q('[data-h="dinge"]');
const untenEl = q('[data-h="unten"]');
const startEl = q('[data-h="start"]');
const menuEl = q('[data-h="menu"]');

function dingeDa(): readonly Ding[] {
  if (wechsel || plan.length) return [];
  if (platz === 7) return LOK_DINGE;
  if (PLAETZE[platz].fahrzeug === "wagen" && !PLAETZE[platz].draussen) return SALON_DINGE;
  return [];
}
let dingeZuletzt = "";
function dingeZeigen() {
  const d = dingeDa();
  const key =
    d.join(",") + abteil.lampe + abteil.fenster + abteil.decke + abteil.platte + !!abteil.buch;
  if (key === dingeZuletzt) return;
  dingeZuletzt = key;
  const an = (x: Ding) =>
    (x === "lampe" && abteil.lampe) ||
    (x === "fenster" && abteil.fenster) ||
    (x === "decke" && abteil.decke) ||
    (x === "platte" && abteil.platte) ||
    (x === "buch" && !!abteil.buch);
  dingeEl.innerHTML = d
    .map(
      (x) =>
        `<button type="button" class="sr-ding${an(x) ? " an" : ""}" data-ding="${x}" aria-pressed="${an(x)}">${DING_NAME[x]}</button>`,
    )
    .join("");
}

function ortKnoepfe() {
  for (const b of layer.querySelectorAll<HTMLButtonElement>("[data-ort]")) {
    const o = Number(b.dataset.ort) as Ort;
    const ziel = plan.at(-1) ?? (wechsel ? wechsel.nach : platz);
    b.classList.toggle("an", o === ziel);
    b.setAttribute("aria-pressed", String(o === ziel));
  }
}

function gehe(o: Ort) {
  const von = plan.at(-1) ?? (wechsel ? wechsel.nach : platz);
  for (const x of weg(von, o)) plan.push(x);
  ortKnoepfe();
}

function umgebung() {
  const i = Math.floor(s / ABSCHNITT);
  return {
    t,
    landschaft: welt.landschaft(i),
    wetter: himmel.wetter(t, einstellung).jetzt,
    jahreszeit: himmel.jahreszeit(t, einstellung),
    stunde: himmel.stunde(t, einstellung),
  };
}

function benutze(d: Ding) {
  benutzen(abteil, d, umgebung());
  switch (d) {
    case "tee":
      klang.klick(0.2);
      break;
    case "ofen":
    case "kohle":
      klang.nachlegen();
      break;
    case "pflanze":
      klang.giessen();
      break;
    case "buch":
      klang.seite();
      break;
    case "pfeife":
      klang.pfeife(0.3);
      break;
    default:
      klang.klick();
  }
  buchEl.hidden = !abteil.buch;
  buchEl.textContent = abteil.buch ?? "";
  dingeZuletzt = "";
  dingeZeigen();
}

function menuOeffnen(auf: boolean) {
  if (screen === "start") return;
  screen = auf ? "menu" : "fahrt";
  menuEl.hidden = !auf;
  if (auf) {
    for (const k of ["fahrt", "natur", "musik"] as const)
      q<HTMLInputElement>(`[data-v="${k}"]`).value = String(klang.vol[k]);
    q<HTMLInputElement>('[data-v="stumm"]').checked = klang.vol.stumm;
    q<HTMLSelectElement>('[data-g="stufe"]').value = grafik.wahl;
    q<HTMLInputElement>('[data-g="fokus"]').checked = grafik.fokus;
    q<HTMLButtonElement>('[data-b="weiter"]').focus();
  }
}
function schauen(an: boolean) {
  nurSchauen = an;
  untenEl.hidden = an;
  infoEl.hidden = an;
  if (an) buchEl.hidden = true;
  else buchEl.hidden = !abteil.buch;
}

function einsteigen() {
  klang.start();
  screen = "fahrt";
  startEl.hidden = true;
}

layer.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!el) return;
  if (el.dataset.ort) gehe(Number(el.dataset.ort) as Ort);
  else if (el.dataset.ding) benutze(el.dataset.ding as Ding);
  else if (el.dataset.b === "einsteigen") einsteigen();
  else if (el.dataset.b === "menu") menuOeffnen(true);
  else if (el.dataset.b === "weiter") menuOeffnen(false);
  else if (el.dataset.b === "schauen") schauen(true);
});
menuEl.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement | HTMLSelectElement;
  if (el.dataset.v) {
    const v = { ...klang.vol };
    if (el.dataset.v === "stumm") v.stumm = (el as HTMLInputElement).checked;
    else v[el.dataset.v as "fahrt" | "natur" | "musik"] = Number(el.value);
    klang.setzeLautstaerke(v);
  }
  if (el.dataset.e === "stunde") einstellung.stunde = el.value ? Number(el.value) : null;
  if (el.dataset.e === "wetter") einstellung.wetter = (el.value || null) as Wetter | null;
  if (el.dataset.g === "stufe") grafik.setzeWahl(el.value as Wahl);
  if (el.dataset.g === "fokus") grafik.setzeFokus((el as HTMLInputElement).checked);
  if (el.dataset.e === "jahreszeit")
    einstellung.jahreszeit = (el.value || null) as Jahreszeit | null;
});

// Umschauen: Ziehen, Wischen, Pfeiltasten
let ziehen: { x: number; y: number; weit: number } | null = null;
renderer.domElement.addEventListener("pointerdown", (e) => {
  ziehen = { x: e.clientX, y: e.clientY, weit: 0 };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  if (!ziehen) return;
  const dx = e.clientX - ziehen.x;
  const dy = e.clientY - ziehen.y;
  ziehen.x = e.clientX;
  ziehen.y = e.clientY;
  ziehen.weit += Math.abs(dx) + Math.abs(dy);
  const k = 0.0045 * (60 / kamera.fov);
  gier += dx * k;
  neigung += dy * k;
  [gier, neigung] = begrenzen(PLAETZE[platz], gier, neigung);
});
renderer.domElement.addEventListener("pointerup", (e) => {
  const klick = ziehen && ziehen.weit < 8;
  ziehen = null;
  if (!klick || screen !== "fahrt") return;
  const r = renderer.domElement.getBoundingClientRect();
  const d = treffer(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    -((e.clientY - r.top) / r.height) * 2 + 1,
  );
  if (d) benutze(d);
  else if (nurSchauen) schauen(false);
});
const tasten = new Set<string>();
window.addEventListener("keydown", (e) => {
  if (screen === "start") {
    if (e.key === "Enter" || e.key === " ") einsteigen();
    return;
  }
  if (e.key === "Escape") {
    menuOeffnen(screen !== "menu");
    e.preventDefault();
    return;
  }
  if (screen !== "fahrt") return;
  if ((e.target as HTMLElement).closest("input,select")) return;
  if (/^[1-7]$/.test(e.key)) gehe(Number(e.key) as Ort);
  else if (e.key === "h" || e.key === "H") schauen(!nurSchauen);
  else if (e.key === "e" || e.key === "E") {
    const d = treffer(0, 0) ?? dingeDa()[0];
    if (d) benutze(d);
  } else if (e.key.startsWith("Arrow")) {
    tasten.add(e.key);
    e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => tasten.delete(e.key));
const fokus = (an: boolean) => klang.daempfen(!an);
window.addEventListener("blur", () => fokus(false));
window.addEventListener("focus", () => fokus(true));
document.addEventListener("visibilitychange", () => fokus(!document.hidden));

const ray = new THREE.Raycaster();
const fokusRay = new THREE.Raycaster();
const zugTeile = [zug.lok, zug.tender, zug.wagen];
/** Abstand zu dem, was in der Bildmitte liegt: naher Zugteil oder die Landschaft */
function fokusZiel(): number {
  if (!grafik.fokus) return 30;
  fokusRay.setFromCamera(new THREE.Vector2(0, 0), kamera);
  fokusRay.far = 14;
  const hit = fokusRay
    .intersectObjects(zugTeile, true)
    .find(
      (h) =>
        !(h.object as THREE.Mesh).material ||
        !((h.object as THREE.Mesh).material as THREE.Material).transparent,
    );
  return hit ? Math.max(0.4, hit.distance) : 60;
}
function treffer(x: number, y: number): Ding | null {
  const da = dingeDa();
  if (!da.length) return null;
  ray.setFromCamera(new THREE.Vector2(x, y), kamera);
  ray.far = 4;
  const hit = ray.intersectObjects(
    zug.dinge.filter((o) => o.visible),
    true,
  )[0];
  const d = hit?.object.userData.ding as Ding | undefined;
  return d && da.includes(d) ? d : null;
}

// --------------------------------------------------------------------------- Welt
const kontext = (): Kontext => ({
  seed,
  strecke,
  welt,
  jahreszeit: himmel.jahreszeit(t, einstellung),
  material,
});

function abschnitteAbgleichen(max: number) {
  const { neu, weg: alt } = abgleich(new Set(abschnitte.keys()), s);
  for (const i of alt) {
    const a = abschnitte.get(i)!;
    scene.remove(a.gruppe);
    a.dispose();
    abschnitte.delete(i);
  }
  // die nächsten zuerst
  neu.sort((a, b) => Math.abs(a * ABSCHNITT - s) - Math.abs(b * ABSCHNITT - s));
  let n = 0;
  for (const i of neu) {
    if (n++ >= max) break;
    const k = kontext();
    const a = baueAbschnitt(k, i);
    scene.add(a.gruppe);
    abschnitte.set(i, { ...a, jz: k.jahreszeit });
  }
  // Jahreszeit gewechselt: entfernte Abschnitte zuerst neu bauen
  if (n === 0) {
    const jz = himmel.jahreszeit(t, einstellung);
    const alt2 = [...abschnitte.entries()]
      .filter(([, a]) => a.jz !== jz)
      .sort((a, b) => Math.abs(b[0] * ABSCHNITT - s) - Math.abs(a[0] * ABSCHNITT - s))[0];
    if (alt2) {
      const [i, a] = alt2;
      scene.remove(a.gruppe);
      a.dispose();
      const k = kontext();
      const b = baueAbschnitt(k, i);
      scene.add(b.gruppe);
      abschnitte.set(i, { ...b, jz: k.jahreszeit });
    }
  }
  strecke.verwerfen(s - HINTEN - 400);
}

/** Gras nur in der Nähe des Zuges (Anzahl und Reichweite je Grafikstufe) */
function grasAbgleichen() {
  const g = grafik.werte.gras;
  const mitte = Math.floor((s - VERSATZ.wagen) / ABSCHNITT);
  const jz = himmel.jahreszeit(t, einstellung);
  const key = `${g.anzahl}-${g.breite}-${jz}`;
  for (const [i, e] of gras)
    if (e.key !== key || i < mitte - g.hinten || i > mitte + g.vorne) {
      if (e.mesh) {
        scene.remove(e.mesh);
        e.mesh.dispose();
      }
      gras.delete(i);
    }
  if (!g.anzahl) return;
  for (let i = Math.max(0, mitte - g.hinten); i <= mitte + g.vorne; i++) {
    if (gras.has(i)) continue;
    const mesh = baueGras(kontext(), i, g.anzahl, g.breite);
    if (mesh) scene.add(mesh);
    gras.set(i, { mesh, key });
    return; // höchstens einer pro Bild
  }
}

function setzeFahrzeug(g: THREE.Object3D, mitte: number, laenge: number) {
  const a = strecke.bei(mitte + laenge / 2 - 1);
  const b = strecke.bei(mitte - laenge / 2 + 1);
  const m = strecke.bei(mitte);
  g.position.set(m.x, m.y, m.z);
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const dy = a.y - b.y;
  g.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, "YXZ");
  // leichtes Wiegen
  g.rotation.z = Math.sin(t * 1.3 + mitte) * 0.004 + m.kruemmung * 6;
}

function fahrzeugVon(o: Ort) {
  const f = PLAETZE[o].fahrzeug;
  return f === "lok" ? zug.lok : f === "tender" ? zug.tender : zug.wagen;
}
function blickQuat(o: Ort, g: number, n: number) {
  const p = PLAETZE[o];
  const local = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(n, p.blick + Math.PI + g, 0, "YXZ"),
  );
  return fahrzeugVon(o).getWorldQuaternion(new THREE.Quaternion()).multiply(local);
}
function augen(o: Ort) {
  const p = PLAETZE[o];
  const v = new THREE.Vector3(...p.pos);
  // sanftes Schaukeln
  v.y += Math.sin(t * 2.1) * 0.006;
  return fahrzeugVon(o).localToWorld(v);
}

function uhr(h: number) {
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function resize() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.fov = w < h ? 75 : 62;
  kamera.updateProjectionMatrix();
  grafik.groesse();
}
new ResizeObserver(resize).observe(stage);
resize();

// --------------------------------------------------------------------------- Schleife
abschnitteAbgleichen(99);
let vorher = performance.now();
let fps = 60;
function frame(jetzt: number) {
  const dt = Math.min(0.1, (jetzt - vorher) / 1000);
  vorher = jetzt;
  fps = fps * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
  if (screen !== "start") {
    t += dt;
    s += TEMPO * dt;
  }
  uniforms.uZeit.value += dt;
  abteilSchritt(abteil, t, dt);
  abschnitteAbgleichen(2);
  grasAbgleichen();

  // Zug setzen
  setzeFahrzeug(zug.lok, s, LAENGE.lok);
  setzeFahrzeug(zug.tender, s - VERSATZ.tender, LAENGE.tender);
  setzeFahrzeug(zug.wagen, s - VERSATZ.wagen, LAENGE.wagen);
  for (const r of zug.raeder) r.rad.rotation.x = s / r.r;
  for (const st of zug.stangen) {
    const w = s / 0.8;
    st.obj.position.set(
      st.mitte.x,
      st.mitte.y + Math.sin(w) * st.r,
      st.mitte.z + Math.cos(w) * st.r,
    );
  }
  zug.uhrZeiger.rotation.z = -((himmel.stunde(t, einstellung) % 12) / 12) * Math.PI * 2;
  zug.platte.rotation.y += abteil.platte ? dt * 3.5 : 0;

  // Himmel und Wetter
  const stunde = himmel.stunde(t, einstellung);
  const jz = himmel.jahreszeit(t, einstellung);
  const ww = himmel.werte(t, einstellung);
  const sonne = sonnenhoehe(stunde, jz);
  const licht = tageslicht(stunde, jz);
  const iHier = Math.floor(s / ABSCHNITT);
  const imTunnel =
    welt.imTunnel(Math.floor((s - 4) / ABSCHNITT)) &&
    welt.imTunnel(Math.floor((s - VERSATZ.wagen) / ABSCHNITT));
  const tunnelNah =
    welt.imTunnel(Math.floor((s - VERSATZ.wagen) / ABSCHNITT)) || welt.imTunnel(iHier);
  if (ww.donner > 0.3 && t > naechsterBlitz) {
    naechsterBlitz = t + 15 + Math.random() * 25;
    blitz = 1;
  }
  blitz = Math.max(0, blitz - dt * 0.9);
  const lok = strecke.bei(s);
  himmel3d.aktualisieren(
    {
      sonne,
      azimut: ((stunde - 12) / 12) * Math.PI + 0.6,
      licht,
      wolken: ww.wolken,
      nebel: ww.nebel,
      regen: ww.regen,
      schnee: ww.schnee,
      wind: ww.wind,
      blitz: blitz * ww.donner * 0.6,
      imTunnel,
    },
    kamera.position,
    lok.richtung,
    dt,
    t,
  );
  scene.background = null;
  uniforms.uWind.value = ww.wind;
  const nacht = 1 - licht;
  // Lichter leuchten nachts heller als weiß (HDR), damit sie weich überstrahlen (Bloom)
  lichterMat.color
    .set("#3a4048")
    .lerp(new THREE.Color("#ffd58a").multiplyScalar(3), Math.min(1, nacht * 1.4));
  zug.stirnMat.color.set("#c9c2a8").lerp(new THREE.Color("#fff3c4").multiplyScalar(6), nacht);
  grafik.tunnel(imTunnel);

  // Innenraum
  const innen = nacht > 0.35 || tunnelNah;
  zug.innenLicht.intensity +=
    ((innen ? 2.2 : licht * 0.9) - zug.innenLicht.intensity) * Math.min(1, dt * 3);
  zug.lampeLicht.intensity = abteil.lampe ? 1.4 : 0;
  zug.lampeMat.color
    .set(abteil.lampe ? "#ffe2a8" : "#a8987a")
    .multiplyScalar(abteil.lampe ? 3 : 0.6);
  const glut = abteil.ofen * (0.85 + Math.sin(t * 7) * 0.08 + Math.sin(t * 13) * 0.05);
  zug.ofenMat.color
    .setRGB(0.5 + glut * 0.5, 0.2 + glut * 0.35, 0.05 + glut * 0.08)
    .multiplyScalar(1 + glut * 2.5);
  zug.ofenLicht.intensity = 0.3 + glut * 1.4;
  const feuer = abteil.feuer * (0.85 + Math.sin(t * 9) * 0.1);
  zug.feuerMat.color
    .setRGB(0.6 + feuer * 0.4, 0.25 + feuer * 0.45, 0.05 + feuer * 0.15)
    .multiplyScalar(1.5 + feuer * 3);
  zug.feuerLicht.intensity = 0.8 + feuer * 2.6;
  zug.pflanze.scale.setScalar(0.75 + abteil.pflanze * 0.3);
  zug.deckeAn.visible = abteil.decke;
  zug.deckeAus.visible = !abteil.decke;
  zug.tasse.visible = abteil.tee === "fertig";
  zug.buchOffen.visible = !!abteil.buch;
  zug.buchZu.visible = !abteil.buch;
  for (const sch of [zug.scheibenL, zug.scheibenR]) {
    const ziel = abteil.fenster ? 2.42 - 0.6 : 2.42;
    sch.position.y += (ziel - sch.position.y) * Math.min(1, dt * 3);
  }
  zug.pfeifenzug.position.y = 3.82 - (abteil.pfeifeBis > t ? 0.12 : 0);
  zug.glas.uniforms.uMenge!.value = Math.min(1, ww.regen * 1.2 + ww.schnee * 0.3);
  zug.glas.uniforms.uZeit!.value = t;
  zug.glas.uniforms.uLicht!.value = 0.2 + licht * 0.8;
  wellen.offset.set(t * 0.012, t * 0.007 * (1 + ww.wind * 3));
  wasserMat.normalScale.setScalar(0.25 + ww.wind * 0.6);

  // Dampf im Takt der Räder: zwei Stöße je Umdrehung
  const radUmfang = 2 * Math.PI * 0.8;
  const taktDauer = radUmfang / TEMPO / 2;
  let stoss = false;
  if (screen !== "start" && t >= naechsterTakt) {
    naechsterTakt = t + taktDauer;
    takt++;
    stoss = true;
    klang.dampfstoss(abteil.feuer, imTunnel, takt % 2 === 0);
  }
  const schorn = zug.lok.localToWorld(zug.schornstein.clone());
  const windV = new THREE.Vector3(
    Math.cos(lok.richtung + 1),
    0,
    Math.sin(lok.richtung + 1),
  ).multiplyScalar(ww.wind * 4);
  dampf.schritt(
    dt,
    schorn,
    stoss,
    abteil.rauch > 0 ? 1 : 0,
    0.25 + licht * 0.75,
    windV,
    renderer.domElement.height / 2,
  );

  // Schienenstöße alle 15 m
  const stossNr = Math.floor(s / 15);
  const brueckeHier = welt.besonderes(iHier) === "bruecke" && Math.abs((s % ABSCHNITT) - 50) < 32;
  if (stossNr !== letzterStoss) {
    letzterStoss = stossNr;
    klang.schienenstoss(brueckeHier);
  }
  // vor Tunnel und Bahnübergang leise pfeifen
  const voraus = Math.floor((s + 160) / ABSCHNITT);
  const vb = welt.besonderes(voraus);
  if (
    (vb === "tunnel" || vb === "uebergang") &&
    gepfiffenBei !== voraus &&
    !welt.imTunnel(voraus - 1)
  ) {
    gepfiffenBei = voraus;
    klang.pfeife(0.16);
  }
  if (abteil.pfiffe > 0 && abteil.pfeifeBis > t)
    zug.pfeifenzug.rotation.z = Math.sin(t * 20) * 0.02;

  // Kamera: Platzwechsel
  if (!wechsel && plan.length) {
    wechsel = { von: platz, nach: plan.shift()!, start: t, gier0: gier, neig0: neigung };
  }
  if (wechsel) {
    const u = Math.min(1, (t - wechsel.start) / WECHSEL_S);
    const e = u * u * (3 - 2 * u);
    const a = augen(wechsel.von);
    const b = augen(wechsel.nach);
    kamera.position.lerpVectors(a, b, e);
    kamera.quaternion.slerpQuaternions(
      blickQuat(wechsel.von, wechsel.gier0, wechsel.neig0),
      blickQuat(wechsel.nach, 0, PLAETZE[wechsel.nach].neigung ?? -0.05),
      e,
    );
    if (u >= 1) {
      platz = wechsel.nach;
      gier = 0;
      neigung = PLAETZE[platz].neigung ?? -0.05;
      wechsel = null;
      ortKnoepfe();
    }
  } else {
    let dg = 0;
    let dn = 0;
    if (tasten.has("ArrowLeft")) dg += 1;
    if (tasten.has("ArrowRight")) dg -= 1;
    if (tasten.has("ArrowUp")) dn += 1;
    if (tasten.has("ArrowDown")) dn -= 1;
    gier += dg * dt * 1.2;
    neigung += dn * dt * 0.9;
    [gier, neigung] = begrenzen(PLAETZE[platz], gier, neigung);
    kamera.position.copy(augen(platz));
    kamera.quaternion.copy(blickQuat(platz, gier, neigung));
  }
  if (foto) {
    const lk = (v: THREE.Vector3) => (foto!.lokal ? zug.lok.localToWorld(v.clone()) : v);
    kamera.position.copy(lk(foto.von));
    kamera.up.set(0, 1, 0);
    kamera.lookAt(lk(foto.nach));
  }

  // Klang
  const p = PLAETZE[wechsel ? wechsel.nach : platz];
  const draussen = p.draussen
    ? 1
    : abteil.fenster && (platz === 3 || platz === 4)
      ? 0.55
      : abteil.fenster
        ? 0.35
        : 0;
  const land = welt.landschaft(iHier);
  klang.schritt(
    {
      draussen,
      lok: p.fahrzeug === "lok" ? 1 : 0,
      tempo: TEMPO,
      kruemmung: lok.kruemmung,
      bruecke: brueckeHier,
      tunnel: imTunnel,
      wind: ww.wind,
      regen: ww.regen,
      donner: ww.donner,
      tag: licht,
      vogel: licht * (jz === "winter" ? 0.2 : 1) * (1 - ww.regen) * (land === "wald" ? 1 : 0.6),
      grillen: (1 - licht) * (jz === "sommer" ? 1 : jz === "winter" ? 0 : 0.3) * (1 - ww.regen),
      moewen: (land === "kueste" ? 1 : land === "see" ? 0.4 : 0) * licht,
      ofen: abteil.ofen,
      feuer: abteil.feuer,
      tee: abteil.tee,
      platte: abteil.platte,
    },
    t,
  );

  // Anzeige
  if (!nurSchauen && screen !== "start")
    infoEl.textContent = `${uhr(stunde)} · ${WETTER_NAME[himmel.wetter(t, einstellung).jetzt]} · ${JZ_NAME[jz]} · ${LAND_NAME[land]}`;
  dingeZeigen();

  grafik.schritt(dt, fps, t, fokusZiel());
  grafik.zeichnen(dt);
  requestAnimationFrame(frame);
}
ortKnoepfe();
requestAnimationFrame(frame);

if (debugEnabled) {
  window.__dampf = {
    state: () => {
      const f = fenster(s);
      const ids = [...abschnitte.keys()];
      return {
        screen,
        seed,
        t,
        s,
        tempo: TEMPO,
        platz,
        unterwegs: !!wechsel || plan.length > 0,
        abschnitte: ids.length,
        abschnittMin: Math.min(...ids),
        abschnittMax: Math.max(...ids),
        fensterVon: f.von,
        fensterBis: f.bis,
        landschaft: welt.landschaft(Math.floor(s / ABSCHNITT)),
        stunde: himmel.stunde(t, einstellung),
        wetter: himmel.wetter(t, einstellung).jetzt,
        jahreszeit: himmel.jahreszeit(t, einstellung),
        dinge: dingeDa(),
        abteil: { ...abteil },
        nurSchauen,
        audio: klang.ctx?.state ?? "aus",
        lautstaerke: { ...klang.vol },
        kamera: kamera.position.toArray(),
        kameraLokal: fahrzeugVon(platz).worldToLocal(kamera.position.clone()).toArray(),
        fahrzeug: PLAETZE[platz].fahrzeug,
        fps: Math.round(fps),
        dreiecke: renderer.info.render.triangles,
        grafik: {
          wahl: grafik.wahl,
          stufe: grafik.stufe,
          fokus: grafik.fokus,
          schatten: renderer.shadowMap.enabled,
        },
        gras: [...gras.values()].filter((g) => g.mesh).length,
      };
    },
    vorspulen: (sek) => {
      t += sek;
      s += TEMPO * sek;
      naechsterTakt = t;
      letzterStoss = Math.floor(s / 15);
      abschnitteAbgleichen(99);
    },
    grafik: (w, f) => {
      grafik.setzeWahl(w);
      if (f !== undefined) grafik.setzeFokus(f);
    },
    einstellen: (e) => {
      Object.assign(einstellung, e);
    },
    foto: (von, nach, lokal = false) => {
      foto =
        von && nach
          ? { von: new THREE.Vector3(...von), nach: new THREE.Vector3(...nach), lokal }
          : null;
    },
  };
}
