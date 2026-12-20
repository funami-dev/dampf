# Dampf – Das Magazin (Spec 005)

Erscheint jeden Sonntag. Jede Ausgabe liegt in `magazin/<NN>/`:

- `heft.ts` – die Seiten als HTML (exportiert `heft(fakten, qr)` und `INHALT`)
- `art.ts` – Comic-Bilder der Ausgabe (Baukasten in `kit/comic.ts`)
- `bilder/` – Spielbilder (JPEG)
- `fakten.json` – eingefrorene Zahlen (`npm run magazin:fakten -- <NN>`, nur einmal je Ausgabe)

`npm run magazin -- <NN>` baut `apps/portal/public/magazin/dampf-<NN>.pdf` und das Titelbild
`dampf-<NN>.jpg`. Neue Ausgabe zusätzlich in `ausgaben.json` eintragen.
