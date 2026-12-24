/**
 * Wo sind die Schiffe auf der Karte? (Spec Töwerland, „Dritte Stufe“): Am Anleger liegen sie an
 * ihrem Liegeplatz; auf der Fahrt fahren sie die Fahrrinne entlang. Das Stück auf der Karte dauert
 * ein Drittel der Fahrzeit; in Norddeich sind sie nicht zu sehen.
 */
import type { Pier, Tile, World } from "./build.ts";
import { PIER_BERTHS } from "./build.ts";
import { routeToSea, type Channel } from "./channel.ts";
import type { Fleet } from "./fleet.ts";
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

  positions(fleet: Fleet, minute: number): ShipPos[] {
    const out: ShipPos[] = [];
    fleet.ships.forEach((s, k) => {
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
      });
    });
    return out;
  }
}
