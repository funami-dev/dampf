# Spiel: Töwerland – Bürgermeister von Juist

**Status:** Abgenommen (Version 1.0 – Kern; vom Nutzer im Chat abgenommen am 20.12.2026, offene Punkte werden vor dem Bauen nachgetragen)
**Slug:** `toewerland`
**Name:** „Töwerland“ (Untertitel „Bürgermeister von Juist“; früherer Arbeitstitel „Sim Juist“)

> Entstanden aus der Spielidee „Sim Juist“ des Nutzers. Die Grundentscheidungen wurden im Chat in
> mehreren Fragerunden getroffen (siehe [Entscheidungen](#entscheidungen-aus-dem-chat)). Was nur
> mit Netzzugang geprüft werden kann, steht am Ende unter [Offene Punkte](#offene-punkte).

## Zweck

Ein isometrisches Aufbauspiel über die Nordseeinsel **Juist**. Man ist Bürgermeisterin oder
Bürgermeister und baut einen kleinen Inselort Stück für Stück aus: Hafen, Fähren, Häuser,
Unterkünfte, Wege und Strand. Die **Tide** bestimmt, wann Schiffe fahren können. Es gibt kein
Verlieren. Ziel ist, **alle Belange im Gleichgewicht** zu halten: Umwelt, Charakter der Insel,
zufriedene Einheimische, zufriedene Gäste und (im Wirtschaftsmodus) eine Kasse, die trägt.

Vorbild ist das Genre der Städtebauspiele. Es werden **keine Grafiken, Namen, Texte oder Regeln**
aus anderen Spielen übernommen (weder SimCity noch OpenTTD noch andere).

## Entscheidungen aus dem Chat

| Thema        | Entscheidung                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Name         | „Töwerland – Bürgermeister von Juist“ (nicht „Sim …“ wegen der Marke SimCity)                  |
| Grafik       | 2D-Pixelgrafik, isometrisch; Bilder erzeugt der Nutzer mit einer Bild-KI nach Claudes Vorgaben |
| Kachelgröße  | 128 × 64 Pixel; feste Blickrichtung (nicht drehbar)                                            |
| Sichtbar     | Jahreszeiten; Wasser steigt und fällt wie in echt (Watt fällt trocken)                         |
| Epoche       | heute (moderne Technik, nur die Insel ist noch klein)                                          |
| Bauen        | Jedes Gebäude setzt man selbst (keine Zonen, die von allein wachsen)                           |
| Privatzimmer | Der Spieler bestimmt je Haus, wie viele Zimmer vermietet werden                                |
| Fähren       | Gehören dem Spieler; Planung mit Tagesfahrplan in Tide-Fenstern                                |
| Schiffe      | Alle Schiffe der Reederei Norden-Frisia und des Töwerland-Express (Namen, keine Logos)         |
| Wahrzeichen  | angelehnt an die echten (keine exakten Nachbauten); in 1.0 Seezeichen, Kurhaus und Wasserturm  |
| Karte        | ganze Insel aus OpenStreetMap, 1 Kachel = 15 m                                                 |
| Tide         | echte Gezeiten (Norddeich/Juist)                                                               |
| Verlieren    | gar nicht – reiner Sandkasten, keine Wahl                                                      |
| Geld         | beim Start wählbar: **Kreativ** (unbegrenzt) oder **Wirtschaft** (Geld ist knapp)              |
| Einnahmen    | Regler mit Wirkung (Kurtaxe, Hafengebühr, Fahrpreis, Strandkorbmiete)                          |
| Logistik     | gemischt: Dienste wirken im Umkreis, Güter/Müll fahren sichtbar (ab 1.1)                       |
| Leitungen    | keine; Wasser, Strom, Abwasser laufen automatisch entlang der Wege (ab 1.2)                    |
| Zeit         | 1 Spieltag = 5 Minuten bei Tempo 1; verkürztes Jahr (4 Wochen je Jahreszeit = 112 Tage)        |
| Saison       | Sommer voll, Winter fast leer                                                                  |
| Menschen     | jeder Mensch einzeln simuliert und **sichtbar** auf der Karte (Name, Wohnung, Arbeit, Laune)   |
| Bewertung    | nur Balken (kein Zeugnis, keine Aufgaben)                                                      |
| Geräte       | Tablet und Computer zuerst; Handy spielbar mit vereinfachter Bauleiste                         |
| Speichern    | automatisch + 3 Speicherplätze im Browser                                                      |
| Umfang 1.0   | nur der Kern (siehe [Etappen](#etappen)); Gäste gehen zu Fuß oder fahren Rad                   |
| Start        | klein: Anleger, kleine Fähre, 10 Häuser mit ca. 30 Einheimischen, Hotel mit 20 Betten, Strand  |

## Spielstart

1. **Neues Spiel:** Modus wählen (**Kreativ** oder **Wirtschaft**), Namen der Bürgermeisterin
   bzw. des Bürgermeisters eingeben (frei, nur im Browser gespeichert), Speicherplatz wählen.
2. **Startzustand** (dort, wo heute der Ort Juist liegt, Südseite Mitte-West):
   - ein kleiner Anleger mit einem Liegeplatz, Seezeichen am Hafen,
   - **eine kleine Fähre** (das kleinste Schiff der Liste),
   - **10 Wohnhäuser** mit etwa **30 Einheimischen**,
   - **ein kleines Hotel** mit **20 Betten**,
   - Sandwege vom Hafen zum Ort und zum Strand, ein Strandübergang, **ein Strandabschnitt**.
3. Kein Tutorial mit Aufgaben. Beim ersten Start erscheinen kurze **Hinweis-Karten** (Kamera, Bauen,
   Fahrplan, Tide), die man wegklicken kann.
4. **Kalender:** Das Spiel beginnt am **ersten Tag des Frühlings**, 06:00 Uhr.

## Zeit und Kalender

- **Tempo:** Pause, 1×, 2×, 4×. Bei 1× dauert ein Spieltag **5 Minuten** (1 echte Sekunde =
  4,8 Spielminuten).
- **Verkürztes Jahr:** 4 Jahreszeiten zu je 4 Wochen (28 Tage) = **112 Tage**. Bei Tempo 1 dauert
  ein Spieljahr etwa 9,3 Stunden.
- **Jahreszeiten:** Frühling, Sommer, Herbst, Winter. Sie bestimmen die Zahl der anreisenden Gäste
  und das Aussehen (Winter: keine Strandkörbe, kahle Büsche, gelegentlich Schnee).
- **Tageszeit** wird angezeigt; die Karte wird nachts **nicht** dunkel (keine Tag-/Nacht-Grafik).
- **Fokusverlust** (Tab im Hintergrund) pausiert das Spiel.

## Karte

- **Die ganze Insel** (ca. 17 km lang, 0,5–1 km breit) plus Wattenmeer im Süden und ein Streifen
  offene See im Norden.
- **1 Kachel = 15 m × 15 m.** Die Insel ergibt etwa 1150 × 70 Kacheln; mit Watt und See ca.
  1200 × 180 Kacheln.
- **Daten aus OpenStreetMap** (Lizenz ODbL, „© OpenStreetMap-Mitwirkende“ im Menü und klein unten
  im Bild): Küstenlinie, Strand, Dünen, Salzwiesen, Wald/Gebüsch, Hammersee, Watt, Priele.
  Aufbereitet vorab mit einem Skript in `games/toewerland/data-tools/` (wie bei Mein Hilden über
  Overture Maps), Ergebnis liegt im Repo, damit Build und Tests ohne Netz laufen.
- **Keine echten Häuser und Straßen** aus OSM: Der Ort wird vom Spieler gebaut (bis auf den
  Startzustand).
- **Geländearten je Kachel:** offene See, Priel/Fahrrinne, Watt, Strand, Düne, Salzwiese, Wiese,
  Gebüsch/Wald, Süßwasser (Hammersee), bebaut.
- **Höhe/Tiefe je Kachel** (für die Tide): Wasser und Watt haben eine Höhe bezogen auf
  Normalhöhennull (NHN). **Zuerst werden echte, offene Tiefendaten** des Wattenmeers mit erlaubter
  Lizenz gesucht; gibt es keine passenden, wird aus OSM geschätzt (Priele tief, Watt zur Insel hin
  flach ansteigend). Siehe [Offene Punkte](#offene-punkte).
- **Bebaubar** sind Wiese, Salzwiese (mit Umweltabzug), Düne (mit großem Umweltabzug) und Strand
  (nur Strandbauten). **Ruhezonen des Nationalparks** (aus OSM-Schutzgebietsgrenzen) sind gesperrt
  und farbig umrandet sichtbar, wenn ein Bauwerkzeug aktiv ist.

## Tide

- **Echte Gezeiten:** Der Wasserstand wird aus **harmonischen Gezeitenkonstanten** für den Pegel
  Norddeich/Juist berechnet (reine Rechnung im Spiel, kein Netz nötig). Das ergibt realistische
  halbtägige Tiden (ca. 12 h 25 min), die täglich später kommen, und Spring- und Nipptiden.
- **Zeitachse:** Jedes neue Spiel beginnt mit derselben Tide: Spieltag 1 entspricht fest dem
  **21. März 2027**, danach läuft die Tide Tag für Tag weiter, wie sie an diesen Tagen wirklich
  wäre. Das macht Spiele vergleichbar und Tests stabil.
  Das verkürzte Jahr betrifft nur die Jahreszeiten, nicht die Tide.
- **Sichtbar wie in echt:** Kacheln, deren Höhe unter dem aktuellen Wasserstand liegt, zeigen
  Wasser; darüber liegende Watt-Kacheln zeigen nasses Watt. Bei Niedrigwasser fällt das Watt
  trocken, Priele bleiben Wasser. Übergang in Stufen (mindestens 4 Wasser-/Watt-Stufen), damit es
  nicht springt.
- **Anzeige:** Pegel (aktueller Wasserstand in cm), Pfeil „steigt/fällt“, nächstes Hoch- und
  Niedrigwasser mit Uhrzeit, und eine **Tageskurve** im Fahrplan.

## Hafen und Fähren

### Hafen

| Bauwerk       | Wirkung                                                                      |
| ------------- | ---------------------------------------------------------------------------- |
| Anleger       | Liegeplätze für Schiffe; in 3 Größen (klein/mittel/groß = 1/2/4 Liegeplätze) |
| Wartehalle    | Gäste warten geschützt; ohne Wartehalle sinkt die Laune wartender Gäste      |
| Hafen baggern | macht Hafenbecken und Fahrrinne tiefer → längere Tide-Fenster                |
| Seezeichen    | Wahrzeichen am Hafen (Startzustand), steigert den Charakter                  |

Wahrzeichen (1.0, je **einmal** baubar, angelehnt an die echten, keine exakten Nachbauten):
**Seezeichen** (Startzustand), **Kurhaus** (großes weißes Hotel mit 100 Betten, Charakter ++, lockt
Gäste) und **Wasserturm** (nur Deko in 1.0, Charakter +; Wasserversorgung erst ab 1.2).

- **Verschlickung:** Gebaggerte Kacheln werden langsam wieder flacher (Unterhalt durch erneutes
  Baggern): Eine gebaggerte Kachel verliert etwa 10 cm Tiefe je Spielwoche, bis sie wieder ihre
  ursprüngliche Tiefe hat.

### Schiffe

- **Alle Schiffe der Reederei Norden-Frisia und des Töwerland-Express** stehen zur Auswahl. Die
  Liste mit Namen, Plätzen und Tiefgang wird vor der Abnahme geprüft; bekannt aus dem Spiel
  Juist-Fähre sind Frisia I, II, III, IV, VII, VIII, IX und E-I. **In 1.0 nur Personenschiffe;**
  reine Frachtschiffe erscheinen erst ab 1.1.
- Jedes Schiff hat **Plätze**, **Tiefgang**, **Tempo** und (im Wirtschaftsmodus) **Preis** und
  **Unterhalt**.
- **Darstellung:** eigene Pixelbilder, nur Name am Rumpf. **Keine Logos**, keine Nachbildung der
  Reederei-Farben als Markenzeichen.
- In 1.0 befördern die Schiffe **nur Menschen** (Gäste, Einheimische, Tagesgäste). Fracht und Müll
  ab 1.1.

### Fahrplan

- **Tagesansicht** mit der Tidekurve. Für jedes Schiff zeigt das Spiel die **Tide-Fenster**, in
  denen Hafen und Fahrrinne für seinen Tiefgang tief genug sind (Tiefgang + 30 cm Sicherheit).
- Man **zieht Fahrten** (Abfahrt Juist → Norddeich oder Norddeich → Juist) in die Fenster. Eine
  Fahrt außerhalb eines Fensters ist nicht möglich.
- Knopf **„Vorschlag“** füllt den Tag automatisch mit sinnvollen Fahrten.
- Der Fahrplan gilt **für jeden Tag neu**; Knopf „wie gestern“ übernimmt den Vortag, verschoben um
  die Tide.
- **Überfahrt** dauert 90 Spielminuten (wie im Spiel Juist-Fähre). Norddeich liegt außerhalb der
  Karte: Das Schiff fährt sichtbar durch die Fahrrinne bis zum Kartenrand und kommt dort zurück.
- **Fahrpreis** (Regler) ist Einnahme; zu hoch → weniger Gäste.

## Inselbau (Version 1.0)

Jedes Gebäude setzt man selbst. Gebäude belegen 1 × 1 bis 3 × 3 Kacheln, brauchen Anschluss an
einen Weg und kosten im Wirtschaftsmodus Geld (Bau + Unterhalt je Monat).

| Bereich         | Bauten                                                                        |
| --------------- | ----------------------------------------------------------------------------- |
| Wohnen + Ferien | Wohnhaus der Einheimischen (Zimmer vermietbar), Ferienhaus, Hotel in 3 Größen |
| Hafen           | Anleger (3 Größen), Wartehalle, Hafen baggern                                 |
| Strand          | Strandabschnitt, Strandkorbverleih, Strandübergang, Badeaufsicht              |
| Wege + Rad      | Sandweg, Pflasterweg, Bohlenweg (durch Dünen), Fahrradverleih                 |
| Wahrzeichen     | Kurhaus, Wasserturm (Seezeichen steht schon)                                  |
| Abriss          | Abreißen (im Wirtschaftsmodus mit kleinen Kosten)                             |

- **Wohnhaus:** 2–6 Zimmer (je nach Bild/Größe). Im Infofenster stellt man ein, **wie viele Zimmer
  an Gäste vermietet** werden. Jedes vermietete Zimmer ist ein Zimmer weniger für Einheimische.
- **Ferienhaus:** nur Gäste, keine Einheimischen. Senkt den Charakter, wenn es viele werden.
- **Hotel:** klein (20 Betten), mittel (60), groß (150). Ab „groß“ sinkt der Charakter.
- **Höhe:** Alle Gebäude haben höchstens 3 Geschosse (Juist-typisch).
- **Strand:** Ein Strandabschnitt ist ein Stück Strand von 10 Kacheln. Strandkorbverleih stellt dort
  bis zu 50 Körbe auf (sichtbar), Strandkorbmiete ist Einnahme. Badeaufsicht macht Gäste
  zufriedener. Im Winter sind die Körbe eingelagert.
- **Wege:** Sandweg (billig, langsam), Pflasterweg (schneller), Bohlenweg (darf über Dünen, ohne
  Umweltabzug). **Keine Autos**, keine Straßen für Autos.
- **Fahrradverleih:** Gäste in der Nähe leihen Räder und sind auf Wegen etwa 3× so schnell.

## Menschen

- **Jeder Mensch** wird einzeln simuliert und läuft **sichtbar** auf der Karte. Antippen zeigt ein
  Infofenster: Name (ausgedacht), Einheimisch/Gast, Wohnung/Unterkunft, Arbeit, Laune mit Gründen.
- **Leistung:** Die Simulation rechnet alle Menschen; gezeichnet werden nur die im Bildausschnitt.
  Ziel siehe AK.

### Einheimische

- Wohnen in Wohnhäusern, arbeiten im Hafen, im Hotel, im Fahrradverleih, am Strand.
- **Laune** steigt mit: eigener Wohnung (nicht beengt), Arbeit, Ruhe, gutem Charakter der Insel.
  Sie sinkt mit: zu vielen vermieteten Zimmern im eigenen Haus, zu vielen Gästen im Verhältnis,
  Ferienhäusern und großen Hotels in der Nachbarschaft, Bauten in Dünen.
- **Zuzug/Wegzug:** Freie Wohnungen und Arbeit → neue Einheimische ziehen per Fähre zu; dauerhaft
  schlechte Laune → Einheimische ziehen weg.

### Gäste

- **Anreise** per Fähre aus Norddeich, abhängig von: freien Betten, Jahreszeit, Plätzen auf den
  Fähren, Fahrpreis und Kurtaxe, Umwelt, Charakter, Strandangebot.
- **Saison (stark):** Grundnachfrage im Sommer 100 %, Frühling und Herbst 50 %, Winter 10 %.
- **Obergrenze:** höchstens **5.000 Menschen** gleichzeitig auf der Insel (Einheimische und Gäste
  zusammen). Ist sie erreicht, reisen keine weiteren Gäste an; das Spiel zeigt „Insel voll“.
- Gäste **bleiben 3–7 Nächte**, gehen zu Fuß oder radeln zu Unterkunft, Strand und Hafen und reisen
  per Fähre wieder ab. Ohne Platz auf der Fähre warten sie in der Wartehalle (Laune sinkt).
- **Tagesgäste** kommen morgens mit der Fähre und fahren abends zurück (nur wenn der Fahrplan das
  erlaubt).
- **Laune** steigt mit Strand, Strandkorb, Badeaufsicht, kurzen Wegen, Umwelt und Charakter; sie
  sinkt mit langen Wegen, Warten am Hafen, vollen Stränden und hohen Preisen.

## Geld

- **Kreativ:** Kasse unbegrenzt; alle Preise und Regler gibt es trotzdem, sie wirken auf Gäste und
  Einheimische. Der Balken „Kasse“ ist ausgeblendet.
- **Wirtschaft:** **reichliches** Startkapital: Es reicht etwa für einen großen Anleger, ein
  mittleres Hotel, ein zweites Schiff und 20 Wohnhäuser; knapp wird es erst später. Kasse kann ins
  Minus gehen; dann kann man nichts Neues
  bauen, bis sie wieder im Plus ist (kein Verlieren).
- **Einnahmen (Regler), in Euro, an echten Preisen orientiert** (genaue echte Werte werden noch
  geprüft):

  | Regler          | Spanne                  |
  | --------------- | ----------------------- |
  | Kurtaxe         | 0–6 € je Gast und Nacht |
  | Fahrpreis       | 10–60 € hin und zurück  |
  | Hafengebühr     | 0–5 € je Passagier      |
  | Strandkorbmiete | 5–20 € je Korb und Tag  |

  Zu hoch → weniger Gäste, unzufriedene Einheimische (bei Hafengebühr/Fahrpreis). Baupreise und
  Unterhalt stehen in einer Wertetabelle im Code (`balance.ts`) und werden beim Ausprobieren
  eingestellt; der Rahmen oben (Startkapital) muss dabei stimmen.

- **Ausgaben:** Bau, Unterhalt der Gebäude und Schiffe, Baggern.
- **Monat = 1 Spielwoche** (16 Monate im verkürzten Jahr, bei Tempo 1 alle 35 Minuten). Am
  Monatsende werden Unterhalt abgebucht und ein **Monatsbericht** mit Einnahmen, Ausgaben und
  kleinem Verlauf gezeigt (wegklickbar, auch im Menü abrufbar).

## Bewertung (Balken)

Oben im Bild eine Leiste mit Balken (0–100), jeweils mit Pfeil für die Tendenz. Antippen zeigt die
wichtigsten Gründe.

| Balken       | Ab Version | Woraus er sich ergibt                                                       |
| ------------ | ---------- | --------------------------------------------------------------------------- |
| Umwelt       | 1.0        | bebaute Dünen und Salzwiesen, Wege durch Natur, Nähe zu Ruhezonen           |
| Charakter    | 1.0        | Ferienhäuser- und Großhotel-Anteil, Verhältnis Gäste zu Einheimischen, Grün |
| Einheimische | 1.0        | Durchschnitt der Laune aller Einheimischen                                  |
| Gäste        | 1.0        | Durchschnitt der Laune aller Gäste                                          |
| Kasse        | 1.0        | nur Wirtschaft: Einnahmen minus Ausgaben der letzten 4 Monate               |
| Versorgung   | 1.2        | Wasser, Strom, Abwasser                                                     |
| Essen        | 1.1        | Lebensmittel per Frachtfähre                                                |

Es gibt **keine Gesamtnote, kein Zeugnis und keine Aufgaben**.

## Darstellung und Grafik

- **Isometrisch 2:1**, Bodenkachel **128 × 64 Pixel**, feste Blickrichtung von Süden (Watt vorn,
  Strand und offene See hinten).
- **Zoom:** 3 Stufen (25 %, 50 %, 100 %); scharfe Pixel (kein Weichzeichnen).
- **Jahreszeiten** verändern Boden, Büsche und Strand (eigene Bildvarianten Sommer/Winter).
- **Keine Tag-/Nacht-Grafik, kein Wetter** in 1.0.

### Bilder mit Bild-KI

1. Claude schreibt eine **Bildliste** `games/toewerland/art/bildliste.md`: für jedes Bild Name,
   Größe (in Kacheln), Bildmaße, Varianten (Sommer/Winter, Bauphasen) und eine genaue
   **Bildbeschreibung** für die Bild-KI (Perspektive, Lichteinfall von links oben, Farbpalette,
   Hintergrund transparent bzw. einfarbig zum Freistellen).
2. Bis die Bilder da sind, nutzt das Spiel **Platzhalter** (einfarbige Iso-Blöcke mit Beschriftung),
   damit Spiel und Tests unabhängig von den Bildern sind.
3. Der Nutzer erzeugt die Bilder und legt sie in `games/toewerland/art/roh/`.
4. Ein Skript (`art-tools`) **schneidet frei, verkleinert pixelgenau, prüft Maße und Palette** und
   schreibt Sprite-Sheets nach `games/toewerland/public/sprites/`. Fehlt ein Bild, bleibt der
   Platzhalter.
5. **Umfang: reich, 300+ Bilder** für 1.0: jedes Gebäude in 2–3 Varianten plus Winter-Variante
   und Bauphase, Boden- und Übergangskacheln (Küste, Düne, Weg-Ecken), Wasser und Watt in
   mindestens 4 Tidestufen, alle Schiffe, mindestens 8 Figurentypen (Einheimische, Gäste, Kinder,
   Radfahrer) mit **Laufanimation in 4 Richtungen**. Die Bildliste ordnet die Bilder nach
   Wichtigkeit, damit das Spiel schon mit den ersten Bildern gut aussieht.
6. Die Bildbeschreibungen funktionieren mit **jeder Bild-KI** (die Wahl ist noch offen): kurze,
   klare Beschreibung, feste Stilangaben am Anfang, Seitenverhältnis und Hintergrund genannt.
7. In den Bildbeschreibungen werden **keine anderen Spiele, Marken oder Künstler** genannt. Der
   Nutzer sorgt dafür, dass er die Bilder verwenden darf (Bedingungen der Bild-KI).

## Bedienung

| Aktion            | Maus / Tastatur                                      | Touch                    |
| ----------------- | ---------------------------------------------------- | ------------------------ |
| Karte verschieben | ziehen (rechte/mittlere Maustaste) / W A S D, Pfeile | ein Finger ziehen        |
| Zoomen            | Mausrad / + −                                        | zwei Finger              |
| Bauen             | Bauleiste unten, Klick setzt                         | Bauleiste, tippen + „✓“  |
| Infofenster       | Klick auf Gebäude/Mensch/Schiff                      | tippen                   |
| Wege ziehen       | Maustaste gedrückt ziehen                            | Anfang und Ende antippen |
| Tempo             | Leertaste (Pause), 1 / 2 / 3                         | Tempo-Knöpfe             |
| Fahrplan          | F                                                    | Knopf „Fahrplan“         |
| Menü              | Esc                                                  | Knopf „Menü“             |

- **Handy (375 × 667):** spielbar mit vereinfachter Bauleiste (Kategorien als Symbole, Liste klappt
  auf); Balkenleiste zusammengefasst. Alle Bedienelemente im sicheren Bereich (MANIFEST-AK-08).
- **Minikarte** der ganzen Insel (ausklappbar), Antippen springt dorthin.

## Speicherung

- `localStorage`: **automatisch** (alle 2 Spieltage und beim Verlassen) plus **3 Speicherplätze**
  (`dampf.toewerland.v1`). Bei zu großem Spielstand wird komprimiert.
- Kaputte oder fremde Daten → Hinweis und leerer Platz, kein Absturz.

## Technik

- **Phaser 4 + Vite** (2D, passt zum Tech-Stack). Isometrische Kachelkarte mit Ausschnitt-Zeichnen
  (nur sichtbare Kacheln und Figuren).
- **Reine Logik als testbares TypeScript:** Gezeitenrechnung, Tide-Fenster, Fahrplan, Kalender,
  Simulation der Menschen (Anreise, Wege, Laune), Balken, Geld, Speicherung, Iso-Koordinaten.
- **Simulation getrennt vom Zeichnen** (feste Rechenschritte, z. B. 1 Schritt = 1 Spielminute),
  damit Tempo 4× gleich rechnet wie 1×.
- **Wegfindung** auf dem Wegenetz (A\* mit Zwischenspeicher je Ziel).
- Spiel-Ordner `games/toewerland/` aus dem Snake-Template; Feedback-Knopf wie bei allen Spielen.

## Etappen

| Version | Inhalt                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0     | Kern: Karte, Tide, Personenfähren mit Fahrplan, Wege, Wohnhäuser, Privatzimmer, Ferienhaus, Hotel, Strand, Fahrradverleih, Geld, Balken, Speichern |
| 1.1     | Güter, Essen und Müll: Frachtfähre, Lebensmittel, Wertstoffhof, Kutschen, Pferdestall (Mist)                                                       |
| 1.2     | Versorgung und Personal: Wasserwerk (Süßwasserlinse), Seekabel, Kläranlage, Saisonkräfte, Personalwohnungen                                        |
| 1.3     | Dienste: Polizeiwache, Feuerwache (freiwillig), Kirche, Restaurants, Läden                                                                         |
| später  | Rettungshubschrauber, Seenotretter-Station, Flugplatz, Sturmflut und Küstenschutz                                                                  |

Jede Etappe bekommt vor dem Bauen eine eigene Ergänzung dieses Specs und eine eigene Abnahme.

## Akzeptanzkriterien (Version 1.0)

- **TW-AK-01** Neues Spiel: Modus Kreativ/Wirtschaft wählbar; der Startzustand hat Anleger, eine
  kleine Fähre, 10 Wohnhäuser mit 30 ± 3 Einheimischen, ein Hotel mit 20 Betten, Sandwege, einen
  Strandabschnitt.
- **TW-AK-02** Karte: Inselumriss aus OSM-Daten im Repo; alle Kacheln haben eine Geländeart;
  Ruhezonen sind nicht bebaubar.
- **TW-AK-03** Kalender: 1 Spieltag = 5 Minuten bei 1×; 2× und 4× rechnen dasselbe Ergebnis
  schneller; ein Jahr hat 112 Tage in 4 Jahreszeiten.
- **TW-AK-04** Gezeiten: Die Rechnung liefert halbtägige Tiden (Periode 12 h 25 min ± 10 min) mit
  Spring- und Nipptiden; Hoch- und Niedrigwasser weichen für eine Prüfliste von Tagen höchstens
  20 Minuten von der Referenz ab.
- **TW-AK-05** Wasserstand sichtbar: Kacheln unter dem Pegel zeigen Wasser, darüber Watt; bei
  Niedrigwasser fällt Watt trocken, Priele bleiben nass.
- **TW-AK-06** Tide-Fenster: Eine Fahrt ist nur möglich, wenn Hafen und Fahrrinne für den Tiefgang
  des Schiffs + 30 cm tief genug sind; außerhalb wird sie abgelehnt.
- **TW-AK-07** Baggern vertieft Kacheln und verlängert damit die Tide-Fenster; Verschlickung macht
  sie langsam wieder flacher.
- **TW-AK-08** Fahrplan: Fahrten in Fenster ziehen, „Vorschlag“ füllt den Tag nur mit gültigen
  Fahrten, „wie gestern“ übernimmt den Vortag; eine Überfahrt dauert 90 Spielminuten.
- **TW-AK-09** Schiffe: Liste vollständig, jedes Schiff mit Plätzen, Tiefgang, Tempo; Name am
  Rumpf, keine Logos.
- **TW-AK-10** Bauen: Gebäude nur auf erlaubtem Gelände und mit Weganschluss; im Wirtschaftsmodus
  nur mit Geld im Plus; Abriss möglich.
- **TW-AK-11** Privatzimmer: Vermietete Zimmer zählen als Gästebetten und fehlen den
  Einheimischen; Einheimischen-Laune sinkt bei zu vielen vermieteten Zimmern.
- **TW-AK-12** Gäste: Anreise abhängig von Betten, Jahreszeit, Fährplätzen und Preisen; Aufenthalt
  3–7 Nächte; Abreise per Fähre, sonst Warten mit sinkender Laune.
- **TW-AK-13** Menschen: Jeder Mensch hat Name, Wohnung/Unterkunft, Laune mit Gründen; Antippen
  zeigt das Infofenster.
- **TW-AK-14** Wege: Menschen gehen nur auf Wegen, Strand und Dünenübergängen; mit Rad etwa 3×
  schneller; keine Autos.
- **TW-AK-15** Strand: Strandkorbverleih stellt sichtbar Körbe auf, Miete ist Einnahme; im Winter
  keine Körbe.
- **TW-AK-16** Regler: Höhere Kurtaxe/Fahrpreis senkt die Gästeanreise, höhere Einnahmen je Gast.
- **TW-AK-17** Balken: Umwelt, Charakter, Einheimische, Gäste (und Kasse im Wirtschaftsmodus)
  reagieren wie beschrieben (je ein Test für Anstieg und Abfall).
- **TW-AK-18** Kein Verlieren: Auch mit leerer Kasse und schlechten Balken läuft das Spiel weiter.
- **TW-AK-19** Speichern: automatisch und in 3 Plätzen; Laden stellt Tag, Uhrzeit, Gebäude,
  Menschen, Schiffe und Fahrplan wieder her; kaputte Daten ohne Absturz.
- **TW-AK-20** Bilder: Fehlende Sprites werden durch Platzhalter ersetzt; das Bild-Skript lehnt
  Bilder mit falschen Maßen ab.
- **TW-AK-21** Leistung: Mit 5.000 Menschen (Obergrenze) läuft die Simulation bei 4× auf einem
  mittleren Tablet mit mindestens 30 Bildern/s (Ausschnitt-Zeichnen); mehr als 5.000 Menschen
  gleichzeitig gibt es nicht.
- **TW-AK-25** Saison: Die Grundnachfrage ist im Sommer 100 %, im Frühling und Herbst 50 %, im
  Winter 10 %.
- **TW-AK-26** Monat: Nach jeder Spielwoche wird Unterhalt abgebucht und ein Monatsbericht erzeugt.
- **TW-AK-27** Wahrzeichen: Kurhaus und Wasserturm sind je genau einmal baubar und erhöhen den
  Charakter; das Seezeichen steht von Anfang an.
- **TW-AK-28** Zeitachse: Zwei neue Spiele haben am selben Spieltag dieselbe Tide (Spieltag 1 = 21. März 2027).
- **TW-AK-22** (E2E Desktop) Neues Spiel starten, einen Weg und ein Wohnhaus bauen, Zimmer
  vermieten, eine Fahrt in den Fahrplan ziehen, mit Test-Hilfe vorspulen, Gäste kommen an.
- **TW-AK-23** (E2E Mobile 375 × 667) Bauleiste, Fahrplan, Tempo, Menü sichtbar und bedienbar.
- **TW-AK-24** Fokusverlust pausiert; Quellenangabe „© OpenStreetMap-Mitwirkende“ sichtbar.

## Offene Punkte

Alle Fragen sind im Chat beantwortet. Diese Punkte brauchen Netzzugang (u. a. `de.wikipedia.org`)
und werden vor dem Bauen geprüft und hier nachgetragen:

1. **Gezeiten-Quelle:** Harmonische Konstanten mit passender Lizenz. Vorschlag: aus offenen
   Pegeldaten (z. B. PEGELONLINE, Datenlizenz Deutschland) selbst ausrechnen; welcher Pegel
   (Norddeich Hafen, Juist) und welche Lizenz genau, wird geprüft. Referenzliste für TW-AK-04
   daraus.
2. **Tiefen des Watts:** offene Tiefendaten des Wattenmeers suchen (Lizenz!); sonst Schätzung aus
   OSM (siehe Karte).
3. **Schiffsliste:** Namen, Plätze, Tiefgang und Tempo aller Personenschiffe von Norden-Frisia und
   Töwerland-Express.
4. **Juist-Fakten und Preise:** Einwohner, Gästebetten, Kurbeitrag, Fahrpreise, Strandkorbmiete,
   Inselmaße (Wikipedia, Seiten der Gemeinde); Regler-Spannen ggf. anpassen.

## Nicht-Ziele (Version 1.0)

- Keine Frachtschiffe, kein Müll, keine Kutschen, keine Versorgungsnetze, keine Dienste (kommen später).
- Kein Verlieren, keine Wahl, kein Zeugnis, keine Aufgaben.
- Keine Tag-/Nacht-Grafik, kein Wetter, kein Ton, keine drehbare Karte.
- Kein Mehrspieler, kein Online-Speichern.
- Keine Grafiken, Logos oder Texte aus anderen Spielen oder von Reedereien.
