// Ausgabe 2 des Dampf-Magazins (Spec 005, Abschnitt „Ausgabe 2“): 8 Seiten als HTML.
// Alle Zahlen kommen aus fakten.json (MAG-AK-04); Feedback nur sinngemäß, ohne Zitate.
import { cover, danke, leuchtturm, tideChart } from "./art.ts";

export interface Fakten {
  ausgabe: number;
  stand: string;
  spiele: { slug: string; titel: string; version: string; updates: number; seit: string }[];
  updatesGesamt: number;
  hilden: { gebaeude: number; baeume: number; haltestellen: number };
  feedback: { umgesetzt: number };
  toewerland: {
    datum: string;
    pegel: string;
    karte: { breite: number; hoehe: number };
    schiff: { name: string; tiefgang: number; mindest: number; fahrzeit: number };
    extrema: { uhr: string; art: "hoch" | "niedrig"; cm: number }[];
    fenster: { von: string; bis: string }[];
    kurve: number[];
  };
}

export const SITE = "https://dampf.vercel.app";
export const DATUM = "Sonntag, 3. Januar 2027";

/** Inhaltsverzeichnis: Seite → Titel (die Überschrift auf der Seite heißt genauso, MAG-AK-03) */
export const INHALT: [number, string][] = [
  [3, "Bürgermeister auf Juist"],
  [5, "Das Tide-Rätsel"],
  [6, "Wie kommt das echte Juist ins Spiel?"],
  [7, "Ihr habt gefragt, wir haben gebaut"],
  [8, "Alle Spiele und die Lösungen"],
];

const n = (x: number) => x.toLocaleString("de-DE");
const min = (uhr: string) => {
  const [h, m] = uhr.split(":").map(Number);
  return h! * 60 + m!;
};
const uhr = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Passt eine Fahrt (Abfahrt bis Ankunft) ganz in ein Wasser-Fenster? */
function passt(f: Fakten["toewerland"], ab: number): boolean {
  const an = ab + f.schiff.fahrzeit;
  return f.fenster.some((w) => {
    const bis = w.bis === "00:00" ? 24 * 60 : min(w.bis);
    return min(w.von) <= ab && an <= bis;
  });
}

export function heft(f: Fakten, qr: Record<string, string>): string[] {
  const spiel = (slug: string) => f.spiele.find((s) => s.slug === slug)!;
  const url = (slug: string) => `${SITE}/games/${slug}/`;
  const foot = (nr: number) =>
    `<div class="foot"><b>DAMPF · NR. ${f.ausgabe}</b><span>${DATUM}</span><span>Seite ${nr}</span></div>`;
  const tw = spiel("toewerland");
  const t = f.toewerland;
  const pages: string[] = [];

  // 1 – Titel
  pages.push(`<section class="page cover">
<div class="mast"><div><div class="logo">DAMPF</div><div class="fred" style="font-size:17pt;margin-top:3mm;color:#ffd23f">Das Magazin</div></div>
<div class="sub">Nr. <b>${f.ausgabe}</b><br>${DATUM}<br><span style="font-size:10pt;color:#8fa3b5">Kostenlose Spiele im Browser</span></div></div>
<div style="padding:2mm 14mm 0;font-family:Fredoka;font-size:26pt;font-weight:700;color:#fff">Willkommen auf Töwerland!</div>
<div class="art">${cover()}</div>
<div class="teaser">
<div><b>Ebbe, Flut und Fahrplan</b>Mach mit beim Tide-Rätsel – mit dem echten Wasserstand vom ${DATUM.split(", ")[1]}. <i>Seite 5</i></div>
<div><b>Ein Hafen auf dem Festland</b>In Norddeich warten Gäste, Fähren und Frachtschiffe. <i>Seite 4</i></div>
<div><b>Das echte Juist im Spiel</b>Wie aus Kartendaten eine Insel zum Bauen wird. <i>Seite 6</i></div>
</div>
<div style="padding:4mm 14mm 0;font-family:Fredoka;font-size:12pt;color:#ffd23f">+ Tide-Rätsel zum Mitmachen · Leserbriefe · Alle ${f.spiele.length} Spiele mit QR-Code</div>
</section>`);

  // 2 – Hallo + Inhalt
  pages.push(`<section class="page">
<span class="kicker">HALLO!</span>
<h2>Frohes neues Jahr!</h2>
<p class="lead">Willkommen zur zweiten Ausgabe! Diesmal dreht sich alles um eine Insel in der Nordsee.</p>
<div class="cols2">
<div>
<p>Seit der ersten Ausgabe ist auf Dampf ein neues Spiel dazugekommen: <b>Töwerland</b>. Dort bist du Bürgermeisterin oder Bürgermeister von <b>Juist</b>, einer echten Insel im Wattenmeer.</p>
<p>Töwerland ist in einer Woche schon <b>${tw.updates}-mal</b> gewachsen und steht jetzt bei <b>Version ${tw.version}</b>: mit Handbuch, Inselzeitung, Läden, Flugplatz und sogar einem Hafen auf dem Festland.</p>
<p>Das Besondere: Ebbe und Flut kommen nach den <b>echten Gezeiten</b>. Wer die Fähre zur falschen Zeit losschickt, sitzt im Watt fest – wie auf unserem Titelbild.</p>
<p>Viel Spaß beim Lesen, Rätseln und Bauen!<br><span class="fred" style="font-size:13pt">Eure Dampf-Redaktion</span></p>
</div>
<div>
<h3>Inhalt</h3>
<ul class="toc">${INHALT.map(([s, x]) => `<li><span class="nr">${String(s).padStart(2, "0")}</span>${x}</li>`).join("")}</ul>
<div class="box wissen" style="margin-top:4mm"><h3>Was heißt „Töwerland“?</h3>So nennen viele die Insel Juist – „Zauberland“. Den Namen hat sich das Spiel ausgeliehen.</div>
</div>
</div>
<div class="zahlen">
<div><b>${f.spiele.length}</b>Spiele</div>
<div><b>${n(f.updatesGesamt)}</b>Updates</div>
<div><b>${n(f.feedback.umgesetzt)}</b>Wünsche umgesetzt</div>
<div><b>0</b>Werbung</div>
</div>
<div class="box tip"><h3>Neu seit Ausgabe 1</h3>Töwerland ist das ${f.spiele.length}. Spiel auf Dampf. Alle Spiele mit ihrer aktuellen Version findest du auf Seite 8.</div>
<h3 style="margin-top:5mm;font-size:15pt">Töwerland in einer Woche</h3>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin-top:2mm">${(
    [
      ["0.14", "Juist mit echten Gezeiten, Fähren und Bauen"],
      ["0.15", "das Handbuch zum Ausdrucken"],
      ["0.16", "die Inselzeitung"],
      ["0.17", "Läden, Leuchtturm und Kurhaus"],
      ["0.18", "Flugplatz und Inselflieger"],
      ["0.19", "Hafen Norddeich und Güter"],
    ] as const
  )
    .map(
      ([v, x]) =>
        `<div class="box" style="margin:0"><b class="fred" style="font-size:13pt;color:#2f86c8">Version ${v}</b><br>${x}</div>`,
    )
    .join("")}</div>
${foot(2)}</section>`);

  // 3–4 – Titelgeschichte
  pages.push(`<section class="page">
<span class="kicker">TITELGESCHICHTE</span>
<h2>Bürgermeister auf Juist</h2>
<p class="lead">In <b>Töwerland</b> baust du die Insel Juist aus – mit Wegen, Häusern und Hotels. Und du sorgst dafür, dass die Fähren nicht im Watt stecken bleiben.</p>
<div class="cols2" style="align-items:start">
<div>
<h3>1. Bauen</h3>
<p>Unten findest du die Bauleiste: <b>Wege</b>, <b>Häuser</b>, <b>Ort</b>, <b>Hafen</b> und <b>Strand</b>. Jedes Haus braucht einen Weg daneben. Wohnhäuser holen Einheimische auf die Insel, Hotels bringen Gäste.</p>
<h3>2. Fähren planen</h3>
<p>Im <b>Fahrplan</b> siehst du eine Kurve: Das ist der Wasserstand. Grüne Felder zeigen, wann genug Wasser da ist. Nur dann darf die Fähre fahren. Der Knopf „Vorschlag“ hilft dir am Anfang.</p>
</div>
<div><img class="shot" src="bilder/ort.jpg" alt=""><p class="cap">Der Ort Juist wächst: Wohnhäuser an einem Weg.</p>
<img class="shot" src="bilder/fahrplan.jpg" alt="" style="margin-top:2mm"><p class="cap">Der Fahrplan mit Tidekurve: Grün heißt „genug Wasser“.</p></div>
</div>
<div class="cols2" style="align-items:start;margin-top:1mm">
<div><h3>3. Gäste und Einheimische</h3>
<p>Jeder Gast und jede Einheimische ist eine kleine Figur mit Namen. Tipp eine an, dann siehst du, was sie freut oder ärgert. Fünf Balken oben zeigen, wie es auf der Insel läuft: Gäste, Einheimische, Umwelt, Charakter – und dein Geld.</p>
<div class="box wissen" style="margin-top:3mm"><h3>Wusstest du?</h3>Auf Juist fahren keine Autos. Wer dort Urlaub macht, kommt mit der Fähre oder dem Flugzeug und läuft, radelt oder fährt mit der Pferdekutsche.</div></div>
<div><img class="shot" src="bilder/gast.jpg" alt=""><p class="cap">Ein Gast erzählt, wie ihm der Urlaub gefällt.</p></div>
</div>
${foot(3)}</section>`);
  pages.push(`<section class="page">
<div class="cols2" style="align-items:start;margin-top:2mm">
<div>
<h3>4. Läden, Leuchtturm und Flugplatz</h3>
<p>In der Gruppe <b>Ort</b> gibt es Spielzeugladen, Blumenladen, Restaurant, Apotheke, einen rot-weißen <b>Leuchtturm</b>, das große weiße <b>Kurhaus</b> und einen kleinen <b>Flugplatz</b>. Mit den Inselfliegern kommen Gäste ganz ohne Tide – aber die Nachbarn hören den Fluglärm.</p>
<h3>5. Die Inselzeitung</h3>
<p>Am Ende jedes Monats erscheint das <b>„Juister Klatschblatt“</b>. Die Schlagzeile verrät, was auf deiner Insel los war.</p>
</div>
<div><img class="shot" src="bilder/laeden.jpg" alt=""><p class="cap">Läden und Leuchtturm im Ort.</p>
<img class="shot" src="bilder/zeitung.jpg" alt="" style="margin-top:2mm"><p class="cap">Das Juister Klatschblatt am Monatsende.</p></div>
</div>
<div class="cols2" style="align-items:start;margin-top:1mm">
<div><h3>6. Ein Hafen auf dem Festland</h3>
<p>Mit dem Knopf <b>⚓ Norddeich</b> (Taste N) schaust du ans Festland. Dort legen deine Fähren an, Flieger landen auf dem Flugplatz Norddeich, und eine <b>Abfahrtstafel</b> zeigt die nächsten Fahrten. Mit einer <b>Güterhalle</b> und den Frachtschiffen bringst du Waren für Läden und Hotels auf die Insel – sonst gibt es leere Regale!</p></div>
<div><img class="shot" src="bilder/norddeich.jpg" alt=""><p class="cap">Der Fährhafen Norddeich mit Abfahrtstafel.</p></div>
</div>
<h3 style="margin-top:3mm;font-size:15pt">5 Profi-Tipps</h3>
<div class="cols2" style="gap:3mm">
<div class="box tip"><b>1. Erst das Wasser:</b> Plane jede Fahrt in ein grünes Feld. Die ganze Fahrt muss hineinpassen!</div>
<div class="box tip"><b>2. Langsam wachsen:</b> Baue erst Wohnhäuser, dann Hotels. Ohne Einheimische arbeitet niemand.</div>
<div class="box tip"><b>3. Flieger für Notfälle:</b> Bei Niedrigwasser fliegen Gäste trotzdem – zwischen 8 und 20 Uhr.</div>
<div class="box tip"><b>4. Waren im Blick:</b> Der Kasten „Güter“ in Norddeich zeigt, wie lange das Lager reicht.</div>
</div>
<div class="box tip" style="margin-top:3mm"><b>5. Lies das Handbuch:</b> Im Menü ☰ unter „📖 Handbuch“ steht alles noch einmal mit Bildern – auch zum Ausdrucken.</div>
${foot(4)}</section>`);

  // 5 – Tide-Rätsel
  const hoch = t.extrema.filter((e) => e.art === "hoch");
  const niedrig = t.extrema.filter((e) => e.art === "niedrig");
  const plan = [8 * 60, 11 * 60 + 30, 13 * 60, 16 * 60];
  pages.push(`<section class="page">
<span class="kicker">MITMACHEN</span>
<h2>Das Tide-Rätsel</h2>
<p class="lead" style="margin-bottom:2mm">Das ist der Wasserstand vor Juist am <b>${DATUM}</b> – berechnet mit demselben Gezeiten-Modell wie im Spiel (Pegel ${t.pegel}). Lösungen auf Seite 8.</p>
<div style="border:0.6mm solid #1d3550;border-radius:2.4mm;overflow:hidden">${tideChart(t.kurve, t.schiff.mindest)}</div>
<p class="cap">Blau: so hoch steht das Wasser. Rote Linie: So viel Wasser braucht die Fähre „${t.schiff.name}“ (Tiefgang ${t.schiff.tiefgang} cm). Liegt die blaue Kurve darüber, kommt sie durch. Die Zahlen zählen von der mittleren Meereshöhe (0) aus – Minus heißt: darunter.</p>
<div class="cols2" style="gap:4mm;align-items:start">
<div><h3>Fragen zur Kurve</h3><ol style="margin:1mm 0 0 5mm;padding:0;line-height:1.7">
<li>Wann ist am Vormittag <b>Hochwasser</b>? ____ Uhr</li>
<li>Wie oft ist an diesem Tag <b>Niedrigwasser</b>? ____ -mal</li>
<li>Kann die Fähre um <b>13 Uhr</b> losfahren? Ja / Nein</li>
<li>Ab wann kommt die Fähre am Nachmittag wieder durch? ab ca. ____ Uhr</li>
</ol></div>
<div><h3>Fahrplan-Puzzle</h3>Eine Fahrt dauert <b>${t.schiff.fahrzeit} Minuten</b>. Die ganze Fahrt braucht genug Wasser. Welche Abfahrten klappen? Kreuze an!
<div style="margin-top:1.5mm;line-height:1.8">${plan.map((m) => `☐ Abfahrt ${uhr(m)} Uhr, Ankunft ${uhr(m + t.schiff.fahrzeit)} Uhr`).join("<br>")}</div></div>
</div>
<div class="cols2" style="gap:4mm;margin-top:2mm;align-items:start">
<div class="box wissen"><h3>Warum gibt es Ebbe und Flut?</h3>Der Mond zieht am Wasser der Meere. Dadurch entsteht ein Wasserberg, unter dem sich die Erde wegdreht. Darum steigt und fällt das Wasser an der Nordsee etwa <b>zweimal am Tag</b> – jeden Tag ein bisschen später.</div>
<div class="box tip"><h3>Probier's im Spiel</h3>Im Töwerland-Fahrplan siehst du dieselbe Kurve. Oben steht der Pegel mit Pfeil: ↑ heißt „das Wasser steigt“, ↓ heißt „es fällt“.</div>
</div>
${foot(5)}</section>`);

  // 6 – Hinter den Kulissen
  pages.push(`<section class="page">
<span class="kicker">HINTER DEN KULISSEN</span>
<h2>Wie kommt das echte Juist ins Spiel?</h2>
<p class="lead">Juist im Spiel ist keine ausgedachte Insel. Die Karte, die Wege und sogar das Wasser kommen aus echten Daten.</p>
<div class="cols2" style="grid-template-columns:1.4fr 1fr;align-items:start">
<div>
<h3>1. Die Karte</h3>
<p>Viele Menschen zeichnen die Welt gemeinsam auf einer freien Karte: <b>OpenStreetMap</b>. Dort steht, wo auf Juist Strand, Dünen, Wald, Wiesen, Häuser und der Hafen sind. Auch „Mein Hilden“ ist so entstanden: mit <b>${n(f.hilden.gebaeude)}</b> Gebäuden, <b>${n(f.hilden.baeume)}</b> Bäumen und <b>${n(f.hilden.haltestellen)}</b> Haltestellen.</p>
<h3>2. Aus der Karte werden Kacheln</h3>
<p>Ein kleines Programm legt ein Gitter über die Insel. Jedes Kästchen – eine <b>Kachel</b> – bekommt eine Sorte: Wasser, Watt, Strand, Düne, Wiese … Für Juist sind das <b>${n(t.karte.breite)} × ${n(t.karte.hoehe)}</b> Kacheln. Jede Kachel ist ungefähr so groß wie ein Klassenzimmer.</p>
<h3>3. Das Wasser</h3>
<p>Für Ebbe und Flut misst die Wasserstraßen- und Schifffahrtsverwaltung an <b>Pegeln</b> den Wasserstand. Aus vielen Jahren Messung kann man ausrechnen, wie hoch das Wasser an jedem Tag steht – auch in der Zukunft. Genau so rechnet das Spiel.</p>
<h3>4. Norddeich</h3>
<p>Der Hafen Norddeich ist eine zweite, kleinere Karte – ebenfalls aus OpenStreetMap. Dort kann man nichts bauen, aber zuschauen.</p>
</div>
<div style="text-align:center">${(() => {
    // kleines Kachel-Schaubild: Karte → Gitter
    const c = ["#1f5f99", "#b89a6a", "#f2dc9b", "#e8d890", "#7ac25a", "#c0583a"];
    let s = "";
    const r = (i: number, j: number) => (i * 7 + j * 13 + i * j) % 11;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const d = Math.hypot(i - 3.5, (j - 3.5) * 1.6);
        const k = d > 5 ? 0 : d > 4 ? 1 : d > 3.2 ? 2 : d > 2.6 ? 3 : r(i, j) > 8 ? 5 : 4;
        s += `<rect x="${10 + i * 30}" y="${10 + j * 30}" width="28" height="28" fill="${c[k]}" stroke="#15151c" stroke-width="1"/>`;
      }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" style="width:52mm">${s}</svg>`;
  })()}<p class="cap" style="text-align:center">So sieht ein Stück Insel als Kacheln aus: Wasser, Watt, Strand, Düne, Wiese und Häuser.</p>
<div style="width:26mm;margin:3mm auto 0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -420 160 440">${leuchtturm()}</svg></div></div>
</div>
<div class="box gross" style="margin-top:3mm"><h3>Für Große: die Technik</h3>Die Kartendaten kommen als <b>Overture Maps</b>-Auszug (OpenStreetMap, ODbL) im Parquet-Format. Ein Python-Skript schneidet Juist aus, dreht die Karte passend zur Insel und rastert Land, Watt, Priele und Bauten in ein Kachelraster mit Höhen; das Ergebnis ist eine kleine Binärdatei. Die Gezeiten rechnet das Spiel harmonisch aus Partialtiden (M2, S2, N2, K1, O1 …) mit Knotenkorrektur, angepasst an Pegeldaten der WSV (PEGELONLINE). Ob eine Fähre fahren darf, ergibt sich aus Schwelle der Fahrrinne + Tiefgang + Sicherheitsabstand – genau die rote Linie auf Seite 5.</div>
${foot(6)}</section>`);

  // 7 – Leserbriefe
  const briefe: [string, string][] = [
    [
      "Jemand wünschte sich in Töwerland eine Zeitung, in der steht, was auf der Insel passiert.",
      "Seit Version 0.16 erscheint am Monatsende eine Inselzeitung mit Schlagzeile und Stimmen von Gästen und Einheimischen.",
    ],
    [
      "Es fehlten Läden: ein Spielzeugladen, ein Blumenladen, Restaurants, eine Apotheke – und Wahrzeichen wie Leuchtturm und Kurhaus.",
      "Seit Version 0.17 gibt es die neue Gruppe „Ort“ mit allen Läden, dem rot-weißen Leuchtturm und dem großen Kurhaus.",
    ],
    [
      "Jemand wollte einen Flugplatz bauen und Flugzeuge in den Fahrplan holen.",
      "Seit Version 0.18 gibt es einen Flugplatz und bis zu drei Inselflieger – sie fliegen ganz ohne Tide.",
    ],
    [
      "Die Zeitung sollte einen Namen bekommen, der nach Juist klingt.",
      "Sie heißt jetzt „Juister Klatschblatt“.",
    ],
  ];
  pages.push(`<section class="page">
<span class="kicker">LESERBRIEFE</span>
<h2>Ihr habt gefragt, wir haben gebaut</h2>
<p class="lead" style="margin-bottom:4mm">Über den Feedback-Knopf sind inzwischen <b>${n(f.feedback.umgesetzt)}</b> Wünsche umgesetzt worden. Diese Woche ging es vor allem um Töwerland – mit eigenen Worten nacherzählt, ohne Namen.</p>
${briefe.map(([w, a]) => `<div class="brief"><div class="w"><b>Euer Wunsch:</b> ${w}</div><div class="a"><b>Was daraus wurde:</b> ${a}</div></div>`).join("")}
<div class="cols2" style="margin-top:4mm">
<div class="box tip"><h3>So schickst du uns einen Wunsch</h3>Tippe in einem Spiel oben rechts auf <b>💬 Feedback</b>, schreib deinen Wunsch hinein und schick ihn ab. Bitte keine Namen oder Adressen hineinschreiben!</div>
<div class="box wissen"><h3>Und Norddeich?</h3>Den Hafen auf dem Festland hat sich die Redaktion selbst gewünscht. Auch so entsteht manchmal etwas Neues!</div>
</div>
<div style="margin-top:5mm;border:0.6mm solid #1d3550;border-radius:2.4mm;overflow:hidden">${danke()}</div>
${foot(7)}</section>`);

  // 8 – Alle Spiele, Lösungen, Impressum
  const nach = [...f.spiele].sort((a, b) => b.seit.localeCompare(a.seit));
  const loesung = [
    `1. ${hoch[0]?.uhr ?? "–"} Uhr`,
    `2. ${niedrig.length}-mal`,
    `3. ${passt(t, 13 * 60) ? "Ja" : "Nein"}`,
    `4. ab ${t.fenster.find((w) => min(w.von) >= 12 * 60)?.von ?? "–"} Uhr`,
    `Puzzle: ${plan
      .filter((m) => passt(t, m))
      .map(uhr)
      .join(" und ")} Uhr klappen`,
  ].join(" · ");
  pages.push(`<section class="page">
<span class="kicker">ÜBERSICHT</span>
<h2>Alle Spiele und die Lösungen</h2>
<p class="lead" style="margin-bottom:3mm">Alle ${f.spiele.length} Spiele mit ihrer Version am Erscheinungstag – das neueste zuerst. Antippen oder <b>dampf.vercel.app</b> öffnen.</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 6mm;font-size:10.5pt">${nach
    .map(
      (s) =>
        `<div style="display:flex;justify-content:space-between;border-bottom:0.3mm dotted #8fa3b5;padding:0.8mm 0"><a href="${url(s.slug)}" style="color:#1d3550;font-weight:700;text-decoration:none">${s.titel}</a><span style="color:#5d6b78">Version ${s.version}</span></div>`,
    )
    .join("")}</div>
<div class="cols2" style="margin-top:5mm;grid-template-columns:34mm 1fr 34mm;gap:4mm;align-items:center">
<div style="text-align:center"><a class="qr" href="${url("toewerland")}">${qr.toewerland}</a><div class="cap" style="text-align:center">Töwerland</div></div>
<div class="upside"><b>Lösungen Tide-Rätsel:</b> ${loesung}</div>
<div style="text-align:center"><a class="qr" href="${SITE}/">${qr.start}</a><div class="cap" style="text-align:center">Alle Spiele</div></div>
</div>
<div class="cols2" style="margin-top:5mm;gap:4mm;align-items:start">
<div><h3>Vorschau</h3><p style="font-size:9.5pt">Nächsten Sonntag kommt Ausgabe 3 – mit allem, was diese Woche neu dazukommt. Ihr habt eine Idee für das Magazin? Ab damit in den Feedback-Knopf!</p></div>
<div class="box tip"><h3>Alle Hefte</h3>Ausgabe 1 und alle weiteren findest du auf der Startseite unter „Alle Ausgaben“.</div>
</div>
<div class="impressum" style="margin-top:4mm"><b>Dampf – Das Magazin</b>, Ausgabe ${f.ausgabe}, ${DATUM}. Herausgegeben von der Dampf-Redaktion, geschrieben und gestaltet mit Claude (KI). Zahlen: Stand ${f.stand}; Gezeiten für ${t.datum} mit dem Modell aus Töwerland berechnet, ohne Gewähr – nicht zur Navigation. Spielbilder: Bildschirmfotos aus Töwerland. Kartendaten in Töwerland: © OpenStreetMap-Mitwirkende (ODbL), über Overture Maps; Pegeldaten: WSV, PEGELONLINE. Kartendaten in „Mein Hilden“: © OpenStreetMap-Mitwirkende, Overture Maps, Geobasis NRW; Fahrplan: DELFI e.V. / gtfs.de (CC BY 4.0). Orts- und Schiffsnamen nur so, wie sie in den Spielen vorkommen. Kostenlos, ohne Werbung: ${SITE}</div>
${foot(8)}</section>`);
  return pages;
}
