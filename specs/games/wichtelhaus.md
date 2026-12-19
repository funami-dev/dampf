# Spiel: Wichtelhaus

**Status:** Abgenommen · Abgenommen (Version 1.19 – Flugzeugmodell)
**Slug:** `wichtelhaus`

## Zweck

Ein kleiner **Wichtel** wohnt in einem Haus, das man im Querschnitt sieht (wie ein Puppenhaus). Er
lebt sein eigenes kleines Leben: kocht, schläft, macht Musik, bastelt, liest und spielt mit seinem
Haustier. Man **schaut zu und hilft** – füllt den Vorratsschrank, bringt Geschenke, klopft an und
bittet um etwas. Ein **beruhigendes** Spiel: kurz zwischendurch oder auch lange – es gibt kein Ende, keine Eile und
nichts, was man verpassen oder verlieren kann.

Eigenes Spiel im Genre „lebendiges Puppenhaus“ – ohne Namen, Figuren, Haus oder Aussehen eines
bestimmten bekannten Spiels. 2D-Pixelgrafik (Phaser), läuft auf älteren iPads, keine Bilddateien
(Grafik per Code), **leise Klänge per Web Audio erzeugt** (keine Audiodateien).

## Ruhe-Design (Calm Games und ASMR)

Grundlage sind Erkenntnisse aus der Forschung – mit Vorsicht, denn die Studien sind meist klein.
Das Spiel macht **keine Gesundheitsversprechen**.

- **ASMR:** Häufigste Auslöser sind Flüstern, persönliche Zuwendung, knisternde/klare Geräusche
  und langsame Bewegungen (Barratt & Davis 2015, Umfrage unter ca. 475 Personen). Bei Menschen, die
  ASMR empfinden, sank beim Anschauen die Herzfrequenz um etwa 3 Schläge/Min. (Poerio u. a. 2018,
  PLOS ONE). Umsetzung:
  - **Langsame, sorgfältige Handgriffe** in Nahansicht: Suppe umrühren, Haustier bürsten, Brief
    falten, Buchseiten umblättern, Bleistift spitzen, Pflanzen gießen.
  - **Persönliche Zuwendung:** Der Wichtel schaut ab und zu zum Spieler, winkt, „flüstert“ in
    kleinen, leisen Sprechblasen („Psst … das Igelchen schläft.“).
  - **Klare, sanfte Geräusche:** Rascheln, Klopfen, Bürsten, Knistern – leise und nie plötzlich.
- **Naturklänge:** Vogelgezwitscher und Plätschern halfen in einer Laborstudie, sich nach Stress
  schneller zu erholen als Verkehrslärm (Alvarsson u. a. 2010). Umsetzung: durchs Fenster leiser
  Regen, Vögel am Morgen, Grillen am Abend, Kaminfeuer-Knistern im Wohnzimmer.
- **Langsamer Atem-Rhythmus:** Langsames Atmen mit etwa 6 Atemzügen pro Minute steigert in
  mehreren kleinen Studien die Herzratenvariabilität. Umsetzung:
  - Ruhige Bewegungen (Atmen des Wichtels, Kerzenflackern, Wiegen der Bäume) laufen in Zyklen von
    etwa **10 Sekunden** (≈ 6 pro Minute).
  - Optionaler **Ruhemoment** „Atme mit dem Wichtel“: Er sitzt am Fenster, eine Laterne wird
    5 Sekunden heller (einatmen) und 5 Sekunden dunkler (ausatmen). Nie erzwungen, jederzeit beenden.
- **Cozy-Game-Regeln** (Erfahrungen aus Studien und Spielerbefragungen, Forschung noch dünn):
  kein Zeitdruck, keine Countdowns, keine Punkte, kein Verlieren, keine Pflicht-Aufgaben, keine
  Werbung oder Belohnungs-Druck („komm morgen wieder, sonst …“). Freundliche Rückmeldungen.
- **Bild:** warme, gedämpfte Farben, weiches Licht, keine harten Kontraste, **kein Blinken**
  (nichts schneller als 3 Mal pro Sekunde), weiche Überblendungen (1–2 s). Bei
  `prefers-reduced-motion` werden Bewegungen weiter verlangsamt.
- **Klang:** standardmäßig **leise** (30 %), Lautstärke-Regler und Stummschalter (gespeichert), Hinweis
  „Am schönsten mit Kopfhörern“. Keine Musik mit Schlagzeug/Beat; wenn Musik, dann langsame,
  leise Melodien des Wichtels im Musikzimmer.
- **Beschäftigung ohne Stress** für längere Besuche: kleine Ruhe-Tätigkeiten zum Antippen und
  Halten – Haustier bürsten, Pflanzen gießen, Bücher ins Regal sortieren, Fenster putzen –, jeweils
  mit sanftem Geräusch und ohne Bewertung.

## Der Wichtel

- **Beim ersten Start:** Name (max. 12 Zeichen), Mützenfarbe (6 Farben) und Haustier (Katze,
  Igel oder kleiner Drache). Danach immer derselbe Wichtel (gespeichert im Browser).
- **Wichtel-Mädchen oder Wichtel-Junge** (Version 1.18, Feedback `fb_8l96p6v0`): Beim Einzug
  („Wer zieht ein?“) zwei Knöpfe „👧 Wichtel-Mädchen“ / „👦 Wichtel-Junge“ (Standard: Junge, wie
  bisher). Das Mädchen hat zwei kleine Zöpfe unter der Mütze und ein Kleid statt Hose und Bart.
  Texte, Sprechblasen und Briefe sprechen passend von ihr bzw. ihm („Sie schläft“, „Deine
  Wichtelin …“). Alte Spielstände bleiben Junge. In der Häuserliste steht das passende Symbol.
- **Charakter:** zufällig eine von vier Vorlieben – musikalisch, bastelt gern, liest gern,
  Langschläfer. Die Vorliebe macht die passende Tätigkeit etwas häufiger und glücklicher.
- **Bedürfnisse** (0–100, Anzeige als kleine Symbole mit Balken): 🍲 Hunger, 💤 Müdigkeit,
  😊 Spaß, 🧼 Sauberkeit. Sie sinken langsam; der Wichtel kümmert sich **selbst** darum, wenn er
  kann (geht essen, schlafen, baden, spielen).
- **Kein Bestrafen, kein Sterben:** Ist der Vorratsschrank leer und er hungrig, ist er nur
  traurig, sitzt am Tisch und sagt in einer Sprechblase „Ich habe Hunger …“.

## Das Haus (Querschnitt, 3 Etagen + Dachboden)

| Raum         | Was der Wichtel dort tut                             |
| ------------ | ---------------------------------------------------- |
| Küche        | kochen, essen (braucht Vorräte)                      |
| Bad          | baden, Zähne putzen                                  |
| Wohnzimmer   | lesen, mit dem Haustier spielen, Briefe schreiben    |
| Musikzimmer  | Flöte oder Klavier spielen (kleine Noten fliegen)    |
| Werkstatt    | basteln (fertige Bastelei steht danach im Regal)     |
| Schlafzimmer | schlafen                                             |
| Dachboden    | anfangs verschlossen, wird später frei (siehe unten) |

- **Hausplan mit Treppenhaus** (Version 1.7, Wunsch im Chat; vorher Feedback `fb_4d0tejx6`):
  In der **Mitte des Hauses** läuft ein schmales **Treppenhaus** über alle Etagen. Links und rechts
  davon liegt je ein Raum: **2 Räume pro Etage auf 3 Etagen** plus Dachboden (unten Küche und
  Wohnzimmer, Mitte Werkstatt und Bad, oben Musikzimmer und Schlafzimmer) – im Hoch- und im
  Querformat gleich. Im Querformat stehen links und rechts neben dem Haus Bäume auf der Wiese.
  - Im Treppenhaus führen die Treppen im Zickzack von Etage zu Etage, oben eine Leiter zum
    Dachboden. **In den Räumen gibt es keine Treppen mehr.**
  - Der Wichtel wechselt die Etage immer durchs Treppenhaus und läuft dabei sichtbar die Stufen
    hinauf oder hinunter.
  - Das Haus füllt den Platz aus und steht unten auf der Wiese; das **Dach ist flach** genug, dass
    oben nicht viel leerer Himmel bleibt (Feedback `fb_96pg9w7f`).
- **Licht in jedem Raum** (Version 1.7, Wunsch im Chat): Jeder der 6 Räume hat eine Deckenlampe und
  an der Wand zum Treppenhaus einen kleinen Lichtschalter.
  - **Licht schalten** (ab Version 1.13): Antippen des **Lichtschalters** an der Wand schaltet das
    Licht an oder aus (leiser Klick), ebenso der Knopf „💡“ in der Raum-Ansicht (siehe unten).
    Antippen des übrigen Raums öffnet die Raum-Ansicht.
  - Nachts sind Räume ohne Licht dunkel, mit Licht warm erleuchtet; die Lampe hat einen weichen
    Lichtschein. Tagsüber glimmt nur die Lampe.
  - **Der Wichtel schaltet selbst:** Kommt er nachts wach in einen dunklen Raum, macht er Licht an
    („Ich mach mal Licht an.“). Geht er schlafen, macht er das Licht im Schlafzimmer aus („Licht
    aus – gute Nacht!“). Andere Lichter lässt er, wie sie sind.
  - Das Spiel merkt sich, welche Lichter an sind. Der Dachboden hat kein Licht (Sterne gucken).
  - **Fenster leuchten** (Version 1.8): Brennt nachts Licht, ist das Fensterglas warm getönt und
    ein weicher Schein liegt ums Fenster – man sieht von Weitem, wo Licht ist.
  - **Licht im Treppenhaus** (Version 1.8): Im Treppenhaus hängt je Etage eine kleine Wandlampe.
    Nachts geht sie weich an (1 s), sobald der Wichtel ins Treppenhaus kommt, und 4 s nachdem er
    es verlassen hat weich wieder aus. Tagsüber bleibt sie aus.
- **Raum-Ansicht** (Feedback `fb_or7jv764`, Version 1.13): **Antippen eines Raums** (auch des
  offenen Dachbodens) zoomt die Ansicht weich (etwa 0,8 s) auf diesen Raum, bis er den Bildschirm
  füllt (Seitenverhältnis bleibt, Rand ringsum). Alles läuft **live** weiter: Ist der Wichtel
  dort, sieht man ihn groß; geht er hinaus, bleibt die Ansicht beim Raum.
  - Oben in der Ecke: „✕“ (zurück) und „💡“ (Licht an/aus, nicht auf dem Dachboden). Esc, „✕“
    oder ein Tipp auf den Rand zoomen weich zurück aufs ganze Haus.
  - Während der Raum-Ansicht bleiben die Aktionsknöpfe benutzbar; Flugzeuge sieht man nur, wenn
    sie im Fenster des Raums vorbeifliegen.
  - Wird der Raum gerade geöffnet und der Wichtel ist dort, sagt er etwas Passendes („Oh, hallo!
    Schaust du mir zu?“), höchstens einmal je Minute.
  - Bei `prefers-reduced-motion` springt die Ansicht ohne Zoom-Bewegung.
- **Küchenschrank und Mahlzeiten** (Feedback `fb_ktqr52mr`, Version 1.13):
  - Der **Vorratsschrank steht in der Küche** und zeigt jeden Vorrat einzeln an seinem Bild
    (🍞 Brot, 🥕 Gemüse, 🍎 Obst, 🍰 Kuchen, 🍲 Suppe), höchstens **10**. **Voll ist voll:** Im
    Einkaufen-Fenster steht „Schrank: 7 von 10“; ist er voll, sind die Sachen ausgegraut und es
    steht „Der Schrank ist voll!“ da.
  - **Fünf Mahlzeiten am Tag** zu festen Tageszeiten (nur wenn er wach ist): 🥣 Frühstück,
    🍎 zweites Frühstück, 🍲 Mittagessen, 🍰 Nachmittags-Kaffee und 🥪 Abendbrot. Dann geht er in
    die Küche („Zeit fürs Mittagessen!“), nimmt **einen** Vorrat aus dem Schrank (den, der am
    besten satt macht; nachmittags lieber Kuchen, wenn da), kocht kurz am Herd (Topf dampft
    sanft) und isst am Tisch. Verpasst er eine Mahlzeit (z. B. schlafend), fällt sie aus.
  - Zwischen den Mahlzeiten isst er nur, wenn er sehr hungrig ist (unter 20 %).
  - **Schrank leer:** Ist zur Mahlzeit nichts da, beschwert er sich freundlich, abwechselnd z. B.
    „Der Schrank ist leer! Und ich hab gar keine Zeit, einkaufen zu gehen …“ oder „Nichts mehr
    da – kannst du für mich einkaufen?“; dabei leuchtet der Knopf 🧺 sanft (ein Zyklus 4 s,
    bis eingekauft wurde). Er bleibt nicht traurig sitzen, sondern macht danach etwas anderes.
    mit Tasten und Hocker; spielt der Wichtel, sitzt er davor
    und kleine Noten steigen auf.
- Eine Tätigkeit beginnt erst, wenn er im Raum angekommen ist (der Weg zählt nicht mit).
- Er läuft sichtbar durch die Räume und nutzt das Treppenhaus; das Haustier folgt ihm oder schläft.
- **Tag und Nacht** im Spiel: ein Spieltag dauert 6 Minuten; nachts ist das Haus dunkel, Fenster
  leuchten, der Wichtel schläft meist.
- **Fenster nach draußen:** Himmel, Bäume, Wetter (Sonne, Wolken, ab und zu Regen).

## Unter der Reformationskirche (Feedback `fb_izmk42zl`, Version 1.14)

- **Wo der Wichtel wohnt:** Sein Haus liegt **unter der Reformationskirche**. Den Querschnitt mit
  Treppenhaus, 6 Räumen und Dachboden sieht man weiter wie ein Puppenhaus, aber ringsum ist **Erde**
  (mit Wurzeln und Steinen) statt Wiese und Dach. Die Kammer ganz oben (bisher „Dachboden“) ist
  die schräge **Höhle direkt unter den Stufen**; sie heißt weiter Dachboden.
- **Oben die Kirche:** Auf der Erde (Wiese mit Bäumen links und rechts) steht die Kirche: eine Mauer
  aus hellem Stein mit großem **Holzportal mit Bogen** (Haupteingang), rundem Fenster darüber und
  einem **Turm mit Spitzdach** an der Seite. Zum Portal führen **breite Treppenstufen**. Wird es
  oben knapp (Querformat), ist die Kirche oben abgeschnitten. Frei gezeichnet, keine Nachbildung
  einer echten Kirche; keine Stadt wird genannt.
- **Der Eingang:** In einer der Treppenstufen ist eine winzige runde **Wichteltür** mit Türklopfer
  und kleiner Laterne.
- **Anklopfen:** Der Knopf „Anklopfen“ zoomt kurz (etwa 3 s) auf die Wichteltür; sie geht einen
  Spalt auf, warmes Licht fällt heraus. Die Auswahl „Worum möchtest du … bitten?“ bleibt wie bisher.
  Bei `prefers-reduced-motion` ohne Zoom-Bewegung.
- **Fenster** sind **Lichtschächte**: Man sieht durchs Glas weiter den Himmel (Tag, Nacht, Wetter).
- **Flugzeuge** fliegen weiter über die Kirche (am Himmel darüber).
- **Nachts** schimmern die Kirchenfenster leise warm, die Laterne an der Wichteltür leuchtet sanft
  (kein Blinken).
- **Glocke:** Um 12 Uhr Spielzeit läutet einmal eine leise, weiche Glocke (in der eingestellten
  Lautstärke, stumm bei Stummschaltung), höchstens einmal je Spieltag.

### Direkt an die Wichteltür klopfen (Version 1.15, Feedback `fb_2lubb2ny`)

- **Tür antippen = klopfen:** Tippt man im Bild direkt auf die Wichteltür in der Treppenstufe,
  klopft es leise (Klopfgeräusch). Ein- oder zweimal klopfen bewirkt sonst nichts.
- **TOK!** (Version 1.16, Wunsch im Chat): Bei jedem Klopfer poppt neben der Tür eine
  **comicartige Zacken-Sprechblase** (gelb, dicker schwarzer Rand) mit „TOK!“ auf – abwechselnd
  links und rechts – und verblasst nach knapp 1 s. Die Tür **wackelt deutlich** hin und her
  (höchstens 3 Schwünge je Sekunde, klingt nach gut ½ s ab).
- **Dreimal in 5 Sekunden:** Erst wer **dreimal innerhalb von 5 Sekunden** klopft, holt den Wichtel
  an die Tür. Er lässt liegen, was er gerade tut, und brummelt, wer ihn jetzt stört
  („Wer klopft denn da?“). Er läuft sichtbar nach oben zum Dachboden und durch den Gang zur Tür.
- **Niemand da:** Die Ansicht zoomt auf die Wichteltür, sie geht auf, der Wichtel schaut heraus,
  guckt nach links und rechts – niemand da. Er regt sich (kindgerecht, ohne Schimpfwörter) auf,
  z. B. „Hallo? … Niemand da! Immer diese Klopf-Scherze!“, macht die Tür zu und geht wieder nach
  unten zu dem, was er vorher gemacht hat.
- **Schläft er,** steht er nicht auf, sondern murmelt nur im Bett: „Mmh … wer klopft denn da
  mitten in der Nacht …“ und schläft weiter.
- **Ruhe-Regeln:** Es kostet keine Freundschaft und keine Punkte. Danach hat er 1 Minute lang
  „Pause“: Weiteres Klopfen macht dann nur das Geräusch. Bei `prefers-reduced-motion` ohne
  Zoom-Bewegung.
- Der Knopf „🚪 Anklopfen“ unten bleibt wie bisher (Bitten-Auswahl).
- Das Feedback war in der Anzeige am Ende abgeschnitten; umgesetzt wird der lesbare Teil.

### Klingeln an der Wichteltür (Version 1.18, Feedback `fb_67jszeo9`)

- Neben der Wichteltür hängt ein **kleiner Klingelknopf** (gelber Punkt im Messingrahmen). Ihn
  antippen = **klingeln**: leises „Ding-Dong“ und eine comicartige Sprechblase **„DING-DONG!“**
  (wie TOK!, aber hellblau), die Tür wackelt nicht.
- **Einmal klingeln reicht** (anders als Klopfen): Der Wichtel kommt wie beim dreimaligen Klopfen an
  die Tür, schaut heraus, findet niemanden und meckert freundlich, z. B. „Ding-Dong? … Wieder
  keiner da! Klingelstreiche sind das!“.
- Es gelten dieselben **Ruhe-Regeln** wie beim Klopfen: Schläft er, murmelt er nur im Bett; danach
  1 Minute Pause (Klingeln macht dann nur das Geräusch und die Sprechblase). Klopfen und Klingeln
  teilen sich diese Pause.

### Adventskalender und Weihnachtsbaum (Version 1.16, Feedback `fb_yv7gog25`)

- **Zeitraum:** Vom **1. Dezember bis 6. Januar** (Datum des Geräts) steht im Wohnzimmer ein
  **Weihnachtsbaum**, und an der Wand hängt ein **Adventskalender**. Danach räumt der Wichtel beides
  weg; im nächsten Dezember kommt beides wieder, mit einem neuen Kalender.
- **Weihnachtsbaum:** kleine Tanne mit Stern oben, Kugeln und Lichterkette. Die Lichter schimmern
  langsam (Zyklus ≥ 4 s, kein Blinken); nachts leuchten sie warm in den dunklen Raum. Ab dem
  **24. Dezember** liegen Geschenke unter dem Baum, und der Wichtel sagt einmal „Frohe Weihnachten!“.
- **Adventskalender:** 24 kleine Türchen. Antippen des Kalenders im Bild oder Knopf
  „📅 Adventskalender“ (nur im Zeitraum) öffnet ihn: 24 Türchen mit Zahl.
  - Das Türchen von **heute** und verpasste frühere Türchen kann man öffnen; spätere sind zu
    („Noch nicht – erst am 17.!“). Ab dem 24. Dezember kann man alle öffnen.
  - Hinter jedem Türchen ist eine kleine Überraschung, die der Wichtel kommentiert: ein Stück
    Schokolade (macht Spaß), ein Plätzchen (gegen Hunger), ein kleiner Weihnachtswitz oder ein
    Wintertipp. Jedes Türchen nur einmal.
  - Geöffnete Türchen bleiben offen (gespeichert, je Jahr) und sind im Bild am Kalender zu sehen.
- **Ruhe-Regeln:** Nichts verpasst man endgültig, keine Punkte.
- **Test:** `?datum=JJJJ-MM-TT` stellt im Testmodus das Datum ein.

### Bitte „Benutz den Computer!“ (Version 1.15, Feedback `fb_nmbuwhsv`)

- Beim Anklopfen gibt es zusätzlich **„💻 Benutz den Computer!“** – **immer**, auch wenn der
  Dachboden noch nicht frei ist.
- Sagt er Ja und der Dachboden ist offen, geht er an den Schreibtisch auf dem Dachboden und sitzt
  vor dem Computer (der Bildschirm leuchtet heller). Ist der Dachboden noch zu, setzt er sich im
  Wohnzimmer an den Tisch mit einem kleinen **Laptop** (nur während er ihn benutzt zu sehen). In
  beiden Fällen sagt er etwas zur Flugtafel, z. B. „Gleich landet ein Flug aus
  Palma!“ (nächste Ankunft aus der Flugtafel). Ohne Verbindung: „Mal sehen, wer in Düsseldorf
  landet … oh, das Internet schläft wohl.“ Das dauert etwa so lange wie andere Tätigkeiten und
  macht etwas Spaß (+10 %).
- Sehr müde (Energie unter 20 %) sagt er freundlich: „Jetzt nicht, ich bin so müde …“.
- **Flugtafel ohne Dachboden:** Der Knopf „💻 Computer“ ist jetzt **immer** da und öffnet die
  Flugtafel auch, wenn der Dachboden noch zu ist. Den Schreibtisch mit Computer im Bild gibt es
  weiter erst mit offenem Dachboden (dort öffnet auch das Antippen des Bildschirms die Tafel); den
  Laptop im Wohnzimmer kann man, während er ihn benutzt, ebenfalls antippen.
- Beschreibung auf der Startseite: „Ein kleiner Wichtel wohnt unter der Reformationskirche – der
  Eingang ist in den Treppenstufen. …“

### Flugzeugmodell als Belohnung (Version 1.19, Feedback `fb_p3v50wwf`)

- **Belohnung:** Sind alle 8 Sorten im Flugzeugbuch gesehen („8 von 8 gesehen“), sagt der Wichtel
  einmal „Das Flugzeugbuch ist voll! Hier – ein Flugzeugmodell für dich!“, und im Buch steht unten
  ein Bild des Modells mit „🎁 Belohnung: Flugzeugmodell“. Wer das Buch schon voll hat (alter
  Spielstand), bekommt das Modell beim nächsten Laden. Es gibt genau **ein** Modell pro Haus.
- **Verschenken:** In „Geschenk bringen“ erscheint dann als 20. Geschenk das **Flugzeugmodell ✈️**
  (vorher nicht sichtbar). Es kann nur **einmal** verschenkt werden; danach steht es dort als
  „gehört jetzt dem Wichtel ✓“ (ausgegraut). Wirkung: Spaß +20 %, Freundschaft wie bei anderen
  Geschenken. Der Wichtel freut sich: „Ein echtes Flugzeug – nur ganz klein!“.
- **Im Haus:** Danach steht das Modell sichtbar auf dem Regal im Wohnzimmer.
- **Damit spielen:**
  - Neue Tätigkeit „Flugzeug fliegen lassen“: Er hält das Modell hoch und „fliegt“ es langsam in
    einem weichen Bogen durchs Zimmer (Zyklus ≥ 4 s), leises „Brrrm …“ in der Sprechblase.
    Dauer etwa 20 s, Spaß +15 %.
  - Er wählt sie manchmal selbst, wenn ihm langweilig ist (wie andere Spaß-Tätigkeiten).
  - Beim Anklopfen gibt es die Bitte „✈️ Spiel mit dem Flugzeug!“ – nur wenn er das Modell hat;
    er macht es je nach Laune (sonst freundliches „Jetzt nicht …“).
  - Fliegt gerade ein echtes Flugzeug über das Haus, sagt er beim Spielen ab und zu (höchstens alle
    2 Minuten) „Guck, genau wie meins!“.
- Ruhe-Regeln gelten weiter: kein Druck, keine Punkte, nichts blinkt.

## Mehrere Wichtelhäuser (Version 1.17, Feedback `fb_tz6gn433`)

- **Startbildschirm „🏠 Deine Wichtelhäuser“:** Gibt es schon mindestens ein Wichtelhaus, kommt
  beim Öffnen zuerst diese Liste. Je Haus eine Karte mit Mützenfarbe, Name, Haustier, „Tag N“ und
  ❤️ Freundschaft; Antippen öffnet das Haus (die Zeit holt nach wie bisher, WH-AK-05). Darunter
  „➕ Neues Wichtelhaus“ → der bekannte Einzug („Wer zieht ein?“).
- **Menü:** Im Spiel gibt es den Knopf „🏠 Häuser“ (in der Knopfleiste bzw. im Menü auf dem
  Handy). Er speichert das aktuelle Haus und zeigt den Startbildschirm.
- **Höchstens 6 Häuser.** Ist das Maximum erreicht, ist „➕ Neues Wichtelhaus“ ausgegraut mit
  Hinweis „Höchstens 6 Häuser“.
- **Auszug:** Auf jeder Karte ein kleiner Knopf „🗑️“ → Nachfrage „Soll {Name} wirklich ausziehen?
  Das kann man nicht rückgängig machen.“ mit „Ja, ausziehen“ / „Nein“.
- **Bestehender Spielstand** wird das erste Haus der Liste – nichts geht verloren.
- Jedes Haus läuft nur, solange es offen ist (die anderen holen beim Öffnen nach, höchstens ein
  Spieltag wie bisher). Lautstärke und Stummschaltung gelten für alle Häuser gemeinsam.

## Stadtbummel (Version 1.17, Feedback `fb_ktdp20by`)

- **Die Stadt oben:** Links und rechts der Kirche stehen statt nur Bäumen ein paar kleine,
  frei gezeichnete **Stadthäuser** mit Giebeln, eine **Bäckerei** 🥨 und ein **Spielzeugladen**
  🧸; im Dezember ein kleiner **Weihnachtsmarkt-Stand** mit Lichterkette. Keine echte Stadt wird
  nachgebildet oder genannt.
- **Rausgehen:** Ab und zu (tagsüber, wenn er satt und ausgeschlafen ist und es nicht regnet)
  geht der Wichtel von selbst bummeln; beim Anklopfen gibt es die Bitte **„🏙️ Geh in die
  Stadt!“**. Nachts: „Nachts bleibe ich lieber drin.“; bei Regen: „Bei dem Regen? Lieber nicht!“;
  sehr müde: freundliches Nein.
- **Ablauf:** Er geht hoch und durch die Wichteltür hinaus (Tür geht auf), läuft klein über die
  Straße an den Häusern entlang, bleibt an einem Laden stehen und sagt etwas („Mmh, hier riecht es
  nach frischen Brezeln!“, „Oh, ein neuer Kreisel im Schaufenster!“), dann geht er zurück und
  durch die Tür wieder hinein. Etwa 40 Sekunden.
- **Kamera:** Solange er draußen ist, folgt die Ansicht ihm sanft (gezoomt wie beim Anklopfen);
  „✕ Zurück zum Haus“ zeigt wieder das ganze Bild. Bei `prefers-reduced-motion` ohne Zoom-Bewegung.
- **Mitbringsel:** Aus der Bäckerei bringt er ein **Brot** mit (wenn im Schrank Platz ist);
  sonst nur ein Lächeln. Der Bummel macht Spaß (+15 %) und steht im Brief des Tages
  („Heute war ich in der Stadt bummeln.“).

## Grafik (Feedback `fb_81lnbuac`)

- **Feinere Pixel-Art:** Ein Bildpunkt ist eine Haus-Einheit (ein Raum ist 120 bzw. 150 × 110
  Punkte groß), statt grober Blöcke. Pixel bleiben scharf (kein Weichzeichnen), es bleibt klar
  Pixel-Art, nur weniger grob.
- **Räume:** je Raum eine eigene Tapete mit leisem Muster, Holzdielen mit Maserung, Fußleiste.
  Fenster mit Rahmen, Sprossen und Gardinen; durchs Glas sieht man den Himmel (Tag, Abend, Nacht).
- **Möbel** mit Licht und Schatten (hellere Kanten oben, dunklere unten) und kleinen Details
  (Herdplatten, Buchrücken, Bettdecke mit Muster, Klaviertasten …).
- **Wichtel** mit Augen, Nase, Bart, Armen und Schuhen, Mütze in seiner Farbe; zwei Laufbilder.
  **Haustiere** (Katze, Igel, Drache) ebenso feiner gezeichnet.
- Nachts wird alles sanft gedimmt; ruhige Bewegungen wie bisher (Ruhe-Design gilt weiter).
- Alles per Code gezeichnet, keine Bilddateien. Bilder werden einmal erzeugt und nur verschoben,
  damit es auch auf älteren Handys ruhig läuft.

## Flugzeuge über dem Haus (Version 1.4, Feedback `fb_z3twq7pv`)

Das Wichtelhaus steht am Rand des **Flughafens Düsseldorf**. Über dem Haus zieht der **echte
Flugverkehr** vorbei – live, aber ruhig.

- **Datenquelle:** die offene Flugdaten-Schnittstelle **adsb.lol** (keine Flughafen-Webseite, kein
  Scrapen). Der Dampf-Worker holt die Flugzeuge im Umkreis von 15 km um den Flughafen höchstens
  alle 20 Sekunden für alle Spieler gemeinsam (zwischengespeichert) und gibt nur das Nötige weiter:
  Flugzeugtyp, Art (Sorte), Landung/Start/Überflug, Flugrichtung, Höhe. Keine Kennungen,
  Flugnummern oder Positionen werden weitergegeben. Im Spiel steht klein „Flugdaten: adsb.lol
  (ODbL)“.
- **Betriebsrichtung:** Die Bahnen in Düsseldorf zeigen nach 053° (Osten) und 233° (Westen). Aus den
  Richtungen der startenden und landenden Flugzeuge in Bahnnähe ergibt sich „Westbetrieb“ oder
  „Ostbetrieb“ (Mehrheit). Im Spiel ist links Westen, rechts Osten: Bei **Westbetrieb kommen die
  Flugzeuge von rechts** und fliegen nach links, bei Ostbetrieb umgekehrt. Landende sinken langsam
  über dem Haus, startende steigen.
- **Nachts** (Version 1.7, Wunsch im Chat) sieht man die Flugzeuge als matte, blaugraue Umrisse,
  halb durchsichtig wie vom Mond beschienen, dazu ihre ruhigen Positionslichter (kein Blinken).
  Antippen geht weiter.
- **Pixelgrafik (16-Bit-Stil)** je **Sorte**, jedem Typcode zugeordnet:
  Kurzstrecken-Jet (z. B. A320, B737), langer Kurzstrecken-Jet (A321, B739), Großraumjet (A330,
  A350, B787, B777), Jumbo mit vier Triebwerken (B747, A380, A340), Regionaljet (Embraer, CRJ),
  Propellermaschine (ATR, Dash 8), Kleinflugzeug, Hubschrauber; Unbekanntes als Kurzstrecken-Jet.
- **Ruhig:** höchstens 3 Flugzeuge gleichzeitig, klein und hoch über dem Haus, langsam (ein Überflug
  dauert 20–40 s), leises, gedämpftes Rauschen (folgt der Lautstärke, stumm = stumm). Nachts
  leuchten zusätzlich ruhige Positionslichter (rot links, grün rechts, kein Blinken).
- **Antippen** eines Flugzeugs: kleine Sprechblase, z. B. „Airbus A320 – Landung von Osten“.
- **Fluggesellschaft, Start und Ziel** (Version 1.5, Wunsch im Chat): Wenn bekannt, zeigt die
  Sprechblase auch die Fluggesellschaft und Start- und Zielort mit Land, z. B.
  „Eurowings · Airbus A320 – Landung von Osten · von Palma (Spanien) nach Düsseldorf
  (Deutschland)“. Der Worker leitet die Fluggesellschaft aus dem Kürzel der Flugnummer ab (Liste
  bekannter Gesellschaften) und fragt die Strecke je Flugnummer bei **adsbdb.com** (merkt sie
  sich eine Stunde). Im Spiel steht dann auch „Strecken: adsbdb.com“. Weitergegeben werden nur Name der Gesellschaft und
  Orte (Stadt, Land) – keine Flugnummer. Unbekanntes wird weggelassen.
- **Der Wichtel kommentiert** ab und zu (höchstens alle 2 Minuten) ein Flugzeug, passend zur Sorte:
  „Oh, ein großer Jumbo!“, „Ein Propellerflugzeug – das brummt so gemütlich.“, „Ein Hubschrauber!“
  – nur wenn er wach ist und nichts anderes sagt.
- **Flugzeuge beobachten** (Version 1.6, Feedback `fb_a17in8m7`): Beim Anklopfen gibt es
  „✈️ Schau mal die Flugzeuge!“. Er geht ans Fenster oben (mit freiem Dachboden ans Teleskop) und
  sagt etwas zum echten Flugzeug am Himmel, z. B. „Da! Ein Airbus A320 von Pegasus – der kommt
  aus Kayseri (Türkei)!“ oder bei einem Start „… – der fliegt nach Monastir (Tunesien). Gute
  Reise!“. Ist der Himmel leer: „Gerade ist der Himmel leer … vielleicht kommt gleich eins.“ –
  kommt dann eins, sagt er noch etwas. Nachts: „Nachts sehe ich nur die Umrisse und die Lichter – schön!“.
  Sehr müde (Energie unter 20 %) sagt er freundlich Nein. Macht etwas Spaß (+15 %).
- **Teleskop** (Version 1.9, Vorschlag im Chat angenommen): Ist der Dachboden offen, beobachtet der
  Wichtel die Flugzeuge durchs Teleskop. Dann erscheint oben ein runder **Teleskop-Blick** mit dem
  ersten Flugzeug groß (nachts als Umriss mit Lichtern) und seinem Namen darunter; er schließt
  sich, wenn er fertig ist. Nachts erkennt er durchs Teleskop trotzdem, was es ist: „Durchs
  Teleskop: ein rotes und ein grünes Licht – das ist ein Airbus A320 von Pegasus!“. Tagsüber
  beginnt sein Satz mit „Durchs Teleskop:“. Ohne Dachboden (Fenster) bleibt es wie bisher.
- **Computer auf dem Dachboden: Flugtafel Düsseldorf** (Version 1.10, Wunsch im Chat): Ist der
  Dachboden offen, steht dort neben dem Teleskop ein kleiner **Schreibtisch mit Computer**
  (Pixelbild, der Bildschirm leuchtet sanft gelb; nachts schimmert er). Ohne offenen Dachboden
  gibt es ihn nicht.
  - **Antippen des Computers** (oder Knopf „💻 Computer“, wenn der Dachboden offen ist) öffnet die
    Tafel im **Vollbild**; „✕ Schließen“ oder Esc führt zurück. Solange sie offen ist, ist das
    Spiel pausiert.
  - **Die Tafel** ist dieselbe wie bei „Die Gestrandeten“ (gleiche Daten vom Dampf-Worker
    `GET /flights/dus/board`): Fallblatt-Optik mit schwarzem Grund und gelber Schrift, Uhrzeit,
    **„🛬 Ankünfte“** und **„🛫 Abflüge“** (Desktop nebeneinander, Handy untereinander); Spalten
    Zeit · eigenes Abzeichen mit Kürzel (keine echten Logos) · Flug · Von/Nach · Flugzeug
    (Klartext) · Status; letzte 5 und nächste 10 Minuten, je höchstens 12 Zeilen; alle 30 s neu.
    Fußzeile „Live-Radar · Zeiten geschätzt · Daten: adsb.lol (ODbL), adsbdb“.
  - **Ruhig** (Ruhe-Design): Ändert sich ein Text, klappen die Blättchen **einmal sanft** um
    (ca. 0,4 s) statt schnell durchzurattern; nichts blinkt schneller als 3 Hz; bei
    `prefers-reduced-motion` ohne Animation.
  - Ohne Verbindung: „📡 Keine Verbindung zum Flughafen“; ohne Flüge: „Gerade ist es ruhig am
    Flughafen.“ Keine ausgedachten Flüge.
  - Der Wichtel sagt beim Öffnen ab und zu etwas dazu, z. B. „Mal sehen, wer gerade in Düsseldorf
    landet!“ (nur wenn er wach ist).
- **Flugtafel als eigene Seite** (Version 1.11, Wunsch im Chat): Die Tafel gibt es zusätzlich
  einzeln unter **`/games/wichtelhaus/flugtafel/`** (z. B. https://dampf.vercel.app/games/wichtelhaus/flugtafel/)
  – zum direkten Öffnen, als Lesezeichen oder dauerhaft auf einem Tablet.
  - Gleiche Tafel, gleiche Daten und gleiches ruhiges Umklappen wie auf dem Dachboden; sie füllt
    das ganze Fenster und aktualisiert sich alle 30 s, auch über Stunden.
  - Statt „✕ Schließen“ gibt es oben einen Link **„← Zum Wichtelhaus“**.
  - Ein Knopf **„⛶ Vollbild“** schaltet den echten Vollbildmodus des Browsers an und aus (nur wo der
    Browser das kann, sonst ist der Knopf nicht da).
  - Seitentitel „Flugtafel Düsseldorf – Dampf“. Kein Spielstand, kein Ton, keine Pause.
  - Die Seite steht nicht als eigenes Spiel auf der Startseite.
- **Tafel auf dem Handy zweizeilig** (Version 1.12, Wunsch im Chat): Auf schmalen Bildschirmen
  (bis 600 px Breite, z. B. iPhone) steht jeder Flug in **zwei Zeilen**, damit alles ohne
  seitliches Wischen zu sehen ist – Zeile 1: Zeit · Abzeichen · Flug · Status (rechts),
  Zeile 2 (eingerückt): Von/Nach · Flugzeug. Die Spaltenköpfe entfallen dort. Nichts ist
  abgeschnitten, die Tafel scrollt nicht seitlich. Gilt für Dachboden und eigene Seite.
- **Flugzeugbuch** (Version 1.8): Tippt man ein Flugzeug an, kommt seine Sorte ins Flugzeugbuch
  (Knopf ✈️, „Flugzeugbuch“). Ist sie neu, sagt der Wichtel „Neu im Flugzeugbuch: Jumbo!“. Das
  Buch zeigt alle 8 Sorten – Kurzstrecken-Jet, Langer Jet, Großraumjet, Jumbo, Regionaljet,
  Propellerflugzeug, Kleinflugzeug, Hubschrauber – gesehene mit Bild, noch nicht gesehene als
  grauer Umriss mit „?“, dazu „3 von 8 gesehen“. Keine Punkte, kein Druck; gespeichert.
- **Ohne Live-Daten** (keine Verbindung, Störung, Nachtflugverbot) bleibt der Himmel leer; es
  werden keine ausgedachten Flugzeuge gezeigt.

## Zuschauen und helfen

- **Vorratsschrank füllen:** Knopf „Einkaufen“ → Auswahl (Brot, Gemüse, Obst, Kuchen, Suppe);
  höchstens 10 Vorräte. Kuchen macht besonders glücklich, aber satt macht Suppe am meisten.
- **Geschenk bringen** (Feedback `fb_4eg9mcaw`): **19 Geschenke** zur Auswahl – Buch, Ball,
  Bastelholz, Blume, Tasse Kakao, warme Socken, Muschel, Kerze, Malkasten, Flöte, Puzzle, Teddy,
  Schal, Glöckchen, Kekse, Sternkarte, Kreisel, Duftseife, Pflanze. **Jedes Geschenk einmal pro
  Spieltag** (schon geschenkte sind heute ausgegraut). Jedes hat eine kleine Wirkung (z. B. Kakao
  und Kekse gegen Hunger, Duftseife macht sauber, Socken/Teddy/Kerze/Schal geben etwas Energie,
  die anderen machen Spaß). Freundschaft: das erste Geschenk am Tag +2, jedes weitere weniger
  (+2 geteilt durch die Zahl der Geschenke heute). Blume (Vase auf dem Küchentisch), Pflanze
  (Fensterbank im Wohnzimmer) und Teddy (auf dem Bett) stehen danach sichtbar im Haus.
- **Anklopfen / Bitten:** Knöpfe mit Bildern – „Spiel etwas vor!“, „Bastel etwas!“, „Lies vor!“,
  „Geh schlafen!“, „Spiel mit {Haustier}!“, „Geh doch baden!“ (Feedback `fb_571tpi5c`; ist er
  schon ganz sauber: „Ich bin doch ganz sauber!“). Er macht es, wenn er Lust hat (abhängig von Bedürfnissen
  und Laune); sonst antwortet er freundlich, z. B. „Jetzt nicht, ich bin so müde …“.
- **Baden:** Er sitzt sichtbar in der Wanne, ruhige Schaumblasen steigen langsam auf.
- **Sprechblasen:** Er erzählt kurz, was er tut oder denkt („Mmh, Suppe!“, „Wo ist mein Ball?“).

## Briefe und Fortschritt

- **Briefe:** Etwa einmal pro Spieltag schreibt er einen kurzen Brief (Briefkasten-Symbol blinkt):
  „Danke für den Kuchen! Heute habe ich ein Lied gelernt.“ Gelesene Briefe landen in einer Mappe.
- **Freundschaft:** Kümmert man sich, steigt ein Herz-Wert. Bei bestimmten Stufen: Dachboden geht
  auf (mit Teleskop: nachts Sterne gucken), neue Möbel/Farben, ein zweites Haustier-Spielzeug.
- **Zeit ohne dich:** Kommt man nach einer Pause wieder, ist die Spielzeit höchstens **einen
  Spieltag** weitergelaufen (nicht mehr): Er hat etwas gebastelt oder geschrieben, Bedürfnisse
  sind gesunken, aber nie unter 20 %. „Schön, dass du wieder da bist!“

## Steuerung

- **Nur Bilder statt Schrift** (Version 1.7, Feedback `fb_0h1ppn9r`): Die fünf Aktionen sind runde
  Bild-Knöpfe 🧺 🎁 🚪 🕯️ ✉️ (ab 1.8 auch ✈️ Flugzeugbuch) ohne Text (der Name steht als Tooltip und für Vorleseprogramme dabei).
  Der Menü-Knopf unten rechts zeigt **den eigenen Wichtel** mit seiner Mützenfarbe statt ☰.
- **Statusanzeige klein unten links** (Feedback `fb_0h1ppn9r`): Bedürfnisse als kompaktes 2×2-Feld,
  darunter Tag, Freundschaft und 🔈 – oben bleibt der Himmel frei für die Flugzeuge. Die Quelle
  der Flugdaten steht klein oben links.
- Maus/Touch: Knöpfe unten (Einkaufen, Geschenk, Anklopfen, Ruhemoment, Briefe),
  **auf kleinen Bildschirmen** (bis 600 px breit oder bis 450 px hoch) stattdessen ein runder **Menü-Knopf ☰ unten
  rechts**; er öffnet die fünf Aktionen als kleine Liste darüber, ein ungelesener Brief zeigt sich
  als Punkt am Menü-Knopf. Esc, ein Tipp daneben oder eine gewählte Aktion schließt die Liste
  (Feedback `fb_96pg9w7f`).
  Antippen eines Raums öffnet die Raum-Ansicht, der Lichtschalter schaltet das Licht; Ruhe-Tätigkeiten durch Antippen und
  Halten.
- Tastatur: 1–4 für die Knöpfe, Esc schließt Menüs. Pause bei Fokusverlust. Kein Doppeltipp-Zoom.

## Später (nicht im ersten Schritt)

- **Besuche** anderer Wichtel über den Dampf-Server (wie Waldlager).
- Melodien selbst zusammenklicken; Jahreszeiten; Garten.

## Akzeptanzkriterien

**Logik (Vitest)**

- **WH-AK-01** Neuer Wichtel: Name (Standard „Wichtel“), Mützenfarbe, Haustier, eine Vorliebe;
  Bedürfnisse starten bei 80 %, gespeichert unter `dampf.wichtelhaus.v1`; kaputte Daten → neuer
  Wichtel ohne Absturz.
- **WH-AK-02** Bedürfnisse sinken mit der Zeit und bleiben zwischen 0 und 100; der Wichtel wählt
  bei niedrigem Wert die passende Tätigkeit selbst (Hunger → Küche, wenn Vorräte da sind; Müdigkeit
  → Schlafzimmer usw.); ohne Vorräte wird er traurig statt satt.
- **WH-AK-03** Einkaufen legt Vorräte an (max. 10); Essen verbraucht einen Vorrat und füllt Hunger
  je Sorte unterschiedlich.
- **WH-AK-04** Jedes der 19 Geschenke geht einmal pro Spieltag, mit eigener Wirkung; die
  Freundschaft steigt mit jedem weiteren Geschenk am selben Tag weniger; Bitten werden je nach Laune angenommen oder
  freundlich abgelehnt (immer mit Antwort).
- **WH-AK-05** Abwesenheit: Beim Laden läuft höchstens ein Spieltag nach; Bedürfnisse fallen dabei
  nicht unter 20 %.
- **WH-AK-06** Briefe: etwa einer pro Spieltag, passend zu dem, was passiert ist; Freundschaft
  steigt durchs Kümmern und schaltet den Dachboden frei.

**Im Browser (Playwright)**

- **WH-AK-07** (E2E Desktop) Erster Start: Name, Mütze, Haustier wählen → Haus erscheint, der
  Wichtel läuft; Einkaufen füllt den Schrank; Neuladen behält alles.
- **WH-AK-08** (E2E) Anklopfen → „Spiel etwas vor!“ → Sprechblase mit Antwort; Brief lesen.
- **WH-AK-09** (E2E Mobile 375×667) Haus und Knöpfe sichtbar und bedienbar, kein Querscrollen.
- **WH-AK-13** (Vitest) Hausplan: in Hoch- und Querformat 2 Räume × 3 Etagen mit Treppenhaus
  genau in der Mitte des Hauses; jeder der 6 Räume hat genau einen Platz, keine zwei Räume teilen
  sich einen, kein Raum überdeckt das Treppenhaus; der Dachboden liegt über der obersten Etage;
  das Dach ist höchstens 75 % einer Etage hoch.
- **WH-AK-14** (E2E Mobile) Menü-Knopf: Die Knopfreihe ist versteckt, ☰ öffnet die Aktionen,
  „Einkaufen“ darüber funktioniert, die Liste schließt danach; am Desktop gibt es keinen Menü-Knopf.
- **WH-AK-15** (Vitest) Möbelplan: Jedes Möbelstück liegt in beiden Hausplänen (120 und 150
  Punkte breite Räume) ganz im Raum und überdeckt das Fenster nicht; der Wichtel ist höchstens
  44 Punkte hoch, alle Laufbilder sind gleich groß.
- **WH-AK-16** (E2E) Das Haus zeigt die neuen Bilder (Räume, Möbel, Wichtel, Haustier) ohne Fehler
  auf Desktop und Mobile.
- **WH-AK-17** Baden auf Bitte: „Geh doch baden!“ wird angenommen, wenn er nicht ganz sauber ist
  (unter 95 %), sonst „Ich bin doch ganz sauber!“; danach ist er im Bad und hinterher sauber
  (Vitest); im Spiel sitzt er in der Wanne (E2E).
- **WH-AK-18** (Vitest, Worker) Flugdaten aufbereiten: nur Flugzeuge im Umkreis von 15 km und unter
  3 000 m; Landung (sinkend), Start (steigend) oder Überflug; Betriebsrichtung aus den Kursen
  (Mehrheit nahe 233° → Westen, nahe 053° → Osten, sonst unbekannt); Typcodes → Sorte; keine
  Kennungen in der Antwort; kaputte oder leere Daten → leere Liste ohne Fehler.
- **WH-AK-21** (Vitest, Worker) Fluggesellschaft und Strecke: Kürzel bekannter Gesellschaften →
  Name (z. B. EWG → Eurowings, DLH → Lufthansa), unbekannt → keine Angabe; Strecken aus der
  Antwort von adsbdb.com → Start/Ziel mit Stadt und Land, unbekannte Flugnummer → keine Strecke; Flugnummern erscheinen nicht
  in der Antwort; fällt die Routen-Abfrage aus, kommen die Flugzeuge trotzdem (ohne Strecke).
- **WH-AK-22** (E2E) Antippen zeigt Fluggesellschaft und „von … nach …“, wenn bekannt.
- **WH-AK-23** (Vitest) Flugzeuge beobachten: Bitte angenommen (oben bzw. Dachboden), müde → Nein;
  Sätze für Landung mit Herkunft, Start mit Ziel, leeren Himmel und Nacht; danach mehr Spaß.
- **WH-AK-19** (Vitest, Spiel) Flugzeuge am Himmel: höchstens 3; Westbetrieb → von rechts nach
  links, Ostbetrieb → von links nach rechts; jede Sorte hat ein Bild und einen Wichtel-Kommentar;
  Kommentare höchstens alle 2 Minuten; keine Daten → kein Flugzeug.
- **WH-AK-20** (E2E) Mit Testdaten erscheinen Flugzeuge, Antippen zeigt Typ und Landung/Start,
  „Flugdaten: adsb.lol“ ist zu sehen; ohne Daten ist der Himmel leer; keine Fehler.
- **WH-AK-24** (Vitest) Licht: Umschalten an/aus je Raum, nicht für den Dachboden; neuer Wichtel
  ohne Licht; gespeichert und geladen, kaputte Daten → kein Licht. Der Wichtel macht nachts beim
  Ankommen in einem dunklen Raum Licht an (mit Satz), nicht tagsüber und nicht, wenn es schon
  brennt; geht er schlafen, macht er das Schlafzimmerlicht aus.
- **WH-AK-26** (E2E) Die Aktionen zeigen nur Bilder (kein Text im Knopf, Name als Tooltip); der
  Menü-Knopf zeigt ein Wichtel-Bild; die Statusanzeige liegt unten links (untere Bildhälfte, linkes
  Drittel) und ist höchstens 160 Punkte breit.
- **WH-AK-25** (E2E) Nachts den Lichtschalter eines Raums antippen schaltet sein Licht an, noch einmal aus;
  nach Neuladen ist es so geblieben; der Wichtel läuft durchs Treppenhaus in eine andere Etage;
  nachts sind Flugzeuge zu sehen und antippbar; keine Fehler.
- **WH-AK-27** (Vitest) Treppenhaus-Licht: nachts im Treppenhaus geht es in 1 s an, bleibt nach
  dem Verlassen 4 s an und geht dann in 1 s aus; tagsüber bleibt es aus; Werte zwischen 0 und 1.
- **WH-AK-28** (Vitest) Flugzeugbuch: neue Sorte wird vermerkt (einmal, mit „neu“), bekannte nicht
  noch einmal; unbekannte Sorte wird ignoriert; gespeichert und geladen, kaputte Daten → leer.
  (E2E) Flugzeug antippen → Satz „Neu im Flugzeugbuch: …“; Flugzeugbuch zeigt „1 von 8 gesehen“
  und die Sorte; nach Neuladen bleibt sie.
- **WH-AK-29** (Vitest) Teleskop-Sätze: nachts mit Teleskop Lichter plus Name und Gesellschaft,
  tagsüber mit „Durchs Teleskop:“ davor; ohne Teleskop wie bisher; leerer Himmel wie bisher.
  (E2E) Mit offenem Dachboden und einem Flugzeug am Himmel zeigt „✈️ Schau mal die Flugzeuge!“
  den Teleskop-Blick mit dem Flugzeugnamen; danach schließt er sich.
- **WH-AK-30** (E2E, Antwort gestellt) Computer auf dem Dachboden: Dachboden zu → kein Computer
  (Test-Hook), aber der Knopf „💻 Computer“ ist da und öffnet die Tafel (seit 1.15); Dachboden
  offen → Computer da, Antippen bzw. „💻 Computer“ öffnet
  die Tafel im Vollbild mit „🛬 Ankünfte“ und „🛫 Abflüge“ und Zeilen mit Abzeichen, Flug, Stadt,
  Flugzeug und Status; ohne Verbindung „Keine Verbindung zum Flughafen“; „✕ Schließen“ führt
  zurück und das Spiel läuft weiter. Die Blättchen-Animation hat keine Wechsel schneller als 3 Hz.
- **WH-AK-31** (E2E, Antwort gestellt) Eigene Seite: `/games/wichtelhaus/flugtafel/` zeigt die
  Tafel fensterfüllend mit „🛬 Ankünfte“, „🛫 Abflüge“ und den gestellten Zeilen; ohne Verbindung
  „Keine Verbindung zum Flughafen“; der Link „← Zum Wichtelhaus“ führt zum Spiel; Seitentitel
  stimmt; keine Fehler. Die Startseite hat keine eigene Karte dafür.
- **WH-AK-32** (E2E Mobile, Antwort gestellt) Zweizeilig: Auf dem iPhone-Format zeigt die eigene
  Seite je Flug Zeit, Abzeichen, Flug und Status in der ersten und Stadt und Flugzeug in der
  zweiten Zeile; alle Teile liegen ganz im Bild, die Tafel ist nicht breiter als der Bildschirm.
  (E2E Desktop) weiter einzeilig mit Spaltenköpfen.
- **WH-AK-33** (E2E Desktop + Mobile) Raum-Ansicht: Küche antippen → die Ansicht zoomt auf die
  Küche (Test-Hook: Raum und Zoom > 1,5), „✕“ und „💡“ sind da; „💡“ schaltet das Licht der Küche;
  „✕“ bzw. Esc zoomt zurück (Zoom 1); der Wichtel läuft dabei weiter; kein Querscrollen auf dem
  Handy. Antippen des Lichtschalters schaltet weiter direkt.
- **WH-AK-34** (Vitest) Mahlzeiten: an einem Spieltag genau fünf Mahlzeiten zu den festen
  Zeiten, solange er wach ist; jede nimmt genau einen Vorrat; mehr als 10 Vorräte geht nicht;
  leerer Schrank zur Mahlzeit → Beschwerde-Satz und Hinweis zum Einkaufen, nie zweimal derselbe
  Satz hintereinander; Hunger bleibt zwischen 0 und 100; die Abwesenheit (höchstens ein Tag)
  verbraucht höchstens fünf Vorräte. (E2E) Leerer Schrank, Zeit auf eine Mahlzeit stellen →
  Sprechblase mit der Beschwerde, 🧺 leuchtet; einkaufen → das Leuchten ist weg, der Schrank zeigt
  den Vorrat; bei vollem Schrank zeigt „Einkaufen“ „Der Schrank ist voll!“.
- **WH-AK-35** (Vitest) Der Plan hat Platz für die Kirche über der Erde, das Haus passt weiter ins
  Bild. (E2E) Kirche mit Portal, Stufen und Wichteltür sind zu sehen (Test-Hook); Anklopfen zoomt
  auf die Wichteltür und danach wieder zurück; Fenster zeigen weiter den Himmel; kein seitliches
  Scrollen auf dem Handy. Glocke: zur Mittagszeit einmal je Spieltag (Test-Hook).
- **WH-AK-36** (Vitest) Klopfen zählen: 1–2 Klopfer in 5 s → nichts; 3 Klopfer in 5 s → Wichtel
  kommt an die Tür; 3 Klopfer über mehr als 5 s verteilt → nichts; danach 1 Minute Pause; schlafend
  → nur Murmeln, Tätigkeit bleibt „schlafen“; nach dem Rausschauen geht die vorige Tätigkeit
  weiter; Freundschaft bleibt gleich. (E2E) Jeder Klopfer zeigt eine TOK!-Blase (Test-Hook).
  Dreimal auf die Wichteltür tippen → Sprechblase „Wer
  klopft denn da?“, der Wichtel ist an der Tür (Test-Hook), die Tür ist offen und gezoomt, danach
  die Sprechblase mit „Niemand da“ und er ist wieder unten.
- **WH-AK-37** (Vitest) „Benutz den Computer!“: Dachboden offen → Tätigkeit am Computer auf dem
  Dachboden; zu → am Laptop im Wohnzimmer; Satz mit der nächsten Ankunft bzw. ohne Verbindung; sehr
  müde → Nein. (E2E, Antwort gestellt) Knopf ist immer da; Dachboden zu → Antippen → Sprechblase mit
  der Ankunft, Wichtel im Wohnzimmer am Laptop (Test-Hook); offen → am Computer auf dem Dachboden.
- **WH-AK-38** (Vitest) Zeitraum: 30.11. nein, 1.12.–6.1. ja, 7.1. nein; Türchen: am 5.12. sind
  1–5 zu öffnen, 6 nicht; ab 24.12. alle; geöffnete Türchen gelten je Jahr, ein Türchen nur einmal;
  Überraschung wirkt (Schokolade Spaß, Plätzchen Hunger). (E2E) Mit `datum=2026-12-05`: Baum und
  Kalender sind da (Test-Hook), Knopf „📅 Adventskalender“ öffnet 24 Türchen, „5“ öffnen →
  Sprechblase, „6“ ist zu; nach Neuladen ist 5 noch offen. Mit `datum=2026-12-24`: Geschenke unter
  dem Baum. Mit `datum=2026-02-01`: kein Baum, kein Kalender, kein Knopf.
- **WH-AK-39** (Vitest) Häuserliste: alter Spielstand wird Haus 1; Haus anlegen, wechseln,
  ausziehen; höchstens 6; Lautstärke gemeinsam. (E2E) Mit einem Haus startet der Startbildschirm,
  „➕ Neues Wichtelhaus“ → Einzug → zweites Haus; „🏠 Häuser“ zeigt beide Karten; erstes öffnen →
  sein Name; Auszug mit Nachfrage entfernt eine Karte; nach Neuladen bleibt die Liste.
- **WH-AK-40** (Vitest) Stadtbummel: Bitte tagsüber ok, nachts/Regen/müde freundliches Nein;
  Ablauf raus → Laden → zurück; danach weitere Tätigkeit; Brot nur bei Platz im Schrank; Spaß
  +15 %; Satz im Brief. (E2E) „🏙️ Geh in die Stadt!“ → er ist draußen (Test-Hook), die Ansicht
  folgt ihm (Zoom > 1), eine Laden-Sprechblase erscheint, danach ist er wieder drinnen.
- **WH-AK-41** (Vitest) Mädchen oder Junge: neuer Wichtel speichert die Wahl; alter Spielstand
  ohne Angabe → Junge; Texte und Briefe nutzen „sie/ihr/Wichtelin“ bzw. „er/ihm/Wichtel“. (E2E)
  Einzug mit „👧 Wichtel-Mädchen“ → Test-Hook meldet Mädchen; nach Neuladen bleibt es.
- **WH-AK-42** (Vitest) Klingeln: ein Klingeln holt ihn an die Tür (wie dreimal Klopfen); schläft
  er → nur Murmeln; danach 1 Minute Pause, die auch fürs Klopfen gilt. (E2E) Klingelknopf antippen
  → „DING-DONG!“-Blase, Wichtel ist an der Tür (Test-Hook).
- **WH-AK-43** (Vitest) Flugzeugmodell: 7 von 8 Sorten → kein Modell, mit der 8. → Modell
  freigeschaltet (einmal), gespeichert; alter Spielstand mit vollem Buch → Modell beim Laden; vor
  der Freischaltung fehlt es in der Geschenkliste; nach dem Verschenken gehört es dem Wichtel und
  ist nicht noch einmal verschenkbar; Spielen erhöht Spaß und ist nur mit Modell möglich.
- **WH-AK-44** (E2E) Volles Flugzeugbuch (Test-Hook) → Belohnungs-Sprechblase und Modell im Buch →
  „Geschenk bringen“ zeigt das Flugzeugmodell → verschenken → Test-Hook meldet „gehört dem
  Wichtel“ → Anklopfen → „✈️ Spiel mit dem Flugzeug!“ → Test-Hook meldet die Tätigkeit
  „Flugzeug fliegen lassen“ (oder ein freundliches Nein mit Sprechblase).
- **WH-AK-10** Fokusverlust pausiert; Spiel erscheint im Portal mit Version 1.0.0.
- **WH-AK-11** Ruhe-Regeln (Vitest + E2E): keine Zeitlimits, kein Verlieren, keine Punkte; alle
  Leerlauf-Animationen haben Zyklen ≥ 4 s (Atmen/Laterne 10 s); nichts blinkt schneller als 3 Hz;
  Lautstärke startet bei 30 %, Stummschalten und Lautstärke bleiben nach Neuladen; bei
  `prefers-reduced-motion` laufen Animationen langsamer.
- **WH-AK-12** (E2E) Ruhemoment: Laterne wird 5 s heller und 5 s dunkler; „Fertig“ beendet ihn
  jederzeit. Ruhe-Tätigkeit „Haustier bürsten“ per Halten löst eine sanfte Animation aus.
