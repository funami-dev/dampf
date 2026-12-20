# Spiel: Töwerland – Bürgermeister von Juist

**Status:** Entwurf (Version 1.0 – Kern)
**Slug:** `toewerland`
**Name:** „Töwerland“ (Untertitel „Bürgermeister von Juist“; früherer Arbeitstitel „Sim Juist“)

> Entstanden aus der Spielidee „Sim Juist“ des Nutzers. Die Grundentscheidungen wurden im Chat in
> mehreren Fragerunden getroffen (siehe [Entscheidungen](#entscheidungen-aus-dem-chat)). Offene
> Punkte für die zweite Fragerunde stehen am Ende unter [Offene Fragen](#offene-fragen).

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
| Wahrzeichen  | angelehnt an die echten (keine exakten Nachbauten); in 1.0 nur das Seezeichen am Hafen         |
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
- **Höhe/Tiefe je Kachel** (für die Tide): Wasser und Watt haben eine Tiefe bezogen auf das
  mittlere Niedrigwasser. Quelle siehe [Offene Fragen](#offene-fragen).
- **Bebaubar** sind Wiese, Salzwiese (mit Umweltabzug), Düne (mit großem Umweltabzug) und Strand
  (nur Strandbauten). **Ruhezonen des Nationalparks** (aus OSM-Schutzgebietsgrenzen) sind gesperrt
  und farbig umrandet sichtbar, wenn ein Bauwerkzeug aktiv ist.

## Tide

- **Echte Gezeiten:** Der Wasserstand wird aus **harmonischen Gezeitenkonstanten** für den Pegel
  Norddeich/Juist berechnet (reine Rechnung im Spiel, kein Netz nötig). Das ergibt realistische
  halbtägige Tiden (ca. 12 h 25 min), die täglich später kommen, und Spring- und Nipptiden.
- **Zeitachse:** Die Spieluhr läuft auf einer festen erfundenen Zeitachse (Startdatum siehe
  [Offene Fragen](#offene-fragen)); jeder Spieltag hat die Tide, die an diesem Tag wirklich wäre.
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

- **Verschlickung:** Gebaggerte Kacheln werden langsam wieder flacher (Unterhalt durch erneutes
  Baggern). Werte siehe [Offene Fragen](#offene-fragen).

### Schiffe

- **Alle Schiffe der Reederei Norden-Frisia und des Töwerland-Express** stehen zur Auswahl. Die
  Liste mit Namen, Plätzen und Tiefgang wird vor der Abnahme geprüft; bekannt aus dem Spiel
  Juist-Fähre sind Frisia I, II, III, IV, VII, VIII, IX und E-I.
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
- Gäste **bleiben 3–7 Nächte**, gehen zu Fuß oder radeln zu Unterkunft, Strand und Hafen und reisen
  per Fähre wieder ab. Ohne Platz auf der Fähre warten sie in der Wartehalle (Laune sinkt).
- **Tagesgäste** kommen morgens mit der Fähre und fahren abends zurück (nur wenn der Fahrplan das
  erlaubt).
- **Laune** steigt mit Strand, Strandkorb, Badeaufsicht, kurzen Wegen, Umwelt und Charakter; sie
  sinkt mit langen Wegen, Warten am Hafen, vollen Stränden und hohen Preisen.

## Geld

- **Kreativ:** Kasse unbegrenzt; alle Preise und Regler gibt es trotzdem, sie wirken auf Gäste und
  Einheimische. Der Balken „Kasse“ ist ausgeblendet.
- **Wirtschaft:** Startkapital (Wert offen), Kasse kann ins Minus gehen; dann kann man nichts Neues
  bauen, bis sie wieder im Plus ist (kein Verlieren).
- **Einnahmen (Regler):** Kurtaxe je Gast und Nacht, Hafengebühr je Passagier, Fahrpreis,
  Strandkorbmiete. Zu hoch → weniger Gäste, unzufriedene Einheimische (bei Hafengebühr/Fahrpreis).
- **Ausgaben:** Bau, Unterhalt der Gebäude und Schiffe, Baggern.
- **Monatsbericht** (Länge eines Monats siehe [Offene Fragen](#offene-fragen)) mit Einnahmen, Ausgaben und
  kleinem Verlauf.

## Bewertung (Balken)

Oben im Bild eine Leiste mit Balken (0–100), jeweils mit Pfeil für die Tendenz. Antippen zeigt die
wichtigsten Gründe.

| Balken       | Ab Version | Woraus er sich ergibt                                                       |
| ------------ | ---------- | --------------------------------------------------------------------------- |
| Umwelt       | 1.0        | bebaute Dünen und Salzwiesen, Wege durch Natur, Nähe zu Ruhezonen           |
| Charakter    | 1.0        | Ferienhäuser- und Großhotel-Anteil, Verhältnis Gäste zu Einheimischen, Grün |
| Einheimische | 1.0        | Durchschnitt der Laune aller Einheimischen                                  |
| Gäste        | 1.0        | Durchschnitt der Laune aller Gäste                                          |
| Kasse        | 1.0        | nur Wirtschaft: Einnahmen minus Ausgaben der letzten 4 Wochen               |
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
5. In den Bildbeschreibungen werden **keine anderen Spiele, Marken oder Künstler** genannt. Der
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
| 1.3     | Dienste: Polizeiwache, Feuerwache (freiwillig), Kirche, Restaurants, Läden; Wahrzeichen                                                            |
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
- **TW-AK-21** Leistung: Mit 1.500 Einheimischen und 3.000 Gästen läuft die Simulation bei 4× auf
  einem mittleren Tablet mit mindestens 30 Bildern/s (Ausschnitt-Zeichnen).
- **TW-AK-22** (E2E Desktop) Neues Spiel starten, einen Weg und ein Wohnhaus bauen, Zimmer
  vermieten, eine Fahrt in den Fahrplan ziehen, mit Test-Hilfe vorspulen, Gäste kommen an.
- **TW-AK-23** (E2E Mobile 375 × 667) Bauleiste, Fahrplan, Tempo, Menü sichtbar und bedienbar.
- **TW-AK-24** Fokusverlust pausiert; Quellenangabe „© OpenStreetMap-Mitwirkende“ sichtbar.

## Offene Fragen

Für die zweite Fragerunde (vor der Abnahme):

1. **Gezeiten-Quelle:** Woher kommen die harmonischen Konstanten mit passender Lizenz? Vorschlag:
   aus offenen Pegeldaten (z. B. PEGELONLINE, Datenlizenz Deutschland) selbst ausrechnen. Prüfen,
   welcher Pegel (Norddeich Hafen, Juist?) und welche Lizenz.
2. **Tiefen des Watts:** Für sichtbares Trockenfallen braucht jede Kachel eine Höhe. Gibt es offene
   Tiefendaten (z. B. Küstendaten von Bund/Ländern), oder schätzen wir sie aus OSM-Flächen
   (Priel tief, Watt flach ansteigend)?
3. **Startdatum der Zeitachse** für die Gezeiten (z. B. echtes heutiges Datum beim Spielstart oder
   fest der 21. März 2027).
4. **Schiffsliste:** genaue Namen, Plätze, Tiefgang und Tempo aller Schiffe von Norden-Frisia und
   Töwerland-Express prüfen (Netzzugang nötig). Dürfen Frachtschiffe in 1.0 schon kaufbar sein,
   auch wenn sie erst ab 1.1 Fracht fahren?
5. **Name:** „Töwerland“ (Spiel) und „Töwerland-Express“ (Schiff) – stört die Ähnlichkeit?
6. **Monat:** Was ist ein Monat im verkürzten Jahr (z. B. 1 Woche)? Wie oft kommt der Bericht?
7. **Zahlen:** Startkapital, Baupreise, Unterhalt, Kurtaxe-Spanne (echt ca. 3–4 € je Nacht?),
   Fahrpreis-Spanne, wie stark Preise die Nachfrage senken.
8. **Gäste je Jahreszeit:** Wie stark schwankt die Nachfrage (z. B. Sommer 100 %, Frühling/Herbst
   50 %, Winter 10 %)?
9. **Höchstzahl Menschen:** Gibt es eine Obergrenze (z. B. 10.000), damit es flüssig bleibt?
10. **Bild-KI:** Welche Bild-KI nutzt du (beeinflusst Größe und Art der Bildbeschreibungen)? Wie
    viele Bilder pro Abend sind realistisch (bestimmt, wie fein die Bildliste wird)?
11. **Juist-Fakten:** Zahlen (Einwohner, Gästebetten, Kurbeitrag, Inselmaße) aus dem
    Wikipedia-Artikel prüfen, sobald `de.wikipedia.org` erreichbar ist.
12. **Wahrzeichen in 1.0:** Nur das Seezeichen, oder schon Kurhaus und Wasserturm als Deko?

## Nicht-Ziele (Version 1.0)

- Keine Fracht, kein Müll, keine Kutschen, keine Versorgungsnetze, keine Dienste (kommen später).
- Kein Verlieren, keine Wahl, kein Zeugnis, keine Aufgaben.
- Keine Tag-/Nacht-Grafik, kein Wetter, kein Ton, keine drehbare Karte.
- Kein Mehrspieler, kein Online-Speichern.
- Keine Grafiken, Logos oder Texte aus anderen Spielen oder von Reedereien.
