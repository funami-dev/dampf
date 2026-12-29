# Spiel: Quiz-Million

**Status:** Umgesetzt (veröffentlicht 29.12.2026 auf Zuruf)
**Slug:** `quiz-million`
**Name:** „Quiz-Million“ (Arbeitstitel)

## Zweck

Ein Quiz für Kinder von **8 bis 11 Jahren**: 15 Fragen mit je 4 Antworten, eine Gewinnleiter bis
zur **Million (Spielgeld)**, zwei Sicherheitsstufen und Joker. Wunsch des Nutzers im Chat
(29.12.2026): Fragen aus dem Allgemeinwissen und zu den **Mario-Filmen**, 50:50-Joker,
Sicherheitsstufen bei 500 und 16.000, ein **gespielter Publikumsjoker**.

**Eigenes Spiel, keine Nachbildung:** Die Spielidee (Fragenleiter mit Jokern) ist ein bekanntes
Quiz-Format. Name, Logo, Studio-Look, Musik und Sprüche einer bestimmten TV-Sendung werden
**nicht** übernommen. Das Spiel hat einen eigenen Namen, eine eigene Moderatorfigur und den
Dampf-Stil.

## Ablauf

1. **Start:** Titelbild mit der Moderatorfigur, Knopf „Los geht's!“ und Auswahl der Themen
   (siehe „Fragen“).
2. **Frage:** Oben die Gewinnleiter, in der Mitte die Frage, darunter 4 große Antwortknöpfe
   **A, B, C, D**. **Keine Zeitbegrenzung.**
3. **Antwort wählen:** Die Antwort wird erst orange markiert („Ist das dein letztes Wort?“ als
   freundlicher Hinweis, Knopf „Ja, einloggen!“ / „Doch nicht“). Dann kurz Spannung (etwa
   1 Sekunde), dann **grün** (richtig) bzw. **rot** mit der richtigen Antwort in grün.
4. **Richtig:** Die Leiter steigt eine Stufe. Zu jeder Frage gibt es nach dem Auflösen einen
   kurzen **„Wusstest du?“-Satz** (ein Satz Erklärung).
5. **Falsch:** Das Spiel endet. Man bekommt den Betrag der **letzten erreichten
   Sicherheitsstufe** (0 €, 500 € oder 16.000 €).
6. **Aussteigen:** Vor dem Einloggen einer Antwort kann man jederzeit „Aussteigen“ und nimmt den
   bisher erreichten Betrag mit. Danach wird die richtige Antwort trotzdem gezeigt.
7. **Ende:** Ergebnisbildschirm mit Betrag (als Spielgeld, mit Konfetti ab 16.000 €), wie viele
   Fragen richtig waren, und „Nochmal spielen“. Bei der Million ein großes Finale.

## Gewinnleiter (Spielgeld)

| Frage | Betrag       | Frage | Betrag          | Frage | Betrag          |
| ----- | ------------ | ----- | --------------- | ----- | --------------- |
| 1     | 50 €         | 6     | 1.000 €         | 11    | 32.000 €        |
| 2     | 100 €        | 7     | 2.000 €         | 12    | 64.000 €        |
| 3     | 200 €        | 8     | 4.000 €         | 13    | 125.000 €       |
| 4     | 300 €        | 9     | 8.000 €         | 14    | 500.000 €       |
| 5     | **500 €** 🔒 | 10    | **16.000 €** 🔒 | 15    | **1.000.000 €** |

🔒 = Sicherheitsstufe. Überall steht klar „Spielgeld“; es gibt nichts zu kaufen oder zu gewinnen.

## Joker

Jeder Joker einmal pro Spiel, als runde Knöpfe neben der Leiter; benutzte Joker sind
durchgestrichen.

- **50:50:** Zwei falsche Antworten verschwinden. Welche, wird zufällig gewählt.
- **Publikum:** Ein gezeichnetes Publikum „stimmt ab“ (Balken wachsen über etwa 2 Sekunden).
  Das Ergebnis ist **gespielt**, nicht echt: Bei leichten Fragen liegt die richtige Antwort klar
  vorn (etwa 60–85 %), bei schweren weniger deutlich (etwa 35–55 %), und **ab Frage 11 kann das
  Publikum auch einmal danebenliegen** (in etwa 1 von 5 Fällen liegt eine falsche Antwort vorn).
  Nach 50:50 stimmt das Publikum nur über die zwei übrigen Antworten ab. Die Prozente ergeben
  zusammen 100.
- Kein Telefonjoker (siehe offene Punkte).

## Fragen

- **Zielgruppe 8–11 Jahre:** kurze, klare Sätze, keine Fangfragen, keine Fragen zu Gewalt,
  Politik, Religion oder Krankheit. Jede Frage hat genau eine eindeutig richtige Antwort; die
  falschen Antworten sind plausibel, aber eindeutig falsch.
- **Themen:**
  - **Allgemeinwissen:** Tiere, Natur, Körper, Weltall, Erdkunde (Deutschland, Europa, Welt),
    Sport, Essen, Sprache und Wörter, Rechnen, Musik und Instrumente, Erfindungen, Märchen und
    Kinderbücher (Klassiker).
  - **Mario-Filme:** Fragen zu den Kinofilmen „Der Super Mario Bros. Film“ (2023) und „Der Super
    Mario Galaxy Film“ (2026) – Figuren, Orte, Handlung – sowie zu den bekannten Figuren der
    Mario-Welt. Nur **Text**, keine Bilder, Logos, Musik oder Filmausschnitte.
- **Themenwahl beim Start:** „Mischung“ (Standard: etwa jede vierte Frage ist eine Mario-Frage),
  „Nur Allgemeinwissen“ oder „Nur Mario-Filme“.
- **Schwierigkeit:** jede Frage hat Stufe **1–5** (1 = sehr leicht, 5 = knifflig, aber für
  Kinder lösbar). Fragen 1–3 → Stufe 1, 4–6 → Stufe 2, 7–9 → Stufe 3, 10–12 → Stufe 4, 13–15 →
  Stufe 5.
- **Umfang:** mindestens **350 Fragen Allgemeinwissen** und **75 Mario-Fragen**, in jeder Stufe
  mindestens 50 bzw. 12, damit sich Fragen selten wiederholen.
- **Keine Wiederholung:** In einem Spiel kommt keine Frage zweimal. Über mehrere Spiele merkt sich
  das Spiel (im Browser) die zuletzt gestellten Fragen und nimmt zuerst ungestellte.
- **Antworten gemischt:** Die Reihenfolge der 4 Antworten wird pro Spiel zufällig gemischt.
- **Richtigkeit:** Jede Frage wird beim Schreiben geprüft; Mario-Fragen nur mit Fakten, die
  sicher aus den Filmen stammen. Fragen, die Zahlen oder Rekorde enthalten, bekommen im Datensatz
  eine kurze Quelle (z. B. Wikipedia-Artikel). Unsichere Fragen kommen nicht hinein.
- Fragen liegen als Daten (`src/data/fragen.ts` o. ä.) im Repo, nicht auf einem Server.

## Darstellung

- **Bühne im Dampf-Stil**, hell und freundlich (keine dunkle Studio-Optik mit Lichtkegeln wie im
  Fernsehen): bunter Vorhang, Pult, Publikum als einfache gezeichnete Figuren.
- **Moderatorfigur:** eine eigene Figur, z. B. **Professor Uhu** (eine Eule mit Fliege), die die
  Fragen „vorliest“ (Sprechblase), mitfiebert und am Ende gratuliert bzw. tröstet. Alles per Code
  gezeichnet, keine Bilddateien.
- **Bedienung:** Frage und Antworten als große, gut lesbare Knöpfe (HTML über einer Canvas-Bühne).
  Auf dem Handy untereinander, auf dem Desktop 2 × 2.
- **Kein Sound** im MVP.

## Steuerung

| Aktion         | Maus / Touch                 | Tastatur          |
| -------------- | ---------------------------- | ----------------- |
| Antwort wählen | Antwortknopf antippen        | A, B, C, D        |
| Einloggen      | „Ja, einloggen!“             | Enter             |
| Doch nicht     | „Doch nicht“                 | Esc               |
| Joker          | Joker-Knopf                  | 5 (50:50), P      |
| Aussteigen     | „Aussteigen“ (mit Rückfrage) | –                 |
| Weiter         | „Nächste Frage“              | Enter / Leertaste |

Alle Bedienelemente im sicheren Bereich (MANIFEST-AK-08).

## Technik

Vite + TypeScript wie die anderen Spiele; die Bühne als Canvas (Phaser oder Canvas 2D), Fragen
und Knöpfe als HTML. Spiellogik (Leiter, Sicherheitsstufen, Aussteigen, Joker, Publikums-
Verteilung, Fragenauswahl mit Seed) als reines TypeScript, testbar. Neues Spiel zuerst mit
`status: "draft"` in einen PR (Spec 003), veröffentlicht erst auf Zuruf.

## Akzeptanzkriterien

- **QM-AK-01** Gewinnleiter: 15 Stufen mit den Beträgen aus der Tabelle; Sicherheitsstufen bei
  Frage 5 (500 €) und Frage 10 (16.000 €).
- **QM-AK-02** Falsche Antwort → Betrag der letzten erreichten Sicherheitsstufe (0 / 500 /
  16.000 €); Aussteigen → bisher erreichter Betrag; 15 richtig → 1.000.000 €.
- **QM-AK-03** 50:50 entfernt genau zwei falsche Antworten, nie die richtige; nur einmal pro
  Spiel.
- **QM-AK-04** Publikum: Prozente sind ganze Zahlen und ergeben 100; nur nicht entfernte
  Antworten bekommen Stimmen; bei Stufe 1–2 liegt immer die richtige Antwort vorn; ab Frage 11
  liegt sie über viele Spiele in etwa 1 von 5 Fällen nicht vorn; nur einmal pro Spiel;
  deterministisch je Seed.
- **QM-AK-05** Fragenkatalog: mindestens 350 Allgemein- und 75 Mario-Fragen; jede Frage hat
  Text, genau 4 verschiedene Antworten, genau eine richtige, Stufe 1–5, Thema und „Wusstest
  du?“-Satz; Mindestzahl je Stufe wie oben; keine doppelten Fragen.
- **QM-AK-06** Fragenauswahl: Frage n hat die Stufe laut Tabelle; keine Frage zweimal in einem
  Spiel; „Nur Mario“ / „Nur Allgemein“ / „Mischung“ (etwa jede vierte Mario) werden eingehalten;
  zuletzt gestellte Fragen kommen erst wieder, wenn die ungestellten einer Stufe aufgebraucht
  sind.
- **QM-AK-07** Antwortreihenfolge wird gemischt; die richtige Antwort steht über viele Spiele
  auf allen Plätzen A–D etwa gleich oft.
- **QM-AK-08** (E2E Desktop) Spiel starten, eine Frage mit der Tastatur richtig beantworten
  (Antwort über einen Test-Haken ermittelt), einloggen, Leiter steigt; 50:50 benutzen (zwei
  Antworten verschwinden); Publikum benutzen (Balken mit Prozenten); aussteigen → Ergebnis mit
  Betrag.
- **QM-AK-09** (E2E Mobile 375×667) Antworten per Touch, Joker und „Aussteigen“ sichtbar und
  bedienbar, nichts abgeschnitten; eine falsche Antwort beendet das Spiel mit Sicherheitsbetrag.
- **QM-AK-10** Überall steht „Spielgeld“; weder Name noch Logo einer TV-Sendung kommen im Spiel
  vor.

## Nicht-Ziele (MVP)

- Kein Telefonjoker, keine Zeitbegrenzung, kein Sound, keine Bestenliste online, kein
  Mehrspieler, keine Bilder oder Musik aus den Mario-Filmen, kein echtes Geld.

## Entscheidungen (im Chat, 29.12.2026)

- Grundspec abgenommen; Name „Quiz-Million“; Mario-Anteil in der Mischung jede vierte Frage;
  zwei Joker (50:50 und Publikum), kein dritter Joker.

## Themen und Fragenkatalog (Entwurf)

### Allgemeinwissen: 14 Themen

Jedes Thema bekommt **mindestens 25 Fragen**, verteilt auf die Stufen 1–5 (je Thema und Stufe
4–6 Fragen); „Körper und gesunde Ernährung“ mindestens 30. Zusammen mindestens 350 Fragen, je
Stufe mindestens 70. Nachtrag im Chat (29.12.2026): Wunsch nach Fragen zu gesunder Ernährung und
wie der Körper funktioniert, zu Minecraft und zu Flugzeugen.

| Thema                           | Was drankommt                                                                                                                                                   |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🐾 Tiere                        | Haustiere, Bauernhof, Wald, Meer, Dinosaurier, Tierbabys, Rekorde (schnellstes, größtes Tier)                                                                   |
| 🌳 Natur und Wetter             | Bäume und Blumen, Jahreszeiten, Wetter, Wasser, Vulkane, Steine                                                                                                 |
| 🫀 Körper und gesunde Ernährung | Sinne, Knochen, Muskeln, Zähne, Herz und Blut, Atmung, Verdauung, Vitamine, Ernährungspyramide, Trinken, Schlaf, Bewegung                                       |
| 🚀 Weltall                      | Sonne, Mond, Planeten, Sterne, Astronauten, Raketen                                                                                                             |
| 🇩🇪 Deutschland                  | Bundesländer, Städte, Flüsse, Berge, Inseln, Feiertage, Bräuche                                                                                                 |
| 🌍 Welt                         | Kontinente, Länder und Hauptstädte (bekannte), Flaggen in Worten, Sprachen, Bauwerke                                                                            |
| ⚽ Sport und Spiel              | Ballsportarten, Olympische Spiele, Regeln, Brettspiele, Spielplatz                                                                                              |
| 🍎 Essen und Trinken            | Obst, Gemüse, woher kommt was, Gerichte aus aller Welt, Backen                                                                                                  |
| 🔤 Sprache und Wörter           | Wortarten, Gegenteile, Redewendungen, Buchstaben, Reime, Wörter aus anderen Sprachen                                                                            |
| 🔢 Rechnen und Formen           | Kopfrechnen, Uhr, Geld, Maße (m, kg, l), Formen, Muster                                                                                                         |
| 🎵 Musik und Kunst              | Instrumente, Noten, Farben mischen, berühmte Bilder (in Worten), Tanz                                                                                           |
| ✈️ Flugzeuge                    | Wie ein Flugzeug fliegt, Teile (Flügel, Cockpit, Triebwerk), Flughafen, Pilotinnen und Piloten, Hubschrauber, Geschichte (Gebrüder Wright, Lilienthal), Rekorde |
| ⛏️ Minecraft                    | Blöcke, Werkzeuge, Craften, Tiere und Monster (Creeper, Zombie), Nether und End, Biome, Redstone – nur Text, keine Bilder oder Logos                            |
| 📚 Geschichten und Erfindungen  | Märchen, Kinderbuch-Klassiker, Ritter und Burgen, Erfindungen (Rad, Telefon, Glühbirne)                                                                         |

### Mario-Filme: 75 Fragen

Je Stufe mindestens 15 Fragen, verteilt auf:

| Bereich                             | Was drankommt                                                                 | Anteil |
| ----------------------------------- | ----------------------------------------------------------------------------- | ------ |
| 🍄 Figuren                          | Mario, Luigi, Prinzessin Peach, Toad, Bowser, Kamek, Donkey Kong, Lumalee …   | ~20    |
| 🏰 Orte                             | Brooklyn, Pilz-Königreich, Dschungel-Königreich, Bowsers Reich                | ~10    |
| 🎬 Handlung des ersten Films (2023) | wie Mario und Luigi ins Pilz-Königreich kommen, Training, Kart-Rennen, Finale | ~20    |
| ⭐ Gegenstände und Kräfte           | Pilze, Sterne, Anzüge und Kräfte aus dem Film, Karts                          | ~10    |
| 🌌 Der zweite Film (2026)           | nur geprüfte Fakten (siehe unten)                                             | ~10    |

- **Quelle:** Fakten zu Handlung, Figuren und Orten werden beim Schreiben mit den
  Wikipedia-Artikeln zu den Filmen abgeglichen (de.wikipedia.org). Fragen zum zweiten Film nur zu
  Dingen, die dort sicher stehen; fehlt etwas, gibt es weniger Fragen zum zweiten Film und dafür
  mehr zu Figuren und zum ersten Film.
- Deutsche Namen wie im deutschen Film (z. B. „Prinzessin Peach“, „Pilz-Königreich“).
- Keine Fragen zu Synchronsprechern, Einspielergebnissen oder Produktionsdetails (zu weit weg von
  der Zielgruppe).

### Beispielfragen (zur Orientierung, richtige Antwort fett)

| Stufe | Thema                        | Frage                                                           | Antworten                                          |
| ----- | ---------------------------- | --------------------------------------------------------------- | -------------------------------------------------- |
| 1     | Tiere                        | Welches Tier gibt Milch, aus der Käse gemacht wird?             | **Kuh** · Pferd · Huhn · Hund                      |
| 1     | Mario                        | Wie heißt Marios Bruder?                                        | **Luigi** · Wario · Toad · Bowser                  |
| 2     | Weltall                      | Welcher Himmelskörper umkreist die Erde?                        | **der Mond** · die Sonne · der Mars · der Jupiter  |
| 2     | Mario                        | In welcher Stadt arbeiten Mario und Luigi im Film als Klempner? | **Brooklyn** · Berlin · Paris · Tokio              |
| 3     | Deutschland                  | Welcher Fluss fließt durch Köln?                                | **der Rhein** · die Elbe · die Donau · die Weser   |
| 3     | Mario                        | Wer regiert im Film das Pilz-Königreich?                        | **Prinzessin Peach** · Toad · Bowser · Donkey Kong |
| 4     | Körper und gesunde Ernährung | Wie viele Zähne hat ein Erwachsener normalerweise?              | **32** · 20 · 28 · 40                              |
| 4     | Mario                        | Gegen wen kämpft Mario im Dschungel-Königreich in einer Arena?  | **Donkey Kong** · Bowser · Luigi · Kamek           |
| 5     | Welt                         | Wie heißt die Hauptstadt von Australien?                        | **Canberra** · Sydney · Melbourne · Perth          |
| 5     | Mario                        | Wer ist im zweiten Film Peachs große Schwester?                 | **Rosalina** · Daisy · Pauline · Lumalee           |

Jede Frage im Katalog hat außerdem einen „Wusstest du?“-Satz, z. B. zur Kuh: „Für 1 Kilo Käse
braucht man etwa 10 Liter Milch.“

### Akzeptanzkriterien (Ergänzung)

- **QM-AK-11** Jede Allgemein-Frage gehört zu einem der 14 Themen; je Thema mindestens 25 Fragen
  (Körper und gesunde Ernährung mindestens 30)
  und je Thema und Stufe mindestens 4.
- **QM-AK-12** Jede Mario-Frage gehört zu einem der 5 Bereiche; je Stufe mindestens 15
  Mario-Fragen; Fragen zum zweiten Film tragen eine Quellenangabe.
- **QM-AK-13** In der „Mischung“ kommen in einem Spiel Fragen aus mindestens 6 verschiedenen
  Themen vor.
