import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World, type HouseKind } from "./build.ts";
import { MINUTES_PER_DAY } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Fleet } from "./fleet.ts";
import { JOB_REASON, Locals, NO_JOB_REASON, validLocals } from "./locals.ts";
import { START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;
const D = MINUTES_PER_DAY;

function setup() {
  const world = new World(map);
  buildStartTown(world);
  const fleet = new Fleet(M, sill, world);
  fleet.addShip(START_SHIP);
  const locals = new Locals(world, fleet);
  locals.reset(0);
  locals.populate();
  return { world, fleet, locals };
}

/** freier Bauplatz am Weg nahe dem Ort */
function build(world: World, kind: HouseKind) {
  const [ox, oy] = meta.pois.ort!;
  for (let r = 1; r < 60; r++) {
    for (let y = oy - r; y <= oy + r; y++) {
      for (let x = ox - r; x <= ox + r; x++) {
        if (world.canHouse(x, y) !== "ok") continue;
        const h = world.placeHouse(x, y, kind);
        if (h) return h;
      }
    }
  }
  throw new Error("kein Platz");
}

describe("Einheimische als Personen", () => {
  it("Startort: 30 Einheimische mit Namen, Wohnung, 24 Stellen besetzt", () => {
    const { locals, world } = setup();
    expect(locals.count).toBe(30);
    expect(locals.totalSlots()).toBe(24);
    expect(locals.list.filter((l) => l.job).length).toBe(24);
    for (const l of locals.list) {
      expect(l.name).toMatch(/\S+ \S+/);
      expect(world.houses.get(l.home!)?.kind).toBe("wohnhaus");
    }
    // Vermieten nur im eigenen Haus
    for (const l of locals.list.filter((x) => x.job?.startsWith("v:"))) {
      const h = world.houses.get(l.home!)!;
      expect(l.job).toBe(`v:${h.x},${h.y}`);
    }
    for (const h of world.houses.values()) {
      if (h.kind !== "wohnhaus") continue;
      expect(locals.residents(h).length).toBe(h.rooms - h.rented);
    }
  });

  it("Tagesablauf: morgens zur Arbeit, abends heim, ohne Arbeit Spaziergang", () => {
    const { locals } = setup();
    const commuters = locals.list.filter((l) => l.job && !l.job.startsWith("v:"));
    const renters = locals.list.filter((l) => l.job?.startsWith("v:"));
    const jobless = locals.list.filter((l) => !l.job);
    expect(commuters.length).toBe(14);
    expect(jobless.length).toBe(6);
    locals.advance(8 * 60);
    expect(locals.visible(8 * 60).length).toBeGreaterThan(0);
    locals.advance(11 * 60);
    for (const l of commuters) expect(l.state).toBe("arbeit");
    for (const l of renters) expect(l.state).toBe("arbeit");
    for (const l of jobless) expect(l.state).toBe("zuhause");
    let strolled = 0;
    for (let m = 14 * 60; m <= 16 * 60; m += 5) {
      locals.advance(m);
      strolled += jobless.filter((l) => l.state === "spaziert").length;
    }
    expect(strolled).toBeGreaterThan(0);
    locals.advance(17 * 60);
    expect(locals.visible(17 * 60).some((v) => v.l.state === "heim")).toBe(true);
    locals.advance(20 * 60);
    for (const l of locals.list) expect(l.state).toBe("zuhause");
    expect(locals.visible(20 * 60)).toEqual([]);
  });

  it("Laune: Arbeit +5, keine Arbeit −10", () => {
    const { locals } = setup();
    const a = locals.list.find((l) => l.job)!;
    expect(locals.mood(a).reasons).toContainEqual(JOB_REASON);
    const withJob = locals.mood(a).mood;
    a.job = null;
    expect(locals.mood(a).reasons).toContainEqual(NO_JOB_REASON);
    expect(withJob - locals.mood(a).mood).toBe(15);
  });

  it("Zuzug: freie Stellen und Zimmer → neue Einheimische kommen mit der Fähre", () => {
    const { locals, world, fleet } = setup();
    build(world, "hotel"); // 8 Stellen
    build(world, "wohnhaus"); // 3 freie Zimmer (1 vermietet → 1 Stelle Vermieten)
    // Fähre aus Norddeich am Tag 1 um 10:00
    const ship = fleet.ships[0]!;
    ship.trips = [{ dep: D + 10 * 60, from: "norddeich" }];
    locals.advance(D - 1); // um 6:00 nehmen 6 Leute ohne Arbeit Stellen
    expect(locals.list.filter((l) => !l.job).length).toBe(0);
    // freie Stellen: 24 + 8 + 1 − 30 = 3, freie Zimmer 3 → 3 ziehen zu
    locals.advance(D);
    const newcomers = locals.list.filter((l) => l.state === "norddeich");
    expect(newcomers.length).toBe(3);
    expect(locals.count).toBe(30);
    const arrive = D + 10 * 60 + tripMinutes(shipType(ship.type));
    locals.advance(arrive);
    for (const l of newcomers) expect(l.state).toBe("kommt");
    expect(locals.count).toBe(33);
    locals.advance(arrive + 300);
    for (const l of newcomers) expect(l.home).not.toBeNull();
    // am nächsten Morgen bekommen sie die freien Stellen
    locals.advance(2 * D + 7 * 60);
    expect(locals.list.filter((l) => !l.job).length).toBe(0);
  });

  it("Wegzug nach 7 Tagen schlechter Laune, mit der Fähre", () => {
    const { locals, fleet } = setup();
    locals.context = () => ({ fahrpreis: 200, hafen: 1, env: 100 }); // Laune weit unter 30
    fleet.ships[0]!.trips = [{ dep: 7 * D + 12 * 60, from: "juist" }];
    const old = [...locals.list];
    locals.advance(6 * D);
    expect(old.every((l) => l.badDays === 6)).toBe(true);
    locals.advance(7 * D);
    expect(old.every((l) => l.home === null && l.state === "geht")).toBe(true);
    // freie Zimmer und Stellen: Neue wollen nachziehen (höchstens 5 am Tag)
    expect(locals.list.filter((l) => l.state === "norddeich").length).toBe(5);
    locals.advance(7 * D + 11 * 60);
    expect(old.every((l) => l.state === "wartet")).toBe(true);
    locals.advance(7 * D + 12 * 60);
    expect(locals.list.filter((l) => old.includes(l))).toEqual([]);
  });

  it("Umzug bei mehr vermieteten Zimmern, Stelle weg bei Abriss", () => {
    const { locals, world } = setup();
    const spare = build(world, "wohnhaus");
    locals.advance(1);
    const h = [...world.houses.values()].find((x) => x.kind === "wohnhaus" && x !== spare)!;
    const last = locals.residents(h).sort((a, b) => b.moveIn - a.moveIn)[0]!;
    h.rented++;
    world.version++;
    locals.advance(2);
    expect(locals.residents(h).length).toBe(h.rooms - h.rented);
    expect(last.home).toBe(spare.id);
    // Hotel abreißen: die 8 Leute dort verlieren die Arbeit
    const hotel = [...world.houses.values()].find((x) => x.kind === "hotel")!;
    const staff = locals.list.filter((l) => l.job === `h:${hotel.x},${hotel.y}`);
    expect(staff.length).toBe(8);
    world.demolish(hotel.x, hotel.y);
    locals.advance(3);
    for (const l of staff) expect(l.job).toBeNull();
  });

  it("Speichern und Laden", () => {
    const { locals, world, fleet } = setup();
    locals.advance(9 * 60);
    const saved = JSON.parse(JSON.stringify(locals.save()));
    expect(validLocals(saved)).toBe(true);
    expect(validLocals({ ...saved, list: [{ name: 3 }] })).toBe(false);
    const other = new Locals(world, fleet);
    other.load(saved);
    expect(other.count).toBe(30);
    expect(other.list.map((l) => [l.name, l.job, l.home])).toEqual(
      locals.list.map((l) => [l.name, l.job, l.home]),
    );
    expect(other.list.every((l) => l.state !== "zurarbeit")).toBe(true);
  });
});
