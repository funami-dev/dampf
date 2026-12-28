# 005 – Dampf-Magazin (wöchentlich), Ausgabe 1

**Status:** Abgenommen

## Zweck

Ein **16-seitiges Magazin** über Dampf zum Blättern, Ausdrucken und Weitergeben: Berichte zu
den Spielen für Kinder und Eltern, dazu ein Teil „Hinter den Kulissen“ mit
Entwickler-Informationen.

## Erscheinen (Wunsch im Chat)

- Das Magazin erscheint **jeden Sonntag** mit einer neuen Ausgabe (Nr. 1 am Sonntag, 20. Dezember 2026). Jede Ausgabe zeigt den Stand der Spiele an ihrem Erscheinungstag.
- **Redaktionskonferenz freitags:** Claude erinnert den Nutzer jeden Freitag und bringt einen
  Themenvorschlag für die Ausgabe am Sonntag mit (Neues der Woche aus den Neuigkeiten,
  Feedback-Zahlen, Ideen). Die Themen werden wie immer im Spec abgenommen (je Ausgabe ein
  Abschnitt „Ausgabe N“ in diesem Spec), dann wird gebaut und am Sonntag gemergt.
- Ausgabe 1 hat 16 Seiten; spätere Ausgaben dürfen kürzer sein (mindestens 4 Seiten, immer
  durch 4 teilbar, damit man sie als Heft drucken kann).

## Format (abgenommen im Chat)

- **PDF, A4-Hochformat, genau 16 Seiten**, druckbar (auch schwarz-weiß noch lesbar), zum
  Herunterladen unter `https://dampf.vercel.app/magazin/dampf-<NN>.pdf`.
- Jede Ausgabe liegt in `magazin/<NN>/` (Texte, Bilder, `fakten.json`). Gebaut aus HTML/CSS und mit dem vorhandenen Chromium als PDF
  gedruckt (`npm run magazin`). Der Text bleibt im PDF auswählbar und durchsuchbar.
- **Stil:** Dampf-Farben und Pixel-Schrift für Überschriften wie auf der Startseite,
  Comic-Titelbild im Stil des Hero-Banners (Chibi-Figuren). In den Spielberichten
  **echte Spielbilder** (Screenshots in hoher Auflösung).
- **Zielgruppe:** Kinder von etwa 8 bis 12 Jahren und ihre Eltern. Kurze Sätze, viele
  Bilder, Infokästen. Der Entwickler-Teil ist für neugierige Kinder geschrieben, mit einem
  Kasten „Für Große“ je Seite.
- Zu jedem Spiel gibt es einen **QR-Code** mit Link direkt ins Spiel.

## Seitenplan

Die Mitte des Hefts (Seiten 8–9) ist ein Poster zum Heraustrennen.

| Seite | Inhalt                                                                                                                                                                                                                                                                                                         |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | **Titel:** „DAMPF – Das Magazin“, Nr. 1, Dezember 2026. Comic-Titelbild mit Figuren aus mehreren Spielen. Anrisse: „Tagebuch eines Gestrandeten“, „Hilden-Rallye“, „Wie programmiert man mit einer KI?“.                                                                                                       |
| 2     | **Hallo! + Inhalt:** Was ist Dampf (kostenlose Browserspiele, ohne Anmeldung, ohne Werbung), 12 Spiele seit November 2026, Inhaltsverzeichnis.                                                                                                                                                                 |
| 3     | **Alle 12 Spiele auf einen Blick:** Karte je Spiel mit Bild, einem Satz, Art (ruhig, schnell, knobeln, 3D), Steuerung und QR-Code.                                                                                                                                                                             |
| 4–5   | **Titelgeschichte: Tagebuch eines Gestrandeten.** „Die Gestrandeten“ als Tagebuch erzählt: Absturz, das erste Feuer, Hütte, Tiere, Rettung. Dazwischen Spielbilder und Kästen mit Überlebens-Tipps. Am Rand: Das Spiel mit den meisten Updates (Version 1.42), entstanden aus einem kleinen Waldlager.         |
| 6     | **Hilden-Rallye:** Fünf Orte in „Mein Hilden“ finden (z. B. Stadtpark, Reformationskirche, Bahnhof, Alter Markt, Wilhelm-Busch-Schule), zu jedem eine Frage zum Ankreuzen. Tipp: zu Fuß gehen oder mit dem Ortsbus O3 hinfahren. Kasten „Wusstest du?“ mit Zahlen zur 3D-Stadt (Gebäude, Bäume, Haltestellen). |
| 7     | **Der große Planeten-Vergleich:** Wie schwer wärst du auf Mond, Mars, Venus und Jupiter? Tabelle zum Ausrechnen mit dem eigenen Gewicht, dazu: Warum landet man im Planetenlander auf dem Mond so viel leichter?                                                                                               |
| 8–9   | **Poster:** alle Spielfiguren zusammen im Comic-Stil (Mauli, Schweini, Matti, Ukri, Semlaki, Billy, der Wichtel, die Gestrandeten, Kapitän, Pilot …) vor einer Dampf-Landschaft.                                                                                                                               |
| 10    | **Steckbriefe der Figuren:** sechs bis acht Figuren mit Bild, Spiel, Lieblingsessen, Stärke und Geheimnis.                                                                                                                                                                                                     |
| 11    | **Noch mehr Spiele:** Wichtelhaus, Knobel-Insel, Kabelsalat, Pilot Pro, Juist-Fähre, Kassen-Held, Snake – je ein Spielbild, ein Satz und ein Profi-Tipp („Wusstest du, dass …?“).                                                                                                                              |
| 12–13 | **Hinter den Kulissen: So entsteht ein Spiel.** Comic-Strecke: Wunsch → Plan (Spec) → „Passt so!“ (Abnahme) → Tests → Programmieren → Vorschau → live. Mit Versionsnummern und Neuigkeiten erklärt.                                                                                                            |
| 14    | **Wie programmiert man mit einer KI?** Für Kinder erklärt: Was Claude macht, was der Mensch entscheidet, warum Tests wichtig sind. Kasten „Für Große“: Monorepo, Vite, Three.js, Astro, Vercel, Playwright-Tests, echte Daten (OpenStreetMap, Fahrplan).                                                       |
| 15    | **Leserbriefe – Ihr habt gefragt, wir haben gebaut:** fünf bis sechs Wünsche aus dem Feedback **sinngemäß** und was daraus wurde (z. B. Haltestellen in Hilden, Flugzeugmodell im Wichtelhaus). Dazu: wie viele Wünsche schon umgesetzt sind und wie der Feedback-Knopf funktioniert.                          |
| 16    | **Male dein eigenes Spiel:** leere Spielkarte zum Ausfüllen (Titel, Bild, Regeln) und der Hinweis, die Idee über das Ideen-Banner auf der Startseite zu schicken. Unten: Lösungen der Hilden-Rallye (auf dem Kopf), Vorschau auf Ausgabe 2, Impressum und Quellen, QR-Code zur Startseite.                     |

Alle Zahlen (Versionen, Anzahl Spiele, Gebäude, Haltestellen, umgesetzte Wünsche) werden
beim Bauen aus den Daten im Repo bzw. der Feedback-Statistik gelesen und für die Ausgabe in
`magazin/01/fakten.json` festgehalten. So bleibt jede Ausgabe ein fester Stand.

## Startseite und Archiv

- Die Startseite zeigt **immer** den Kasten **„📰 Dampf-Magazin“** mit Titelbild, Nummer und
  Datum der **neuesten** Ausgabe und Link zum PDF, dazu einen Link „Alle Ausgaben“.
- **Archiv** unter `/magazin/`: alle bisherigen Ausgaben, neueste zuerst, je mit Titelbild,
  Nummer, Datum, den Titelthemen und Link zum PDF.
- Die Liste der Ausgaben steht in `magazin/ausgaben.json` (Nummer, Datum, Titelthemen,
  Seitenzahl); Startseite und Archiv werden daraus beim Bauen erzeugt.

## Bauen und Testen

- `npm run magazin:fakten -- <Nr>` friert die Zahlen einer Ausgabe in `magazin/<NN>/fakten.json`
  ein (einmal vor dem Schreiben). `npm run magazin -- <Nr>` baut PDF und Titelbild nach
  `apps/portal/public/magazin/` (`--vorschau` legt zusätzlich Seitenbilder zum Ansehen ab).
- Ändert ein PR nur eine Ausgabe (`magazin/`, die fertigen Hefte, `e2e/magazin.spec.ts`), laufen
  nur die Magazin-E2E-Tests (Ergänzung zu BUILD-AK-15). Der Baukasten `magazin/kit/` gehört dazu;
  Portal-Code (`apps/portal/src`) zählt weiter als gemeinsamer Code.

## Datenschutz und Quellen

- Feedback nur als Zahlen und sinngemäße Beispiele, ohne wörtliche Zitate und ohne
  persönliche Angaben.
- Keine Fotos von Personen. Echte Marken (EDEKA, Frisia, Airlines) nur so, wie sie in den
  Spielen vorkommen.
- Quellenangaben wie in den Spielen: © OpenStreetMap-Mitwirkende (ODbL), Overture Maps,
  Geobasis NRW, Fahrplan DELFI e.V. / gtfs.de (CC BY 4.0).

## Akzeptanzkriterien

- **MAG-AK-01** (Vitest) `dampf-01.pdf` hat genau 16 Seiten im A4-Hochformat und ist höchstens
  15 MB groß.
- **MAG-AK-02** (Vitest) Jedes veröffentlichte Spiel kommt im PDF-Text mit seinem Titel vor,
  und zu jedem gibt es einen Link bzw. QR-Code auf `/games/<slug>/`.
- **MAG-AK-03** (Vitest) Die Seitenzahlen im Inhaltsverzeichnis stimmen mit den Seiten der
  Artikel überein.
- **MAG-AK-04** (Vitest) Alle Zahlen im Heft stammen aus `fakten.json`. Die Versionen darin
  entsprechen dem Stand beim Erscheinen.
- **MAG-AK-05** (Vitest) Im PDF-Text stehen die Quellenangaben (OpenStreetMap, DELFI/gtfs.de
  mit CC BY 4.0), aber keine Feedback-IDs und keine E-Mail-Adressen.
- **MAG-AK-06** (E2E) Die Startseite zeigt den Magazin-Kasten mit der neuesten Ausgabe, der
  Link liefert das PDF; „Alle Ausgaben“ führt zum Archiv.
- **MAG-AK-07** (Vitest) `magazin/ausgaben.json`: Nummern lückenlos ab 1, jedes Datum ist ein
  Sonntag, zu jeder Ausgabe gibt es PDF und Titelbild; Seitenzahl durch 4 teilbar.
- **MAG-AK-08** (E2E) Das Archiv `/magazin/` listet alle Ausgaben, neueste zuerst, mit
  funktionierenden Links.

## Entscheidungen (im Chat)

- PDF zum Drucken (kein Web-Magazin).
- Echte Spielbilder in den Berichten; Comic für Titel, Poster, Steckbriefe und
  Hinter-den-Kulissen.
- Auf der Startseite verlinkt, immer mit der neuesten Ausgabe; Archiv aller Ausgaben.
- Erscheint jeden Sonntag, Redaktionskonferenz freitags.

## Ausgabe 2 (Sonntag, 3. Januar 2027)

Vom Nutzer im Chat abgenommen am 28.12.2026 (Seitenplan wie vorgeschlagen, 8 Seiten). Für
Sonntag, 27.12.2026 ist keine Ausgabe erschienen; Nr. 2 folgt am 3.1.2027 (Nummern bleiben
lückenlos). Titelthema ist das Neue seit Ausgabe 1: **Töwerland** (Version 0.14 bis 0.19).

| Seite | Inhalt                                                                                                                                                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | **Titel:** „Willkommen auf Töwerland!“ Comic: Juist bei Ebbe, die Fähre sitzt im Watt fest, ein Inselflieger startet. Anrisse: Ebbe, Flut und Fahrplan · Ein Hafen auf dem Festland · Wie kommt das echte Juist ins Spiel? |
| 2     | **Hallo + Inhalt:** Anzahl Spiele, das Neue seit Ausgabe 1 in Kürze, Inhaltsverzeichnis, Zahlenleiste.                                                                                                                     |
| 3–4   | **Titelgeschichte: Bürgermeister auf Juist.** Bauen, Fähren nach dem echten Wasserstand, Gäste und Einheimische, Läden, Flugplatz, Zeitung, Norddeich und Güter – mit Spielbildern und dem Kasten „5 Profi-Tipps“.         |
| 5     | **Mitmach-Seite: Das Tide-Rätsel.** Die echte Tidekurve vom Erscheinungstag (Modell aus dem Spiel) mit Fragen: Wann ist Hochwasser? Wann kommt die Fähre durch? Dazu ein kleines Fahrplan-Puzzle.                          |
| 6     | **Hinter den Kulissen: Wie kommt das echte Juist ins Spiel?** Karte aus OpenStreetMap (über Overture Maps) in Kacheln umgerechnet, Gezeiten aus Pegeldaten. Kasten „Für Große“.                                            |
| 7     | **Leserbriefe** sinngemäß: Wünsche, die in Töwerland umgesetzt wurden (Zeitung, Läden, Flugplatz, Zeitungsname), dazu die Zahl der umgesetzten Wünsche.                                                                    |
| 8     | **Lösungen** (auf dem Kopf), **alle Spiele mit Version und Link**, Vorschau auf Nr. 3, Impressum und Quellen, QR-Codes zu Töwerland und zur Startseite.                                                                    |

- Zahlen (Spiele, Updates, Versionen, umgesetzte Wünsche, Tidezeiten, Mindestwasserstand der
  Startfähre) stehen in `magazin/02/fakten.json`. Sie werden am Samstag/Sonntag vor dem
  Erscheinen neu erzeugt, damit das Heft den Stand vom Erscheinungstag zeigt.
- Spielbilder: Bildschirmfotos aus Töwerland (wie im Handbuch).
- Gemergt wird erst am Erscheinungstag (auf Zuruf), damit die Startseite die Ausgabe nicht zu
  früh zeigt.
