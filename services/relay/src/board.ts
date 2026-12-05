/**
 * Flugtafel Düsseldorf für den Computer des Hügel-Wichtels (Spec: specs/games/waldlager.md,
 * „Der Computer des Wichtels“, WL-AK-96). Live-Radar statt Flugplan: Zeiten sind geschätzt aus
 * Entfernung und Geschwindigkeit. Weitergegeben werden nur Zeit, Kürzel, Flugnummer, Stadt,
 * Flugzeugtyp und Status – keine Positionen.
 */
import {
  AIRLINES,
  DUS,
  callsignOf,
  distanceKm,
  lookupRoutes,
  type RawAircraft,
  type Route,
} from "./flights.ts";

export const BOARD_PATH = "/flights/dus/board";
/** Umkreis 55 Seemeilen ≈ 100 km */
export const BOARD_SOURCE_URL = `https://api.adsb.lol/v2/lat/${DUS.lat}/lon/${DUS.lon}/dist/55`;
export const BOARD = {
  radiusKm: 102,
  /** Flughafengelände (km um den Bezugspunkt) */
  airportKm: 6,
  aheadMin: 10,
  backMin: 5,
  /** geschätzte Zeit vom Losrollen bis zum Start */
  taxiMin: 5,
  maxRows: 12,
  cacheSeconds: 20,
  /** neue Streckenabfragen je Aktualisierung */
  routeAsks: 12,
};

export type BoardStatus = "im Anflug" | "gelandet" | "rollt zur Bahn" | "gestartet";
export interface BoardRow {
  /** geschätzte Zeit (ms seit 1970) */
  time: number;
  /** Kürzel der Fluglinie fürs Abzeichen, z. B. „EW“ */
  code: string;
  airline: string;
  /** Flugnummer, z. B. „EW 9542“ */
  flight: string;
  /** Von (Ankunft) bzw. Nach (Abflug) */
  city: string;
  /** ICAO-Typcode und Klartext */
  type: string;
  typeName: string;
  status: BoardStatus;
}
export interface BoardReply {
  live: boolean;
  at: number;
  arrivals: BoardRow[];
  departures: BoardRow[];
  source: string;
}
const SOURCE = "adsb.lol (ODbL), adsbdb";

/** ICAO-Kürzel der Gesellschaft → IATA-Kürzel (fürs Abzeichen und die Flugnummer) */
export const IATA: Record<string, string> = {
  DLH: "LH",
  CLH: "LH",
  DLA: "EN",
  EWG: "EW",
  EWE: "EW",
  CFG: "DE",
  TUI: "X3",
  JAF: "TB",
  TFL: "OR",
  SXS: "XQ",
  PGT: "PC",
  THY: "TK",
  KLM: "KL",
  AFR: "AF",
  HOP: "A5",
  BAW: "BA",
  EZY: "U2",
  EJU: "EC",
  EZS: "DS",
  RYR: "FR",
  RUK: "RK",
  WZZ: "W6",
  VLG: "VY",
  IBE: "IB",
  AEA: "UX",
  AEE: "A3",
  SWR: "LX",
  EDW: "WK",
  AUA: "OS",
  SAS: "SK",
  FIN: "AY",
  LOT: "LO",
  TAP: "TP",
  BEL: "SN",
  TRA: "HV",
  TVF: "TO",
  NOZ: "DY",
  NAX: "D8",
  BTI: "BT",
  ITY: "AZ",
  CTN: "OU",
  UAE: "EK",
  QTR: "QR",
  ETD: "EY",
  DAL: "DL",
  UAL: "UA",
  AAL: "AA",
  ACA: "AC",
  ELY: "LY",
  MSR: "MS",
  RAM: "AT",
};

/** Typcode → Klartext; Unbekanntes bleibt der Code */
export const TYPE_NAMES: Record<string, string> = {
  A319: "Airbus A319",
  A19N: "Airbus A319neo",
  A320: "Airbus A320",
  A20N: "Airbus A320neo",
  A321: "Airbus A321",
  A21N: "Airbus A321neo",
  BCS1: "Airbus A220-100",
  BCS3: "Airbus A220-300",
  A332: "Airbus A330-200",
  A333: "Airbus A330-300",
  A339: "Airbus A330neo",
  A359: "Airbus A350-900",
  A35K: "Airbus A350-1000",
  A388: "Airbus A380",
  B737: "Boeing 737-700",
  B738: "Boeing 737-800",
  B739: "Boeing 737-900",
  B38M: "Boeing 737 MAX 8",
  B39M: "Boeing 737 MAX 9",
  B752: "Boeing 757",
  B763: "Boeing 767",
  B772: "Boeing 777",
  B77W: "Boeing 777-300ER",
  B788: "Boeing 787-8",
  B789: "Boeing 787-9",
  B78X: "Boeing 787-10",
  B744: "Boeing 747-400",
  B748: "Boeing 747-8",
  E190: "Embraer 190",
  E195: "Embraer 195",
  E290: "Embraer E190-E2",
  E295: "Embraer E195-E2",
  E75L: "Embraer 175",
  CRJ7: "Bombardier CRJ700",
  CRJ9: "Bombardier CRJ900",
  DH8D: "Dash 8-400",
  AT75: "ATR 72",
  AT76: "ATR 72",
};
export const typeName = (t: string) => TYPE_NAMES[t] ?? (t || "–");

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isDus = (city: string | undefined) => !!city && /^d(ü|u|ue)sseldorf/i.test(city);

/** Zuerst gesehene Landungen (Rufzeichen → Zeit) – im Speicher des Workers, nur ein Weilchen */
const landedAt = new Map<string, number>();
/** nur für Tests */
export function resetBoardMemory() {
  landedAt.clear();
}

/** Rohdaten + Strecken → Tafel */
export function toBoard(raw: unknown, routes: Map<string, Route>, now: number): BoardReply {
  const empty: BoardReply = { live: false, at: now, arrivals: [], departures: [], source: SOURCE };
  const list = (raw as { ac?: unknown })?.ac;
  if (!Array.isArray(list)) return empty;
  const arrivals: BoardRow[] = [];
  const departures: BoardRow[] = [];
  const seen = new Set<string>();
  for (const a of list as RawAircraft[]) {
    if (!a || !num(a.lat) || !num(a.lon)) continue;
    const cs = callsignOf(a.flight);
    if (!cs || seen.has(cs)) continue;
    const m = /^([A-Z]{3})(\w+)$/.exec(cs);
    const code = m ? IATA[m[1]!] : undefined;
    const airline = m ? AIRLINES[m[1]!] : undefined;
    const r = routes.get(cs);
    if (!m || !code || !airline || !r) continue;
    const toDus = isDus(r.to.city);
    const fromDus = isDus(r.from.city);
    if (toDus === fromDus) continue;
    seen.add(cs);
    const dist = distanceKm(DUS.lat, DUS.lon, a.lat, a.lon);
    if (dist > BOARD.radiusKm) continue;
    const ground = a.alt_baro === "ground" || (num(a.alt_baro) && a.alt_baro < 100);
    const gsKmh = num(a.gs) ? a.gs * 1.852 : 0;
    const type = typeof a.t === "string" ? a.t.toUpperCase().slice(0, 4) : "";
    const base = {
      code,
      airline,
      flight: `${code} ${m[2]}`,
      type,
      typeName: typeName(type),
    };
    if (toDus) {
      if (ground) {
        if (dist > BOARD.airportKm) continue;
        const first = landedAt.get(cs) ?? now;
        landedAt.set(cs, first);
        if (now - first > BOARD.backMin * 60_000) continue;
        arrivals.push({ ...base, city: r.from.city, time: first, status: "gelandet" });
      } else {
        if (gsKmh < 90) continue;
        const eta = (dist / gsKmh) * 3_600_000;
        if (eta > BOARD.aheadMin * 60_000) continue;
        arrivals.push({ ...base, city: r.from.city, time: now + eta, status: "im Anflug" });
      }
    } else {
      if (ground) {
        if (dist > BOARD.airportKm || (num(a.gs) ? a.gs : 0) < 3) continue;
        departures.push({
          ...base,
          city: r.to.city,
          time: now + BOARD.taxiMin * 60_000,
          status: "rollt zur Bahn",
        });
      } else {
        if (gsKmh < 90) continue;
        const since = (dist / gsKmh) * 3_600_000;
        if (since > BOARD.backMin * 60_000) continue;
        departures.push({ ...base, city: r.to.city, time: now - since, status: "gestartet" });
      }
    }
  }
  // alte Landungen vergessen
  for (const [cs, t] of landedAt) if (now - t > 30 * 60_000) landedAt.delete(cs);
  const sort = (rows: BoardRow[]) =>
    rows
      .map((x) => ({ ...x, time: Math.round(x.time) }))
      .sort((x, y) => x.time - y.time)
      .slice(0, BOARD.maxRows);
  return {
    live: true,
    at: now,
    arrivals: sort(arrivals),
    departures: sort(departures),
    source: SOURCE,
  };
}

/** Wen nach der Strecke fragen: Flugzeuge, die gerade für Düsseldorf in Frage kommen */
function wanted(a: RawAircraft & { lat: number; lon: number }): boolean {
  const dist = distanceKm(DUS.lat, DUS.lon, a.lat, a.lon);
  if (dist > BOARD.radiusKm) return false;
  if (a.alt_baro === "ground") return dist <= BOARD.airportKm;
  // Überflieger in Reiseflughöhe nicht
  return num(a.alt_baro) && a.alt_baro < 20_000;
}

type Get = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

/** Antwort für den Worker */
export async function handleBoard(
  fetcher: Get,
  routeGet: Get,
  now = Date.now(),
): Promise<{ status: number; body: string; headers: Record<string, string> }> {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": `public, max-age=${BOARD.cacheSeconds}`,
  };
  try {
    const res = await fetcher(BOARD_SOURCE_URL);
    if (!res.ok) throw new Error("upstream");
    const raw = await res.json();
    let routes = new Map<string, Route>();
    try {
      routes = await lookupRoutes(raw, routeGet, now, wanted, BOARD.routeAsks);
    } catch {
      // ohne Strecken: leere Tafel, aber verbunden
    }
    return { status: 200, body: JSON.stringify(toBoard(raw, routes, now)), headers };
  } catch {
    const empty: BoardReply = {
      live: false,
      at: now,
      arrivals: [],
      departures: [],
      source: SOURCE,
    };
    return {
      status: 200,
      body: JSON.stringify(empty),
      headers: { ...headers, "Cache-Control": "public, max-age=10" },
    };
  }
}
