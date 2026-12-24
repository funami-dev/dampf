// Comic-Baukasten für das Dampf-Magazin (Spec 005): Chibi-Figuren und Requisiten als SVG.
// Stil wie das Hero-Banner: dicke dunkle Konturen, runde Formen, kräftige Farben.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const INK = "#15151c";
const o = (w = 6) =>
  `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const FONT = "Fredoka, 'Comic Neue', Arial Rounded MT Bold, sans-serif";

export const svg = (w: number, h: number, body: string, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>`;
export const g = (x: number, y: number, s: number, body: string, flip = false) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${body}</g>`;

/** zufällige, aber feste Werte (jede Zeichnung sieht bei jedem Bauen gleich aus) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const eye = (x: number, y: number, r = 10, look = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="${INK}"/><circle cx="${x + look}" cy="${y - 4}" r="${r * 0.38}" fill="#fff"/>`;

export interface Look {
  skin?: string;
  hair?: string;
  hairStyle?: "kurz" | "wuschel" | "lang" | "zopf" | "glatze";
  top?: string;
  bottom?: string;
  shoes?: string;
  hat?: "wichtel" | "krone" | "kapitaen" | "pilot" | "koch" | "muetze" | "zylinder";
  hatColor?: string;
  arm?: "winken" | "unten" | "jubeln" | "zeigen";
  face?: "lachen" | "grinsen" | "staunen" | "grummel";
  scarf?: string;
  beard?: string;
  bow?: boolean;
}

/** Chibi-Figur, Füße bei (0,0), etwa 420 Einheiten hoch */
export function figure(l: Look = {}): string {
  const skin = l.skin ?? "#f3d2b5";
  const top = l.top ?? "#2f8fe0";
  const p: string[] = [];
  const P = (s: string) => p.push(s);
  P(`<ellipse cx="0" cy="8" rx="64" ry="12" fill="#000" opacity="0.15"/>`);
  // Beine und Schuhe
  P(
    `<rect x="-28" y="-44" width="22" height="46" rx="7" fill="${l.bottom ?? "#26324d"}" ${o(5)}/><rect x="6" y="-44" width="22" height="46" rx="7" fill="${l.bottom ?? "#26324d"}" ${o(5)}/>`,
  );
  P(
    `<ellipse cx="-18" cy="2" rx="19" ry="10" fill="${l.shoes ?? "#6a3a1a"}" ${o(4)}/><ellipse cx="18" cy="2" rx="19" ry="10" fill="${l.shoes ?? "#6a3a1a"}" ${o(4)}/>`,
  );
  // Körper
  P(`<path d="M-48 -34 Q -52 -122 0 -125 Q 52 -122 48 -34 Z" fill="${top}" ${o(6)}/>`);
  if (l.bow)
    P(
      `<path d="M0 -112 l-18 -10 v20 Z M0 -112 l18 -10 v20 Z" fill="${INK}"/><circle cx="0" cy="-112" r="5" fill="${INK}"/>`,
    );
  // Arme
  const arm = (d: string) =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${top}" stroke-width="15" stroke-linecap="round"/>`;
  const hand = (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="14" fill="${skin}" ${o(5)}/>`;
  const a = l.arm ?? "unten";
  if (a === "winken") {
    P(arm("M40 -105 Q 74 -140 80 -185") + hand(82, -196));
    P(arm("M-40 -100 Q -60 -76 -56 -54") + hand(-56, -46));
  } else if (a === "jubeln") {
    P(arm("M40 -105 Q 74 -140 80 -185") + hand(82, -196));
    P(arm("M-40 -105 Q -74 -140 -80 -185") + hand(-82, -196));
  } else if (a === "zeigen") {
    P(arm("M40 -100 Q 80 -110 112 -120") + hand(122, -122));
    P(arm("M-40 -100 Q -60 -76 -56 -54") + hand(-56, -46));
  } else {
    P(arm("M40 -100 Q 60 -76 56 -54") + hand(56, -46));
    P(arm("M-40 -100 Q -60 -76 -56 -54") + hand(-56, -46));
  }
  if (l.scarf)
    P(
      `<path d="M-40 -120 Q 0 -104 40 -120 L38 -104 Q 0 -88 -38 -104 Z" fill="${l.scarf}" ${o(5)}/>`,
    );
  // Kopf
  const hy = -190;
  const hair = l.hair ?? "#6a3d1e";
  if (l.hairStyle === "lang")
    P(
      `<path d="M-70 ${hy} Q -82 ${hy + 90} -50 ${hy + 100} L50 ${hy + 100} Q 82 ${hy + 90} 70 ${hy} Z" fill="${hair}" ${o(5)}/>`,
    );
  P(`<circle cx="0" cy="${hy}" r="68" fill="${skin}" ${o(6)}/>`);
  const hs = l.hairStyle ?? "kurz";
  if (hs === "kurz" || hs === "lang" || hs === "zopf")
    P(
      `<path d="M-68 ${hy - 4} Q -72 ${hy - 76} 0 ${hy - 74} Q 74 ${hy - 76} 68 ${hy - 4} Q 42 ${hy - 40} 10 ${hy - 34} Q -20 ${hy - 50} -30 ${hy - 30} Q -50 ${hy - 34} -68 ${hy - 4} Z" fill="${hair}" ${o(5)}/>`,
    );
  if (hs === "wuschel")
    P(
      `<path d="M-70 ${hy} Q -90 ${hy - 50} -55 ${hy - 70} Q -40 ${hy - 100} -5 ${hy - 82} Q 25 ${hy - 104} 50 ${hy - 76} Q 90 ${hy - 60} 70 ${hy} Q 50 ${hy - 36} 20 ${hy - 40} Q -10 ${hy - 26} -30 ${hy - 40} Q -55 ${hy - 30} -70 ${hy} Z" fill="${hair}" ${o(5)}/>`,
    );
  if (hs === "zopf")
    P(
      `<ellipse cx="78" cy="${hy + 40}" rx="16" ry="30" fill="${hair}" ${o(5)}/><ellipse cx="-78" cy="${hy + 40}" rx="16" ry="30" fill="${hair}" ${o(5)}/><circle cx="78" cy="${hy + 12}" r="7" fill="#e04b4b"/><circle cx="-78" cy="${hy + 12}" r="7" fill="#e04b4b"/>`,
    );
  // Gesicht
  const face = l.face ?? "lachen";
  if (face === "grummel") {
    P(eye(-24, hy + 8, 8, -2) + eye(24, hy + 8, 8, -2));
    P(
      `<path d="M-44 ${hy - 16} L-10 ${hy - 4}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M44 ${hy - 16} L10 ${hy - 4}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`,
    );
    P(
      `<path d="M-14 ${hy + 40} Q 0 ${hy + 30} 14 ${hy + 40}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    );
  } else {
    P(eye(-24, hy + 10, 10, 4) + eye(26, hy + 10, 10, 4));
    if (face === "staunen")
      P(`<ellipse cx="2" cy="${hy + 42}" rx="11" ry="14" fill="#a8323a" ${o(4)}/>`);
    else if (face === "grinsen")
      P(
        `<path d="M-20 ${hy + 34} Q 2 ${hy + 50} 24 ${hy + 34}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      );
    else P(`<path d="M-16 ${hy + 34} Q 4 ${hy + 58} 24 ${hy + 34} Z" fill="#a8323a" ${o(4)}/>`);
    P(
      `<ellipse cx="-42" cy="${hy + 32}" rx="11" ry="7" fill="#ff9a9a" opacity="0.7"/><ellipse cx="46" cy="${hy + 32}" rx="11" ry="7" fill="#ff9a9a" opacity="0.7"/>`,
    );
  }
  if (l.beard)
    P(
      `<path d="M-60 ${hy + 10} Q -64 ${hy + 90} 0 ${hy + 98} Q 64 ${hy + 90} 60 ${hy + 10} Q 30 ${hy + 34} 0 ${hy + 30} Q -30 ${hy + 34} -60 ${hy + 10} Z" fill="${l.beard}" ${o(5)}/><path d="M-18 ${hy + 36} q 18 -10 36 0" fill="none" stroke="${INK}" stroke-width="4"/>`,
    );
  // Hüte
  const hc = l.hatColor ?? "#d63a3a";
  if (l.hat === "wichtel")
    P(
      `<path d="M-74 ${hy - 20} Q -40 ${hy - 190} 60 ${hy - 200} Q 20 ${hy - 120} 74 ${hy - 20} Z" fill="${hc}" ${o(6)}/><circle cx="64" cy="${hy - 204}" r="16" fill="#fff" ${o(5)}/><rect x="-80" y="${hy - 34}" width="160" height="24" rx="12" fill="#fff" ${o(5)}/>`,
    );
  if (l.hat === "krone")
    P(
      `<path d="M-50 ${hy - 50} L-56 ${hy - 110} L-26 ${hy - 80} L0 ${hy - 120} L26 ${hy - 80} L56 ${hy - 110} L50 ${hy - 50} Z" fill="#ffd23f" ${o(5)}/><circle cx="0" cy="${hy - 70}" r="7" fill="#e04b4b"/>`,
    );
  if (l.hat === "kapitaen" || l.hat === "pilot")
    P(
      `<path d="M-70 ${hy - 40} Q -66 ${hy - 104} 0 ${hy - 106} Q 66 ${hy - 104} 70 ${hy - 40} Z" fill="${l.hat === "pilot" ? "#1e2a4a" : "#ffffff"}" ${o(6)}/><path d="M-74 ${hy - 40} Q 0 ${hy - 20} 74 ${hy - 40} L70 ${hy - 26} Q 0 ${hy - 6} -70 ${hy - 26} Z" fill="${INK}"/><circle cx="0" cy="${hy - 70}" r="12" fill="#ffd23f" ${o(4)}/>`,
    );
  if (l.hat === "koch")
    P(
      `<path d="M-50 ${hy - 50} Q -90 ${hy - 110} -40 ${hy - 130} Q -10 ${hy - 170} 30 ${hy - 140} Q 90 ${hy - 130} 50 ${hy - 50} Z" fill="#fff" ${o(6)}/>`,
    );
  if (l.hat === "muetze")
    P(
      `<path d="M-68 ${hy - 20} Q -70 ${hy - 110} 0 ${hy - 112} Q 70 ${hy - 110} 68 ${hy - 20} Z" fill="${hc}" ${o(6)}/><circle cx="0" cy="${hy - 118}" r="18" fill="#fff" ${o(5)}/>`,
    );
  if (l.hat === "zylinder")
    P(
      `<rect x="-80" y="${hy - 62}" width="160" height="18" rx="9" fill="#1d1d26" ${o(6)}/><path d="M-50 ${hy - 60} L-46 ${hy - 160} L46 ${hy - 160} L50 ${hy - 60} Z" fill="#1d1d26" ${o(6)}/><rect x="-49" y="${hy - 88}" width="98" height="16" fill="#7a1f2a"/>`,
    );
  return p.join("");
}

/** Bär mit Kochmütze (Knobel-Insel) */
export function bear(): string {
  return `<ellipse cx="0" cy="8" rx="70" ry="12" fill="#000" opacity="0.15"/>
<path d="M-60 -30 Q -66 -140 0 -142 Q 66 -140 60 -30 Q 50 6 0 6 Q -50 6 -60 -30 Z" fill="#a8693a" ${o(6)}/>
<ellipse cx="0" cy="-60" rx="34" ry="40" fill="#e8c8a0"/>
<path d="M-34 -120 Q 0 -100 34 -120 L 24 -96 Q 0 -84 -24 -96 Z" fill="#e04b4b" ${o(4)}/>
<circle cx="-48" cy="-250" r="24" fill="#a8693a" ${o(5)}/><circle cx="48" cy="-250" r="24" fill="#a8693a" ${o(5)}/>
<circle cx="0" cy="-190" r="70" fill="#a8693a" ${o(6)}/>
<ellipse cx="0" cy="-168" rx="30" ry="22" fill="#e8c8a0" ${o(4)}/><ellipse cx="0" cy="-178" rx="11" ry="8" fill="${INK}"/>
${eye(-26, -200, 9, 3)}${eye(26, -200, 9, 3)}
<path d="M-12 -156 Q 0 -146 12 -156" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
<path d="M-50 -240 Q -90 -300 -40 -320 Q -10 -360 30 -330 Q 90 -320 50 -240 Z" fill="#fff" ${o(6)}/>`;
}

/** Katze (Wichtelhaus-Haustier) */
export function cat(color = "#f0a050"): string {
  return `<ellipse cx="0" cy="6" rx="46" ry="9" fill="#000" opacity="0.15"/>
<path d="M50 -20 Q 90 -40 80 -90" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M50 -20 Q 90 -40 80 -90" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"/>
<ellipse cx="0" cy="-30" rx="52" ry="36" fill="${color}" ${o(5)}/>
<path d="M-50 -110 L-46 -150 L-20 -122 Z M50 -110 L46 -150 L20 -122 Z" fill="${color}" ${o(5)}/>
<circle cx="0" cy="-95" r="48" fill="${color}" ${o(5)}/>
${eye(-18, -98, 7, 2)}${eye(18, -98, 7, 2)}
<path d="M-6 -80 L0 -74 L6 -80 Z" fill="#e06a7a"/><path d="M-40 -78 h-22 M-40 -70 h-20 M40 -78 h22 M40 -70 h20" stroke="${INK}" stroke-width="3"/>`;
}

/** Figuren aus dem Himmelhüpfer (vorhandene SVGs), Füße bei (0,0), Höhe h */
export function hopper(name: "mauli" | "schweini" | "matti", h = 300): string {
  const file = join(
    import.meta.dirname,
    `../../games/himmelhuepfer/public/assets/figur-${name}.svg`,
  );
  const raw = readFileSync(file, "utf8").replace(/<\?xml[^>]*>/, "");
  const w = (h * 96) / 128;
  return raw.replace(
    /<svg([^>]*?)width="96" height="128"/,
    `<svg$1 x="${-w / 2}" y="${-h}" width="${w}" height="${h}"`,
  );
}

// --- Requisiten (Fußpunkt bzw. Mitte bei 0,0) ---
export const palm = () =>
  `<path d="M-20 0 C -30 -80 -10 -140 30 -190 L48 -180 C 12 -130 -4 -70 4 0 Z" fill="#8a5a32" ${o(5)}/>` +
  [
    [-90, 10],
    [-60, -40],
    [20, -55],
    [80, -20],
    [95, 30],
  ]
    .map(
      ([dx, dy]) =>
        `<path d="M38 -188 Q ${38 + dx! * 0.5} ${-188 + dy! - 30} ${38 + dx!} ${-188 + dy!} Q ${38 + dx! * 0.5} ${-188 + dy! - 5} 38 -180 Z" fill="#2f8a4a" ${o(5)}/>`,
    )
    .join("") +
  `<circle cx="30" cy="-176" r="11" fill="#7a4a22" ${o(4)}/><circle cx="50" cy="-172" r="11" fill="#7a4a22" ${o(4)}/>`;

export const campfire = () =>
  `<ellipse cx="0" cy="6" rx="70" ry="12" fill="#000" opacity="0.15"/>
<path d="M-60 0 L50 -20 M-50 -20 L60 0" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M-60 0 L50 -20 M-50 -20 L60 0" stroke="#8a5a32" stroke-width="12" stroke-linecap="round"/>
<path d="M0 -20 Q -50 -60 -20 -110 Q -10 -80 0 -90 Q 0 -140 30 -150 Q 20 -110 40 -90 Q 60 -60 0 -20 Z" fill="#ff8a2a" ${o(5)}/>
<path d="M0 -26 Q -24 -50 -8 -80 Q 0 -62 10 -70 Q 20 -50 0 -26 Z" fill="#ffd23f"/>`;

export const tent = (c = "#e0a040") =>
  `<path d="M-110 0 L0 -150 L110 0 Z" fill="${c}" ${o(6)}/><path d="M0 -150 L-30 0 L30 0 Z" fill="#7a4a22" ${o(5)}/>`;

export const ferry = (name = "FRISIA") =>
  `<path d="M-200 -40 L200 -40 L170 20 L-180 20 Z" fill="#ffffff" ${o(6)}/>
<rect x="-180" y="-40" width="370" height="16" fill="#2e5f9a"/>
<path d="M-140 -40 L-140 -110 L120 -110 L150 -40 Z" fill="#f4f4f4" ${o(6)}/>
${[-110, -60, -10, 40, 90].map((x) => `<rect x="${x}" y="-95" width="34" height="26" rx="5" fill="#8fd0f0" ${o(3)}/>`).join("")}
<rect x="-40" y="-150" width="60" height="40" fill="#e04b4b" ${o(5)}/>
<text x="0" y="5" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="26" fill="${INK}">${name}</text>`;

export const lander = () =>
  `<path d="M-40 0 L-60 50 M40 0 L60 50 M-80 50 h40 M40 50 h40" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
<rect x="-55" y="-30" width="110" height="40" rx="8" fill="#ffb020" ${o(6)}/>
<path d="M-40 -30 Q -40 -90 0 -92 Q 40 -90 40 -30 Z" fill="#e8eef4" ${o(6)}/>
<circle cx="0" cy="-58" r="16" fill="#8fd0f0" ${o(4)}/>
<path d="M-14 14 Q 0 70 14 14" fill="#ff8a2a" ${o(4)}/>`;

export const plane = (c = "#ffffff", tail = "#2f5fd0") =>
  `<path d="M-160 0 Q -170 -30 -120 -32 L140 -32 Q 190 -28 190 -6 Q 190 14 150 16 L-120 16 Q -160 16 -160 0 Z" fill="${c}" ${o(6)}/>
<path d="M-120 -32 L-160 -100 L-110 -100 L-60 -32 Z" fill="${tail}" ${o(6)}/>
<path d="M-20 0 L-80 70 L-30 70 L60 0 Z" fill="#d8dee6" ${o(5)}/>
${[-80, -50, -20, 10, 40, 70, 100].map((x) => `<circle cx="${x}" cy="-12" r="8" fill="#8fd0f0" ${o(3)}/>`).join("")}
<path d="M150 -24 Q 176 -22 182 -8 L150 -8 Z" fill="#8fd0f0" ${o(3)}/>`;

export const bus = () =>
  `<rect x="-200" y="-150" width="400" height="140" rx="22" fill="#e8b400" ${o(6)}/>
<rect x="-200" y="-60" width="400" height="22" fill="#d63a3a"/>
${[-170, -100, -30, 40].map((x) => `<rect x="${x}" y="-130" width="56" height="54" rx="8" fill="#8fd0f0" ${o(4)}/>`).join("")}
<rect x="120" y="-130" width="60" height="110" rx="8" fill="#8fd0f0" ${o(4)}/>
<rect x="-60" y="-178" width="120" height="30" rx="6" fill="${INK}"/><text x="0" y="-155" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="24" fill="#ffd23f">O3</text>
<circle cx="-120" cy="-8" r="30" fill="#333" ${o(5)}/><circle cx="-120" cy="-8" r="12" fill="#bbb"/><circle cx="120" cy="-8" r="30" fill="#333" ${o(5)}/><circle cx="120" cy="-8" r="12" fill="#bbb"/>`;

export const stopSign = () =>
  `<rect x="-6" y="-260" width="12" height="260" fill="#8a9096" ${o(4)}/>
<circle cx="0" cy="-260" r="44" fill="#f6c400" ${o(5)}/><circle cx="0" cy="-260" r="34" fill="#1e8a3c"/>
<text x="0" y="-244" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="46" fill="#f6c400">H</text>`;

export const bulb = (on = true) =>
  `${on ? `<circle cx="0" cy="-60" r="70" fill="#ffe680" opacity="0.5"/>` : ""}
<path d="M-40 -60 Q -40 -110 0 -110 Q 40 -110 40 -60 Q 40 -36 22 -20 L-22 -20 Q -40 -36 -40 -60 Z" fill="${on ? "#ffe14a" : "#e8eef4"}" ${o(6)}/>
<rect x="-24" y="-20" width="48" height="26" rx="5" fill="#9aa0a8" ${o(5)}/>`;

export const battery = () =>
  `<rect x="-70" y="-50" width="140" height="70" rx="12" fill="#2f8a4a" ${o(6)}/><rect x="70" y="-28" width="16" height="26" rx="4" fill="#9aa0a8" ${o(4)}/>
<text x="-30" y="-2" font-family="${FONT}" font-weight="700" font-size="40" fill="#fff">+</text><text x="24" y="-2" font-family="${FONT}" font-weight="700" font-size="40" fill="#fff">−</text>`;

export const pancakes = (n = 4) =>
  Array.from({ length: n }, (_, i) => {
    const w = 60 + (n - i) * 24;
    return `<ellipse cx="0" cy="${-i * 30}" rx="${w}" ry="20" fill="#e8b060" ${o(5)}/>`;
  }).join("") + `<ellipse cx="0" cy="${-n * 30 + 14}" rx="26" ry="8" fill="#ffe08a"/>`;

export const cloud = (w = 220) =>
  `<path d="M${-w / 2} 0 Q ${-w / 2 - 20} -50 ${-w / 4} -50 Q ${-w / 6} -100 ${w / 8} -80 Q ${w / 2} -100 ${w / 2} -40 Q ${w / 2 + 30} 0 ${w / 2 - 20} 0 Z" fill="#ffffff" ${o(5)}/>`;

export const sparkle = (s = 20, c = "#fff3b0") =>
  `<path d="M0 ${-s} L${s * 0.25} ${-s * 0.25} L${s} 0 L${s * 0.25} ${s * 0.25} L0 ${s} L${-s * 0.25} ${s * 0.25} L${-s} 0 L${-s * 0.25} ${-s * 0.25} Z" fill="${c}"/>`;

export function star(r = 40, c = "#ffd23f"): string {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const rr = k % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    pts.push(`${(rr * Math.cos(a)).toFixed(1)},${(rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${c}" ${o(5)}/>`;
}

/** Bildschirm mit einem freundlichen KI-Helfer (Funkelstern) und Code-Zeilen */
export const computer = (code = true) =>
  `<rect x="-160" y="-230" width="320" height="210" rx="16" fill="#26324d" ${o(6)}/>
<rect x="-140" y="-210" width="280" height="170" rx="8" fill="#0f1726"/>
${code ? [0, 1, 2, 3, 4].map((i) => `<rect x="${-120 + (i % 2) * 20}" y="${-192 + i * 28}" width="${[160, 120, 190, 90, 140][i]}" height="12" rx="6" fill="${["#7ee081", "#4fc3f7", "#ffd23f", "#ff9ff3", "#7ee081"][i]}"/>`).join("") : ""}
<rect x="-30" y="-20" width="60" height="30" fill="#9aa0a8" ${o(5)}/><rect x="-90" y="8" width="180" height="18" rx="8" fill="#9aa0a8" ${o(5)}/>`;

/** Der KI-Helfer als Funkel-Figur mit Gesicht */
export const helper = () =>
  `<g>${star(70, "#ffb84a")}${eye(-16, -4, 7, 2)}${eye(16, -4, 7, 2)}<path d="M-10 16 Q 0 26 10 16" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;

/** Blatt mit Checkliste (Spec / Tests) */
export const checklist = (ticks = [true, true, false], title = "PLAN") =>
  `<path d="M-110 -150 h190 l30 30 v240 h-220 Z" fill="#fffaf0" ${o(6)}/>
<text x="-80" y="-104" font-family="${FONT}" font-weight="700" font-size="34" fill="${INK}">${title}</text>
${ticks
  .map(
    (t, i) =>
      `<rect x="-86" y="${-70 + i * 56}" width="30" height="30" rx="5" fill="#fff" ${o(4)}/>${t ? `<path d="M-80 ${-56 + i * 56} l10 10 l18 -22" fill="none" stroke="#2f8a4a" stroke-width="7" stroke-linecap="round"/>` : ""}<rect x="-44" y="${-62 + i * 56}" width="${110 - i * 12}" height="12" rx="6" fill="#c8ced8"/>`,
  )
  .join("")}`;

/** Sprechblase; (x,y) = linke obere Ecke, Schwanz zeigt nach (tx,ty) */
export function bubble(
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  tx: number,
  ty: number,
  size = 34,
): string {
  const cx = Math.max(x + 50, Math.min(x + w - 50, tx + (x + w / 2 - tx) * 0.35));
  const by = ty > y + h ? y + h : y;
  const lines = text.split("\n");
  const tail = `<path d="M${cx - 26} ${by} L${tx} ${ty} L${cx + 26} ${by} Z" fill="#fff" ${o(6)}/>`;
  return `${tail}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="#fff" ${o(6)}/>
<path d="M${cx - 21} ${by} L${cx + 21} ${by}" stroke="#fff" stroke-width="8"/>
${lines
  .map(
    (t, i) =>
      `<text x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.35}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}" fill="${INK}">${t}</text>`,
  )
  .join("")}`;
}

export const ground = (w: number, y: number, h: number, c = "#7ac25a") =>
  `<path d="M0 ${y} Q ${w * 0.25} ${y - 30} ${w * 0.5} ${y} T ${w} ${y} V ${y + h} H 0 Z" fill="${c}" ${o(6)}/>`;
