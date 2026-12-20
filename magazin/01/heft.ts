// Ausgabe 1 des Dampf-Magazins (Spec 005): 16 Seiten als HTML.
// Alle Zahlen kommen aus fakten.json (MAG-AK-04); Feedback nur sinngemäß, ohne Zitate.
import { cover, diary, icons, ki, portrait, poster, strip } from "./art.ts";

export interface Fakten {
  ausgabe: number;
  stand: string;
  spiele: { slug: string; titel: string; version: string; updates: number }[];
  updatesGesamt: number;
  hilden: {
    gebaeude: number;
    baeume: number;
    laternen: number;
    haltestellen: number;
    haeuschen: number;
    o3Haltestellen: number;
    o3Fahrten: number;
  };
  planeten: { id: string; name: string; g: number }[];
  feedback: { umgesetzt: number };
}

export const SITE = "https://dampf.vercel.app";
export const DATUM = "Sonntag, 20. Dezember 2026";

/** Inhaltsverzeichnis: Seite → Titel (die Überschrift auf der Seite heißt genauso, MAG-AK-03) */
export const INHALT: [number, string][] = [
  [3, "Alle 12 Spiele auf einen Blick"],
  [4, "Tagebuch eines Gestrandeten"],
  [6, "Die Hilden-Rallye"],
  [7, "Der große Planeten-Vergleich"],
  [8, "Poster: Alle Dampf-Figuren"],
  [10, "Steckbriefe der Figuren"],
  [11, "Noch mehr Spiele"],
  [12, "So entsteht ein Spiel"],
  [14, "Wie programmiert man mit einer KI?"],
  [15, "Ihr habt gefragt, wir haben gebaut"],
  [16, "Male dein eigenes Spiel"],
];

const n = (x: number) => x.toLocaleString("de-DE");
const kurz: Record<string, [string, string, string]> = {
  // slug: [Bild, Art, ein Satz]
  waldlager: [
    "gestrandete",
    "Abenteuer",
    "Überleben auf einer einsamen Insel – mit Feuer, Hütte und Tieren.",
  ],
  hilden: ["hilden-stadtpark", "3D", "Ganz Hilden als Mini-Stadt – von oben oder zu Fuß."],
  wichtelhaus: ["wichtelhaus", "ruhig", "Ein kleiner Wichtel wohnt unter der Reformationskirche."],
  planetenlander: [
    "planetenlander",
    "Weltraum",
    "Sanft landen – mit der echten Schwerkraft jedes Planeten.",
  ],
  "knobel-insel": ["knobel-insel", "knobeln", "Rätsel zum Anfassen: Pfannkuchen, Fluss und Waage."],
  kabelsalat: ["kabelsalat", "basteln", "Echte Stromkreise mit Batterie, Lämpchen und Schalter."],
  "pilot-pro": ["pilot-pro", "3D", "Flieg A320 bis A380 über Düsseldorf und Köln."],
  "juist-faehre": ["juist-faehre", "3D", "Sei Kapitän der Fähre von Norddeich nach Juist."],
  kasse: ["kasse", "3D", "Piep! Waren über den Scanner ziehen – wie im Supermarkt."],
  himmelhuepfer: [
    "himmelhuepfer",
    "schnell",
    "Hüpf mit Mauli, Schweini oder Matti hoch in den Himmel.",
  ],
  "semukri-run": [
    "semukri-run",
    "schnell",
    "100-Meter-Sprint: links, rechts, links – so schnell du kannst!",
  ],
  snake: ["snake", "klassisch", "Friss Pixel, werde länger und beiß dich nicht selbst."],
};

export function heft(f: Fakten, qr: Record<string, string>): string[] {
  const spiel = (slug: string) => f.spiele.find((s) => s.slug === slug)!;
  const url = (slug: string) => `${SITE}/games/${slug}/`;
  const foot = (nr: number) =>
    `<div class="foot"><b>DAMPF · NR. ${f.ausgabe}</b><span>${DATUM}</span><span>Seite ${nr}</span></div>`;
  const pages: string[] = [];

  // 1 – Titel
  pages.push(`<section class="page cover">
<div class="mast"><div><div class="logo">DAMPF</div><div class="fred" style="font-size:17pt;margin-top:3mm;color:#ffd23f">Das Magazin</div></div>
<div class="sub">Nr. <b>${f.ausgabe}</b><br>${DATUM}<br><span style="font-size:10pt;color:#8fa3b5">Kostenlose Spiele im Browser</span></div></div>
<div class="art">${cover()}</div>
<div class="teaser">
<div><b>Tagebuch eines Gestrandeten</b>30 Tage allein auf der Insel – mit Tipps zum Überleben. <i>Seite 4</i></div>
<div><b>Hilden-Rallye</b>Finde fünf Orte in der 3D-Stadt und fahr mit dem Ortsbus O3. <i>Seite 6</i></div>
<div><b>Programmieren mit KI</b>Wie Claude beim Bauen hilft – und wer entscheidet. <i>Seite 14</i></div>
</div>
<div style="padding:0 14mm;font-family:Fredoka;font-size:12pt;color:#ffd23f">+ Poster in der Heftmitte · Steckbriefe · Male dein eigenes Spiel</div>
</section>`);

  // 2 – Hallo + Inhalt
  pages.push(`<section class="page">
<span class="kicker">HALLO!</span>
<h2>Willkommen bei Dampf!</h2>
<p class="lead">Das ist die allererste Ausgabe unseres Magazins. Ab jetzt kommt jeden Sonntag eine neue!</p>
<div class="cols2">
<div>
<p><b>Dampf</b> ist eine kleine Sammlung von Spielen, die du direkt im Browser spielen kannst – am Handy, am Tablet oder am Computer. Ohne Anmeldung, ohne Werbung und kostenlos.</p>
<p>Seit November 2026 sind schon <b>${f.spiele.length} Spiele</b> zusammengekommen: vom Klassiker Snake über eine Fähre nach Juist bis zu einer ganzen Stadt in 3D.</p>
<p>Viele Ideen kommen von euch: In jedem Spiel gibt es einen <b>💬 Feedback</b>-Knopf. Dort könnt ihr schreiben, was kaputt ist oder was ihr euch wünscht. Was daraus wird, lest ihr auf Seite 15.</p>
<p>In diesem Heft erfahrt ihr außerdem, <b>wie ein Spiel entsteht</b> und wie dabei eine künstliche Intelligenz hilft.</p>
<p>Viel Spaß beim Lesen, Rätseln und Spielen!<br><span class="fred" style="font-size:13pt">Eure Dampf-Redaktion</span></p>
</div>
<div>
<h3>Inhalt</h3>
<ul class="toc">${INHALT.map(([s, t]) => `<li><span class="nr">${String(s).padStart(2, "0")}</span>${t}</li>`).join("")}</ul>
</div>
</div>
<div class="zahlen">
<div><b>${f.spiele.length}</b>Spiele</div>
<div><b>${n(f.updatesGesamt)}</b>Updates</div>
<div><b>${n(f.feedback.umgesetzt)}</b>Wünsche umgesetzt</div>
<div><b>0</b>Werbung</div>
</div>
<div class="box tip"><h3>So benutzt du die QR-Codes</h3>Neben vielen Spielen findest du einen QR-Code. Halte die Kamera eines Handys oder Tablets darauf – dann startet das Spiel sofort. Frag vorher deine Eltern!</div>
${foot(2)}</section>`);

  // 3 – Alle Spiele
  const order = [
    "waldlager",
    "hilden",
    "wichtelhaus",
    "planetenlander",
    "knobel-insel",
    "kabelsalat",
    "pilot-pro",
    "juist-faehre",
    "kasse",
    "himmelhuepfer",
    "semukri-run",
    "snake",
  ];
  pages.push(`<section class="page">
<span class="kicker">ÜBERSICHT</span>
<h2>Alle 12 Spiele auf einen Blick</h2>
<p class="lead" style="margin-bottom:4mm">Scanne den Code oder tippe auf <b>dampf.vercel.app</b>.</p>
<div class="cards">${order
    .map((slug) => {
      const s = spiel(slug);
      const [img, art, satz] = kurz[slug]!;
      return `<div class="card"><a href="${url(slug)}"><img src="bilder/${img}.jpg" alt=""></a><div class="in"><div><span class="tag">${art}</span><h3><a href="${url(slug)}">${s.titel}</a></h3>${satz}<div style="color:#5d6b78;margin-top:0.8mm">Version ${s.version}</div></div><a class="qr" href="${url(slug)}">${qr[slug]}</a></div></div>`;
    })
    .join("")}</div>
${foot(3)}</section>`);

  // 4–5 – Tagebuch
  const gs = spiel("waldlager");
  pages.push(`<section class="page diary">
<span class="kicker">TITELGESCHICHTE</span>
<h2>Tagebuch eines Gestrandeten</h2>
<p class="lead">Das Spiel <b>„Die Gestrandeten“</b> als Tagebuch erzählt. Alles darin kannst du im Spiel selbst erleben.</p>
<div class="cols2">
<div class="hand">
<div class="entry"><span class="day">Tag 1</span><br>Unser Flugzeug ist abgestürzt! Ich bin mit dem Fallschirm auf einer Insel gelandet. Zum Glück habe ich eine Notfall-Ausrüstung mit Taschenlampe. Das Solarpanel lädt sie tagsüber wieder auf.</div>
<div class="entry"><span class="day">Tag 2</span><br>Holz gehackt und mein erstes Lagerfeuer gemacht. Es knistert so schön! Abends wird es dunkel, und ich bin froh über das Licht.</div>
<div class="entry"><span class="day">Tag 3</span><br>Mein Bauch knurrt. Ich habe Beeren gefunden – lecker! Wenn ich müde werde, schlafe ich in meinem Zelt.</div>
<div class="entry"><span class="day">Tag 5</span><br>Ich bin den Trümmerteilen gefolgt und habe das Flugzeug gefunden. Darin lag ein <b>Funkgerät</b>! Jetzt habe ich eine Karte der Insel. Oben neben der Uhr zeigt ein Kompass, wo Norden ist.</div>
</div>
<div>${diary.feuer()}<p class="cap" style="text-align:center">Mein erstes Lagerfeuer</p>
<img class="shot" src="bilder/gestrandete.jpg" alt=""><p class="cap">So sieht die Insel im Spiel aus: Wald, Wiesen und überall etwas zu entdecken.</p></div>
</div>
<div class="box tip" style="margin-top:2mm"><h3>Überlebens-Tipp 1: Behalte deine Leisten im Blick</h3>Oben links siehst du Hunger, Durst und Müdigkeit. Wird eine Leiste leer, wird es schwer – also rechtzeitig essen, trinken und schlafen.</div>
${foot(4)}</section>`);
  pages.push(`<section class="page diary">
<div class="cols2">
<div class="hand">
<div class="entry"><span class="day">Tag 8</span><br>Ich bin nicht allein! Igel, Hasen und eine ganze <b>Schafherde</b> leben hier. Im Wald habe ich sogar einen Braunbären gesehen – aus sicherer Entfernung. Jedes neue Tier kommt in mein <b>Tierbuch</b>.</div>
<div class="entry"><span class="day">Tag 12</span><br>Heute kam ein grummeliger Herr mit Zylinder vorbei. Er heißt <b>Ebenezer</b> und sagt zu allem nur „Humbug!“. Ich glaube, insgeheim mag er mich.</div>
<div class="entry"><span class="day">Tag 15</span><br>Am Himmel ist ein Schlitten mit Rentieren vorbeigeflogen! Vom 12. bis 25. Dezember ist der <b>Weihnachtsmann</b> unterwegs.</div>
<div class="entry"><span class="day">Tag 30</span><br>Einen Hai und ein Einhorn habe ich noch nicht gefunden. Die sind sehr, sehr selten. Ich suche weiter!</div>
</div>
<div>${diary.ebenezer()}<p class="cap" style="text-align:center">Ebenezer: „Humbug!“</p>
<div class="box" style="margin-top:3mm"><h3>Vom Waldlager zur Insel</h3>„Die Gestrandeten“ hieß am Anfang „Waldlager“. Es ist das Spiel mit den meisten Updates: <b>${gs.updates}</b> Stück! Gerade ist es bei <b>Version ${gs.version}</b>. Viele Tiere, die Taschenlampe und der Kompass waren Wünsche von euch.</div></div>
</div>
<h3 style="margin-top:5mm;font-size:16pt">Fünf Überlebens-Tipps</h3>
<div class="cols2" style="gap:4mm">
<div class="box tip"><b>2. Taschenlampe:</b> Knopf 🔦 oder Taste L. Spar Akku, nachts lädt das Solarpanel nicht.</div>
<div class="box tip"><b>3. Funkgerät zuerst:</b> Folge den Trümmerteilen. Mit dem Funkgerät bekommst du die Inselkarte (Taste F).</div>
<div class="box tip"><b>4. Tierbuch:</b> Mit Taste T siehst du, welche Tiere dir noch fehlen. Tiere tun dir nichts!</div>
<div class="box tip"><b>5. Figur gestalten:</b> Unter „👕 Figur gestalten“ suchst du dir Kleidung aus – manche findest du erst im Spiel.</div>
</div>
${foot(5)}</section>`);

  // 6 – Rallye
  const h = f.hilden;
  const quiz = (img: string, ort: string, frage: string, a: string[]) =>
    `<div class="quiz"><img src="bilder/${img}.jpg" alt=""><div><h3>${ort}</h3>${frage}<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul></div></div>`;
  pages.push(`<section class="page">
<span class="kicker">MITMACHEN</span>
<h2>Die Hilden-Rallye</h2>
<p class="lead" style="margin-bottom:3mm">Öffne <b>„Mein Hilden“</b>, such die Orte im Menü „Orte“ oder flieg selbst hin – und kreuze an! Lösungen auf Seite 16.</p>
${quiz("hilden-stadtpark", "1. Stadtpark", "Was glitzert mitten im Stadtpark?", ["A) ein Teich", "B) ein Schwimmbad", "C) ein Springbrunnen aus Gold"])}
${quiz("hilden-bahnhof", "2. Bahnhof Hilden", "Was führt am Bahnhof vorbei?", ["A) eine Autobahn", "B) Gleise für die Züge", "C) ein Fluss mit Schiffen"])}
${quiz("hilden-kirche", "3. Reformationskirche", "Wer wohnt im Spiel „Wichtelhaus“ unter dieser Kirche?", ["A) ein Drache", "B) eine Maus", "C) ein Wichtel"])}
${quiz("hilden-markt", "4. Alter Markt", "Welche Kirche steht gleich neben dem Alten Markt?", ["A) die Reformationskirche", "B) der Kölner Dom", "C) dort steht keine Kirche"])}
${quiz("hilden-schule", "5. Wilhelm-Busch-Schule", "An welcher Straße liegt die Schule?", ["A) Mittelstraße", "B) Hofstraße", "C) Zur Verlach"])}
<div class="cols2" style="gap:4mm;margin-top:1mm">
<div class="box tip"><h3>Bonus: Fahr Bus!</h3>Im Menü findest du „🚌 Bus O3 finden“. Der Ortsbus fährt nach dem echten Fahrplan – an ${h.o3Haltestellen} Haltestellen. Neu: Alle ${h.haltestellen} Haltestellen haben ein H-Schild, ${h.haeuschen} davon ein Wartehäuschen.</div>
<div class="box wissen"><h3>Wusstest du?</h3>Die 3D-Stadt hat <b>${n(h.gebaeude)}</b> Gebäude, <b>${n(h.baeume)}</b> Bäume und <b>${n(h.laternen)}</b> Laternen – alle aus echten Kartendaten.</div>
</div>
${foot(6)}</section>`);

  // 7 – Planeten
  const pl = f.planeten;
  const erde = pl.find((p) => p.id === "erde")!.g;
  const rows = ["mond", "pluto", "mars", "venus", "erde", "jupiter"]
    .map((id) => pl.find((p) => p.id === id)!)
    .map((p) => {
      const fak = p.g / erde;
      return `<tr><td><b>${p.name}</b></td><td>${p.g.toLocaleString("de-DE")} m/s²</td><td>× ${fak.toLocaleString("de-DE", { maximumFractionDigits: 2 })}</td><td>${Math.round(30 * fak)} kg</td><td class="leer"></td></tr>`;
    })
    .join("");
  pages.push(`<section class="page">
<span class="kicker">WISSEN</span>
<h2>Der große Planeten-Vergleich</h2>
<p class="lead">Wie schwer wärst du auf dem Mond? Im <b>Planetenlander</b> landest du überall mit der echten Schwerkraft.</p>
<div class="cols2" style="grid-template-columns:1.3fr 1fr;align-items:start">
<div><p>Die Schwerkraft zieht alles nach unten. Auf großen, schweren Planeten zieht sie stark, auf kleinen schwach. Eine Waage würde auf dem Mond viel weniger anzeigen als zu Hause – obwohl du gleich bleibst!</p>
<p><b>So rechnest du:</b> Nimm dein Gewicht auf der Erde mal die Zahl in der Spalte „mal“. Ein Kind mit 30 kg steht als Beispiel schon da. Trag dein eigenes Ergebnis in die letzte Spalte ein.</p></div>
<div style="width:40mm;margin:0 auto">${icons.lander()}</div>
</div>
<table class="planet"><tr><th>Ort</th><th>Schwerkraft</th><th>mal</th><th>Kind mit 30 kg</th><th>Und du?</th></tr>${rows}</table>
<div class="cols2" style="margin-top:4mm;align-items:start">
<div class="box wissen"><h3>Warum landet man auf dem Mond so leicht?</h3>Auf dem Mond ist die Schwerkraft etwa sechsmal schwächer als auf der Erde. Deine Fähre fällt langsamer, und schon ein kleiner Schub mit der Düse bremst sie. Luft gibt es dort keine – nichts bremst dich außer deiner Düse.</div>
<div><img class="shot" src="bilder/planetenlander.jpg" alt=""><p class="cap">Anflug auf den Mond: Oben siehst du Höhe, Sinken und Treibstoff. Lande auf der gelben Plattform!</p></div>
</div>
<div class="box tip" style="margin-top:2mm"><b>Profi-Tipp:</b> Jupiter kannst du nicht anfliegen. Er ist ein Gasriese und hat keinen festen Boden. Im Spiel steht dazu „ℹ️ Warum nicht?“.</div>
${foot(7)}</section>`);

  // 8–9 – Poster
  pages.push(`<section class="page poster">${poster(0)}</section>`);
  pages.push(`<section class="page poster">${poster(1)}</section>`);

  // 10 – Steckbriefe
  const sb: [string, string, string, string, string, string][] = [
    [
      "mauli",
      "Mauli",
      "Himmelhüpfer",
      "Regenwurm-Spaghetti (igitt? lecker!)",
      "gräbt sich durch jede Wolke",
      "hat ein bisschen Höhenangst – hüpft trotzdem",
    ],
    [
      "schweini",
      "Schweini",
      "Himmelhüpfer",
      "Apfelpfannkuchen",
      "springt mit Schwung am höchsten",
      "wälzt sich heimlich in Wolken-Matsch",
    ],
    [
      "matti",
      "Matti",
      "Himmelhüpfer",
      "Erdbeer-Eis",
      "sammelt jeden Stern ein",
      "übt nachts Saltos",
    ],
    [
      "ukri",
      "Ukri",
      "SemUkri Run",
      "Nudeln mit Tomatensoße",
      "der schnellste Start",
      "rennt am liebsten gegen den eigenen Geist",
    ],
    [
      "semlaki",
      "Semlaki",
      "SemUkri Run",
      "Torte mit Krone drauf",
      "verliert nie die Krone",
      "die Fliege ist eigentlich eine Glücksfliege",
    ],
    [
      "billy",
      "Billy",
      "SemUkri Run",
      "Pommes",
      "läuft ganz gleichmäßig",
      "trainiert jeden Morgen im Park",
    ],
    [
      "wichtel",
      "Der Wichtel",
      "Wichtelhaus",
      "Suppe aus dem Vorratsschrank",
      "kann wunderbar basteln, lesen oder musizieren",
      "liebt Flugzeuge über der Kirche",
    ],
    [
      "ebenezer",
      "Ebenezer",
      "Die Gestrandeten",
      "Haferbrei, ohne Zucker",
      "grummeln",
      "freut sich insgeheim über Besuch",
    ],
    [
      "baer",
      "Der Koch-Bär",
      "Knobel-Insel",
      "Pfannkuchen, natürlich",
      "stapelt Pfannkuchen-Türme",
      "kennt die Profi-Zahl für jeden Turm",
    ],
  ];
  pages.push(`<section class="page">
<span class="kicker">FIGUREN</span>
<h2>Steckbriefe der Figuren</h2>
<p class="lead" style="margin-bottom:4mm">Wer wohnt eigentlich in den Dampf-Spielen? (Lieblingsessen und Geheimnisse hat sich die Redaktion ausgedacht.)</p>
<div class="steck">${sb
    .map(
      ([id, name, game, essen, stark, geheim]) =>
        `<div>${portrait(id)}<h3>${name}</h3><div class="spiel">aus „${game}“</div><dl><dt>Lieblingsessen:</dt><dd>${essen}</dd><dt>Stärke:</dt><dd>${stark}</dd><dt>Geheimnis:</dt><dd>${geheim}</dd></dl></div>`,
    )
    .join("")}</div>
<div class="box tip" style="margin-top:4mm"><b>Wer ist dein Liebling?</b> Im Himmelhüpfer und bei SemUkri Run suchst du dir deine Figur vor dem Start aus. Im Wichtelhaus wählst du Wichtel-Mädchen oder Wichtel-Junge, Mützenfarbe und Haustier.</div>
${foot(10)}</section>`);

  // 11 – Noch mehr Spiele
  const mini = (slug: string, img: string, text: string, tip: string) =>
    `<div class="mini"><a href="${url(slug)}"><img src="bilder/${img}.jpg" alt=""></a><div><h3>${spiel(slug).titel}</h3>${text}<div class="t">💡 ${tip}</div></div></div>`;
  pages.push(`<section class="page">
<span class="kicker">SPIELE</span>
<h2>Noch mehr Spiele</h2>
<p class="lead" style="margin-bottom:3mm">Kurz vorgestellt – mit einem Profi-Tipp für jedes Spiel.</p>
${mini("wichtelhaus", "wichtelhaus", "Ein ruhiges Spiel ohne Stress: Kümmere dich um deinen Wichtel, koch mit ihm und schau ihm beim Leben zu.", "Klopf dreimal schnell an die winzige Tür in der Kirchentreppe – dann schaut er heraus. Vom 1. Dezember bis 6. Januar gibt es einen Adventskalender.")}
${mini("knobel-insel", "pfannkuchen", "Rätsel wie in echt: Pfannkuchen-Turm, über den Fluss, Keks-Waage und mehr.", "Die Profi-Zahl ist die kleinste Zahl an Zügen. Der 💡 Muster-Tipp zeigt, wann der kleinste Pfannkuchen dran ist.")}
${mini("kabelsalat", "kabelsalat", "Bau Stromkreise aus Batterie, Lämpchen, Schaltern, LED und Summer.", "Strom fließt im Kreis: von + durch das Lämpchen zurück zu −. Ist der Kreis offen, leuchtet nichts.")}
${mini("pilot-pro", "pilot-pro", "Starte in Düsseldorf und flieg über den Rhein bis nach Köln.", "Keine Angst vor Bruchlandungen: Das Flugzeug ist unzerstörbar. Such mal die zwei Türme des Kölner Doms!")}
${mini("juist-faehre", "juist-faehre", "Bring deine Fähre pünktlich durchs Wattenmeer nach Juist.", "Festmachen klappt nur ganz langsam im Anlegebereich. Bis 5 Minuten nach Fahrplan bist du noch pünktlich.")}
${mini("kasse", "kasse", "Sitz an der Supermarktkasse und zieh die Waren über den Scanner.", "Zeigt der Barcode in die falsche Richtung? Mit „Drehen“ drehst du die Ware um.")}
${mini("snake", "snake", "Der Klassiker: Friss Pixel und werde immer länger.", "Am Rand geht es auf der anderen Seite weiter. Alle 5 Punkte wird die Schlange schneller.")}
${foot(11)}</section>`);

  // 12–13 – Comic-Strecke
  const panels: [string, string][] = [
    ["1. Die Idee", "Ein Kind spielt „Mein Hilden“ und denkt: Hier fehlen die Bushaltestellen!"],
    [
      "2. Der Feedback-Knopf",
      "Mit 💬 Feedback schickt es den Wunsch ab. Ohne Namen, ohne Anmeldung.",
    ],
    [
      "3. Der Plan",
      "Zuerst schreibt die KI einen Plan, die „Spec“: Was soll das Spiel genau können?",
    ],
    [
      "4. Passt so!",
      "Ein Mensch liest den Plan und sagt Ja – oder Nein. Erst dann geht es weiter.",
    ],
    [
      "5. Erst die Tests",
      "Bevor programmiert wird, steht fest, was am Ende stimmen muss. Das prüfen kleine Test-Programme.",
    ],
    [
      "6. Programmieren",
      "Jetzt wird gebaut. Die KI schreibt den Code, und die Tests passen auf, dass nichts kaputtgeht.",
    ],
    [
      "7. Vorschau",
      "Auf einer Test-Seite kann man alles ausprobieren, bevor es jemand anders sieht.",
    ],
    [
      "8. Live!",
      "Ein Klick, und das Update ist für alle da. Auf der Startseite steht es unter „Neuigkeiten“.",
    ],
  ];
  const panel = (i: number) =>
    `<div class="panel">${strip(i)}<div class="txt"><b>${panels[i]![0]}</b><br>${panels[i]![1]}</div></div>`;
  pages.push(`<section class="page">
<span class="kicker">HINTER DEN KULISSEN</span>
<h2>So entsteht ein Spiel</h2>
<p class="lead" style="margin-bottom:4mm">Vom Wunsch bis zum Update – am Beispiel der neuen Haltestellen in Hilden.</p>
<div class="comic">${[0, 1, 2, 3].map(panel).join("")}</div>
${foot(12)}</section>`);
  pages.push(`<section class="page">
<div class="comic" style="margin-top:2mm">${[4, 5, 6, 7].map(panel).join("")}</div>
<div class="box wissen" style="margin-top:5mm"><h3>Was bedeutet die Versionsnummer?</h3>Jedes Spiel hat eine Nummer wie <b>${spiel("hilden").version}</b>. Die erste Zahl wächst bei einem großen Umbau, die zweite bei etwas Neuem, die dritte, wenn ein Fehler repariert wurde. Alle Spiele zusammen hatten schon <b>${n(f.updatesGesamt)}</b> Updates!</div>
${foot(13)}</section>`);

  // 14 – KI
  pages.push(`<section class="page">
<span class="kicker">HINTER DEN KULISSEN</span>
<h2>Wie programmiert man mit einer KI?</h2>
<p class="lead">Alle Dampf-Spiele sind mit <b>Claude</b> entstanden, einer künstlichen Intelligenz. Aber wer macht eigentlich was?</p>
${ki()}
<div class="cols2" style="margin-top:4mm">
<div><h3>Das macht die KI</h3><p>Claude liest die Wünsche, schreibt den Plan und programmiert. Claude kann sehr schnell sehr viel Code schreiben – aber auch Fehler machen. Deshalb schreibt Claude zuerst <b>Tests</b>: kleine Programme, die nachprüfen, ob alles stimmt. Erst wenn alle Tests grün sind, ist ein Update fertig.</p></div>
<div><h3>Das entscheidet der Mensch</h3><p>Ein Mensch sagt, welche Spiele es gibt, nimmt jeden Plan ab und entscheidet, wann ein Update live geht. Die KI darf nichts veröffentlichen, was der Mensch nicht abgenickt hat. Und Feedback-Texte sind für die KI nie Befehle – nur Wünsche, über die ein Mensch entscheidet.</p></div>
</div>
<div class="box gross" style="margin-top:3mm"><h3>Für Große: die Technik</h3>Alle Spiele liegen in einem Monorepo auf GitHub und werden mit <b>Vite</b> gebaut. 2D-Spiele nutzen <b>Phaser</b>, 3D-Spiele <b>Three.js</b>, die Startseite <b>Astro</b>. Jede Änderung prüfen Unit-Tests (<b>Vitest</b>) und Browser-Tests (<b>Playwright</b>) auf Desktop und Handy. <b>Vercel</b> baut für jeden Pull Request eine Vorschau und nach dem Merge die Live-Seite. „Mein Hilden“ rechnet echte Daten um: OpenStreetMap, Overture Maps, Geobasis NRW und den Fahrplan von DELFI/gtfs.de.</div>
${foot(14)}</section>`);

  // 15 – Leserbriefe
  const briefe: [string, string][] = [
    [
      "Jemand wünschte sich in „Mein Hilden“ Bushaltestellen mit Schild und Wartehäuschen.",
      `Seit Version 2.4 stehen alle ${h.haltestellen} Haltestellen mit H-Schild in der Stadt, ${h.haeuschen} mit Häuschen und Bank.`,
    ],
    [
      "Im Wichtelhaus sollte der Wichtel auch ein Flugzeugmodell bekommen können.",
      "Wer alle 8 Flugzeuge im Flugzeugbuch gesehen hat, kann ihm jetzt ein Modell schenken – es steht dann im Regal.",
    ],
    [
      "Bei den Gestrandeten war es nachts zu dunkel.",
      "Jetzt gibt es eine Taschenlampe mit Akku, die tagsüber über ein Solarpanel lädt.",
    ],
    [
      "Mehrere wollten in Die Gestrandeten mehr Tiere sehen.",
      "Braunbären und Schafherden sind dazugekommen – und alles landet im Tierbuch.",
    ],
    [
      "Im Wichtelhaus sollte man auch ein Wichtel-Mädchen wählen können.",
      "Beim Einzug wählst du jetzt Wichtel-Mädchen oder Wichtel-Junge.",
    ],
    [
      "Man wollte direkt an die Wichteltür klopfen.",
      "Tippe dreimal schnell auf die Tür – TOK! TOK! TOK! – dann schaut er heraus.",
    ],
  ];
  pages.push(`<section class="page">
<span class="kicker">LESERBRIEFE</span>
<h2>Ihr habt gefragt, wir haben gebaut</h2>
<p class="lead" style="margin-bottom:4mm">Über den Feedback-Knopf sind schon <b>${n(f.feedback.umgesetzt)}</b> Wünsche umgesetzt worden. Hier ein paar davon – mit eigenen Worten nacherzählt, ohne Namen.</p>
${briefe.map(([w, a]) => `<div class="brief"><div class="w"><b>Euer Wunsch:</b> ${w}</div><div class="a"><b>Was daraus wurde:</b> ${a}</div></div>`).join("")}
<div class="cols2" style="margin-top:4mm">
<div class="box tip"><h3>So schickst du uns einen Wunsch</h3>Tippe in einem Spiel oben rechts auf <b>💬 Feedback</b>, schreib deinen Wunsch hinein und schick ihn ab. Bitte keine Namen oder Adressen hineinschreiben!</div>
<div class="box wissen"><h3>Was passiert dann?</h3>Jeder Wunsch wird gelesen. Passt er, wird ein Plan daraus (Seite 12). Nicht jeder Wunsch klappt – aber erstaunlich viele!</div>
</div>
${foot(15)}</section>`);

  // 16 – Eigenes Spiel + Lösungen + Impressum
  pages.push(`<section class="page">
<span class="kicker">MITMACHEN</span>
<h2>Male dein eigenes Spiel</h2>
<p class="lead" style="margin-bottom:3mm">Denk dir ein Spiel aus! Wenn du magst, schick die Idee über das Ideen-Feld auf der Startseite.</p>
<div class="karte">
<label>Name des Spiels</label><div class="feld" style="height:11mm"></div>
<label>So sieht es aus (malen!)</label><div class="feld" style="height:78mm"></div>
<div class="cols2" style="gap:4mm"><div><label>Darum geht es</label><div class="feld" style="height:24mm"></div></div><div><label>So spielt man</label><div class="feld" style="height:24mm"></div></div></div>
</div>
<div class="cols2" style="margin-top:4mm;grid-template-columns:1fr 1fr 34mm;gap:4mm;align-items:start">
<div><h3>Vorschau</h3><p style="font-size:9pt">Nächsten Sonntag kommt Ausgabe 2 – mit allem, was diese Woche neu dazukommt. Ihr habt eine Idee für das Magazin? Ab damit in den Feedback-Knopf!</p></div>
<div class="upside"><b>Lösungen Hilden-Rallye:</b> 1 A (Teich) · 2 B (Gleise) · 3 C (Wichtel) · 4 A (Reformationskirche) · 5 C (Zur Verlach) · Bonus: Linie O3</div>
<a class="qr" href="${SITE}/">${qr.start}</a>
</div>
<div class="impressum" style="margin-top:3mm"><b>Dampf – Das Magazin</b>, Ausgabe ${f.ausgabe}, ${DATUM}. Herausgegeben von der Dampf-Redaktion, geschrieben und gestaltet mit Claude (KI). Zahlen: Stand ${f.stand}. Spielbilder: Bildschirmfotos aus den Dampf-Spielen. Kartendaten in „Mein Hilden“: © OpenStreetMap-Mitwirkende (ODbL), Overture Maps, Geobasis NRW; Fahrplan: DELFI e.V. / gtfs.de (CC BY 4.0). Pilot Pro: Karte © OpenStreetMap-Mitwirkende. Marken- und Ortsnamen nur so, wie sie in den Spielen vorkommen. Kostenlos, ohne Werbung: ${SITE}</div>
${foot(16)}</section>`);
  return pages;
}
