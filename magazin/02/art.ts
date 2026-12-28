// Comic-Bilder für Ausgabe 2 (Spec 005): Titelbild „Willkommen auf Töwerland!“, kleine Requisiten
// und die Tidekurve für das Rätsel (aus fakten.json, Modell aus dem Spiel).
import {
  FONT,
  INK,
  bubble,
  cloud,
  ferry,
  figure,
  g,
  plane,
  rng,
  sparkle,
  svg,
  type Look,
} from "../kit/comic.ts";

const o = (w = 6) =>
  `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const LOOKS = {
  buergermeisterin: {
    hairStyle: "lang",
    hair: "#6a3a1a",
    top: "#2f5fd0",
    bottom: "#26324d",
    scarf: "#ffd23f",
    arm: "winken",
    face: "lachen",
  },
  kapitaen: {
    hat: "kapitaen",
    top: "#1f3d6b",
    bottom: "#1f2a40",
    beard: "#e8e8e8",
    arm: "zeigen",
    face: "staunen",
  },
  pilotin: {
    hat: "pilot",
    hairStyle: "zopf",
    hair: "#e0b040",
    top: "#e8eef4",
    bottom: "#26324d",
    arm: "jubeln",
  },
  gast: {
    hat: "muetze",
    hatColor: "#e04b4b",
    hairStyle: "kurz",
    top: "#f0a050",
    bottom: "#3a6f99",
    arm: "winken",
  },
} satisfies Record<string, Look>;

/** rot-weißer Leuchtturm (Fuß bei 0,0), angelehnt an Inselleuchttürme */
export const leuchtturm = () => {
  const bands = [0, 1, 2, 3, 4]
    .map((i) => {
      const y = -40 - i * 60;
      const w0 = 46 - i * 5;
      const w1 = 46 - (i + 1) * 5;
      return `<path d="M${-w0} ${y + 40} L${w0} ${y + 40} L${w1} ${y - 20} L${-w1} ${y - 20} Z" fill="${i % 2 ? "#ffffff" : "#d63a3a"}" ${o(5)}/>`;
    })
    .join("");
  return `<ellipse cx="0" cy="6" rx="70" ry="12" fill="#000" opacity="0.15"/>
<rect x="-54" y="-20" width="108" height="26" rx="4" fill="#8a9096" ${o(5)}/>
${bands}
<rect x="-30" y="-360" width="60" height="44" rx="6" fill="#ffe680" ${o(5)}/>
<path d="M-40 -360 L0 -400 L40 -360 Z" fill="#d63a3a" ${o(5)}/>
<rect x="-40" y="-320" width="80" height="10" fill="${INK}"/>`;
};

/** Lichtkegel des Leuchtturms (Ursprung Laterne) */
const licht = (dir = 1) =>
  `<path d="M0 0 L${dir * 340} -70 L${dir * 340} 60 Z" fill="#fff3b0" opacity="0.55"/>`;

/** Inselhaus mit Satteldach */
export const haus = (wand = "#c0583a", dach = "#5a3a2a") =>
  `<rect x="-60" y="-80" width="120" height="80" fill="${wand}" ${o(5)}/>
<path d="M-74 -78 L0 -140 L74 -78 Z" fill="${dach}" ${o(5)}/>
<rect x="-14" y="-44" width="28" height="44" fill="#3a2a20" ${o(4)}/>
<rect x="-46" y="-62" width="22" height="20" fill="#8fd0f0" ${o(3)}/><rect x="24" y="-62" width="22" height="20" fill="#8fd0f0" ${o(3)}/>`;

/** Möwe im Flug */
export const moewe = () =>
  `<path d="M-40 0 Q -20 -24 0 0 Q 20 -24 40 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;

/** Kiste mit Waren */
export const kiste = () =>
  `<rect x="-34" y="-56" width="68" height="56" fill="#c8924a" ${o(5)}/><path d="M-34 -28 h68 M0 -56 v56" stroke="${INK}" stroke-width="3"/>`;

export function cover(): string {
  const r = rng(23);
  const W = 1600;
  const H = 1250;
  let s = `<defs><linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab4f0"/><stop offset="1" stop-color="#cfeeff"/></linearGradient>
<linearGradient id="tsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f86c8"/><stop offset="1" stop-color="#1f5f99"/></linearGradient>
<linearGradient id="twatt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b89a6a"/><stop offset="1" stop-color="#8f7550"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#tsky)"/>`;
  s += `<circle cx="1390" cy="170" r="88" fill="#ffd23f" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 9; i++) s += g(r() * W, 60 + r() * 300, 1, sparkle(8 + r() * 10, "#ffffff"));
  s += g(300, 250, 1.1, cloud(300)) + g(1050, 330, 0.8, cloud(240));
  // Inselflieger startet
  s += `<g transform="translate(860 230) rotate(-10)">${g(0, 0, 0.6, plane("#ffffff", "#e04b4b"))}</g>`;
  s += `<path d="M720 300 Q 640 330 560 330" fill="none" stroke="#ffffff" stroke-width="8" stroke-dasharray="4 20" stroke-linecap="round" opacity="0.9"/>`;
  for (const [x, y, k] of [
    [520, 470, 0.9],
    [640, 420, 0.7],
    [1180, 520, 0.8],
  ] as const)
    s += g(x, y, k, moewe());
  // Meer (hinten) und Watt (vorn links): Ebbe!
  s += `<rect x="0" y="640" width="${W}" height="${H - 640}" fill="url(#tsea)"/>`;
  for (let i = 0; i < 10; i++) {
    const x = r() * W;
    const y = 660 + r() * 120;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q15 -10 30 0 q15 10 30 0" fill="none" stroke="#9fd2f5" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`;
  }
  s += `<path d="M0 760 C 200 720 420 740 640 790 C 760 820 820 900 860 1250 L0 1250 Z" fill="url(#twatt)" stroke="${INK}" stroke-width="6"/>`;
  // Priel und Pfützen im Watt
  s += `<path d="M0 900 C 150 880 260 940 380 930 C 480 920 540 960 600 1000" fill="none" stroke="#5a9fd0" stroke-width="22" stroke-linecap="round" opacity="0.8"/>`;
  for (let i = 0; i < 7; i++)
    s += `<ellipse cx="${(60 + r() * 680).toFixed(0)}" cy="${(1020 + r() * 200).toFixed(0)}" rx="${(20 + r() * 40).toFixed(0)}" ry="8" fill="#7fb6dd" opacity="0.7"/>`;
  // Fähre sitzt schief im Watt fest
  s += `<g transform="translate(330 860) rotate(-7)">${g(0, 0, 0.95, ferry("TÖWERLAND"))}</g>`;
  s += g(190, 760, 0.42, figure(LOOKS.kapitaen));
  s += bubble(30, 450, 520, 170, "Ebbe!\nWir sitzen fest!", 210, 690, 46);
  // Insel rechts: Strand, Dünen, Ort, Leuchtturm
  s += `<path d="M760 1250 C 780 1000 900 860 1120 830 C 1320 800 1480 810 1650 830 L1650 1250 Z" fill="#f2dc9b" stroke="${INK}" stroke-width="6"/>`;
  s += `<path d="M880 1250 C 900 1060 1000 960 1180 930 C 1350 900 1480 910 1650 930 L1650 1250 Z" fill="#7ac25a" stroke="${INK}" stroke-width="6"/>`;
  s += `<g transform="translate(1440 590)">${licht(-1)}</g>`;
  s += g(1440, 960, 0.95, leuchtturm());
  s += g(1110, 1010, 0.7, haus("#c0583a"));
  s += g(1250, 1000, 0.62, haus("#3a6f99", "#2a3a4a"));
  s += g(1000, 1240, 0.62, figure(LOOKS.buergermeisterin));
  s += g(1180, 1245, 0.55, figure(LOOKS.gast));
  s += g(1340, 1240, 0.45, kiste()) + g(1385, 1240, 0.38, kiste());
  return svg(W, H, s);
}

/** kleine Comic-Szene für die Leserbriefe: Bürgermeisterin, Pilotin und Gast bedanken sich */
export function danke(): string {
  let s = `<rect width="1600" height="560" rx="40" fill="#e6f4ff"/>`;
  s += g(280, 170, 1, cloud(260)) + g(1250, 140, 0.8, cloud(220));
  s += `<g transform="translate(1180 230) rotate(-8)">${g(0, 0, 0.5, plane("#ffffff", "#e04b4b"))}</g>`;
  s += `<path d="M0 470 Q 400 430 800 470 T 1600 470 V 560 H 0 Z" fill="#7ac25a" stroke="${INK}" stroke-width="6"/>`;
  s += g(1460, 500, 0.6, leuchtturm());
  s += g(420, 520, 0.85, figure(LOOKS.buergermeisterin));
  s += g(640, 525, 0.8, figure(LOOKS.pilotin));
  s += g(860, 525, 0.75, figure(LOOKS.gast));
  s += g(1080, 525, 0.8, figure(LOOKS.kapitaen));
  s += bubble(80, 40, 560, 130, "Danke für eure Ideen!", 400, 200, 46);
  return svg(1600, 560, s);
}

/**
 * Tidekurve eines Tages: Wasserstand alle 15 Minuten (cm über NHN), rote Linie = so viel
 * Wasser braucht die Fähre. Ohne Lösungen: Hoch- und Niedrigwasser sind nicht beschriftet.
 */
export function tideChart(kurve: number[], mindest: number): string {
  const W = 1000;
  const H = 440;
  const L = 90;
  const R = 20;
  const T = 20;
  const B = 60;
  const lo = -150;
  const hi = 150;
  const x = (i: number) => L + ((W - L - R) * i) / (kurve.length - 1);
  const y = (cm: number) => T + ((H - T - B) * (hi - cm)) / (hi - lo);
  let s = `<rect width="${W}" height="${H}" fill="#ffffff"/>`;
  // Gitter: Stunden
  for (let h = 0; h <= 24; h++) {
    const xx = x(h * 4);
    s += `<line x1="${xx}" y1="${T}" x2="${xx}" y2="${H - B}" stroke="#d0dbe5" stroke-width="${h % 6 ? 1 : 2.5}"/>`;
    if (h % 2 === 0)
      s += `<text x="${xx}" y="${H - B + 30}" text-anchor="middle" font-family="${FONT}" font-size="22" fill="${INK}">${h}</text>`;
  }
  for (let cm = lo; cm <= hi; cm += 50) {
    s += `<line x1="${L}" y1="${y(cm)}" x2="${W - R}" y2="${y(cm)}" stroke="#d0dbe5" stroke-width="${cm === 0 ? 2.5 : 1}"/>`;
    s += `<text x="${L - 10}" y="${y(cm) + 7}" text-anchor="end" font-family="${FONT}" font-size="20" fill="${INK}">${cm > 0 ? "+" : ""}${cm}</text>`;
  }
  s += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle" font-family="${FONT}" font-size="20" fill="#5d6b78">Uhrzeit</text>`;
  s += `<text x="18" y="${(T + H - B) / 2}" text-anchor="middle" font-family="${FONT}" font-size="20" fill="#5d6b78" transform="rotate(-90 18 ${(T + H - B) / 2})">Wasser in cm</text>`;
  // Wasser als Fläche
  const pts = kurve.map((cm, i) => `${x(i).toFixed(1)},${y(cm).toFixed(1)}`).join(" ");
  s += `<polygon points="${x(0)},${H - B} ${pts} ${x(kurve.length - 1)},${H - B}" fill="#8fd0f0" opacity="0.55"/>`;
  s += `<polyline points="${pts}" fill="none" stroke="#1f5f99" stroke-width="5" stroke-linejoin="round"/>`;
  // Mindestwasser der Fähre
  s += `<line x1="${L}" y1="${y(mindest)}" x2="${W - R}" y2="${y(mindest)}" stroke="#d63a3a" stroke-width="4" stroke-dasharray="14 8"/>`;
  s += `<text x="${W - R - 6}" y="${y(mindest) - 10}" text-anchor="end" font-family="${FONT}" font-weight="700" font-size="22" fill="#d63a3a">Fähre braucht ${mindest} cm</text>`;
  return svg(W, H, s);
}
