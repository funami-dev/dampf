// Comic-Bilder für Ausgabe 1 (Spec 005): Titel, Poster, Steckbriefe, Comic-Strecke, KI-Seite.
import {
  INK,
  bear,
  bubble,
  campfire,
  cat,
  checklist,
  cloud,
  computer,
  ferry,
  figure,
  g,
  ground,
  helper,
  hopper,
  lander,
  palm,
  plane,
  rng,
  sparkle,
  star,
  stopSign,
  bus,
  svg,
  tent,
  pancakes,
  battery,
  bulb,
  type Look,
} from "../kit/comic.ts";

export const LOOKS = {
  gestrandete: {
    hairStyle: "zopf",
    hair: "#8a4a1a",
    top: "#e07a2a",
    bottom: "#5a4630",
    arm: "winken",
  },
  ebenezer: {
    hat: "zylinder",
    top: "#3a3346",
    bottom: "#2a2a33",
    face: "grummel",
    hairStyle: "glatze",
    skin: "#f3d2b5",
  },
  wichtel: {
    hat: "wichtel",
    hatColor: "#d63a3a",
    hairStyle: "kurz",
    hair: "#c0702a",
    top: "#2f8a4a",
    bottom: "#7a4a22",
    arm: "winken",
  },
  ukri: { hairStyle: "wuschel", hair: "#f2d04a", top: "#2f6fe0", bottom: "#2f6fe0", shoes: "#fff" },
  semlaki: {
    hair: "#2a1a10",
    hat: "krone",
    top: "#c0262c",
    bottom: "#c0262c",
    bow: true,
    shoes: "#15151c",
  },
  billy: { hair: "#6a3d1e", top: "#2f8a4a", bottom: "#2f5fd0" },
  kapitaen: {
    hat: "kapitaen",
    top: "#1e2a4a",
    bottom: "#1e2a4a",
    beard: "#e8e8e8",
    shoes: "#15151c",
  },
  pilotin: {
    hat: "pilot",
    hairStyle: "lang",
    hair: "#2a1a10",
    top: "#1e2a4a",
    bottom: "#1e2a4a",
    arm: "winken",
  },
  kassierer: {
    top: "#1f4fa0",
    bottom: "#26324d",
    hat: "muetze",
    hatColor: "#ffd23f",
    face: "grinsen",
  },
} satisfies Record<string, Look>;

const pixelSnake = () => {
  const cells = [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [3, -1],
    [3, -2],
    [4, -2],
    [5, -2],
  ];
  return (
    cells
      .map(
        ([x, y], i) =>
          `<rect x="${x! * 40}" y="${y! * 40 - 40}" width="40" height="40" fill="${i === cells.length - 1 ? "#5bd16a" : "#3fae55"}" stroke="${INK}" stroke-width="5"/>`,
      )
      .join("") +
    `<circle cx="222" cy="-112" r="6" fill="${INK}"/><rect x="290" y="-120" width="40" height="40" fill="#ff5a5a" stroke="${INK}" stroke-width="5"/>`
  );
};

/** einzelne Figur als Bild (für Steckbriefe) */
export function portrait(name: string): string {
  const body: Record<string, string> = {
    mauli: g(160, 340, 1, hopper("mauli", 300)),
    schweini: g(160, 340, 1, hopper("schweini", 300)),
    matti: g(160, 340, 1, hopper("matti", 300)),
    ukri: g(160, 345, 0.72, figure(LOOKS.ukri)),
    semlaki: g(160, 345, 0.72, figure(LOOKS.semlaki)),
    billy: g(160, 345, 0.72, figure(LOOKS.billy)),
    wichtel: g(150, 345, 0.62, figure(LOOKS.wichtel)) + g(255, 345, 0.55, cat()),
    ebenezer: g(160, 345, 0.62, figure(LOOKS.ebenezer)),
    baer: g(160, 345, 0.82, bear()),
  };
  return svg(320, 360, `<circle cx="160" cy="190" r="150" fill="#fff4d6"/>${body[name] ?? ""}`);
}

export function cover(): string {
  const r = rng(11);
  const W = 1600;
  const H = 1250;
  let s = `<defs><linearGradient id="csky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ab4f0"/><stop offset="1" stop-color="#bfe6ff"/></linearGradient>
<linearGradient id="csea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f86c8"/><stop offset="1" stop-color="#1f5f99"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#csky)"/>`;
  s += `<circle cx="1380" cy="190" r="90" fill="#ffd23f" stroke="${INK}" stroke-width="6"/>`;
  for (let i = 0; i < 10; i++) s += g(r() * W, 60 + r() * 380, 1, sparkle(8 + r() * 10, "#ffffff"));
  s += g(330, 300, 1.1, cloud(300)) + g(1000, 200, 0.8, cloud(260));
  s += g(330, 260, 0.9, hopper("mauli", 220));
  s += g(1060, 150, 0.55, hopper("schweini", 220));
  s += `<g transform="translate(700 210) rotate(-6)">${g(0, 0, 0.75, plane("#ffffff", "#2f5fd0"))}</g>`;
  s += g(1250, 470, 0.9, lander());
  s += `<path d="M1250 545 Q 1255 640 1240 700" fill="none" stroke="#ffffff" stroke-width="8" stroke-dasharray="4 18" stroke-linecap="round" opacity="0.8"/>`;
  // Meer und Insel
  s += `<rect x="0" y="760" width="${W}" height="${H - 760}" fill="url(#csea)"/>`;
  for (let i = 0; i < 18; i++) {
    const x = r() * W;
    const y = 790 + r() * 440;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q15 -10 30 0 q15 10 30 0" fill="none" stroke="#9fd2f5" stroke-width="5" stroke-linecap="round" opacity="0.7"/>`;
  }
  s += g(330, 900, 0.9, ferry("FRISIA"));
  s += `<path d="M600 1250 C 640 1000 760 900 1000 880 C 1250 860 1450 880 1650 900 L1650 1250 Z" fill="#f2dc9b" stroke="${INK}" stroke-width="6"/>`;
  s += `<path d="M700 1250 C 740 1060 850 990 1050 980 C 1260 970 1450 990 1650 1000 L1650 1250 Z" fill="#7ac25a" stroke="${INK}" stroke-width="6"/>`;
  s += g(1460, 1020, 1.25, palm());
  s += g(1300, 1100, 0.7, tent("#e0a040"));
  s += g(1130, 1180, 0.8, campfire());
  s += g(960, 1215, 1, figure(LOOKS.gestrandete));
  s += g(790, 1230, 0.7, figure(LOOKS.wichtel)) + g(680, 1235, 0.6, cat());
  s += bubble(780, 640, 330, 120, "Hallo! Ahoi!", 900, 800, 52);
  return svg(W, H, s);
}

/** Poster über zwei Seiten (Mitte des Hefts); `half` = 0 links, 1 rechts */
export function poster(half: 0 | 1): string {
  const W = 2800;
  const H = 1980;
  const r = rng(5);
  let s = `<defs><linearGradient id="psky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a8ee0"/><stop offset="1" stop-color="#c6ecff"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#psky)"/>`;
  for (let i = 0; i < 26; i++) s += g(r() * W, 50 + r() * 700, 1, sparkle(8 + r() * 14, "#ffffff"));
  s += g(500, 420, 1.2, cloud(320)) + g(2300, 380, 1.3, cloud(340)) + g(1400, 280, 0.9, cloud(260));
  s +=
    g(2100, 560, 0.8, lander()) +
    `<g transform="translate(900 560) rotate(-5)">${g(0, 0, 0.9, plane())}</g>`;
  const banner = (cx: number, t: string) =>
    `<rect x="${cx - 420}" y="110" width="840" height="160" rx="30" fill="#ffd23f" stroke="${INK}" stroke-width="8"/><text x="${cx}" y="218" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="96" fill="${INK}">${t}</text>`;
  s += banner(700, "Alle Dampf-Figuren!") + banner(2100, "Welche ist deine?");
  s += ground(W, 1180, 800, "#7ac25a");
  s += `<path d="M0 1500 Q 700 1440 1400 1500 T 2800 1500 V 1980 H 0 Z" fill="#66b04a"/>`;
  const row1: [number, string][] = [
    [260, g(0, 0, 1.55, hopper("mauli", 360))],
    [560, g(0, 0, 1.55, hopper("schweini", 360))],
    [860, g(0, 0, 1.55, hopper("matti", 360))],
    [1180, g(0, 0, 1.3, figure(LOOKS.ukri))],
    [1500, g(0, 0, 1.3, figure(LOOKS.semlaki))],
    [1820, g(0, 0, 1.3, figure(LOOKS.billy))],
    [2160, g(0, 0, 1.35, bear())],
    [2520, g(0, 0, 1.3, figure(LOOKS.ebenezer))],
  ];
  for (const [x, b] of row1) s += `<g transform="translate(${x} 1400)">${b}</g>`;
  const row2: [number, string][] = [
    [300, g(0, 0, 1.3, figure(LOOKS.gestrandete))],
    [520, g(0, 0, 1.1, campfire())],
    [800, g(0, 0, 1.15, figure(LOOKS.wichtel)) + g(170, 0, 1, cat())],
    [1260, g(0, 0, 1.3, figure(LOOKS.kapitaen))],
    [1560, g(0, 0, 1.3, figure(LOOKS.pilotin))],
    [1880, g(0, 0, 1.3, figure(LOOKS.kassierer))],
    [2130, g(0, 0, 1.3, pixelSnake())],
    [2620, g(0, 0, 1.2, stopSign())],
  ];
  for (const [x, b] of row2) s += `<g transform="translate(${x} 1900)">${b}</g>`;
  const vx = half * (W / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} 0 ${W / 2} ${H}" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
}

/** Comic-Strecke „So entsteht ein Spiel“: 8 Bilder */
export function strip(i: number): string {
  const W = 900;
  const H = 600;
  const bg = [
    "#fff4d6",
    "#e6f4ff",
    "#fff0f4",
    "#eefbe6",
    "#f4eeff",
    "#e6f4ff",
    "#fff4d6",
    "#eefbe6",
  ][i];
  let s = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
  const kid = (x: number, y: number, k: number, l: Look) => g(x, y, k, figure(l));
  const tablet = (x: number, y: number) =>
    `<g transform="translate(${x} ${y}) rotate(-8)"><rect x="-90" y="-130" width="180" height="250" rx="20" fill="#26324d" stroke="${INK}" stroke-width="6"/><rect x="-72" y="-110" width="144" height="200" rx="8" fill="#bfe6ff"/>${g(0, 40, 0.3, stopSign())}<rect x="10" y="-100" width="56" height="30" rx="10" fill="#ffd23f" stroke="${INK}" stroke-width="4"/><text x="38" y="-78" text-anchor="middle" font-size="20">💬</text></g>`;
  switch (i) {
    case 0:
      s += kid(260, 570, 0.95, { ...LOOKS.ukri, face: "staunen" });
      s += bubble(400, 60, 450, 170, "Ich wünsche mir\nHaltestellen in Hilden!", 330, 300, 40);
      s += g(640, 470, 0.9, sparkle(30, "#ffd23f"));
      break;
    case 1:
      s += kid(230, 570, 0.95, { ...LOOKS.ukri, arm: "zeigen" });
      s += tablet(430, 380);
      s += `<g transform="translate(700 200) rotate(-12)"><rect x="-80" y="-50" width="160" height="100" rx="10" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M-80 -50 L0 10 L80 -50" fill="none" stroke="${INK}" stroke-width="6"/></g>`;
      s += `<path d="M520 300 Q 600 200 640 220" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="6 14" stroke-linecap="round"/>`;
      break;
    case 2:
      s += g(300, 360, 1.2, checklist([true, true, false], "PLAN"));
      s += g(640, 330, 1.3, helper());
      s += bubble(470, 50, 400, 150, "Ich schreibe auf,\nwie es werden soll.", 620, 260, 36);
      break;
    case 3:
      s += kid(300, 570, 0.95, {
        hairStyle: "kurz",
        hair: "#3a2a1a",
        top: "#7a4ac0",
        arm: "jubeln",
      });
      s += g(640, 380, 1, checklist([true, true, true], "PLAN"));
      s += bubble(420, 40, 300, 120, "Passt so!", 340, 200, 52);
      break;
    case 4:
      s += g(250, 380, 1.1, checklist([true, true, true], "TESTS"));
      s += g(620, 300, 1.3, helper());
      s += bubble(430, 50, 440, 150, "Erst prüfen wir,\nwas am Ende stimmt.", 600, 230, 36);
      break;
    case 5:
      s += g(380, 560, 1.4, computer(true));
      s += g(720, 260, 1.2, helper());
      s += bubble(560, 30, 320, 110, "Tipp, tipp, tipp …", 700, 190, 38);
      break;
    case 6:
      s += kid(220, 570, 0.95, { ...LOOKS.billy, face: "staunen" });
      s += tablet(480, 360);
      s += `<rect x="610" y="90" width="230" height="80" rx="16" fill="#9be7c4" stroke="${INK}" stroke-width="6"/><text x="725" y="145" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="40" fill="${INK}">🧪 Test</text>`;
      break;
    default:
      s += g(620, 560, 0.75, bus());
      s += g(320, 560, 0.85, stopSign());
      s += kid(160, 570, 0.8, { ...LOOKS.ukri, arm: "jubeln" });
      s += bubble(420, 60, 400, 120, "Juhu, es ist da!", 260, 200, 44);
      s += g(840, 300, 1, star(34));
  }
  return svg(W, H, s);
}

/** Bild für die KI-Seite */
export function ki(): string {
  let s = `<rect width="900" height="560" fill="#eef4ff"/>`;
  s += g(330, 520, 1.3, computer(true));
  s += g(640, 250, 1.3, helper());
  s += g(
    140,
    540,
    0.85,
    figure({ hairStyle: "lang", hair: "#6a3d1e", top: "#e04b4b", arm: "zeigen" }),
  );
  s += bubble(30, 30, 330, 120, "Bau bitte ein\nH-Schild!", 140, 230, 34);
  s += bubble(500, 30, 380, 120, "Mach ich – und\nich teste es!", 640, 180, 34);
  return svg(900, 560, s);
}

/** kleine Zeichnungen für das Tagebuch */
export const diary = {
  feuer: () => svg(300, 260, g(150, 230, 1.3, campfire())),
  zelt: () => svg(300, 240, g(150, 220, 1.1, tent("#e0a040"))),
  palme: () => svg(260, 300, g(110, 290, 1.3, palm())),
  ebenezer: () =>
    svg(
      420,
      460,
      g(150, 440, 0.95, figure(LOOKS.ebenezer)) + bubble(220, 20, 190, 90, "Humbug!", 200, 170, 40),
    ),
};

/** kleine Spielzeichen für die „Noch mehr Spiele“-Seite und den Planeten-Vergleich */
export const icons = {
  pfannkuchen: () => svg(320, 220, g(160, 200, 1, pancakes(4))),
  strom: () => svg(360, 220, g(110, 190, 1, battery()) + g(270, 190, 1, bulb(true))),
  lander: () => svg(260, 260, g(130, 160, 1.4, lander())),
  bus: () => svg(460, 240, g(230, 220, 1, bus())),
};
