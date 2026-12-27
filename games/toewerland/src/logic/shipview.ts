/**
 * Wo sind die Schiffe auf der Karte? (Spec Töwerland, „Dritte Stufe“): Am Anleger liegen sie an
 * ihrem Liegeplatz; auf der Fahrt fahren sie die Fahrrinne entlang. Das Stück auf der Karte dauert
 * ein Drittel der Fahrzeit; in Norddeich sind sie nicht zu sehen.
 */
import type { House, Pier, Tile, World } from "./build.ts";
import { PIER_BERTHS, sizeOf } from "./build.ts";
import { routeToSea, type Channel } from "./channel.ts";
import type { Fleet, OwnedShip } from "./fleet.ts";
import { shipType } from "./ships.ts";

export const MAP_SHARE = 1 / 3;
const TILE_M = 15;

export interface ShipPos {
  uid: number;
  name: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  length: number;
  /** Flugzeug (Stufe 0.18) */
  air?: boolean;
  /** Flughöhe in Bildpunkten (0 = am Boden) */
  alt?: number;
  /** Frachtschiff mit Kisten an Deck (Stufe 0.19) */
  cargo?: boolean;
}

/** Anteil des Flugs auf der Karte, der auf das Rollen auf der Landebahn fällt */
export const ROLL_SHARE = 0.25;
export const CRUISE_ALT = 140;

/** Landebahn des Flugplatzes: Anfang (am Gebäude) und Ende als Mittellinie in Kacheln */
export function runway(a: House): {
  start: { x: number; y: number };
  end: { x: number; y: number };
} {
  const [w, d] = sizeOf("flugplatz", a.rot);
  if (w >= d) {
    const y = a.y - (d - 1) / 2;
    return { start: { x: a.x - 1, y }, end: { x: a.x - w + 1, y } };
  }
  const x = a.x - (w - 1) / 2;
  return { start: { x, y: a.y - 1 }, end: { x, y: a.y - d + 1 } };
}

/** Punkt auf einer Route bei Anteil f (0 = Anfang, 1 = Ende) */
function along(route: Tile[], f: number): { x: number; y: number; dx: number; dy: number } {
  if (route.length === 1) return { ...route[0]!, dx: 0, dy: 1 };
  const pos = Math.min(Math.max(f, 0), 1) * (route.length - 1);
  const i = Math.min(Math.floor(pos), route.length - 2);
  const a = route[i]!;
  const b = route[i + 1]!;
  const t = pos - i;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
}

/** Liegeplätze der Reihe nach verteilt: Schiff k → Anleger und Platz */
export function berthOf(world: World, k: number): { pier: Pier; slot: number } | null {
  let n = k;
  const piers = [...world.piers.values()].sort((a, b) => a.id - b.id);
  for (const p of piers) {
    const b = PIER_BERTHS[p.size];
    if (n < b) return { pier: p, slot: n };
    n -= b;
  }
  return null;
}

/** Wo steigen Fahrgäste eines Schiffs bzw. Flugzeugs auf Juist aus? (Anleger oder Flugplatz) */
export function arrivalTile(world: World, fleet: Fleet, uid: number): Tile | null {
  const s = fleet.get(uid);
  if (!s) return null;
  if (fleet.isPlane(s)) {
    const a = world.airfield();
    return a ? { x: a.x, y: a.y } : null;
  }
  const b = berthOf(world, fleet.berthIndex(s));
  return b ? { x: b.pier.x, y: b.pier.y } : null;
}

export class ShipPlacer {
  private routes = new Map<number, Tile[]>();
  private version = -1;

  constructor(
    private world: World,
    private channel: Channel,
  ) {}

  private route(p: Pier): Tile[] {
    if (this.version !== this.world.version) {
      this.routes.clear();
      this.version = this.world.version;
    }
    let r = this.routes.get(p.id);
    if (!r) {
      r = routeToSea(this.world.map, this.channel, p);
      this.routes.set(p.id, r);
    }
    return r;
  }

  /** Flugzeuge: am Flugplatz abgestellt, beim Start über die Landebahn und zum Kartenrand */
  private plane(fleet: Fleet, s: OwnedShip, minute: number): ShipPos | null {
    const a = this.world.airfield();
    if (!a) return null;
    const t = shipType(s.type);
    const rw = runway(a);
    const ax = rw.end.x - rw.start.x;
    const ay = rw.end.y - rw.start.y;
    const alen = Math.hypot(ax, ay) || 1;
    const dir = { x: ax / alen, y: ay / alen };
    // Ziel am Kartenrand Richtung Norddeich (Südosten)
    const m = this.world.map;
    const edge = { x: Math.min(m.w - 1, rw.end.x + (m.h - rw.end.y) * 0.6), y: m.h - 1 };
    const st = fleet.state(s, minute);
    const k = fleet.planes().indexOf(s);
    let p: { x: number; y: number; dx: number; dy: number; alt: number } | null = null;
    if (st.kind === "juist") {
      // Abstellplätze nebeneinander am Anfang der Landebahn
      p = {
        x: rw.start.x + dir.x * (1.6 * k),
        y: rw.start.y + dir.y * (1.6 * k),
        dx: -dir.y,
        dy: dir.x,
        alt: 0,
      };
    } else if (st.kind === "fahrt") {
      const out = st.trip.from === "juist";
      const f = (out ? st.progress : 1 - st.progress) / MAP_SHARE;
      if (f <= 1) {
        if (f < ROLL_SHARE) {
          const q = f / ROLL_SHARE;
          p = {
            x: rw.start.x + ax * q,
            y: rw.start.y + ay * q,
            dx: dir.x,
            dy: dir.y,
            alt: 0,
          };
        } else {
          const q = (f - ROLL_SHARE) / (1 - ROLL_SHARE);
          const ex = edge.x - rw.end.x;
          const ey = edge.y - rw.end.y;
          p = {
            x: rw.end.x + ex * q,
            y: rw.end.y + ey * q,
            dx: ex,
            dy: ey,
            alt: CRUISE_ALT * Math.min(1, q * 4),
          };
        }
        if (!out) p = { ...p, dx: -p.dx, dy: -p.dy };
      }
    }
    if (!p) return null;
    const len = Math.hypot(p.dx, p.dy) || 1;
    return {
      uid: s.uid,
      name: t.name,
      x: p.x,
      y: p.y,
      dx: p.dx / len,
      dy: p.dy / len,
      length: Math.max(1, t.length / TILE_M),
      air: true,
      alt: p.alt,
    };
  }

  positions(fleet: Fleet, minute: number): ShipPos[] {
    const out: ShipPos[] = [];
    for (const s of fleet.planes()) {
      const p = this.plane(fleet, s, minute);
      if (p) out.push(p);
    }
    fleet.boats().forEach((s, k) => {
      const place = berthOf(this.world, k);
      if (!place) return;
      const t = shipType(s.type);
      const route = this.route(place.pier);
      const length = Math.max(1, t.length / TILE_M);
      const st = fleet.state(s, minute);
      let p: { x: number; y: number; dx: number; dy: number } | null = null;
      if (st.kind === "juist") {
        const dir = along(route, 0);
        // Liegeplätze nebeneinander, quer zur Fahrrinne
        const side = (place.slot - 0.5 * (PIER_BERTHS[place.pier.size] - 1)) * 0.7;
        p = {
          x: place.pier.x - dir.dy * side,
          y: place.pier.y + dir.dx * side,
          dx: dir.dx,
          dy: dir.dy,
        };
      } else if (st.kind === "fahrt") {
        const f = st.progress / MAP_SHARE;
        if (st.trip.from === "juist" && f <= 1) p = along(route, f);
        const back = (1 - st.progress) / MAP_SHARE;
        if (st.trip.from === "norddeich" && back <= 1) {
          const q = along(route, back);
          p = { ...q, dx: -q.dx, dy: -q.dy };
        }
      }
      if (!p) return;
      const len = Math.hypot(p.dx, p.dy) || 1;
      out.push({
        uid: s.uid,
        name: t.name,
        x: p.x,
        y: p.y,
        dx: p.dx / len,
        dy: p.dy / len,
        length,
        ...(t.cargo ? { cargo: true } : {}),
      });
    });
    return out;
  }
}
