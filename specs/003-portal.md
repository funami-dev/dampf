# 003 – Portal / Startseite

**Status:** Umgesetzt

## Zweck

Die Startseite (`/`) zeigt alle veröffentlichten Spiele als Karten. Ein Klick auf eine Karte
öffnet das Spiel als Vollbild-Seite (`/games/<slug>/`), im selben Tab.

## Inhalt & Layout

- Kopfbereich: Logo/Name „Dampf“ + Kurzbeschreibung (ein Satz).
- Optik: Retro-Pixel-Stil nach 000-vision (dunkles Blau-Grau, Cyan-Akzente, Pixel-Schrift
  für Überschriften, gut lesbare Schrift für Fließtext).
- Raster aus Spielkarten. Je Karte: Thumbnail, Titel, **Version** (klein, z. B. „v1.0.0“),
  Beschreibung, Steuerungs-Icons (Tastatur / Touch).
- **Neuigkeiten** (unter den Spielkarten, Feedback `fb_nnwyqq7p`), aus den `changelog`-Einträgen
  aller veröffentlichten Spiele:
  - die neuesten Einträge zuerst (nach Datum und Uhrzeit, bei Gleichstand nach der Sortierung der
    Spiele), höchstens 10.
  - Die 3 neuesten stehen direkt da, die weiteren unter „Weitere Neuigkeiten“ zum Aufklappen
    (`<details>`, geht ohne JavaScript). Der Bereich scrollt nicht in sich selbst, damit man auf
    dem Handy die Seite weiter wischen kann.
  - Je Eintrag: Datum mit Uhrzeit (z. B. „10. November 2026, 12:52 Uhr“; ohne Uhrzeit nur das
    Datum), Spieltitel als Link zum Spiel, Version und die Punkte als Liste.
  - Ohne Einträge entfällt der Bereich.
- Sortierung: **das zuletzt geänderte Spiel zuerst** – maßgeblich ist der neueste Zeitpunkt aus
  `addedAt` und dem obersten `changelog`-Eintrag (Datum und Uhrzeit; ohne Uhrzeit 00:00). Ein
  neues Spiel oder eine neue Version bringt das Spiel also nach oben links. Bei Gleichstand nach
  `order` aufsteigend, danach `title` alphabetisch. Die 3 Spiele mit dem jüngsten `addedAt`
  tragen zusätzlich ein kleines Schild „✨ Neu“, solange sie höchstens 30 Tage alt sind
  (gerechnet vom Build-Tag) – unabhängig von der Reihenfolge der Liste.
- **Hero-Banner** (über den Spielkarten): für das **zuletzt geänderte Spiel, das ein `hero`-Bild
  hat** (siehe 002). Breites Bild (etwa 5:2) mit dem Spieltitel, „Neu in Version x.y.z“ und
  Datum, bis zu 3 Punkten des obersten `changelog`-Eintrags und einem Knopf „Jetzt spielen →“
  zum Spiel. Text über dem Bild gut lesbar (dunkler Verlauf). Geht ohne JavaScript, auf Mobile
  ohne horizontales Scrollen (Bild füllt die Breite, Text darunter bzw. kleiner). Ohne Spiel mit
  `hero` entfällt der Banner.
- Leerer Zustand: Gibt es keine veröffentlichten Spiele, wird ein Hinweistext angezeigt.
- Fußbereich: Link zum GitHub-Repo.
- Kopfbereich: Knopf „💬 Feedback“ (nur mit JavaScript), siehe [004-feedback](004-feedback.md).
- Unter der Spieleliste: **Spielideen-Banner** „💡 Hast du eine Idee für ein neues Spiel?“ mit
  Textfeld (nur mit JavaScript), siehe [004-feedback](004-feedback.md).

## Vorschau zum Testen neuer Spiele (abgenommen im Chat)

Neue Spiele (und große Änderungen) sollen vor dem Livegang in Ruhe ausprobiert werden können –
ohne eigene Staging-Seite, mit den **PR-Vorschauen** von Vercel.

- Vercel baut für jeden Pull Request eine **Vorschau** unter eigener Adresse. Claude nennt dem
  Nutzer im Chat den Vorschau-Link, sobald sie fertig ist (aus dem Kommentar des Vercel-Bots im
  PR bzw. dem Vercel-Status des Commits).
  Die Vorschau kann einen Vercel-Login verlangen (Schutz der Vorschauen) – für den Nutzer als
  Besitzer kein Problem.
- **Entwürfe in der Vorschau:** In Vorschau-Builds (`VERCEL_ENV=preview`) zeigt die Startseite
  über den Spielkarten zusätzlich einen Bereich **„🧪 Test-Spiele (nur in der Vorschau)“** mit
  allen Spielen mit `status: "draft"`; jede Karte trägt das Schild „🧪 Test“. Auf der Live-Seite
  (`production`) und lokal bleibt alles wie bisher: Entwürfe erscheinen nicht, auch nicht in den
  Neuigkeiten.
- **Ablauf für neue Spiele:** Ein neues Spiel kommt zuerst mit `status: "draft"` in einen PR →
  Vorschau-Link an den Nutzer → ausprobieren, Änderungen im selben PR → auf Zuruf `status:
"published"` setzen, mergen, live prüfen. Auf Wunsch kann ein Entwurf auch erst als `draft`
  gemergt werden (dann ist er live nur per direkter Adresse erreichbar, wie bisher).
- **Feedback** ist in der Vorschau ausgeblendet (keine Test-Einträge in der Feedback-Liste):
  Vorschau-Builds bekommen keine Feedback-Adresse, so fehlen Knopf und Ideen-Banner überall.
- Erkannt wird ein Vorschau-Build an `VERCEL_ENV=preview` (setzt Vercel beim Bauen) oder lokal
  an `DAMPF_PREVIEW=1`.

## Nicht-funktionale Anforderungen

- Statisch generiert, kein Client-JavaScript nötig, um die Liste zu sehen.
- Responsive: 1 Spalte < 600 px, sonst automatisch so viele Spalten wie passen.
- Barrierearm: Karten sind Links mit sinnvollem Text, Bilder haben `alt`, sichtbarer Fokus,
  ausreichende Kontraste.
- Lighthouse (Mobile): Performance ≥ 90, Accessibility ≥ 95. (Zielwert, wird nicht automatisch geprüft.)

## Akzeptanzkriterien

- **PORTAL-AK-01** `/` listet genau die Spiele mit `status: "published"`.
- **PORTAL-AK-02** Jede Karte zeigt Thumbnail (mit `alt` = Titel), Titel und Beschreibung aus
  `game.json`.
- **PORTAL-AK-03** Jede Karte verlinkt auf `/games/<slug>/`; der Link lädt das Spiel
  (Canvas sichtbar) ohne Konsolenfehler.
- **PORTAL-AK-04** Sortierung nach letzter Änderung (neuester Zeitpunkt aus `addedAt` und oberstem
  `changelog`-Eintrag mit Uhrzeit) absteigend, dann `order`, dann `title`; „✨ Neu“ nur bei den 3
  Spielen mit dem jüngsten `addedAt`, die höchstens 30 Tage alt sind (Vitest mit festem Datum;
  E2E: das erste Spiel der Liste ist das mit der jüngsten Änderung).
- **PORTAL-AK-12** Hero-Banner: Er zeigt das zuletzt geänderte Spiel mit `hero`-Bild – Bild,
  Titel, „Neu in Version“ mit der aktuellen Version, bis zu 3 Punkte des obersten
  `changelog`-Eintrags und „Jetzt spielen →“ (führt zum Spiel). Ohne Spiel mit `hero` gibt es
  keinen Banner (Vitest). (E2E) Der Banner steht über den Spielkarten, das Bild lädt, auf Mobile
  (375×667) gibt es kein horizontales Scrollen.
- **PORTAL-AK-05** Ohne veröffentlichte Spiele erscheint der Leer-Hinweis.
- **PORTAL-AK-06** Bei 375×667 (Mobile) gibt es kein horizontales Scrollen und die Karten
  stehen einspaltig.
- **PORTAL-AK-07** Die Seite funktioniert bei deaktiviertem JavaScript (Liste sichtbar, Links
  funktionieren).
- **PORTAL-AK-08** Ein neues Spiel unter `games/` erscheint nach erneutem Build ohne Änderung am
  Portal-Code.
- **PORTAL-AK-10** Jede Spielkarte zeigt die Version des Spiels („v“ + `version`).
- **PORTAL-AK-11** Der Bereich „Neuigkeiten“ zeigt die neuesten Änderungsprotokoll-Einträge
  veröffentlichter Spiele:
  - unter den Spielkarten;
  - neueste zuerst nach Datum und Uhrzeit, höchstens 10;
  - mit Datum und Uhrzeit (minutengenau), verlinktem Spieltitel, Version und Punkten;
  - Entwürfe (`draft`) erscheinen nicht.
  - Er funktioniert ohne JavaScript und ohne horizontales Scrollen auf Mobile (375×667).
- **PORTAL-AK-09** Die Startseite lässt sich auf Mobile per Wischgeste vertikal scrollen; das CSS
  der Spielseiten (Scroll-Sperre) gelangt nicht in die Startseite.
- **PORTAL-AK-13** (Vitest) Vorschau: Mit Vorschau-Kennung liefert die Spieleliste die
  veröffentlichten Spiele wie bisher und zusätzlich die Entwürfe als eigene Liste; ohne
  Kennung keine Entwürfe. Neuigkeiten enthalten nie Entwürfe.
- **PORTAL-AK-14** (Vitest-Komponente + E2E) Der Bereich „🧪 Test-Spiele“ zeigt Entwurfs-Spiele
  mit Schild „🧪 Test“ und Link zum Spiel; ein Vorschau-Build hat keine Feedback-Adresse. Im
  normalen Build (E2E) fehlt der Bereich. Die echte Vorschau-Seite prüft der Nutzer selbst
  (sie ist durch den Vercel-Login geschützt und aus Claudes Umgebung nicht erreichbar).

## Entscheidungen

- Kein „Neu“-Badge. `addedAt` wird nur gespeichert, nicht angezeigt.
