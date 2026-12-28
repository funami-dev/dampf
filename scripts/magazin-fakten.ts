// Sammelt die Zahlen für das Dampf-Magazin (Spec 005, MAG-AK-04) und friert sie in
// magazin/<NN>/fakten.json ein. Je Ausgabe einmal kurz vor dem Erscheinen ausführen:
//   npm run magazin:fakten -- <Nr> [<Erscheinungstag JJJJ-MM-TT>]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { listedGames, loadManifests } from "@dampf/game-kit/node";
import { BODIES } from "../games/planetenlander/src/logic/bodies.ts";
import { parseTile } from "../games/hilden/src/logic/tile.ts";
import { computeChannel, KEEL_CLEARANCE } from "../games/toewerland/src/logic/channel.ts";
import { START_SHIP, shipType, tripMinutes } from "../games/toewerland/src/logic/ships.ts";
import { parseIsland, type IslandMeta } from "../games/toewerland/src/logic/terrain.ts";
import {
  NORDERNEY_RIFFGAT,
  extrema,
  waterLevel,
  windows,
} from "../games/toewerland/src/logic/tide.ts";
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

// Töwerland (ab Ausgabe 2): echte Tide am Erscheinungstag und Mindestwasserstand der Startfähre
const tag = process.argv[3];
function toewerland(datum: string) {
  const tw = join(gamesDir, "toewerland/public/data");
  const meta = JSON.parse(readFileSync(join(tw, "insel.json"), "utf8")) as IslandMeta;
  const bin = readFileSync(join(tw, "insel.bin"));
  const map = parseIsland(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  const sill = computeChannel(map).sill;
  const schiff = shipType(START_SHIP);
  const mindest = Math.round(sill + schiff.draft + KEEL_CLEARANCE);
  // Tag in deutscher Zeit (Winter: UTC+1)
  const von = Date.parse(`${datum}T00:00:00+01:00`);
  const bis = von + 24 * 3600_000;
  const uhr = (ms: number) =>
    new Date(ms).toLocaleTimeString("de-DE", {
      timeZone: "Europe/Berlin",
      hour: "2-digit",
      minute: "2-digit",
    });
  return {
    datum,
    pegel: "Norderney Riffgat",
    karte: { breite: map.w, hoehe: map.h },
    schiff: { name: schiff.name, tiefgang: schiff.draft, mindest, fahrzeit: tripMinutes(schiff) },
    extrema: extrema(NORDERNEY_RIFFGAT, von, bis).map((e) => ({
      uhr: uhr(e.ms),
      art: e.kind,
      cm: Math.round(e.level),
    })),
    fenster: windows(NORDERNEY_RIFFGAT, von, bis, mindest).map((w) => ({
      von: uhr(w.start),
      bis: uhr(w.end),
    })),
    // Kurve für das Rätsel: alle 15 Minuten
    kurve: Array.from({ length: 97 }, (_, i) =>
      Math.round(waterLevel(NORDERNEY_RIFFGAT, von + i * 15 * 60_000)),
    ),
  };
}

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
  ...(tag ? { toewerland: toewerland(tag) } : {}),
};
const nr = String(Number(process.argv[2] ?? 1)).padStart(2, "0");
writeFileSync(join(root, `magazin/${nr}/fakten.json`), JSON.stringify(fakten, null, 2) + "\n");
console.log(`✓ magazin/${nr}/fakten.json`, fakten.updatesGesamt, fakten.hilden, fakten.feedback);
