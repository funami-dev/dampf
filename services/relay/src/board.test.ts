import { beforeEach, describe, expect, it } from "vitest";
import { DUS } from "./flights.ts";
import {
  BOARD,
  handleBoard,
  resetBoardMemory,
  toBoard,
  typeName,
  type BoardReply,
} from "./board.ts";

const NOW = Date.UTC(2026, 11, 5, 12, 0, 0);
/** Punkt in `km` Entfernung östlich von Düsseldorf */
const east = (km: number) => ({
  lat: DUS.lat,
  lon: DUS.lon + km / (111.32 * Math.cos((DUS.lat * Math.PI) / 180)),
});
const ac = (o: Record<string, unknown>) => ({
  t: "A320",
  alt_baro: 3000,
  gs: 270,
  ...east(30),
  ...o,
});
const place = (city: string) => ({ city, country: "" });
const routes = new Map([
  ["EWG9542", { from: place("Palma"), to: place("Düsseldorf") }],
  ["DLH402", { from: place("Frankfurt"), to: place("Düsseldorf") }],
  ["THY1527", { from: place("Düsseldorf"), to: place("Istanbul") }],
  ["CFG1234", { from: place("Düsseldorf"), to: place("Antalya") }],
  ["KLM1801", { from: place("Amsterdam"), to: place("Berlin") }],
  ["XYZ123", { from: place("Paris"), to: place("Düsseldorf") }],
]);

beforeEach(() => resetBoardMemory());

describe("WL-AK-96: Flugtafel Düsseldorf", () => {
  it("Ankunft im Anflug: Zeit aus Entfernung und Tempo, nur bis 10 Minuten", () => {
    // 30 km bei 270 kn (500 km/h) → etwa 3,6 Minuten
    const b = toBoard({ ac: [ac({ flight: "EWG9542 " })] }, routes, NOW);
    expect(b.live).toBe(true);
    expect(b.arrivals).toHaveLength(1);
    const r = b.arrivals[0]!;
    expect(r).toMatchObject({ code: "EW", flight: "EW 9542", city: "Palma", status: "im Anflug" });
    expect(r.typeName).toBe("Airbus A320");
    expect((r.time - NOW) / 60_000).toBeCloseTo(3.6, 1);
    // 100 km bei 250 km/h → 24 Minuten: zu weit
    const far = toBoard({ ac: [ac({ flight: "EWG9542", ...east(100), gs: 135 })] }, routes, NOW);
    expect(far.arrivals).toHaveLength(0);
  });

  it("Gelandet: Zeit des ersten Sehens, nach 5 Minuten weg", () => {
    const landed = { ac: [ac({ flight: "DLH402", alt_baro: "ground", gs: 15, ...east(1) })] };
    const b1 = toBoard(landed, routes, NOW);
    expect(b1.arrivals[0]).toMatchObject({ status: "gelandet", time: NOW, flight: "LH 402" });
    const b2 = toBoard(landed, routes, NOW + 4 * 60_000);
    expect(b2.arrivals[0]!.time).toBe(NOW);
    expect(toBoard(landed, routes, NOW + 6 * 60_000).arrivals).toHaveLength(0);
  });

  it("Abflüge: rollt zur Bahn (in 5 Min) und gestartet (bis 5 Min zurück)", () => {
    const b = toBoard(
      {
        ac: [
          ac({ flight: "THY1527", alt_baro: "ground", gs: 12, ...east(0.5), t: "A21N" }),
          // 20 km bei 300 kn (556 km/h) → vor gut 2 Minuten gestartet
          ac({ flight: "CFG1234", alt_baro: 6000, gs: 300, ...east(20), t: "B38M" }),
        ],
      },
      routes,
      NOW,
    );
    expect(b.departures.map((r) => r.status)).toEqual(["gestartet", "rollt zur Bahn"]);
    expect(b.departures[0]).toMatchObject({
      code: "DE",
      city: "Antalya",
      typeName: "Boeing 737 MAX 8",
    });
    expect((NOW - b.departures[0]!.time) / 60_000).toBeCloseTo(2.16, 1);
    expect(b.departures[1]).toMatchObject({ code: "TK", city: "Istanbul", time: NOW + 5 * 60_000 });
    // parkend (steht still) → keine Zeile
    const parked = toBoard(
      { ac: [ac({ flight: "THY1527", alt_baro: "ground", gs: 0, ...east(0.5) })] },
      routes,
      NOW,
    );
    expect(parked.departures).toHaveLength(0);
  });

  it("ohne Düsseldorf, ohne bekannte Gesellschaft oder ohne Strecke: keine Zeile", () => {
    const b = toBoard(
      {
        ac: [
          ac({ flight: "KLM1801" }),
          ac({ flight: "XYZ123" }),
          ac({ flight: "DLH999" }),
          ac({ flight: "DABCD" }),
        ],
      },
      routes,
      NOW,
    );
    expect(b.arrivals).toHaveLength(0);
    expect(b.departures).toHaveLength(0);
  });

  it("höchstens 12 je Seite, nach Zeit sortiert, keine Positionen", () => {
    const many = new Map(routes);
    const list = Array.from({ length: 20 }, (_, k) => {
      many.set(`EWG${100 + k}`, { from: place("Wien"), to: place("Düsseldorf") });
      return ac({ flight: `EWG${100 + k}`, ...east(5 + k * 2) });
    });
    const b = toBoard({ ac: list }, many, NOW);
    expect(b.arrivals).toHaveLength(BOARD.maxRows);
    const times = b.arrivals.map((r) => r.time);
    expect([...times].sort((x, y) => x - y)).toEqual(times);
    const text = JSON.stringify(b);
    expect(text).not.toMatch(/"lat"|"lon"|alt_baro|"track"/);
  });

  it("Flugzeug-Klartext: bekannte Typen, sonst der Code", () => {
    expect(typeName("B738")).toBe("Boeing 737-800");
    expect(typeName("A359")).toBe("Airbus A350-900");
    expect(typeName("C172")).toBe("C172");
    expect(typeName("")).toBe("–");
  });

  it("Fehler der Quelle → live: false; Strecken werden gefragt", async () => {
    const bad = await handleBoard(
      async () => ({ ok: false, json: async () => ({}) }),
      async () => ({ ok: false, json: async () => ({}) }),
      NOW,
    );
    expect((JSON.parse(bad.body) as BoardReply).live).toBe(false);
    const asked: string[] = [];
    const ok = await handleBoard(
      async () => ({ ok: true, json: async () => ({ ac: [ac({ flight: "EWG777" })] }) }),
      async (u) => {
        asked.push(u);
        return {
          ok: true,
          json: async () => ({
            response: {
              flightroute: {
                origin: { municipality: "Palma", name: "Palma", country_iso_name: "ES" },
                destination: {
                  municipality: "Dusseldorf",
                  name: "Düsseldorf",
                  country_iso_name: "DE",
                },
                airline: { name: "Eurowings" },
              },
            },
          }),
        };
      },
      NOW,
    );
    expect(asked.some((u) => u.includes("EWG777"))).toBe(true);
    const reply = JSON.parse(ok.body) as BoardReply;
    expect(reply.live).toBe(true);
    expect(reply.arrivals[0]).toMatchObject({ flight: "EW 777", city: "Palma" });
    expect(ok.headers["Access-Control-Allow-Origin"]).toBe("*");
  });
});
