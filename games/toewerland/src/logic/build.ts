/**
 * Bauen: Wege und Häuser (Spec Töwerland, „Erste Baustufe: Wege und Häuser“).
 * Reine Logik ohne Grafik, damit sie in Unit-Tests prüfbar ist.
 */
import { FLAG_RUHEZONE, Terrain, idx, inBounds, type IslandMap } from "./terrain.ts";

export const Path = { None: 0, Sand: 1, Pflaster: 2, Bohlen: 3 } as const;
export type PathCode = (typeof Path)[keyof typeof Path];

export type HouseKind = "wohnhaus" | "ferienhaus" | "hotel";
export type Tool = "sandweg" | "pflasterweg" | "bohlenweg" | HouseKind | "abriss";

export const TOOL_PATH: Partial<Record<Tool, PathCode>> = {
  sandweg: Path.Sand,
  pflasterweg: Path.Pflaster,
  bohlenweg: Path.Bohlen,
};

export const HOUSE_ROOMS: Record<HouseKind, number> = { wohnhaus: 4, ferienhaus: 3, hotel: 10 };
export const HOUSE_KINDS = Object.keys(HOUSE_ROOMS) as HouseKind[];

export interface House {
  id: number;
  kind: HouseKind;
  x: number;
  y: number;
  rooms: number;
  /** an Gäste vermietete Zimmer (Wohnhaus; Ferienhaus: alle) */
  rented: number;
}

/** Warum etwas nicht geht – als kurzer Hinweis für Kinder lesbar. */
export type Reason =
  | "ok"
  | "rand"
  | "ruhezone"
  | "wasser"
  | "strand"
  | "haus"
  | "weg"
  | "kein-weg"
  | "gleich"
  | "leer";

export const REASON_TEXT: Record<Reason, string> = {
  ok: "",
  rand: "Hier ist die Karte zu Ende",
  ruhezone: "Ruhezone im Nationalpark – hier wird nicht gebaut",
  wasser: "Hier ist Wasser oder Watt",
  strand: "Auf den Strand kommen nur Strandbauten",
  haus: "Hier steht schon ein Haus",
  weg: "Hier liegt ein Weg",
  "kein-weg": "Kein Weg daneben – Häuser brauchen einen Weg",
  gleich: "Hier liegt schon dieser Weg",
  leer: "Hier gibt es nichts abzureißen",
};

const LAND = new Set<number>([Terrain.Wiese, Terrain.Salzwiese, Terrain.Gebuesch, Terrain.Duene]);

export class World {
  readonly paths: Uint8Array;
  /** Haus-ID je Kachel (0 = frei) */
  readonly occ: Int32Array;
  readonly houses = new Map<number, House>();
  private nextId = 1;
  /** zählt jede Änderung hoch (zum Neuzeichnen) */
  version = 0;

  constructor(readonly map: IslandMap) {
    this.paths = new Uint8Array(map.w * map.h);
    this.occ = new Int32Array(map.w * map.h);
  }

  pathAt(x: number, y: number): PathCode {
    return inBounds(this.map, x, y) ? (this.paths[idx(this.map, x, y)]! as PathCode) : Path.None;
  }

  houseAt(x: number, y: number): House | undefined {
    if (!inBounds(this.map, x, y)) return undefined;
    const id = this.occ[idx(this.map, x, y)]!;
    return id ? this.houses.get(id) : undefined;
  }

  /** Gelände-Prüfung, gemeinsam für Wege und Häuser */
  private ground(x: number, y: number): Reason {
    const m = this.map;
    if (!inBounds(m, x, y)) return "rand";
    const i = idx(m, x, y);
    if (m.flags[i]! & FLAG_RUHEZONE) return "ruhezone";
    const t = m.terrain[i]!;
    if (t === Terrain.Strand) return "strand";
    if (!LAND.has(t)) return "wasser";
    if (this.occ[i]) return "haus";
    return "ok";
  }

  canPath(x: number, y: number, kind: PathCode): Reason {
    const g = this.ground(x, y);
    if (g !== "ok") return g;
    if (this.pathAt(x, y) === kind) return "gleich";
    return "ok";
  }

  hasRoadAccess(x: number, y: number): boolean {
    return (
      this.pathAt(x + 1, y) !== Path.None ||
      this.pathAt(x - 1, y) !== Path.None ||
      this.pathAt(x, y + 1) !== Path.None ||
      this.pathAt(x, y - 1) !== Path.None
    );
  }

  canHouse(x: number, y: number): Reason {
    const g = this.ground(x, y);
    if (g !== "ok") return g;
    if (this.pathAt(x, y) !== Path.None) return "weg";
    if (!this.hasRoadAccess(x, y)) return "kein-weg";
    return "ok";
  }

  canDemolish(x: number, y: number): Reason {
    if (!inBounds(this.map, x, y)) return "rand";
    if (this.houseAt(x, y) || this.pathAt(x, y) !== Path.None) return "ok";
    return "leer";
  }

  /** Legt einen Weg; true, wenn sich etwas geändert hat */
  placePath(x: number, y: number, kind: PathCode): boolean {
    if (this.canPath(x, y, kind) !== "ok") return false;
    this.paths[idx(this.map, x, y)] = kind;
    this.version++;
    return true;
  }

  /** Legt Wege auf alle erlaubten Kacheln der Linie; Anzahl gelegter Kacheln */
  placePathLine(a: Tile, b: Tile, kind: PathCode): number {
    let n = 0;
    for (const t of pathLine(a, b)) if (this.placePath(t.x, t.y, kind)) n++;
    return n;
  }

  placeHouse(x: number, y: number, kind: HouseKind): House | null {
    if (this.canHouse(x, y) !== "ok") return null;
    const rooms = HOUSE_ROOMS[kind];
    const h: House = {
      id: this.nextId++,
      kind,
      x,
      y,
      rooms,
      rented: kind === "wohnhaus" ? 0 : rooms,
    };
    this.houses.set(h.id, h);
    this.occ[idx(this.map, x, y)] = h.id;
    this.version++;
    return h;
  }

  /** Reißt das Haus ab, sonst den Weg. Was wurde entfernt? */
  demolish(x: number, y: number): "haus" | "weg" | null {
    if (!inBounds(this.map, x, y)) return null;
    const i = idx(this.map, x, y);
    const h = this.houseAt(x, y);
    if (h) {
      this.houses.delete(h.id);
      this.occ[i] = 0;
      this.version++;
      return "haus";
    }
    if (this.paths[i]) {
      this.paths[i] = Path.None;
      this.version++;
      return "weg";
    }
    return null;
  }

  /** Prüft ein Werkzeug auf einer Kachel */
  check(tool: Tool, x: number, y: number): Reason {
    const p = TOOL_PATH[tool];
    if (p !== undefined) return this.canPath(x, y, p);
    if (tool === "abriss") return this.canDemolish(x, y);
    return this.canHouse(x, y);
  }

  /** Alles abräumen (neues Spiel, Laden) */
  clear() {
    this.paths.fill(0);
    this.occ.fill(0);
    this.houses.clear();
    this.nextId = 1;
    this.version++;
  }

  /** Haus aus einem Spielstand übernehmen (ohne Weg-Prüfung, aber nur auf freiem Land) */
  restoreHouse(h: Omit<House, "id">): boolean {
    const m = this.map;
    if (!inBounds(m, h.x, h.y) || this.occ[idx(m, h.x, h.y)]) return false;
    const house: House = { ...h, id: this.nextId++ };
    this.houses.set(house.id, house);
    this.occ[idx(m, h.x, h.y)] = house.id;
    this.version++;
    return true;
  }

  countPaths(): number {
    let n = 0;
    for (const p of this.paths) if (p) n++;
    return n;
  }
}

export interface Tile {
  x: number;
  y: number;
}

/** Kacheln einer L-förmigen Linie: erst entlang x (längs der Insel), dann entlang y. */
export function pathLine(a: Tile, b: Tile): Tile[] {
  const out: Tile[] = [];
  const sx = Math.sign(b.x - a.x);
  const sy = Math.sign(b.y - a.y);
  let x = a.x;
  out.push({ x, y: a.y });
  while (x !== b.x) {
    x += sx;
    out.push({ x, y: a.y });
  }
  let y = a.y;
  while (y !== b.y) {
    y += sy;
    out.push({ x: b.x, y });
  }
  return out;
}

/**
 * Sucht ein freies Rechteck (w × h Kacheln) Wiese außerhalb der Ruhezonen, möglichst nah an einem
 * Punkt (für Tests und Test-Hilfen).
 */
export function findFreeLand(world: World, w: number, h: number, near: Tile): Tile | null {
  const m = world.map;
  const free = (x: number, y: number) =>
    inBounds(m, x, y) &&
    m.terrain[idx(m, x, y)] === Terrain.Wiese &&
    world.check("sandweg", x, y) === "ok";
  for (let r = 0; r < 300; r++) {
    for (let y = near.y - r; y <= near.y + r; y++) {
      for (let x = near.x - r; x <= near.x + r; x++) {
        if (Math.max(Math.abs(x - near.x), Math.abs(y - near.y)) !== r) continue;
        let ok = true;
        for (let dy = 0; dy < h && ok; dy++)
          for (let dx = 0; dx < w && ok; dx++) ok = free(x + dx, y + dy);
        if (ok) return { x, y };
      }
    }
  }
  return null;
}
