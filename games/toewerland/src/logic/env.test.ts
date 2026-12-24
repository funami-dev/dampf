import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, World } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Economy } from "./economy.ts";
import {
  buildDamage,
  envFactor,
  envText,
  environment,
  natureLocal,
  natureNote,
  nearRuhezone,
} from "./env.ts";
import { Fleet } from "./fleet.ts";
import { Guests } from "./guests.ts";
import { Bars, localReasons } from "./mood.ts";
import { START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { Terrain, idx, parseIsland, type IslandMeta } from "./terrain.ts";
import { BuildTool } from "./tool.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;

/** erste freie Kachel mit dieser Eigenschaft, auf die ein Sandweg darf */
function find(w: World, ok: (i: number) => boolean): { x: number; y: number } {
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      if (ok(idx(map, x, y)) && w.canPath(x, y, Path.Sand) === "ok" && w.pathAt(x, y) === 0) {
        return { x, y };
      }
    }
  }
  throw new Error("keine Kachel");
}

const isTerrain = (t: number) => (i: number) => map.terrain[i] === t && !nearRuhezone(map)[i];

describe("Töwerland Umwelt", () => {
  it("TW-AK-46: leere Insel 100, Startort etwa 94", () => {
    expect(environment(new World(map)).value).toBe(100);
    const w = new World(map);
    buildStartTown(w);
    const env = environment(w);
    expect(env.value).toBe(94);
    expect(env.parts.haeuser).toBe(0);
    expect(env.parts.ruhe).toBe(0);
    expect(env.parts.wege).toBeCloseTo(5.7, 5);
  });

  it("TW-AK-46: Wege je nach Wegart, Häuser in Dünen, Nähe zu Ruhezonen; Abriss hebt", () => {
    const w = new World(map);
    const d = find(w, isTerrain(Terrain.Duene));
    w.placePath(d.x, d.y, Path.Pflaster);
    expect(environment(w).parts.wege).toBeCloseTo(0.3, 5);
    w.placePath(d.x, d.y, Path.Bohlen);
    expect(environment(w).parts.wege).toBeCloseTo(0.05, 5);
    w.placePath(d.x, d.y, Path.Sand);
    expect(environment(w).parts.wege).toBeCloseTo(0.1, 5);
    // Wiese schadet nicht
    const g = find(w, isTerrain(Terrain.Wiese));
    w.placePath(g.x, g.y, Path.Pflaster);
    expect(environment(w).parts.wege).toBeCloseTo(0.1, 5);
    // Haus auf der Düne neben dem Weg
    let house: { x: number; y: number } | null = null;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const x = d.x + dx;
      const y = d.y + dy;
      if (!house && map.terrain[idx(map, x, y)] === Terrain.Duene && w.canHouse(x, y) === "ok") {
        house = { x, y };
      }
    }
    expect(house).not.toBeNull();
    w.placeHouse(house!.x, house!.y, "wohnhaus");
    expect(environment(w).parts.haeuser).toBe(2);
    expect(environment(w).value).toBe(98);
    w.demolish(house!.x, house!.y);
    expect(environment(w).value).toBe(100);
    // nahe Ruhezone
    const r = find(w, (i) => !!nearRuhezone(map)[i]);
    w.placePath(r.x, r.y, Path.Bohlen);
    expect(environment(w).parts.ruhe).toBe(0.5);
  });

  it("TW-AK-46: Bau-Hinweis nennt den Umwelt-Schaden", () => {
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(M, sill, w);
    const d = find(w, isTerrain(Terrain.Duene));
    expect(buildDamage(w, "sandweg", [d])).toBeCloseTo(0.1, 5);
    expect(buildDamage(w, "abriss", [d])).toBe(0);
    expect(envText(0.1)).toBe("Umwelt −0,1");
    expect(envText(2)).toBe("Umwelt −2");
    // Kreativ: nur Umwelt
    const t = new BuildTool(w);
    t.select("pflasterweg");
    t.hover(d);
    expect(t.costHint()).toBe("Umwelt −0,3");
    // Wirtschaft: Kosten und Umwelt
    const e = new Economy(w, f);
    e.reset("wirtschaft");
    const t2 = new BuildTool(w, e);
    t2.select("sandweg");
    t2.hover(d);
    expect(t2.costHint()).toBe("Kosten: 200 € · Umwelt −0,1");
    const g = find(w, isTerrain(Terrain.Wiese));
    t2.hover(g);
    expect(t2.costHint()).toBe("Kosten: 200 €");
  });

  it("TW-AK-46: Umwelt-Balken mit Gründen", () => {
    const w = new World(map);
    buildStartTown(w);
    const f = new Fleet(M, sill, w);
    const e = new Economy(w, f);
    const bars = new Bars(w, new Guests(w, f, e), e);
    const b = bars.bars().find((x) => x.id === "umwelt")!;
    expect(b.value).toBe(94);
    expect(b.down).toEqual(["Wege durch Dünen, Salzwiesen und Gebüsch −5,7"]);
  });

  it("TW-AK-47: Umwelt wirkt auf Buchungen, Gäste und Einheimische", () => {
    expect([envFactor(100), envFactor(50), envFactor(0)]).toEqual([1, 0.9, 0.8]);
    expect([natureNote(94), natureNote(70), natureNote(40), natureNote(0)]).toEqual([
      5, 0, -6, -10,
    ]);
    expect([natureLocal(80), natureLocal(69), natureLocal(49)]).toEqual([0, -5, -10]);
    const w = new World(map);
    buildStartTown(w);
    const h = [...w.houses.values()].find((x) => x.kind === "wohnhaus")!;
    const ctx = { guests: 0, locals: 30, fahrpreis: 40, hafen: 1 };
    expect(localReasons(w, h, { ...ctx, env: 60 }).find((r) => r.key === "natur")!.value).toBe(-5);

    // Buchungen: viele Pflasterwege durch Dünen senken die Umwelt und damit die Anreise
    const book = (world: World) => {
      const g = new Guests(world, new Fleet(M, sill, world));
      g.reset(SUMMER);
      g.book(SUMMER);
      return g.list.length;
    };
    const bad = new World(map);
    buildStartTown(bad);
    for (let i = 0, n = 0; i < map.w * map.h && n < 400; i++) {
      if (map.terrain[i] !== Terrain.Duene) continue;
      const x = i % map.w;
      const y = (i - x) / map.w;
      if (bad.placePath(x, y, Path.Pflaster)) n++;
    }
    expect(environment(bad).value).toBeLessThan(10);
    expect(book(bad)).toBeLessThan(book(w));

    // Ankunft: Laune-Grund „Natur“
    const fleet = new Fleet(M, sill, w);
    const s = fleet.addShip(START_SHIP)!;
    const g = new Guests(w, fleet);
    g.reset(SUMMER);
    g.book(SUMMER);
    fleet.suggest(s.uid, Math.floor(SUMMER / MINUTES_PER_DAY), SUMMER);
    const arrive = fleet.get(s.uid)!.trips.find((t) => t.from === "norddeich")!;
    g.advance(arrive.dep + tripMinutes(shipType(START_SHIP)));
    const landed = g.list.filter((x) => x.state === "kommt");
    expect(landed.length).toBeGreaterThan(0);
    expect(landed.every((x) => x.notes.natur === 5)).toBe(true);
  });
});
