# Spiel: Die Gestrandeten (früher Waldlager)

**Status:** Umgesetzt
**Slug:** `waldlager`
**Name:** „Die Gestrandeten“ (Version 1.15, Feedback `fb_544ew28d`; vorher „Waldlager“). Die
Adresse bleibt `/games/waldlager/` (Slug `waldlager`), damit Spielstände, Lesezeichen und offene
Welten erhalten bleiben.

## Zweck

Ruhiges Überlebens- und Lagerspiel in einem **isometrischen Wald** im Pixel-Stil. Man hackt
Holz, baut sein **Zelt** und ein **Lagerfeuer**, sucht **Beeren** zum Essen und erlebt, wie es
**dämmert und dunkel wird**. Man spielt **allein**. Später können **andere über WebSocket in die
eigene Welt kommen**, sobald der Online-Server bereitsteht.

Kindgerecht: **Tiere werden nie verletzt oder getötet.** Es gibt keine Waffen und keine Aktion
gegen Tiere. Rehe und andere Waldtiere laufen nur herum. Man kann nicht sterben.

**Hero-Bild** (Startseite, Version 1.40.1, Wunsch im Chat): eine Comic-Illustration mit
Chibi-Figuren statt eines Screenshots – Thema Weihnachten: Ebenezer mit Zylinder und „Humbug!“-Blase,
ein winkendes Kind auf der verschneiten Insel, der Weihnachtsmann im Schlitten mit Rudolph und
roter Nase, ein geschmückter Weihnachtsbaum mit Geschenken. Links (unter dem Text des Banners)
nur ruhiger Himmel mit Mond und Meer.

## Welt: eine Insel

- **Isometrische Kachelkarte** (2D, Phaser), **256 × 256 Felder**, aus einem **Seed**
  deterministisch erzeugt. Alle Grafiken werden per Code gezeichnet, es gibt keine Bilddateien.
- **Immer eine Insel:**
  - Rundum liegt **Meer**: mindestens 12 Felder breit an jedem Rand, danach erst Land.
  - Das Meer ist nicht begehbar und nicht zu überqueren. Es gibt dort keine Furten und keine
    Brücken.
  - Die Küste ist unregelmäßig, mit Buchten und Landzungen.
  - Mindestens 35 % der Karte sind Land.
- **Gelände auf der Insel:**
  - Strand (Sand) an der Küste.
  - Wiese und Waldboden.
  - **Wald** mit vielen Bäumen.
  - **Flüsse**, 3 bis 5, laufen vom Inland zum Meer. Sie sind nicht begehbar. Es gibt **keine
    fertigen Brücken**: Brücken muss man **selbst bauen** (siehe Tätigkeiten). Nur an **3–6 Stellen
    pro Insel** gibt es eine **steinige Furt** (Trittsteine, höchstens 4 Felder breit, mindestens
    25 Felder voneinander entfernt), über die man zu Fuß kommt (Feedback `fb_9bwz2s9o`).
  - **Kleine Seen** (Feedback `fb_ch2wfaa6`): 3–6 pro Insel, je 12–60 Felder groß, im Inland auf
    Wiese oder Waldboden, nie am Meer. Seen sind nicht begehbar, man kann **keine Brücken** darauf
    bauen. Wo ein See entsteht, stehen keine Bäume, Sträucher, Trümmer, Hütte oder Flugzeug, und er
    trennt keine begehbaren Gebiete voneinander. Wassertiere (Biber, Ente, Frosch …) leben auch an
    Seen. Auf der Funk-Karte sind Seen zu sehen.
  - **Fische** in Flüssen und Seen: An festen Fischstellen (je See 1–2, an Flüssen etwa alle 20
    Felder, immer gleich je Seed) sieht man alle paar Sekunden ruhig **Wasserringe** und kleine
    aufsteigende **Bläschen**. Fangen kann man sie noch nicht (kommt mit der Angel).
  - Ältere Spielstände: Steht man beim Laden in einem neuen See, landet man am nächsten freien
    Ufer; Zelte, Feuer und Pilze auf Seefeldern verschwinden.
  - **Hügel** in 2–3 Höhenstufen, als erhöhte Kacheln mit Kanten dargestellt und begehbar.
  - **Einige Berge** (Fels): nicht begehbar und nicht abbaubar. Auf jedem Felsfeld ragt ein
    Gipfel in einer von drei Höhen auf, der höchste mit Schnee – so sehen Berge hoch aus
    (Feedback `fb_owbtcbd8`).
  - **Baumarten** (Feedback `fb_5rohgojr`): Tanne, Kiefer, Laubbaum und Birke. Im Wald überwiegen
    Nadelbäume, auf Wiesen Laubbäume und Birken; Apfelbäume sind Laubbäume. Nur das Aussehen
    ändert sich, nicht die Regeln.
- **Meer und Fluss sehen verschieden aus:** Das Meer ist dunkler und hat Wellen am Strand.
- **Erreichbarkeit:**
  - Zwischen zwei Flüssen hängen alle begehbaren Felder zusammen.
  - Mit selbst gebauten Brücken über die Flüsse ist jede Stelle der Insel erreichbar, auch das
    Flugzeug.
  - Am Landeplatz gibt es genug Bäume für Holz: mindestens 10 im Umkreis von 15 Feldern.
- **Leistung:** Das Erzeugen der Welt dauert auf einem normalen Rechner höchstens 3 Sekunden.
  Während dessen steht „Die Insel entsteht …“. Gezeichnet wird nur der sichtbare Ausschnitt.
- **Alte Spielstände:** Spielstände mit einer anderen Kartengröße (96 × 96, 512 × 512) werden
  nicht übernommen. Man startet in einer neuen Insel-Welt. Das Tierbuch bleibt erhalten.

## Welt-Einstellungen (Wunsch im Chat, Version 1.35)

- **Wann:** Immer wenn eine **neue Welt** beginnt – „Los geht's“ ohne Spielstand, „Neue Welt“ im
  Startbildschirm und „Neue Welt“ im Menü – erscheint vor der Fallschirm-Landung ein
  **vollflächiges Fenster „🌍 Neue Welt“** mit den Einstellungen dieser Welt. „Weiterspielen“ und
  Beitreten als Gast zeigen es nicht.
- **Aufbau:** Überschrift, darunter eine Liste von Einstellungen (je Zeile Symbol, Name, ein Satz
  Erklärung und ein großer **Schalter** an/aus), unten „Los geht's“ (Welt starten) und „Zurück“
  (zurück, ohne neue Welt). Die Liste ist so gebaut, dass später weitere Einstellungen dazukommen.
  Auf dem Handy füllt das Fenster den Bildschirm, scrollt höchstens nach unten, nie seitlich.
- **Erste Einstellung: „🎩 Ebenezer“** – „Ein grummeliger Herr im Zylinder schlendert über die
  Insel.“
  - **An:** Ebenezer ist **das ganze Jahr** auf der Insel, nicht nur in der Weihnachtszeit (sonst
    gilt alles wie unter „Ebenezer, der Griesgram“; seine Stelle kommt dann aus Seed und Welt,
    ohne Weihnachtsbäume).
  - **Aus:** Ebenezer ist **nie** da, auch nicht in der Weihnachtszeit (kein Knopf „🎩 Reden“).
    Den Zylinder kann man dann in dieser Welt nicht finden.
  - **Vorauswahl:** In der Weihnachtszeit an, sonst aus.
- **Zweite Einstellung: „🍵 Hügelhöhle auf der Karte“** (Version 1.36) – „Die versteckte Höhle
  des Hügel-Wichtels ist von Anfang an auf der Karte.“
  - **An:** Auf der 🗺️ Karte (mit Funkgerät oder Inselkarte) steht 🍵 Hügelhöhle **von Anfang an**,
    blasser, solange man sie noch nicht besucht hat (wie die anderen Orte), mit Eintrag in der
    Legende. Finden, Duft-Hinweis, Ring und Geschenke bleiben wie bisher.
  - **Aus:** wie bisher – die Höhle erscheint erst auf der Karte, wenn man sie selbst gefunden hat.
  - **Vorauswahl:** aus (die Höhle bleibt ein Geheimnis).
  - Ältere Welten ohne diese Einstellung: aus.
- **Dritte Einstellung: „💀 Überleben (Hardcore)“** (Version 1.37) – „Wer verhungert,
  verdurstet oder erfriert, für den ist das Spiel vorbei.“
  - **An:** Sinkt **Hunger**, **Durst** oder **Wärme** auf 0, erscheint eine rote Warnung mit
    Grund und Countdown, z. B. „💀 Du verhungerst! Iss schnell etwas – noch 60 s“. Der Countdown
    läuft in Spielzeit (60 s), auch im Schlaf.
    Steigt der Wert wieder über 0 (essen, trinken, ans Feuer, Tee …), ist die Gefahr vorbei und der
    Countdown beginnt beim nächsten Mal wieder bei 60 s.
  - Läuft der Countdown ab, kommt ein **vollflächiges Fenster „💀 Spiel vorbei“** mit Grund
    („Du bist verhungert / verdurstet / erfroren.“), den **überlebten Tagen** und den Knöpfen
    „🌍 Neue Welt“ (zu den Einstellungen) und „Hauptmenü“. Der Spielstand dieser Welt wird
    gelöscht, „Weiterspielen“ gibt es danach nicht mehr. Das Tierbuch und die Figur bleiben.
  - Im Spiel zeigt ein kleines 💀 neben den Balken, dass Hardcore an ist.
  - **Nächte-Zähler** (Feedback `fb_cerh7emt`, Version 1.40): Oben links neben den Balken steht,
    wie viele Nächte man schon überlebt hat, z. B. „💀 🌙 3 Nächte“ („1 Nacht“; vor der ersten
    überstandenen Nacht „💀 Hardcore“). Eine Nacht zählt, wenn der Morgen anbricht und man lebt.
    Jeder zählt für sich (ein Gast, der später kommt, fängt bei 0 an). Während der Gefahr zeigt
    das Feld den Countdown, danach wieder die Nächte. Der Zähler wird mit der Welt gespeichert.
    Im Fenster „Spiel vorbei“ steht zusätzlich „🌙 3 Nächte überlebt“.
  - **Mehrspieler:** Stirbt ein **Gast**, sieht er „Spiel vorbei“ und verlässt die Welt; die
    anderen sehen „<Name> hat es nicht geschafft“. Stirbt der **Gastgeber**, ist die Welt für alle
    vorbei: Gäste sehen den Hinweis wie beim Verlassen des Gastgebers.
  - **Aus:** wie bisher – bei 0 wird man nur langsamer und müde, aber nie ist das Spiel vorbei.
  - **Vorauswahl:** aus. Ältere Welten ohne diese Einstellung: aus.
- **Vierte Einstellung: „🎅 Weihnachtsmann“** (Version 1.38) – „Vom 12. bis 25. Dezember fliegt
  er mit Schlitten und Rentieren über die Insel.“
  - **An:** Im Zeitraum fliegt er (siehe „Der Weihnachtsmann fliegt über die Insel“).
  - **Aus:** Er fliegt nie, auch nicht im Zeitraum.
  - **Vorauswahl:** an. Ältere Welten ohne diese Einstellung: an.
- **Fünfte Einstellung: „🗺️ Karte von Anfang an“** (Version 1.38) – „Du hast die Inselkarte
  gleich dabei, ohne erst das Flugzeug zu suchen.“
  - **An:** Jede Spielerin und jeder Spieler dieser Welt (auch Gäste) hat von Anfang an die
    🗺️ Inselkarte (Knopf „🗺️ Karte“, Taste F), wie nach dem Geschenk vom Leuchtturm. Das
    Funkgerät im Flugzeug gibt es trotzdem noch (für die Kompass-Nadel).
  - **Aus:** wie bisher – die Karte gibt es erst mit Funkgerät oder Inselkarte.
  - **Vorauswahl:** aus. Ältere Welten ohne diese Einstellung: aus.
- Die Einstellungen gehören **zur Welt**: Sie werden mit ihr gespeichert und gelten für alle
  Mitspieler (gehen im Schnappschuss an die Gäste). **Ältere Welten** ohne Einstellung bleiben wie
  bisher (Ebenezer nur in der Weihnachtszeit).
- Im Testmodus `?e2e` erscheint das Fenster nur mit `&einstellungen` (wie bei der Ausrüstung),
  damit andere Tests nicht gestört werden.

## Fallschirm-Landung

- **Beim Start einer Welt** und beim Beitreten als Gast schwebt man mit einem **Fallschirm**
  auf die Insel. Das dauert etwa 3 Sekunden; der Schirm ist in der eigenen Farbe. Danach geht
  es los.
- **Landeplatz:**
  - Für jede Spielerin und jeden Spieler ein **eigener, zufälliger** Ort.
  - Immer auf freiem, begehbarem Land, nicht im Wasser und nicht in Bäumen.
  - Mindestens 60 Felder vom Flugzeug entfernt.
  - Beerensträucher sind immer in der Nähe (höchstens 6 Felder).
- Der Landeplatz ist das „Zuhause“, solange man kein Zelt hat: Dort wacht man auf, wenn man vor
  Müdigkeit eingeschlafen ist.

### Notfall-Ausrüstung und Taschenlampe (Feedback `fb_iuvke1tn`)

- **Erklärung nach der Landung:** Beim ersten Landen in einer Welt erscheint eine kurze Karte
  „🎒 Am Fallschirm hing deine Notfall-Ausrüstung“ mit drei Zeilen: „🪓 Axt – zum Holzhacken“,
  „🔦 Taschenlampe – für die Nacht“, „☀️ Solarpanel – lädt die Lampe auf“ (ab Version 1.32
  dazu „🥤 Trinkflasche“ und „🪢 Tarp und Hängematte“) und dem Knopf „Los geht's“. Im Menü lässt sie sich unter „🎒 Ausrüstung“ wieder öffnen. (Im Testmodus `?e2e`
  erscheint sie nur mit `&ausruestung`, damit andere Tests nicht gestört werden.)
- **Taschenlampe:** Knopf „🔦“ bzw. Taste **L** schaltet sie an und aus. An: ein **Lichtkegel**
  in Blickrichtung (etwa **7 Felder** lang, 50° breit), der die Dunkelheit aufhellt. Im
  Lichtkegel entdeckt man Tiere nachts bis 7 Felder weit (siehe „Dunkle Nacht“).
- **Akku:** 0–100 %, oben in der Anzeige als 🔦 mit kleiner Leiste. Eingeschaltet leert er sich
  in **90 Sekunden** Spielzeit (etwa eine halbe Nacht). Leer: Die Lampe geht aus – „🔦 Der Akku
  ist leer. Morgen lädt ihn die Sonne wieder auf – oder langsam am Feuer.“
- **Aufladen:** Morgens und tagsüber lädt das **Solarpanel** von selbst (leer → voll in
  2 Minuten, auch wenn die Lampe an ist). Nachts lädt es **langsam am brennenden Feuer** (in
  Wärme-Reichweite, leer → voll in 5 Minuten), aber nur, wenn die Lampe aus ist.
- **Mehrspieler und Speichern:** Alle sehen die Lichtkegel der anderen; Akku und An/Aus werden
  gespeichert (beim Laden ist die Lampe aus).

## Das abgestürzte Flugzeug und das Funkgerät

- Irgendwo auf der Insel liegt **ein abgestürztes Flugzeug**:
  - ein **kleines einmotoriges Sportflugzeug** (Hochdecker: Flügel oben auf der Kabine, weiß mit
    farbigem Streifen) mit abgeknicktem Flügel und verbogenem Propeller, auf einer Brandstelle
    über mehrere Felder (Feedback `fb_90g9p14c`),
  - auf ebenem Land, ohne Logo, Marke oder echte Fluggesellschaft.
  - **Rauch:** Über dem Wrack steigt eine graue Rauchsäule auf (leicht vom Wind verweht), so hoch,
    dass man sie über den Bäumen schon von Weitem sieht; nachts glimmt die Brandstelle orange.
  - **Schneise:** Vom Wrack führt eine 30–40 Felder lange, etwa 3 Felder breite Schneise in die
    Richtung, aus der das Flugzeug kam (dieselbe Richtung wie die Trümmerspur). Der Boden ist
    angesengt; die Bäume darin sind umgeknickte, angekohlte Stämme: man kann hindurchlaufen, sie
    nicht hacken, und sie tragen keine Äpfel. Alle anderen Bäume, Sträucher und Trümmer bleiben,
    wo sie waren (Spielstände bleiben gültig).
  - Die Wrack-Felder sind nicht begehbar, man kann aber direkt daneben stehen.
- **Trümmerteile verraten den Weg:**
  - Beim Absturz sind **Trümmerteile** über die Insel verstreut: 15–25 Stück entlang einer Spur,
    die zum Wrack führt.
  - Die Teile liegen zwischen 10 und 90 Feldern vom Wrack entfernt, nahe am Wrack dichter. Sie
    liegen immer auf begehbarem Land.
  - Steht man an einem Trümmerteil, zeigt die Aktion „Trümmer ansehen“ einen Hinweis mit der
    **Himmelsrichtung** und der **ungefähren Entfernung**, z. B. „Ein Stück Flugzeug! Die Spur
    führt nach Nordosten – noch weit weg.“
  - Himmelsrichtungen beziehen sich auf den Bildschirm: Norden ist oben.
  - Entfernungen: „ganz nah“ (unter 20 Felder), „nicht mehr weit“ (unter 50), „noch weit weg“
    (darüber).
  - Trümmerteile blockieren den Weg nicht.
- **Funkgerät finden:**
  - Wer bis auf 2 Felder an das Wrack herankommt, findet ein **Funkgerät**.
  - Es erscheint einmal die Meldung „📻 Du hast ein Funkgerät gefunden – jetzt hast du eine
    Karte der Insel!“.
  - Jede Spielerin und jeder Spieler findet ein eigenes.
- **Das Funkgerät** gilt **pro Welt**: In einer neuen Welt und als Gast in einer fremden Welt muss
  man das Flugzeug erst finden. Nach Neuladen bleibt es erhalten.
- **Karte** (Button „🗺️ Karte“ bzw. Taste F, nur mit Funkgerät sichtbar; Feedback
  `fb_s3wl8hqc`, früher „Funk“):
  - **Liste** aller Spieler in der Welt mit Namen und **Koordinaten**, z. B.
    „Ben · X 113 · Y 177“; die eigene Zeile ist hervorgehoben.
  - **Kleine Inselkarte** mit Küste, farbigen Punkten für alle Spieler und einem Symbol für das
    Flugzeug. Die Karte ist **wie das Spielbild gedreht** (Norden oben) und zeigt oben eine kleine
    Windrose (N/O/S/W) und die **Hütte 🏠** (immer, Feedback `fb_nqi67r2h`).
  - **Orte auf der Karte (immer, auch noch nicht besucht):** 🏠 Hütte, ✈ Flugzeug, 🗼 Leuchtturm,
    🏰 Burgruine und 🪨 Steinkreis. Noch nicht besuchte Orte sind etwas blasser, besuchte kräftig.
    Unter der Karte steht eine kleine **Legende** mit Symbol und Namen. Die **Hügelhöhle 🍵**
    erscheint erst, wenn man sie selbst gefunden hat (sie bleibt ein Geheimnis, nur der Duft hilft);
    Gespenster-Sachen und Weihnachtsbäume wie bisher.
  - Koordinaten sind die Feldnummern: X und Y von 0 bis 255.
- Ohne Funkgerät gibt es keine Koordinaten und keine Karte. Man muss sich am Gelände orientieren.
  Ausnahme: Inselkarten vom Hügel-Wichtel und vom Leuchtturmwärter (siehe unten).
- **Inselkarte als Geschenk** (Feedback `fb_fp7llmcc`, Version 1.34): Wie das Funkgerät am
  Flugzeug gibt es die Karte auch am **Leuchtturm** und an der **Hügelhöhle** – einfach durchs
  Hinkommen, ohne Knopf:
  - Kommt man zum ersten Mal auf 3 Felder an den Leuchtturm, lässt der Wärter den Korb herunter:
    „🗺️ Der Leuchtturmwärter schickt dir eine Inselkarte im Korb – jetzt hast du eine Karte der
    Insel!“ (zählt nicht als Korb des Tages).
  - Kommt man zum ersten Mal auf 3 Felder an die Hügelhöhle: „🗺️ Der Hügel-Wichtel schenkt dir
    eine Inselkarte – jetzt hast du eine Karte der Insel!“ (zusätzlich zur Fund-Meldung der Höhle).
  - Die Inselkarte ist **dieselbe Karte wie mit dem Funkgerät** (Knopf „🗺️ Karte“, Taste F, mit
    Spielerliste, Koordinaten, Orten und Legende). Die Kompass-Nadel 🏠 zur Hütte gibt es weiter
    nur mit Funkgerät.
  - Hat man schon eine Karte (Funkgerät oder die andere Inselkarte), gibt es keine zweite und
    keine Meldung.
  - Die Karte gilt **pro Welt und Figur** (wie das Funkgerät), wird gespeichert und geht im
    Mehrspieler an die Gäste.
- **Kompass** (Feedback `fb_nqi67r2h`): oben neben der Uhr, immer sichtbar, mit N/O/S/W (Norden =
  oben im Spielbild). **Mit Funkgerät** zeigt zusätzlich eine Nadel 🏠 die Richtung zur Hütte.
  **Nach der Fallschirm-Landung** zeigt eine rote Nadel ✈️ 4 Sekunden lang die Richtung zum
  Flugzeugwrack und blendet in der letzten Sekunde sanft aus (Feedback `fb_zdwfywwp`).

## Tiere entdecken (nie verletzbar)

„Die Gestrandeten“ ist auch ein **Entdeckerspiel**: Auf der Insel leben **34 Tierarten**. Wer ein Tier zum ersten
Mal sieht, trägt es ins **Tierbuch** ein.

- Es gibt keine Aktion, die ein Tier verletzt, fängt, füttert oder tötet. Tiere blockieren den Weg
  nicht dauerhaft. Kommt man zu nah, laufen sie davon (Vögel, Fledermäuse und Schmetterlinge
  flattern weg).
- **Lebensraum:** Jede Art lebt dort, wo sie hingehört:
  - **Wald:** zwischen Bäumen.
  - **Wiese:** auf offenen Flächen.
  - **Wasser:** am Ufer, höchstens 3 Felder vom Fluss entfernt.
  - **Hügel:** auf Höhe 2 oder 3, auch am Fels.
- **Tageszeit:**
  - **Tagaktive** Tiere ruhen nachts, man sieht sie aber.
  - **Nachtaktive** Tiere sind nur in der Dämmerung und nachts unterwegs; tagsüber sind sie
    versteckt und nicht zu sehen.
- **Seltenheit:** häufig, selten, sehr selten. Seltene Arten gibt es nur ein- bis zweimal in einer
  Welt. Jede Art außer dem Einhorn kommt in jeder Welt mindestens einmal vor.
- **Der Hai** (sehr selten):
  - Ab und zu sieht man im Meer nahe der Küste eine **Haifischflosse**, die ihre Kreise zieht.
  - Ein Hai bleibt immer im Meer und kommt nie an Land; es gibt höchstens zwei auf der Karte.
  - Die Flosse ist nur etwa ein Drittel der Zeit über Wasser zu sehen, sonst taucht der Hai ab.
  - Er zählt für das Tierbuch, wenn man die Flosse sieht.
- **Das Einhorn** (sehr selten, magisch):
  - Zu Beginn jedes Spieltags gibt es mit 15 % Chance für diesen Tag ein Einhorn.
  - Es erscheint auf einer Lichtung weit weg von allen Spielern und schimmert leicht.
  - Es gibt höchstens eins gleichzeitig, und am Ende des Tages verschwindet es wieder.
  - **Regenbogenspur** (Feedback `fb_mdi16t2g`): Jedes Feld, über das das Einhorn läuft, bekommt
    eine kleine Regenbogenspur mit Glitzer. Sie bleibt **10 Minuten** sichtbar (ein Spieltag),
    verblasst in der letzten Minute und leuchtet auch nachts. Verschwindet das Einhorn, bleibt
    seine Spur bis zum Ablauf. Höchstens 300 Spurfelder (ältere gehen zuerst). Alle Spieler der
    Welt sehen die Spur; sie wird nicht gespeichert.
- Alle Tiere werden als Pixel-Grafiken per Code gezeichnet, keine Bilddateien.

### Arten

| Art             | Lebensraum | Zeit  | Seltenheit  |
| --------------- | ---------- | ----- | ----------- |
| Reh             | Wald       | Tag   | häufig      |
| Hase            | Wiese      | Tag   | häufig      |
| Fuchs           | Wald       | Tag   | häufig      |
| Eichhörnchen    | Wald       | Tag   | häufig      |
| Rothirsch       | Wald       | Tag   | selten      |
| Wildschwein     | Wald       | Tag   | häufig      |
| Dachs           | Wald       | Nacht | häufig      |
| Igel            | Wiese      | Nacht | häufig      |
| Baummarder      | Wald       | Nacht | selten      |
| Mauswiesel      | Wiese      | Tag   | häufig      |
| Biber           | Wasser     | Tag   | selten      |
| Fischotter      | Wasser     | Tag   | selten      |
| Wolf            | Wald       | Nacht | selten      |
| Luchs           | Hügel      | Nacht | sehr selten |
| Wildkatze       | Wald       | Nacht | selten      |
| Maulwurf        | Wiese      | Tag   | häufig      |
| Siebenschläfer  | Wald       | Nacht | häufig      |
| Fledermaus      | Wald       | Nacht | häufig      |
| Waldkauz        | Wald       | Nacht | häufig      |
| Uhu             | Hügel      | Nacht | selten      |
| Buntspecht      | Wald       | Tag   | häufig      |
| Eichelhäher     | Wald       | Tag   | häufig      |
| Rotkehlchen     | Wiese      | Tag   | häufig      |
| Graureiher      | Wasser     | Tag   | häufig      |
| Stockente       | Wasser     | Tag   | häufig      |
| Grasfrosch      | Wasser     | Tag   | häufig      |
| Feuersalamander | Wald       | Nacht | selten      |
| Ringelnatter    | Wasser     | Tag   | selten      |
| Hirschkäfer     | Wald       | Nacht | selten      |
| Zitronenfalter  | Wiese      | Tag   | häufig      |
| Hai             | Meer       | Tag   | sehr selten |
| Einhorn         | Wiese      | Tag   | sehr selten |
| Hausschaf       | Wiese      | Tag   | in Herden   |
| Braunbär        | Wald       | Tag   | genau zwei  |

### Braunbären (Feedback `fb_wbxe4gk3`, Version 1.32)

- Auf jeder Insel leben **genau zwei friedliche Braunbären** – groß, braun, gemütlich. Sie
  streifen tagsüber langsam durch den Wald, nachts schlafen sie (wie andere tagaktive Tiere).
  Wie alle Tiere tun sie niemandem etwas und weichen einem höchstens aus.
- Entdecken wie bei anderen Tieren („Neu entdeckt: Braunbär!“); Tierbuch-Satz: „Ein großer,
  friedlicher Brummbär – er sucht Beeren und Honig.“ Das Tierbuch hat damit 35 Arten.
- Bestehende Tiere, Bäume und Orte der Insel bleiben gleich (eigener Zufall für die Bären).

### Schafherden (Feedback `fb_8p7mu8rb`)

- Auf jeder Insel leben **Schafherden**: auf einer 256er-Insel **2 Herden** (kleinere Inseln
  mindestens 1), jede mit **7 bis 13 Schafen** (zufällig, immer gleich je Seed).
- Eine Herde entsteht auf einer **Wiese** (mindestens 15 Felder von der Inselmitte entfernt), die
  Schafe stehen dicht beieinander (höchstens 3 Felder von der Herdenmitte).
- **Die Herde zieht zusammen:** Die Herdenmitte wandert ab und zu ein paar Felder weiter, aber nur
  über Wiese. Jedes Schaf sucht sich sein nächstes Ziel höchstens 3 Felder um die Herdenmitte;
  so bleibt die Herde zusammen (kein Schaf mehr als **6 Felder** von der Mitte entfernt, außer
  kurz beim Weglaufen).
- Kommt man zu nah, laufen einzelne Schafe wie andere Tiere ein Stück weg und kehren danach zur
  Herde zurück. Nachts ruhen sie (tagaktiv).
- Im Tierbuch ist das **Hausschaf** eine eigene Art („Schafe bleiben gern in der Herde – zusammen
  fühlen sie sich sicher.“); entdeckt wird es wie jedes Tier.
- Andere Tiere, Spielstände und Inseln bleiben, wie sie waren (die Herden kommen mit eigenem
  Zufall dazu).

Zu jeder Art gibt es im Tierbuch einen kurzen, kindgerechten Satz (z. B. „Der Igel rollt sich
bei Gefahr zu einer stacheligen Kugel zusammen.“).

### Tierfreund (Version 1.42, Feedback `fb_w6bvdgtd`)

- Wer 🫐 Beeren dabeihat, vor dem laufen Landtiere **nicht davon**: Sie bleiben neugierig stehen.
  Steht man nah (höchstens 2 Felder) bei einem Landtier, gibt es im Aktionsrad „🫐 Füttern“
  (kostet 1 Beere).
- Mit **20 % Chance** wird es danach dein **Tierfreund**: Über ihm erscheint kurz ein ❤️ und die
  Meldung „❤️ Neuer Tierfreund: Igel!“. Sonst frisst es nur („Mmh, lecker! 🫐“).
- Ein Tierfreund **folgt dir** in etwa 1–2 Feldern Abstand (schwimmt nicht). Wer zu weit weg ist
  (mehr als 12 Felder, z. B. nach dem Floß), wartet dort, wo er ist, und kommt wieder mit, sobald
  man zurückkehrt.
- Jeder Spieler hat **höchstens einen** Tierfreund; ein neuer Freund ersetzt den alten, der dann
  wieder frei herumläuft. Tagaktive Freunde bleiben auch nachts bei dir, nachtaktive gehen am
  Morgen ihrer Wege (sie verstecken sich tagsüber ohnehin).
- Nicht möglich bei Vögeln, Fledermäusen, Schmetterlingen, Fischen, dem Hai, dem Einhorn und dem
  Braunbären.
- Nur zum Spaß: keine Hilfe beim Sammeln, keine Regeln. Der Freund übersteht Speichern/Laden (er
  steht dann neben dir) und ist im Mehrspieler bei allen zu sehen.

### Entdecken und Tierbuch

- **Entdeckt** ist ein Tier, wenn die eigene Figur ihm nahe kommt:
  - tagsüber bis 5 Felder,
  - nachts bis 3 Felder oder im Lichtkreis eines brennenden Feuers.
- **Beim ersten Mal** je Art erscheint die Meldung „Neu entdeckt: Igel!“, beim Einhorn
  „✨ Ein Einhorn! ✨“. Danach kommt für diese Art keine Meldung mehr.
- **Tierbuch** (Menüpunkt „Tierbuch“, Taste T):
  - Liste aller 35 Arten mit Zähler, z. B. „12 / 35 entdeckt“ (34 bis Version 1.31).
  - **Entdeckte Arten:** Bild, Name, Lebensraum, Tageszeit und der kurze Satz.
  - **Unentdeckte Arten:** dunkle Silhouette und „???“, dazu nur ein Hinweis auf Lebensraum und
    Tageszeit (z. B. „Nachts im Wald“). Beim Einhorn steht nur „Sehr selten …“.
  - **Gerade aktiv?** (Feedback `fb_axcsy5zh`) Jeder Eintrag (außer dem unentdeckten Einhorn)
    zeigt, ob die Art **jetzt** unterwegs ist, passend zur Tageszeit im Spiel:
    - Tagaktive Tiere sind morgens, tagsüber und in der Dämmerung unterwegs, nachtaktive in der
      Dämmerung und nachts.
    - Text: „🟢 Jetzt unterwegs“ bzw. „💤 Schläft gerade“.
    - Beim Hai zählt, ob die Flosse gerade über Wasser ist: „🟢 Flosse ist gerade zu sehen“ bzw.
      „🌊 Gerade abgetaucht“.
  - **Suchfeld** „Tier suchen“ über der Liste (Feedback `fb_jmxcmomo`): Beim Tippen zeigt die
    Liste nur noch entdeckte Arten, deren Name den Text enthält (Groß-/Kleinschreibung egal,
    z. B. „hase“ → Hase). Unentdeckte Arten werden beim Suchen ausgeblendet, damit die Suche
    nichts verrät. Passt nichts: „Kein entdecktes Tier heißt so.“ Leeres Feld zeigt wieder alle.
    Der Zähler „12 / 34 entdeckt“ bleibt unverändert.
- **Das Tierbuch gehört der Spielerin bzw. dem Spieler, nicht der Welt.** Es bleibt bei „Neue Welt“
  erhalten und wird auch als Gast in fremden Welten weitergeführt. Im Mehrspieler entdeckt jeder
  für sich.

## Spielfigur

- Beim Start wählt man **Name** (max. 12 Zeichen) und **Farbe**: eine von 6 Jacken-Farben oder
  über den **Farbwähler** „Eigene Farbe“ jede beliebige Farbe (Feedback `fb_1hogxvcy`).
  - Farben sind immer `#rrggbb` (klein geschrieben). Andere Werte lehnen Spielstand und
    Mehrspieler-Nachrichten ab (Spielstand: dann erste Jacken-Farbe).
- Die Figur läuft in 8 Richtungen. **Rennen** ist schneller und kostet Fitness.

### Figur gestalten (Feedback `fb_w5y6329x`, Version 1.33)

- **Eigener Editor „👕 Figur gestalten“:** im Startbildschirm unter dem Namen und im Menü (☰)
  während des Spiels. Oben eine **große Vorschau** der Figur (etwa 6-fach vergrößert, dreht sich
  per Knopf „↻“ in alle Richtungen), darunter drei Reiter:
  - **Kopf:** Hautfarbe (8 Töne von sehr hell bis sehr dunkel), Augenfarbe (Braun, Blau, Grün,
    Grau, Haselnuss), **Frisur** (Kurz, Stoppeln, Seitenscheitel, Lang, Pferdeschwanz, Zöpfe,
    Dutt, Locken, Afro, Iro, Glatze), **Haarfarbe** (Schwarz, Dunkelbraun, Braun, Rotblond,
    Blond, Grau, Weiß und bunt: Pink, Blau, Grün, Lila), **Bart** (keiner, Stoppeln, Schnurrbart,
    Kinnbart, Vollbart; in Haarfarbe).
  - **Kleidung:** **Oberteil** (Jacke, Kapuzenpulli, T-Shirt, Hemd, Kleid) in der
    **Lieblingsfarbe** (6 Farben + 🎨 eigene, wie bisher – sie bleibt die Farbe von Zelt,
    Hängematte und Schneemann), **Hose** (lange Hose, kurze Hose, Rock) in 6 Farben,
    **Schuhe** (Turnschuhe, Stiefel, Sandalen, Gummistiefel) in 6 Farben.
  - **Extras:** **Brille** (keine, runde Brille, eckige Brille, Sonnenbrille), **Kopf** (nichts,
    Basecap, Strickmütze, Stirnband, Sonnenhut, Haarschleife), **Halstuch** (ja/nein).
- **„🎲 Zufall“** würfelt eine ganze Figur (nur aus Freigeschaltetem), **„Fertig“** übernimmt.
  Alles gilt sofort auch in einer laufenden Welt und für Mitspieler.
- **Im Spiel auffindbare Kleidung** (🔒 im Editor, bis gefunden; danach „Neu!“ beim ersten
  Öffnen). Beim Finden: „👕 Gefunden: … – im Editor kannst du es anziehen!“
  - 🧥 **Dicke Jacke** – liegt in der Schatztruhe der Burgruine (findet man, sobald man zum
    ersten Mal an der Truhe steht).
    Angezogen sinkt die Wärme draußen **halb so schnell**.
  - 🎄 **Weihnachtspulli** – in der Weihnachtszeit unter dem ersten selbst geöffneten
    Weihnachtsbaum.
  - 😎 **Sonnenbrille** – beim ersten „Trümmer ansehen“ am Flugzeugwrack.
  - 👕 **Spaß-T-Shirts** (🦖 Dino, 🍍 Ananas, 🚀 Rakete) – je eins bekommt man vom Leuchtturm-Korb
    an drei verschiedenen Tagen dazu.
  - 🧣 **Zipfelmütze** – schenkt der Hügel-Wichtel nach dem dritten erfüllten Wunsch.
  - 🎩 **Zylinder** – in der Weihnachtszeit grummelt Ebenezer beim dritten Gespräch an einem Tag
    „Nimm den und geh!“ und wirft einem seinen alten Zylinder zu (einmal).
  - Gefundenes gilt **für alle Welten** (wie das Tierbuch); Neue Welt nimmt nichts weg.
- **Aussehen in der Welt:** Die Figur bleibt etwa so groß wie bisher (12 × 22 Pixel), alle Teile
  sind als Pixel erkennbar (Frisur, Bart, Brille, Hut, Oberteil, Hose, Schuhe).
- **Speichern und Mehrspieler:** Aussehen und Freigeschaltetes stehen im Profil (localStorage,
  mit Name und Farbe). Gäste schicken ihr Aussehen beim Beitreten und nach „Fertig“ mit; ungültige
  Werte werden durch die Standardfigur ersetzt. Ältere Spielstände und ältere Mitspieler ohne
  Aussehen: Standardfigur wie bisher (helle Haut, braune Kurzhaare, Jacke, blaue Hose).

## Zustand („Health-Leiste“)

Drei Leisten von 0 bis 100 % stehen immer oben im Bild:

| Leiste        | sinkt …                                                                              | steigt …                                                           |
| ------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| **Hunger**    | langsam mit der Zeit (voll → leer in ca. 12 Min.)                                    | Essen: Pilz +8 %, Beere +12 %, Apfel +20 %, Dose +35 %             |
| **Müdigkeit** | mit der Zeit, nachts doppelt so schnell                                              | Schlafen im eigenen Zelt (schnell); am Lagerfeuer sitzen (langsam) |
| **Fitness**   | beim Rennen (voll → leer in ca. 30 s), Holzhacken (2,5 % je Hieb), leicht beim Gehen | beim Stehen und Schlafen, am Lagerfeuer schneller                  |
| **Wärme**     | nachts und in der Dämmerung draußen ohne Feuer (ca. 2,5 Min.)                        | am Feuer schnell, beim Schlafen, tagsüber                          |

(Bei „Müdigkeit“ bedeutet 100 % ausgeruht und 0 % todmüde.)

**Kein Sterben.** Ist eine Leiste leer:

- **Hunger 0:** Man läuft nur noch langsam, Hinweis „Du hast Hunger – such Beeren!“.
- **Müdigkeit 0:** Man schläft ein und wacht am eigenen Zelt auf, oder am Startpunkt, wenn es
  noch kein Zelt gibt. Die Müdigkeit steht danach bei 50 %. Nichts geht verloren.
- **Fitness 0:** Rennen und Hacken gehen nicht, bis Fitness wieder 20 % erreicht.

**Schwäche** (Feedback `fb_xqyh0ytu`):

- **Wenig Fitness macht langsam:** unter 25 % läuft man mit 80 % des Tempos, unter 10 % mit 60 %.
  Hunger 0 ergibt ebenfalls 60 %. Es zählt die stärkere Bremse, nicht beides zusammen.
- **Hunger zehrt an der Fitness:** Ist Hunger unter 25 %, kosten Rennen und Holzhacken doppelt so
  viel Fitness, und Fitness erholt sich nur halb so schnell.

### Durst und Trinkflasche (Feedback `fb_w37p7zh4`, Version 1.32)

- **Neue Leiste 💧 Durst** (0–100 %): sinkt mit der Zeit (voll → leer in ca. 10 Min., im Schlaf
  halb so schnell). Am Computer steht sie als fünfte Leiste oben links, auf dem Handy wird der
  Statusring **fünfteilig**: 🍗 Hunger, 💧 Durst, 😴 Müdigkeit, 💪 Fitness, 🔥 Wärme.
- **Trinkflasche** 🥤 aus der Notfall-Ausrüstung (neue Zeile „🥤 Trinkflasche – fürs Wasser aus
  Fluss und See“): fasst **5 Schlucke**, anfangs voll; in der Vorratszeile „🥤 3/5“.
- **Trinken:** In der Essen-Leiste gibt es „💧 Schluck (3) +25 %“ (Taste wie die anderen Sorten);
  ein Schluck gibt +25 % Durst. Leere Flasche: „Deine Flasche ist leer – füll sie an einem Fluss
  oder See!“. Tee vom Wichtel löscht auch Durst (+30 %).
- **Auffüllen:** Schaut man am Ufer auf **Fluss oder See**, heißt die Aktion „💧 Flasche füllen“
  → wieder 5/5 („Frisches Wasser! 🥤 5/5“). (Angeln, Brücke usw. kommen vorher, wenn sie
  möglich sind.)
- **Meer:** Am Meer heißt die Aktion ebenfalls „💧 Flasche füllen“, füllt aber nicht, sondern sagt:
  „Das ist Salzwasser! Davon bekommt man nur noch mehr Durst. Such lieber einen Fluss oder See.“
- **Kein Sterben:** Durst 0 → man läuft nur noch langsam (60 %, wie Hunger 0; es zählt die
  stärkere Bremse), Hinweis „Du hast Durst – füll deine Flasche an einem Fluss oder See!“.
- **Speichern und Mehrspieler:** Durst und Flasche werden gespeichert; alte Spielstände starten
  mit vollem Durst und voller Flasche. Gäste haben ihre eigene Flasche.
- Ersetzt das Nicht-Ziel „kein Wasser trinken“.

## Tätigkeiten

- **Holz hacken:** An einem Baum die Aktionstaste mehrmals drücken bzw. halten. Nach 4 Schlägen
  fällt der Baum und wird zum Baumstumpf. **Holz ist knapp** (Feedback `fb_st7f83c3`): **Jeder
  dritte gefällte Baum** gibt **1 Holz** („+1 Holz“, gezählt je Figur, auch über Speichern
  hinweg); die anderen melden „Der Baum ist gefallen – das Holz ist morsch. Noch 2 Bäume bis zum
  nächsten Holz.“ (bzw. „Noch 1 Baum …“). Nach einem Spieltag wächst er nach. Nur Holz hacken, keine
  anderen Werkzeuge.
- **Beeren pflücken:** Ein Strauch hat 4 Beeren. Pflücken legt sie ins Inventar. Essen geht per
  Taste bzw. Button „Essen“. Leere Sträucher füllen sich nach einem halben Spieltag wieder.
- **Zelt aufbauen:** kostet 8 Holz, auf einem freien, ebenen Feld. Jeder Spieler hat **ein**
  Zelt, ein neues ersetzt das alte. Im Zelt kann man schlafen.
- **Brücke bauen:** kostet **3 Holz je Brückenfeld**.
  - Gebaut wird auf dem Flussfeld vor der Figur, also auf Wasser im Fluss, nicht im Meer.
  - Die Flüsse sind 2–3 Felder breit, eine Brücke braucht also 2–3 Stücke. Man baut Stück für
    Stück und läuft dabei auf die schon gebaute Brücke hinaus.
  - Brücken bleiben stehen und gehören allen; im Mehrspieler sehen alle sie.
  - Im Bau-Menü steht „Brücke (3 Holz)“, Taste 3.
- **Lagerfeuer bauen:** kostet 3 Holz. Es brennt 3 Minuten, jedes nachgelegte Holz gibt
  +2 Minuten. Am Feuer sitzen erholt Fitness und Müdigkeit. Das Feuer **leuchtet nachts**.
- **Tarp und Hängematte** (Feedback `fb_s7yw1cl0`, Version 1.32): In der Notfall-Ausrüstung ist
  auch „🪢 Tarp und Hängematte – zum Schlafen zwischen zwei Bäumen“ (kein Holz nötig).
  - Steht man auf einem freien Feld **genau zwischen zwei stehenden Bäumen** (links und rechts
    bzw. oben und unten direkt daneben), heißt die Aktion „🪢 Hängematte aufhängen“. Dann hängt
    dort eine Hängematte mit Tarp darüber (nicht begehbar). Schaut man dabei auf einen
    (dritten) Baum, bleibt die Aktion „Holz hacken“. Jede Figur hat **eine**; neu
    aufhängen nimmt die alte ab.
  - **Schlafen:** An der eigenen Hängematte heißt die Aktion „In der Hängematte schlafen“ –
    erholt Müdigkeit und Wärme wie im Zelt. Ist die Müdigkeit 0, wacht man am Zelt auf, sonst an
    der Hängematte, sonst am Startpunkt.
  - **Abnehmen:** An der eigenen Hängematte gibt es auch „🪢 Abnehmen“ (sie kommt zurück in die
    Tasche). Wird einer der beiden Bäume gefällt, fällt sie herunter und ist wieder in der Tasche
    („Deine Hängematte ist heruntergefallen!“).
  - Keine Truhe in der Hängematte. Alle sehen sie; sie wird gespeichert.
  - **Nie festhängen** (Feedback `fb_wle5bspi`, Version 1.33.1): Beim Aufhängen tritt die Figur
    auf das freie Feld **quer zur Lücke** zurück, von dem sie gekommen ist (zuerst das Feld hinter
    ihr), **nie schräg**. Von diesem Feld führt immer ein Weg weg. Gibt es keins, kommt sie auf das
    nächste freie Feld, von dem aus man mindestens 10 Felder weit laufen kann.
  - **In der Hängematte liegen** (Version 1.33.1): Beim Schlafen liegt die eigene Figur **sichtbar
    in der Hängematte**, mit ihrem Aussehen (Haut, Haare, Kopfbedeckung) unter einer Decke in der
    Farbe ihres Oberteils; leise „z“ steigen auf. Auch die anderen Spieler sehen das.
  - **Aufstehen** (Knopf „Aufstehen“, Joystick, Pfeiltasten oder Ausgeschlafen) setzt die Figur
    wieder auf ihr Ausstiegsfeld neben der Hängematte, mit Blick von ihr weg.
  - **Alte Spielstände:** Steht eine Figur beim Laden oder beim Aufstehen auf einem Feld, von dem
    aus sie keine 10 Felder weit kommt (eingeschlossen), kommt sie auf das nächste freie Feld, von
    dem aus das geht.
- **Truhe im Zelt** (Feedback `fb_7fx13soz`): Jedes Zelt hat eine Truhe mit 10 Plätzen. Wer am
  Zelt steht (auch an fremden), sieht „📦 Truhe“ und kann hineinlegen und **herausnehmen** – das
  gilt für alle Spieler. Die Truhe zieht mit, wenn man sein Zelt neu aufbaut.
- **Essen geben** (Feedback `fb_dd6yud2j`): Steht man höchstens 2 Felder neben einem wachen
  Mitspieler und hat Essen dabei, erscheint „🤝 Geben“ (Taste G). Man wählt eine Sorte; ein Stück
  geht in dessen Inventar (wenn er noch Platz hat). Beide bekommen eine Meldung, z. B. „🍎 Lea hat
  dir einen Apfel gegeben!“.
- **Inventar:** Holz (max. 30), Beeren, Äpfel, Pilze, Dosen und Fische (je max. 20).
- **Werkzeuge** (Feedback `fb_ch2wfaa6`): Im Inventar gibt es eine Werkzeug-Zeile. Die **Axt** 🪓
  hat man von Anfang an. Eine **Angel** 🎣 baut man aus 5 Holz (Bau-Menü „Angel (5 Holz)“,
  Taste 4); jeder hat höchstens eine, sie übersteht Neuladen.
- **Angeln:** Mit Angel an einer Fischstelle (Wasserringe, höchstens 2,5 Felder weit) heißt die
  Aktion „Angeln“ und gibt **1 Fisch** 🐟. Schaut man dabei aufs Wasser, kommt „Angeln“ vor
  „Holz hacken“ usw. Danach ruht die Stelle einen halben Spieltag (keine
  Ringe, kein Fang), dann sind die Fische zurück. Ohne Angel steht dort nichts zum Angeln.
  Fisch ist Essen (+30 % Hunger) und erscheint in der Essen-Auswahl. Im Mehrspieler angeln Gäste
  genauso; ruhende Stellen sehen alle.

### Die verlassene Hütte und mehr Essen (Feedback `fb_h8wy9ca4`)

- **Verlassene Hütte:** Auf jeder Insel steht **genau eine** kleine Holzhütte im Wald bzw. auf
  einer Wiese, mindestens 40 Felder vom Inselmittelpunkt und 15 Felder vom Flugzeug entfernt, vom
  Landeplatz aus zu Fuß (ggf. mit Brücken) erreichbar. Man kann nicht durch sie hindurchlaufen.
  - Kommt man zum ersten Mal auf 4 Felder heran: Meldung „Eine verlassene Hütte! In der Kiste
    ist vielleicht etwas zu essen.“
  - **Truhe** (Feedback `fb_7fx13soz`, ersetzt die Vorratskiste): eine **gemeinsame Truhe für
    alle** in der Welt, 40 Plätze. Steht man an der Hütte, erscheint der Knopf „📦 Truhe“ (Taste C).
    Man legt Holz, Beeren, Äpfel, Pilze, Dosen und Fische hinein und nimmt sie wieder heraus –
    **jeder darf alles herausnehmen** (auch „klauen“). Anfangs liegen 2 Dosen darin; ist die
    letzte Dose genommen, liegen nach einem Spieltag wieder 2 Dosen darin.
  - **Schlafen in der Hütte** geht wie im Zelt („In der Hütte schlafen“, Aktionstaste).
- **Apfelbäume:** Etwa jeder zehnte Baum ist ein Apfelbaum (rote Punkte in der Krone).
  „Äpfel schütteln“ gibt 2 Äpfel; danach hängen nach einem halben Spieltag neue Äpfel dran.
  Solange Äpfel dran sind, kommt beim Apfelbaum zuerst „Äpfel schütteln“, danach „Holz hacken“.
- **Pilze:** Auf Waldfeldern wachsen Pilze (auf einer 256er-Insel etwa 60). „Pilz sammeln“ nimmt
  einen; nach einem halben Spieltag wächst irgendwo im Wald ein neuer.
- **Essen:** Hat man nur eine Sorte dabei, isst „Essen“ (Taste Q) sie direkt. Bei mehreren Sorten
  erscheint eine Leiste mit den Sorten und ihrer Anzahl (z. B. „🍎 Apfel (2)“, Tasten 1–4);
  „✕“ schließt sie. Ohne Essen: „Nichts zu essen dabei – such Beeren, Äpfel oder Pilze!“
- **Nährwert sichtbar** (Feedback `fb_i27re7pj`, Version 1.32): Jedes Essen stillt den Hunger
  schon unterschiedlich stark (siehe Tabelle „Zustand“). Damit man das sieht, steht in der
  Essen-Leiste hinter jeder Sorte, wie viel sie bringt, z. B. „🍄 Pilz (3) +8 %“, „🫐 Beere (5)
  +12 %“, „🍎 Apfel (2) +20 %“, „🐟 Fisch (1) +30 %“, „🥫 Dose (1) +35 %“, „🍬 Süßigkeit +10 %“;
  die Sorten stehen nach Nährwert sortiert (wenig → viel). Beim Essen sagt die Meldung es auch:
  „🍎 Lecker! +20 % Hunger“.
- **Anzeige oben:** 🪵 Holz und 🫐 Beeren wie bisher, dazu 🍎, 🍄 und 🥫, sobald man davon etwas hat.
- **Mehrspieler und Speichern:** Hütte, Äpfel und Pilze sehen alle; Gäste essen ihre eigenen
  Vorräte. Inventar, Kiste, Äpfel und Pilze werden gespeichert.

### Feuerwerk aus der Hütte

- **Feuerwerkskiste:** In der Hütte steht neben der Truhe eine eigene **Feuerwerkskiste** mit
  **99 Raketen** – für alle in der Welt zusammen. Sie zählt nicht zu den 40 Plätzen der Truhe.
  Ist die letzte Rakete genommen, ist die Kiste leer; es kommen **keine** neuen nach.
- **Nehmen:** Im Truhen-Fenster der Hütte steht eine eigene Zeile „🚀 Feuerwerk (n)“ mit
  „Nehmen: 🚀“ (eine Rakete) und „5 nehmen“. In die Tasche passen höchstens **10 Raketen**.
  Raketen kann man wieder in die Kiste zurücklegen („Zurücklegen: 🚀“). Oben in der Anzeige steht
  🚀 mit der Zahl, sobald man welche dabeihat.
- **Zünden:** Knopf „🚀 Zünden“ (Taste **R**), sobald man Raketen dabeihat.
  - **Nur in der Dämmerung und nachts.** Tagsüber kommt „Feuerwerk sieht man nur, wenn es dunkel
    ist – warte bis zum Abend!“, und die Rakete bleibt in der Tasche.
  - Nicht im Schlaf, nicht während der Landung, nicht auf Wasser oder Brücken (dann: „Hier kannst
    du keine Rakete aufstellen.“).
  - Zwischen zwei eigenen Raketen liegen mindestens **2 Sekunden**.
- **Ablauf am Himmel:** Die Rakete steigt etwa **1,5 Sekunden** vom eigenen Feld mit einem
  Funkenschweif nach oben (etwa 85 Pixel), zerplatzt dann in **bunte Partikel** (60–140 Stück),
  die sich ausbreiten, leicht nach unten sinken, glitzern und in etwa **2,5 Sekunden** verblassen.
  Beim Zerplatzen leuchtet die Umgebung kurz auf (nachts sichtbar heller).
- **8 Stile** – jede Rakete ist eine Überraschung (Stil zufällig, Farben passend zum Stil):
  1. **Bälle** – eine runde Kugel aus Funken.
  2. **Stern** – fünfzackiger Stern.
  3. **Vogel** – ein Vogel mit ausgebreiteten Flügeln.
  4. **Herz**.
  5. **Ring** – ein flacher, leuchtender Kreis.
  6. **Weide** – goldene Funken, die lang nach unten hängen.
  7. **Spirale** – Funken drehen sich nach außen.
  8. **Blume** – mehrere Blütenblätter mit andersfarbiger Mitte.
- **Mehrspieler:** Alle Spieler der Welt sehen jedes Feuerwerk (Gastgeber bestimmt Stil und Ort,
  alle sehen dasselbe). Die Kiste ist gemeinsam; Gäste nehmen über den Gastgeber.
- **Speichern:** Raketen in der Kiste und in der eigenen Tasche werden gespeichert; Feuerwerk am
  Himmel nicht.
- **Leistung:** höchstens 6 Feuerwerke und 800 Partikel gleichzeitig; ältere verschwinden zuerst.
- Feuerwerk verletzt niemanden und ändert nichts an der Welt; Tiere reagieren nicht darauf.

### Die versteckte Hügelhöhle (Feedback `fb_vjbrzb1v`)

- Auf jeder Insel gibt es **genau eine** gut versteckte **Hügelhöhle**: eine runde, grüne Tür im
  Hang mit einem kleinen Schornstein, aus dem es dampft. Davor steht ein kleiner **Hügel-Wichtel**
  mit einer dampfenden Teetasse (eigene Figur).
- **Ort:** auf einem Hügel (Höhe 2 oder 3) auf Wiese oder Waldboden, mindestens 40 Felder vom
  Inselmittelpunkt, 25 Felder von der Hütte und 20 Felder vom Flugzeug entfernt, zu Fuß (ggf. mit
  Brücken) erreichbar. Man kann nicht durch sie hindurchlaufen.
- **Kein Hinweis auf Karte und Kompass:** Man muss die Höhle selbst finden. Nur der **Duft** hilft
  (Feedback `fb_y877rdi6`): Solange man sie noch nicht gefunden hat und mehr als 15 Felder entfernt
  ist, kommt tagsüber im Mittel alle 2 Minuten „🍵 Es riecht nach frischem Kräutertee …
  irgendwo im Westen.“ (mit der Richtung zur Höhle). Nachts schläft der Wichtel – kein Duft. Der Duft ist eine **leise Meldung**: Ist gerade eine andere Meldung zu sehen, wird
  sie nicht überdeckt – der Duft fällt dann einfach aus.
- **Gefunden:** Kommt man zum ersten Mal auf 3 Felder heran, erscheint „🍵 Du hast die versteckte
  Hügelhöhle gefunden!“. Immer wenn man auf 3 Felder heran ist, sagt der Wichtel in einer
  Sprechblase **„Guten Tag!“**.
- Ob man sie schon gefunden hat, gehört zum Spielstand der Figur (wie die Hütte). Im Mehrspieler
  findet jeder sie für sich.
- Inseln, Hütte, Seen und Tiere bleiben, wie sie waren (die Höhle kommt mit eigenem Zufall dazu).

### Der Wichtelring

Der Hügel-Wichtel aus der versteckten Höhle schenkt einen Zauberring – eine eigene Idee nach dem
alten Märchenmotiv des Unsichtbarkeits-Rings, keine Figur oder kein Gegenstand aus Büchern oder
Filmen.

- **Geschenk:** Kommt man an die Hügelhöhle (3 Felder) und hat noch keinen Ring, schenkt der
  Wichtel ihn: „💍 Der Hügel-Wichtel schenkt dir einen Wichtelring! Steck ihn an, dann sehen dich
  die Tiere nicht.“ Jede Figur bekommt **einen** Ring. Wer die Höhle schon vor diesem Update
  gefunden hat, bekommt ihn beim nächsten Besuch.
- **Anstecken und Abnehmen:** Knopf „💍 Ring“ (Taste **I**), sobald man den Ring hat. Er zeigt,
  ob der Ring steckt, und dann die restliche Zeit (z. B. „💍 0:42“).
- **Wirkung, solange der Ring steckt:**
  - Die Tiere sehen einen nicht: Sie **laufen nicht weg**, auch wenn man ganz nah herangeht.
    Entdecken fürs Tierbuch geht wie immer.
  - Die eigene Figur wird **durchsichtig** (etwa halb), ist aber noch gut zu sehen – auch für
    die anderen Spieler.
- **Schwindelig:** Der Ring darf zusammengerechnet höchstens **1 Minute** stecken. Dann wird
  einem schwindelig („😵 Dir wird schwindelig – du nimmst den Ring ab.“), der Ring geht von
  selbst ab, die Figur wackelt kurz, und man muss **mindestens 5 Minuten** warten, bis man ihn
  wieder anstecken kann. Versucht man es früher: „😵 Dir ist noch schwindelig – warte noch 3:12.“
- **Zwischendurch abnehmen** spart die restliche Zeit auf: Wer den Ring nach 20 Sekunden abnimmt,
  hat beim nächsten Anstecken noch 40 Sekunden. Nach 5 Minuten ohne Ring ist die volle Minute
  wieder da.
- Gezählt wird Spielzeit (allein und pausiert läuft sie nicht weiter). Im Schlaf geht der Ring ab.
- **Speichern und Mehrspieler:** Ring, verbrauchte Zeit und Wartezeit werden gespeichert; beim
  Laden steckt der Ring nicht. Alle Spieler sehen, wer gerade durchsichtig ist.

### Aufträge vom Hügel-Wichtel

- **Gespräch:** Steht man an der Hügelhöhle (3 Felder), erscheint der Knopf „🍵 Wichtel“ (Taste
  **H**). Er öffnet ein Fenster mit dem aktuellen Wunsch des Wichtels, z. B. „Ich hätte so gern
  **3 🍄 Pilze** für meine Suppe!“, und zeigt, wie viele man davon dabeihat.
- **Wünsche** (der Reihe nach gemischt, je Figur): 3 🍄 Pilze, 5 🫐 Beeren, 2 🍎 Äpfel, 1 🐟 Fisch,
  4 🪵 Holz, 1 🥫 Dose. Hat man genug dabei, gibt „Schenken“ die Sachen ab.
- **Belohnung: 🍵 Tee.** Für jeden erfüllten Wunsch gibt es **1 Tee** (beim ersten Wunsch 2).
  Höchstens 3 Tee in der Tasche. Tee trinkt man über „Essen“ (eigene Zeile „🍵 Tee“): **Wärme
  +40, Müdigkeit +15, Hunger +5**. Oben in der Anzeige steht 🍵 mit der Zahl.
- **Ein Wunsch pro Spieltag:** Nach dem Schenken sagt der Wichtel „Danke! Komm morgen wieder, dann
  habe ich einen neuen Wunsch.“ Ab dem nächsten Spieltag gibt es den nächsten Wunsch.
- Wünsche gelten je Figur; Wunsch, Tee und „schon heute geschenkt“ werden gespeichert und gehen
  im Mehrspieler an die Gäste (Gäste schenken über den Gastgeber).

### Der Computer des Wichtels: Flugtafel Düsseldorf

Eigene Idee des Nutzers: Der Hügel-Wichtel hat einen Computer und schaut gern, was am echten
Flughafen Düsseldorf los ist.

- **Schreibtisch:** Vor der Hügelhöhle steht neben dem Wichtel ein kleiner **Schreibtisch mit
  Computer** (Pixelbild, leuchtender Bildschirm; nachts schimmert er leicht). Er gehört zur
  Höhle: Wer die Höhle noch nicht gefunden hat, sieht ihn nur, wenn er davorsteht.
- **Öffnen:** Steht man an der Höhle (3 Felder), gibt es den Knopf „💻 Computer“ (im Aktionsrad,
  auf dem Desktop Taste **K**) und denselben Knopf im Wichtel-Fenster. Er öffnet die Tafel als
  **Vollbild**; „✕ Schließen“ (oder Esc) führt zurück ins Spiel. Solange die Tafel offen ist, ist
  das Spiel pausiert (allein) bzw. läuft weiter (Mehrspieler, wie bei anderen Fenstern).
- **Die Tafel** sieht aus wie eine **Fallblatt-Anzeigetafel** am Flughafen: schwarzer Grund,
  gelbe/weiße Schrift in Blättchen, die beim Wechsel kurz durchklappern. Oben die Uhrzeit
  (deutsche Zeit) und zwei Bereiche **„🛬 Ankünfte“** und **„🛫 Abflüge“** (auf dem Handy
  untereinander bzw. umschaltbar, auf dem Desktop nebeneinander).
- **Handy zweizeilig** (Version 1.30, Wunsch im Chat): Bis 600 px Breite steht jeder Flug in zwei
  Zeilen (Zeit · Abzeichen · Flug · Status, darunter Von/Nach · Flugzeug), ohne Spaltenköpfe und
  ohne seitliches Wischen – wie im Wichtelhaus (WH-AK-32).
- **Spalten:** Zeit · Fluglinie (eigenes **Abzeichen**: farbiges Schild mit Kürzel, z. B. „LH“,
  „EW“, „TK“ – keine echten Logos) · Flug (z. B. „EW 9542“) · Von bzw. Nach (Stadt) ·
  Flugzeug (Klartext, z. B. „Airbus A320“, „Boeing 737-800“) · Status.
- **Zeitfenster:** Ankünfte und Abflüge der **letzten 5 Minuten** und der **nächsten 10
  Minuten**, nach Zeit sortiert, je höchstens 12 Zeilen.
- **Woher die Daten kommen (Live-Radar, keine Flugplanzeiten):** Der Worker fragt die freie
  Quelle adsb.lol (wie beim Wichtelhaus) in einem größeren Umkreis (rund 100 km) und die Strecke
  je Flugnummer (adsbdb). Die Zeiten sind **geschätzt**:
  - **Ankunft, im Anflug:** Ziel Düsseldorf, in der Luft → Zeit = jetzt + Entfernung ÷
    Geschwindigkeit; nur bis 10 Minuten. Status „im Anflug“.
  - **Ankunft, gelandet:** Ziel Düsseldorf, am Boden am Flughafen → Status „gelandet“. Die Zeit
    ist der Moment, an dem der Worker die Landung zuerst gesehen hat; nach 5 Minuten fällt die
    Zeile weg.
  - **Abflug, rollt:** Start Düsseldorf, am Boden und in Bewegung → Status „rollt zur Bahn“, Zeit
    = jetzt + 5 Minuten (geschätzt).
  - **Abflug, gestartet:** Start Düsseldorf, in der Luft, steigt → Zeit = jetzt − Entfernung ÷
    Geschwindigkeit; nur die letzten 5 Minuten. Status „gestartet“.
  - Nur Flüge von Fluggesellschaften mit bekanntem Kürzel (keine Privatflieger); weitergegeben
    werden nur Zeit, Kürzel, Flugnummer, Stadt, Flugzeugtyp und Status – keine Positionen.
- **Aktualisierung:** Die Tafel holt alle 30 Sekunden neu (Worker speichert 20 s zwischen). Unten
  klein: „Live-Radar · Zeiten geschätzt · Daten: adsb.lol (ODbL), adsbdb“.
- **Ohne Daten:** Keine Verbindung → „📡 Keine Verbindung zum Flughafen“; keine Flüge im
  Zeitfenster → „Gerade ist es ruhig am Flughafen.“
- **Server:** neuer Weg `GET /flights/dus/board` im Worker → `{ live, at, arrivals, departures,
source }`. Umsetzung im Worker braucht danach ein ausdrückliches „Worker deployen“.

### Glühwürmchen und Laternen

- **Glühwürmchen:** In der Dämmerung und nachts schweben im Wald kleine **Schwärme** (auf einer
  256er-Insel etwa 40, an festen Stellen je Seed, je 6 Glühwürmchen). Sie leuchten gelb-grün,
  tanzen sanft umher und erhellen ihre Umgebung ein wenig.
- **Fangen:** Steht man neben einem Schwarm, wird die Aktion „Glühwürmchen fangen“ (1 je Druck).
  Höchstens **10** in der Tasche (✨ mit Zahl in der Anzeige). Ein leerer Schwarm ist erst in der
  nächsten Nacht wieder da.
- **Am Morgen** fliegen die gefangenen Glühwürmchen wieder davon: „Die Glühwürmchen fliegen
  davon – heute Nacht kommen neue.“ Nur in Laternen bleiben sie.
- **Laterne bauen:** In der Bau-Leiste „🏮 Laterne“ für **1 Holz + 5 Glühwürmchen**. Sie wird wie
  ein Feuer auf ein freies Feld vor der Figur gestellt (nicht auf Wasser/Brücken), man kann nicht
  hindurchlaufen. Jede Figur hat höchstens **5 Laternen**; wer eine sechste baut, dem verschwindet
  die älteste.
- **Leuchten:** Laternen leuchten in Dämmerung und Nacht (Lichtkreis etwa halb so groß wie ein
  Lagerfeuer), gehen nie aus und wärmen nicht. Tagsüber sieht man das Glas mit schlafenden
  Glühwürmchen.
- Laternen werden gespeichert und alle Spieler sehen sie; gefangene Glühwürmchen in der Tasche und
  leere Schwärme werden nicht gespeichert.

### Weihnachtszeit: Bäume, Schnee, Schneemann und Spuren

**Zeitraum:** vom **1. Advent bis einschließlich 30.12.** (Datum des Geräts). Der 1. Advent ist
der vierte Sonntag vor dem 25.12. (2025: 30.11., 2026: 29.11., 2027: 28.11.). Außerhalb davon
gibt es nichts davon. Für Tests lässt sich das Datum mit `?e2e&datum=JJJJ-MM-TT` setzen; im Testmodus ohne `datum` ist keine Weihnachtszeit.

**Weihnachtsbäume**

- Auf jeder Insel stehen **24 geschmückte Weihnachtsbäume** (Tanne mit bunten Kugeln und Stern,
  nachts leuchten Lichterketten). Die Stellen sind **zufällig je Welt und Jahr** (aus Seed und
  Jahr), auf freien Wiesen- oder Waldbodenfeldern, mindestens **15 Felder** auseinander,
  mindestens 8 Felder von der Inselmitte und zu Fuß (ggf. mit Brücken) erreichbar. Man kann nicht
  hindurchlaufen.
- **Nicht fällbar:** Statt „Holz hacken“ heißt die Aktion **„🎁 Geschenke öffnen“**, solange
  darunter noch Geschenke liegen. Danach hat der Baum keine Aktion mehr.
- **Geschenke:** Unter jedem Baum liegen **1–2 Geschenke** (je Baum fest), in jedem eine
  Süßigkeit: 🍪 Plätzchen, 🍫 Schokolade, 🍬 Bonbon oder 🍭 Lolli. **Wer zuerst kommt,
  bekommt sie** – danach ist der Baum für alle leer (die Geschenke unter dem Baum verschwinden).
- **Zähler:** Nach dem Öffnen: „🎁 2 Geschenke: 🍪 🍫! Du hast schon **7 von 24**
  Weihnachtsbäumen gefunden.“ Gezählt werden die Bäume, die man selbst geöffnet hat.
- **Karte:** Ab **5 selbst gefundenen** Bäumen zeigt die 🗺️ Karte (mit Funkgerät) alle noch nicht
  geöffneten Bäume als 🎄.
- **Süßigkeiten:** In der Anzeige zusammen als 🍬 mit Zahl (höchstens 20). Essen über „Essen“
  (eigene Zeile „🍬 Süßigkeit“): **Hunger +10, Fitness +10**. Sie **bleiben** auch nach der
  Weihnachtszeit in der Tasche.
- **Speichern und Mehrspieler:** Welche Bäume geöffnet sind, der eigene Zähler und die
  Süßigkeiten werden gespeichert; geöffnete Bäume gelten für alle in der Welt (Gäste über den
  Gastgeber). In einem neuen Jahr stehen neue Bäume, und die Zähler beginnen bei 0.

**Schnee**

- In der Weihnachtszeit liegt eine **dünne Schneeschicht** auf Wiese, Waldboden, Hügeln und den
  Baumkronen; Sand bleibt hell, Wasser bleibt Wasser. Ab und zu **rieseln Flocken** über das Bild
  (wenige, ruhig). Nur das Aussehen ändert sich, nicht die Regeln (Ausnahme vom Nicht-Ziel
  „kein Wetter“, nur in dieser Zeit).

**Schneemann**

- In der Bau-Leiste gibt es in der Weihnachtszeit **„⛄ Schneemann (1 Holz)“** – der Schnee wird
  gerollt, das Holz sind die Arme. Er wird wie ein Feuer auf ein freies Feld vor der Figur
  gestellt (nicht begehbar), hat eine Karotten-Nase und eine Mütze in der **eigenen Farbe**.
- Höchstens **3 Schneemänner je Figur** (beim vierten verschwindet der älteste). Sie werden
  gespeichert, alle sehen sie; nach der Weihnachtszeit schmelzen sie (verschwinden).

**Ebenezer, der Griesgram** (Wunsch im Chat)

- In der Weihnachtszeit ist – wie die Weihnachtsbäume nur vorübergehend – **Ebenezer** auf der
  Insel: ein **schwarz gekleideter Edelmann im viktorianischen Stil** (langer schwarzer Gehrock,
  hoher **Zylinder**, graue Koteletten, Spazierstock), als Pixelbild wie die anderen Figuren.
  Außerhalb der Weihnachtszeit ist er nicht da – außer die Welt-Einstellung „🎩 Ebenezer“ sagt
  etwas anderes (siehe „Welt-Einstellungen“).
- **Wo:** Genau einer je Insel, Stelle zufällig je Welt und Jahr (aus Seed und Jahr) auf freier
  Wiese oder Waldboden, mindestens 5 Felder von Weihnachtsbäumen und der Inselmitte, zu Fuß
  erreichbar. Er schlendert langsam in einem kleinen Umkreis (höchstens 3 Felder um seine
  Stelle), nie ins Wasser; man kann nicht durch ihn hindurchlaufen.
- **Murmeln:** Ist man näher als 8 Felder, murmelt er ab und zu (etwa alle 8–12 s) in einer
  kleinen Sprechblase **„Humbug!“** (manchmal „Bah!“ oder „Pah!“) vor sich hin.
- **Reden:** Steht man höchstens 2 Felder neben ihm, gibt es den Knopf **„🎩 Reden“** (Aktionsrad,
  auf dem Desktop Taste H). Es öffnet sich ein kleines Fenster „🎩 Ebenezer“ mit einer
  **unfreundlichen Antwort** (nie zweimal hintereinander dieselbe), z. B. „Weihnachten? Humbug!“,
  „Geh woanders spielen.“, „Ich zähle gerade meine Münzen. Stör mich nicht.“, „Plätzchen? Pah!
  Viel zu viel Zucker.“, „Ein Schneemann? Völlig nutzlos.“, „Lichterketten! Reine
  Verschwendung.“, „Siehst du nicht, dass ich beschäftigt bin?“ – unfreundlich, aber ohne
  Schimpfwörter. Knöpfe „Nochmal fragen“ und „Tschüss“.
- **Will seine Ruhe:** Fragt man ihn **3-mal innerhalb einer Minute**, sagt er „Jetzt reicht's!
  Ich will meine Ruhe!“, das Fenster schließt sich, und er stapft zu einer neuen Stelle
  mindestens 6 Felder weiter (frei, erreichbar, mit denselben Regeln); dort bleibt er.
- Er schenkt nichts und nimmt nichts; es gibt nichts zu gewinnen. Nicht auf der Karte.
- **Speichern und Mehrspieler:** Seine aktuelle Stelle wird gespeichert und geht im Schnappschuss
  an Gäste; alle sehen ihn am selben Ort. Murmeln und Antworten sieht jeder für sich.

**Spuren im Schnee**

- In der Weihnachtszeit hinterlassen **Tiere** (außer Vögeln, Fledermäusen, Schmetterlingen und
  dem Hai) und **Figuren** auf Schnee **Abdrücke**: etwa alle 0,7 Felder ein Paar kleiner
  Punkte. Sie verblassen und sind nach **60 Sekunden** weg; höchstens 400 gleichzeitig.
- So kann man einer Spur zu einem Tier folgen. Spuren werden nicht gespeichert und nur auf dem
  eigenen Gerät gezeichnet.

### Abwechslungsreiche Landschaft (Feedback `fb_c8f9a72x`)

Alles kommt mit eigenem Zufall dazu, damit bestehende Inseln, Hütte, Höhle und Spielstände
bleiben, wie sie sind.

- **Wasserfälle:** Flüsse und Seen liegen alle auf gleicher Höhe; wo ein Fluss oder See an einem
  **steilen Hang** (Höhe ≥ 2) vorbeifließt, stürzt ein kleiner Wasserfall vom Hang ins Wasser
  (weiße, fallende Streifen und Gischt). Höchstens 8 je Insel, mindestens 15 Felder auseinander
  (auf manchen Inseln keine). Nur Aussehen.
- **Palmen:** Auf Sandfeldern nahe am Meer wachsen vereinzelt **Palmen** (etwa jedes 25.
  Strandfeld, nicht direkt am Wasser). Sie sind Bäume wie alle anderen (Holz hacken, wachsen
  nach), sehen aber wie Palmen aus.
- **Kokosnüsse:** An Palmen hängen Kokosnüsse (man sieht sie in der Krone). „🥥 Kokosnuss
  schütteln“ gibt **1 Kokosnuss**; nach einem halben Spieltag hängt wieder eine dran. Solange eine
  dran ist, kommt beim Schütteln zuerst die Kokosnuss, sonst „Holz hacken“. Kokosnüsse sind
  Essen (**Hunger +25**), stehen in der Essen-Auswahl, kommen in Truhen und lassen sich Mitspielern
  geben; höchstens 20 in der Tasche, gespeichert wie die anderen Vorräte.
- **Steinkreis (genau einer):** Auf einer großen Wiese stehen **8 alte Steine im Kreis**
  (Halbmesser 3 Felder, Mitte frei und begehbar), mindestens 30 Felder von Inselmitte, Hütte und
  Höhle entfernt. Die Steine sind nicht begehbar. Nachts leuchten sie leise blau. Beim ersten
  Besuch: „🪨 Ein uralter Steinkreis … niemand weiß, wer ihn gebaut hat.“
- **Burgruine (genau eine):** Auf einem Hügel (Höhe ≥ 2, notfalls 1) steht eine kleine
  **Burgruine** – etwa 7 × 7 Felder große, teils eingestürzte Mauern mit Lücken und vier Toren
  (Mauern nicht begehbar) und ein halber Turm; wo Bäume in der Ruine wachsen, fehlt die Mauer. Drinnen steht eine **Schatztruhe** für alle (20 Plätze, wie die Hütten-Truhe),
  anfangs mit 3 🥫 Dosen und 5 🚀 Raketen. Beim ersten Besuch: „🏰 Eine alte Burgruine! Im
  Hof steht eine Schatztruhe.“ Mindestens 30 Felder von Inselmitte, Hütte, Höhle und Steinkreis.
- Steinkreis 🪨 und Burg 🏰 stehen immer auf der 🗺️ Karte (siehe „Karte“).

### Der Weihnachtsmann fliegt über die Insel (Wunsch im Chat, Version 1.38)

- **Zeitraum:** jedes Jahr vom **12.12. (0:00 Uhr) bis 25.12. (23:59 Uhr)**, Datum und Uhrzeit des
  Geräts. Unabhängig von den Welt-Einstellungen. Für Tests mit `?e2e&datum=JJJJ-MM-TT`; im
  Testmodus ohne `datum` fliegt er nicht. Mit der Welt-Einstellung „🎅 Weihnachtsmann“ aus fliegt
  er nie.
- **Aussehen:** Der **Weihnachtsmann** sitzt in seinem roten **Schlitten** (goldene Kufen, Sack mit
  Geschenken). Davor ziehen **Rentiere** an Leinen, ganz vorn **Rudolph mit roter Nase**. Die Nase
  leuchtet; nachts ist sie hell und strahlt etwas Licht ab. Das Gespann fliegt **über allem**
  (über Bäumen, Häusern und Figuren), auf dem Boden folgt ein blasser Schatten. Es schaut immer in
  Flugrichtung.
- **Route:** Er fliegt **immer geradeaus von Rand zu Rand** über die ganze Karte: Start an einem
  **zufälligen Punkt eines Kartenrands**, Ziel an einem zufälligen Punkt eines **anderen Rands**.
  Eine Fahrt dauert **60 Sekunden Spielzeit**; danach beginnt sofort die nächste, mit einer neuen
  zufälligen Route. Die Routen kommen aus Seed und Spielzeit – so sehen **alle Mitspieler** ihn an
  derselben Stelle, ohne zusätzliche Daten über das Netz.
- **Auf der 🗺️ Karte** (mit Funkgerät oder Inselkarte) – und **nur dort**, nicht in der
  Spielwelt – ist die **ganze aktuelle Route als rote gestrichelte Linie** von Rand zu Rand zu sehen und das Gespann als **🛷** an seiner Stelle, mit
  Eintrag „🛷 Weihnachtsmann“ in der Legende.
- **Ho ho ho:** Fliegt er in Sichtweite vorbei (auf dem Bildschirm), kommt einmal je Fahrt die
  Meldung „🎅 Ho ho ho! Der Weihnachtsmann fliegt über die Insel!“.
- Man kann ihn nicht anfassen oder antreffen – er ist nur zum Anschauen.

### Geschenk vom Schlitten (Vorschlag im Chat, Version 1.39)

- Nur wenn der Weihnachtsmann fliegt (Zeitraum 12.–25.12. und Einstellung „🎅 Weihnachtsmann“ an).
- **Jede dritte Fahrt** lässt er ein **🎁 Geschenk** fallen – aber nur, wenn seine Route über die
  Insel führt. Die Stelle ist ein zufälliges freies, zu Fuß erreichbares Landfeld direkt unter der
  Route (aus Seed und Fahrt, gleich für alle). Das Geschenk fällt, wenn der Schlitten darüber ist,
  und schwebt in etwa 2 Sekunden zu Boden.
- **Meldung an alle:** „🎁 Der Weihnachtsmann hat ein Geschenk verloren – schau auf die Karte!“
- **Auf der 🗺️ Karte:** 🎁 an der Stelle, Eintrag „🎁 Geschenk vom Schlitten“ in der Legende.
- **In der Welt:** ein rotes Paket mit goldener Schleife, das glitzert; nachts leuchtet es leicht.
  Man kann nicht hindurchlaufen.
- **Öffnen:** Davor stehend heißt die Aktion „🎁 Geschenk öffnen“. Nur wer zuerst kommt, bekommt
  es; danach ist es für alle weg.
  - Beim **ersten** Schlitten-Geschenk einer Person: die neue **🎅 Weihnachtsmannmütze** (rot mit
    weißem Rand und Bommel) für den Kleiderschrank – gilt in allen Welten, wie die anderen
    gefundenen Sachen. Meldung wie beim Finden von Kleidung.
  - Danach zufällig eins von: 5 Süßigkeiten, 3 🚀 Raketen, 2 🥫 Dosen (so viel, wie in die Tasche
    passt; ist für alles kein Platz: „Deine Taschen sind voll!“ und das Geschenk bleibt liegen).
- Ein Geschenk liegt, bis es jemand öffnet, höchstens aber bis zum nächsten Geschenk; nach dem
  25.12. ist es weg.
- Das Geschenk wird mit der Welt gespeichert und geht im Schnappschuss an die Gäste.

### Der Leuchtturm und sein Wärter

Eigene Idee: ein Wärter, der nie herunterkommt. Kommt mit eigenem Zufall dazu, bestehende Inseln
bleiben gleich.

- **Leuchtturm (genau einer):** Auf einem Sandfeld direkt an der Meeresküste steht ein rot-weißer
  **Leuchtturm** (1 Feld, nicht begehbar), mindestens 30 Felder von Inselmitte, Hütte, Höhle,
  Steinkreis und Burg. Beim ersten Besuch: „🗼 Ein Leuchtturm! Oben am Fenster bewegt sich
  jemand …“ Auf der 🗺️ Karte immer als 🗼.
- **Der Wärter:** Er ist nur oben am Fenster zu sehen (kleine Figur mit Mütze, manchmal mit
  Fernglas). Er kommt **nie** herunter.
- **Rufen:** Steht man auf 3 Felder am Turm, erscheint „🗼 Rufen“ (Taste **H**). Der Wärter
  antwortet jedes Mal mit einer anderen Ausrede, z. B. „Keine Zeit, hab zu tun! Die Lampe muss
  geputzt werden!“, „Ich zähle gerade die Möwen!“, „Mein Tee wird kalt!“ (mindestens 12
  verschiedene, nie zweimal hintereinander dieselbe).
- **Der Korb am Seil:** Beim Rufen öffnet sich zusätzlich ein Fenster: „Leg was in den Korb!“
  Man kann **eine** Sache hineinlegen (🐟, 🫐, 🍎, 🍄, 🥥 oder 🪵 – je 1 Stück). Der Korb wird
  hochgezogen; **nach 30 Sekunden** kommt er wieder runter, mit einem Geschenk für die Figur:
  zufällig 🚀 Rakete, 🥫 Dose, 🔋 Batterie oder 🍵 Tee (jeweils nur, wenn noch Platz in der
  Tasche ist, sonst etwas anderes). Meldung: „🧺 Der Korb kommt runter: Danke für den Fisch! Hier,
  eine 🚀 Rakete.“ **Ein Korb je Figur und Spieltag** („Der Korb ist heute schon oben gewesen.“).
- **Licht:** Nachts dreht sich oben ein **Lichtstrahl** (etwa 12 Felder lang, eine Runde in
  8 Sekunden), der die Dunkelheit kurz aufhellt – im Strahl sieht man Tiere wie bei
  anderem Licht. Tagsüber kein Strahl.
- Korb-Stand („heute schon“, Korb gerade oben) gilt je Figur, wird gespeichert und geht im
  Mehrspieler an die Gäste (Gäste geben über den Gastgeber).

### Das Schlossgespenst

- **Nur nachts:** In der Burgruine schwebt nachts ein freundliches, etwas vergessliches
  **Gespenst** (weiß, halb durchsichtig, leuchtet leicht) langsam durch den Hof. Tagsüber ist es
  nicht da; wer tagsüber in die Ruine kommt, liest einmal am Tag: „Psst … tagsüber schläft hier
  jemand im Turm.“ Beim ersten Besuch steht der Satz direkt hinter der Burg-Meldung (eine Meldung, damit keine
  die andere verdrängt).
- **Gespräch:** Nachts auf 3 Felder am Gespenst erscheint „👻 Gespenst“ (Taste **H**). Es klagt:
  „Huuu … ich habe meine Sachen verloren! Meine Krone, meinen Löffel …“ und zeigt, welche Dinge
  noch fehlen.
- **Die verlorenen Sachen:** 5 Dinge – 👑 Krone, 🥄 Löffel, 🧦 Socke, 🗝️ Schlüssel, 👓 Brille – liegen
  verstreut auf der Insel (je Welt fest, mit eigenem Zufall, auf erreichbaren Wiesen-, Wald- oder
  Sandfeldern, mindestens 15 Felder auseinander und vom Startpunkt). Sie **glitzern** leicht und
  sind erst aus 4 Feldern Nähe zu sehen; nicht auf Karte oder Kompass. „✨ Aufheben“ steckt sie
  ein (eigene Zeile in der Tasche, nicht essbar, nicht tauschbar in Truhen).
- **Zurückbringen:** Hat man beim Gespräch eines dabei, gibt „Zurückgeben“ es ab. Für jedes Ding
  erzählt das Gespenst **ein Stück seiner Geschichte** (5 kurze, lustige Teile der Reihe nach,
  egal welches Ding) und schenkt **1 🚀 Rakete** (wenn Platz ist).
- **Alle 5 zurück:** Das Gespenst setzt die Krone auf und strahlt golden: „Jetzt bin ich wieder
  ein richtiges Schlossgespenst! Danke!“ Ab dann stehen nachts **leuchtende Laternen** auf den
  Burgmauern, und das Gespenst trägt die Krone.
- Die Sachen gehören der **ganzen Welt**: Wer etwas aufhebt, nimmt es allen weg; jeder darf es
  zurückbringen. Lage, gefundene und zurückgegebene Dinge und die Geschichte werden mit der Welt
  gespeichert und gehen im Mehrspieler an die Gäste.

### Echtes Wetter (Feedback `fb_adja9ttr`)

- Das Spiel zeigt das **aktuelle Wetter eines festen Ortes in Deutschland** (der Ort steht nur in
  der Worker-Konfiguration, nicht im Spiel). Der Standort der Spieler wird **nicht** benutzt.
- **Server:** Der Worker bekommt `GET /weather` → `{ kind, tempC, at }` mit `kind` ∈
  `sonne | wolken | regen | schnee`. Er fragt einen kostenlosen Wetterdienst ohne Schlüssel
  (Open-Meteo) und merkt sich das Ergebnis **15 Minuten**. Gewitter und Niesel zählen als
  `regen`, Nebel als `wolken`. Fehler → `sonne`.
- **Spiel:** holt das Wetter beim Start und alle 15 Minuten. Neben der Uhr steht ☀️ / ☁️ / 🌧️ /
  ❄️.
  - **Regen:** schräge Tropfen über dem Bild, etwas dunkler, Ringe auf Flüssen und Seen.
  - **Schnee:** Flocken und (auch außerhalb der Weihnachtszeit) die dünne Schneeschicht.
  - **Wolken:** langsam ziehende Wolkenschatten, etwas grauer.
  - **Sonne:** wie bisher.
- Nur Aussehen, keine Regeln. Ohne Verbindung: Sonne. Im Menü „Echtes Wetter“ an/aus (an ist
  Standard, wird im Gerät gemerkt). Im Mehrspieler holt jedes Gerät selbst (gleiches Ergebnis).
- Umsetzung im Worker braucht danach ein ausdrückliches „Worker deployen“.

## Tag und Nacht

- **Ein Spieltag dauert ca. 10 Minuten:** Morgen 0,5 Min., Tag 5,5 Min., Dämmerung 1 Min.,
  Nacht 3 Min.
- Die Uhr wird als Sonne bzw. Mond mit Spielzeit angezeigt (z. B. „19:30“).
- **Licht:** Die Dämmerung färbt die Welt orange-blau. Nachts wird es dunkel. Rund um Lagerfeuer
  (groß) und Spielfigur (klein, „Laterne“) bleibt es hell.

### Dunkle Nacht (Feedback `fb_mcemg8v5`)

- Nachts ist es außerhalb von Licht **fast schwarz** (in der Dämmerung wird es allmählich so
  dunkel). Man sieht nur, was beleuchtet ist.
- **Lichtquellen:**
  - die eigene Figur: kleiner Kreis von etwa **2,5 Feldern**;
  - 🔦 **Taschenlampe** (Notfall-Ausrüstung): Kegel von etwa **7 Feldern** in Blickrichtung;
  - 🏮 **Handlaterne**: Kreis um die Figur von etwa **4 Feldern**;
  - **Lagerfeuer** (6 Felder), **aufgestellte Laternen** (3), **Glühwürmchen-Schwärme** (1,5).
- **Handlaterne:** In der Bau-Leiste „🏮 Handlaterne (5 ✨)“ aus 5 Glühwürmchen. Man trägt sie bei
  sich; sie leuchtet **bis zum nächsten Morgen** (dann fliegen die Glühwürmchen davon). Oben in der
  Anzeige steht 🏮, solange sie leuchtet. Wird gespeichert und von allen gesehen.
- **Tiere entdecken** nachts nur im Licht: im eigenen Kreis (2,5 bzw. mit Handlaterne 4), im
  Kegel der Taschenlampe (7), am Feuer (6), an aufgestellten Laternen (3) und an Glühwürmchen
  (1,5).
- **Kälter:** Nachts sinkt die Wärme **1,5-mal so schnell** wie bisher (am Feuer und im Schlaf
  wird es weiter warm).
- **Schlafen** im Zelt erholt die Müdigkeit schnell. Allein läuft die Nacht beim Schlafen
  4-mal so schnell. Mit anderen Spielern läuft die Zeit nur schneller, wenn alle schlafen.

## Mehrspieler: jede Welt ist offen

- **Allein spielen geht immer**, auch ohne Internet bzw. ohne Server.
- **Jede Welt ist automatisch offen:**
  - Sobald man spielt und der Server erreichbar ist, ist die eigene Welt für alle anderen
    sichtbar. Man ist dort **Gastgeber**.
  - Es gibt keinen Knopf „Welt öffnen“ mehr.
  - Oben rechts steht klein „Online · 2“, also die Zahl der Spieler in der Welt.
- **Liste offener Welten im Hauptmenü:**
  - Unter „Offene Welten“ stehen alle laufenden Welten.
  - Jeder Eintrag zeigt den Namen des Gastgebers, z. B. „Mias Welt“, und die Namen aller
    Spieler darin, z. B. „Mia, Ben“ mit „2 / 6“.
  - Die Liste aktualisiert sich alle 5 Sekunden.
  - Volle Welten (6 Spieler) sind sichtbar, aber nicht wählbar. Die eigene Welt erscheint nicht
    in der Liste.
  - Antippen und „Beitreten“ wählen; einen Code muss man nicht mehr eingeben.
- **Hinweis zum Namen:** Unter dem Namensfeld steht „Dein Name ist für alle sichtbar – nimm
  einen Spitznamen.“
- **Gastgeber führt die Welt:**
  - Sein Browser berechnet Zeit, Bäume, Sträucher, Tiere, Zelte und Feuer und schickt den Stand
    an alle.
  - Gäste schicken ihre Bewegungen und Aktionen.
  - Jeder sieht die anderen mit Name und Farbe.
- **Gemeinsam:** Bäume, Beeren und Lagerfeuer gehören allen. Jeder hat sein eigenes Zelt,
  Inventar und eigene Leisten.
- Verlässt der Gastgeber die Welt, sehen die Gäste den Hinweis „Der Gastgeber hat die Welt
  verlassen“ und kommen zurück zum Menü.
- **Verbindung kurz weg** (Feedback `fb_kflrblb3`, z. B. App im Hintergrund, Funkloch):
  - Der Server hält Platz und Raum **2 Minuten** frei. Wer in der Zeit zurückkommt, spielt mit
    derselben Figur weiter – ohne doppelt in der Welt zu stehen.
  - Das Spiel verbindet selbst neu (nach 1, 2, 4, 8 … Sekunden, sofort, wenn die App wieder im
    Vordergrund ist oder das Netz zurückkommt) und zeigt solange „Verbindung weg – verbinde neu …“.
  - Ist der Gastgeber kurz weg, sehen die Gäste „Der Gastgeber ist kurz weg … wir warten.“ und
    spielen weiter. Die Welt verschwindet solange aus der Liste.
  - Jedes Gerät hat einen zufälligen Geräte-Schlüssel. Tritt dasselbe Gerät (z. B. ein zweites
    Fenster) erneut bei, ersetzt die neue Verbindung die alte; das alte Fenster zeigt „Du spielst
    jetzt in einem anderen Fenster weiter.“
  - Wer bewusst geht (Menü), gibt den Platz sofort frei.
- **Gastgeber fragt vor dem Gehen:** Sind Mitspieler da, fragen „Neue Welt“ und „Hauptmenü“ erst:
  „Wenn du gehst, endet die Welt für N Mitspieler. Wirklich verlassen?“ mit „Hierbleiben“ und
  „Ja, verlassen“.
- **Als Gast** ist die eigene Welt solange nicht offen. Im Menü gibt es „Welt verlassen“; danach
  spielt man in der eigenen Welt weiter, und die ist wieder offen.
- **Ohne Server:** Ist kein Server eingerichtet, gibt es keine Liste und keine Online-Anzeige. Ist
  der Server nicht erreichbar, steht in der Liste „Online gerade nicht möglich – spiel einfach
  allein weiter.“ Das Spiel versucht es im Hintergrund alle 30 Sekunden erneut.

## Bedienung auf dem Handy (Feedback `fb_wjm936a5`)

Gilt auf Touch-Geräten bzw. schmalen Bildschirmen (unter 700 Pixel breit). Am Computer bleibt die
Bedienung wie bisher.

- **Aktionsrad rechts unten:**
  - In der Ecke ein **großer runder Knopf** (etwa 84 px) mit dem **Emoji der empfohlenen
    Aktion**: 🪓 hacken, 🫐 pflücken, 🍎 schütteln, 🍄 sammeln, 😴 schlafen, ☀️ aufstehen,
    🔥 nachlegen, 🔍 ansehen, 🎣 angeln, ✨ fangen, 🎁 öffnen; ohne Aktion ✋ (gedimmt).
    Darüber steht klein und einzeilig, was passiert (z. B. „Holz hacken“).
  - Um ihn herum im **Viertelkreis** kleine runde Emoji-Knöpfe (etwa 52 px), nur die gerade
    möglichen, in fester Reihenfolge: 🍽️ Essen, 🔨 Bauen, 🗺️ Karte, 📦 Truhe, 🤝 Geben,
    🚀 Zünden, 💍 Ring, 🍵 Wichtel, 🔦 Lampe. Innen höchstens 4, bei mehr ein zweiter, äußerer Bogen (bis 6).
  - Jeder Knopf behält seinen Namen für Screenreader; **lange drücken** (½ Sekunde) zeigt den
    Namen kurz an.
- **Joystick als Drücker:** Kurz auf den Joystick tippen (unter ¼ Sekunde, ohne zu ziehen) löst
  die empfohlene Aktion aus.
- **Kompakte Anzeige oben links:** schmale Leisten mit Emoji statt Wort (🍗 Hunger, 😴 Müdigkeit,
  💪 Fitness, 🔥 Wärme, 🔦 Akku), Vorräte in einer Zeile, ohne Axt-Symbol; etwa halb so hoch wie
  vorher.
- **Oben rechts:** Uhr und Kompass kleiner, „Menü“ als runder Knopf „☰“.
- **Bau- und Essens-Leiste:** auf dem Handy nur Emoji und Kosten (z. B. „⛺ 8🪵“, „🔥 3🪵“).
- Ziel: deutlich mehr von der Welt zu sehen; Bedienelemente überdecken die Bildmitte nicht.
- **Rad beim Laufen** (Feedback `fb_56qlky57`): Solange die Figur läuft, rutschen die kleinen
  Knöpfe des Aktionsrads mit einer weichen Animation (etwa ¼ Sekunde) näher an den großen Knopf
  und werden kleiner (etwa 70 %). Steht die Figur 1,5 Sekunden still, gehen sie wieder auf. Bedienbar
  bleiben sie auch beim Laufen.
- **Zuverlässiges Tippen** (Fehler): Ein Tipp auf einen Spiel-Knopf (Aktionsrad, Bau- und
  Essens-Leiste, ☰, 🎒) zählt bei Touch, sobald der Finger auf dem Knopf aufsetzt und wieder
  loslässt – auch wenn sich der Knopf dazwischen bewegt und unabhängig davon, ob der Browser
  selbst einen Klick meldet; er löst genau einmal aus. Nach dem Stehenbleiben bleibt das Rad noch **1,5 Sekunden** klein,
  damit man direkt nach dem Laufen trifft; solange ein Finger auf dem Rad liegt, verschiebt es
  sich nicht. **Kein Knopf verdeckt einen anderen** – weder im Stehen noch beim Laufen (dann rückt
  das Rad nur auf etwa 80 % zusammen); die kleinen Knöpfe liegen über dem großen.
- **🎒 Beutel statt Vorratszeile** (Feedback `fb_wxcplk9w`): Oben links steht auf dem Handy statt
  der Vorräte nur ein runder Knopf **🎒**. Antippen klappt die Vorräte auf (alle Sorten mit Zahl),
  nochmal antippen klappt sie wieder zu; das Spiel läuft dabei weiter. Immer sichtbar daneben
  bleiben 🔦 Akku, 🏮 Handlaterne und 🎣 Angel. Am Computer bleibt die Vorratszeile wie bisher.
- **Kein Vergrößern** (Feedback `fb_yor0d0pd`): Schnelles Tippen auf Knöpfe, Rad, Joystick oder
  Spielfläche vergrößert die Seite nie. Alle Bedienelemente des Spiels (außer scrollbaren
  Fenstern) lassen keine Browser-Gesten zu, und die Spielseite erlaubt keinen Zoom über 100 %;
  ist sie doch einmal vergrößert, springt sie beim nächsten Tippen auf 100 % zurück und bleibt
  dort.

#### Startbildschirm scrollt nicht seitlich (Feedback `fb_db4vzetq`, Version 1.32.1)

- Fehler: Auf dem iPhone ließ sich der Startbildschirm seitlich hin- und herschieben.
- Kein Fenster des Spiels (Startbildschirm, Menü, Tierbuch, Karte, Dialoge) und die Seite selbst
  sind **breiter als der Bildschirm**; sie scrollen höchstens nach oben und unten. Lange Namen,
  die Farbauswahl, die Liste „Offene Welten“ und die Tasten-Hilfe brechen um bzw. werden gekürzt.

### Statusringe um den Joystick (Feedback `fb_z528p6cb`)

- Auf dem Handy stehen Hunger, Müdigkeit, Fitness und (nachts bzw. wenn nicht voll) Wärme **als
  Ring um den Joystick** statt als Leisten oben links. Der Ring hat **vier Viertel**: 🍗 Hunger
  oben rechts (grün), 😴 Müdigkeit unten rechts (blau), 💪 Fitness unten links (gelb), 🔥 Wärme
  oben links (orange; ohne Wärme bleibt das Viertel leer). Jedes Viertel ist so weit gefüllt, wie
  der Wert hoch ist (im Uhrzeigersinn), dahinter blass das ganze Viertel.
- Außen an der Mitte jedes Viertels steht klein sein Emoji. Unter 25 % wird das Viertel **rot und
  blinkt**.
- Oben links bleibt auf dem Handy nur die Vorratszeile (und 🎣, wenn man eine Angel hat).
- Am Computer bleiben die Leisten oben links wie bisher.

### Schneebälle (Feedback `fb_60gqt7vi`)

- Nur in der Weihnachtszeit (wenn Schnee liegt). Steht man auf verschneitem Boden (Wiese oder
  Waldboden) und gibt es sonst nichts zu tun, ist die Aktion **„❄️ Schnee nehmen“**: +1 Schneeball,
  höchstens **10** (❄️ mit Zahl in der Anzeige).
- **Werfen:** Knopf „❄️ Werfen“ (Taste **X**), sobald man Schneebälle hat. Der Ball fliegt in
  Blickrichtung etwa **6 Felder** weit (in ½ Sekunde, mit kleinem Bogen und Schatten) und
  zerstiebt am Ende oder an Bäumen, Felsen, Hütte und Ähnlichem in weiße Flocken.
- **Treffer:**
  - Trifft er einen **Mitspieler**, sieht man „❄️ Treffer!“; der Getroffene sieht
    „❄️ <Name> hat dich mit einem Schneeball getroffen!“ und ist 3 Sekunden lang weiß gepudert.
    Kein Schaden, keine Werte ändern sich.
  - Trifft er einen **Schneemann**, fliegt dessen Mütze kurz hoch.
  - **Tiere werden nie getroffen** – der Ball fliegt über sie hinweg.
- Zwischen zwei Würfen liegt mindestens ½ Sekunde. Nach der Weihnachtszeit schmelzen die
  Schneebälle in der Tasche (0). Schneebälle in der Tasche werden gespeichert; fliegende nicht.
  Im Mehrspieler sehen alle die Bälle und Treffer.

### Bau-Vorschau mit Rahmen (Feedback `fb_g9pa1qzd`)

- Solange die Bau-Leiste offen ist, zeigt das Feld vor der Figur eine **Vorschau mit kräftigem
  Rahmen**: **grün**, wenn man dort bauen kann, **rot**, wenn nicht – mit dunkler Außenkante,
  damit sie auf Gras, Sand und Schnee gut zu sehen ist. Innen ist sie nur leicht gefärbt, der
  Rahmen pulsiert sanft. Darüber schwebt ein kleines 🔨.

### Zu teure Sachen sind blasser (Feedback `fb_wq2ldfpl`, Version 1.32)

- In der Bau-Leiste ist jeder Knopf **blasser (halb durchsichtig)**, für den gerade Holz,
  Glühwürmchen oder etwas anderes fehlt (z. B. Zelt mit 5 von 8 Holz). Sobald man genug hat, ist
  er wieder kräftig – die Leiste aktualisiert sich, während sie offen ist.
- Antippen geht weiter und sagt, was fehlt: „Dafür brauchst du noch 3 Holz.“ (bzw. „… noch 2 ✨“).

## Online-Server (WebSocket)

- Ein kleiner **Raum-Server** liegt im Repo unter `services/relay` und wird auf **Cloudflare
  Workers** betrieben (je Raum ein Durable Object).
- **Aufgaben des Servers:**
  - Raum-Codes vergeben (intern, als Kennung der Welt).
  - Nachrichten zwischen Gastgeber und Gästen weiterleiten.
  - Räume schließen, wenn der Gastgeber bewusst geht (`bye`), sonst nach 2 Minuten ohne ihn.
  - **Wiederverbinden:** Der Gastgeber bekommt beim Öffnen einen geheimen Raum-Schlüssel und kommt
    damit über `/host?resume=CODE&token=…` zurück. Gäste melden sich mit `?key=…` an; derselbe
    Schlüssel bekommt dieselbe Spieler-Kennung, eine ältere Verbindung damit wird geschlossen
    (Code 4003). Der Server meldet `host-away`/`host-back` an die Gäste und
    `peer-away`/`peer-back` an den Gastgeber.
  - **Liste offener Welten:**
    - `GET /rooms` liefert Code, Gastgeber-Name, Spieler-Namen und Anzahl.
    - Die Namen meldet der Gastgeber selbst (`meta`-Nachricht), höchstens 12 Zeichen je Name,
      Steuerzeichen werden entfernt.
    - Höchstens 50 Welten, die neuesten zuerst.
    - Eine Welt erscheint erst, wenn ihr Gastgeber den Namen gemeldet hat.
- **Keine Spiellogik** auf dem Server, keine Konten, keine gespeicherten Daten.
- **Grenzen:**
  - max. 6 Verbindungen je Raum,
  - max. 20 Nachrichten pro Sekunde je Verbindung,
  - max. 16 KB je Nachricht.
- Die **Raum-Logik** ist reines TypeScript und testbar. Für lokale Entwicklung und E2E-Tests
  läuft dieselbe Logik als Node-WebSocket-Server.
- **Veröffentlichen** per `wrangler deploy` (Cloudflare-API-Token mit „Workers Scripts: Edit“)
  als Worker `dampf`, erreichbar unter `wss://dampf.dw-a6b.workers.dev`. Die Adresse steht als
  `VITE_RELAY_URL` in `games/waldlager/.env.production` und kommt so in den Vercel-Build. Fehlt
  sie, wird nur allein gespielt.

## Speichern

`localStorage` (`dampf.waldlager.v1`): eigene Welt (Seed, gefällte Bäume, Zelt, Feuer,
Tageszeit), Inventar, Leisten, Name und Farbe. Kaputte oder fehlende Daten führen zu einer
neuen Welt ohne Absturz. Als Gast wird nichts von der fremden Welt gespeichert.

Das **Tierbuch** steht getrennt unter `dampf.waldlager.tierbuch.v1` (Liste entdeckter Arten). Es
wird auch als Gast gespeichert. Kaputte Daten ergeben ein leeres Tierbuch.

## Steuerung

| Aktion                                                      | Tastatur              | Touch                                 |
| ----------------------------------------------------------- | --------------------- | ------------------------------------- |
| Laufen                                                      | W A S D / Pfeiltasten | Joystick links                        |
| Rennen                                                      | Umschalt halten       | Joystick ganz ausgelenkt              |
| Aktion (hacken, pflücken, schlafen, sitzen, Holz nachlegen) | E / Leertaste         | Button „Aktion“ (zeigt, was passiert) |
| Essen                                                       | Q                     | Button „Essen“                        |
| Bauen (Zelt / Feuer)                                        | B                     | Button „Bauen“                        |
| Rakete zünden (nur dunkel, mit Raketen)                     | R                     | Button „🚀 Zünden“                    |
| Wichtelring anstecken / abnehmen (mit Ring)                 | I                     | Button „💍 Ring“                      |
| Mit dem Hügel-Wichtel reden (an der Höhle)                  | H                     | Button „🍵 Wichtel“                   |
| Taschenlampe an / aus                                       | L                     | Button „🔦“                           |
| Schneeball werfen (Weihnachtszeit, mit Schneebällen)        | X                     | Button „❄️ Werfen“                    |
| Menü                                                        | Esc                   | Button „Menü“                         |

Alle Bedienelemente liegen im sicheren Bereich (MANIFEST-AK-08). Bei Fokusverlust pausiert das
Spiel. Allein hält dabei auch die Zeit an. Mit anderen läuft die Welt weiter, und die eigene
Figur steht.

## Technik

- **Engine:** Phaser 4 und Vite, isometrische Darstellung im Pixel-Stil.
- **Logik als reines TypeScript, testbar:**
  - Weltgenerator, Kollision und Erreichbarkeit,
  - Leisten, Tätigkeiten und Bauen,
  - Tag und Nacht,
  - Tiere (nur Wandern und Fliehen),
  - Speichern,
  - Netzwerk-Protokoll.
- **Netzwerk:** JSON-Nachrichten mit Versionsnummer. Der Gastgeber schickt etwa 10 Zustands-
  Updates pro Sekunde. Gäste schicken ihre Position etwa 10-mal pro Sekunde und Aktionen sofort.

## Akzeptanzkriterien

- **WL-AK-01** Welt:
  - Gleicher Seed ergibt die gleiche Welt, und sie ist 256 × 256 Felder groß.
  - Es ist eine Insel: Alle Randfelder in 12 Feldern Breite sind Meer, und mindestens 35 % der
    Karte sind Land.
  - Es gibt Strand, Wiese, Wald, 3–5 Flüsse, Hügel und Berge.
  - Es gibt keine fertigen Brücken; nur 3–6 steinige Furten (WL-AK-50).
  - Zählt man Flussfelder als überbrückbar, hängen alle begehbaren Felder zusammen.
  - Das Erzeugen dauert höchstens 3 Sekunden.
- **WL-AK-02** Kollision: Wasser (außer gebauten Brücken), Berge, Bäume und Zelte sind nicht
  begehbar.
  Man gleitet an Hindernissen entlang.
- **WL-AK-03** Leisten: Hunger, Müdigkeit und Fitness sinken und steigen wie in der Tabelle und
  bleiben zwischen 0 und 100.
- **WL-AK-04** Kein Sterben: Hunger 0 macht langsam. Müdigkeit 0 lässt einschlafen, man wacht am
  Zelt bzw. Landeplatz mit 50 % auf, und das Inventar bleibt. Fitness 0 sperrt Rennen und Hacken
  bis 20 %.
- **WL-AK-05** Holz: Ein Baum gibt 3 Holz, wird zum Stumpf und wächst nach einem Spieltag nach.
  Das Inventar hat maximal 30 Holz.
- **WL-AK-06** Beeren: Ein Strauch gibt 4 Beeren und füllt sich nach einem halben Spieltag wieder.
  Essen gibt Hunger +12 %.
- **WL-AK-07** Bauen: Das Zelt kostet 8 Holz, das Feuer 3 Holz. Gebaut wird nur auf freien, ebenen
  Feldern. Ein neues Zelt ersetzt das alte. Das Feuer brennt 3 Min., nachgelegtes Holz gibt
  +2 Min.
- **WL-AK-08** Tag und Nacht: Ein Zyklus dauert 10 Min. mit den Phasen Morgen, Tag, Dämmerung und
  Nacht. Nachts ist es um Feuer und Figur heller als sonst. Schlafen allein lässt die Nacht
  4-mal so schnell laufen.
- **WL-AK-09** Tiere wandern nur auf begehbaren Feldern und fliehen vor Spielern. Es gibt keine Aktion, die ein Tier verletzt oder entfernt.
- **WL-AK-10** Speichern: Welt, Inventar und Leisten überstehen Neuladen. Kaputte Daten führen zu
  einer neuen Welt ohne Absturz.
- **WL-AK-11** Raum-Server-Logik:
  - Ein Raum-Code ist eindeutig, es gibt höchstens 6 Spieler, und Nachrichten werden zwischen
    Gastgeber und Gästen weitergeleitet.
  - Die Grenzen für Rate und Größe werden durchgesetzt. Geht der Gastgeber, wird der Raum
    geschlossen.
  - Die Liste offener Welten enthält nur Räume mit gemeldetem Namen und zeigt Gastgeber,
    Spieler-Namen und Anzahl. Namen werden gekürzt und bereinigt. Geschlossene Räume
    verschwinden aus der Liste.
- **WL-AK-12** Protokoll: Nachrichten mit falscher Version oder ungültigem Inhalt werden
  ignoriert, ohne Absturz.
- **WL-AK-13** (E2E Desktop) Name und Farbe wählen, Holz hacken, Feuer und Zelt bauen, Beeren
  pflücken und essen. Die Leisten ändern sich, und Test-Hilfen spulen die Zeit bis zur Nacht vor.
- **WL-AK-14** (E2E Mobile 375×667) Joystick, „Aktion“, „Essen“, „Bauen“ und „Menü“ sind sichtbar
  und bedienbar. Der Joystick bewegt die Figur.
- **WL-AK-15** (E2E, lokaler Raum-Server) Zwei Browser:
  - Browser A spielt, und seine Welt ist ohne weiteres Zutun offen.
  - Browser B sieht im Hauptmenü unter „Offene Welten“ den Eintrag mit A's Namen und Spielern
    und tritt per Antippen bei.
  - Danach zeigt die Liste beide Namen, beide sehen sich, und ein gefällter Baum ist bei beiden
    ein Stumpf.
  - Verlässt der Gastgeber die Welt, sieht der Gast den Hinweis, und die Welt verschwindet aus
    der Liste.
- **WL-AK-16** Ohne `VITE_RELAY_URL` gibt es keine Liste offener Welten und keine
  Online-Anzeige. Allein spielen geht vollständig.
- **WL-AK-17** Fokusverlust pausiert: Allein hält die Zeit an, online bleibt die eigene Figur
  stehen.

- **WL-AK-18** Katalog: mindestens 30 Arten plus Einhorn (darunter der Hai). Jede Art hat Name, Lebensraum,
  Tageszeit, Seltenheit und einen Satz, und es gibt eine per Code gezeichnete Grafik.
- **WL-AK-19** Tiere in der Welt:
  - Jede Art außer dem Einhorn kommt mindestens einmal vor.
  - Wassertiere sind höchstens 3 Felder vom Wasser entfernt, Hügeltiere stehen auf Höhe ≥ 2.
  - Nachtaktive Tiere sind tagsüber versteckt.
  - Tiere stehen nur auf begehbaren Feldern.
- **WL-AK-20** Einhorn:
  - Pro Spieltag kommt es mit 15 % Chance, gleicher Seed ergibt den gleichen Verlauf.
  - Es gibt höchstens eins, es erscheint weit weg von Spielern und verschwindet am Tagesende.
  - Über viele Tage liegt der Anteil der Tage mit Einhorn ungefähr bei 15 %.
- **WL-AK-21** Entdecken:
  - Ein Tier im Sichtradius (Tag 5, Nacht 3 oder im Feuerschein) wird einmal eingetragen und
    löst genau eine Meldung „Neu entdeckt: …“ aus.
  - Versteckte Tiere zählen nicht.
  - Das Tierbuch übersteht Neuladen und „Neue Welt“, kaputte Daten ergeben ein leeres Tierbuch.
- **WL-AK-22** (E2E) In die Nähe eines Tieres gehen ergibt die Meldung „Neu entdeckt: …“. Das
  Tierbuch zeigt dann „1 / 34 entdeckt“ (bzw. die passende Zahl) mit Name und Satz; unentdeckte
  Arten zeigen „???“. Nach Neuladen ist der Eintrag noch da. Auf Mobile ist das Tierbuch
  bedienbar.

- **WL-AK-23** Fallschirm:
  - Jede Spielerin und jeder Spieler, auch ein Gast, landet auf einem eigenen, zufälligen,
    freien Landfeld mit mindestens 60 Feldern Abstand zum Flugzeug und Beeren in höchstens
    6 Feldern.
  - Die Landung dauert etwa 3 Sekunden mit sichtbarem Schirm; währenddessen kann man nicht
    laufen.
- **WL-AK-24** Flugzeug:
  - Es gibt genau ein Wrack auf ebenem Land; es ist erreichbar, und seine Felder sind nicht
    begehbar.
  - Wer bis auf 2 Felder herankommt, erhält das Funkgerät mit genau einer Meldung.
  - Das Funkgerät gilt pro Welt und übersteht Neuladen.
- **WL-AK-25** Funk:
  - Ohne Funkgerät gibt es keinen Funk-Button.
  - Mit Funkgerät zeigt „🗺️ Karte“ (Taste F) alle Spieler der Welt mit Namen und Koordinaten (X/Y
    0–255) und eine Inselkarte mit Punkten für die Spieler und das Flugzeug.
- **WL-AK-26** Hai:
  - Haie sind nur im Meer, verlassen es nie, und es gibt höchstens zwei.
  - Die Flosse ist zeitweise abgetaucht und dann weder sichtbar noch entdeckbar.
  - Der Hai steht im Tierbuch.
- **WL-AK-44** Kompass und Karte: Die Richtung auf dem Bildschirm wird richtig berechnet (Norden
  0°, Osten 90°, Süden 180°, Westen 270°); Kartenpunkte liegen wie im Spielbild gedreht
  (Inselmitte in der Kartenmitte, Norden oben).
- **WL-AK-59** Wrack-Nadel: 4 s nach der Landung sichtbar (letzte Sekunde ausblendend), danach
  weg; zeigt die Richtung zum Wrack (Vitest + E2E).
- **WL-AK-45** (E2E) Der Kompass ist sichtbar (N), ohne Funkgerät ohne Hütten-Nadel; mit
  Funkgerät zeigt die Nadel zur Hütte (Winkel passt), und die Funk-Karte zeigt die Hütte.
- **WL-AK-46** Schneise: 30–40 Felder lang, beginnt am Wrack, zeigt (±30°) in die Richtung der
  Trümmerspur; Bäume darin sind umgeknickt (begehbar, keine Aktion „Holz hacken“, keine Äpfel),
  ihre Felder angesengt; immer gleich je Seed; Zahl und Lage aller Bäume unverändert.
- **WL-AK-47** (E2E) Am Wrack steigt Rauch auf (Rauch-Teilchen sichtbar); ein Feld mit
  umgeknicktem Baum ist begehbar.
- **WL-AK-51** Aussehen: Bäume haben vier Arten (jede mindestens 3 %), im Wald mehr als die
  Hälfte Nadelbäume, Apfelbäume sind Laubbäume, je Feld immer gleich; Felsgipfel gibt es in drei
  Höhen.
- **WL-AK-48** Frieren (Feedback `fb_gt0srcqv`): In Dämmerung und Nacht sinkt draußen die
  **Wärme** (voll → leer in ca. 2,5 Min.), am Feuer steigt sie schnell, beim Schlafen langsam,
  tagsüber erholt sie sich. Unter 30 % friert man: Fitness sinkt zusätzlich 4 %/s, und es kommt
  einmal die Meldung „🥶 Dir ist kalt – mach ein Feuer oder geh ins Zelt!“. Die Leiste „Wärme“
  erscheint in Dämmerung und Nacht und solange sie nicht voll ist. Gehen kostet leicht Fitness
  (0,5 %/s); erholen nur im Stehen, Sitzen und Schlafen (Feedback `fb_n5p5gxk2`).
- **WL-AK-49** Einhorn wiehern (Feedback `fb_7rnu4uip`): Gibt es ein Einhorn und ist es weiter als
  12 Felder weg, kommt im Mittel alle 2 Minuten „🦄 Du hörst ein Einhorn wiehern – irgendwo im
  Nordosten!“ mit der richtigen Himmelsrichtung (8 Richtungen, Norden oben).
- **WL-AK-50** Strandkrabben und Furten: Die Strandkrabbe (Feedback `fb_6hh2w8h7`) lebt nur auf
  Sand am Meer und steht im Tierbuch; jede Insel hat 3–6 steinige Furten über Flüsse (höchstens
  4 Felder breit, begehbar, mit Trittsteinen gezeichnet).
- **WL-AK-52** Seen und Fische (Feedback `fb_ch2wfaa6`): Jede Insel hat 3–6 Seen mit 12–60
  Feldern, keiner grenzt an Meer (auch nicht diagonal, 2 Felder Abstand), auf Seefeldern stehen
  keine Bäume, Sträucher, Trümmer, Hütte, Flugzeug oder Absturz-Schneise; Zahl und Lage aller Bäume bleiben gleich;
  Seen sind nicht begehbar und nicht überbrückbar; es bleibt alles erreichbar wie vorher (WL-AK-01).
  Fischstellen liegen nur auf Fluss- oder Seefeldern, jeder See hat 1–2, und alles ist je Seed
  gleich. Ein alter Spielstand mit der Figur auf einem Seefeld setzt sie auf ein freies Feld.
- **WL-AK-53** (E2E) An einem See sind Wasserringe zu sehen; das Seefeld ist nicht begehbar.
- **WL-AK-54** Werkzeuge und Angel (Feedback `fb_ch2wfaa6`): Eine Angel kostet 5 Holz, eine
  zweite geht nicht („Du hast schon eine Angel.“). Mit Angel an einer Fischstelle ergibt „Angeln“
  einen Fisch (max. 20); die Stelle ruht dann einen halben Spieltag. Ohne Angel oder an einer
  ruhenden Stelle gibt es kein „Angeln“. Fisch essen gibt +30 % Hunger. Angel, Fische und ruhende
  Stellen überstehen Neuladen und gehen im Mehrspieler an die Gäste.
- **WL-AK-55** (E2E) Angel bauen (Werkzeug-Zeile zeigt 🎣), an einer Fischstelle angeln, den Fisch
  in der Essen-Auswahl essen.
- **WL-AK-27** (E2E) Neue Welt:
  - Fallschirm-Landung, danach laufen.
  - Mit Test-Hilfe zum Flugzeug: Meldung und Funk-Button erscheinen.
  - Der Funk zeigt den eigenen Namen mit Koordinaten und die Karte.
  - Auf Mobile ist „🗺️ Karte“ sichtbar und bedienbar.

- **WL-AK-28** Brücke bauen:
  - Ein Brückenfeld kostet 3 Holz und geht nur auf ein Flussfeld vor der Figur, nicht auf Meer
    oder Land.
  - Danach ist das Feld begehbar; mit 2–3 Stücken kommt man über einen Fluss.
  - Brücken übersteht Neuladen, und im Mehrspieler sehen alle sie.
  - Am Landeplatz stehen mindestens 10 Bäume im Umkreis von 15 Feldern.
- **WL-AK-29** Trümmer:
  - Es gibt 15–25 Trümmerteile auf begehbarem Land (nie auf einem Beerenstrauch), 10–90 Felder
    vom Wrack entfernt.
  - „Trümmer ansehen“ zeigt die richtige Himmelsrichtung (8 Richtungen, Norden = oben) und die
    passende Entfernungsstufe.
- **WL-AK-30** (E2E) An einen Fluss gehen und Holz sammeln, zwei bis drei Brückenstücke bauen
  (Taste B, 3), über den Fluss laufen. Ein Trümmerteil ansehen ergibt einen Hinweis mit
  Himmelsrichtung.
- **WL-AK-31** Eigene Farbe:
  - Gültig sind genau Farben im Format `#rrggbb`; Gäste mit anderer Farbe (z. B. `red`,
    `url(…)`) werden abgewiesen, auch in Snapshots.
  - Ein Spielstand mit eigener Farbe lädt mit dieser Farbe; ungültige Farbe ergibt die erste
    Jacken-Farbe.
- **WL-AK-32** (E2E) Im Startbildschirm über „Eigene Farbe“ eine Farbe wählen und spielen: Die
  Figur hat diese Farbe, nach Neuladen auch.
- **WL-AK-33** (E2E) Tierbuch-Suche: Mit einem entdeckten Tier zeigt „Tier suchen“ mit Teil des
  Namens nur dieses Tier, unentdeckte („???“) sind ausgeblendet; ein unpassender Text zeigt
  „Kein entdecktes Tier heißt so.“; leeres Feld zeigt wieder alle Arten. Tippen im Suchfeld löst
  keine Spieltasten aus. Auf Mobile bedienbar.

- **WL-AK-34** Schwäche: Tempo 100 % ab 25 % Fitness, 80 % darunter, 60 % unter 10 % Fitness
  oder bei Hunger 0 (nicht multipliziert). Bei Hunger unter 25 % kosten Rennen und Hacken doppelt
  so viel Fitness und Erholung ist halb so schnell; sonst unverändert.
- **WL-AK-35** Aktivität: Tagaktive sind morgens, tagsüber und in der Dämmerung aktiv,
  nachtaktive in Dämmerung und Nacht; der Hai ist aktiv, wenn seine Flosse zu sehen ist.
- **WL-AK-36** (E2E) Tierbuch zeigt tagsüber bei einem tagaktiven Tier „🟢 Jetzt unterwegs“ und
  bei einem nachtaktiven „💤 Schläft gerade“, nachts umgekehrt.

- **WL-AK-37** Regenbogenspur: Läuft das Einhorn auf ein Feld, bekommt es eine Spur bis
  „jetzt + 600 s“. Abgelaufene Spuren verschwinden, es gibt höchstens 300 (die ältesten gehen
  zuerst). Andere Tiere hinterlassen keine Spur. Gäste bekommen die Spur im Schnappschuss
  (rund um sich), ungültige Spurdaten werden abgewiesen. Nach dem Laden ist keine Spur da.
- **WL-AK-38** Fitness hält doppelt so lange: Rennen leert volle Fitness in ca. 30 s, ein
  Axthieb kostet 2,5 % (bei Hunger unter 25 % weiterhin doppelt).

- **WL-AK-39** Hütte: Jede Insel (viele Seeds) hat genau eine Hütte auf begehbarem Land, ≥ 40
  Felder vom Mittelpunkt, ≥ 15 vom Flugzeug, erreichbar; das Feld ist nicht begehbar. „Kiste
  öffnen“ gibt 2 Dosen, danach ist die Kiste leer und nach einem Spieltag wieder voll; bei leerer
  Kiste kommt „In der Hütte schlafen“. Die Meldung beim ersten Herankommen kommt genau einmal.
- **WL-AK-40** Apfelbäume: etwa 10 % der Bäume (5–15 %), immer gleich je Seed. „Äpfel schütteln“
  gibt 2 Äpfel, dann kommt „Holz hacken“; nach einem halben Spieltag hängen wieder Äpfel dran.
- **WL-AK-41** Pilze: Eine neue Welt hat Pilze nur auf freien Waldfeldern; „Pilz sammeln“ gibt
  einen Pilz, nach einem halben Spieltag gibt es wieder gleich viele.
- **WL-AK-42** Essen: Pilz +8 %, Beere +12 %, Apfel +20 %, Dose +35 % Hunger (max. 100); jede
  Sorte höchstens 20 im Inventar; Essen ohne Vorrat ändert nichts. Speichern/Laden und
  Mehrspieler-Schnappschüsse übertragen Vorräte, Truhen, Äpfel und Pilze; ungültige Werte werden
  abgewiesen.
- **WL-AK-43** (E2E) Zur Hütte gehen → Meldung, „📦 Truhe“ → zwei Dosen nehmen → 🥫 2; einen Apfelbaum schütteln →
  🍎 2; „Essen“ zeigt die Auswahl-Leiste, Apfel essen erhöht den Hunger-Wert; auch auf Mobile.

- **WL-AK-56** Truhen (Feedback `fb_7fx13soz`): Hütten-Truhe für alle mit 40 Plätzen, Zelt-Truhe
  mit 10 Plätzen; hineinlegen nur, was man hat und solange Platz ist; herausnehmen darf jeder, nur
  bis zur Taschengrenze; ohne Truhe in Reichweite passiert nichts; leere Dosen kommen nach einem
  Spieltag (2) nach; Truhen überstehen Neuladen (eigene Zelt-Truhe) und gehen an die Gäste; ältere
  Spielstände übernehmen die Dosen der alten Kiste.
- **WL-AK-57** Essen geben (Feedback `fb_dd6yud2j`): nur an einen wachen Mitspieler in höchstens
  2 Feldern; ein Stück wandert, beide bekommen eine Meldung; nichts dabei, Taschen des anderen
  voll oder niemand da → nichts ändert sich.
- **WL-AK-58** (E2E) An der Hütte „📦 Truhe“ öffnen, Holz hineinlegen und wieder nehmen; zwei
  Browser: Gastgeber gibt dem Gast eine Beere, der Gast bekommt sie und sieht die Meldung.

- **WL-AK-60** Wiederverbinden (Feedback `fb_kflrblb3`): Raum-Server hält Gast und Gastgeber
  2 Minuten frei; Gast mit gleichem Schlüssel bekommt dieselbe Kennung, die alte Verbindung wird
  ersetzt; Gastgeber kommt nur mit dem richtigen Raum-Schlüssel zurück; nach Ablauf wird
  aufgeräumt; `bye` gibt sofort frei. (E2E) Reißt die Verbindung des Gastes ab, ist er danach mit
  derselben Kennung wieder da und es sind weiter 2 Spieler; reißt die des Gastgebers ab, sieht der
  Gast „Der Gastgeber ist kurz weg“ und danach geht es in derselben Welt weiter.
- **WL-AK-61** (E2E) Gastgeber mit Mitspieler: „Hauptmenü“ fragt erst nach; „Hierbleiben“ führt
  zurück ins Menü, „Ja, verlassen“ beendet die Welt und der Gast sieht sofort „Der Gastgeber hat
  die Welt verlassen“.

- **WL-AK-62** (E2E) Umbenennung (Feedback `fb_544ew28d`): Startbildschirm und Tab-Titel heißen
  „Die Gestrandeten“, die Adresse bleibt `/games/waldlager/`; der Speicher-Schlüssel ändert sich
  nicht (alte Spielstände bleiben).

- **WL-AK-63** (Vitest) Schafherden (Feedback `fb_8p7mu8rb`): Für mehrere Seeds gibt es auf einer
  256er-Insel 2 Herden mit je 7–13 Schafen, jede auf Wiese, mindestens 15 Felder von der Inselmitte,
  alle Schafe höchstens 3 Felder von der Herdenmitte. Nach 5 Spieltagen Simulation ohne Spieler
  ist jedes Schaf höchstens 6 Felder von seiner Herdenmitte entfernt, die Herdenmitte liegt auf
  Wiese und hat sich bewegt; gleicher Seed ergibt dieselben Herden. (E2E) Das
  Tierbuch zählt 34 Arten; ein Schaf ist nahe einer Herde zu entdecken.
- **WL-AK-64** (Vitest) Hügelhöhle (Feedback `fb_vjbrzb1v`): Für mehrere Seeds gibt es genau eine
  Höhle auf Höhe ≥ 2, auf Wiese oder Waldboden, mit den Mindestabständen, nicht begehbar, mit
  einem erreichbaren freien Nachbarfeld. „Gefunden“ kommt genau einmal je Figur und wird gespeichert. (E2E) Teleport neben
  die Höhle → Meldung „🍵 Du hast die versteckte Hügelhöhle gefunden!“ und Sprechblase
  „Guten Tag!“; die Funk-Karte zeigt sie nicht.
- **WL-AK-65** (Vitest) Feuerwerkskiste: Eine neue Welt hat 99 Raketen in der Hütte; Nehmen geht
  nur an der Hütte, einzeln und zu fünft, bis 10 in der Tasche; Zurücklegen geht; leer bleibt leer
  (auch nach mehreren Spieltagen); die 40 Truhen-Plätze bleiben frei. Kiste und Taschen-Raketen
  überstehen Speichern/Laden und gehen im Schnappschuss an Gäste; ungültige Werte → 0.
- **WL-AK-66** (Vitest) Zünden: tagsüber und am Morgen abgelehnt (Rakete bleibt), in Dämmerung
  und Nacht klappt es (eine Rakete weniger, ein Feuerwerk mit Stil und Ort); schlafend, landend
  oder ohne Rakete passiert nichts; innerhalb von 2 Sekunden kein zweites; höchstens 6
  gleichzeitig. Jeder der 8 Stile erzeugt 60–140 Partikel, die Formen sind verschieden
  (z. B. Stern hat 5 äußere Spitzen, Vogel ist links-rechts-symmetrisch, Ring hat alle Partikel
  etwa gleich weit von der Mitte), und mit vielen Raketen kommen alle 8 Stile vor.
- **WL-AK-67** (E2E Desktop + Mobile) Nachts an der Hütte „Nehmen: 🚀“ → 🚀 1 in der Anzeige →
  „🚀 Zünden“ → ein Feuerwerk ist zu sehen (Test-Hook zählt Partikel > 0), die Kiste zeigt 98;
  tagsüber zeigt „🚀 Zünden“ den Hinweis und zündet nichts.
- **WL-AK-68** (Vitest) Wichtelring: An der Höhle bekommt eine Figur ohne Ring genau einmal einen
  (auch wenn sie die Höhle schon kannte). Mit Ring an fliehen Tiere nicht vor ihr (ohne Ring schon),
  Entdecken klappt weiter. Nach 60 Sekunden Tragen geht der Ring mit Meldung ab; 5 Minuten lang
  lässt er sich nicht anstecken (Meldung mit Restzeit), danach wieder mit voller Minute.
  Abnehmen nach 20 Sekunden lässt 40 Sekunden übrig; nach 5 Minuten ohne Ring ist es wieder eine
  volle Minute. Schlafen nimmt den Ring ab. Ring, Zeit und Wartezeit überstehen Speichern/Laden
  (Ring steckt danach nicht); der Schnappschuss zeigt Gästen, wer den Ring trägt.
- **WL-AK-69** (E2E Desktop + Mobile) Zur Höhle → Meldung „💍 Der Hügel-Wichtel schenkt dir einen
  Wichtelring! …“ → Knopf „💍 Ring“ erscheint; antippen → Ring steckt, die Figur ist durchsichtig
  (Test-Hook) und der Knopf zeigt die Restzeit; nochmal antippen → Ring ist ab.
- **WL-AK-70** (Vitest) Wichtel-Aufträge: An der Höhle gibt es einen Wunsch aus der Liste; ohne
  genug Sachen geht „Schenken“ nicht; mit genug werden genau die Sachen abgezogen und es gibt Tee
  (erster Wunsch 2, danach 1, höchstens 3 in der Tasche); am selben Spieltag gibt es keinen neuen
  Wunsch, am nächsten schon (ein anderer als der letzte). Tee trinken: Wärme +40, Müdigkeit +15,
  Hunger +5 (höchstens voll). Wunsch, Tee und Tag überstehen Speichern/Laden und Schnappschuss.
- **WL-AK-71** (Vitest) Glühwürmchen: Auf einer 256er-Insel gibt es 30–50 Schwärme im Wald, gleich
  je Seed; tagsüber unsichtbar und nicht fangbar; nachts fängt die Aktion eins (Schwarm −1, Tasche
  +1, höchstens 10); leer bleibt er bis zur nächsten Nacht; am Morgen ist die Tasche leer (mit
  Meldung). Laterne: braucht 1 Holz + 5 Glühwürmchen, steht auf einem freien Feld, blockiert es,
  höchstens 5 je Figur (die älteste geht), wird gespeichert und an Gäste geschickt.
- **WL-AK-72** (E2E Desktop + Mobile) An der Höhle „🍵 Wichtel“ → Fenster mit Wunsch; Sachen
  geben (Test-Hook) → „Schenken“ → 🍵 2 in der Anzeige; „Essen“ → „🍵 Tee“ → 🍵 1.
- **WL-AK-73** (E2E Desktop + Mobile) Nachts neben einem Schwarm: Aktion „Glühwürmchen fangen“ →
  ✨ 1; mit 5 Glühwürmchen und Holz „Bauen“ → „🏮 Laterne“ → eine Laterne steht (Test-Hook) und
  ✨ ist weg.
- **WL-AK-74** (Vitest) Weihnachtszeit: 1. Advent 2025 = 30.11., 2026 = 29.11., 2027 = 28.11.;
  am Tag davor nicht, am 1. Advent, am 24.12. und am 30.12. ja, am 31.12. nicht.
- **WL-AK-75** (Vitest) Weihnachtsbäume: Für mehrere Seeds je 24 Bäume auf Wiese/Waldboden, frei,
  mindestens 15 Felder auseinander, 8 von der Mitte, erreichbar, nicht begehbar; gleich bei
  gleichem Seed und Jahr, anders in einem anderen Jahr. „Holz hacken“ gibt es an ihnen nicht.
  „Geschenke öffnen“ gibt 1–2 Süßigkeiten und zählt +1; danach ist der Baum für alle leer (auch
  für eine zweite Figur). Meldung nennt „von 24“. Die Karten-Liste der offenen Bäume gibt es erst
  ab 5 gefundenen. Süßigkeit essen: Hunger +10, Fitness +10. Geöffnete Bäume, Zähler und
  Süßigkeiten überstehen Speichern/Laden und Schnappschuss; im neuen Jahr sind alle Bäume wieder
  voll und der Zähler 0, die Süßigkeiten bleiben. Außerhalb der Zeit gibt es keine Bäume.
- **WL-AK-76** (Vitest) Schneemann und Spuren: Schneemann nur in der Weihnachtszeit, kostet
  1 Holz, steht auf freiem Feld, blockiert es, höchstens 3 je Figur, gespeichert und an Gäste;
  außerhalb der Zeit verschwinden sie. Spuren: alle ~0,7 Felder ein Abdruck, nach 60 Sekunden
  weg, höchstens 400, keine für Vögel/Fledermäuse/Schmetterlinge/Hai.
- **WL-AK-77** (E2E Desktop + Mobile) Mit `datum=2026-12-05`: neben einen Weihnachtsbaum →
  Aktion „🎁 Geschenke öffnen“ → Meldung mit „1 von 24“ und 🍬 in der Anzeige; „Bauen“ →
  „⛄ Schneemann“ → ein Schneemann steht (Test-Hook); Schnee ist an (Test-Hook). Mit
  `datum=2026-11-01`: keine Bäume, kein Schnee, kein „⛄ Schneemann“ in der Bau-Leiste.
- **WL-AK-78** (E2E Mobile) Handy-Bedienung (`fb_wjm936a5`): Rechts unten ein runder Aktionsknopf
  mit Emoji (z. B. 🪓 neben einem Baum) und darüber der Aktionstext; die kleinen Knöpfe sind rund
  und liegen im Viertelkreis um ihn (alle innerhalb von 230 × 230 px in der Ecke); kurzes Tippen
  auf den Joystick hackt (Holz steigt), Ziehen tut es nicht; die Anzeige oben links ist höchstens
  110 px hoch; „☰“ öffnet das Menü. (E2E Desktop) Die Bedienung am Computer ist unverändert.
- **WL-AK-79** (Vitest + E2E) Notfall-Ausrüstung (`fb_iuvke1tn`): Nach der ersten Landung erscheint
  die Ausrüstungs-Karte, beim zweiten Mal nicht; im Menü wieder abrufbar. Lampe an: Akku sinkt in
  90 s von 100 auf 0, dann aus mit Meldung; tagsüber lädt er von 0 auf 100 in 2 Minuten; nachts am
  brennenden Feuer mit Lampe aus in 5 Minuten, ohne Feuer gar nicht. Akku übersteht
  Speichern/Laden, Lampe ist danach aus; Gäste sehen die Lampe an.
- **WL-AK-86** (Vitest) Dunkle Nacht (`fb_mcemg8v5`): Nachts wird ein Tier in 3 Feldern Abstand
  ohne Licht nicht entdeckt, in 2 schon; mit Handlaterne in 3,5; im Taschenlampen-Kegel in 6,5
  (daneben nicht); am Feuer, an Laternen und Glühwürmchen wie beschrieben. Handlaterne kostet 5
  Glühwürmchen, leuchtet bis zum Morgen und übersteht Speichern/Laden. Nachts sinkt die Wärme
  1,5-mal so schnell. (E2E) Nachts mit 5 Glühwürmchen „🏮 Handlaterne“ bauen → 🏮 in der Anzeige;
  Taschenlampe an → Kegel sichtbar (Test-Hook).
- **WL-AK-87** (Vitest) Holz (`fb_st7f83c3`): Ein Baum fällt nach 4 Schlägen immer; genau jeder
  dritte gefällte Baum gibt 1 Holz (Folge 0, 0, 1, 0, 0, 1 …), die Meldung nennt, wie viele
  Bäume noch fehlen; der Zähler übersteht Speichern/Laden.
- **WL-AK-91** (Vitest) Kokosnüsse: Neben einer Palme mit Kokosnuss ist die Aktion „🥥 Kokosnuss
  schütteln“ (+1, höchstens 20); danach „Holz hacken“, nach einem halben Spieltag wieder eine
  Kokosnuss. Essen gibt Hunger +25. Kokosnüsse gehen in Truhen, an Mitspieler, in den Spielstand
  und an Gäste. (E2E) Neben eine Palme → „Kokosnuss schütteln“ → 🥥 1.
- **WL-AK-92** (Vitest) Duft-Hinweis (`fb_y877rdi6`): Weit weg und tagsüber kommt über längere Zeit
  die Meldung mit der richtigen Himmelsrichtung (etwa alle 2 Minuten); nachts, näher als 15 Felder
  oder nach dem Fund nie. Die Meldung ist leise und überdeckt keine andere sichtbare Meldung.
- **WL-AK-88** (E2E Mobile) Rad beim Laufen (`fb_56qlky57`): Während der Joystick die Figur bewegt,
  sind die kleinen Knöpfe kleiner und näher am großen Knopf; nach dem Loslassen (1,5 s) wieder
  normal.
- **WL-AK-90** (E2E Mobile) Zuverlässiges Tippen: Joystick ziehen, loslassen und sofort auf
  „Bauen“ tippen öffnet die Bau-Leiste – sechsmal hintereinander; ein Tipp, bei dem das Rad
  dazwischen aufgeht, zählt genau einmal (Essen-Leiste geht auf, nicht wieder zu).
  Auf iPhone 13 und iPhone SE ist jeder sichtbare Knopf im Stehen und beim Laufen an seiner Mitte
  und vier inneren Punkten selbst antippbar (nichts liegt darüber). Fenster und der
  Startbildschirm liegen über den Rad-Knöpfen: Auf dem Startbildschirm und auf der Karte ist kein Rad-Knopf
  sichtbar antippbar (Fehlerbericht im Chat).
- **WL-AK-89** (E2E Mobile) Beutel (`fb_wxcplk9w`): Oben links ist ein 🎒-Knopf, die Vorräte sind
  zugeklappt, 🔦 Akku ist sichtbar; Antippen → Vorräte (z. B. 🪵) sichtbar; nochmal → zu.
  (E2E Desktop) Vorratszeile wie bisher, kein Beutel.
- **WL-AK-80** (Vitest) Landschaft (`fb_c8f9a72x`): Für mehrere Seeds höchstens 8 Wasserfälle an
  steilen Hängen neben Fluss oder See; Palmen nur auf Sand nahe am Meer und hackbar; genau ein Steinkreis
  (8 Steine, Mitte frei) und genau eine Burgruine (auf Hügel, mit erreichbarer Schatztruhe mit
  3 🥫 und 5 🚀), mit den Mindestabständen; alle bisherigen Bäume, Hütte, Höhle und Seen bleiben
  gleich. Erste Besuche geben je einmal die Meldung. (E2E) Teleport zur Burg → Meldung und
  „📦 Truhe“ zeigt die Schatztruhe.
- **WL-AK-81** (Vitest) Echtes Wetter (`fb_adja9ttr`): `/weather` übersetzt Wettercodes richtig
  (Sonne, Wolken inkl. Nebel, Regen inkl. Niesel/Gewitter, Schnee), merkt sich das Ergebnis
  15 Minuten, liefert bei Fehlern `sonne` und braucht kein Token. (E2E, Antwort gestellt) Mit
  „regen“ zeigt das Spiel 🌧️ und Tropfen (Test-Hook), mit „schnee“ ❄️ und Schnee; im Menü
  ausgeschaltet → ☀️.
- **WL-AK-82** (E2E Mobile) Kein Vergrößern (`fb_yor0d0pd`): Die Knöpfe im Aktionsrad, der Joystick
  und die Bau-Leiste haben `touch-action: none`; die Viewport-Angabe der Spielseite enthält
  `maximum-scale=1`; nach schnellem Mehrfach-Tippen auf Rad und Spielfläche ist der Zoom 1.
- **WL-AK-83** (E2E) Bau-Vorschau (`fb_g9pa1qzd`): Bau-Leiste offen vor einem freien Feld → Vorschau
  „geht“ (grün) sichtbar; vor Wasser → „geht nicht“ (rot); Bau-Leiste zu → keine Vorschau; auch
  mit Schnee (`datum` in der Weihnachtszeit).
- **WL-AK-84** (E2E Mobile) Statusring (`fb_z528p6cb`): Um den Joystick gibt es einen Ring mit
  3 gefüllten Vierteln (nachts 4) und ihren Emojis; die Füllung entspricht den Werten (Test-Hook
  setzt Hunger auf 50 % → Hunger-Viertel halb voll); unter 25 % ist das Viertel rot; die Leisten oben links sind auf dem Handy nicht zu
  sehen und die Anzeige dort ist höchstens 50 px hoch. (E2E Desktop) Keine Ringe, Leisten wie
  bisher.
- **WL-AK-85** (Vitest) Schneebälle (`fb_60gqt7vi`): „Schnee nehmen“ nur in der Weihnachtszeit auf
  Wiese/Waldboden und nur, wenn es keine andere Aktion gibt; höchstens 10. Werfen kostet einen
  Ball, frühestens alle ½ Sekunde; der Ball fliegt bis 6 Felder, stoppt an Hindernissen, trifft
  Mitspieler (Meldungen an beide, gepudert 3 s) und Schneemänner (Mütze fliegt), nie Tiere.
  Außerhalb der Zeit: Tasche 0, keine Aktion. Tasche übersteht Speichern/Laden; Bälle und Treffer
  gehen im Schnappschuss an Gäste. (E2E) Mit `datum` in der Weihnachtszeit: „❄️ Schnee nehmen“ →
  ❄️ 1 → „❄️ Werfen“ → ein Ball fliegt (Test-Hook) und ❄️ ist weg.

- **WL-AK-98** (Vitest) Ebenezer: nur in der Weihnachtszeit da, genau einer je Welt und Jahr, auf
  freiem, erreichbarem Wiesen-/Waldbodenfeld mit den Abständen, bleibt im Umkreis von 3 Feldern
  und nie im Wasser, nicht begehbar; Antworten nie zweimal hintereinander gleich; beim dritten
  Fragen innerhalb einer Minute „Jetzt reicht's!“ und neue Stelle mindestens 6 Felder weiter;
  Stelle übersteht Speichern/Laden und ist im Schnappschuss. Bestehende Bäume, Hütte, Höhle und
  Weihnachtsbäume bleiben gleich.
- **WL-AK-99** (E2E) Mit `datum=2026-12-05`: Teleport neben Ebenezer (Test-Hook) → Sprechblase
  „Humbug!“ (bzw. „Bah!“/„Pah!“) erscheint, „🎩 Reden“ öffnet „🎩 Ebenezer“ mit einer Antwort,
  dreimal fragen → „Jetzt reicht's!“ und er steht woanders. Ohne Weihnachtszeit kein Ebenezer
  und kein Knopf.
- **WL-AK-100** (E2E) Bau-Leiste (`fb_wq2ldfpl`): Mit 5 Holz ist „Zelt (8 Holz)“ blass
  (Deckkraft unter 0,6) und „Lagerfeuer (3 Holz)“ kräftig; Antippen von Zelt → „Dafür brauchst
  du noch 3 Holz.“; Holz auf 10 setzen → Zelt kräftig, ohne die Leiste zu schließen.
- **WL-AK-101** (E2E) Nährwert (`fb_i27re7pj`): Mit Pilz, Apfel und Dose zeigt die Essen-Leiste
  „+8 %“, „+20 %“, „+35 %“ in dieser Reihenfolge; Apfel essen → Meldung mit „+20 % Hunger“.
- **WL-AK-102** (Vitest) Durst (`fb_w37p7zh4`): sinkt in ca. 10 Min. von 100 auf 0, im Schlaf
  halb so schnell; Schluck +25 % und Flasche −1, leere Flasche → Meldung; am Fluss/See füllt
  „Flasche füllen“ auf 5, am Meer nicht (Salzwasser-Meldung); Durst 0 → 60 % Tempo; Tee +30 %;
  Speichern/Laden, alte Spielstände → 100 % und 5/5; Schnappschuss. (E2E Desktop + Mobile) Ans
  Seeufer → „💧 Flasche füllen“ → 🥤 5/5; ans Meer → Salzwasser-Meldung; auf dem Handy hat der
  Statusring fünf Teile mit 💧.
- **WL-AK-103** (Vitest) Hängematte (`fb_s7yw1cl0`): nur zwischen zwei stehenden Bäumen
  (gegenüber), eine je Figur, nicht begehbar; Schlafen erholt wie im Zelt; Aufwachen-Reihenfolge
  Zelt → Hängematte → Start; Baum fällen → herunter + Meldung; Abnehmen; Speichern/Laden und
  Schnappschuss. (E2E) Zwischen zwei Bäumen (Test-Hook) → „🪢 Hängematte aufhängen“ →
  „In der Hängematte schlafen“ ist die Aktion.
- **WL-AK-104** (Vitest) Braunbären (`fb_wbxe4gk3`): Für mehrere Seeds genau zwei, im Wald,
  tagaktiv, entdeckbar; Tierbuch mit 35 Arten; alle bisherigen Tiere bleiben gleich.
- **WL-AK-105** (E2E Mobile, 320 und 390 px breit) Kein seitliches Scrollen (`fb_db4vzetq`):
  Startbildschirm (auch mit mehreren offenen Welten mit langen Namen), Menü, Tierbuch und Karte
  sind nicht breiter als der Bildschirm (`scrollWidth` ≤ `clientWidth` für Fenster und Seite);
  seitliches Wischen verschiebt nichts.
- **WL-AK-106** (Vitest) Aussehen (`fb_w5y6329x`): Standardfigur; Prüfen ersetzt ungültige Werte
  einzeln; nur Freigeschaltetes ist erlaubt (gesperrtes → Standard); Zufall nutzt nur
  Freigeschaltetes; Profil speichern/laden, alter Stand ohne Aussehen → Standardfigur;
  Schnappschuss und „hello“/„look“-Nachricht mit Aussehen, ältere ohne → Standard.
- **WL-AK-107** (Vitest) Fundstücke: Burgtruhe → Dicke Jacke (einmal, Meldung); dicke Jacke an →
  Wärme sinkt halb so schnell; erster geöffneter Weihnachtsbaum → Weihnachtspulli; erstes
  „Trümmer ansehen“ → Sonnenbrille; Korb an drei Tagen → drei T-Shirts; dritter Wunsch →
  Zipfelmütze; Ebenezer drittes Gespräch → Zylinder; Freigeschaltetes gilt in neuer Welt weiter.
- **WL-AK-108** (E2E Desktop + Mobile) Editor: Startbildschirm → „👕 Figur gestalten“ → Reiter
  Kopf/Kleidung/Extras; Frisur „Afro“, Haarfarbe „Blau“, Sonnenbrille ist 🔒; „🎲 Zufall“ ändert
  die Vorschau; „Fertig“ → im Spiel zeigt der Test-Hook das gewählte Aussehen; Neuladen behält es.
  Über das Menü im Spiel lässt es sich ändern, ohne die Welt zu verlassen.
- **WL-AK-109** (Vitest) Hängematte ohne Festhängen: Für alle Hängematten-Plätze einer Testwelt
  steht die Figur nach dem Aufhängen auf einem freien Feld direkt (nicht schräg) neben der
  Hängematte und kann von dort mindestens 10 Felder weit laufen; nach Schlafen und Aufstehen
  ebenso. Eine eingeschlossen gespeicherte Figur kommt beim Laden auf ein Feld mit Weg nach
  draußen. (E2E Desktop + Mobile) Aufhängen, schlafen: die Figur liegt in der Hängematte
  (Test-Hook); Aufstehen über Knopf bzw. Joystick, dann 3 Sekunden laufen → die Figur ist
  mindestens 2 Felder weiter.
- **WL-AK-110** (Vitest) Inselkarte als Geschenk: Erstes Herankommen (3 Felder) an Leuchtturm
  bzw. Hügelhöhle gibt die Karte mit Meldung, nur einmal und nicht, wenn man schon eine Karte
  (Funkgerät) hat; der Korb des Tages bleibt frei; übersteht Speichern/Laden und Schnappschuss;
  Kompass-Nadel 🏠 nur mit Funkgerät. (E2E) Ohne Funkgerät zum Leuchtturm teleportieren →
  Meldung, Knopf „🗺️ Karte“ erscheint, die Karte zeigt Spielerliste mit Koordinaten und 🗼.
- **WL-AK-111** (Vitest) Welt-Einstellung Ebenezer: an → auch außerhalb der Weihnachtszeit genau
  einer, mit denselben Regeln (frei, erreichbar, Umkreis 3, nicht begehbar, Reden geht); aus → nie,
  auch nicht in der Weihnachtszeit; ohne Einstellung (alte Welt) wie bisher; Vorauswahl je nach
  Datum; Einstellung übersteht Speichern/Laden und kommt im Schnappschuss an.
- **WL-AK-112** (E2E Desktop + Mobile) Mit `&einstellungen`: „Neue Welt“ zeigt das Fenster
  „🌍 Neue Welt“ bildschirmfüllend mit dem Schalter „🎩 Ebenezer“; mit `datum=2026-12-05` ist er
  an, ausschalten → „Los geht's“ → kein Ebenezer (Test-Hook) und kein „🎩 Reden“; neue Welt mit
  `datum=2026-07-01`, Schalter an → Ebenezer ist da. „Zurück“ führt ohne neue Welt zurück. Kein
  seitliches Scrollen auf dem Handy. „Weiterspielen“ zeigt das Fenster nicht.
- **WL-AK-113** (Vitest) Einstellung Hügelhöhle: an → die Orte der Karte enthalten 🍵 schon vor
  dem Fund (noch nicht besucht), aus bzw. alte Welt → erst nach dem Fund; Vorauswahl aus;
  übersteht Speichern/Laden und Schnappschuss. (E2E) Mit `&einstellungen`: „🍵 Hügelhöhle auf der
  Karte“ ist aus, anschalten → „Los geht's“ → zum Flugzeug (Funkgerät) → die Karte zeigt
  „🍵 Hügelhöhle“ in der Legende, blasser.
- **WL-AK-114** (Vitest) Hardcore: an → bei Hunger, Durst oder Wärme 0 ein Ereignis mit Grund,
  nach 60 s Spielzeit „tot“ mit Grund und Tagen; Essen/Trinken/Wärme vor Ablauf setzt den
  Countdown zurück; aus bzw. alte Welt → nie tot; Vorauswahl aus; übersteht Speichern/Laden und
  Schnappschuss (auch Gefahr und Tod); wer tot ist, bewegt sich nicht mehr, die anderen bekommen
  die Meldung; ein toter Spielstand lädt nicht mehr. (E2E) Mit
  `&einstellungen` Hardcore an → Hunger per Test-Hook auf 0 → Warnung „Du verhungerst“ → Zeit
  vorspulen → „💀 Spiel vorbei“ mit „verhungert“ und Tagen → „Hauptmenü“ zeigt kein
  „Weiterspielen“.
- **WL-AK-115** (Vitest) Weihnachtsmann: fliegt am 12.12. und 25.12. (auch 23:59), nicht am
  11.12. und 26.12., nicht ohne Datum im Testmodus; jede Route beginnt auf einem Kartenrand und
  endet auf einem anderen Rand; gleiche Welt und Spielzeit → gleiche Stelle, nächste Fahrt →
  andere Route; nach 60 s ist er am Ziel. (E2E) Mit `datum=2026-12-20`: Test-Hook zeigt den
  Weihnachtsmann mit Position und Route, zwei Sekunden später ist er weiter; die Karte zeigt
  „🛷 Weihnachtsmann“ in der Legende. Mit `datum=2026-12-26`: kein Weihnachtsmann. Einstellung
  „🎅 Weihnachtsmann“: Vorauswahl an, aus → auch am 20.12. keiner.
- **WL-AK-116** (Vitest) Einstellung Karte von Anfang an: an → alle Spieler (auch später
  dazukommende Gäste) haben die Karte ohne Funkgerät; aus bzw. alte Welt → nicht; Vorauswahl aus;
  übersteht Speichern/Laden und Schnappschuss. (E2E) Mit `&einstellungen`: „🗺️ Karte von Anfang
  an“ anschalten → „Los geht's“ → nach der Landung gibt es den Knopf „🗺️ Karte“ und die Karte geht
  auf.
- **WL-AK-117** (Vitest) Geschenk vom Schlitten: nur jede dritte Fahrt und nur über Land; Stelle
  frei, erreichbar und unter der Route; gleich für gleiche Welt und Fahrt; Ablegen erst, wenn der
  Schlitten darüber ist; nächstes Geschenk ersetzt das alte; erstes Öffnen gibt die Mütze, danach
  Vorräte; volle Taschen → bleibt liegen; nur einer bekommt es; übersteht Speichern/Laden und
  Schnappschuss. (E2E) Mit `datum=2026-12-20`: Zeit auf eine Fahrt mit Geschenk vorspulen → Meldung
  und 🎁 in der Kartenlegende → hinteleportieren → „🎁 Geschenk öffnen“ → Mütze im Kleiderschrank.
- **WL-AK-118** (Vitest) Nächte-Zähler: Hardcore an → bei jedem neuen Morgen +1 für jeden
  Lebenden, nicht für Tote, nicht ohne Hardcore; ein später kommender Gast beginnt bei 0;
  übersteht Speichern/Laden und Schnappschuss. (E2E) Hardcore an → „💀 Hardcore“ → Zeit über den
  nächsten Morgen vorspulen → „💀 🌙 1 Nacht“; „Spiel vorbei“ nennt die Nächte.
- **WL-AK-119** (Vitest) Tierfreund (`fb_w6bvdgtd`): Füttern nur bei Landtier ≤ 2 Felder und
  ≥ 1 Beere, kostet 1 Beere; mit 20 % (gestellter Zufall) wird es Freund, sonst nicht; höchstens
  ein Freund, neuer ersetzt alten; Freund folgt (Abstand unter 3 nach einigen Sekunden), wartet
  bei mehr als 12 Feldern; mit Beeren läuft das Tier nicht weg; nicht bei Vögeln, Hai, Einhorn
  und Bär; übersteht Speichern/Laden. (E2E) Neben ein Landtier teleportieren, Zufall „Freund“
  gestellt → „🫐 Füttern“ → Meldung, Tier folgt nach ein paar Schritten (Test-Hook).
- **WL-AK-96** (Vitest, Worker) Flugtafel: Aus gestellten Radardaten und Strecken entstehen
  richtig sortierte Ankünfte (im Anflug mit geschätzter Zeit bis 10 Min; gelandet mit Zeit des
  ersten Sehens, nach 5 Min weg) und Abflüge (rollt; gestartet bis 5 Min zurück); ohne bekannte
  Fluggesellschaft oder ohne Düsseldorf als Start/Ziel keine Zeile; höchstens 12 je Seite; keine
  Positionen in der Antwort; Fehler der Quelle → `live: false`. Flugzeug-Klartext für bekannte
  Typcodes, sonst der Code.
- **WL-AK-97** (E2E, Antwort gestellt) An der Hügelhöhle steht der Schreibtisch (Test-Hook), der
  Knopf „💻 Computer“ öffnet die Tafel im Vollbild mit „🛬 Ankünfte“ und „🛫 Abflüge“, Zeilen mit
  Abzeichen, Flug, Stadt, Flugzeug und Status; „✕ Schließen“ führt zurück; ohne Verbindung steht
  „Keine Verbindung zum Flughafen“. Weg von der Höhle gibt es den Knopf nicht.
- **WL-AK-95** (E2E) Orte auf der Karte: Mit Funkgerät zeigt die Karte gleich nach dem Start
  🏠, ✈, 🗼, 🏰 und 🪨 (Test-Hook) und eine Legende mit diesen Namen; noch nicht besuchte sind
  blasser. Die Hügelhöhle 🍵 fehlt, bis man sie gefunden hat, danach ist sie da.
- **WL-AK-93** (Vitest) Leuchtturm: Je Welt genau einer auf Sand am Meer mit den Abständen,
  nicht begehbar, bestehende Bäume, Hütte, Höhle, Burg bleiben gleich. „Rufen“ nur auf 3 Felder,
  nie zweimal hintereinander dieselbe Ausrede. Korb: eine Sache weg, nach 30 s genau ein Geschenk
  aus der Liste (Tasche voll → anderes), höchstens einmal je Spieltag; übersteht Speichern/Laden.
  Nachts gibt es den Lichtstrahl (Test-Hook), tagsüber nicht. (E2E) Teleport zum Leuchtturm →
  Meldung, „🗼 Rufen“ zeigt Ausrede und Korb, 🐟 hineinlegen, Zeit vorspulen → Geschenk-Meldung.
- **WL-AK-94** (Vitest) Schlossgespenst: Gespenst nur nachts; 5 Dinge je Welt fest verteilt mit
  Abständen, erst aus 4 Feldern sichtbar; Aufheben nimmt es der Welt weg; Zurückgeben gibt den
  nächsten Geschichtsteil und 1 🚀; nach allen 5 Krone und Laternen; alles übersteht
  Speichern/Laden und kommt im Schnappschuss bei Gästen an. (E2E) Nachts Teleport zu einem Ding →
  „✨ Aufheben“, Teleport zur Burg → „👻 Gespenst“ → „Zurückgeben“ → Geschichtsteil und 🚀 1.

## Nicht-Ziele (MVP)

- **Tiere:** Keine Tiere jagen oder fangen (Füttern und Tierfreund: siehe oben), keine Fotos und keine Tier-Sounds.
- **Spielinhalte:** Kein Kampf, keine weiteren Rohstoffe oder Werkzeuge (Stein, Erz), kein
  Kochen, kein Wetter oder Regen (Ausnahme: Schnee als Schmuck in der Weihnachtszeit).
- **Online:** Keine Konten, kein Chat (höchstens kurze Emote-Symbole später), keine dauerhaft
  gespeicherten Online-Welten. Die Welt existiert nur, solange der Gastgeber online ist.
- **Sonstiges:** Kein Sound.
