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
| Tide         | echte Gezeiten (Pegel Norderney Riffgat)                                                       |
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

- **Echte Gezeiten:** Der Wasserstand wird aus **harmonischen Gezeitenkonstanten** berechnet
  (reine Rechnung im Spiel, kein Netz nötig). Juist und Norddeich haben keinen Pegel in
  PEGELONLINE; genommen wird der nächste Dauerpegel **Norderney Riffgat** (Pegelnull −5,00 m NHN).
  Die Konstanten sind selbst ausgerechnet: Ausgleichsrechnung über 31 Tage Minutenwerte
  (19.11.–20.12.2026), Windstau vorher herausgerechnet; 17 Teiltiden (M2, S2, N2, K1, O1 und
  Flachwassertiden), Teiltiden, die 31 Tage nicht trennen können (K2, P1, NU2, 2N2), über übliche
  Verhältnisse gekoppelt. Ergebnis: mittlerer Tidenhub ca. 2,2 m, Mittelwasser ca. +5 cm NHN. Das ergibt realistische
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

- **Alle Schiffe der Reederei Norden-Frisia und des Töwerland-Express** stehen zur Auswahl.
  **In 1.0 nur Personenschiffe;** reine Frachtschiffe erscheinen erst ab 1.1.
- **Personenschiffe** (geprüft nach Wikipedia und Pressemeldungen der Reederei, Stand Dezember 2026; Tempo in Knoten):

  | Schiff         | Art                             | Länge     | Tiefgang | Plätze | Tempo | Baujahr |
  | -------------- | ------------------------------- | --------- | -------- | -----: | ----: | ------: |
  | Frisia I       | Seebäderschiff                  | 63,7 m    | 1,80 m   |    800 |  12,5 |    1970 |
  | Frisia II      | Seebäderschiff                  | 63,5 m    | 1,25 m   |   1340 |    12 |    1978 |
  | Frisia III     | Seebäderschiff                  | 74,4 m    | 1,83 m   |   1338 |    12 |    2015 |
  | Frisia IV      | Seebäderschiff                  | 70,9 m    | 1,75 m   |   1350 |    12 |    2002 |
  | Frisia VI      | Seebäderschiff                  | 54,9 m    | 1,45 m   |   1090 |    12 |    1968 |
  | Frisia IX      | Seebäderschiff                  | 57,2 m    | 1,15 m   |    785 |  11,5 |    1980 |
  | Frisia X       | Seebäderschiff                  | 36,3 m    | 1,00 m   |    290 |    13 |    1972 |
  | Frisia XI      | Seebäderschiff                  | 35,4 m    | 1,00 m   |    375 |   11¹ |    1969 |
  | Frisia E-I     | Elektro-Katamaran               | 32,3 m    | 1,20 m   |    150 |    19 |    2024 |
  | Inselexpress 1 | Schnellboot                     | ca. 20 m¹ | 0,70 m   |     54 |   16¹ |    2023 |
  | Inselexpress 2 | Schnellboot                     | 20 m²     | 0,70 m²  |     54 |   16² |    2025 |
  | Inselexpress 3 | Schnellboot                     | 20,3 m    | 0,75 m   |     54 |    16 |    2026 |
  | Töwi 1         | Schnellboot (Töwerland-Express) | 14 m³     | 0,60 m³  |    30³ |   20³ |    2019 |
  | Töwi 2         | Schnellboot (Töwerland-Express) | 16 m³     | 0,60 m³  |    40³ |   20³ |       – |
  | Töwi 3         | Schnellboot (Töwerland-Express) | 18 m³     | 0,70 m³  |    50³ |   20³ |       – |

  ¹ geschätzt, keine Quelle gefunden. ² wie Inselexpress 3 (laut Reederei weitgehend baugleich). ³ geschätzt (vom Nutzer im Chat
  so entschieden, 20.12.2026), weil die Reederei keine Daten veröffentlicht.
  Töwerland-Express (Reederei mit Sitz auf Juist, Schnellboote „Töwi“ seit 2019): Die Seite der
  Reederei nennt keine Schiffsdaten. Im Spiel gibt es deshalb drei Töwi-Boote mit geschätzten
  Werten; sobald echte Daten bekannt sind, werden sie ersetzt.

- **Ab 1.1 (Fracht):** Frisia VII (Fracht/RoPax, 53 m, Tiefgang 1,43 m, 300 t), Frisia VIII
  (RoPax, 59 m, 12 Plätze); Müllschiff „Störtebeker“ (44,6 m, Tiefgang 1,70 m).
- **Startschiff** ist das kleinste Schiff der Liste: **Inselexpress 1**.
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
- **Überfahrt** dauert 90 Spielminuten bei 12 Knoten (wie im Spiel Juist-Fähre); schnellere
  Schiffe brauchen weniger: Fahrzeit = 90 × 12 ÷ Tempo. **Schnellboote** fahren mit wenig
  Tiefgang einen direkteren Weg und brauchen 45 Minuten. Norddeich liegt außerhalb der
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

### Erste Baustufe: Wege und Häuser (Version 0.3)

Die erste spielbare Stufe auf dem Weg zu 1.0. Noch ohne Geld, Menschen und Speichern (Kreativ):

- **Bauleiste** unten mit Sandweg, Pflasterweg, Bohlenweg, Wohnhaus, Ferienhaus und Abriss.
  Nochmal Antippen oder Esc legt das Werkzeug weg. Mit gewähltem Werkzeug sind die Ruhezonen rot
  markiert. Auf dem Handy zeigt die Leiste nur Symbole.
- **Wege** liegen auf Wiese, Salzwiese, Gebüsch und Düne (nicht auf Strand, Watt, Wasser und in
  Ruhezonen, nicht unter Häusern). Ziehen mit gedrückter Maustaste legt eine Linie in L-Form
  (erst entlang der Insel, dann quer). Auf dem Touchscreen: Anfang antippen, Ende antippen, „✓“.
  Ein anderer Weg auf derselben Kachel wird ersetzt.
- **Häuser** (Wohnhaus, Ferienhaus) belegen 1 Kachel, brauchen erlaubtes Gelände und einen Weg
  auf einer der 4 Nachbarkacheln (Weganschluss). Maus: Klick setzt. Touch: tippen, dann „✓“.
  Wohnhaus 4 Zimmer, Ferienhaus 3 Zimmer (Vermieten kommt mit dem Infofenster).
- **Abriss** entfernt das Haus auf der Kachel, sonst den Weg. Ein Haus ohne Weg bleibt stehen.
- **Vorschau:** Die Kacheln unter dem Werkzeug leuchten grün (geht) oder rot (geht nicht). Geht
  es nicht, nennt ein kurzer Hinweis den Grund (z. B. „Ruhezone“, „Kein Weg daneben“).
- Karte verschieben mit gewähltem Werkzeug: rechte oder mittlere Maustaste, Tasten, ein Finger.

### Zweite Stufe: Spielstart und Speichern (Version 0.4)

- **Startbildschirm** über der Karte (die Zeit steht still): „Weiterspielen“ (nur wenn es einen
  automatischen Spielstand gibt), „Neues Spiel“, „Laden“.
- **Neues Spiel:** Modus Kreativ oder Wirtschaft (Geld wirkt erst mit der Geld-Stufe), Name der
  Bürgermeisterin bzw. des Bürgermeisters (darf leer bleiben → „Bürgermeisterin“), Speicherplatz
  1–3. Ein belegter Platz wird erst nach Rückfrage überschrieben.
- **Startort** (immer gleich): ein Sandweg vom Hafen auf dem kürzesten erlaubten Weg zum Ort, dazu
  10 Wohnhäuser und ein kleines Hotel (10 Zimmer = 20 Betten) an diesem Weg, so nah am Ort wie
  möglich. Anleger, Fähre, Strandabschnitt und Seezeichen kommen mit ihren Stufen dazu.
- **Menü** im Spiel (Knopf „☰“, Esc, wenn kein Werkzeug gewählt ist): Speichern (in den Platz des
  Spiels), Laden, Neues Spiel, Weiter. Im Menü steht die Zeit still.
- **Speichern:** ein Eintrag `dampf.toewerland.v1` im Browser mit dem automatischen Spielstand und
  den 3 Plätzen. Gespeichert werden Name, Modus, Spielzeit, Tempo, Wege und Häuser. Automatisch
  alle 2 Spieltage, beim Speichern im Menü und beim Verlassen der Seite (in den automatischen
  Stand und den Platz des Spiels). Jeder Platz zeigt Name, Tag, Jahreszeit und Jahr.
- **Kaputte Daten:** Ein Platz, der sich nicht lesen lässt, gilt als leer und zeigt „Spielstand
  beschädigt“; das Spiel stürzt nicht ab.

### Dritte Stufe: Hafen und Fahrplan (Version 0.5)

Noch ohne Fahrgäste (die kommen mit der Menschen-Stufe), ohne Wartehalle, Baggern und Geld.

- **Bauleiste mit Gruppen:** Wege, Häuser, Hafen, Abriss. Antippen einer Gruppe klappt ihre
  Werkzeuge auf (am Computer wie auf dem Handy).
- **Anleger** klein, mittel, groß (1, 2, 4 Liegeplätze). Ein Anleger belegt eine Kachel im
  **Hafenbecken** (Merkmal aus der Karte) direkt neben einem Weg.
- **Fahrrinne:** fest aus der Karte berechnet: der kürzeste Weg vom Hafenbecken zum südlichen
  Kartenrand über Wasser, das mindestens so tief ist wie das Hafenbecken (−1,60 m NHN). Die
  flachste Stelle (**Barre**) ist damit −1,60 m NHN.
- **Tide-Fenster** eines Schiffs: Zeiten, in denen der Wasserstand mindestens **Barre + Tiefgang +
  30 cm** ist. Eine Fahrt geht nur, wenn sie **von der Abfahrt bis zur Ankunft** in einem Fenster
  liegt.
- **Flotte:** Zu Beginn gehört der Gemeinde der **Inselexpress 1** am kleinen Anleger. „Schiff
  dazuholen“ zeigt alle Schiffe der Liste mit Plätzen, Tiefgang und Tempo; im Kreativ-Modus kostet
  das nichts. Es kann nur so viele Schiffe geben wie Liegeplätze. „Schiff abgeben“ geht nur ohne
  geplante Fahrten.
- **Fahrplan** (Knopf „Fahrplan“, Taste F): ein Tag als Zeitleiste 0–24 Uhr mit der Tidekurve.
  Für das gewählte Schiff sind seine Tide-Fenster grün. Planbar sind heute (ab jetzt) und die
  nächsten 2 Tage.
  - **Antippen** der Zeitleiste legt eine Fahrt an (auf 5 Minuten gerundet). Die Richtung ergibt
    sich daraus, wo das Schiff dann liegt: in Juist → „ab Juist“, sonst „ab Norddeich“.
  - **Ziehen** einer Fahrt verschiebt sie; passt sie dort nicht, springt sie zurück.
  - Antippen einer Fahrt wählt sie; „Fahrt löschen“ entfernt sie und alle späteren Fahrten dieses
    Schiffs (sonst stimmen die Richtungen nicht mehr).
  - Zwischen zwei Fahrten liegt das Schiff mindestens 15 Minuten am Anleger. Eine Fahrt, die mit
    der nächsten geplanten Fahrt nicht zusammenpasst, wird abgelehnt (mit Grund).
  - **„Vorschlag“** füllt den Rest des Tages: immer die frühestmögliche passende Fahrt.
  - **„Wie gestern“** übernimmt die Fahrten des Vortags, verschoben um den Abstand der ersten
    Hochwasser beider Tage; was dann nicht passt, fällt weg.
- **Fahrzeit** nach der Formel oben (Schnellboote 45 Minuten). Das Schiff fährt sichtbar auf der
  Fahrrinne mit seinem Namen daneben bis zum Kartenrand und kommt dort auch wieder herein; das Stück
  auf der Karte dauert ein Drittel der Fahrzeit (mit echter Geschwindigkeit wäre es nur einen
  Augenblick zu sehen). In Norddeich ist es nicht zu sehen.
- **Gespeichert** werden auch Anleger, Flotte und Fahrplan.

### Vierte Stufe: Gäste (Version 0.6)

Vom Nutzer im Chat abgenommen am 21.12.2026. Noch ohne Geld, Regler, Laune, Strand, Wartehalle und Tagesgäste; die
Einheimischen werden nur gezählt (sichtbar ab einer späteren Stufe).

- **Zimmer und Betten:** Jedes Zimmer hat 2 Betten. Hotel klein 10 Zimmer (20 Betten),
  Ferienhaus 3 Zimmer (6 Betten), beide nur für Gäste. Wohnhaus 4 Zimmer: In jedem nicht
  vermieteten Zimmer wohnt 1 Einheimische oder 1 Einheimischer. Ein neues Wohnhaus vermietet
  **1 Zimmer** (Startort: 10 Häuser → 30 Einheimische, mit dem Hotel 40 Gästebetten).
- **Hausfenster:** Ohne Werkzeug zeigt Antippen eines Hauses ein kleines Fenster: Art, Zimmer,
  Einheimische, Gäste jetzt / Betten. Beim Wohnhaus stellen „−“ und „+“ die vermieteten Zimmer
  (0–4). Ein Zimmer, in dem gerade Gäste wohnen, lässt sich erst nach deren Abreise zurücknehmen
  (Hinweis); neu gebuchte Gäste bekommen es dann nicht mehr.
- **Buchen:** Jeden Tag um 0 Uhr buchen neue Gäste freie Betten in **Paaren** (1 Zimmer = 2
  Gäste): Anzahl freie Zimmer × Saison (Sommer 100 %, Frühling und Herbst 50 %, Winter 10 %) ×
  0,4, gerundet. Die Gäste warten dann in Norddeich. Das Zufallsergebnis hängt nur vom Spielstand
  ab (gleicher Stand → gleiche Gäste). Beim Start eines neuen Spiels buchen die ersten Gäste sofort (sonst kämen
  die ersten erst am zweiten Tag).
- **Anreise:** Jede Fahrt ab Norddeich nimmt wartende Gäste mit, bis die Plätze des Schiffs voll
  sind (früheste Buchung zuerst). Wer bis Mitternacht keinen Platz bekommen hat, sagt ab; sein
  Zimmer wird wieder frei. Höchstens 5.000 Menschen auf der Insel: Dann bucht niemand mehr, und
  oben steht „Insel voll“.
- **Aufenthalt:** Jeder Gast bleibt **3–7 Nächte** (zufällig). Nach der Ankunft geht er vom
  Anleger über die Wege zu seiner Unterkunft. Einmal am Tag (zwischen 9 und 17 Uhr) macht er
  einen Spaziergang zu einer zufälligen Wegkachel und zurück.
- **Abreise:** Am Abreisetag verlässt der Gast um 8 Uhr die Unterkunft (das Zimmer ist frei),
  geht zum Anleger und wartet dort auf die nächste Fahrt ab Juist mit freien Plätzen. Fährt
  keine, wartet er weiter (über Nacht auch).
- **Gehen:** Nur auf Wegen und dem Anleger, entlang des kürzesten Wegs. Tempo je Spielminute:
  Sandweg 3 Kacheln, Bohlenweg 4, Pflasterweg 5 (Fahrräder kommen mit dem Fahrradverleih).
  Ist die Unterkunft nicht über Wege zu erreichen, geht der Gast trotzdem „querfeldein“ in
  gerader Linie (damit niemand hängen bleibt).
- **Figuren:** Gäste sind kleine Figuren aus einfachen Formen (Kopf, Körper, bunte Kleidung),
  gezeichnet nur im Bildausschnitt; im Zimmer und auf der Fähre sind sie nicht zu sehen.
  Antippen einer Figur (ohne Werkzeug) zeigt ein Fenster: ausgedachter Name, „Gast“, Unterkunft,
  „Nacht 2 von 5“, was er gerade tut (kommt an, geht zur Unterkunft, im Zimmer, spaziert, geht
  zum Hafen, wartet am Anleger).
- **Kopfzeile:** „👥 30 · 🧳 12“ (Einheimische, Gäste auf der Insel) und „🛏 28 frei“. Antippen
  zeigt dazu: wartend in Norddeich, wartend am Anleger, heute angereist/abgereist.
- **Fahrplan:** In der Fahrtenliste steht bei vergangenen Fahrten, wie viele Gäste mitgefahren
  sind; der Schiffs-Status nennt die Gäste an Bord.
- **Gespeichert** werden auch die Gäste (Name, Unterkunft, Nächte, was sie gerade tun) und die
  vermieteten Zimmer.

### Fünfte Stufe: Geld (Version 0.7)

Vom Nutzer im Chat abgenommen am 21.12.2026. Noch ohne Strand (also ohne Strandkorbmiete), Laune, Balken und
Baggern.

- **Kasse:** Nur im Modus **Wirtschaft**. Startkapital **15 Mio. €** (reicht für einen großen
  Anleger, ein zweites Schnellboot, 20 Wohnhäuser und hat dann noch gut die Hälfte übrig – Platz
  für ein mittleres Hotel, sobald es baubar ist). Der Startort (Weg, Häuser, Hotel, kleiner
  Anleger, Inselexpress 1) kostet nichts. Im Modus **Kreativ** gibt es keine Kasse; Preise und
  Regler gibt es trotzdem, sie wirken auf die Gäste.
- **Baupreise** (Wertetabelle `balance.ts`, kann beim Ausprobieren noch angepasst werden):

  | Bau                           | Preis                           | Unterhalt je Monat       |
  | ----------------------------- | ------------------------------- | ------------------------ |
  | Sandweg (je Kachel)           | 200 €                           | 2 €                      |
  | Bohlenweg (je Kachel)         | 600 €                           | 6 €                      |
  | Pflasterweg (je Kachel)       | 1.000 €                         | 4 €                      |
  | Wohnhaus                      | 250.000 €                       | 500 €                    |
  | Ferienhaus                    | 300.000 €                       | 800 €                    |
  | Anleger klein / mittel / groß | 150.000 / 400.000 / 1.000.000 € | 2.000 / 5.000 / 10.000 € |
  | Hotel (Startort)              | –                               | 3.000 €                  |

- **Schiffe:** Preis und Unterhalt je Monat nach Größe, dazu **Kosten je Fahrt** (Treibstoff,
  Mannschaft):

  | Schiffe                         | Preis      | Unterhalt | je Fahrt |
  | ------------------------------- | ---------- | --------- | -------- |
  | Töwi 1–3                        | 1 Mio. €   | 8.000 €   | 100 €    |
  | Inselexpress 1–3                | 1,5 Mio. € | 12.000 €  | 150 €    |
  | Frisia E-I, Frisia X, Frisia XI | 4 Mio. €   | 25.000 €  | 300 €    |
  | Frisia I, II, III, IV, VI, IX   | 9 Mio. €   | 50.000 €  | 600 €    |

  „Schiff abgeben“ bringt die Hälfte des Preises zurück.

- **Bauen mit Geld:** Bauen und Schiff dazuholen gehen nur, wenn die Kasse den Preis deckt; sonst
  Hinweis „Zu wenig Geld in der Kasse“. Die Vorschau nennt die Kosten (beim Weg für die ganze
  Linie). **Abriss** kostet 10 % des Baupreises. Durch Unterhalt kann die Kasse ins Minus gehen;
  dann geht nichts Neues, bis sie wieder im Plus ist (kein Verlieren).
- **Einnahmen** (in beiden Modi gerechnet, in Kreativ nur zur Anzeige):
  - **Fahrpreis** (Hin- und Rückfahrt) zahlt jeder Gast bei der Anreise.
  - **Kurtaxe** zahlt jeder Gast für jede Nacht auf der Insel (um 0 Uhr).
  - **Hafengebühr** zahlt jeder Fahrgast bei jeder Fahrt (hin und zurück).
- **Regler** (Knopf „Geld“, in beiden Modi): Kurtaxe 0–6 € (Start 4,80 €), Fahrpreis 10–60 €
  (Start 40 €), Hafengebühr 0–5 € (Start 1 €), in Schritten von 0,10 € bzw. 1 €. Die Strandkorbmiete
  kommt mit dem Strand.
- **Wirkung der Preise:** Der Preis eines Aufenthalts ist Fahrpreis + 5 × Kurtaxe + 2 ×
  Hafengebühr (Startwerte: 66 €). Die Buchungen eines Tages werden mit dem **Preisfaktor**
  66 € ÷ Preis malgenommen, begrenzt auf 0,25–1,5 (teurer → weniger Gäste, billiger → mehr).
- **Monat = 1 Spielwoche** (7 Tage). Am Monatsende (Mitternacht vor Tag 8, 15, …) wird der
  Unterhalt von Bauten und Schiffen abgebucht und ein **Monatsbericht** erstellt: Einnahmen nach
  Art, Ausgaben (Bau, Abriss, Schiffe, Unterhalt, Fahrten), Ergebnis, Kasse, dazu ein kleiner
  Balkenverlauf der letzten 8 Monate. Er erscheint als Fenster (wegklickbar) und ist im
  Geld-Fenster wieder abrufbar. In Kreativ erscheint er nicht von selbst.
- **Kopfzeile:** In Wirtschaft steht die Kasse oben („💰 15,0 Mio. €“, rot im Minus).
- **Gespeichert** werden Kasse, Regler, die laufenden Zahlen des Monats und die Berichte.

### Sechste Stufe: Strand (Version 0.8)

Vom Nutzer im Chat abgenommen am 22.12.2026. Noch ohne Laune und Balken; die Badeaufsicht wirkt deshalb vorerst
nur auf die Anreise (Zufriedenheit kommt mit der Laune).

- **Bauleiste:** neue Gruppe **Strand** mit Strandübergang, Strandabschnitt, Strandkorbverleih und
  Badeaufsicht.
- **Strandübergang** (1 Kachel): auf Düne, Wiese, Gebüsch oder Salzwiese **direkt neben Strand**
  und neben einem Weg (nicht in Ruhezonen). Gäste gehen nur über einen Übergang auf den Strand.
  Gezeichnet als Holzsteg.
- **Strandabschnitt:** Antippen einer Strandkachel legt einen Abschnitt aus **10 Strandkacheln**
  an: die angetippte und die 9 nächsten zusammenhängenden Strandkacheln, die noch zu keinem
  Abschnitt gehören (nicht in Ruhezonen, nicht im Watt). Er braucht einen Strandübergang direkt
  neben einer seiner Kacheln. Er ist hell umrandet; dort halten sich höchstens **100 Gäste**
  gleichzeitig auf.
- **Strandkorbverleih** (einmal je Abschnitt, auf einer seiner Kacheln): stellt von Frühling bis
  Herbst **50 Strandkörbe** sichtbar auf (5 je Kachel); im Winter sind sie eingelagert (nicht zu
  sehen, keine Miete). Jedes Gäste-Paar, das an den Strand kommt, mietet einen freien Korb für
  den Tag und zahlt die **Strandkorbmiete** (neuer Regler 5–20 €, Start 12 €).
- **Badeaufsicht** (einmal je Abschnitt, auf einer seiner Kacheln): kleiner Turm mit Fahne.
- **Gäste am Strand:** Von Frühling bis Herbst geht ein Gast statt des Spaziergangs an den Strand
  (zwischen 10 und 13 Uhr los), wenn es einen erreichbaren Abschnitt mit Platz gibt: über die
  Wege zum Übergang, dann auf eine Kachel des Abschnitts. Dort bleibt er 2–4 Stunden (sichtbar,
  im Korb oder auf dem Handtuch) und geht dann zurück. Im Winter und ohne Strand bleibt es beim
  Spaziergang. Das Infofenster zeigt „ist am Strand“.
- **Strandangebot und Anreise:** Die Buchungen werden zusätzlich mit dem **Strandfaktor**
  malgenommen: 0,7 ohne Abschnitt; sonst 0,7 + 0,3 × (Platz an den Stränden ÷ Gästebetten,
  höchstens 1), dazu + 0,05, wenn jeder Abschnitt einen Strandkorbverleih hat, und + 0,05, wenn
  jeder eine Badeaufsicht hat (also höchstens 1,1).
- **Startort:** dazu ein Sandweg vom Ort zum Strand (kürzester erlaubter Weg), ein
  Strandübergang an seinem Ende und ein Strandabschnitt davor (ohne Körbe und Aufsicht).
  Ältere Spielstände behalten ihren Ort ohne Strand.
- **Preise** (Wertetabelle): Strandübergang 20.000 € (Unterhalt 200 €), Strandabschnitt 50.000 €
  (1.000 €), Strandkorbverleih 80.000 € (1.500 €), Badeaufsicht 60.000 € (4.000 €). Abriss wie
  bisher 10 %; ein Abschnitt lässt sich nur ohne Verleih und Aufsicht abreißen.
- **Gespeichert** werden Übergänge, Abschnitte (mit ihren Kacheln), Verleihe und Aufsichten.

### Siebte Stufe: Laune und Balken (Version 0.9)

Vom Nutzer im Chat abgenommen am 22.12.2026. Noch ohne Umwelt, Charakter, Arbeit, Zuzug und Wegzug (die kommen
später, wenn Einheimische einzeln simuliert werden); die Laune nutzt hier nur, was es schon gibt.

- **Laune** ist eine Zahl von 0 bis 100 (Start 60) und wird aus Gründen berechnet; jeder Grund
  hat einen kurzen Text und einen Wert (z. B. „Strandkorb gemietet +5“). Gezeigt wird sie als Zahl
  mit Gesicht (😊 ab 65, 😐 ab 40, ☹️ darunter) und den Gründen.
- **Laune der Gäste** (je Gast, gilt für den ganzen Aufenthalt, Gründe sammeln sich an):
  - Strandbesuch +10, dabei Strandkorb gemietet +5, Badeaufsicht am Abschnitt +5;
    Strand voll (kein Platz mehr) −10; im Winter zählt der Strand nicht.
  - Weg vom Anleger zur Unterkunft: bis 20 Kacheln +5, über 40 Kacheln −5, über 60 −10.
  - Warten am Anleger: −5 je angefangene Stunde, höchstens −30 („Wartehalle“ kommt später).
  - Preise: (Preisfaktor − 1) × 40, also teurer = schlechter, billiger = besser (höchstens ±20).
- **Laune der Einheimischen** (je Wohnhaus, alle Bewohner gleich):
  - vermietete Zimmer im eigenen Haus: −10 je Zimmer über 1.
  - Ferienhäuser und Hotels in der Nähe (bis 3 Kacheln): je −5, höchstens −20.
  - viele Gäste: mehr als 2 Gäste je Einheimischem auf der Insel −10, mehr als 4 −20.
  - Preise für Einheimische: Fahrpreis über 40 € −1 je 2 €, Hafengebühr über 1 € −3 je €.
- **Infofenster:** Gast und Wohnhaus zeigen „Laune“ mit Gesicht, Zahl und den Gründen.
- **Balken** oben im Bild: **Gäste** (Durchschnitt der Laune aller Gäste auf der Insel),
  **Einheimische** (Durchschnitt aller Einheimischen) und im Modus Wirtschaft **Kasse**
  (50 + Ergebnis der letzten 4 Monatsberichte ÷ 10.000 €, auf 0–100 begrenzt). Jeder Balken hat
  einen Pfeil für die Tendenz (Vergleich mit dem Wert vor einem Spieltag: ↑, ↓ oder →). Antippen
  zeigt die drei häufigsten Gründe nach unten und nach oben. Ohne Gäste steht der Gäste-Balken auf
  „–“. Auf dem Handy passen die Balken in eine schmale Reihe.
- **Wirkung:** Die Gäste-Laune wirkt als **Ruf** auf die Buchungen: × (0,8 + 0,4 × Gäste-Balken
  ÷ 100), also 0,8 bis 1,2 (ohne Gäste 1). Einheimische ziehen in dieser Stufe noch nicht weg.
- **Gespeichert** werden die Laune-Gründe der Gäste und der Balkenwert vom Vortag; die Laune der
  Einheimischen wird aus dem Spielstand neu berechnet.

### Achte Stufe: Umwelt (Version 0.10)

Vom Nutzer im Chat abgenommen am 22.12.2026. Charakter, Arbeit, Zuzug und Wegzug kommen später.

- **Balken „Umwelt“** (0–100) neben den anderen Balken. Er beginnt bei 100 und sinkt durch:
  - **Häuser in der Natur:** jedes Haus auf Düne oder Salzwiese −2.
  - **Wege durch die Natur** (Düne, Salzwiese, Gebüsch), je Wegkachel: Pflasterweg −0,3,
    Sandweg −0,1, Bohlenweg −0,05 (Bohlen schonen den Boden). Strandübergänge zählen nicht (sie
    sind der richtige Weg über die Düne).
  - **Nähe zu Ruhezonen** (bis 3 Kacheln Abstand): je Haus −3, je Wegkachel −0,5.
    Gerundet auf ganze Zahlen, nicht unter 0. Der Startort liegt damit bei etwa 94. Antippen zeigt
    die Gründe mit ihrem Anteil (z. B. „Wege durch Dünen und Salzwiesen −6“).
- **Hinweis beim Bauen:** Schadet ein Bau der Umwelt, sagt der Hinweis das mit dem Wert
  (z. B. „Kosten: 250.000 € · Umwelt −2“, im Kreativ-Modus nur „Umwelt −2“).
- **Wirkung auf Gäste:** Die Buchungen werden mit 0,8 + 0,2 × Umwelt ÷ 100 malgenommen
  (0,8 bis 1). Jeder Gast bekommt bei der Ankunft den Laune-Grund „Natur“:
  (Umwelt − 70) ÷ 5, gerundet, höchstens ±10 (Startort: +5).
- **Wirkung auf Einheimische:** Laune-Grund „Natur leidet“: −5 bei Umwelt unter 70, −10 unter 50.
- **Gespeichert** wird nur der Balkenwert vom Vortag (für den Pfeil); die Umwelt selbst wird aus
  den Bauten berechnet.

### Neunte Stufe: Einheimische (Version 0.11)

Vom Nutzer im Chat abgenommen am 24.12.2026. Charakter und Fahrradverleih kommen später.

- **Jeder Einheimische ist ein eigener Mensch** mit Name (ausgedacht), Wohnung (Wohnhaus) und
  Arbeitsplatz (oder ohne Arbeit). In jedem nicht vermieteten Zimmer eines Wohnhauses wohnt
  höchstens eine Person; der Startort hat wie bisher 30 Einheimische. Die Kopfzeile zählt die
  Menschen („👥“), nicht mehr die Zimmer.
- **Arbeitsplätze** (Wertetabelle im Code):

  | Arbeitsplatz                                 | Stellen                        |
  | -------------------------------------------- | ------------------------------ |
  | Anleger klein / mittel / groß                | 3 / 6 / 10                     |
  | Schiff Töwi / Inselexpress / Frisia          | 2 / 3 / 6                      |
  | Hotel                                        | 8                              |
  | Ferienhaus                                   | 1                              |
  | Wohnhaus mit vermieteten Zimmern (Vermieten) | 1, nur für Bewohner des Hauses |
  | Strandkorbverleih / Badeaufsicht             | 3 / 2                          |

  Der Startort hat damit 24 Stellen für 30 Einheimische. Wer keine Arbeit hat, bekommt jeden Morgen
  die nächstgelegene freie Stelle (Vermieten nur im eigenen Haus). Fällt eine Stelle weg (Abriss,
  Schiff abgegeben), ist die Person wieder ohne Arbeit.

- **Tagesablauf:** Zwischen 7:30 und 8:30 gehen Berufstätige sichtbar über die Wege zur Arbeit
  (Schiffsleute zum Anleger), zwischen 16:30 und 17:30 zurück nach Hause; dazwischen sind sie bei
  der Arbeit (nicht zu sehen). Vermieter arbeiten zu Hause. Wer keine Arbeit hat, macht nachmittags
  einen Spaziergang wie die Gäste.
- **Laune** jetzt je Person: die Gründe ihres Hauses wie bisher, dazu **Arbeit +5** oder **keine
  Arbeit −10**. Der Balken „Einheimische“ ist der Durchschnitt aller Personen.
- **Zuzug:** Um 0 Uhr ziehen so viele neue Einheimische zu, wie es zugleich freie Stellen und
  freie Zimmer gibt (höchstens 5 am Tag, nur bis zur Obergrenze von 5.000 Menschen). Sie kommen mit
  der nächsten Fähre aus Norddeich (ohne Fährplätze zu belegen) und gehen zu ihrem Haus.
- **Wegzug:** Wer an 7 Tagen hintereinander um 0 Uhr eine Laune unter 30 hat, zieht weg: geht zum
  Anleger und fährt mit der nächsten Fähre. Wird in einem Haus ein Zimmer mehr vermietet, als
  Zimmer frei sind, zieht die zuletzt eingezogene Person in ein anderes Wohnhaus mit freiem
  Zimmer, sonst weg. Abriss eines Wohnhauses: die Bewohner ziehen um oder weg.
- **Infofenster:** Antippen einer Person zeigt Name, „Einheimisch“, Wohnung, Arbeit, was sie gerade
  tut und die Laune mit Gründen. Das Wohnhaus nennt die Namen seiner Bewohner.
- **Gespeichert** werden alle Einheimischen (Name, Wohnung, Arbeit, Tage mit schlechter Laune);
  ältere Spielstände bekommen Bewohner nach den freien Zimmern.

### Zehnte Stufe: Charakter (Version 0.12)

Vom Nutzer im Chat abgenommen am 24.12.2026 („Erst Charakter dann Fahrradverleih in eins durch“).
Wahrzeichen (Seezeichen, Kurhaus, Wasserturm) und Hotelgrößen kommen später.

- **Charakter** ist eine Zahl von 0 bis 100: 100 minus Abzüge, gerundet (Wertetabelle im Code):
  - **Ferienhäuser:** Anteil der Ferienhäuser an allen Wohn- und Ferienhäusern über 20 %:
    −1 je Prozentpunkt darüber.
  - **Hotels:** ab dem 3. Hotel −5 je Hotel.
  - **Mehr Gäste als Einheimische:** Gästebetten je Einheimischem (Zimmer der Wohnhäuser, die
    nicht vermietet sind) über 2: −10 je 1 darüber, höchstens −30.
  - **Zu wenig Grün:** Ein Haus, bei dem 5 oder mehr der 8 Nachbarkacheln mit Häusern
    bebaut sind, steht „eng“: −1 je engem Haus, höchstens −20.
  - Der Startort hat Charakter 100.
- **Balken „Charakter“** (auf dem Handy 🏘) zwischen Umwelt und Kasse; Antippen zeigt
  die Abzüge mit ihrem Wert (z. B. „Zu viele Ferienhäuser −12“), nach oben nichts.
- **Wirkung auf Gäste:** Beim Ankommen Laune-Grund „Inselcharakter“: (Charakter − 70) ÷ 5,
  gerundet, zwischen −10 und +6. **Buchungen** mal (0,8 + 0,2 × Charakter ÷ 100).
- **Wirkung auf Einheimische:** Laune-Grund „Insel verliert ihren Charakter“: −5 bei Charakter
  unter 70, −10 unter 50.
- **Bau-Hinweis:** Beim Ferienhaus und Hotel nennt der Hinweis die Änderung, z. B.
  „Kosten: 300.000 € · Charakter −1“ (nur wenn sich der Wert ändert).
- **Handy:** Die fünf Balken zeigen statt des Namens ein Zeichen (🧳 Gäste, 👥 Einheimische,
  🌿 Umwelt, 🏘 Charakter, 💰 Kasse) und passen in eine Reihe.
- Charakter wird aus dem Spielstand berechnet (nichts Neues zu speichern).

### Elfte Stufe: Fahrradverleih (Version 0.13)

Vom Nutzer im Chat abgenommen am 24.12.2026 (siehe oben).

- **Fahrradverleih** in der Gruppe „Wege“: 1 Kachel, braucht wie ein Haus einen Weg daneben.
  Kosten 150.000 €, Unterhalt 1.000 € im Monat. **30 Räder** je Verleih, **2 Stellen** für
  Einheimische.
- **Ausleihen:** Gäste, deren Unterkunft höchstens 20 Kacheln (über die Wege gezählt: Luftlinie in
  Kacheln) von einem Verleih entfernt ist, leihen morgens beim ersten Losgehen (Strand oder
  Spaziergang) ein Rad für den Tag, solange Räder frei sind. Jedes Paar zahlt die **Radmiete**
  (neuer Regler, 5–20 € je Rad und Tag, Start 10 €; Einnahme „Radmiete“) für beide Räder.
- **Schneller:** Mit Rad sind Gäste auf Wegen **3× so schnell** (querfeldein nicht). Beim Ankommen
  mit Koffer und beim Abreisen fahren sie nicht.
- **Laune:** Gäste mit Rad bekommen „Fahrrad +3“.
- **Karte:** Der Verleih ist ein kleines Haus mit Rädern davor; Gäste mit Rad sieht man mit einem
  kleinen Rad unter der Figur.
- **Infofenster:** Verleih zeigt „Räder verliehen: X / 30“; ein Gast mit Rad zeigt „Fahrrad: ja“.
- Gespeichert wird der Verleih wie ein Haus und bei den Gästen, ob sie heute ein Rad haben.

### Handbuch (Version 0.15)

Vom Nutzer im Chat abgenommen am 24.12.2026. Wunsch im Chat: ein Handbuch als PDF und Webseite, das sich mit
neuen Funktionen und Fehlerbehebungen mitändert.

- **Zwei Formen, ein Inhalt:** eine Webseite unter `/games/toewerland/handbuch/` und dieselbe
  Seite als PDF (A4) zum Herunterladen und Ausdrucken unter
  `/games/toewerland/handbuch/toewerland-handbuch.pdf`. Beide werden aus derselben Quelle gebaut
  (`npm run handbuch -w games/toewerland`, HTML/CSS, mit dem vorhandenen Chromium als PDF
  gedruckt wie das Magazin). Der Text im PDF bleibt auswählbar.
- **Für wen:** Kinder ab etwa 8 Jahren und ihre Eltern. Kurze Sätze, echte Spielbilder,
  Tabellen und Tipp-Kästen. Dampf-Farben wie auf der Startseite. Funktioniert auf dem Handy ohne
  seitliches Scrollen.
- **Kapitel:**
  1. Willkommen auf Juist: Worum geht es, Ziel (alle Balken im Gleichgewicht)
  2. Spiel starten, speichern, Kreativ oder Wirtschaft
  3. Bedienung mit Maus, Tastatur und Finger; Tempo und Pause
  4. Die Insel und Ebbe und Flut (Pegel, Hoch- und Niedrigwasser)
  5. Hafen, Schiffe und Fahrplan (welches Schiff wann fahren kann)
  6. Bauen: Wege, Häuser, Strand, Fahrradverleih, Abriss – mit Preistabelle
  7. Gäste: Buchen, Anreise, Strand, Rad, Laune
  8. Einheimische: Wohnung, Arbeit (Stellen-Tabelle), Zuzug, Wegzug
  9. Geld: Einnahmen, Ausgaben, Regler, Monatsbericht
  10. Die fünf Balken: woraus sie sich ergeben und was sie bewirken
  11. Tipps für Bürgermeisterinnen und Bürgermeister
  12. Was ist neu? (alle Einträge des Änderungsprotokolls)
  13. Quellen (OpenStreetMap, PEGELONLINE) und Impressum-Hinweis
- **Aktualisiert sich mit:**
  - **Zahlen aus dem Code:** Preise, Unterhalt, Regler-Spannen, Schiffe, Stellen, Balken-Regeln
    und Grenzwerte werden beim Bauen aus den Wertetabellen des Spiels gelesen, nicht von Hand
    abgeschrieben.
  - **Was ist neu:** kommt aus dem `changelog` in `game.json`; Titel und Fußzeile nennen die
    Version und das Datum des Stands.
  - **Spielbilder** werden beim Bauen aus dem laufenden Spiel aufgenommen.
  - **Prüfung „Handbuch aktuell“** (Unit-Test): Die gebaute Seite trägt einen Fingerabdruck
    ihres Inhalts. Passt er nicht mehr zu Code und Änderungsprotokoll, schlägt der Test fehl –
    dann muss `npm run handbuch` laufen und das Ergebnis mit committet werden.
  - **Prüfung „Alles erklärt“** (Unit-Test): Jedes Bauwerkzeug, jeder Balken, jeder Regler und
    jede Einnahme muss im Handbuch vorkommen; ein neues Werkzeug ohne Handbuchtext lässt den Test
    fehlschlagen.
- **Im Spiel:** Im Menü (☰) gibt es „📖 Handbuch“; es öffnet die Webseite in einem neuen Tab.
  Auf der Webseite steht oben ein Knopf „Als PDF herunterladen“ und ein Link „Zurück zum Spiel“.

### Inselzeitung (Version 0.16)

Vom Nutzer im Chat abgenommen am 25.12.2026, nach Spieler-Feedback `fb_bxug09ip` (Wunsch: eine Zeitung im Spiel).

- **Der Töwer-Kurier** erscheint einmal je Monat (= jede Spielwoche), am Monatsende zusammen mit
  dem Monatsbericht, **in beiden Modi** (auch in Kreativ). Er öffnet sich als Fenster im
  Zeitungslook (Papierfarbe, Titelzeile mit Ausgabe-Nummer und Datum, Spalten); die Zeit läuft
  dabei weiter wie beim Monatsbericht. Erst der Kurier, nach dem Schließen der Monatsbericht.
- **Knopf „📰 Zeitung“** in der Bauleiste zeigt die neueste Ausgabe wieder; mit „◀ ▶“ blättert
  man in den letzten **8 Ausgaben**. Vor der ersten Ausgabe: „Die erste Ausgabe erscheint am Ende
  des Monats.“
- **Inhalt** – alles aus dem eigenen Spiel der vergangenen Woche, kein Zufallstext ohne Anlass:
  - **Aufmacher** (große Schlagzeile mit Unterzeile): das wichtigste Ereignis der Woche nach
    fester Rangfolge: Insel voll → Wegzug von Einheimischen → stärkster Balken-Absturz (ab −10)
    → Zuzug → größter Bau der Woche (Anleger, neues Schiff, Strandabschnitt, Fahrradverleih,
    mehrere Häuser) → Gäste-Rekord → sonst „Ruhige Woche auf Juist“.
  - **Meldungen** (3–5 kurze Texte): neue Bauten (zusammengefasst, z. B. „3 neue Ferienhäuser“),
    Abrisse, Zuzug und Wegzug mit Namen, angereiste Gäste der Woche, Gäste, die keinen Platz auf
    der Fähre bekamen und abgesagt haben, die längste Wartezeit am Anleger, voller Strand.
  - **Stimmen von der Insel:** ein Gast und eine Einheimische bzw. ein Einheimischer mit kurzem
    Satz zum häufigsten Grund ihrer Laune (z. B. Strandkorb gemietet → „Der Strandkorb war
    herrlich!“, Langes Warten → „Zwei Stunden am Anleger – nie wieder!“). Je Laune-Grund gibt
    es einen festen Satz (Tabelle im Code); der Name ist die echte Spielfigur.
  - **Kasten „So geht es der Insel“:** alle Balken mit Wert und Pfeil im Vergleich zur letzten
    Ausgabe.
  - **Kasten „Gezeiten“:** das erste Hoch- und Niedrigwasser der kommenden 3 Tage.
  - **Nur Wirtschaft:** eine Meldung zur Kasse („Gemeinde macht 120.000 € Gewinn“ bzw. Verlust).
- **Gleicher Spielstand → gleiche Zeitung:** Wahl von Figuren und Sätzen hängt nur vom
  Spielstand ab (wie bei den Gästen).
- **Gespeichert** werden die Ereignisse der laufenden Woche und die letzten 8 Ausgaben; ältere
  Spielstände starten ohne Ausgaben.
- **Handbuch:** neues Kapitel „Die Inselzeitung“; die Prüfung „Alles erklärt“ verlangt es.

### Läden und Wahrzeichen (Version 0.17)

Vom Nutzer im Chat abgenommen am 25.12.2026, nach Spieler-Feedback `fb_j5s4zunm` (Wunsch: Spielzeugladen,
Blumenladen, Restaurants, Apotheke, Leuchtturm und das Kurhaus). Wahrzeichen sind wie im Spec
oben **angelehnt an die echten**, keine exakten Nachbauten.

- **Bauleiste:** neue Gruppe **Ort** mit Spielzeugladen, Blumenladen, Restaurant, Apotheke,
  Leuchtturm und Kurhaus.
- **Läden** (je 1 Kachel, Weg daneben, beliebig oft):

  | Laden          | Preis     | Unterhalt | Stellen | Wirkung                                                                                              |
  | -------------- | --------- | --------- | ------- | ---------------------------------------------------------------------------------------------------- |
  | Spielzeugladen | 200.000 € | 800 €     | 2       | Ziel für Spaziergänge der Gäste: „Im Spielzeugladen gestöbert +3“                                    |
  | Blumenladen    | 150.000 € | 600 €     | 2       | Ziel für Spaziergänge; Einheimische bis 5 Kacheln: „Blumen um die Ecke +3“                           |
  | Restaurant     | 400.000 € | 1.500 €   | 4       | Gäste gehen abends (18–20 Uhr) essen: „Lecker gegessen +5“; höchstens 20 Gäste je Abend              |
  | Apotheke       | 300.000 € | 1.000 €   | 2       | Einheimische: „Apotheke auf der Insel +5“ (mindestens eine auf der Insel), sonst „Keine Apotheke −5“ |
  - Gäste wählen für ihren Spaziergang mit 50 % einen erreichbaren Laden (bis 30 Kacheln) statt
    einer zufälligen Wegkachel; jeder Laden-Grund zählt je Aufenthalt einmal.
  - **Einnahme „Gewerbesteuer“:** je Ladenbesuch eines Gasts 2 €, je Restaurantbesuch 4 €
    (fest, ohne Regler).
  - Läden zählen für die Nachbarn der Einheimischen nicht als Ferienhaus/Hotel und nicht für den
    Charakter-Grund „Zu wenig Grün“.

- **Wahrzeichen** (je **genau einmal** baubar, Weg daneben):

  | Wahrzeichen | Fläche        | Preis      | Unterhalt | Stellen | Wirkung                                                                                                                                                 |
  | ----------- | ------------- | ---------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Leuchtturm  | 1 Kachel      | 1,5 Mio. € | 3.000 €   | 1       | rot-weißer Turm mit Leuchtfeuer (leuchtet immer, solange es keine Nacht im Spiel gibt); Charakter +5; Ziel für Spaziergänge: „Am Leuchtturm gewesen +5“ |
  | Kurhaus     | 3 × 2 Kacheln | 8 Mio. €   | 20.000 €  | 20      | großes weißes Hotel am Strand mit **50 Zimmern (100 Betten)**; Charakter +10; Buchungen × 1,1 („Das Kurhaus lockt Gäste“)                               |
  - Das Kurhaus muss **direkt hinter einer Düne oder am Strandübergang** stehen (höchstens 3
    Kacheln vom Strand). Es zählt nicht zu „Viele Hotels“ im Charakter.
  - Nach dem Bau ist das Werkzeug ausgegraut („Steht schon“). Abriss geht wie bei anderen Bauten.

- **Darstellung:** einfache Iso-Häuschen mit erkennbarem Schild bzw. Farbe (Spielzeug bunt,
  Blumen grün mit Blumenkästen, Restaurant mit Terrasse, Apotheke mit rotem A). Leuchtturm rot-weiß
  gestreift, Kurhaus weiß mit vielen Fenstern und flachem Dach.
- **Zeitung:** Ein neues Wahrzeichen wird zur Schlagzeile („Das Kurhaus ist eröffnet!“, Rang
  direkt nach „Zuzug“); neue Läden erscheinen in den Meldungen.
- **Handbuch:** Die neuen Werkzeuge, die Gewerbesteuer und die Laune-Gründe erscheinen dort (die
  Prüfung „Alles erklärt“ verlangt es).
- **Gespeichert** werden Läden und Wahrzeichen wie andere Häuser; der Restaurantbesuch und die
  Laden-Gründe der Gäste mit den Gästen.
- **Später (nicht in 0.17):** Wasserturm, Seezeichen am Hafen, weitere Ladenarten.

### Flugplatz und Zeitungsname (Version 0.18)

Vom Nutzer im Chat abgenommen am 27.12.2026, nach Spieler-Feedback `fb_nirikxx2` (Wunsch: in der Gruppe „Ort“ einen Flughafen bauen
und im Fahrplan Flugzeuge holen) und `fb_om00sygg` (Wunsch: die Zeitung soll „Juister
Klatschblatt“ heißen; Umbenennung vom Nutzer im Chat entschieden am 27.12.2026). Juist hat
wirklich einen kleinen Inselflugplatz; er ist **angelehnt an den echten**, kein genauer Nachbau.

**Zeitungsname**

- Die Inselzeitung heißt ab jetzt **„Juister Klatschblatt“** (Fenster, Titelzeile, Knopf-Hinweis,
  Handbuch, Bilder im Handbuch). Inhalt und Regeln bleiben wie in Version 0.16. Gespeicherte
  Ausgaben erscheinen einfach unter dem neuen Namen.

**Flugplatz**

- **Bauleiste:** In der Gruppe **Ort** neues Werkzeug **„Flugplatz“**, **genau einmal** baubar
  (wie die Wahrzeichen; danach ausgegraut „Steht schon“).
- **Fläche:** Landebahn **16 × 2 Kacheln** (240 m, verkürzt wie die Fahrzeiten) mit kleinem
  Abfertigungsgebäude an einem Ende; längs oder quer drehbar (Taste R bzw. Knopf „Drehen“). Nur
  auf **Wiese oder Salzwiese**, nicht in Ruhezonen, Weg neben dem Gebäude.
- **Kosten (Wirtschaft):** 3 Mio. €, Unterhalt 10.000 € je Monat; 3 Stellen.
- **Umwelt −5** (Hinweis beim Bauen) und **Fluglärm:** Einheimische, deren Wohnhaus höchstens
  8 Kacheln von der Landebahn entfernt ist, bekommen den Laune-Grund „Fluglärm −5“.
- **Abstellplätze:** Am Flugplatz stehen höchstens **3 Flugzeuge**.

**Flugzeuge (Inselflieger)**

- **„Flugzeug dazuholen“** erscheint neben „Schiff dazuholen“, sobald der Flugplatz steht. Eigene
  Pixelbilder, nur eine Nummer am Rumpf, **keine Logos und keine Namen** echter Fluggesellschaften.

  | Flugzeug             | Plätze | Preis     | Unterhalt | Flugzeit |
  | -------------------- | -----: | --------- | --------- | -------: |
  | Kleiner Inselflieger |      4 | 300.000 € | 2.000 €   |   10 min |
  | Inselflieger         |      9 | 800.000 € | 5.000 €   |   10 min |
  | Großer Inselflieger  |     16 | 1,5 Mio € | 9.000 €   |   12 min |

- „Flugzeug abgeben“ geht nur ohne geplante Flüge (wie bei Schiffen). Im Kreativ-Modus kostet
  nichts.

**Fahrplan mit Flügen**

- Im Fahrplan stehen Flugzeuge in derselben Auswahl wie Schiffe (mit ✈ statt ⛴). Statt der
  Tide-Fenster gilt für Flugzeuge das **Flugfenster 8–20 Uhr** (die Tide spielt keine Rolle); es
  ist grün wie ein Tide-Fenster.
- Flüge gehen **Juist → Norddeich** bzw. **Norddeich → Juist**, angelegt, verschoben und gelöscht
  wie Fahrten; zwischen zwei Flügen steht das Flugzeug mindestens 15 Minuten. „Vorschlag“ und
  „Wie gestern“ funktionieren auch für Flugzeuge (ohne Verschieben um die Tide).
- **Sichtbar:** Das Flugzeug rollt auf der Landebahn an, hebt ab, fliegt nach Südosten über das
  Watt bis zum Kartenrand und kommt dort wieder herein (wie die Schiffe); ab 0.19 landet es
  sichtbar auf dem Flugplatz Norddeich.

**Gäste und Einheimische im Flugzeug**

- Flugplätze zählen wie Fährplätze: Gäste, Einheimische und Tagesgäste füllen zuerst die Fähren,
  dann die Flüge (Reihenfolge nach Abfahrtszeit). Wer keinen Platz bekommt, sagt ab wie bisher.
- **Flugpreis:** fest **3 × Fahrpreis** (kein eigener Regler). Gäste, die fliegen, bekommen den
  Laune-Grund „Mit dem Inselflieger gekommen +5“.
- Einnahme „Flugpreise“ im Monatsbericht (nur Wirtschaft).

**Zeitung, Handbuch, Speichern**

- Der Bau des Flugplatzes wird zur Schlagzeile („Juist hebt ab: Der Flugplatz ist eröffnet!“,
  Rang wie ein Wahrzeichen); Flugzeuge erscheinen in den Meldungen wie neue Schiffe.
- **Handbuch:** Flugplatz, Flugzeuge, Flugfenster, Fluglärm und Flugpreis werden erklärt (die
  Prüfung „Alles erklärt“ verlangt es).
- **Gespeichert** werden Flugplatz, Flugzeuge und Flüge wie Anleger, Flotte und Fahrten.
- **Später (nicht in 0.18):** Rettungshubschrauber, Wetter (Flüge fallen bei Sturm aus).

### Hafen Norddeich (Version 0.19)

Vom Nutzer im Chat abgenommen am 27.12.2026 (Güterverkehr wie beschrieben, mit Wirkung). Wunsch des Nutzers: Norddeich soll mit dabei sein – der
Hafen bzw. das Festland mit Norddeich und dem **Flugplatz Norddeich** sollen **zu sehen** sein,
dazu Infos zu Fährzeiten, Touristen und Güterverkehr per Schiff.

**Ansicht „Norddeich“ (zweite Karte, nur zum Ansehen)**

- Norddeich liegt gut 10 km südöstlich vom Juister Hafen. Statt die Inselkarte bis dorthin zu
  verlängern (sie würde etwa viermal so groß und langsamer), gibt es eine **zweite, kleine Karte**
  in derselben Iso-Grafik: **etwa 200 × 120 Kacheln** (3 × 1,8 km, 1 Kachel = 15 m) um den
  Fährhafen Norddeich.
- **Daten aus OpenStreetMap** (ODbL, wie die Insel, aufbereitet mit `data-tools/`, Ergebnis im
  Repo): Küstenlinie, Deich, Hafenbecken mit Molen, Watt, Wiesen, Wohngebiet als Fläche, Straßen
  und Bahngleise (Bahnhof Norddeich Mole) als Linien, Fähranleger, Parkplätze und der
  **Flugplatz Norddeich** mit Landebahn. Gebäude werden als einfache Iso-Blöcke gezeichnet
  (kein genauer Nachbau). Gezeiten und Wasserstand wie auf Juist (gleicher Pegel).
- **Nicht bebaubar:** Auf dieser Karte baut man nichts; Bauleiste und Abriss sind ausgeblendet.
- **Umschalten:** Knopf **„⚓ Norddeich“** bzw. „🏝 Juist“ (Taste N) wechselt die Karte; Antippen
  des Kartenrands, an dem die Schiffe verschwinden, springt ebenfalls nach Norddeich. Die
  Simulation läuft auf beiden Karten weiter.
- **Fahrten sichtbar:** Ein Schiff, das Juist am Kartenrand verlässt, kommt nach der Hälfte der
  Fahrzeit am Rand der Norddeich-Karte herein, fährt durch die Hafeneinfahrt an den Anleger und
  legt dort an (umgekehrt genauso). Flugzeuge landen und starten sichtbar auf dem **Flugplatz
  Norddeich** und fliegen bis zum Kartenrand.
- **Menschen sichtbar:** Wartende Gäste, Einheimische und Tagesgäste stehen als Figuren an der
  Wartehalle bzw. am Flugplatz (zusammengefasst, höchstens 60), steigen beim Ablegen ein und
  kommen bei der Ankunft aus Juist heraus und gehen zum Bahnhof oder Parkplatz.
- **Abfahrtstafel** (Kasten oben in der Norddeich-Ansicht, antippbar für mehr): die nächsten 6
  Fahrten und Flüge ab Norddeich und die nächsten 6 Ankünfte aus Juist mit Uhrzeit, Schiff bzw.
  Flugzeug, freien Plätzen und Status („pünktlich“, „fährt gerade“, „liegt in Norddeich“), dazu
  das Ende des nächsten Tide-Fensters.
- **Ansicht (0.19.1):** Start mit Fahrwasser, Hafen und Ort; weiter herauszoomen als auf Juist,
  bis die ganze Norddeich-Karte zu sehen ist. Die Kästen lassen sich mit „📋 Tafel ausblenden“
  einklappen (auf schmalen Bildschirmen erst eingeklappt), damit Hafen und Fahrwasser frei sind.
  Seit 0.19.2 rückt die Startansicht so, dass das ganze Fahrwasser links neben den offenen Kästen
  liegt; reicht der Platz nicht, startet sie eine Stufe weiter herausgezoomt.
- **Touristen-Kasten:** wartende Gäste und Einheimische (getrennt; Tagesgäste, sobald es sie im
  Spiel gibt), wie viele heute
  noch einen Platz bekommen und wie viele heute schon abgesagt haben; Hinweis, wenn die Plätze
  nicht reichen („42 Gäste finden heute keinen Platz – plane mehr Fahrten“).
- Antippen eines Schiffs oder Flugzeugs zeigt wie auf Juist sein Infofenster.
- Quellenangabe „© OpenStreetMap-Mitwirkende“ auch auf dieser Karte.

**Güterverkehr per Schiff** (vorgezogener, einfacher Teil von Etappe 1.1)

- **Waren:** Läden, Restaurants, Hotels und Kurhaus brauchen **Waren** (Lebensmittel und
  Ladengut, eine gemeinsame Menge in Tonnen). Verbrauch je Tag: Hotel 0,2 t, Restaurant 0,3 t,
  Laden 0,1 t, Kurhaus 1 t; Wohnhäuser 0,05 t.
- **Güterhalle am Hafen Juist:** neues Werkzeug in der Gruppe Hafen (2 × 2 Kacheln, höchstens
  10 Kacheln vom Anleger entfernt und mit Weg daneben – der Startanleger liegt draußen im Wasser;
  einmal baubar, Lager 50 t). Ohne Güterhalle kommen die Waren „irgendwie“ an (wie bisher, keine
  Wirkung).
- **Frachtschiffe:** „Schiff dazuholen“ bietet zusätzlich **Frisia VII** (Fracht, 300 t, Tiefgang
  1,43 m) und **Frisia VIII** (RoPax, 12 Plätze und 60 t) aus der Schiffsliste an. Ihre Fahrten
  plant man im Fahrplan wie andere Fahrten (auch an die Tide gebunden).
- **Ablauf:** Fahrten ab Norddeich bringen so viele Waren, wie Platz im Lager ist; die
  Güterhalle verteilt sie jeden Morgen um 6 Uhr. Fehlen Waren, bekommen Gäste den Laune-Grund
  „Leere Regale −5“ (Läden, Restaurant) bzw. „Frühstück fehlt −5“ (Hotel, Kurhaus).
- **In der Ansicht „Norddeich“:** Kisten auf dem Kai zeigen die bereitstehenden Waren; ein
  Kasten „Güter“ nennt Lagerstand in Juist mit Reichweite in Tagen und die nächsten
  Frachtfahrten.
- **Geld (Wirtschaft):** Güterhalle 600.000 €, Unterhalt 3.000 €; die Betriebe zahlen je Tonne
  40 € „Frachtgeld“ als Einnahme.
- **Sichtbar:** Kisten an Deck der Frachtschiffe; Lastenräder bringen sie von der Güterhalle zu
  den Betrieben (nur Bild, keine eigene Simulation).
- **Zeitung:** Meldung bei leerem Lager („Leere Regale auf Juist!“) und bei der ersten Frachtfahrt.
- **Handbuch:** Kapitel „Norddeich und Güter“.
- **Gespeichert** werden Lager, Waren in Norddeich und Frachtfahrten.
- **Weiter in 1.1:** Müll, Wertstoffhof, Kutschen, Pferdestall.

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
- **Einnahmen (Regler), in Euro, an echten Preisen orientiert.** Echter Gästebeitrag auf Juist
  (2025): 4,80 € je Nacht in der Hauptsaison, 3 € in der Nebensaison, Kinder 6–13 Jahre die
  Hälfte, bis 5 Jahre frei, im Januar/Februar beitragsfrei; Tagesgäste 2,40 € bzw. 1,50 €.
  Startwerte der Regler: Kurtaxe 4,80 €, Fahrpreis 40 €, Hafengebühr 1 €, Strandkorb 12 €.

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
| später  | Rettungshubschrauber, Seenotretter-Station, Sturmflut und Küstenschutz (Flugplatz vorgezogen in 0.18)                                              |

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
  Spring- und Nipptiden. Prüfliste: die 120 gemessenen Hoch- und Niedrigwasser am Pegel Norderney
  Riffgat (19.11.–20.12.2026); mindestens 75 % liegen höchstens 20 Minuten und alle höchstens
  40 Minuten neben der Rechnung (der Rest ist Wetter: Windstau kennt keine Gezeitenrechnung). Grenze vom Nutzer im Chat
  abgenommen am 20.12.2026.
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
- **TW-AK-29** (Stufe 0.3) Wege ziehen: Eine gezogene Linie legt Wege in L-Form auf alle
  erlaubten Kacheln dazwischen; auf verbotenen Kacheln (Ruhezone, Wasser, Strand, Haus) entsteht
  kein Weg; Abriss entfernt Haus vor Weg.
- **TW-AK-30** (Stufe 0.3) Bauleiste und Vorschau: Werkzeug wählen und weglegen, grüne/rote
  Vorschau, Hinweis mit Grund; auf dem Handy mit Antippen und „✓“ bedienbar.
- **TW-AK-31** (Stufe 0.4) Spielstart: Startbildschirm mit Weiterspielen/Neues Spiel/Laden;
  neues Spiel legt den immer gleichen Startort an (Weg vom Hafen zum Ort, 10 Wohnhäuser, Hotel).
- **TW-AK-32** (Stufe 0.4) Speichern: Neuladen der Seite und „Weiterspielen“ stellen Tag, Uhrzeit,
  Wege, Häuser, Name und Modus wieder her; Speichern/Laden über die 3 Plätze; kaputte Daten
  zeigen „Spielstand beschädigt“ ohne Absturz.
- **TW-AK-33** (Stufe 0.5) Hafen: Anleger nur im Hafenbecken neben einem Weg; der Startort hat
  einen kleinen Anleger mit dem Inselexpress 1; Schiffe fahren sichtbar mit Namen auf der
  Fahrrinne; mehr Schiffe als Liegeplätze gehen nicht.
- **TW-AK-34** (Stufe 0.6) Betten: Wohnhaus 4 Zimmer, 1 vermietet beim Bau, einstellbar 0–4;
  Hotel und Ferienhaus nur Gäste; 2 Betten je Zimmer; Einheimische = nicht vermietete Zimmer.
- **TW-AK-35** (Stufe 0.6) Gäste: Buchen nur freie Zimmer, abhängig von der Saison; Anreise nur
  mit einer Fahrt ab Norddeich und höchstens so viele wie Plätze; Aufenthalt 3–7 Nächte; Abreise
  nur mit einer Fahrt ab Juist, sonst Warten am Anleger; nie mehr als 5.000 Menschen.
- **TW-AK-36** (Stufe 0.6) Figuren: Gäste laufen sichtbar über die Wege; Antippen zeigt Name,
  Unterkunft, Nächte und was sie tun; Gäste und vermietete Zimmer werden gespeichert.
- **TW-AK-37** (Stufe 0.7) Kasse: Wirtschaft startet mit 15 Mio. €; Bauen, Abriss und Schiffe
  kosten nach der Wertetabelle; ohne genug Geld geht kein Bau; im Minus geht nichts Neues; Kreativ
  hat keine Kasse.
- **TW-AK-38** (Stufe 0.7) Einnahmen und Regler: Fahrpreis bei Anreise, Kurtaxe je Nacht,
  Hafengebühr je Fahrt; höhere Preise senken die Buchungen (Preisfaktor), niedrigere erhöhen sie.
- **TW-AK-39** (Stufe 0.7) Monatsbericht: Nach jeder Spielwoche wird der Unterhalt abgebucht und
  ein Bericht mit Einnahmen, Ausgaben und Verlauf gezeigt; Kasse und Regler werden gespeichert.
- **TW-AK-40** (Stufe 0.8) Strand bauen: Übergang nur neben Strand und Weg; ein Abschnitt hat
  10 zusammenhängende Strandkacheln neben einem Übergang; Verleih und Aufsicht je einmal je
  Abschnitt; der Startort hat Weg, Übergang und Abschnitt am Strand.
- **TW-AK-41** (Stufe 0.8) Strandkörbe: 50 sichtbare Körbe von Frühling bis Herbst, im Winter
  keine; Gäste-Paare mieten einen Korb und zahlen die Strandkorbmiete (Regler).
- **TW-AK-42** (Stufe 0.8) Gäste gehen außer im Winter an den Strand (höchstens 100 je Abschnitt)
  und kommen zurück; mehr Strand erhöht die Buchungen (Strandfaktor); alles wird gespeichert.
- **TW-AK-43** (Stufe 0.9) Gäste-Laune: Strand, Korb und Aufsicht heben sie, langer Weg,
  Warten am Anleger, voller Strand und hohe Preise senken sie; das Infofenster zeigt Zahl, Gesicht
  und Gründe.
- **TW-AK-44** (Stufe 0.9) Einheimischen-Laune je Wohnhaus: sinkt mit vermieteten Zimmern,
  Ferienhäusern/Hotels in der Nähe, vielen Gästen und hohen Fahrpreisen/Hafengebühren.
- **TW-AK-45** (Stufe 0.9) Balken Gäste, Einheimische und (nur Wirtschaft) Kasse mit Tendenzpfeil
  und Gründen; der Ruf (Gäste-Balken) wirkt auf die Buchungen; alles wird gespeichert.
- **TW-AK-46** (Stufe 0.10) Umwelt-Balken: Häuser auf Düne/Salzwiese, Wege durch die Natur (je
  nach Wegart) und Bauten nahe Ruhezonen senken ihn; Abriss hebt ihn wieder; der Bau-Hinweis
  nennt den Schaden.
- **TW-AK-47** (Stufe 0.10) Die Umwelt wirkt auf Buchungen, Gäste-Laune („Natur“) und
  Einheimischen-Laune („Natur leidet“).
- **TW-AK-48** (Stufe 0.11) Einheimische als Personen mit Name, Wohnung und Arbeit; Stellen nach
  der Tabelle, Startort 30 Einheimische und 24 Stellen; Infofenster für Personen.
- **TW-AK-49** (Stufe 0.11) Tagesablauf: morgens sichtbar zur Arbeit, nachmittags zurück; ohne
  Arbeit Spaziergang; Laune mit „Arbeit“ bzw. „keine Arbeit“.
- **TW-AK-50** (Stufe 0.11) Zuzug bei freien Stellen und Zimmern per Fähre; Wegzug nach 7 Tagen
  schlechter Laune; Umzug bei zu vielen vermieteten Zimmern; alles wird gespeichert.
- **TW-AK-51** (Stufe 0.12) Charakter-Balken mit Abzügen nach der Tabelle; Startort 100; Wirkung
  auf Buchungen, Gäste- und Einheimischen-Laune; Bau-Hinweis bei Ferienhaus und Hotel; auf dem
  Handy fünf Balken in einer Reihe.
- **TW-AK-52** (Stufe 0.13) Fahrradverleih bauen; Gäste in der Nähe leihen Räder (höchstens 30),
  zahlen Radmiete und sind auf Wegen 3× so schnell; Laune „Fahrrad“; Infofenster; gespeichert.
- **TW-AK-53** (Stufe 0.15) Handbuch als Webseite und PDF mit allen Kapiteln; Zahlen aus dem
  Code, „Was ist neu“ aus dem Änderungsprotokoll; Prüfungen „Handbuch aktuell“ und „Alles
  erklärt“; Menüpunkt im Spiel; Webseite auf dem Handy ohne seitliches Scrollen.
- **TW-AK-54** (Stufe 0.16) Töwer-Kurier am Monatsende in beiden Modi mit Aufmacher nach
  Rangfolge, Meldungen, Stimmen, Balken- und Gezeiten-Kasten (Kasse nur in Wirtschaft);
  Knopf „📰 Zeitung“ mit den letzten 8 Ausgaben; gleicher Stand → gleiche Zeitung; Ausgaben werden
  gespeichert; Handbuch-Kapitel vorhanden.
- **TW-AK-55** (Stufe 0.17) Gruppe „Ort“ mit vier Läden und zwei Wahrzeichen; Gäste besuchen
  Läden und Restaurant mit Laune-Gründen, Gewerbesteuer als Einnahme; Apotheke und Blumenladen
  wirken auf Einheimische; Leuchtturm und Kurhaus je einmal baubar mit Charakter-Bonus, Kurhaus
  mit 100 Betten nahe am Strand und Buchungs-Bonus; Zeitung und Handbuch nennen sie.
- **TW-AK-56** (Stufe 0.18) Die Zeitung heißt überall „Juister Klatschblatt“ (Fenster, Handbuch);
  „Töwer-Kurier“ kommt im Spiel und im Handbuch nicht mehr vor.
- **TW-AK-57** (Stufe 0.18) Flugplatz in der Gruppe „Ort“: genau einmal, 16 × 2 Kacheln auf Wiese
  oder Salzwiese, nicht in Ruhezonen; Umwelt −5 und „Fluglärm −5“ für Wohnhäuser bis 8 Kacheln;
  Kosten und Unterhalt nur in Wirtschaft; gespeichert.
- **TW-AK-58** (Stufe 0.18) Flugzeuge: dazuholen nur mit Flugplatz, höchstens 3; Flüge im Fahrplan
  nur im Flugfenster 8–20 Uhr, unabhängig von der Tide; Mindestpause 15 min; „Vorschlag“ und
  „Wie gestern“ gehen.
- **TW-AK-59** (Stufe 0.18) Fahrgäste nutzen Flugplätze nach den Fähren; Flugpreis = 3 × Fahrpreis
  als Einnahme; Laune-Grund „Mit dem Inselflieger gekommen +5“; Schlagzeile zur Eröffnung;
  Handbuch erklärt alles.
- **TW-AK-61** (Stufe 0.19) Ansicht „Norddeich“: eigene OSM-Karte mit Hafen, Deich, Bahnhof und
  Flugplatz Norddeich, nicht bebaubar; Umschalten per Knopf und Taste N; Schiffe kommen sichtbar
  an und legen ab, Flugzeuge landen und starten auf dem Flugplatz Norddeich; wartende Menschen als
  Figuren; Abfahrtstafel und Touristen-Kasten stimmen mit der Simulation überein; Quellenangabe.
- **TW-AK-62** (Stufe 0.19) Güter: Güterhalle einmal baubar nah am Anleger; Frisia VII/VIII bringen
  Waren nach Tide-Fahrplan bis zum Lagerlimit; Verteilung um 6 Uhr nach Verbrauchstabelle; ohne
  Waren die Laune-Gründe; Frachtgeld als Einnahme; Zeitung, Handbuch, Speichern.
- **TW-AK-60** (E2E Desktop, Stufe 0.18) Flugplatz bauen, Flugzeug dazuholen, einen Flug in den
  Fahrplan legen, vorspulen: das Flugzeug startet sichtbar und Gäste kommen damit an.

## Offene Punkte

Alle Fragen sind im Chat beantwortet. Diese Punkte brauchen Netzzugang (u. a. `de.wikipedia.org`)
und werden vor dem Bauen geprüft und hier nachgetragen:

1. **Gezeiten-Quelle:** ✅ erledigt (Pegel Norderney Riffgat, siehe [Tide](#tide); Prüfliste für
   TW-AK-04 liegt bei den Tests). Lizenz laut Nutzungsbedingungen von PEGELONLINE:
   **Datenlizenz Deutschland – Zero 2.0** (freie Nutzung, auch verändert). Quellenangabe
   „Pegeldaten: WSV, PEGELONLINE“ steht trotzdem im Spiel. Auch der Töwerland-Express zeigt auf
   seiner Seite diesen Pegel an.
2. **Tiefen des Watts:** offene Tiefendaten des Wattenmeers suchen (Lizenz!); sonst Schätzung aus
   OSM (siehe Karte).
3. **Schiffsliste:** ✅ Norden-Frisia geprüft (siehe [Schiffe](#schiffe)). Töwerland-Express:
   drei Töwi-Boote mit geschätzten Werten (Entscheidung des Nutzers im Chat, 20.12.2026).
4. **Juist-Fakten und Preise:** ✅ geprüft (Wikipedia): Juist ist ca. 17 km lang und 500–900 m
   breit, hat **1.081 Einwohner** (amtlich, 2021er Fortschreibung) und hatte **2024 99.868 Gäste
   mit 604.589 Übernachtungen** (im Mittel gut 6 Nächte); in der Hochsaison bis zu viermal so
   viele Gäste wie Einheimische. Kein Campingplatz; Jugendherberge mit 300 Betten im Loog;
   Müllabfuhr und Fracht mit Pferdefuhrwerken und Lastenrädern; Kurbeitrag heißt auf Juist
   „Gästebeitrag“ (TöwerCard). Für das Spiel: Gäste bleiben im Mittel 6 Nächte.
   Gästebeitrag ✅ (Seite der Gemeinde, siehe [Geld](#geld)). Offen: echte Fahrpreise
   (Ticketseite der Reederei liegt auf einer anderen Adresse) und Strandkorbmiete; bis dahin
   gelten die Startwerte der Regler.

## Nicht-Ziele (Version 1.0)

- Keine Frachtschiffe, kein Müll, keine Kutschen, keine Versorgungsnetze, keine Dienste (kommen später).
- Kein Verlieren, keine Wahl, kein Zeugnis, keine Aufgaben.
- Keine Tag-/Nacht-Grafik, kein Wetter, kein Ton, keine drehbare Karte.
- Kein Mehrspieler, kein Online-Speichern.
- Keine Grafiken, Logos oder Texte aus anderen Spielen oder von Reedereien.
