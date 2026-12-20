# 005 – Dampf-Magazin, Ausgabe 1

**Status:** Entwurf

## Zweck

Ein **16-seitiges Magazin** über Dampf zum Blättern, Ausdrucken und Weitergeben: Berichte zu
den Spielen für Kinder und Eltern, dazu ein Teil „Hinter den Kulissen“ mit
Entwickler-Informationen. Ausgabe 1 erscheint im Dezember 2026 und zeigt den Stand der
Spiele zu diesem Zeitpunkt.

## Format (Vorschlag, offene Punkte unten)

- **PDF, A4-Hochformat, genau 16 Seiten**, druckbar (auch schwarz-weiß noch lesbar), zum
  Herunterladen unter `https://dampf.vercel.app/magazin/dampf-01.pdf`.
- Gebaut aus HTML/CSS im Repo (`magazin/01/`) und mit dem vorhandenen Chromium als PDF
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
`magazin/01/fakten.json` festgehalten. So bleibt Ausgabe 1 ein fester Stand.

## Startseite

- Unter den Neuigkeiten ein kleiner Kasten **„📰 Dampf-Magazin Nr. 1“** mit Titelbild und
  Link zum PDF.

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
- **MAG-AK-06** (E2E) Die Startseite zeigt den Magazin-Kasten, der Link liefert das PDF.

## Offene Punkte (zur Abnahme)

1. **Format:** PDF zum Drucken (Vorschlag) oder lieber ein Web-Magazin zum Blättern im
   Browser?
2. **Bilder:** echte Spielbilder in den Berichten und Comic nur für Titel und
   Hinter-den-Kulissen (Vorschlag), oder durchgehend Comic-Stil?
3. **Veröffentlichen:** auf der Startseite verlinken (Vorschlag) oder erst einmal nur als
   Datei für dich?
