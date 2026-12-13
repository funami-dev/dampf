/**
 * Spielfigur als Pixel-Bild (WL-AK-108). Leinwand 14 × 28: die alte 12 × 22-Figur steht um
 * (1, 6) verschoben, oben ist Platz für Hut, Dutt und Afro.
 * Ansichten: „schraeg“ (3/4 nach rechts, wie im Spiel), „vorne“, „hinten“; links = gespiegelt.
 */
import { type Look, hexOf } from "../logic/look.ts";

export const FIG_W = 14;
export const FIG_H = 28;
export type View = "schraeg" | "vorne" | "hinten";

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * f)))
      .toString(16)
      .padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** Zeichnet die Figur in `g` (Leinwand mindestens FIG_W × FIG_H, Maßstab 1) */
/** Farbe des Oberteils (Lieblingsfarbe; Dicke Jacke und Weihnachtspulli haben eigene) */
export const topColor = (color: string, look: Look) =>
  look.top === "dickjacke" ? "#6e5a3a" : look.top === "xmaspulli" ? "#c0392b" : color;

export function drawFigure(
  g: CanvasRenderingContext2D,
  color: string,
  look: Look,
  view: View = "schraeg",
) {
  const R = (x: number, y: number, w: number, h: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(x + 1, y + 6, w, h);
  };
  const skin = hexOf("skin", look.skin);
  const hair = hexOf("hairColor", look.hairColor);
  const legsC = hexOf("legsColor", look.legsColor);
  const shoeC = hexOf("shoesColor", look.shoesColor);
  const front = view !== "hinten";
  // Gesicht: Augen und Mund je nach Ansicht
  const eyes = view === "vorne" ? [5, 7] : [7, 9];
  const mouth = view === "vorne" ? 5 : 7;
  const back = view === "schraeg" ? [3] : view === "vorne" ? [3, 9] : [3, 9];

  // --- Beine ---
  const legs = look.top === "kleid" ? "kleid" : look.legs;
  if (legs === "hose") {
    R(3, 15, 3, 6, legsC);
    R(7, 15, 3, 6, legsC);
  } else if (legs === "kurz") {
    R(3, 15, 3, 2, legsC);
    R(7, 15, 3, 2, legsC);
    R(4, 17, 2, 4, skin);
    R(7, 17, 2, 4, skin);
  } else {
    // Rock bzw. Kleid: Beine darunter
    R(4, 17, 2, 4, skin);
    R(7, 17, 2, 4, skin);
  }
  // --- Schuhe ---
  const shoe = (x: number) => {
    if (look.shoes === "turnschuhe") {
      R(x, 20, 3, 1, shoeC);
      R(x, 21, 3, 1, "#f4f4f4");
    } else if (look.shoes === "stiefel") R(x, 18, 3, 4, shoeC);
    else if (look.shoes === "gummistiefel") {
      R(x, 17, 3, 5, shoeC);
      R(x, 17, 3, 1, shade(shoeC, 1.3));
    } else {
      R(x, 20, 3, 1, skin);
      R(x, 21, 3, 1, shoeC);
    }
  };
  shoe(3);
  shoe(7);

  // --- Oberteil ---
  const top = look.top;
  const body = topColor(color, look);
  const tee = top === "tshirt" || top === "dino" || top === "ananas" || top === "rakete";
  if (legs === "rock") {
    R(3, 15, 7, 1, legsC);
    R(2, 16, 9, 2, legsC);
  }
  if (top === "kleid") {
    R(3, 15, 7, 1, body);
    R(2, 16, 9, 2, body);
  }
  if (top === "dickjacke") {
    R(1, 8, 11, 8, body);
    R(0, 9, 1, 5, body);
    R(12, 9, 1, 5, body);
    R(1, 10, 11, 1, shade(body, 0.75));
    R(1, 13, 11, 1, shade(body, 0.75));
    R(3, 8, 7, 1, "#f1ece0"); // Fellkragen
  } else {
    R(2, 8, 9, 8, body);
    R(1, 9, 1, 5, tee ? skin : body);
    R(11, 9, 1, 5, tee ? skin : body);
    if (tee) {
      R(1, 9, 1, 2, body);
      R(11, 9, 1, 2, body);
    }
  }
  if (front) {
    if (top === "jacke") R(6, 8, 1, 8, shade(body, 0.7));
    if (top === "hoodie") {
      R(4, 12, 5, 2, shade(body, 0.8));
      R(5, 8, 1, 3, "#f4f4f4");
      R(7, 8, 1, 3, "#f4f4f4");
    }
    if (top === "hemd") {
      R(5, 8, 3, 1, "#f4f4f4");
      R(6, 10, 1, 1, shade(body, 1.35));
      R(6, 12, 1, 1, shade(body, 1.35));
    }
    if (top === "kleid") R(2, 11, 9, 1, shade(body, 0.75));
    if (top === "xmaspulli") {
      for (let x = 2; x <= 10; x++) R(x, x % 2 ? 12 : 13, 1, 1, "#f4f4f4");
      R(6, 9, 1, 1, "#2e8b3a");
      R(5, 10, 3, 1, "#2e8b3a");
      R(6, 8, 1, 1, "#f1c40f");
    }
    if (top === "dino") {
      R(5, 10, 3, 2, "#3fae4a");
      R(8, 9, 2, 2, "#3fae4a");
      R(5, 12, 1, 1, "#3fae4a");
      R(7, 12, 1, 1, "#3fae4a");
    }
    if (top === "ananas") {
      R(5, 9, 3, 1, "#2e8b3a");
      R(5, 10, 3, 3, "#f1c40f");
      R(6, 11, 1, 1, "#c98a12");
    }
    if (top === "rakete") {
      R(6, 9, 1, 1, "#e74c3c");
      R(5, 10, 3, 2, "#f4f4f4");
      R(5, 12, 1, 1, "#e74c3c");
      R(7, 12, 1, 1, "#e74c3c");
    }
  } else if (top === "hoodie") R(4, 8, 5, 3, shade(body, 0.8));
  // Hände
  if (top !== "dickjacke") {
    R(1, 13, 1, 1, skin);
    R(11, 13, 1, 1, skin);
  } else {
    R(0, 13, 1, 1, skin);
    R(12, 13, 1, 1, skin);
  }
  if (look.scarf) {
    R(3, 7, 7, 2, "#d64541");
    R(4, 7, 1, 2, "#f4f4f4");
    R(7, 7, 1, 2, "#f4f4f4");
    if (front) R(view === "vorne" ? 4 : 8, 9, 2, 2, "#d64541");
  }

  // --- Haare hinten (lang, Zöpfe, Pferdeschwanz liegen hinter bzw. neben dem Kopf) ---
  const hairStyle = look.hair;
  if (hairStyle === "lang") for (const x of back) R(x === 3 ? 2 : 9, 3, 2, 8, hair);
  if (hairStyle === "zoepfe")
    for (const x of view === "schraeg" ? [2] : [2, 10]) {
      R(x, 5, 1, 6, hair);
      R(x, 11, 1, 1, "#e74c3c");
    }
  if (hairStyle === "zopf") {
    if (view === "hinten") R(6, 3, 1, 6, hair);
    else R(1, 3, 2, 6, hair);
  }
  if (hairStyle === "afro") {
    R(1, -1, 11, 7, hair);
    R(2, -2, 9, 1, hair);
  }

  // --- Kopf ---
  R(3, 2, 7, 6, skin);
  if (front) {
    for (const x of eyes) R(x, 4, 1, 1, hexOf("eyes", look.eyes));
    // Bart
    const beard = look.beard;
    const bc = hair;
    if (beard === "stoppeln") {
      g.globalAlpha = 0.45;
      R(view === "vorne" ? 4 : 5, 6, 5, 2, bc);
      g.globalAlpha = 1;
    } else if (beard === "schnurrbart") R(mouth, 6, 3, 1, bc);
    else if (beard === "kinnbart") R(mouth, 7, 3, 1, bc);
    else if (beard === "vollbart") {
      R(view === "vorne" ? 3 : 4, 5, view === "vorne" ? 7 : 6, 1, bc);
      R(view === "vorne" ? 3 : 4, 6, view === "vorne" ? 7 : 6, 2, bc);
      R(mouth, 6, 3, 1, shade(skin, 0.8));
    }
    // Brille
    const gl = look.glasses;
    if (gl === "sonnenbrille") {
      R(eyes[0]! - 1, 4, eyes[1]! - eyes[0]! + 3, 1, "#111");
      R(eyes[0]!, 3, 1, 1, "#111");
      R(eyes[1]!, 3, 1, 1, "#111");
      R(eyes[1]! + 1, 4, 1, 1, "#5d6d7e");
    } else if (gl === "rund" || gl === "eckig") {
      const fc = gl === "rund" ? "#8a6a2f" : "#222";
      for (const x of eyes) {
        R(x - 1, 4, 1, 1, fc);
        if (gl === "eckig") R(x - 1, 3, 3, 1, fc);
      }
      R(eyes[1]! + 1, 4, 1, 1, fc);
    }
  }

  // --- Haare oben ---
  const H = (x: number, y: number, w: number, h: number) => R(x, y, w, h, hair);
  const cover = !front; // von hinten deckt das Haar den Hinterkopf
  switch (hairStyle) {
    case "kurz":
    case "zopf":
    case "zoepfe":
    case "lang":
      H(3, 1, 7, 2);
      for (const x of back) H(x, 3, 1, 2);
      if (cover) H(3, 3, 7, 3);
      break;
    case "stoppeln":
      g.globalAlpha = 0.75;
      H(3, 2, 7, 1);
      if (cover) H(3, 3, 7, 2);
      g.globalAlpha = 1;
      break;
    case "scheitel":
      H(3, 1, 7, 2);
      if (front) H(view === "vorne" ? 3 : 6, 3, view === "vorne" ? 4 : 4, 1);
      for (const x of back) H(x, 3, 1, 2);
      if (cover) H(3, 3, 7, 3);
      break;
    case "dutt":
      H(3, 1, 7, 2);
      H(5, -1, 3, 2);
      for (const x of back) H(x, 3, 1, 1);
      if (cover) H(3, 3, 7, 3);
      break;
    case "locken":
      H(2, 1, 9, 2);
      for (let x = 2; x <= 10; x += 2) H(x, 0, 1, 1);
      for (const x of back) H(x === 3 ? 2 : 10, 3, 1, 4);
      if (cover) H(2, 3, 9, 4);
      break;
    case "afro":
      if (front) R(3, 3, 7, 1, hair);
      if (cover) H(2, 2, 9, 5);
      break;
    case "iro":
      H(5, -2, 2, 4);
      if (cover) H(5, 2, 2, 4);
      break;
    case "glatze":
      R(4, 2, 1, 1, shade(skin, 1.15));
      break;
  }

  // --- Kopfbedeckung ---
  switch (look.hat) {
    case "cap":
      R(3, 0, 7, 3, "#d63a3a");
      if (view === "schraeg") R(9, 2, 3, 1, "#a82c2c");
      else if (view === "vorne") R(3, 2, 7, 1, "#a82c2c");
      break;
    case "muetze":
      R(3, -1, 7, 4, "#2e86c1");
      R(3, 2, 7, 1, "#5dade2");
      R(6, -2, 1, 1, "#f4f4f4");
      break;
    case "stirnband":
      R(3, 2, 7, 1, "#e74c3c");
      break;
    case "sonnenhut":
      R(4, -1, 5, 3, "#e8cf8a");
      R(4, 1, 5, 1, "#c0392b");
      R(1, 2, 11, 1, "#d9bb6c");
      break;
    case "schleife":
      R(2, 0, 3, 2, "#ff6fae");
      R(3, 0, 1, 2, "#d94c8c");
      break;
    case "zipfelmuetze":
      R(3, 0, 7, 2, "#c0392b");
      R(3, -2, 5, 2, "#c0392b");
      R(1, -3, 4, 1, "#c0392b");
      R(0, -3, 1, 2, "#f4f4f4");
      R(3, 2, 7, 1, "#f4f4f4");
      break;
    case "weihnachtsmuetze":
      R(3, -2, 7, 3, "#d62828");
      R(8, -3, 3, 1, "#d62828");
      R(10, -2, 1, 1, "#d62828");
      R(10, -1, 2, 2, "#f4f4f4");
      R(2, 1, 9, 2, "#f4f4f4");
      break;
    case "zylinder":
      R(4, -5, 5, 7, "#1b1b1f");
      R(4, 0, 5, 1, "#7b1e1e");
      R(2, 2, 9, 1, "#1b1b1f");
      break;
  }
}

/** Leinwand mit der Figur in `scale`-facher Größe; links = gespiegelte Schrägansicht */
export function figureCanvas(
  color: string,
  look: Look,
  scale = 1,
  dir: "vorne" | "rechts" | "hinten" | "links" = "rechts",
): HTMLCanvasElement {
  const small = document.createElement("canvas");
  small.width = FIG_W;
  small.height = FIG_H;
  const sg = small.getContext("2d")!;
  drawFigure(sg, color, look, dir === "vorne" ? "vorne" : dir === "hinten" ? "hinten" : "schraeg");
  const big = document.createElement("canvas");
  big.width = FIG_W * scale;
  big.height = FIG_H * scale;
  const bg = big.getContext("2d")!;
  bg.imageSmoothingEnabled = false;
  if (dir === "links") {
    bg.translate(big.width, 0);
    bg.scale(-1, 1);
  }
  bg.drawImage(small, 0, 0, big.width, big.height);
  return big;
}
