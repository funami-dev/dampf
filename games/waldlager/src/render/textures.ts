import { DEFAULT_LOOK, hexOf, lookKey, type Look } from "../logic/look.ts";
import { FIG_H, FIG_W, drawFigure, topColor } from "./figure.ts";
import type Phaser from "phaser";
import { T } from "../logic/world.ts";
import { HS, TH, TW } from "./iso.ts";
import { SPECIES, type Species } from "../logic/species.ts";

/** Pixel-Grafiken, alle per Code gezeichnet (keine Bilddateien). */
type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Raute Zeile für Zeile, damit die Kanten pixelig bleiben */
function diamond(g: Ctx, top: number, color: string) {
  g.fillStyle = color;
  for (let r = 0; r < TH; r++) {
    const half = r < TH / 2 ? (r + 1) * 2 : (TH - r) * 2;
    g.fillRect(TW / 2 - half, top + r, half * 2, 1);
  }
}

/** Raute mit leichter Füllung, 2 px farbigem Rahmen und 1 px dunkler Außenkante */
function frameDiamond(fill: string, edge: string): HTMLCanvasElement {
  const [c, g] = canvas(TW, TH);
  diamond(g, 0, fill);
  const img = g.getImageData(0, 0, TW, TH);
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < TW && y < TH && img.data[(y * TW + x) * 4 + 3]! > 0;
  const dist = (x: number, y: number) => {
    // Abstand zum Rand in Pixeln (0 = Randpixel)
    for (let d = 0; d < 4; d++)
      for (const [dx, dy] of [
        [d + 1, 0],
        [-d - 1, 0],
        [0, d + 1],
        [0, -d - 1],
      ] as const)
        if (!inside(x + dx, y + dy)) return d;
    return 4;
  };
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      if (!inside(x, y)) continue;
      const d = dist(x, y);
      if (d === 0) g.fillStyle = "rgba(20,20,20,0.85)";
      else if (d <= 2) g.fillStyle = edge;
      else continue;
      g.clearRect(x, y, 1, 1);
      g.fillRect(x, y, 1, 1);
    }
  return c;
}

function speckle(g: Ctx, top: number, color: string, n: number, seed: number) {
  g.fillStyle = color;
  let s = seed;
  for (let k = 0; k < n; k++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const r = 2 + (s % (TH - 4));
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const half = r < TH / 2 ? (r + 1) * 2 : (TH - r) * 2;
    const x = TW / 2 - half + 2 + (s % Math.max(1, half * 2 - 4));
    g.fillRect(x, top + r, 1, 1);
  }
}

const TILE_COLORS: Record<number, [string, string]> = {
  [T.GRASS]: ["#6aa84f", "#8cc66a"],
  [T.FOREST]: ["#3f7a34", "#2f5f27"],
  [T.WATER]: ["#3a7bd5", "#6fa7ea"],
  [T.FORD]: ["#5f9bd8", "#c9c2a8"],
  [T.BRIDGE]: ["#8b5a2b", "#6b421d"],
  [T.ROCK]: ["#8d8d8d", "#b3b3b3"],
  [T.SAND]: ["#d9c58a", "#c4ae6f"],
  [T.SEA]: ["#1f4f8f", "#5d8fd0"],
  [T.WRECK]: ["#6f7550", "#545a3a"],
  [T.LAKE]: ["#2f6fb8", "#5b98dc"],
};

export const tileKey = (t: number, v: number) => `tile${t}_${v}`;

function addTiles(tex: Phaser.Textures.TextureManager) {
  for (const [t, [base, dot]] of Object.entries(TILE_COLORS)) {
    for (let v = 0; v < 3; v++) {
      const [c, g] = canvas(TW, TH + HS);
      // Seitenflächen (Erde) unter der Raute
      // Seiten in einem dunkleren Ton der Oberfläche, darunter etwas Erde
      const side = shade(base, 0.62);
      for (let r = 0; r < HS + TH / 2; r++) {
        const earth =
          r > TH / 2 + 2 &&
          Number(t) !== T.WATER &&
          Number(t) !== T.ROCK &&
          Number(t) !== T.SEA &&
          Number(t) !== T.LAKE;
        g.fillStyle = earth ? "#5e4630" : shade(base, 0.5);
        g.fillRect(0, TH / 2 + r, TW / 2, 1);
        g.fillStyle = earth ? "#6e5238" : side;
        g.fillRect(TW / 2, TH / 2 + r, TW / 2, 1);
      }
      // Kanten der Seiten an die Raute anpassen (unten spitz)
      g.clearRect(0, TH + HS - 1, TW, 1);
      diamond(g, 0, base);
      speckle(
        g,
        0,
        dot,
        Number(t) === T.WATER || Number(t) === T.SEA || Number(t) === T.LAKE ? 4 : 9,
        Number(t) * 31 + v * 7 + 1,
      );
      if (Number(t) === T.BRIDGE) {
        g.fillStyle = "#5a3818";
        for (let k = 2; k < TH; k += 3) g.fillRect(4, k, TW - 8, 1);
      }
      if (Number(t) === T.FORD) {
        // steinige Furt: deutlich sichtbare Trittsteine mit Schatten (WL-AK-50)
        for (const [x, y] of [
          [8, 5],
          [15, 7],
          [22, 6],
          [12, 10],
          [19, 11],
        ]) {
          g.fillStyle = "#4b5560";
          g.fillRect(x!, y! + 2, 5, 1);
          g.fillStyle = "#9aa0a6";
          g.fillRect(x!, y!, 5, 3);
          g.fillStyle = "#c8cdd2";
          g.fillRect(x! + 1, y!, 3, 1);
        }
      }
      tex.addCanvas(tileKey(Number(t), v), c);
    }
  }
}

/** Landschaft (WL-AK-80): Palme, Stein, Burgmauer, Turm, Schatztruhe, Wasserfall */
export function addLandscape(tex: Phaser.Textures.TextureManager) {
  for (const v of [0, 1]) {
    const [c, g] = canvas(26, 44);
    // gebogener Stamm mit Ringen
    for (let y = 12; y < 44; y++) {
      const x = 12 + Math.round(Math.sin((y - 12) / 9 + v) * 2);
      g.fillStyle = y % 3 ? "#a0703c" : "#7a5226";
      g.fillRect(x, y, 3, 1);
    }
    // Wedel
    const top = 12 + Math.round(Math.sin(v) * 2);
    g.fillStyle = v ? "#2f8f3a" : "#3aa046";
    for (const [dx, dy, len] of [
      [-1, -1, 11],
      [1, -1, 11],
      [-1, 0.3, 10],
      [1, 0.3, 10],
      [0, -1, 7],
    ] as const)
      for (let k = 0; k < len; k++) {
        const x = top + dx * k;
        const y = 11 + dy * k * 0.6 + (k * k) / 14;
        g.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    // ohne Kokosnüsse (WL-AK-91)
    const [e, eg] = canvas(26, 44);
    eg.drawImage(c, 0, 0);
    tex.addCanvas(`palmeleer${v}`, e);
    // Kokosnüsse
    g.fillStyle = "#5b3a1e";
    g.fillRect(top - 1, 13, 2, 2);
    g.fillRect(top + 2, 13, 2, 2);
    g.fillRect(top + 1, 15, 2, 2);
    tex.addCanvas(`palme${v}`, c);
  }
  // Steinkreis: aufrechter grauer Stein
  {
    const [c, g] = canvas(12, 22);
    g.fillStyle = "#6f7680";
    g.fillRect(2, 3, 8, 19);
    g.fillRect(3, 1, 6, 2);
    g.fillStyle = "#8f98a3";
    g.fillRect(3, 3, 3, 17);
    g.fillStyle = "#4f6b3a";
    g.fillRect(2, 18, 3, 2);
    g.fillRect(8, 15, 2, 2);
    tex.addCanvas("stone", c);
  }
  // Burgmauer (ein Feld) und halber Turm
  const wall = (h: number, key: string, crenel: boolean) => {
    const [c, g] = canvas(32, 16 + h);
    const top = 0;
    for (let r = 0; r < h; r++) {
      g.fillStyle = r % 4 === 3 ? "#6b6560" : "#8a837b";
      g.fillRect(4, top + 6 + r, 12, 1);
      g.fillStyle = r % 4 === 3 ? "#57524d" : "#736c65";
      g.fillRect(16, top + 6 + r, 12, 1);
    }
    g.fillStyle = "#a39b92";
    g.fillRect(4, top + 4, 24, 3);
    if (crenel) {
      g.fillStyle = "#a39b92";
      for (let x = 4; x < 28; x += 6) g.fillRect(x, top, 3, 4);
    }
    g.fillStyle = "#4f6b3a";
    g.fillRect(7, top + 6 + h - 4, 3, 3);
    g.fillRect(21, top + 10, 2, 3);
    tex.addCanvas(key, c);
  };
  wall(14, "castleWall", false);
  wall(30, "castleTower", true);
  // Schatztruhe
  {
    const [c, g] = canvas(14, 11);
    g.fillStyle = "#7a4a1f";
    g.fillRect(1, 4, 12, 7);
    g.fillStyle = "#5b3516";
    g.fillRect(1, 1, 12, 4);
    g.fillStyle = "#d8b04a";
    g.fillRect(1, 4, 12, 1);
    g.fillRect(6, 4, 2, 3);
    g.fillRect(1, 1, 1, 10);
    g.fillRect(12, 1, 1, 10);
    tex.addCanvas("treasure", c);
  }
  // Wasserfall: drei Bilder, weiße Streifen fallen
  for (let f = 0; f < 3; f++) {
    const [c, g] = canvas(12, 20);
    g.fillStyle = "rgba(120,180,230,0.85)";
    g.fillRect(2, 0, 8, 18);
    g.fillStyle = "#e8f6ff";
    for (let y = -6 + f * 2; y < 20; y += 6)
      for (const x of [3, 6, 8]) g.fillRect(x, y + (x % 3), 1, 3);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fillRect(0, 17, 12, 3);
    g.fillRect(1 + f, 16, 2, 1);
    tex.addCanvas(`fall${f}`, c);
  }
  // Leuchtturm (WL-AK-93): rot-weiß, Lampenhaus mit dem Wärter am Fenster; 1 = mit Fernglas
  for (const v of [0, 1]) {
    const [c, g] = canvas(24, 64);
    // Fels-Sockel
    g.fillStyle = "#77706a";
    g.fillRect(3, 58, 18, 6);
    g.fillStyle = "#8f8780";
    g.fillRect(4, 58, 8, 2);
    // Turm, nach oben schmaler, mit roten und weißen Streifen
    for (let y = 22; y < 58; y++) {
      const half = 5 + Math.round(((y - 22) / 36) * 3);
      const band = Math.floor((y - 22) / 9) % 2 === 0;
      g.fillStyle = band ? "#d63a32" : "#f2efe8";
      g.fillRect(12 - half, y, half, 1);
      g.fillStyle = band ? "#a82822" : "#cfcbc2";
      g.fillRect(12, y, half, 1);
    }
    // Tür und kleines Fenster
    g.fillStyle = "#4a2e1a";
    g.fillRect(10, 51, 4, 7);
    g.fillStyle = "#2b3550";
    g.fillRect(11, 36, 2, 3);
    // Umgang mit Geländer
    g.fillStyle = "#2f2f35";
    g.fillRect(4, 20, 16, 2);
    g.fillRect(4, 17, 1, 3);
    g.fillRect(19, 17, 1, 3);
    g.fillRect(4, 17, 16, 1);
    // Lampenhaus: gelbes Glas
    g.fillStyle = "#3a3a42";
    g.fillRect(6, 9, 12, 8);
    g.fillStyle = "#ffe48a";
    g.fillRect(7, 10, 10, 6);
    g.fillStyle = "#fff6c8";
    g.fillRect(8, 11, 3, 4);
    // Dach mit Spitze
    g.fillStyle = "#a82822";
    g.fillRect(6, 7, 12, 2);
    g.fillRect(8, 5, 8, 2);
    g.fillRect(10, 3, 4, 2);
    g.fillStyle = "#2f2f35";
    g.fillRect(11, 1, 2, 2);
    // der Wärter am Fenster: Mütze, Gesicht, Bart
    g.fillStyle = "#24365e";
    g.fillRect(13, 10, 4, 2);
    g.fillStyle = "#f1c7a1";
    g.fillRect(13, 12, 4, 3);
    g.fillStyle = "#e8e8e8";
    g.fillRect(13, 14, 4, 2);
    if (v) {
      // Fernglas vor den Augen
      g.fillStyle = "#1c1c22";
      g.fillRect(12, 12, 2, 2);
      g.fillRect(15, 12, 2, 2);
    } else {
      g.fillStyle = "#1c1c22";
      g.fillRect(14, 13, 1, 1);
      g.fillRect(16, 13, 1, 1);
    }
    tex.addCanvas(`leuchtturm${v}`, c);
  }
}

/** Kiefer, Laubbaum (auch Apfelbaum) und Birke (WL-AK-51) */
function addMoreTrees(tex: Phaser.Textures.TextureManager, v: number) {
  // Kiefer: hoher, schlanker Stamm, flache Krone oben
  {
    const [c, g] = canvas(24, 44);
    g.fillStyle = "#6b3f22";
    g.fillRect(11, 14, 3, 30);
    const leaf = v ? ["#2f5d32", "#3d7340"] : ["#29513a", "#386b48"];
    for (const [y, w] of [
      [4, 16],
      [9, 20],
      [14, 14],
    ] as const) {
      g.fillStyle = leaf[0]!;
      g.fillRect(12 - w / 2, y, w, 6);
      g.fillStyle = leaf[1]!;
      g.fillRect(12 - w / 2 + 2, y, w - 6, 2);
    }
    tex.addCanvas(`kiefer${v}`, c);
  }
  // Laubbaum: runde Krone aus Kreisen; mit Äpfeln als Apfelbaum
  for (const apples of [false, true]) {
    const [c, g] = canvas(26, 40);
    g.fillStyle = "#5b3a1e";
    g.fillRect(11, 24, 4, 15);
    const leaf = v ? ["#3f8a35", "#57a34a", "#2f6e28"] : ["#4a8f3c", "#65b055", "#367328"];
    const blob = (x: number, y: number, r: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    blob(13, 16, 11, leaf[2]!);
    blob(9, 14, 8, leaf[0]!);
    blob(17, 13, 8, leaf[0]!);
    blob(13, 9, 8, leaf[0]!);
    blob(11, 10, 3, leaf[1]!);
    blob(17, 12, 3, leaf[1]!);
    if (apples) {
      g.fillStyle = "#e0301e";
      for (const [x, y] of [
        [7, 15],
        [15, 18],
        [11, 11],
        [19, 13],
        [13, 20],
        [9, 7],
      ])
        g.fillRect(x!, y!, 2, 2);
    }
    tex.addCanvas(`${apples ? "apple" : "laub"}${v}`, c);
  }
  // Birke: weißer Stamm mit dunklen Strichen, hellgrüne, lockere Krone
  {
    const [c, g] = canvas(22, 40);
    g.fillStyle = "#eeeeea";
    g.fillRect(10, 14, 3, 25);
    g.fillStyle = "#3b3b3b";
    for (const y of [17, 22, 27, 32, 36]) g.fillRect(10 + (y % 2), y, 2, 1);
    g.fillStyle = v ? "#8cc56a" : "#9bd17a";
    for (const [x, y, w, h] of [
      [5, 6, 12, 8],
      [3, 11, 16, 6],
      [7, 2, 8, 5],
    ])
      g.fillRect(x!, y!, w!, h!);
    g.fillStyle = "#b8e39c";
    g.fillRect(8, 5, 3, 2);
    g.fillRect(13, 10, 3, 2);
    tex.addCanvas(`birke${v}`, c);
  }
}

/** Felsgipfel in drei Höhen, der höchste mit Schnee (WL-AK-51) */
function addPeaks(tex: Phaser.Textures.TextureManager) {
  for (const k of [0, 1, 2]) {
    const h = [26, 38, 52][k]!;
    const [c, g] = canvas(32, h + 8);
    const base = h + 6;
    // linke helle und rechte dunkle Flanke
    g.fillStyle = "#9a9a9a";
    g.beginPath();
    g.moveTo(2, base);
    g.lineTo(16, 4);
    g.lineTo(16, base);
    g.fill();
    g.fillStyle = "#707070";
    g.beginPath();
    g.moveTo(16, 4);
    g.lineTo(30, base);
    g.lineTo(16, base);
    g.fill();
    g.fillStyle = "#5c5c5c";
    for (let y = 12; y < base; y += 7) g.fillRect(18 + ((y * 3) % 7), y, 3, 1);
    if (k === 2) {
      g.fillStyle = "#f4f6f8";
      g.beginPath();
      g.moveTo(10, 18);
      g.lineTo(16, 4);
      g.lineTo(22, 18);
      g.lineTo(18, 15);
      g.lineTo(15, 19);
      g.fill();
    }
    tex.addCanvas(`peak${k}`, c);
  }
}

function addTree(tex: Phaser.Textures.TextureManager) {
  for (let v = 0; v < 2; v++) {
    const [c, g] = canvas(24, 40);
    g.fillStyle = "#5b3a1e";
    g.fillRect(10, 30, 4, 9);
    const leaf = v ? ["#2e6b2a", "#3f8a35", "#245520"] : ["#2a5e3a", "#3b7d4c", "#1f4a2d"];
    for (const [y, w] of [
      [22, 22],
      [14, 18],
      [7, 13],
      [1, 7],
    ] as const) {
      g.fillStyle = leaf[2]!;
      g.fillRect(12 - w / 2, y + 6, w, 3);
      g.fillStyle = leaf[0]!;
      for (let r = 0; r < 8; r++) {
        const ww = Math.round((w * (r + 1)) / 8);
        g.fillRect(12 - ww / 2, y + r - 1, ww, 1);
      }
      g.fillStyle = leaf[1]!;
      g.fillRect(12 - w / 4, y + 3, 2, 2);
    }
    tex.addCanvas(`tree${v}`, c);
    tex.addCanvas(`tanne${v}`, c);
    addMoreTrees(tex, v);
  }
  const [c, g] = canvas(12, 8);
  g.fillStyle = "#6b4423";
  g.fillRect(2, 2, 8, 5);
  g.fillStyle = "#c9a26b";
  g.fillRect(2, 1, 8, 2);
  g.fillStyle = "#8b5a2b";
  g.fillRect(5, 1, 2, 1);
  tex.addCanvas("stump", c);
}

function addBush(tex: Phaser.Textures.TextureManager) {
  for (const full of [true, false]) {
    const [c, g] = canvas(16, 12);
    g.fillStyle = "#2f6b2a";
    g.fillRect(2, 4, 12, 7);
    g.fillRect(4, 2, 8, 9);
    g.fillStyle = "#3f8a35";
    g.fillRect(4, 3, 4, 3);
    g.fillRect(9, 5, 3, 3);
    if (full) {
      g.fillStyle = "#c2185b";
      for (const [x, y] of [
        [4, 6],
        [8, 4],
        [11, 7],
        [6, 9],
        [10, 9],
      ])
        g.fillRect(x!, y!, 2, 2);
    }
    tex.addCanvas(full ? "bush" : "bushEmpty", c);
  }
}

export function addTent(tex: Phaser.Textures.TextureManager, color: string) {
  const key = `tent${color}`;
  if (tex.exists(key)) return key;
  const [c, g] = canvas(28, 22);
  for (let r = 0; r < 18; r++) {
    const w = Math.round(2 + r * 1.4);
    g.fillStyle = shade(color, 0.75);
    g.fillRect(14 - w, 2 + r, w, 1);
    g.fillStyle = color;
    g.fillRect(14, 2 + r, w, 1);
  }
  g.fillStyle = "#2b2b2b";
  for (let r = 8; r < 18; r++)
    g.fillRect(13 - Math.round((r - 8) * 0.4), 2 + r, 1 + Math.round((r - 8) * 0.8), 1);
  g.fillStyle = "#5b3a1e";
  g.fillRect(13, 0, 2, 3);
  tex.addCanvas(key, c);
  return key;
}

/**
 * Tarp und Hängematte zwischen zwei Bäumen (WL-AK-103). Gezeichnet für Bäume links oben und
 * rechts unten (x-Achse); für die y-Achse wird das Bild gespiegelt. Bodenmitte bei (20, 34).
 */
export function addHammock(
  tex: Phaser.Textures.TextureManager,
  color: string,
  busy: boolean,
  look: Look = DEFAULT_LOOK,
) {
  const key = `hammock${color}${busy ? `z~${lookKey(look)}` : ""}`;
  if (tex.exists(key)) return key;
  const [c, g] = canvas(40, 40);
  // Seile und Tuch der Hängematte (hängt durch)
  g.strokeStyle = "#5b3a1e";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(3, 13);
  g.quadraticCurveTo(20, 34, 37, 29);
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(9, 19);
  g.quadraticCurveTo(20, 34, 31, 28);
  g.quadraticCurveTo(20, 29, 9, 19);
  g.fill();
  g.fillStyle = shade(color, 0.7);
  g.fillRect(19, 27, 3, 2);
  if (busy) {
    // die Figur liegt darin (WL-AK-109): Kopf mit Haut, Haaren und Mütze, Decke in Oberteil-Farbe
    g.fillStyle = hexOf("skin", look.skin);
    g.fillRect(11, 19, 4, 4);
    g.fillStyle = hexOf("eyes", look.eyes);
    g.fillRect(13, 20, 1, 1);
    if (look.hat !== "nichts") {
      g.fillStyle = look.hat === "zylinder" ? "#222222" : shade(color, 0.8);
      g.fillRect(10, 17, 5, 3);
    } else if (look.hair !== "glatze") {
      g.fillStyle = hexOf("hairColor", look.hairColor);
      g.fillRect(10, 18, 5, 2);
      g.fillRect(10, 18, 1, 4);
    }
    g.fillStyle = topColor(color, look);
    g.fillRect(15, 21, 13, 5);
    g.fillStyle = shade(topColor(color, look), 0.75);
    g.fillRect(15, 21, 13, 1);
  }
  // Tarp: grüne Plane als Dach über der Hängematte
  const ridge: [number, number][] = [
    [3, 3],
    [37, 19],
  ];
  const side = (dx: number, dy: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(ridge[0]![0], ridge[0]![1]);
    g.lineTo(ridge[1]![0], ridge[1]![1]);
    g.lineTo(ridge[1]![0] + dx, ridge[1]![1] + dy);
    g.lineTo(ridge[0]![0] + dx, ridge[0]![1] + dy);
    g.closePath();
    g.fill();
  };
  side(-4, 7, "#3f6b35");
  side(4, 6, "#5c8f4a");
  g.strokeStyle = "#2c4a25";
  g.beginPath();
  g.moveTo(3, 3);
  g.lineTo(37, 19);
  g.stroke();
  tex.addCanvas(key, c);
  return key;
}

function addFire(tex: Phaser.Textures.TextureManager) {
  for (let f = 0; f < 3; f++) {
    const [c, g] = canvas(16, 18);
    g.fillStyle = "#6b4423";
    g.fillRect(2, 14, 12, 3);
    g.fillStyle = "#8b5a2b";
    g.fillRect(4, 13, 8, 2);
    g.fillStyle = "#777";
    for (const x of [1, 5, 10, 13]) g.fillRect(x, 16, 2, 2);
    if (f < 2) {
      const o = f;
      g.fillStyle = "#e65100";
      g.fillRect(4, 6 + o, 8, 8 - o);
      g.fillStyle = "#ff9800";
      g.fillRect(5, 3 + o, 6, 9 - o);
      g.fillStyle = "#ffeb3b";
      g.fillRect(7, 6 + o, 3, 6 - o);
      g.fillRect(6 + o, 1 + o, 2, 3);
    }
    tex.addCanvas(f < 2 ? `fire${f}` : "ash", c);
  }
}

/** Fallschirm in der Farbe des Spielers */
export function addChute(tex: Phaser.Textures.TextureManager, color: string) {
  const key = `chute${color}`;
  if (tex.exists(key)) return key;
  const [c, g] = canvas(26, 26);
  for (let r = 0; r < 9; r++) {
    const w = Math.round(Math.sqrt(1 - ((8 - r) / 9) ** 2) * 13);
    for (let x = 13 - w; x < 13 + w; x++) {
      g.fillStyle = Math.floor((x - (13 - w)) / 4) % 2 ? color : "#ffffff";
      g.fillRect(x, r, 1, 1);
    }
  }
  g.fillStyle = "#444";
  for (let k = 0; k < 16; k++) {
    g.fillRect(1 + Math.round((k * 11) / 15), 9 + k, 1, 1);
    g.fillRect(24 - Math.round((k * 11) / 15), 9 + k, 1, 1);
  }
  tex.addCanvas(key, c);
  return key;
}

/** Abgestürztes Flugzeug (ohne Logo) */
/** Kleine Trümmerteile (drei Varianten) */
function addDebris(tex: Phaser.Textures.TextureManager) {
  const shapes = [
    (g: Ctx) => {
      g.fillStyle = "#c7ccd2";
      g.fillRect(2, 4, 10, 3);
      g.fillStyle = "#8c939b";
      g.fillRect(2, 7, 10, 1);
      g.fillStyle = "#2c3e50";
      g.fillRect(5, 5, 2, 1);
    },
    (g: Ctx) => {
      g.fillStyle = "#bfc5cc";
      for (let r = 0; r < 5; r++) g.fillRect(3 + r, 2 + r, 8 - r, 1);
      g.fillStyle = "#7d848c";
      g.fillRect(3, 7, 8, 1);
    },
    (g: Ctx) => {
      g.fillStyle = "#9aa0a6";
      g.fillRect(3, 5, 4, 3);
      g.fillRect(8, 4, 3, 2);
      g.fillStyle = "#d9dde2";
      g.fillRect(4, 3, 6, 2);
    },
  ];
  shapes.forEach((fn, i) => {
    const [c, g] = canvas(14, 10);
    fn(g);
    tex.addCanvas(`debris${i}`, c);
  });
}

function addWreck(tex: Phaser.Textures.TextureManager) {
  // Brandstelle mit kleinem, einmotorigem Hochdecker (ohne Marke/Logo), Feedback fb_90g9p14c
  const [c, g] = canvas(112, 64);
  g.fillStyle = "rgba(30,26,20,0.45)";
  g.beginPath();
  g.ellipse(56, 46, 54, 16, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(20,18,14,0.35)";
  g.beginPath();
  g.ellipse(58, 46, 34, 10, 0, 0, Math.PI * 2);
  g.fill();
  // Rumpf: kurz, nach hinten schmaler (isometrisch schräg)
  for (let k = 0; k < 40; k++) {
    const x = 34 + k;
    const y = 44 - k * 0.42;
    const h = Math.max(4, 10 - k * 0.15);
    g.fillStyle = "#eef0f2";
    g.fillRect(x, y - h + 3, 2, h);
    g.fillStyle = "#c0392b"; // farbiger Streifen
    g.fillRect(x, y, 2, 2);
    g.fillStyle = "#b9bfc6";
    g.fillRect(x, y + 2, 2, 2);
  }
  // Kabinenfenster
  g.fillStyle = "#2c3e50";
  g.fillRect(40, 34, 6, 3);
  g.fillRect(47, 31, 5, 3);
  // Hochdecker-Flügel oben auf der Kabine (rechts noch dran)
  g.fillStyle = "#f5f6f7";
  for (let r = 0; r < 6; r++) g.fillRect(44 + r * 2, 26 - r * 2 + 0.5, 30, 2);
  g.fillStyle = "#c0392b";
  g.fillRect(70, 17, 4, 4);
  // linker Flügel abgeknickt am Boden
  g.fillStyle = "#e3e6e9";
  for (let r = 0; r < 5; r++) g.fillRect(12 + r * 3, 50 + r, 24, 2);
  g.fillStyle = "#9aa0a6";
  g.fillRect(36, 49, 3, 6);
  // Nase mit verbogenem Propeller
  g.fillStyle = "#7f8c8d";
  g.fillRect(30, 40, 5, 6);
  g.fillStyle = "#3d3d3d";
  g.fillRect(28, 34, 2, 8);
  g.fillRect(26, 42, 4, 2);
  g.fillRect(24, 44, 2, 3);
  // Leitwerk
  g.fillStyle = "#eef0f2";
  for (let r = 0; r < 10; r++) g.fillRect(72 + r * 0.3, 12 + r, 6 - r * 0.3, 1);
  g.fillStyle = "#c0392b";
  g.fillRect(73, 14, 3, 3);
  // Fahrwerk und kleine Teile
  g.fillStyle = "#2b2b2b";
  g.fillRect(44, 46, 3, 3);
  g.fillStyle = "#9aa0a6";
  for (const [x, y] of [
    [8, 46],
    [92, 44],
    [98, 52],
    [76, 54],
    [86, 34],
  ])
    g.fillRect(x!, y!, 4, 2);
  tex.addCanvas("wreck", c);

  // umgeknickter, angekohlter Baumstamm (zwei Richtungen) und Stumpf
  for (const v of [0, 1]) {
    const [f, fg] = canvas(26, 14);
    fg.fillStyle = "#2a1f17";
    fg.fillRect(v ? 2 : 18, 5, 6, 6); // Stumpf
    fg.fillStyle = "#1b1410";
    for (let k = 0; k < 18; k++) {
      const x = v ? 6 + k : 2 + k;
      const y = v ? 9 - k * 0.3 : 4 + k * 0.3;
      fg.fillRect(x, y, 2, 3);
    }
    fg.fillStyle = "#4a3426";
    for (let k = 0; k < 18; k += 4)
      fg.fillRect(v ? 6 + k : 2 + k, v ? 9 - k * 0.3 : 4 + k * 0.3, 1, 1);
    fg.fillStyle = "#c0561d"; // Glut
    fg.fillRect(v ? 5 : 19, 6, 1, 1);
    tex.addCanvas(`fallen${v}`, f);
  }
  // angesengter Boden (Raute) und Rauch-Wölkchen
  const [sc, sg] = canvas(32, 16);
  diamond(sg, 0, "rgba(24,20,16,0.42)");
  tex.addCanvas("scorch", sc);
  const [sm, smg] = canvas(16, 16);
  smg.fillStyle = "rgba(200,200,200,0.9)";
  smg.beginPath();
  smg.arc(8, 8, 7, 0, Math.PI * 2);
  smg.fill();
  smg.fillStyle = "rgba(160,160,160,0.6)";
  smg.beginPath();
  smg.arc(10, 6, 4, 0, Math.PI * 2);
  smg.fill();
  tex.addCanvas("smoke", sm);
  // Fische (WL-AK-52): flacher Wasserring und kleines Bläschen
  const [rc, rg] = canvas(32, 16);
  rg.strokeStyle = "rgba(230,245,255,0.9)";
  rg.lineWidth = 1.5;
  rg.beginPath();
  rg.ellipse(16, 8, 14, 6, 0, 0, Math.PI * 2);
  rg.stroke();
  tex.addCanvas("ripple", rc);
  const [bc, bg] = canvas(6, 6);
  bg.strokeStyle = "rgba(235,248,255,0.95)";
  bg.lineWidth = 1;
  bg.beginPath();
  bg.arc(3, 3, 2, 0, Math.PI * 2);
  bg.stroke();
  tex.addCanvas("bubble", bc);
}

export function addPlayerTex(
  tex: Phaser.Textures.TextureManager,
  color: string,
  look: Look = DEFAULT_LOOK,
) {
  const key = `player${color}~${lookKey(look)}`;
  if (tex.exists(key)) return key;
  const [c, g] = canvas(FIG_W, FIG_H);
  // Figur mit Aussehen (WL-AK-108)
  drawFigure(g, color, look);
  tex.addCanvas(key, c);
  return key;
}

/** Pixel-Raster einer Tierart als Canvas (für Phaser und das Tierbuch) */
export function speciesCanvas(sp: Species, scale = 1): HTMLCanvasElement {
  const w = Math.max(...sp.pixels.map((r) => r.length));
  const [c, g] = canvas(w * scale, sp.pixels.length * scale);
  sp.pixels.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      g.fillStyle = sp.palette[ch]!;
      g.fillRect(x * scale, y * scale, scale, scale);
    }),
  );
  return c;
}

function addAnimals(tex: Phaser.Textures.TextureManager) {
  for (const sp of SPECIES) tex.addCanvas(`animal:${sp.id}`, speciesCanvas(sp));
  // Funkeln für das Einhorn
  const [c, g] = canvas(5, 5);
  g.fillStyle = "#fff6b0";
  g.fillRect(2, 0, 1, 5);
  g.fillRect(0, 2, 5, 1);
  tex.addCanvas("sparkle", c);
  // Herz über dem neuen Tierfreund (WL-AK-119)
  const [hc, hg] = canvas(7, 6);
  hg.fillStyle = "#e74c3c";
  [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."].forEach((row, y) =>
    [...row].forEach((ch, x) => ch === "X" && hg.fillRect(x, y, 1, 1)),
  );
  tex.addCanvas("heart", hc);
  // Regenbogenspur (WL-AK-37): kleiner Bogen in Regenbogenfarben mit Glitzerpunkt
  const [r, rg] = canvas(14, 7);
  ["#e74c3c", "#e67e22", "#f1c40f", "#2ecc71", "#3498db", "#9b59b6"].forEach((col, i) => {
    rg.fillStyle = col;
    const y = 1 + i;
    const half = 6 - Math.floor(i / 2);
    rg.fillRect(7 - half, y, half * 2, 1);
  });
  rg.fillStyle = "#ffffff";
  rg.fillRect(3, 0, 1, 1);
  rg.fillRect(10, 2, 1, 1);
  tex.addCanvas("rainbow", r);
}

/** Verlassene Hütte und Pilz (WL-AK-39/41) */
function addHutAndMushroom(tex: Phaser.Textures.TextureManager) {
  const [c, g] = canvas(34, 32);
  // Wände (zwei sichtbare Seiten)
  g.fillStyle = "#7a5230";
  g.fillRect(5, 14, 12, 14);
  g.fillStyle = "#5e3d22";
  g.fillRect(17, 14, 12, 14);
  // Bretter
  g.fillStyle = "#4a2f19";
  for (let y = 17; y < 28; y += 3) g.fillRect(5, y, 24, 1);
  // Dach
  g.fillStyle = "#3b2414";
  for (let r = 0; r < 12; r++) g.fillRect(17 - (r + 2), 3 + r, (r + 2) * 2, 1);
  g.fillStyle = "#5a3a1f";
  g.fillRect(6, 13, 22, 2);
  // Tür und Fenster
  g.fillStyle = "#2a1a0e";
  g.fillRect(9, 20, 5, 8);
  g.fillStyle = "#9ec3d6";
  g.fillRect(21, 18, 4, 3);
  // Moos
  g.fillStyle = "#4f7a35";
  g.fillRect(8, 9, 3, 2);
  g.fillRect(22, 11, 4, 2);
  tex.addCanvas("hut", c);

  // versteckte Hügelhöhle mit Hügel-Wichtel und Teetasse (WL-AK-64)
  const [bc, bg] = canvas(36, 30);
  // Hügel
  bg.fillStyle = "#5f8f3a";
  for (let r = 0; r < 14; r++) bg.fillRect(18 - (r + 5), 8 + r, (r + 5) * 2, 1);
  bg.fillRect(2, 22, 32, 6);
  bg.fillStyle = "#79a84a";
  for (let r = 0; r < 6; r++) bg.fillRect(14 - r, 9 + r, 4 + r, 1);
  // Schornstein mit Dampf
  bg.fillStyle = "#8a7a6a";
  bg.fillRect(24, 5, 3, 6);
  bg.fillStyle = "rgba(255,255,255,0.75)";
  bg.fillRect(24, 2, 2, 2);
  bg.fillRect(26, 0, 2, 2);
  // runde grüne Tür mit gelbem Knauf
  bg.fillStyle = "#3d2a1a";
  for (let r = 0; r < 4; r++) bg.fillRect(11 - r, 14 + r, 8 + 2 * r, 1);
  bg.fillRect(7, 18, 16, 8);
  bg.fillStyle = "#2f7d4a";
  for (let r = 0; r < 3; r++) bg.fillRect(12 - r, 15 + r, 6 + 2 * r, 1);
  bg.fillRect(9, 18, 12, 8);
  bg.fillStyle = "#245f38";
  bg.fillRect(14, 15, 1, 11);
  bg.fillStyle = "#f1c40f";
  bg.fillRect(15, 21, 2, 2);
  // Wichtel: rote Zipfelmütze, Bart, Teetasse mit Dampf
  bg.fillStyle = "#c0392b";
  bg.fillRect(29, 14, 1, 1);
  bg.fillRect(28, 15, 3, 1);
  bg.fillRect(27, 16, 5, 2);
  bg.fillStyle = "#f2c9a0";
  bg.fillRect(28, 18, 3, 2);
  bg.fillStyle = "#1d1d1d";
  bg.fillRect(28, 18, 1, 1);
  bg.fillRect(30, 18, 1, 1);
  bg.fillStyle = "#f4f1ea";
  bg.fillRect(27, 20, 5, 2);
  bg.fillStyle = "#3b6ea5";
  bg.fillRect(27, 22, 5, 4);
  bg.fillStyle = "#5b3a1e";
  bg.fillRect(27, 26, 2, 1);
  bg.fillRect(30, 26, 2, 1);
  bg.fillStyle = "#ffffff";
  bg.fillRect(32, 22, 3, 2);
  bg.fillStyle = "rgba(255,255,255,0.7)";
  bg.fillRect(33, 19, 1, 2);
  tex.addCanvas("burrow", bc);

  // Ebenezer, der Griesgram (WL-AK-98): schwarzer Gehrock, Zylinder, Spazierstock; 1 = Schritt
  for (const v of [0, 1]) {
    const [ec, eg] = canvas(14, 28);
    // Zylinder mit Band
    eg.fillStyle = "#141418";
    eg.fillRect(4, 0, 6, 6);
    eg.fillRect(2, 6, 10, 1);
    eg.fillStyle = "#3a3a44";
    eg.fillRect(4, 4, 6, 1);
    // Gesicht mit grauen Koteletten und mürrischem Blick
    eg.fillStyle = "#efc9a4";
    eg.fillRect(4, 7, 6, 5);
    eg.fillStyle = "#9a9aa2";
    eg.fillRect(3, 8, 1, 4);
    eg.fillRect(10, 8, 1, 4);
    eg.fillStyle = "#1d1d1d";
    eg.fillRect(5, 8, 2, 1);
    eg.fillRect(8, 8, 2, 1);
    eg.fillRect(5, 9, 1, 1);
    eg.fillRect(8, 9, 1, 1);
    eg.fillStyle = "#a0624a";
    eg.fillRect(6, 11, 3, 1);
    // weißer Kragen, schwarzer Gehrock mit Schößen
    eg.fillStyle = "#f4f1ea";
    eg.fillRect(5, 12, 4, 1);
    eg.fillStyle = "#18181c";
    eg.fillRect(3, 13, 8, 9);
    eg.fillRect(2, 20, 3, 3);
    eg.fillRect(9, 20, 3, 3);
    eg.fillStyle = "#2c2c34";
    eg.fillRect(7, 13, 1, 9);
    eg.fillStyle = "#c9a227";
    eg.fillRect(6, 16, 1, 1);
    eg.fillRect(6, 18, 1, 1);
    // Hose und Schuhe
    eg.fillStyle = "#2a2a30";
    if (v) {
      eg.fillRect(4, 22, 2, 5);
      eg.fillRect(8, 22, 2, 4);
    } else {
      eg.fillRect(5, 22, 2, 5);
      eg.fillRect(8, 22, 2, 5);
    }
    eg.fillStyle = "#0b0b0d";
    eg.fillRect(v ? 3 : 4, 27, 3, 1);
    eg.fillRect(8, v ? 26 : 27, 3, 1);
    // Spazierstock mit silbernem Knauf
    eg.fillStyle = "#4a3020";
    eg.fillRect(12, 15, 1, 13);
    eg.fillStyle = "#c8c8d0";
    eg.fillRect(11, 14, 2, 1);
    eg.fillStyle = "#efc9a4";
    eg.fillRect(11, 15, 1, 2);
    tex.addCanvas(`ebenezer${v}`, ec);
  }

  // Schreibtisch mit Computer des Wichtels (WL-AK-97); Bild 1: Bildschirm flackert
  for (const v of [0, 1]) {
    const [dc, dg] = canvas(16, 16);
    // Tischplatte und Beine
    dg.fillStyle = "#8a5a2e";
    dg.fillRect(0, 9, 16, 2);
    dg.fillStyle = "#5b3a1e";
    dg.fillRect(1, 11, 2, 5);
    dg.fillRect(13, 11, 2, 5);
    dg.fillRect(0, 11, 16, 1);
    // Bildschirm: dunkler Rahmen, schwarze Tafel mit gelben Zeilen
    dg.fillStyle = "#3a3a44";
    dg.fillRect(3, 0, 10, 8);
    dg.fillRect(7, 8, 2, 1);
    dg.fillStyle = "#0b0b10";
    dg.fillRect(4, 1, 8, 6);
    dg.fillStyle = v ? "#fff2a8" : "#f6c400";
    dg.fillRect(5, 2, 5, 1);
    dg.fillRect(5, 4, 6, 1);
    dg.fillStyle = v ? "#f6c400" : "#fff2a8";
    dg.fillRect(5, 6, 4, 1);
    // Tastatur
    dg.fillStyle = "#d9d4c7";
    dg.fillRect(4, 8, 3, 1);
    dg.fillRect(9, 8, 4, 1);
    tex.addCanvas(`desk${v}`, dc);
  }

  // Laterne mit Glühwürmchen (WL-AK-71)
  const [lc, lg] = canvas(10, 22);
  lg.fillStyle = "#5b3a1e";
  lg.fillRect(4, 8, 2, 14);
  lg.fillRect(2, 21, 6, 1);
  lg.fillStyle = "#3b2414";
  lg.fillRect(1, 0, 8, 2);
  lg.fillRect(1, 8, 8, 1);
  lg.fillStyle = "rgba(200,230,255,0.55)";
  lg.fillRect(2, 2, 6, 6);
  lg.fillStyle = "#d8f25c";
  lg.fillRect(3, 3, 1, 1);
  lg.fillRect(6, 4, 1, 1);
  lg.fillRect(4, 6, 1, 1);
  tex.addCanvas("lantern", lc);

  const [m, mg] = canvas(10, 9);
  mg.fillStyle = "#f2e8d5";
  mg.fillRect(4, 4, 2, 4);
  mg.fillStyle = "#c0392b";
  mg.fillRect(1, 2, 8, 3);
  mg.fillRect(2, 1, 6, 1);
  mg.fillStyle = "#ffffff";
  mg.fillRect(3, 2, 1, 1);
  mg.fillRect(6, 3, 1, 1);
  tex.addCanvas("mushroom", m);
}

export function addTextures(tex: Phaser.Textures.TextureManager) {
  addTiles(tex);
  addPeaks(tex);
  addHutAndMushroom(tex);
  addTree(tex);
  addBush(tex);
  addFire(tex);
  addAnimals(tex);
  addWreck(tex);
  addDebris(tex);
  addXmasTrees(tex);
  addSnowball(tex);
  addLandscape(tex);
  addSnowVariants(tex);
  // Bau-Vorschau mit kräftigem Rahmen und dunkler Außenkante (WL-AK-83)
  tex.addCanvas("ghost", frameDiamond("rgba(90,220,90,0.22)", "#5cff5c"));
  tex.addCanvas("ghostBad", frameDiamond("rgba(231,76,60,0.25)", "#ff4b3e"));
}

// --- Weihnachtszeit (WL-AK-75/76) ----------------------------------------------------

/** Weihnachtsbaum mit Kugeln und Stern; `gifts` = Zahl der Geschenke darunter (0–2) */
/** Schneeball und sein Schatten (WL-AK-85) */
export function addSnowball(tex: Phaser.Textures.TextureManager) {
  const [c, g] = canvas(5, 5);
  g.fillStyle = "#dfe8f2";
  g.fillRect(0, 1, 5, 3);
  g.fillRect(1, 0, 3, 5);
  g.fillStyle = "#ffffff";
  g.fillRect(1, 1, 2, 2);
  tex.addCanvas("snowball", c);
  const [s2, g2] = canvas(6, 3);
  g2.fillStyle = "rgba(40,50,70,0.35)";
  g2.fillRect(1, 0, 4, 3);
  g2.fillRect(0, 1, 6, 1);
  tex.addCanvas("ballShadow", s2);
}

export function addXmasTrees(tex: Phaser.Textures.TextureManager) {
  for (const gifts of [0, 1, 2]) {
    const [c, g] = canvas(30, 46);
    g.fillStyle = "#6b3f22";
    g.fillRect(13, 36, 4, 8);
    const green = ["#1f5a32", "#2a7140"];
    for (let r = 0; r < 30; r++) {
      const w = Math.round(3 + (r % 10) * 1.3 + Math.floor(r / 10) * 3);
      g.fillStyle = green[r % 3 === 0 ? 1 : 0]!;
      g.fillRect(15 - w, 6 + r, w * 2, 1);
    }
    // Kugeln
    const balls: [number, number, string][] = [
      [10, 14, "#e74c3c"],
      [19, 18, "#f1c40f"],
      [8, 24, "#3498db"],
      [17, 27, "#e74c3c"],
      [23, 31, "#9b59b6"],
      [12, 32, "#f1c40f"],
      [5, 33, "#e67e22"],
    ];
    for (const [x, y, col] of balls) {
      g.fillStyle = col;
      g.fillRect(x, y, 2, 2);
      g.fillStyle = "#ffffff";
      g.fillRect(x, y, 1, 1);
    }
    // Stern
    g.fillStyle = "#ffd84a";
    g.fillRect(14, 1, 2, 6);
    g.fillRect(12, 3, 6, 2);
    g.fillStyle = "#fff6c8";
    g.fillRect(14, 3, 2, 2);
    // Geschenke
    const boxes: [number, number, string, string][] = [
      [5, 39, "#e74c3c", "#f1c40f"],
      [19, 40, "#3498db", "#ffffff"],
    ];
    boxes.slice(0, gifts).forEach(([x, y, col, band]) => {
      g.fillStyle = col;
      g.fillRect(x, y, 6, 6);
      g.fillStyle = band;
      g.fillRect(x + 2, y, 2, 6);
      g.fillRect(x, y + 2, 6, 1);
      g.fillRect(x + 1, y - 1, 1, 1);
      g.fillRect(x + 4, y - 1, 1, 1);
    });
    tex.addCanvas(`xmas${gifts}`, c);
  }
}

/** Schneemann mit Karotten-Nase und Mütze in der Farbe der Figur (ohne Mütze: sie fliegt gerade) */
export function addSnowman(tex: Phaser.Textures.TextureManager, color: string, noHat = false) {
  const key = `snowman${noHat ? "-" : ""}${color}`;
  if (tex.exists(key)) return key;
  if (!tex.exists(`hat${color}`)) {
    const [hc, hg] = canvas(10, 9);
    hg.fillStyle = shade(color, 0.8);
    hg.fillRect(1, 6, 8, 2);
    hg.fillStyle = color;
    hg.fillRect(2, 2, 6, 4);
    hg.fillStyle = "#ffffff";
    hg.fillRect(4, 0, 2, 2);
    tex.addCanvas(`hat${color}`, hc);
  }
  const [c, g] = canvas(22, 30);
  const ball = (cx: number, cy: number, r: number) => {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt(r * r - y * y));
      g.fillStyle = y > r / 3 ? "#d6e2ee" : "#f6f9fc";
      g.fillRect(cx - w, cy + y, w * 2, 1);
    }
  };
  ball(11, 23, 6);
  ball(11, 13, 4);
  // Arme aus Holz
  g.fillStyle = "#6b3f22";
  g.fillRect(2, 14, 5, 1);
  g.fillRect(1, 13, 1, 1);
  g.fillRect(15, 14, 5, 1);
  g.fillRect(20, 13, 1, 1);
  // Gesicht und Knöpfe
  g.fillStyle = "#2b2233";
  g.fillRect(9, 11, 1, 1);
  g.fillRect(12, 11, 1, 1);
  g.fillRect(11, 20, 1, 1);
  g.fillRect(11, 23, 1, 1);
  g.fillStyle = "#e67e22";
  g.fillRect(11, 13, 3, 1);
  // Mütze in der eigenen Farbe
  if (!noHat) {
    g.fillStyle = shade(color, 0.8);
    g.fillRect(7, 8, 8, 2);
    g.fillStyle = color;
    g.fillRect(8, 4, 6, 4);
    g.fillStyle = "#ffffff";
    g.fillRect(10, 2, 2, 2);
  }
  tex.addCanvas(key, c);
  return key;
}

const SNOW_TOP = [244, 248, 252];
/** Schnee-Varianten: Boden-Rauten werden weiß, Bäume und Co. bekommen eine weiße Haube */
export function addSnowVariants(tex: Phaser.Textures.TextureManager) {
  const groundKeys: string[] = [];
  for (const t of [T.GRASS, T.FOREST]) for (let v = 0; v < 3; v++) groundKeys.push(tileKey(t, v));
  const objectKeys = tex
    .getTextureKeys()
    .filter((k) =>
      /^(kiefer|laub|apple|birke|tanne|tree|palme|palmeleer)\d$|^(bush|bushEmpty|hut|burrow)$|^peak\d$/.test(
        k,
      ),
    );
  for (const key of [...groundKeys, ...objectKeys]) {
    const src = tex.get(key).getSourceImage() as HTMLCanvasElement;
    const [c, g] = canvas(src.width, src.height);
    g.drawImage(src, 0, 0);
    const img = g.getImageData(0, 0, src.width, src.height);
    const d = img.data;
    const ground = groundKeys.includes(key);
    for (let x = 0; x < src.width; x++) {
      let fromTop = 0;
      for (let y = 0; y < src.height; y++) {
        const i = (y * src.width + x) * 4;
        if (d[i + 3]! < 10) {
          fromTop = 0;
          continue;
        }
        if (ground) {
          // nur die obere Raute weiß, mit etwas Struktur
          if (y < TH) {
            const k = (x * 7 + y * 13) % 11 === 0 ? 0.6 : 0.82;
            for (let j = 0; j < 3; j++)
              d[i + j] = Math.round(d[i + j]! * (1 - k) + SNOW_TOP[j]! * k);
          }
        } else if (fromTop < 2) {
          for (let j = 0; j < 3; j++) d[i + j] = SNOW_TOP[j]!;
        }
        fromTop++;
      }
    }
    g.putImageData(img, 0, 0);
    tex.addCanvas(`${key}~s`, c);
  }
}

/** Weihnachtsmann im Schlitten mit Rentieren, Rudolph vorn (WL-AK-115); Blick nach rechts */
export const SANTA_TEX = { w: 78, h: 26, nose: { x: 75, y: 10 } };
export function addSanta(tex: Phaser.Textures.TextureManager, frame: 0 | 1) {
  const key = `santa${frame}`;
  if (tex.exists(key)) return key;
  const [c, g] = canvas(SANTA_TEX.w, SANTA_TEX.h);
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  // Leinen vom Schlitten zu den Rentieren
  px(22, 12, 50, 1, "#5a3a1a");
  // Sack mit Geschenken
  px(1, 6, 7, 8, "#8a5a2b");
  px(2, 5, 5, 1, "#8a5a2b");
  px(3, 4, 2, 1, "#c33");
  px(5, 3, 2, 2, "#2e8b57");
  // Weihnachtsmann
  px(8, 1, 5, 3, "#d62828");
  px(13, 0, 2, 2, "#fff");
  px(7, 4, 7, 1, "#fff");
  px(8, 5, 5, 3, "#f1c27d");
  px(11, 6, 1, 1, "#222");
  px(8, 7, 6, 3, "#fff");
  px(7, 9, 8, 5, "#d62828");
  px(7, 11, 8, 1, "#222");
  px(14, 9, 3, 2, "#d62828");
  // Schlitten
  px(0, 13, 22, 7, "#b5121b");
  px(19, 10, 4, 4, "#b5121b");
  px(0, 13, 22, 1, "#e63946");
  px(2, 15, 18, 1, "#f4d35e");
  px(3, 20, 2, 3, "#c9a227");
  px(16, 20, 2, 3, "#c9a227");
  px(0, 23, 24, 1, "#f4d35e");
  px(24, 21, 1, 2, "#f4d35e");
  px(23, 20, 1, 1, "#f4d35e");
  // Rentiere: zwei hintere, Rudolph vorn
  for (const [x0, rudolph] of [
    [28, false],
    [45, false],
    [61, true],
  ] as const) {
    const body = rudolph ? "#a0663a" : "#8b5a2b";
    // Beine (zwei Bilder: gestreckt / angezogen)
    const legs = frame ? [0, 3, 6, 9] : [1, 2, 7, 8];
    for (const l of legs) px(x0 + l, 16, 1, 4, "#5a3a1a");
    px(x0, 11, 11, 5, body);
    px(x0, 15, 11, 1, "#f5e6c8");
    px(x0 - 1, 11, 1, 2, "#f5e6c8");
    // Hals und Kopf
    px(x0 + 9, 8, 3, 4, body);
    px(x0 + 10, 7, 4, 3, body);
    px(x0 + 12, 8, 1, 1, "#222");
    // Geweih
    px(x0 + 10, 3, 1, 4, "#6b4423");
    px(x0 + 9, 3, 1, 1, "#6b4423");
    px(x0 + 11, 4, 1, 1, "#6b4423");
    px(x0 + 12, 2, 1, 5, "#6b4423");
    px(x0 + 13, 3, 1, 1, "#6b4423");
    // Geschirr mit Glöckchen
    px(x0 + 8, 11, 1, 4, "#c62828");
    px(x0 + 8, 13, 1, 1, "#f4d35e");
    // Nase: Rudolph leuchtend rot
    if (rudolph) {
      px(x0 + 13, 9, 2, 2, "#ff2a2a");
      px(x0 + 14, 8, 1, 1, "#ff9a9a");
    } else px(x0 + 14, 9, 1, 1, "#3a2a1a");
  }
  tex.addCanvas(key, c);
  return key;
}

export function addSantaShadow(tex: Phaser.Textures.TextureManager) {
  const key = "santaShadow";
  if (tex.exists(key)) return key;
  const [c, g] = canvas(64, 10);
  g.fillStyle = "#000";
  g.beginPath();
  g.ellipse(32, 5, 31, 4, 0, 0, Math.PI * 2);
  g.fill();
  tex.addCanvas(key, c);
  return key;
}

/** Geschenk vom Schlitten (WL-AK-117): rotes Paket mit goldener Schleife, Glitzer */
export function addGiftBox(tex: Phaser.Textures.TextureManager) {
  const key = "giftBox";
  if (tex.exists(key)) return key;
  const [c, g] = canvas(14, 14);
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  px(1, 5, 12, 9, "#c62828");
  px(1, 5, 12, 1, "#e53935");
  px(1, 12, 12, 2, "#8e1b1b");
  px(6, 5, 2, 9, "#f4d35e");
  px(1, 8, 12, 2, "#f4d35e");
  px(3, 2, 3, 3, "#f4d35e");
  px(8, 2, 3, 3, "#f4d35e");
  px(4, 3, 1, 1, "#c62828");
  px(9, 3, 1, 1, "#c62828");
  px(6, 4, 2, 1, "#f4d35e");
  tex.addCanvas(key, c);
  if (!tex.exists("giftSpark")) {
    const [s, h] = canvas(5, 5);
    h.fillStyle = "#fffbe0";
    h.fillRect(2, 0, 1, 5);
    h.fillRect(0, 2, 5, 1);
    tex.addCanvas("giftSpark", s);
  }
  return key;
}
