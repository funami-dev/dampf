/**
 * Ansicht „Norddeich“ (Spec Töwerland, „Hafen Norddeich (Version 0.19)“): zweite, kleine Karte
 * nur zum Ansehen. Hier stehen die reinen Rechnungen: wo Schiffe und Flugzeuge in Norddeich sind,
 * wer wartet, die Abfahrtstafel und die Kästen für Touristen und Güter.
 */
import { MINUTES_PER_DAY } from "./calendar.ts";
import type { Fleet, OwnedShip } from "./fleet.ts";
import type { Goods } from "./goods.ts";
import { shipType, tripMinutes, type ShipType } from "./ships.ts";
import type { ShipPos } from "./shipview.ts";
import { type IslandMap, type IslandMeta, parseIsland } from "./terrain.ts";

/** Deko-Schicht (je Kachel 1 Byte) */
export const Deco = {
  None: 0,
  Strasse: 1,
  Bahn: 2,
  Piste: 3,
  Parkplatz: 4,
  Gebaeude: 5,
  Mole: 6,
} as const;

export interface NorddeichMeta extends IslandMeta {
  pois: IslandMeta["pois"] & {
    anleger: [number, number];
    bahnhof: [number, number];
    wartehalle: [number, number];
    parkplatz?: [number, number];
    piste: [[number, number], [number, number]];
  };
  /** Fahrweg der Schiffe vom Kartenrand zum Anleger */
  route: [number, number][];
}

export interface NorddeichMap extends IslandMap {
  meta: NorddeichMeta;
  deco: Uint8Array;
}

export function parseNorddeich(meta: NorddeichMeta, buf: ArrayBuffer): NorddeichMap {
  const n = meta.w * meta.h;
  if (buf.byteLength !== n * 5) {
    throw new Error(`norddeich.bin hat ${buf.byteLength} Bytes, erwartet ${n * 5}`);
  }
  const map = parseIsland(meta, buf.slice(0, n * 4));
  return { ...map, meta, deco: new Uint8Array(buf, n * 4, n) };
}

/** Schiffe kommen nach der Hälfte der Fahrzeit am Kartenrand herein */
export const ND_SHARE = 0.5;
/** davon (bei Flugzeugen) der letzte Teil Ausrollen auf der Landebahn */
const ND_ROLL = 0.3;
const ND_ALT = 140;
const TILE_M = 15;
/** höchstens so viele wartende Figuren */
export const MAX_FIGURES = 60;

type P = { x: number; y: number };

/** Punkt auf einem Linienzug bei Anteil q (0 … 1), mit Richtung */
function along(pts: P[], q: number): { x: number; y: number; dx: number; dy: number } {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
    seg.push(d);
    total += d;
  }
  let rest = Math.max(0, Math.min(1, q)) * total;
  for (let i = 0; i < seg.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const d = seg[i]!;
    if (rest <= d || i === seg.length - 1) {
      const f = d ? Math.min(1, rest / d) : 0;
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: b.x - a.x, dy: b.y - a.y };
    }
    rest -= d;
  }
  const a = pts[0]!;
  return { x: a.x, y: a.y, dx: 1, dy: 0 };
}

const norm = (dx: number, dy: number) => {
  const l = Math.hypot(dx, dy) || 1;
  return { dx: dx / l, dy: dy / l };
};

/** Wo sind Schiffe und Flugzeuge auf der Norddeich-Karte? */
export function norddeichShips(map: NorddeichMap, fleet: Fleet, minute: number): ShipPos[] {
  const m = map.meta;
  const route: P[] = m.route.map(([x, y]) => ({ x, y }));
  const [a, b] = m.pois.piste;
  // Anflug aus Nordwesten (Richtung Juist) auf den Anfang der Landebahn, dann ausrollen
  const entry: P = { x: Math.max(0, a[0] - 60), y: 0 };
  const air: P[] = [entry, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }];
  const out: ShipPos[] = [];
  let boat = 0;
  let plane = 0;
  for (const s of fleet.ships) {
    const t = shipType(s.type);
    const st = fleet.state(s, minute);
    const len = Math.max(1, t.length / TILE_M);
    let p: { x: number; y: number; dx: number; dy: number; alt: number } | null = null;
    if (st.kind === "norddeich") {
      if (t.air) {
        const k = plane++;
        const r = norm(b[0] - a[0], b[1] - a[1]);
        p = {
          x: b[0] - r.dy * (2 + 1.6 * k),
          y: b[1] + r.dx * (2 + 1.6 * k),
          dx: r.dx,
          dy: r.dy,
          alt: 0,
        };
      } else {
        // längs am Kai, eins hinter dem anderen
        const k = boat++;
        const end = route[route.length - 1]!;
        const prev = route[Math.max(0, route.length - 4)]!;
        const r = norm(end.x - prev.x, end.y - prev.y);
        p = { x: end.x - r.dx * k * 5, y: end.y - r.dy * k * 5, dx: r.dx, dy: r.dy, alt: 0 };
      }
    } else if (st.kind === "fahrt") {
      const toNd = st.trip.from === "juist";
      // Anteil der sichtbaren Strecke: hinein nach Norddeich bzw. hinaus
      const q = toNd ? (st.progress - ND_SHARE) / (1 - ND_SHARE) : 1 - st.progress / (1 - ND_SHARE);
      if (q >= 0 && q <= 1) {
        if (t.air) {
          const pt = along(air, q);
          const alt = q < 1 - ND_ROLL ? ND_ALT * Math.min(1, (1 - ND_ROLL - q) * 4) : 0;
          p = { ...pt, alt };
        } else {
          p = { ...along(route, q), alt: 0 };
        }
        if (!toNd) p = { ...p, dx: -p.dx, dy: -p.dy };
      }
    }
    if (!p) continue;
    const d = norm(p.dx, p.dy);
    out.push({
      uid: s.uid,
      name: t.name,
      x: p.x,
      y: p.y,
      dx: d.dx,
      dy: d.dy,
      length: len,
      ...(t.air ? { air: true, alt: p.alt } : {}),
      ...(t.cargo ? { cargo: true } : {}),
    });
  }
  return out;
}

export interface BoardRow {
  dep: number;
  time: string;
  name: string;
  air: boolean;
  seats: number;
  status: string;
}

const hhmm = (m: number) => {
  const t = ((Math.floor(m) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** Abfahrtstafel: die nächsten Abfahrten ab Norddeich und Ankünfte aus Juist */
export function board(
  fleet: Fleet,
  now: number,
  n = 6,
): { departures: BoardRow[]; arrivals: BoardRow[] } {
  const dep: BoardRow[] = [];
  const arr: BoardRow[] = [];
  for (const s of fleet.ships) {
    const t = shipType(s.type);
    const dur = tripMinutes(t);
    for (const trip of s.trips) {
      const row = (at: number, status: string): BoardRow => ({
        dep: at,
        time: hhmm(at),
        name: t.name,
        air: !!t.air,
        seats: t.pax,
        status,
      });
      if (trip.from === "norddeich" && trip.dep + dur > now) {
        const st = fleet.state(s, now);
        const status =
          trip.dep <= now
            ? t.air
              ? "fliegt gerade"
              : "fährt gerade"
            : st.kind === "norddeich"
              ? t.air
                ? "steht in Norddeich"
                : "liegt in Norddeich"
              : "pünktlich";
        dep.push(row(trip.dep, status));
      }
      if (trip.from === "juist" && trip.dep + dur > now) {
        arr.push(row(trip.dep + dur, trip.dep <= now ? "unterwegs" : "pünktlich"));
      }
    }
  }
  const by = (x: BoardRow, y: BoardRow) => x.dep - y.dep || x.name.localeCompare(y.name);
  return { departures: dep.sort(by).slice(0, n), arrivals: arr.sort(by).slice(0, n) };
}

/** Touristen-Kasten: wer wartet, wie viele heute noch mitkommen */
export function tourists(
  fleet: Fleet,
  now: number,
  waiting: { guests: number; locals: number; cancelled: number },
): { guests: number; locals: number; seats: number; cancelled: number; short: number } {
  const dayEnd = (Math.floor(now / MINUTES_PER_DAY) + 1) * MINUTES_PER_DAY;
  let seats = 0;
  for (const s of fleet.ships) {
    const t = shipType(s.type);
    for (const trip of s.trips)
      if (trip.from === "norddeich" && trip.dep >= now && trip.dep < dayEnd) seats += t.pax;
  }
  const all = waiting.guests + waiting.locals;
  return { ...waiting, seats, short: Math.max(0, all - seats) };
}

/** Güter-Kasten: Lager mit Reichweite und die nächsten Frachtfahrten ab Norddeich */
export function goodsBox(goods: Goods, fleet: Fleet, now: number, n = 3) {
  const next: { time: string; name: string; cargo: number }[] = [];
  const rows: { dep: number; t: ShipType; s: OwnedShip }[] = [];
  for (const s of fleet.ships) {
    const t = shipType(s.type);
    if (!t.cargo) continue;
    for (const trip of s.trips)
      if (trip.from === "norddeich" && trip.dep >= now) rows.push({ dep: trip.dep, t, s });
  }
  rows.sort((a, b) => a.dep - b.dep);
  for (const r of rows.slice(0, n))
    next.push({ time: hhmm(r.dep), name: r.t.name, cargo: r.t.cargo! });
  return {
    hall: goods.hasHall(),
    stock: goods.stock,
    days: goods.days(),
    demand: goods.demand(),
    waiting: goods.waiting,
    empty: goods.empty,
    next,
  };
}

/** Wartende als Figuren an der Wartehalle (zusammengefasst, höchstens 60) */
export function waitingFigures(map: NorddeichMap, count: number): P[] {
  const [wx, wy] = map.meta.pois.wartehalle;
  const n = Math.min(MAX_FIGURES, count);
  const out: P[] = [];
  for (let k = 0; k < n; k++) {
    // kleine Traube in Reihen
    const row = Math.floor(k / 8);
    const col = k % 8;
    out.push({ x: wx + 0.2 + col * 0.35 + (row % 2) * 0.17, y: wy + 0.6 + row * 0.35 });
  }
  return out;
}

/** Ankommende aus Juist gehen 20 Minuten lang vom Anleger zum Bahnhof bzw. Parkplatz */
export const WALK_OFF = 20;
export function arrivingFigures(
  map: NorddeichMap,
  fleet: Fleet,
  loads: ReadonlyMap<string, number>,
  now: number,
): P[] {
  const m = map.meta.pois;
  const from = { x: m.anleger[0], y: m.anleger[1] };
  const goals = [m.bahnhof, m.parkplatz ?? m.bahnhof].map(([x, y]) => ({ x, y }));
  const out: P[] = [];
  for (const s of fleet.ships) {
    const t = shipType(s.type);
    if (t.air) continue;
    const dur = tripMinutes(t);
    for (const trip of s.trips) {
      if (trip.from !== "juist") continue;
      const since = now - (trip.dep + dur);
      if (since < 0 || since > WALK_OFF) continue;
      const n = Math.min(20, loads.get(`${s.uid}:${trip.dep}`) ?? 0);
      for (let k = 0; k < n && out.length < MAX_FIGURES; k++) {
        const g = goals[k % 2]!;
        const f = Math.min(1, since / WALK_OFF + (k % 5) * 0.02);
        const side = ((k % 7) - 3) * 0.15;
        out.push({ x: from.x + (g.x - from.x) * f + side, y: from.y + (g.y - from.y) * f - side });
      }
    }
  }
  return out;
}
