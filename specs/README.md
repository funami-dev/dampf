# Specs – Arbeitsweise

Dieses Repo wird **spec-driven** entwickelt:

1. **Spec schreiben/ändern** (`specs/*.md`) – Ziel, Umfang, nummerierte Akzeptanzkriterien (AK).
2. **Spec abnehmen** – Status von `Entwurf` auf `Abgenommen` setzen.
3. **Tests aus den AK ableiten** – jeder Test referenziert seine AK-ID im Namen (z. B. `PORTAL-AK-03`).
4. **Implementieren**, bis alle Tests grün sind.
5. Änderungen am Verhalten → zuerst die Spec anpassen, dann Tests, dann Code.

## Status-Werte

`Entwurf` → `Abgenommen` → `Umgesetzt` (alle AK durch Tests abgedeckt und grün)

## Index

| Datei                                              | Thema                                                   | Status     |
| -------------------------------------------------- | ------------------------------------------------------- | ---------- |
| [000-vision.md](000-vision.md)                     | Vision, Ziele, Nicht-Ziele                              | Umgesetzt  |
| [001-repo-und-build.md](001-repo-und-build.md)     | Monorepo, Build, Deployment (Vercel)                    | Umgesetzt  |
| [002-game-manifest.md](002-game-manifest.md)       | `game.json`-Format & Pflichten eines Spiels             | Umgesetzt  |
| [003-portal.md](003-portal.md)                     | Startseite / Spieleliste (Astro)                        | Umgesetzt  |
| [004-feedback.md](004-feedback.md)                 | Feedback aus den Spielen, Sichtung in Claude            | Abgenommen |
| [005-magazin.md](005-magazin.md)                   | Dampf-Magazin, Ausgabe 1 (16 Seiten)                    | Abgenommen |
| [games/snake.md](games/snake.md)                   | Spiel 1: Snake (Referenz-Template)                      | Umgesetzt  |
| [games/himmelhuepfer.md](games/himmelhuepfer.md)   | Spiel 2: Himmelhüpfer (Endlos-Hüpfspiel)                | Umgesetzt  |
| [games/semukri-run.md](games/semukri-run.md)       | Spiel 3: SemUkri Run (100-m-Sprint)                     | Umgesetzt  |
| [games/pilot-pro.md](games/pilot-pro.md)           | Spiel 4: Pilot Pro (3D-Flugsimulator)                   | Umgesetzt  |
| [games/hilden.md](games/hilden.md)                 | Spiel 5: Mein Hilden (3D-Miniatur-Stadt, 2.0)           | Abgenommen |
| [games/juist-faehre.md](games/juist-faehre.md)     | Spiel 6: Juist-Fähre (3D-Schiffssimulator)              | Umgesetzt  |
| [games/kasse.md](games/kasse.md)                   | Spiel 7: Kassen-Held (3D-Supermarktkasse)               | Umgesetzt  |
| [games/waldlager.md](games/waldlager.md)           | Spiel 8: Die Gestrandeten (früher Waldlager)            | Umgesetzt  |
| [games/planetenlander.md](games/planetenlander.md) | Spiel 9: Planetenlander (Landen mit echter Schwerkraft) | Abgenommen |
| [games/wichtelhaus.md](games/wichtelhaus.md)       | Spiel 10: Wichtelhaus (ruhiges Puppenhaus-Spiel)        | Abgenommen |
| [games/kabelsalat.md](games/kabelsalat.md)         | Spiel 11: Kabelsalat (Elektronik-Baukasten)             | Umgesetzt  |
| [games/knobel-insel.md](games/knobel-insel.md)     | Spiel 12: Knobel-Insel (Algorithmus-Rätsel)             | Abgenommen |
| [games/toewerland.md](games/toewerland.md)         | Spiel 13: Töwerland (Aufbauspiel Juist)                 | Abgenommen |
| [games/quiz-million.md](games/quiz-million.md)     | Spiel 14: Quiz-Million (Quiz für Kinder)                | Umgesetzt  |
| [games/schienen-ruhe.md](games/schienen-ruhe.md)   | Spiel 15: Schienen-Ruhe (ruhige 3D-Zugfahrt, ASMR)      | Entwurf    |
