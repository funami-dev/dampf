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

| Seite | Inhalt                                                                                                                                                                                                                                                                                                |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | **Titel:** „DAMPF – Das Magazin“, Nr. 1, Dezember 2026. Comic-Titelbild mit Figuren aus mehreren Spielen, drei Anrisse (Titelgeschichte, Hilden in 3D, So entsteht ein Spiel).                                                                                                                        |
| 2     | **Hallo! + Inhalt:** Was ist Dampf (kostenlose Browserspiele, ohne Anmeldung, ohne Werbung), 12 Spiele seit November 2026, Inhaltsverzeichnis.                                                                                                                                                        |
| 3     | **Alle 12 Spiele auf einen Blick:** Karte je Spiel mit Bild, einem Satz, Art (ruhig, schnell, knobeln, 3D), Steuerung und QR-Code.                                                                                                                                                                    |
| 4–5   | **Titelgeschichte: Die Gestrandeten.** Das Spiel mit den meisten Updates (Version 1.42). Was es auf der Insel zu tun gibt, fünf Tipps zum Überleben, wie das Spiel aus einem kleinen Waldlager gewachsen ist.                                                                                         |
| 6     | **Mein Hilden:** ganz Hilden als 3D-Miniatur, zu Fuß durch die Stadt, Tag und Nacht, der Ortsbus O3 nach echtem Fahrplan, die neuen Haltestellen. Kasten „Findest du deine Straße?“.                                                                                                                  |
| 7     | **Wichtelhaus:** der Wichtel unter der Reformationskirche, Adventskalender, Weihnachtsbaum, Geschenke wie das Flugzeugmodell. Kasten „Was wünscht sich dein Wichtel?“.                                                                                                                                |
| 8     | **Hoch hinaus:** Planetenlander (Wissenskasten: warum man auf dem Mond leichter landet) und Pilot Pro (Flugzeuge und Airlines über Düsseldorf).                                                                                                                                                       |
| 9     | **Knobeln und Basteln:** Knobel-Insel (Pfannkuchen-Turm, Fuchs-Gans-Korn) und Kabelsalat (Wissenskasten: Wie funktioniert ein Stromkreis?).                                                                                                                                                           |
| 10    | **Kurz getestet:** Snake, Himmelhüpfer, SemUkri Run, Kassen-Held, Juist-Fähre – je ein kurzer Test mit „Das macht Spaß“ und einem Profi-Tipp.                                                                                                                                                         |
| 11    | **Rätselseite:** Kreuzworträtsel und Suchbild mit Begriffen und Figuren aus den Spielen. Lösung auf Seite 16.                                                                                                                                                                                         |
| 12–13 | **Hinter den Kulissen: So entsteht ein Spiel bei Dampf.** Der Weg als Comic-Strecke: Wunsch → Plan (Spec) → „Passt so!“ (Abnahme) → Tests → Programmieren mit Claude → Vorschau → live. Mit Versionen und Neuigkeiten. Kasten „Für Große“: Monorepo, Vite, Three.js, Astro, Vercel, Playwright-Tests. |
| 14    | **Hinter den Kulissen: Wie Hilden in den Computer kommt.** Von echten Kartendaten (OpenStreetMap, Overture, Geobasis NRW, Fahrplan) zur 3D-Stadt, mit Zahlen: Gebäude, Bäume, Laternen, Haltestellen, Busfahrten.                                                                                     |
| 15    | **Euer Feedback:** Der Feedback-Knopf in jedem Spiel, was mit einem Wunsch passiert, wie viele Wünsche schon umgesetzt sind. Drei Beispiele **sinngemäß** (keine Zitate, keine Namen). „Neu im Dezember“: Highlights aus den Neuigkeiten.                                                             |
| 16    | **Rückseite:** Rätsel-Lösung, Vorschau auf Ausgabe 2, Impressum und Quellenangaben, QR-Code zur Startseite.                                                                                                                                                                                           |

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
4. **Themen:** Soll ein Spiel eine eigene Seite bekommen oder ein Thema dazu (z. B. ein
   Interview mit einer Spielfigur, Steckbriefe der Figuren, eine Bastelseite)?
