import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World, type HouseKind } from "./build.ts";
import { DINNER_TAX, SHOP_TAX } from "./balance.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { CHAR_BONUS, character } from "./character.ts";
import { Economy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { DINNER_GUESTS, Guests, type Guest } from "./guests.ts";
import { JOB_SLOTS, Locals } from "./locals.ts";
import { localReasons } from "./mood.ts";
import { START_SHIP } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { Terrain, idx, parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
/** erster Wintertag, 06:00 (kein Strandbesuch, also Spaziergänge) */
const WINTER = 84 * MINUTES_PER_DAY + START_MINUTE;
const DAY = 84;

function setup() {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, sill, w);
  f.addShip(START_SHIP);
  const e = new Economy(w, f);
  e.reset("wirtschaft");
  const g = new Guests(w, f, e);
  g.reset(WINTER);
  return { w, f, e, g };
}

/** freier Bauplatz am Weg nahe dem Ort */
function build(w: World, kind: HouseKind) {
  const [ox, oy] = meta.pois.ort!;
  for (let r = 1; r < 80; r++) {
    for (let y = oy - r; y <= oy + r; y++) {
      for (let x = ox - r; x <= ox + r; x++) {
        if (w.canHouse(x, y, kind) !== "ok") continue;
        const h = w.placeHouse(x, y, kind);
        if (h) return h;
      }
    }
  }
  throw new Error(`kein Platz für ${kind}`);
}

/** Gäste direkt ins Zimmer setzen */
function settle(g: Guests, minute: number): Guest[] {
  g.book(minute);
  // im Winter buchen nur wenige: auf 30 Gäste auffüllen
  const first = g.list[0]!;
  for (let k = g.list.length; k < 30; k++) g.list.push({ ...first, id: 5000 + k, notes: {} });
  for (const x of g.list) {
    x.state = "zimmer";
    x.leaveDay = DAY + 3;
  }
  return g.list;
}

describe("TW-AK-55: Läden und Wahrzeichen", () => {
  it("Bauregeln: Wahrzeichen nur einmal, Kurhaus 3 × 2 Kacheln nahe am Strand", () => {
    const { w } = setup();
    build(w, "spielzeugladen");
    build(w, "spielzeugladen");
    expect([...w.houses.values()].filter((h) => h.kind === "spielzeugladen").length).toBe(2);
    const lh = build(w, "leuchtturm");
    expect(w.canHouse(lh.x + 5, lh.y, "leuchtturm")).toBe("steht-schon");

    // eine Wiese, auf die ein Wohnhaus passt, die aber weit vom Strand liegt
    let far: { x: number; y: number } | null = null;
    for (let y = 1; y < map.h - 1 && !far; y++) {
      for (let x = 1; x < map.w - 1 && !far; x++) {
        if (w.canHouse(x, y, "wohnhaus") !== "ok") continue;
        let beach = false;
        for (let dy = -6; dy <= 6; dy++)
          for (let dx = -6; dx <= 6; dx++)
            if (map.terrain[idx(map, x + dx, y + dy)] === Terrain.Strand) beach = true;
        if (!beach) far = { x, y };
      }
    }
    expect(far).not.toBeNull();
    expect(w.canHouse(far!.x, far!.y, "kurhaus")).not.toBe("ok");

    const k = build(w, "kurhaus");
    expect(k.rooms).toBe(50);
    const tiles = w.footprint(k.x, k.y, "kurhaus");
    expect(tiles.length).toBe(6);
    for (const t of tiles) expect(w.houseAt(t.x, t.y)?.id).toBe(k.id);
    expect(w.canHouse(k.x + 10, k.y, "kurhaus")).toBe("steht-schon");
    expect(w.demolish(tiles[5]!.x, tiles[5]!.y)).toBe("haus");
    for (const t of tiles) expect(w.houseAt(t.x, t.y)).toBeUndefined();
  });

  it("Gäste besuchen Läden und Leuchtturm beim Spaziergang und zahlen Gewerbesteuer", () => {
    const { w, e, g } = setup();
    build(w, "spielzeugladen");
    build(w, "blumenladen");
    build(w, "leuchtturm");
    const list = settle(g, WINTER);
    expect(list.length).toBeGreaterThan(4);
    g.advance(DAY * MINUTES_PER_DAY + 17 * 60 + 30);
    const shop = list.filter((x) => x.notes.spielzeug || x.notes.blumen);
    const tower = list.filter((x) => x.notes.leuchtturm);
    expect(shop.length + tower.length).toBeGreaterThan(0);
    for (const x of shop) expect(x.notes.spielzeug ?? x.notes.blumen).toBe(3);
    for (const x of tower) expect(x.notes.leuchtturm).toBe(5);
    // Leuchtturm kostet nichts, Läden bringen je Besuch Gewerbesteuer
    expect(e.month.in.gewerbe).toBe(shop.length * SHOP_TAX);
  });

  it("Restaurant: um 18 Uhr gehen bis zu 20 Gäste essen", () => {
    const { w, e, g } = setup();
    build(w, "restaurant");
    const list = settle(g, WINTER);
    for (const x of list) x.walked = DAY; // heute kein Spaziergang
    g.advance(DAY * MINUTES_PER_DAY + 18 * 60 + 1);
    const ate = list.filter((x) => x.notes.restaurant === 5);
    expect(ate.length).toBe(Math.min(DINNER_GUESTS, list.length));
    expect(ate.every((x) => x.state === "spaziert")).toBe(true);
    expect(e.month.in.gewerbe).toBe(ate.length * DINNER_TAX);
  });

  it("Einheimische: Apotheke und Blumenladen, Stellen in Läden und Wahrzeichen", () => {
    const { w, f } = setup();
    const ctx = { guests: 0, locals: 30, fahrpreis: 40, hafen: 1, env: 100 };
    const home = [...w.houses.values()].find((h) => h.kind === "wohnhaus")!;
    const keys = () => localReasons(w, home, ctx).map((r) => [r.key, r.value]);
    expect(keys()).toContainEqual(["keineapotheke", -5]);
    build(w, "apotheke");
    expect(keys()).toContainEqual(["apotheke", 5]);
    expect(keys()).not.toContainEqual(["keineapotheke", -5]);
    build(w, "blumenladen");
    expect(keys()).toContainEqual(["blumen", 3]);

    const locals = new Locals(w, f);
    const before = locals.totalSlots();
    build(w, "restaurant");
    build(w, "leuchtturm");
    expect(locals.totalSlots()).toBe(before + JOB_SLOTS.restaurant + JOB_SLOTS.leuchtturm);
  });

  it("Charakter: Wahrzeichen geben Pluspunkte (höchstens 100)", () => {
    const { w } = setup();
    for (let k = 0; k < 6; k++) build(w, "ferienhaus");
    const low = character(w).value;
    expect(low).toBeLessThan(100);
    build(w, "leuchtturm");
    const c = character(w);
    expect(c.bonus).toEqual({ leuchtturm: CHAR_BONUS.leuchtturm });
    expect(c.value).toBe(Math.min(100, low + CHAR_BONUS.leuchtturm));
  });
});
