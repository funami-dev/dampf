/**
 * Handbuch für Töwerland (Spec Töwerland, „Handbuch (Version 0.15)“): eine HTML-Seite, aus der
 * auch das PDF gedruckt wird. Alle Zahlen kommen aus den Wertetabellen des Spiels, „Was ist neu“
 * aus dem Änderungsprotokoll in game.json. Reine Funktion ohne Dateizugriff (für den Test).
 */
import { BAR_DROP, KEEP_ISSUES, LONG_WAIT } from "../logic/news.ts";
import {
  BEACH_PRICE,
  BEACH_UPKEEP,
  DAYS_PER_MONTH,
  DEMOLISH_SHARE,
  HOUSE_PRICE,
  HOUSE_UPKEEP,
  PATH_PRICE,
  PATH_UPKEEP,
  PIER_PRICE,
  PIER_UPKEEP,
  SELL_SHARE,
  SLIDERS,
  SLIDER_IDS,
  START_CAPITAL,
  SHOP_TAX,
  DINNER_TAX,
  FLIGHT_FARE,
  euro,
  shipEcon,
} from "../logic/balance.ts";
import { BASKETS } from "../logic/beach.ts";
import { EMPTY_MOOD, FREIGHT_FEE, GOODS_USE, HALL_STORE } from "../logic/goods.ts";
import {
  BEDS_PER_ROOM,
  HOUSE_ROOMS,
  KURHAUS_BEACH,
  AIRFIELD_STANDS,
  sizeOf,
  PIER_BERTHS,
  Path,
  SECTION_CAPACITY,
  SECTION_TILES,
  WOHNHAUS_RENTED,
} from "../logic/build.ts";
import { KEEL_CLEARANCE } from "../logic/channel.ts";
import { BONUS_TEXT, CHAR, CHAR_BONUS, CHAR_TEXT } from "../logic/character.ts";
import { INCOMES, INCOME_TEXT } from "../logic/economy.ts";
import {
  ENV_TEXT,
  HOUSE_IN_NATURE,
  NEAR_RUHE_HOUSE,
  NEAR_RUHE_PATH,
  PATH_IN_NATURE,
  RUHE_RANGE,
  AIRFIELD_DAMAGE,
} from "../logic/env.ts";
import { PLAN_DAYS } from "../logic/fleet.ts";
import {
  BIKES,
  BIKE_MOOD,
  BIKE_RANGE,
  BIKE_SPEED,
  DINNER_GUESTS,
  DINNER_MINUTE,
  DINNER_MOOD,
  FLIGHT_MOOD,
  KURHAUS_BOOST,
  LIGHTHOUSE_MOOD,
  SHOP_MOOD,
  BOOKING_RATE,
  MAX_NIGHTS,
  MAX_PEOPLE,
  MIN_NIGHTS,
  SEASON_DEMAND,
  WALK_SPEED,
} from "../logic/guests.ts";
import {
  BAD_DAYS,
  BAD_MOOD,
  JOB_REASON,
  JOB_SLOTS,
  MAX_MOVE_IN,
  NO_JOB_REASON,
  shipSlots,
} from "../logic/locals.ts";
import {
  APOTHEKE_MOOD,
  BAR_ICON,
  BAR_IDS,
  BAR_NAME,
  BLUMEN_MOOD,
  BLUMEN_RANGE,
  MOOD_START,
  NOISE_MOOD,
  NOISE_RANGE,
} from "../logic/mood.ts";
import {
  FLIGHT_FROM,
  FLIGHT_TO,
  PLANE_TYPES,
  SHIP_TYPES,
  START_SHIP,
  shipType,
  tripMinutes,
} from "../logic/ships.ts";
import { START_HOUSES } from "../logic/start.ts";
import { GROUPS } from "../ui/buildbar.ts";

export interface GameManifest {
  title: string;
  version: string;
  changelog: { version: string; date: string; time?: string; items: string[] }[];
}

/** Spielbilder (werden mit `npm run handbuch` aus dem laufenden Spiel aufgenommen) */
export const BILDER = {
  start: "Der Startbildschirm",
  ort: "Der Startort mit Kopfzeile, Pegel und Balken",
  bauen: "Bauleiste mit Vorschau: grün heißt „geht“",
  fahrplan: "Der Fahrplan mit Tidekurve und grünen Fenstern",
  gast: "Ein Gast im Infofenster",
  einheimisch: "Eine Einheimische auf dem Weg zur Arbeit",
  balken: "Ein Balken mit seinen Gründen",
  geld: "Das Geld-Fenster mit den Reglern",
  zeitung: "Das Juister Klatschblatt am Ende des Monats",
  laeden: "Läden und Leuchtturm im Ort",
  norddeich: "Die Ansicht Norddeich mit Abfahrtstafel",
} as const;

const HOUSE_LABEL: Record<string, string> = {
  hotel: "Hotel",
  restaurant: "Restaurant",
  spielzeugladen: "Spielzeugladen",
  blumenladen: "Blumenladen",
  apotheke: "Apotheke",
  kurhaus: "Kurhaus",
  wohnhaus: "Wohnhaus",
};
export type Bild = keyof typeof BILDER;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n: number) => String(n).replace(".", ",");
const pct = (n: number) => `${Math.round(n * 100)} %`;
const table = (head: string[], rows: (string | number)[][]) =>
  `<div class="tabelle"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
const tip = (text: string) => `<aside class="tipp"><strong>Tipp:</strong> ${text}</aside>`;
const big = (text: string) => `<aside class="gross"><strong>Für Große:</strong> ${text}</aside>`;
const bild = (b: Bild) =>
  `<figure><img src="bilder/${b}.jpg" alt="${BILDER[b]}" loading="lazy"><figcaption>${BILDER[b]}</figcaption></figure>`;
const date = (d: string) => {
  const [y, m, t] = d.split("-");
  return `${t}.${m}.${y}`;
};

/** Kapitel als [id, Titel, Inhalt] */
function kapitel(game: GameManifest): [string, string, string][] {
  const ship = shipType(START_SHIP);
  const sliders = SLIDER_IDS.map((id) => {
    const s = SLIDERS[id];
    const f = (v: number) => (s.step < 1 ? `${v.toFixed(2).replace(".", ",")} €` : `${v} €`);
    return [s.name, `${f(s.min)} bis ${f(s.max)}`, f(s.start), s.unit];
  });
  const groups = new Map<number, string[]>();
  for (const t of [...SHIP_TYPES].sort((a, b) => shipEcon(a.id).price - shipEcon(b.id).price)) {
    const p = shipEcon(t.id).price;
    groups.set(p, [...(groups.get(p) ?? []), t.name]);
  }

  return [
    [
      "willkommen",
      "Willkommen auf Juist",
      `<p>In <strong>Töwerland</strong> bist du Bürgermeisterin oder Bürgermeister der
      Nordseeinsel Juist. Die Insel heißt bei den Leuten dort „Töwerland“, das heißt
      Zauberland. Die Karte ist das echte Juist, und Ebbe und Flut kommen wie in echt.</p>
      <p>Du baust Wege, Häuser, Hafen und Strand, planst die Fähren nach dem Wasserstand und
      sorgst dafür, dass Gäste und Einheimische gern auf der Insel sind. Es gibt kein
      Verlieren und keine Aufgaben: Dein Ziel ist, dass <strong>alle Balken im
      Gleichgewicht</strong> sind – Gäste, Einheimische, Umwelt, Charakter und (im Modus
      Wirtschaft) die Kasse.</p>
      ${bild("ort")}`,
    ],
    [
      "start",
      "Spiel starten und speichern",
      `<p>Auf dem Startbildschirm wählst du <strong>Weiterspielen</strong>, <strong>Neues
      Spiel</strong> oder <strong>Laden</strong>.</p>
      <ul>
        <li><strong>Kreativ:</strong> Bauen kostet nichts, es gibt keine Kasse.</li>
        <li><strong>Wirtschaft:</strong> Du startest mit ${euro(START_CAPITAL)} in der Kasse.
        Bauen, Schiffe und Unterhalt kosten Geld.</li>
      </ul>
      <p>Jedes Spiel beginnt im gleichen <strong>Startort</strong>: ${START_HOUSES - 1}
      Wohnhäuser und ein kleines Hotel an einem Sandweg, ein kleiner Anleger mit der Fähre
      ${esc(ship.name)} und ein Strandabschnitt mit Übergang.</p>
      <p>Das Spiel speichert alle 2 Spieltage von selbst, beim Verlassen der Seite und wenn du
      im Menü (☰) auf <strong>Speichern</strong> tippst. Es gibt 3 Speicherplätze.</p>
      ${bild("start")}`,
    ],
    [
      "bedienung",
      "Bedienung",
      table(
        ["Was", "Maus und Tastatur", "Finger"],
        [
          ["Karte verschieben", "Ziehen, Pfeiltasten oder W A S D", "Mit einem Finger ziehen"],
          ["Zoomen", "Mausrad oder + und −", "Zwei Finger oder + und −"],
          ["Pause", "Leertaste", "Knopf ▮▮"],
          ["Tempo", "1, 2, 3", "Knöpfe 1×, 2×, 4×"],
          ["Fahrplan", "Taste F", "Knopf Fahrplan"],
          ["Flugplatz drehen", "Taste R", "Knopf ↻"],
          ["Menü / Werkzeug weglegen", "Esc", "Knopf ☰"],
          ["Haus oder Figur ansehen", "Anklicken", "Antippen"],
        ],
      ) +
        `<p>Ein Spieltag dauert ein paar Minuten. Ein <strong>Monat</strong> im Spiel ist eine
        Spielwoche (${DAYS_PER_MONTH} Tage).</p>`,
    ],
    [
      "tide",
      "Die Insel und Ebbe und Flut",
      `<p>Zweimal am Tag kommt das Wasser (Flut) und geht wieder (Ebbe). Oben links steht der
      <strong>Pegel</strong> mit einem Pfeil (steigt ↑ oder fällt ↓) und die Zeiten von Hoch- und
      Niedrigwasser. Bei Ebbe fällt das Watt trocken – dann kann keine Fähre fahren.</p>
      <p>Auf der Karte gibt es Strand, Dünen, Salzwiesen, Wiesen und Gebüsch. Die
      <strong>Ruhezonen</strong> des Nationalparks sind tabu: Dort darfst du nichts bauen. Wenn
      du ein Werkzeug in der Hand hast, sind sie rot markiert.</p>
      ${big(`Die Gezeiten werden aus echten Messwerten des Pegels Norderney (PEGELONLINE)
      berechnet. Ein Schiff kann fahren, wenn das Wasser an der flachsten Stelle der Fahrrinne
      mindestens so tief ist wie sein Tiefgang plus ${KEEL_CLEARANCE} cm.`)}`,
    ],
    [
      "hafen",
      "Hafen, Schiffe und Fahrplan",
      `<p>Gäste kommen nur mit der Fähre aus Norddeich. Darum brauchst du einen
      <strong>Anleger</strong> im Hafenbecken und einen <strong>Fahrplan</strong>.</p>
      ${table(
        ["Anleger", "Liegeplätze", "Preis", "Unterhalt je Monat"],
        (["klein", "mittel", "gross"] as const).map((s) => [
          s === "gross" ? "groß" : s,
          PIER_BERTHS[s],
          euro(PIER_PRICE[s]),
          euro(PIER_UPKEEP[s]),
        ]),
      )}
      <p>Im Fahrplan siehst du einen Tag von 0 bis 24 Uhr mit der Tidekurve. Die
      <strong>grünen Fenster</strong> zeigen, wann das gewählte Schiff genug Wasser hat. Tippe in
      ein grünes Fenster, um eine Fahrt anzulegen. Planen kannst du heute und die nächsten
      ${PLAN_DAYS - 1} Tage. <strong>Vorschlag</strong> füllt den Tag mit passenden Fahrten,
      <strong>Wie gestern</strong> übernimmt die Fahrten vom Vortag.</p>
      ${bild("fahrplan")}
      <p>Mit <strong>Schiff dazuholen</strong> bekommst du weitere Schiffe – so viele, wie du
      Liegeplätze hast. Schnellboote brauchen ${tripMinutes(ship)} Minuten nach Norddeich.</p>
      ${table(
        ["Schiffe", "Preis", "Unterhalt", "je Fahrt"],
        [...groups].map(([price, names]) => {
          const e = shipEcon(SHIP_TYPES.find((t) => names.includes(t.name))!.id);
          return [names.join(", "), euro(price), euro(e.upkeep), euro(e.trip)];
        }),
      )}
      <p>„Schiff abgeben“ bringt ${pct(SELL_SHARE)} des Preises zurück.</p>
      <h3>✈️ Flugplatz und Inselflieger</h3>
      <p>Hast du einen <strong>Flugplatz</strong> gebaut (Gruppe Ort), kannst du im Fahrplan auch
      <strong>Flugzeuge dazuholen</strong> – höchstens ${AIRFIELD_STANDS}. Flugzeuge fliegen
      unabhängig von der Tide, aber nur zwischen ${FLIGHT_FROM / 60} und ${FLIGHT_TO / 60} Uhr: Das
      ist ihr grünes <strong>Flugfenster</strong>. Fahrgäste nehmen erst die Fähren, dann die
      Flüge – wer zuerst abfährt, nimmt zuerst mit.</p>
      ${table(
        ["Flugzeug", "Plätze", "Flugzeit", "Preis", "Unterhalt"],
        PLANE_TYPES.map((t) => [
          `✈ ${esc(t.name)}`,
          t.pax,
          `${tripMinutes(t)} min`,
          euro(shipEcon(t.id).price),
          euro(shipEcon(t.id).upkeep),
        ]),
      )}
      <p>Der <strong>Flugpreis</strong> ist ${FLIGHT_FARE}× der Fahrpreis. Fluggäste freuen sich
      („Mit dem Inselflieger gekommen +${FLIGHT_MOOD}“).</p>
      ${tip("Kleine Schnellboote haben wenig Tiefgang und können auch bei halber Tide fahren. Große Fähren nehmen viele Gäste mit, brauchen aber viel Wasser.")}`,
    ],
    [
      "norddeich",
      "Norddeich und Güter",
      `<p>Mit dem Knopf <strong>⚓ Norddeich</strong> (Taste N) schaust du auf das Festland: den
      Fährhafen Norddeich mit Molen, Bahnhof Norddeich Mole, Parkplätzen und dem
      <strong>Flugplatz Norddeich</strong>. Die Karte kommt wie Juist aus OpenStreetMap. Bauen kann
      man dort nichts; mit <strong>🏝 Juist</strong> geht es zurück. Auch ein Tipp auf den Südrand
      der Inselkarte, wo die Schiffe verschwinden, springt nach Norddeich.</p>
      <p>Nach der Hälfte der Fahrzeit kommen die Schiffe in Norddeich herein und legen an,
      Flugzeuge landen auf dem Flugplatz. Wer auf eine Fähre wartet, steht an der Wartehalle.</p>
      <ul>
        <li><strong>Abfahrtstafel:</strong> die nächsten Fahrten und Flüge ab Norddeich und die
        Ankünfte aus Juist, dazu das Ende des Tide-Fensters. Antippen zeigt mehr Zeilen.</li>
        <li><strong>Touristen:</strong> wer wartet, wie viele Plätze heute noch frei sind und wer
        schon abgesagt hat.</li>
        <li><strong>Güter:</strong> Lagerstand auf Juist, wie lange er reicht, und die nächsten
        Frachtfahrten.</li>
      </ul>
      ${bild("norddeich")}
      <h3>📦 Waren für Juist</h3>
      <p>Läden, Restaurants, Hotels und das Kurhaus brauchen jeden Tag <strong>Waren</strong>:</p>
      ${table(
        ["Haus", "Waren je Tag"],
        Object.entries(GOODS_USE).map(([k, v]) => [
          HOUSE_LABEL[k] ?? k,
          `${String(v).replace(".", ",")} t`,
        ]),
      )}
      <p>Baust du eine <strong>Güterhalle</strong> (Gruppe Hafen, 2 × 2 Kacheln direkt am Anleger,
      Lager ${HALL_STORE} t), bringen <strong>Frachtschiffe</strong> die Waren: die
      <strong>Frisia VII</strong> (300 t) und die <strong>Frisia VIII</strong> (12 Plätze und 60 t).
      Ihre Fahrten planst du im Fahrplan wie andere Fahrten, auch sie brauchen genug Wasser. Jede
      Fahrt ab Norddeich bringt so viele Waren, wie ins Lager passen. Die Güterhalle verteilt sie
      jeden Morgen um 6 Uhr. Für jede Tonne zahlen die Betriebe ${FREIGHT_FEE} € Frachtgeld.</p>
      <p>Fehlen Waren, bekommen Gäste „Leere Regale −${EMPTY_MOOD}“ (Läden und Restaurant) oder
      „Frühstück fehlt −${EMPTY_MOOD}“ (Hotel und Kurhaus), und die Zeitung berichtet. Ohne
      Güterhalle kommen die Waren irgendwie an – dann passiert nichts.</p>
      ${tip("Schau im Kasten „Güter“ nach, wie viele Tage das Lager noch reicht, und plane rechtzeitig die nächste Frachtfahrt.")}`,
    ],
    [
      "bauen",
      "Bauen",
      `<p>Unten ist die <strong>Bauleiste</strong>. Tippe eine Gruppe an, dann ein Werkzeug.
      Die Kachel unter dem Werkzeug leuchtet <strong>grün</strong> (geht) oder
      <strong>rot</strong> (geht nicht – ein Hinweis sagt warum). Der Hinweis nennt auch die
      Kosten und was der Bau für Umwelt und Charakter bedeutet. Auf dem Handy bestätigst du mit
      ✓.</p>
      ${bild("bauen")}
      ${GROUPS.map(
        (g) =>
          `<h3>${g.icon} ${esc(g.name)}</h3>${table(
            ["Werkzeug", "Preis", "Unterhalt je Monat"],
            g.tools.map(([id, icon, name]) => [`${icon} ${esc(name)}`, ...priceOf(id)]),
          )}`,
      ).join("")}
      <ul>
        <li><strong>Wege</strong> zieht man als Linie. Gäste gehen je Spielminute auf Sandweg
        ${WALK_SPEED[Path.Sand]}, auf Bohlenweg ${WALK_SPEED[Path.Bohlen]} und auf Pflasterweg
        ${WALK_SPEED[Path.Pflaster]} Kacheln weit.</li>
        <li><strong>Häuser</strong> brauchen einen Weg daneben. Ein Wohnhaus hat
        ${HOUSE_ROOMS.wohnhaus} Zimmer, ${WOHNHAUS_RENTED} davon ist am Anfang an Gäste vermietet.
        Ein Ferienhaus hat ${HOUSE_ROOMS.ferienhaus} Zimmer nur für Gäste. Jedes Zimmer hat
        ${BEDS_PER_ROOM} Betten.</li>
        <li><strong>Strand:</strong> Erst ein Strandübergang neben dem Strand, dann ein
        Strandabschnitt (${SECTION_TILES} Kacheln, höchstens ${SECTION_CAPACITY} Gäste). Ein
        Strandkorbverleih stellt ${BASKETS} Körbe auf, die Badeaufsicht macht Gäste froh.</li>
        <li><strong>Fahrradverleih:</strong> ${BIKES} Räder für Gäste, die höchstens
        ${BIKE_RANGE} Kacheln entfernt wohnen. Mit Rad sind sie auf Wegen ${BIKE_SPEED}× so
        schnell.</li>
        <li><strong>Läden</strong> (Spielzeugladen, Blumenladen, Restaurant, Apotheke) sind
        Ausflugsziele für Gäste und schaffen Arbeit. Gäste gehen beim Spaziergang gern in einen
        Laden, abends ab ${DINNER_MINUTE / 60} Uhr essen höchstens ${DINNER_GUESTS} Gäste je
        Restaurant.</li>
        <li><strong>Wahrzeichen</strong> gibt es nur einmal: Der <strong>Leuchtturm</strong> ist
        ein Ausflugsziel. Das <strong>Kurhaus</strong> ist ein großes Hotel mit
        ${HOUSE_ROOMS.kurhaus} Zimmern über ${sizeOf("kurhaus").join(" × ")} Kacheln; es muss höchstens
        ${KURHAUS_BEACH} Kacheln vom Strand stehen und bringt ${pct(KURHAUS_BOOST - 1)} mehr
        Buchungen.</li>
        <li><strong>✈️ Flugplatz</strong> gibt es nur einmal: eine Landebahn über
        ${sizeOf("flugplatz").join(" × ")} Kacheln auf Wiese oder Salzwiese mit dem Gebäude an
        einem Ende (Taste R oder ↻ dreht sie). Er kostet Umwelt −${AIRFIELD_DAMAGE}, und wer bis
        ${NOISE_RANGE} Kacheln entfernt wohnt, hört den <strong>Fluglärm</strong>. Abreißen geht
        erst, wenn alle Flugzeuge abgegeben sind.</li>
        <li><strong>🚧 Abriss</strong> kostet ${pct(DEMOLISH_SHARE)} des Baupreises.</li>
      </ul>
      ${bild("laeden")}
      ${tip("Bohlenwege schonen Dünen und Salzwiesen. Pflaster ist schnell, schadet der Natur aber am meisten.")}`,
    ],
    [
      "gaeste",
      "Gäste",
      `<p>Jede Nacht um 0 Uhr <strong>buchen</strong> neue Gäste freie Zimmer – immer zu zweit.
      Wie viele, hängt von der Jahreszeit ab (Sommer ${pct(SEASON_DEMAND.Sommer)}, Frühling und
      Herbst ${pct(SEASON_DEMAND.Frühling)}, Winter ${pct(SEASON_DEMAND.Winter)} von
      ${pct(BOOKING_RATE)} der freien Zimmer), von den Preisen, vom Strand, vom Ruf (Gäste-Balken),
      von der Umwelt und vom Charakter der Insel.</p>
      <p>Die Gäste warten in Norddeich, bis eine Fähre kommt. Wer bis Mitternacht keinen Platz
      bekommt, sagt ab. Gäste bleiben ${MIN_NIGHTS} bis ${MAX_NIGHTS} Nächte, gehen spazieren, an
      den Strand und leihen Räder. Am Abreisetag gehen sie morgens zum Anleger.</p>
      <p>Höchstens ${MAX_PEOPLE.toLocaleString("de-DE")} Menschen passen auf die Insel – dann steht oben „Insel
      voll“.</p>
      ${bild("gast")}
      <h3>Laune der Gäste</h3>
      <p>Jede Laune startet bei ${MOOD_START}. Gründe kommen dazu:</p>
      ${table(
        ["Grund", "Wert"],
        [
          ["Strandbesuch", "+10"],
          ["Strandkorb gemietet", "+5"],
          ["Badeaufsicht am Strand", "+5"],
          ["Fahrrad geliehen", `+${BIKE_MOOD}`],
          ["Im Spielzeugladen oder Blumenladen gewesen", `+${SHOP_MOOD}`],
          ["Am Leuchtturm gewesen", `+${LIGHTHOUSE_MOOD}`],
          ["Im Restaurant gegessen", `+${DINNER_MOOD}`],
          ["Mit dem Inselflieger gekommen", `+${FLIGHT_MOOD}`],
          ["Strand war voll", "−10"],
          ["Kurzer Weg vom Anleger (bis 20 Kacheln)", "+5"],
          ["Langer Weg vom Anleger (über 40 / über 60 Kacheln)", "−5 / −10"],
          ["Warten am Anleger (je angefangene Stunde)", "−5"],
          ["Preise (teurer oder billiger als normal)", "−20 bis +20"],
          ["Natur (Umwelt-Balken)", "−10 bis +6"],
          ["Inselcharakter (Charakter-Balken)", "−10 bis +6"],
        ],
      )}`,
    ],
    [
      "einheimische",
      "Einheimische",
      `<p>In jedem Wohnhaus wohnen Einheimische – in jedem Zimmer, das nicht an Gäste vermietet
      ist, eine Person. Jede hat einen Namen, eine Wohnung und (wenn es eine Stelle gibt) eine
      Arbeit. Morgens gehen sie zur Arbeit, nachmittags zurück; wer keine Arbeit hat, geht
      spazieren.</p>
      ${bild("einheimisch")}
      ${table(
        ["Arbeitsplatz", "Stellen"],
        [
          [
            "Anleger klein / mittel / groß",
            `${JOB_SLOTS.anleger.klein} / ${JOB_SLOTS.anleger.mittel} / ${JOB_SLOTS.anleger.gross}`,
          ],
          [
            "Schiff Töwi / Inselexpress / Frisia",
            `${shipSlots("toewi-1")} / ${shipSlots("inselexpress-1")} / ${shipSlots("frisia-1")}`,
          ],
          ["Hotel", JOB_SLOTS.hotel],
          ["Ferienhaus", JOB_SLOTS.ferienhaus],
          ["Zimmer vermieten (nur im eigenen Haus)", JOB_SLOTS.vermieten],
          [
            "Strandkorbverleih / Badeaufsicht",
            `${JOB_SLOTS.korbverleih} / ${JOB_SLOTS.badeaufsicht}`,
          ],
          ["Fahrradverleih", JOB_SLOTS.fahrradverleih],
          [
            "Spielzeugladen / Blumenladen / Restaurant / Apotheke",
            `${JOB_SLOTS.spielzeugladen} / ${JOB_SLOTS.blumenladen} / ${JOB_SLOTS.restaurant} / ${JOB_SLOTS.apotheke}`,
          ],
          ["Leuchtturm / Kurhaus", `${JOB_SLOTS.leuchtturm} / ${JOB_SLOTS.kurhaus}`],
          ["Flugplatz / je Flugzeug", `${JOB_SLOTS.flugplatz} / ${shipSlots("flieger-9")}`],
        ],
      )}
      <ul>
        <li><strong>Arbeit</strong> macht froh (${signed(JOB_REASON.value)}), <strong>keine
        Arbeit</strong> nicht (${signed(NO_JOB_REASON.value)}).</li>
        <li><strong>Zuzug:</strong> Gibt es freie Stellen und freie Zimmer, ziehen nachts bis zu
        ${MAX_MOVE_IN} neue Leute zu. Sie kommen mit der nächsten Fähre.</li>
        <li><strong>Wegzug:</strong> Wer ${BAD_DAYS} Tage hintereinander eine Laune unter
        ${BAD_MOOD} hat, zieht weg.</li>
        <li>Vermietest du mehr Zimmer, muss jemand umziehen – in ein anderes Wohnhaus oder weg
        von der Insel.</li>
      </ul>
      <h3>Laune der Einheimischen</h3>
      ${table(
        ["Grund", "Wert"],
        [
          ["Zimmer im eigenen Haus vermietet (je Zimmer über 1)", "−10"],
          ["Ferienhäuser oder Hotels in der Nähe (je Haus)", "−5, höchstens −20"],
          ["Viele Gäste (mehr als 2 / 4 je Einheimischem)", "−10 / −20"],
          ["Hoher Fahrpreis oder hohe Hafengebühr", "je nach Preis"],
          ["Natur leidet (Umwelt unter 70 / 50)", "−5 / −10"],
          ["Insel verliert ihren Charakter (unter 70 / 50)", "−5 / −10"],
          ["Apotheke auf der Insel / keine Apotheke", `+${APOTHEKE_MOOD} / −${APOTHEKE_MOOD}`],
          [`Blumenladen bis ${BLUMEN_RANGE} Kacheln entfernt`, `+${BLUMEN_MOOD}`],
          [`Fluglärm (Landebahn bis ${NOISE_RANGE} Kacheln entfernt)`, `−${NOISE_MOOD}`],
          [JOB_REASON.text, signed(JOB_REASON.value)],
          [NO_JOB_REASON.text, signed(NO_JOB_REASON.value)],
        ],
      )}`,
    ],
    [
      "geld",
      "Geld",
      `<p>Im Modus Wirtschaft steht die Kasse oben (💰). Im Minus kannst du nichts Neues bauen,
      bis wieder Geld da ist – verlieren kannst du nicht. Am Ende jedes Monats wird der Unterhalt
      abgebucht und ein <strong>Monatsbericht</strong> erscheint.</p>
      <h3>Einnahmen</h3>
      <ul>${INCOMES.map((i) => `<li><strong>${INCOME_TEXT[i]}:</strong> ${INCOME_INFO[i]}</li>`).join("")}</ul>
      <h3>Regler</h3>
      <p>Im Fenster <strong>Geld</strong> stellst du die Preise ein. Teurer bringt mehr Geld pro
      Gast, aber weniger Gäste und schlechtere Laune.</p>
      ${table(["Regler", "Spanne", "Start", "gilt"], sliders)}
      ${bild("geld")}`,
    ],
    [
      "balken",
      "Die fünf Balken",
      `<p>Oben stehen die Balken von 0 bis 100. Der Pfeil zeigt, ob der Wert seit gestern
      steigt (↑), fällt (↓) oder gleich bleibt (→). Antippen zeigt die wichtigsten Gründe.</p>
      ${bild("balken")}
      ${table(
        ["Balken", "Woraus er sich ergibt", "Was er bewirkt"],
        BAR_IDS.map((id) => [`${BAR_ICON[id]} ${BAR_NAME[id]}`, ...BAR_TEXT[id]]),
      )}
      <h3>🌿 Umwelt: was der Natur schadet</h3>
      ${table(
        ["Grund", "Abzug"],
        [
          [`Haus auf Düne oder Salzwiese`, `−${HOUSE_IN_NATURE} je Haus`],
          [
            "Weg durch Düne, Salzwiese oder Gebüsch (je Kachel)",
            `Pflaster −${num(PATH_IN_NATURE[Path.Pflaster]!)}, Sand −${num(PATH_IN_NATURE[Path.Sand]!)}, Bohlen −${num(PATH_IN_NATURE[Path.Bohlen]!)}`,
          ],
          [
            `Bauen bis ${RUHE_RANGE} Kacheln an einer Ruhezone`,
            `Haus −${NEAR_RUHE_HOUSE}, Weg −${num(NEAR_RUHE_PATH)}`,
          ],
        ],
      )}
      <p class="klein">Im Spiel heißen die Gründe: ${Object.values(ENV_TEXT).join(" · ")}.</p>
      <h3>🏘 Charakter: was die Insel verändert</h3>
      ${table(
        ["Grund", "Abzug"],
        [
          [
            CHAR_TEXT.ferien,
            `−${CHAR.perPercent} je Prozentpunkt über ${pct(CHAR.ferienShare)} Ferienhäuser`,
          ],
          [CHAR_TEXT.hotels, `−${CHAR.perHotel} je Hotel ab dem ${CHAR.freeHotels + 1}.`],
          [
            CHAR_TEXT.gaeste,
            `−${CHAR.perBed} je Bett über ${CHAR.bedsPerLocal} je Einheimischem, höchstens −${CHAR.maxBeds}`,
          ],
          [
            CHAR_TEXT.eng,
            `−1 je Haus mit ${CHAR.crampNeighbors} oder mehr bebauten Nachbarkacheln, höchstens −${CHAR.maxCramp}`,
          ],
          ...(Object.keys(CHAR_BONUS) as (keyof typeof CHAR_BONUS)[]).map((k) => [
            `${BONUS_TEXT[k]} (Wahrzeichen)`,
            `+${CHAR_BONUS[k]} (höchstens bis 100)`,
          ]),
        ],
      )}`,
    ],
    [
      "zeitung",
      "Die Inselzeitung",
      `<p>Am Ende jedes Monats (also jede Spielwoche) erscheint das <strong>Juister Klatschblatt</strong>,
      die Zeitung von Juist – in Kreativ und in Wirtschaft. Alles darin ist in deinem Spiel
      wirklich passiert.</p>
      <ul>
        <li><strong>Schlagzeile:</strong> das Wichtigste der Woche, zum Beispiel „Juist ist voll!“,
        Wegzug von Einheimischen, ein abstürzender Balken (ab ${BAR_DROP} Punkte), Zuzug, ein großer
        Bau oder ein Gäste-Rekord.</li>
        <li><strong>Meldungen:</strong> was gebaut und abgerissen wurde, wer zu- und weggezogen
        ist, wie viele Gäste kamen oder absagen mussten, lange Wartezeiten (ab
        ${LONG_WAIT / 60} Stunde) und volle Strände.</li>
        <li><strong>Stimmen von der Insel:</strong> Ein Gast und eine Einheimische oder ein
        Einheimischer sagen, was sie gerade am meisten freut oder ärgert.</li>
        <li><strong>Kästen:</strong> alle Balken mit Pfeil seit der letzten Ausgabe und die
        Gezeiten der nächsten 3 Tage. In Wirtschaft steht dazu, ob die Gemeinde Gewinn oder Verlust
        gemacht hat.</li>
      </ul>
      <p>Mit dem Knopf <strong>📰 Zeitung</strong> liest du die letzten ${KEEP_ISSUES} Ausgaben
      noch einmal (◀ ▶ blättert).</p>
      ${bild("zeitung")}
      ${tip("Lies die Stimmen genau: Sie verraten, was Gäste und Einheimische stört, bevor die Balken fallen.")}`,
    ],
    [
      "tipps",
      "Tipps für Bürgermeisterinnen und Bürgermeister",
      `<ol>
        <li>Plane zuerst den Fahrplan – ohne Fähre kommt kein Gast.</li>
        <li>Baue Strandkorbverleih und Badeaufsicht: Gäste lieben den Strand.</li>
        <li>Lass in jedem Wohnhaus genug Zimmer für Einheimische frei.</li>
        <li>Sorge für Arbeit: Jeder neue Bau bringt Stellen.</li>
        <li>Bohlenwege durch die Dünen, Pflaster nur im Ort.</li>
        <li>Baue früh eine Apotheke – ohne sie fehlt den Einheimischen etwas.</li>
        <li>Nicht zu viele Ferienhäuser auf einmal – sonst leidet der Charakter.</li>
        <li>Schau oft auf die Pfeile der Balken: Ein ↓ zeigt früh, wo es hakt.</li>
      </ol>`,
    ],
    [
      "neu",
      "Was ist neu?",
      game.changelog
        .map(
          (c) =>
            `<h3>Version ${esc(c.version)} <span class="datum">${date(c.date)}${
              c.time ? `, ${c.time} Uhr` : ""
            }</span></h3><ul>${c.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`,
        )
        .join(""),
    ],
    [
      "quellen",
      "Quellen",
      `<ul>
        <li>Karte: © OpenStreetMap-Mitwirkende (ODbL)</li>
        <li>Pegeldaten: Wasserstraßen- und Schifffahrtsverwaltung des Bundes (WSV),
        PEGELONLINE</li>
        <li>Schiffe: nach Angaben der Reedereien und Wikipedia, teils geschätzt</li>
      </ul>
      <p>Töwerland ist ein Spiel auf Dampf – kostenlos, ohne Anmeldung und ohne Werbung.</p>`,
    ],
  ];
}

/** Wofür jede Einnahme gezahlt wird (eine neue Einnahme ohne Text ist ein Typfehler) */
const INCOME_INFO: Record<(typeof INCOMES)[number], string> = {
  fahrpreis: "zahlt jeder Gast bei der Anreise (Hin- und Rückfahrt).",
  kurtaxe: "zahlt jeder Gast für jede Nacht auf der Insel.",
  hafen: "zahlt jeder Fahrgast bei jeder Fahrt.",
  strandkorb: "zahlt jedes Gäste-Paar, das einen Strandkorb mietet (je Tag).",
  radmiete: "zahlt jeder Gast, der ein Fahrrad leiht (je Tag).",
  fracht: `zahlen die Betriebe für jede Tonne Waren aus der Güterhalle (${FREIGHT_FEE} € je Tonne).`,
  flug: `zahlt jeder Gast, der mit dem Inselflieger kommt (${FLIGHT_FARE}× der Fahrpreis).`,
  gewerbe: `zahlen die Läden: ${euro(SHOP_TAX)} je Gast im Laden, ${euro(DINNER_TAX)} je Gast im Restaurant.`,
};

const signed = (v: number) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);

/** Balken: [Woraus, Wirkung] */
const BAR_TEXT: Record<(typeof BAR_IDS)[number], [string, string]> = {
  gaeste: ["Durchschnitt der Laune aller Gäste auf der Insel", "Ruf: mehr oder weniger Buchungen"],
  einheimische: [
    "Durchschnitt der Laune aller Einheimischen",
    "Schlechte Laune über Tage: Leute ziehen weg",
  ],
  umwelt: [
    "Häuser und Wege in Dünen, Salzwiesen und Gebüsch, Bauen an Ruhezonen",
    "Weniger Buchungen, Laune „Natur“ bei Gästen und Einheimischen",
  ],
  charakter: [
    "Ferienhäuser, Hotels, Gästebetten je Einheimischem, eng gebaute Häuser",
    "Weniger Buchungen, Laune „Inselcharakter“",
  ],
  kasse: ["Nur Wirtschaft: Ergebnis der letzten 4 Monate", "Zeigt, ob das Geld reicht"],
};

function priceOf(tool: string): [string, string] {
  const pathKind: Record<string, number> = {
    sandweg: Path.Sand,
    pflasterweg: Path.Pflaster,
    bohlenweg: Path.Bohlen,
  };
  if (tool in pathKind) {
    const k = pathKind[tool]!;
    return [`${euro(PATH_PRICE[k]!)} je Kachel`, `${euro(PATH_UPKEEP[k]!)} je Kachel`];
  }
  if (tool.startsWith("anleger-")) {
    const s = tool.slice(8) as keyof typeof PIER_PRICE;
    return [euro(PIER_PRICE[s]), euro(PIER_UPKEEP[s])];
  }
  if (tool in BEACH_PRICE) {
    const b = tool as keyof typeof BEACH_PRICE;
    return [euro(BEACH_PRICE[b]), euro(BEACH_UPKEEP[b])];
  }
  const h = tool as keyof typeof HOUSE_PRICE;
  return [euro(HOUSE_PRICE[h]), euro(HOUSE_UPKEEP[h])];
}

/** Inhalt der Seite ohne Fingerabdruck */
function page(game: GameManifest, css: string): string {
  const chapters = kapitel(game);
  const stand = game.changelog[0]!;
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Handbuch – ${esc(game.title)}</title>
<style>${css}</style>
</head>
<body>
<header class="titel">
  <p class="oben"><a href="../" class="zurueck" data-testid="handbuch-zurueck">← Zurück zum Spiel</a>
  <a href="toewerland-handbuch.pdf" class="pdf" data-testid="handbuch-pdf" download>Als PDF herunterladen</a></p>
  <h1>${esc(game.title)}</h1>
  <p class="unter">Bürgermeister von Juist – Das Handbuch</p>
  <p class="stand" data-testid="handbuch-stand">Stand: Version ${esc(game.version)} vom ${date(stand.date)}</p>
</header>
<nav class="inhalt"><h2>Inhalt</h2><ol>${chapters
    .map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`)
    .join("")}</ol></nav>
<main>
${chapters
  .map(
    ([id, t, body], i) =>
      `<section id="${id}"><h2><span>${i + 1}</span> ${esc(t)}</h2>${body}</section>`,
  )
  .join("\n")}
</main>
<footer>Töwerland ${esc(game.version)} · dampf.vercel.app/games/toewerland/</footer>
</body>
</html>
`;
}

/** Einfacher Fingerabdruck (FNV-1a, 32 Bit, hex) – reicht, um Änderungen zu erkennen */
export function fingerprint(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export const STAMP = /<meta name="handbuch-stand" content="([0-9a-f]{8})" ?\/?>/;

/** Fertige Seite mit Fingerabdruck im Kopf */
export function handbuch(game: GameManifest, css: string): { html: string; stamp: string } {
  const body = page(game, css);
  const stamp = fingerprint(body);
  const html = body.replace(
    '<meta charset="utf-8">',
    `<meta charset="utf-8">\n<meta name="handbuch-stand" content="${stamp}">`,
  );
  return { html, stamp };
}
