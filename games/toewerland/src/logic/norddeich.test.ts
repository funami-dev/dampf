import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World } from "./build.ts";
import { MINUTES_PER_DAY, START_MINUTE } from "./calendar.ts";
import { computeChannel } from "./channel.ts";
import { Clock } from "./clock.ts";
import { Economy } from "./economy.ts";
import { Fleet } from "./fleet.ts";
import { EMPTY_MOOD, FREIGHT_FEE, Goods, HALL_STORE, validGoods } from "./goods.ts";
import { Guests } from "./guests.ts";
import {
  Deco,
  MAX_FIGURES,
  board,
  goodsBox,
  norddeichShips,
  parseNorddeich,
  tourists,
  waitingFigures,
  type NorddeichMeta,
} from "./norddeich.ts";
import { applyState, snapshot } from "./save.ts";
import { BOAT_TYPES, CARGO_TYPES, START_SHIP, shipType, tripMinutes } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { Terrain, parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const read = (f: string) => {
  const b = readFileSync(join(dir, f));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const map = parseIsland(meta, read("insel.bin"));
const ndMeta = JSON.parse(readFileSync(join(dir, "norddeich.json"), "utf8")) as NorddeichMeta;
const nd = parseNorddeich(ndMeta, read("norddeich.bin"));
const sill = computeChannel(map).sill;
const D0 = 10 * MINUTES_PER_DAY;

function setup() {
  const w = new World(map);
  buildStartTown(w);
  const f = new Fleet(M, sill, w);
  f.addShip(START_SHIP);
  const e = new Economy(w, f);
  e.reset("wirtschaft");
  const goods = new Goods(w, f, e);
  goods.reset(D0);
  return { w, f, e, goods };
}

/** Güterhalle direkt am ersten Anleger */
function hall(w: World) {
  for (const p of w.piers.values())
    for (let dy = -11; dy <= 11; dy++)
      for (let dx = -11; dx <= 11; dx++)
        if (w.canHouse(p.x + dx, p.y + dy, "gueterhalle") === "ok")
          return w.placeHouse(p.x + dx, p.y + dy, "gueterhalle")!;
  throw new Error("kein Platz für die Güterhalle");
}

/** erste mögliche Fahrt ab `from` für ein Schiff */
function plan(f: Fleet, uid: number, from: number, now: number) {
  for (let m = from; m < from + 2 * MINUTES_PER_DAY; m += 5)
    if (f.addTrip(uid, m, now) === "ok") return m;
  throw new Error("keine Fahrt möglich");
}

describe("TW-AK-61: Ansicht Norddeich", () => {
  it("Karte aus OSM: etwa 200 × 130 Kacheln mit Hafen, Watt, Land, Straßen, Bahn, Landebahn, Gebäuden", () => {
    expect(nd.w).toBeGreaterThan(180);
    expect(nd.w).toBeLessThan(240);
    expect(nd.h).toBeGreaterThan(100);
    expect(nd.h).toBeLessThan(160);
    expect(ndMeta.attribution).toContain("OpenStreetMap");
    const count = (pred: (i: number) => boolean) => {
      let n = 0;
      for (let i = 0; i < nd.w * nd.h; i++) if (pred(i)) n++;
      return n;
    };
    expect(count((i) => nd.terrain[i] === Terrain.Watt)).toBeGreaterThan(500);
    expect(count((i) => nd.terrain[i] === Terrain.Wiese)).toBeGreaterThan(5000);
    for (const d of [Deco.Strasse, Deco.Bahn, Deco.Piste, Deco.Parkplatz, Deco.Gebaeude, Deco.Mole])
      expect(
        count((i) => nd.deco[i] === d),
        `Deko ${d}`,
      ).toBeGreaterThan(20);
    // Anleger liegt im Hafenbecken bzw. direkt daran, der Fahrweg endet dort
    const last = ndMeta.route[ndMeta.route.length - 1]!;
    expect(
      Math.hypot(last[0] - ndMeta.pois.anleger[0], last[1] - ndMeta.pois.anleger[1]),
    ).toBeLessThan(3);
    const first = ndMeta.route[0]!;
    expect(Math.min(first[0], first[1], nd.w - 1 - first[0], nd.h - 1 - first[1])).toBeLessThan(3);
    expect(ndMeta.labels.map((l) => l.name)).toContain("Flugplatz Norddeich");
  });

  it("Schiffe kommen nach der Hälfte der Fahrt herein und liegen dann am Anleger", () => {
    const { f } = setup();
    const s = f.ships[0]!;
    const dep = plan(f, s.uid, D0 + 6 * 60, D0);
    const dur = tripMinutes(shipType(s.type));
    const at = (m: number) => norddeichShips(nd, f, m).find((p) => p.uid === s.uid);
    expect(at(dep + 1)).toBeUndefined();
    const mid = at(dep + Math.ceil(dur * 0.6))!;
    expect(mid).toBeTruthy();
    const end = at(dep + dur + 1)!;
    const [ax, ay] = ndMeta.route[ndMeta.route.length - 1]!;
    expect(Math.hypot(end.x - ax, end.y - ay)).toBeLessThan(1);
    // auf dem Weg hinein ist es weiter weg vom Anleger als danach
    expect(Math.hypot(mid.x - ax, mid.y - ay)).toBeGreaterThan(2);
  });

  it("Abfahrtstafel und Touristen-Kasten", () => {
    const { f } = setup();
    const s = f.ships[0]!;
    f.suggest(s.uid, 10, D0);
    const b = board(f, D0);
    expect(b.departures.length).toBeGreaterThan(0);
    expect(b.departures.length).toBeLessThanOrEqual(6);
    expect(b.arrivals.length).toBeGreaterThan(0);
    expect(b.departures[0]!.time).toMatch(/^\d\d:\d\d$/);
    const seats = b.departures.length ? shipType(s.type).pax : 0;
    const t = tourists(f, D0, { guests: 10_000, locals: 3, cancelled: 4 });
    expect(t.seats).toBeGreaterThanOrEqual(seats);
    expect(t.short).toBe(10_003 - t.seats);
    expect(waitingFigures(nd, 500)).toHaveLength(MAX_FIGURES);
  });
});

describe("TW-AK-62: Güterverkehr", () => {
  it("Frachtschiffe, Güterhalle am Anleger, Verbrauch", () => {
    expect(CARGO_TYPES.map((t) => [t.name, t.cargo, t.draft])).toEqual([
      ["Frisia VII", 300, 143],
      ["Frisia VIII", 60, 140],
    ]);
    expect(BOAT_TYPES.some((t) => t.id === "frisia-8" && t.pax === 12)).toBe(true);
    const { w, goods } = setup();
    expect(goods.hasHall()).toBe(false);
    hall(w);
    expect(goods.hasHall()).toBe(true);
    expect(w.canHouse(1, 1, "gueterhalle")).toBe("steht-schon");
    // Startort: Wohnhäuser 0,05 t und ein Hotel 0,2 t
    expect(goods.demand()).toBeGreaterThan(0.2);
  });

  it("ohne Waren: leere Regale; Frachtschiff füllt das Lager, Verteilung um 6 Uhr bringt Frachtgeld", () => {
    const { w, f, e, goods } = setup();
    hall(w);
    // 6 Uhr ohne Lager: Waren fehlen
    goods.advance(D0 + 6 * 60);
    expect(goods.empty).toBe(true);
    // der kleine Startanleger hat nur einen Liegeplatz: Startschiff gegen das Frachtschiff tauschen
    f.removeShip(f.ships[0]!.uid, D0);
    const cargo = f.addShip("frisia-8")!;
    const out = plan(f, cargo.uid, D0 + 6 * 60 + 5, D0 + 6 * 60);
    const back = plan(f, cargo.uid, out + tripMinutes(shipType("frisia-8")) + 15, D0 + 6 * 60);
    goods.advance(back + tripMinutes(shipType("frisia-8")));
    expect(goods.stock).toBe(Math.min(60, HALL_STORE));
    expect(goods.delivered).toBe(goods.stock);
    const before = e.month.in.fracht;
    const stock = goods.stock;
    goods.advance(D0 + MINUTES_PER_DAY + 6 * 60);
    expect(goods.empty).toBe(false);
    expect(goods.stock).toBeCloseTo(stock - goods.demand(), 2);
    expect(e.month.in.fracht - before).toBe(Math.round(goods.demand() * FREIGHT_FEE));
    const box = goodsBox(goods, f, D0 + MINUTES_PER_DAY + 7 * 60);
    expect(box.days).toBe(Math.floor(goods.stock / goods.demand()));
  });

  it("Gäste im Hotel: „Frühstück fehlt“, wenn um 6 Uhr Waren fehlen", () => {
    const { w, f, e, goods } = setup();
    hall(w);
    const g = new Guests(w, f, e);
    g.goodsEmpty = () => goods.empty;
    g.reset(D0 + START_MINUTE);
    g.book(D0);
    for (const x of g.list) x.state = "zimmer";
    const inHotel = g.list.filter(
      (x) => x.house !== null && w.houses.get(x.house)?.kind === "hotel",
    );
    expect(inHotel.length).toBeGreaterThan(0);
    for (let m = D0 + 6 * 60 - 2; m <= D0 + 6 * 60; m++) {
      goods.advance(m);
      g.advance(m);
    }
    expect(inHotel.every((x) => x.notes.fruehstueck === -EMPTY_MOOD)).toBe(true);
  });

  it("ohne Güterhalle keine Wirkung", () => {
    const { goods } = setup();
    goods.advance(D0 + 6 * 60);
    expect(goods.empty).toBe(false);
  });

  it("Lager und Waren werden gespeichert", () => {
    const { w, f, goods } = setup();
    hall(w);
    goods.stock = 12.5;
    goods.waiting = 33;
    const state = JSON.parse(
      JSON.stringify(
        snapshot(
          { name: "A", mode: "kreativ", slot: 1 },
          w,
          new Clock(),
          f,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          goods,
        ),
      ),
    );
    expect(validGoods(state.goods)).toBe(true);
    const w2 = new World(map);
    const f2 = new Fleet(M, sill, w2);
    const g2 = new Goods(w2, f2);
    applyState(
      state,
      w2,
      new Clock(),
      f2,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      g2,
    );
    expect([g2.stock, g2.waiting, g2.hasHall()]).toEqual([12.5, 33, true]);
  });
});
