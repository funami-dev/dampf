// Sammelt die Zahlen für das Dampf-Magazin (Spec 005, MAG-AK-04) und friert sie in
// magazin/01/fakten.json ein. Nur einmal je Ausgabe ausführen: npm run magazin:fakten
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listedGames, loadManifests } from "@dampf/game-kit/node";
import { BODIES } from "../games/planetenlander/src/logic/bodies.ts";
import { parseTile } from "../games/hilden/src/logic/tile.ts";
import { gamesDir } from "./paths.ts";

const root = join(import.meta.dirname, "..");
const games = listedGames(loadManifests(gamesDir));
const data = join(gamesDir, "hilden/public/data");
const index = JSON.parse(readFileSync(join(data, "index.json"), "utf8")) as {
  buildings: number;
  tiles: [number, number, number, number][];
  stops: [number, number, string, number | null][];
};
let trees = 0;
let lamps = 0;
for (const [i, j] of index.tiles) {
  const b = readFileSync(join(data, `t_${i}_${j}.bin`));
  const t = parseTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  trees += t.trees.length / 3;
  lamps += t.lamps.length / 2;
}
const o3 = JSON.parse(readFileSync(join(data, "o3.json"), "utf8")) as {
  stops: unknown[];
  trips: unknown[];
};
// Feedback-Statistik: nur Zahlen (der Proxy setzt das Admin-Token ein)
const stats = JSON.parse(
  execFileSync("curl", ["-sS", "https://dampf.dw-a6b.workers.dev/feedback/stats"], {
    encoding: "utf8",
  }),
) as { jeStatus: Record<string, number> };

const fakten = {
  ausgabe: Number(process.argv[2] ?? 1),
  stand: new Date().toISOString().slice(0, 10),
  spiele: games.map((g) => ({
    slug: g.slug,
    titel: g.title,
    version: g.version,
    beschreibung: g.description,
    seit: g.addedAt,
    updates: g.changelog.length,
    tastatur: g.controls.keyboard,
    touch: g.controls.touch,
  })),
  updatesGesamt: games.reduce((s, g) => s + g.changelog.length, 0),
  hilden: {
    gebaeude: index.buildings,
    baeume: Math.round(trees),
    laternen: Math.round(lamps),
    haltestellen: index.stops.length,
    haeuschen: index.stops.filter((s) => s[3] !== null).length,
    o3Haltestellen: o3.stops.length,
    o3Fahrten: o3.trips.length,
  },
  planeten: BODIES.filter((b) =>
    ["mond", "mars", "venus", "erde", "jupiter", "pluto"].includes(b.id),
  ).map((b) => ({ id: b.id, name: b.name, g: b.g })),
  feedback: { umgesetzt: stats.jeStatus.umgesetzt ?? 0 },
};
const nr = String(Number(process.argv[2] ?? 1)).padStart(2, "0");
writeFileSync(join(root, `magazin/${nr}/fakten.json`), JSON.stringify(fakten, null, 2) + "\n");
console.log(`✓ magazin/${nr}/fakten.json`, fakten.updatesGesamt, fakten.hilden, fakten.feedback);
