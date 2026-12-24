import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Path, World, type House } from "./build.ts";
import { HOUSE_PRICE, HOUSE_UPKEEP, SLIDERS } from "./balance.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Economy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { BIKES, BIKE_SPEED, Guests, timeWalk, validGuests } from "./guests.ts";
import { Locals } from "./locals.ts";
import { guestReasons } from "./mood.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;
const DAY = Math.floor(SUMMER / MINUTES_PER_DAY);
const D = MINUTES_PER_DAY;

/** Fahrradverleih auf dem nächsten freien Bauplatz am Ort */
function rental(w: World): House {
  const [ox, oy] = meta.pois.ort!;
  for (let r = 1; r < 30; r++) {
    for (let y = oy - r; y <= oy + r; y++) {
      for (let x = ox - r; x <= ox + r; x++) {
        const h = w.placeHouse(x, y, "fahrradverleih");
        if (h) return h;
      }
    }
  }
  throw new Error("kein Platz");
}

function setup() {
  const w = new World(map);
  buildStartTown(w);
  const r = rental(w);
  const f = new Fleet(M, sill, w);
  const e = new Economy(w, f);
  e.reset("wirtschaft");
  const g = new Guests(w, f, e);
  g.reset(SUMMER);
  g.book(SUMMER);
  for (const x of g.list) {
    x.state = "zimmer";
    x.leaveDay = DAY + 3;
  }
  return { w, r, f, e, g };
}

describe("Fahrradverleih", () => {
  it("Bau: Preis, Unterhalt, keine Zimmer, 2 Stellen", () => {
    expect(HOUSE_PRICE.fahrradverleih).toBe(150_000);
    expect(HOUSE_UPKEEP.fahrradverleih).toBe(1000);
    expect(SLIDERS.radmiete.start).toBe(10);
    const { w, r, f } = setup();
    expect(r.rooms).toBe(0);
    expect(w.hasRoadAccess(r.x, r.y)).toBe(true);
    const l = new Locals(w, f);
    l.reset(0);
    expect(l.jobs().find((j) => j.key === `h:${r.x},${r.y}`)?.slots).toBe(2);
  });

  it("Gäste leihen Räder, zahlen Radmiete und sind auf Wegen 3× so schnell", () => {
    const { r, e, g, w } = setup();
    e.setPrice("radmiete", 8);
    g.advance(DAY * D + 17 * 60);
    const riders = g.list.filter((x) => x.bike === DAY);
    expect(riders.length).toBeGreaterThan(0);
    expect(riders.length).toBe(g.bikesUsed(r, DAY));
    expect(riders.length).toBeLessThanOrEqual(BIKES);
    expect(e.month.in.radmiete).toBe(riders.length * 8);
    for (const x of riders) {
      expect(guestReasons(x)).toContainEqual({ key: "rad", text: "Fahrrad", value: 3 });
      expect(g.hasBike(x, DAY * D + 12 * 60)).toBe(true);
      expect(g.hasBike(x, (DAY + 1) * D + 12 * 60)).toBe(false);
    }
    // auf Wegen 3× so schnell, querfeldein nicht
    const path = [...Array(10).keys()]
      .map((k) => ({ x: 600 + k, y: 70 }))
      .filter((t) => w.pathAt(t.x, t.y) !== Path.None);
    if (path.length > 2) {
      const slow = timeWalk(w, path, 0).times.at(-1)!;
      const fast = timeWalk(w, path, 0, BIKE_SPEED).times.at(-1)!;
      expect(fast).toBeCloseTo(slow / BIKE_SPEED);
    }
    const off = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
    expect(timeWalk(w, off, 0, BIKE_SPEED).times[1]).toBe(timeWalk(w, off, 0).times[1]);
  });

  it("höchstens 30 Räder je Verleih; ohne Verleih in Reichweite kein Rad", () => {
    const { r, g } = setup();
    // 30 Räder sind für morgen schon weg
    const fake = g.list.slice(0, 1).map((x) => x);
    for (let k = 0; k < BIKES; k++) {
      g.list.push({ ...fake[0]!, id: 10_000 + k, state: "norddeich", bike: DAY, bikeAt: r.id });
    }
    g.advance(DAY * D + 17 * 60);
    expect(g.list.filter((x) => x.id < 10_000 && x.bike === DAY)).toEqual([]);
    expect(g.bikesUsed(r, DAY)).toBe(BIKES);

    const s = setup();
    s.w.demolish(s.r.x, s.r.y);
    s.g.advance(DAY * D + 17 * 60);
    expect(s.g.list.some((x) => x.bike >= 0)).toBe(false);
  });

  it("Rad wird gespeichert", () => {
    const { r, g, w, f } = setup();
    g.advance(DAY * D + 12 * 60);
    const saved = JSON.parse(JSON.stringify(g.save()));
    expect(validGuests(saved)).toBe(true);
    expect(validGuests({ ...saved, list: [{ ...saved.list[0], bike: [1, 2] }] })).toBe(false);
    const g2 = new Guests(w, f);
    g2.load(saved);
    expect(g2.list.map((x) => [x.name, x.bike])).toEqual(g.list.map((x) => [x.name, x.bike]));
    expect(g2.bikesUsed(r, DAY)).toBe(g.bikesUsed(r, DAY));
  });
});
