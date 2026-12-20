# Spiel: Mein Hilden

**Status:** Abgenommen (Version 2.0 – Miniatur-Stadt) · Abgenommen (Version 2.1 – Zu Fuß) · Abgenommen (Version 2.2 – Boden) · Abgenommen (Version 2.3 – Ortsbus O3) · Abgenommen (Version 2.4 – Haltestellen)
**Slug:** `hilden`
**Name:** „Mein Hilden“

> **Version 2.0 ersetzt das Spiel 1.x** (von Hand gebautes Raster, Matti, Berufe). Vorbild ist die
> Idee hinter essen3d.de: die ganze Stadt als **Miniatur zum Drehen, Zoomen und Entdecken**, gebaut
> aus offenen Daten. Wir übernehmen nur die Idee und dieselben offenen Datenquellen – **keinen Code,
> keine Grafiken, kein Design** von dort.

## Zweck

Ganz Hilden als freundliche 3D-Miniatur im Browser: alle Gebäude mit echten Dachformen, Straßen,
Parks, Wasser, Gleise und Bäume. Man schaut aus der Vogelperspektive, dreht, zoomt und findet die
eigene Straße. Keine Aufgaben, keine Punkte, kein Zeitdruck – nur Erkunden.

## Ausschnitt

- **Das ganze Stadtgebiet Hilden** (Stadtgrenze aus OpenStreetMap, ca. 26 km²) plus ein schmaler
  Rand drumherum, der zur Stadtgrenze hin ausgeblendet wird.
- Ausdrücklich enthalten (Abnahme): die **ganze Hofstraße**, die **Wilhelm-Busch-Schule an der
  Verlach** und die **ganze Mittelstraße**; außerdem Alter Markt mit Reformationskirche, Bahnhof
  Hilden, Stadtpark und die Itter.

## Daten (offen, mit Quellenangabe)

| Was                                                       | Quelle                             | Lizenz                                   |
| --------------------------------------------------------- | ---------------------------------- | ---------------------------------------- |
| Gebäude mit Dachform (LoD2)                               | Geobasis NRW (opengeodata.nrw.de)  | Datenlizenz Deutschland – Zero 2.0       |
| Straßen, Wege, Plätze, Gleise, Grün, Wasser, Bäume, Namen | OpenStreetMap (über Overture Maps) | ODbL 1.0 („© OpenStreetMap-Mitwirkende“) |

- **Aufbereitung vorab** mit Python-Skripten im Spiel-Ordner (`games/hilden/data-tools/`), nicht
  im Browser:
  herunterladen, in Meter um einen festen Mittelpunkt umrechnen, Gebäude vereinfachen (Wände +
  Dachflächen, keine Fenster-Geometrie), in **Kacheln von 500 m × 500 m** zerlegen und kompakt
  speichern (`games/hilden/public/data/`). Die Daten liegen im Repo, damit Build und Tests ohne
  Netz laufen.
- **Größe:** alle Kacheln zusammen höchstens **15 MB** (komprimiert übertragen deutlich weniger);
  eine einzelne Kachel höchstens 1,5 MB.
- **Gelände:** Hilden ist flach – alles steht auf einer Ebene (kein Höhenmodell).
- **Keine Adressen und Hausnummern**, keine Personen- oder Firmendaten. Beschriftet werden nur
  Straßennamen, Plätze, Parks, Gewässer, Bahnhof, Kirchen und Schulen (Namen aus OpenStreetMap).
- **Quellen & Lizenzen** stehen im Spiel (Menü) und dauerhaft klein unten im Bild
  („© OpenStreetMap-Mitwirkende · Geobasis NRW“).

## Darstellung (eigener Miniatur-Stil)

- **Gebäude:** helle, warme Wandfarben (leicht variiert), Dächer nach Form: Steildächer
  ziegelrot/braun, Flachdächer grau. Weiche Beleuchtung mit Schatten der Sonne.
- **Boden:** Straßen hellgrau mit etwas breiteren Hauptstraßen, Fußgängerzonen und Plätze
  pflasterfarben, Parks/Wiesen grün, Wald dunkler grün, Wasser blau, Gleise als dunkle Linien.
- **Bäume:** runde Low-Poly-Bäume in einigen Grüntönen, wo OSM Bäume, Baumreihen oder Wald hat.
- **Wahrzeichen** (Reformationskirche, Bahnhof) bekommen ein kleines Sternchen-Symbol und beim
  Antippen einen kurzen Info-Text (eigener, kindgerechter Satz).
- **Beschriftungen:** Straßennamen erscheinen erst beim Heranzoomen, Ortsnamen (Stadtteile,
  Parks) schon von weiter weg; nie überlappend.
- **Flüssig auch auf dem Handy:** Es werden nur Kacheln im Blickfeld geladen und gezeichnet; weit
  entfernte Kacheln vereinfacht (ohne Bäume, ohne kleine Gebäude). Ziel: ≥ 30 Bilder/s auf einem
  mittleren Handy, Start (erstes Bild) unter 5 s.

## Tag und Nacht

- Die Sonne steht wie **jetzt in Hilden** (echte Uhrzeit, Sonnenstand aus Datum/Uhrzeit).
- **Abends und nachts** wird es dunkler und bläulich; in vielen (nicht allen) Fenstern geht warmes
  Licht an (Leuchtflächen auf den Wänden, keine echte Fenster-Geometrie); Straßen bekommen
  Lichtpunkte entlang der Wege.
- Im Menü: **Schieberegler „Tageszeit“** (0–24 Uhr) und „Jetzt“ (zurück zur echten Zeit).
- **Kein Wetter** in diesem Schritt.

## Bedienung

| Aktion          | Maus / Tastatur                    | Touch                            |
| --------------- | ---------------------------------- | -------------------------------- |
| Verschieben     | linke Maustaste ziehen / W A S D   | ein Finger ziehen                |
| Drehen / Neigen | rechte Maustaste ziehen / Q E, R F | zwei Finger drehen / schieben    |
| Zoomen          | Mausrad / + −                      | zwei Finger auseinander/zusammen |
| Ort antippen    | Klick                              | Tippen                           |
| Menü            | Esc                                | Knopf „Menü“                     |

- Die Kamera bleibt über Hilden (nicht unter den Boden, nicht zu weit weg, nicht aus dem
  Stadtgebiet heraus).
- **Die Adresse merkt sich die Ansicht:** `#x,y,höhe,neigung,drehung` – ein geteilter Link
  öffnet genau diesen Blick. Ohne Angabe: Blick schräg von oben auf die Innenstadt.
- **„Orte“ im Menü:** Liste zum Hinspringen (Alter Markt, Mittelstraße, Hofstraße, Bahnhof,
  Stadtpark, Wilhelm-Busch-Schule, Itter …); die Kamera fliegt weich dorthin.
- Alle Bedienelemente im sicheren Bereich (MANIFEST-AK-08).

## Speicherung

`localStorage` (`dampf.hilden.v2`): letzte Ansicht und gewählte Tageszeit. Alte Spielstände
(`dampf.hilden.v1`, Haus/Sterne) werden nicht mehr gebraucht und beim Start gelöscht.

## Technik

- Three.js + Vite wie bisher. Kachel-Format: eigenes kompaktes Binärformat (Positionen als
  16-Bit-Ganzzahlen relativ zur Kachel, Farben/Dachart als Index), dazu eine kleine
  `index.json` (Kacheln, Grenzen, Orte, Beschriftungen).
- Je Kachel werden Gebäude zu **einem Mesh** zusammengefügt, Bäume als **Instancing**.
- Reine Logik (Kachel-Auswahl nach Kamera, Koordinaten-Umrechnung, Sonnenstand, Link-Format,
  Speicherung) als testbares TypeScript.
- Das Datenskript ist nur bei Datenupdates nötig (Netz: opengeodata.nrw.de und der öffentliche
  Overture-Maps-Speicher auf Amazon S3, der die OSM-Daten fertig nach Ausschnitt filterbar
  bereitstellt – der öffentliche Overpass-Server war dafür zu überlastet).
- Straßen bekommen zusätzlich zu den OSM-Laternen etwa alle 35 m einen Lichtpunkt.

## Zu Fuß unterwegs (Version 2.1)

Neben der Vogelperspektive gibt es einen zweiten Modus: Man geht mit einem kleinen Männchen auf
Augenhöhe durch die Straßen. Die Gebäude bleiben dieselben 3D-Gebäude wie von oben.

- **Hineinspringen:** Knopf „🚶 Zu Fuß“ (oben, neben „Menü“). Das Männchen erscheint auf dem
  Weg/der Straße, die der Bildmitte am nächsten liegt; die Kamera fährt weich hinunter. Knopf
  „🗺️ Von oben“ bringt zurück in die Vogelperspektive über die Stelle, an der man gerade steht.
- **Ansicht:** Standard ist die **Ego-Sicht** (Augenhöhe 1,6 m, Blickwinkel etwas weiter als von
  oben). Mit „👀 Schulterblick“ (Taste V) sieht man das Männchen von schräg hinten; die Kamera
  rückt vor Hauswänden näher heran, damit sie nicht in Gebäuden steckt.
- **Das Männchen:** eigene, einfache Low-Poly-Figur (Kopf, Körper, Arme, Beine) mit
  Laufbewegung; in der Ego-Sicht nicht zu sehen.
- **Bewegung:** Gehen ca. 1,4 m/s, Rennen ca. 4 m/s. Das Männchen kann **nicht durch Häuser**
  laufen (Wände aus den Gebäudedaten, es rutscht an Wänden entlang); Straßen, Plätze, Wiesen und
  Wege sind frei begehbar. Das Gebiet endet am Rand der Kacheln.
- **Bedienung zu Fuß:**

  | Aktion        | Maus / Tastatur                       | Touch                     |
  | ------------- | ------------------------------------- | ------------------------- |
  | Gehen         | W A S D / Pfeile                      | Joystick links unten      |
  | Rennen        | Umschalt                              | Joystick ganz ausdrücken  |
  | Umschauen     | Maus ziehen (links oder rechts) / Q E | rechte Bildhälfte wischen |
  | Schulterblick | V                                     | Knopf „👀“                |
  | Zurück        | Esc → Menü, Knopf „🗺️ Von oben“       | Knopf „🗺️ Von oben“       |

- **Beschriftungen zu Fuß:** Straßenschilder-Stil – nur Namen der nahen Straßen (bis ca. 60 m) und
  der nahen Orte; ★-Wahrzeichen zeigen ihren Info-Text, wenn man davorsteht (bis ca. 25 m).
- **Tag und Nacht** gelten genauso; nachts leuchten Fenster und Laternen auf Augenhöhe.
- **Darstellung:** In der Nähe immer volle Gebäude und Bäume; Sichtweite zu Fuß ca. 700 m mit
  Dunst. Die Wände bekommen von Nahem keine neue Geometrie (weiter nur die gemalten Fenster).
- **Link und Speicherung:** Zu Fuß steht im Link `#zu-fuss,x,y,blickrichtung`; ein solcher Link
  startet direkt zu Fuß an dieser Stelle. Gespeichert wird der zuletzt benutzte Modus mit Position
  (`dampf.hilden.v2` bleibt, neues Feld `walk`).
- **Technik:** Kollision als reine, testbare Logik: Wände aller geladenen Kacheln als Strecken
  (aus den Dachkanten wie beim Zeichnen), das Männchen als Kreis (Radius 0,3 m), Wegschieben und
  Entlangrutschen. Startpunkt-Suche „nächster begehbarer Punkt auf einer Straße“ ebenfalls als
  Logik (aus den Straßen- und Wegeflächen, die schon in den Kacheln liegen).

## Realistischerer Boden (Version 2.2)

Vor allem zu Fuß soll der Boden nach Stadt aussehen statt nach einfarbigen Flächen. Alles bleibt
im eigenen Miniatur-Stil (keine Fotos), Daten weiter aus OpenStreetMap.

- **Gehwege mit Bordstein:** Entlang von Straßen in bebauten Gebieten (Wohn-, Sammel- und
  Hauptstraßen) wird beidseitig ein ca. 2,5 m breiter Gehweg erzeugt – nicht an Feldwegen,
  Autobahnen, Fußgängerzonen und nicht über Häuser oder Wasser. Er liegt **12 cm höher** als die
  Fahrbahn und hat eine sichtbare Bordsteinkante. Das Männchen geht auf dem Gehweg entsprechend
  höher (kein Stolpern, keine Kollision mit der Kante).
- **Fahrbahnmarkierungen:** gestrichelte weiße Mittellinie auf Haupt- und Sammelstraßen;
  **Zebrastreifen** dort, wo OSM einen markierten Überweg (Zebra, Ampel, „marked“) kennt,
  quer zur Straße.
- **Oberflächen mit Struktur** (berechnet im Shader, keine Bilder): Asphalt mit feinem Korn und
  leichten Flecken, **Pflaster** in Fußgängerzonen und auf Plätzen sowie auf Wegen, die OSM als
  gepflastert kennt, **Gehwegplatten** mit Fugen, Gras/Wiese mit Farbflecken, Wasser mit leichtem
  Schimmer. Die Struktur ist nur in der Nähe sichtbar und verblasst mit der Entfernung – von oben
  bleibt die Miniatur ruhig wie bisher.
- **Kleine Dinge am Straßenrand** (aus OSM, nur in der Nähe gezeichnet): Laternenmasten (mit dem
  Licht oben drauf), Bänke, Poller, Mülleimer und Brunnen als einfache Low-Poly-Formen.
- **Größe und Tempo:** Die Daten wachsen um höchstens 4 MB (Gesamtgrenze bleibt 15 MB, je Kachel
  1,5 MB); zu Fuß weiter flüssig auf dem Handy (Kleinkram nur im Umkreis von ca. 150 m).

## Ortsbus O3 nach Fahrplan (Version 2.3)

Wunsch im Chat: Der Ortsbus **O3** fährt als 3D-Modell durch die Stadt – zur echten Uhrzeit nach
Fahrplan, ähnlich wie auf travic.app.

- **Datenquelle:** offener Fahrplan für Deutschland von **gtfs.de** (Daten von DELFI e.V.,
  Nahverkehr frei). Ein Werkzeug in `games/hilden/data-tools/` holt nur die Linie O3 (Rheinbahn)
  heraus: Haltestellen (Name, Lage), Fahrten mit Abfahrtszeiten je Haltestelle und Verkehrstage.
  Ergebnis: eine kleine Datei `public/data/o3.json` (Ziel ≤ 300 kB). Quellenangabe im Spiel:
  „Fahrplan: DELFI e.V. / gtfs.de (CC BY 4.0)“ – Lizenz der Daten:
  Creative Commons Namensnennung 4.0 (laut gtfs.de).
- **Linienweg:** Die Fahrplandaten haben keine Linienwege. Der Weg zwischen zwei Haltestellen wird
  beim Bauen über das Straßennetz der Karte gesucht (kürzester Weg auf befahrbaren Straßen) und als
  Linie in `o3.json` gespeichert.
- **Aktualität:** Der freie Fahrplan gilt nur etwa einen Monat im Voraus. Ein monatlicher
  GitHub-Ablauf (am 1. und 15. des Monats) holt ihn neu, erhöht die Version (PATCH, Neuigkeit
  „Neuer Fahrplan für den Ortsbus O3“) und öffnet einen PR (Merge wie immer nur auf Zuruf). Liegt das Datum
  außerhalb der Daten, fährt kein Bus, und im Menü steht „Fahrplan veraltet“ – keine ausgedachten
  Fahrten.
- **Bus in der Welt:** schlichter 12-m-Stadtbus (eigenes Low-Poly-Modell, keine Firmenlogos),
  vorne Anzeige „O3 Erika-Siedlung“ bzw. „O3 Verwaltungsinstitut“. Er folgt dem Linienweg, hält an
  den Haltestellen (zwischen Ankunft und Abfahrt), fährt dazwischen gleichmäßig und dreht sich in
  Fahrtrichtung. Nachts mit Scheinwerfern und hellen Fenstern. Alle gerade fahrenden Busse sind zu
  sehen (laut Fahrplan höchstens etwa 8 gleichzeitig).
- **Zeit:** Die Busse fahren zur echten Uhrzeit (deutsche Zeit) – auch wenn der Tageszeit-Regler
  verstellt ist (der ändert nur das Licht).
- **Haltestellen:** zu Fuß ein kleines grünes „H“-Schild mit Namen; von oben nichts Zusätzliches.
- **Antippen** eines Busses: „O3 → Erika-Siedlung · nächster Halt Stadtpark“.
- **Menü:** neuer Eintrag „🚌 Bus O3 finden“ fliegt zum nächsten fahrenden Bus (bzw. „Gerade fährt
  kein O3.“).
- **Später (nicht in 2.3):** Verspätungen in Echtzeit (der Echtzeit-Feed von gtfs.de enthält
  Verspätungen für den O3, ist aber 15 MB groß und müsste über den Dampf-Worker gefiltert werden),
  weitere Linien.

## Haltestellen auf der Karte (Version 2.4, Feedback `fb_si23r5ju`)

Alle Bushaltestellen sind zu sehen – mit Haltestellen-Schild und, wo OpenStreetMap eines
einträgt, mit Wartehäuschen.

- **Daten:** Bushaltestellen aus OpenStreetMap (über Overture Maps, wie die übrigen Kartendaten)
  im Gebiet: Lage, Name (ohne Ziffern, wie bei den anderen Beschriftungen) und ob es ein
  Wartehäuschen gibt. Im Spielgebiet (Hilden mit Rand) sind es rund 190 Haltestellen, etwa 120 mit Häuschen
  (korrigiert beim Bauen: die 480 galten für den ganzen Download-Ausschnitt). Findet sich neben
  der Straße kein freier Platz (Fahrbahn oder Gebäude im Weg), bleibt das Häuschen weg.
  Sie kommen in `index.json` als `stops` (Ziel: höchstens +30 kB). Alle Linien, nicht nur der O3.
- **Zu Fuß und von oben aus der Nähe** (wie der Kleinkram, also innerhalb von etwa 150 m):
  - **Schild:** das grüne H-Schild mit Namen (wie beim O3).
  - **Wartehäuschen:** kleines 3D-Häuschen (Dach, Glaswände hinten und an der Seite, Bank),
    längs zur nächsten Straße ausgerichtet, mit der offenen Seite zur Fahrbahn, etwas von der
    Fahrbahn zurückgesetzt. Keine Kollision beim Gehen (man läuft wie bei Bänken hindurch).
- **Von weiter oben** (bis etwa 500 m Höhe): ein kleines rundes grünes „H“ als Markierung an der
  Haltestelle; Antippen zeigt „🚏 Haltestelle Stadtpark“ und, wenn dort der O3 hält, „Linie O3“.
  Höher oben keine Markierungen (zu voll).
- **O3-Haltestellen:** Liegt eine OSM-Haltestelle höchstens 40 m von einer O3-Haltestelle mit
  gleichem Namen, wird nur ein Schild gezeigt (das OSM-Schild, mit „Linie O3“ beim Antippen).
- Quellenangabe bleibt: OpenStreetMap-Mitwirkende (ODbL).

## Akzeptanzkriterien

- **HI-AK-20** (Vitest, Daten) Die Kacheln decken das ganze Stadtgebiet ab; es gibt mindestens
  10.000 Gebäude; alle Kacheln zusammen ≤ 15 MB, jede ≤ 1,5 MB; die Daten enthalten keine
  Hausnummern/Adressen.
- **HI-AK-21** (Vitest, Daten) Hofstraße und Mittelstraße sind in ganzer Länge enthalten und
  beschriftet; Wilhelm-Busch-Schule, Alter Markt, Reformationskirche, Bahnhof Hilden, Stadtpark
  und Itter sind als Orte vorhanden und liegen im abgedeckten Gebiet.
- **HI-AK-22** (Vitest) Kachel-Auswahl: Aus Kameraposition und Blickfeld werden genau die
  sichtbaren Kacheln gewählt; ferne Kacheln in einfacher Stufe; Kamera-Grenzen werden eingehalten.
- **HI-AK-23** (Vitest) Link-Format: Ansicht → `#x,y,h,neigung,drehung` → Ansicht ergibt
  dasselbe; kaputte Angaben → Startansicht.
- **HI-AK-24** (Vitest) Sonnenstand: Mittags im Sommer steht die Sonne hoch im Süden, nachts
  unter dem Horizont; Fensterlichter nur bei Dämmerung/Nacht.
- **HI-AK-25** (E2E Desktop) Start ohne Fehler; Gebäude sind sichtbar (Test-Hook: Anzahl
  gezeichneter Kacheln/Gebäude > 0); Ziehen, Drehen und Zoomen ändern die Ansicht; die Adresse
  ändert sich mit; Neuladen mit dem Link zeigt dieselbe Ansicht.
- **HI-AK-26** (E2E Mobile 375×667) Ein Finger verschiebt, zwei Finger zoomen; Knopf „Menü“
  sichtbar und bedienbar; Quellenangabe unten sichtbar.
- **HI-AK-27** (E2E) „Orte“ → „Hofstraße“ fliegt dorthin (Kameraziel nahe der Hofstraße);
  „Wilhelm-Busch-Schule“ ebenso.
- **HI-AK-28** (E2E) Tageszeit-Regler auf 22 Uhr → dunkel, Fensterlichter an (Test-Hook);
  „Jetzt“ → zurück zur echten Zeit.
- **HI-AK-29** (E2E) Antippen der Reformationskirche zeigt ihren Info-Text.
- **HI-AK-12** Fokusverlust pausiert die Darstellung (spart Akku).

- **HI-AK-30** (Vitest) Kollision: Das Männchen kommt nicht durch eine Wand, rutscht schräg an ihr
  entlang und bleibt in freien Bereichen unbehindert; Startpunkt liegt auf einer Straße und nicht
  in einem Gebäude.
- **HI-AK-31** (Vitest) Link `#zu-fuss,x,y,richtung` ↔ Zustand; kaputt → Vogelperspektive.
- **HI-AK-32** (E2E Desktop) „Zu Fuß“ → Ego-Sicht auf Augenhöhe; W bewegt vorwärts, Maus ziehen
  dreht den Blick; gegen eine Hauswand laufen bleibt davor stehen; „Von oben“ → zurück in die
  Vogelperspektive über der aktuellen Stelle.
- **HI-AK-33** (E2E Mobile) Joystick bewegt, Wischen rechts dreht den Blick; Knöpfe im sicheren
  Bereich; „👀“ schaltet in den Schulterblick (Männchen sichtbar) und zurück.
- **HI-AK-34** (E2E) Vor der Reformationskirche erscheint ihr Info-Text; ein Link
  `#zu-fuss,…` startet zu Fuß an dieser Stelle.

- **HI-AK-35** (Vitest, Daten) Gehwege: Entlang der Hofstraße gibt es Gehwegflächen, an der
  Mittelstraße (Fußgängerzone) nicht; Gehwege überlappen keine Gebäude; Daten insgesamt
  ≤ 15 MB, je Kachel ≤ 1,5 MB.
- **HI-AK-36** (Vitest) Bordstein: Aus Gehweg-Dreiecken entstehen Kanten nur am Rand (nicht innen);
  Bodenhöhe zu Fuß ist auf dem Gehweg 0,12 m, auf der Fahrbahn 0.
- **HI-AK-37** (Vitest, Daten) Markierungen und Kleinkram: Es gibt Zebrastreifen, Mittellinien,
  Bänke und Laternen in den Daten; ein Zebrastreifen liegt quer zur Straße.
- **HI-AK-38** (E2E) Zu Fuß werden Gehwege, Markierungen und Kleinkram gezeichnet (Test-Hook:
  Anzahl > 0); von oben aus großer Höhe wird kein Kleinkram gezeichnet.

Die alten Kriterien HI-AK-01 bis HI-AK-11 (Raster, Matti, Haus, Berufe) entfallen mit 2.0.

- **HI-AK-39** (Vitest) O3-Daten: Haltestellen Verwaltungsinstitut, Hilden S, Stadtpark und
  Erika-Siedlung vorhanden und im Gebiet; jede Fahrt hat steigende Zeiten; der Linienweg verbindet
  die Haltestellen (jede Haltestelle höchstens 30 m vom Weg); Datei ≤ 300 kB; Quellenangabe in
  `o3.json`.
- **HI-AK-40** (Vitest) Busposition: vor der Abfahrt und nach der Ankunft kein Bus; zwischen
  Ankunft und Abfahrt steht er an der Haltestelle; zwischen zwei Haltestellen liegt er auf dem
  Linienweg, anteilig nach Zeit; Verkehrstage (Wochentag, Ausnahmen) werden beachtet; außerhalb
  des Datenzeitraums kein Bus.
- **HI-AK-41** (E2E) Mit vorgegebener Uhrzeit (Test-Hook, Montag 8:00) fahren Busse (Test-Hook:
  Zahl > 0); „🚌 Bus O3 finden“ fliegt hin, Antippen zeigt „O3 → …“; zu Fuß an einer Haltestelle
  ist das H-Schild zu sehen.
- **HI-AK-42** (Vitest, Daten) Mindestens 180 Haltestellen im Gebiet, davon mindestens 100 mit
  Wartehäuschen; Namen ohne Ziffern; die O3-Haltestelle „Stadtpark“ hat eine OSM-Haltestelle mit
  gleichem Namen in höchstens 40 m; `index.json` wächst um höchstens 30 kB.
- **HI-AK-43** (Vitest) Wartehäuschen: liegt längs zur nächsten Straße (Abweichung ≤ 15°), steht
  nicht auf der Fahrbahn und nicht in einem Gebäude.
- **HI-AK-44** (E2E) Von oben in 300 m Höhe sind H-Markierungen zu sehen (Test-Hook: Zahl > 0);
  Antippen zeigt „Haltestelle …“; in 720 m Höhe keine Markierungen. Zu Fuß an einer Haltestelle
  mit Häuschen werden Schild und Häuschen gezeichnet (Test-Hook: Zahl > 0).

## Nicht-Ziele (Version 2.0/2.1)

- Keine Aufgaben, keine Punkte (Matti und die Berufe entfallen); das Männchen ist nur zum
  Herumgehen da.
- Kein Wetter, kein Verkehr, keine Passanten, kein Sound (vielleicht später).
- Zu Fuß: kein Springen, keine Treppen/Brücken-Höhen (alles auf einer Ebene).
- Keine Innenräume, keine Adresssuche, keine Hausnummern, kein Mehrspieler.
- Keine Fotos/Luftbilder als Textur (nur eigener Miniatur-Stil).
