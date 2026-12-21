import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World, findFreeLand } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Economy, validEconomy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { Guests } from "./guests.ts";
import { START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";
import { BuildTool, NO_MONEY } from "./tool.ts";
import {
  BASE_STAY,
  HOUSE_PRICE,
  HOUSE_UPKEEP,
  PATH_PRICE,
  START_CAPITAL,
  euro,
  shipEcon,
} from "./balance.ts";
import type { Mode } from "./save.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const channel = computeChannel(map);
const SUMMER = 28 * MINUTES_PER_DAY + START_MINUTE;

function setup(mode: Mode = "wirtschaft", start = START_MINUTE) {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, channel.sill, w);
  const ship = f.addShip(START_SHIP)!;
  const e = new Economy(w, f);
  e.reset(mode);
  const g = new Guests(w, f, e);
  g.reset(start);
  const tool = new BuildTool(w, e);
  const [ox, oy] = meta.pois.ort!;
  const site = findFreeLand(w, 8, 4, { x: ox, y: oy })!;
  return { w, f, e, g, tool, site, uid: ship.uid };
}

/** Weg (6 Kacheln) und daneben ein Wohnhaus bauen */
function buildRow(tool: BuildTool, s: { x: number; y: number }) {
  tool.select("sandweg");
  tool.mouseDown(s);
  tool.mouseUp({ x: s.x + 5, y: s.y });
  tool.select("wohnhaus");
  tool.mouseDown({ x: s.x + 1, y: s.y + 1 });
  tool.mouseUp({ x: s.x + 1, y: s.y + 1 });
}

describe("Töwerland Geld", () => {
  it("TW-AK-37: Wirtschaft startet mit 15 Mio. €, Bauen kostet nach der Tabelle", () => {
    const { w, e, tool, site } = setup();
    expect(e.cash).toBe(START_CAPITAL);
    buildRow(tool, site);
    expect(w.houseAt(site.x + 1, site.y + 1)?.kind).toBe("wohnhaus");
    expect(e.cash).toBe(START_CAPITAL - 6 * PATH_PRICE[1]! - HOUSE_PRICE.wohnhaus);
    expect(e.month.out.bau).toBe(6 * 200 + 250_000);
    // Abriss: 10 %
    tool.select("abriss");
    tool.mouseDown({ x: site.x + 1, y: site.y + 1 });
    tool.mouseUp({ x: site.x + 1, y: site.y + 1 });
    expect(w.houseAt(site.x + 1, site.y + 1)).toBeUndefined();
    expect(e.month.out.abriss).toBe(25_000);
    expect(euro(START_CAPITAL)).toBe("15,0 Mio. €");
    expect(euro(2400)).toBe("2.400 €");
  });

  it("TW-AK-37: Ohne genug Geld kein Bau; im Minus nichts Neues; Kreativ ohne Kasse", () => {
    const poor = setup();
    poor.e.cash = 1000;
    poor.tool.select("sandweg");
    poor.tool.mouseDown(poor.site);
    poor.tool.mouseUp({ x: poor.site.x + 5, y: poor.site.y });
    // 6 × 200 € = 1.200 € > 1.000 €
    expect(poor.tool.hint).toBe(NO_MONEY);
    expect(poor.w.pathAt(poor.site.x, poor.site.y)).toBe(0);
    expect(poor.e.cash).toBe(1000);
    poor.e.cash = -5;
    expect(poor.e.canPay(1)).toBe(false);

    const free = setup("kreativ");
    free.e.cash = 0;
    buildRow(free.tool, free.site);
    expect(free.w.houseAt(free.site.x + 1, free.site.y + 1)).toBeDefined();
    expect(free.e.hasCash).toBe(false);
    expect(free.e.cash).toBe(0);
    // Ausgaben werden trotzdem gezählt
    expect(free.e.month.out.bau).toBeGreaterThan(0);
  });

  it("TW-AK-38: Fahrpreis bei Anreise, Kurtaxe je Nacht, Hafengebühr je Fahrt, Fahrtkosten", () => {
    const { f, e, g, uid } = setup("wirtschaft", SUMMER);
    g.book(SUMMER);
    const day = Math.floor(SUMMER / MINUTES_PER_DAY);
    f.suggest(uid, day, SUMMER);
    const trip = f.get(uid)!.trips.find((t) => t.from === "norddeich")!;
    const before = f.get(uid)!.trips.filter((t) => t.dep > SUMMER && t.dep <= trip.dep).length;
    g.advance(trip.dep + tripMinutes(shipType(START_SHIP)));
    const n = g.loads.get(`${uid}:${trip.dep}`)!;
    expect(n).toBeGreaterThan(0);
    expect(e.month.in.fahrpreis).toBe(n * 40);
    expect(e.month.in.hafen).toBeCloseTo(n * 1);
    expect(e.month.out.fahrten).toBe(before * shipEcon(START_SHIP).trip);
    // um Mitternacht zahlt jeder Gast mit Unterkunft die Kurtaxe
    g.advance((day + 1) * MINUTES_PER_DAY - 1);
    const staying = g.list.filter(
      (x) => x.house !== null && x.state !== "norddeich" && x.state !== "faehre",
    ).length;
    g.advance((day + 1) * MINUTES_PER_DAY);
    expect(e.month.in.kurtaxe).toBeCloseTo(staying * 4.8);
  });

  it("TW-AK-38: Höhere Preise senken die Buchungen, niedrigere erhöhen sie", () => {
    const count = (set: (e: Economy) => void) => {
      const s = setup("wirtschaft", SUMMER);
      for (const h of s.w.houses.values()) if (h.kind === "wohnhaus") s.g.setRented(h, 4);
      set(s.e);
      s.g.book(SUMMER);
      return s.g.list.length;
    };
    const normal = count(() => {});
    const dear = count((e) => {
      e.setPrice("fahrpreis", 60);
      e.setPrice("kurtaxe", 6);
    });
    const cheap = count((e) => {
      e.setPrice("fahrpreis", 10);
      e.setPrice("kurtaxe", 0);
      e.setPrice("hafen", 0);
    });
    expect(BASE_STAY).toBe(66);
    expect(dear).toBeLessThan(normal);
    expect(cheap).toBeGreaterThan(normal);
    const e = setup().e;
    e.setPrice("kurtaxe", 99);
    expect(e.prices.kurtaxe).toBe(6);
    e.setPrice("fahrpreis", 1);
    expect(e.prices.fahrpreis).toBe(10);
  });

  it("TW-AK-39: Nach jeder Spielwoche Unterhalt und Monatsbericht; Speichern", () => {
    const { w, e, g } = setup();
    const reports: number[] = [];
    e.onReport = (r) => reports.push(r.month);
    const upkeep = e.upkeep();
    // 10 Wohnhäuser, Hotel, Anleger, Inselexpress, Wege
    expect(upkeep).toBeGreaterThan(10 * HOUSE_UPKEEP.wohnhaus + HOUSE_UPKEEP.hotel + 2000 + 12_000);
    const cash0 = e.cash;
    g.advance(7 * MINUTES_PER_DAY - 1);
    expect(reports).toEqual([]);
    g.advance(7 * MINUTES_PER_DAY);
    expect(reports).toEqual([1]);
    const r = e.reports[0]!;
    expect(r.ledger.out.unterhalt).toBe(upkeep);
    expect(r.cash).toBe(e.cash);
    expect(e.cash).toBe(
      cash0 -
        upkeep +
        r.ledger.in.kurtaxe -
        r.ledger.out.fahrten +
        r.ledger.in.fahrpreis +
        r.ledger.in.hafen,
    );
    expect(e.month.out.unterhalt).toBe(0);
    g.advance(14 * MINUTES_PER_DAY);
    expect(reports).toEqual([1, 2]);

    const saved = JSON.parse(JSON.stringify(e.save()));
    expect(validEconomy(saved)).toBe(true);
    expect(validEconomy({ ...saved, cash: "viel" })).toBe(false);
    const e2 = new Economy(w, new Fleet(M, channel.sill, w));
    e2.load("wirtschaft", saved);
    expect(e2.cash).toBeCloseTo(e.cash);
    expect(e2.reports.map((x) => x.month)).toEqual([1, 2]);
  });
});
