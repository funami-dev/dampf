/**
 * Bauen: Wege und Häuser (Spec Töwerland, „Erste Baustufe: Wege und Häuser“).
 * Reine Logik ohne Grafik, damit sie in Unit-Tests prüfbar ist.
 */
import { FLAG_HAFEN, FLAG_RUHEZONE, Terrain, idx, inBounds, type IslandMap } from "./terrain.ts";

export const Path = { None: 0, Sand: 1, Pflaster: 2, Bohlen: 3 } as const;
export type PathCode = (typeof Path)[keyof typeof Path];

export type HouseKind = "wohnhaus" | "ferienhaus" | "hotel";
export type PierSize = "klein" | "mittel" | "gross";
export type PierTool = `anleger-${PierSize}`;
export type Tool = "sandweg" | "pflasterweg" | "bohlenweg" | HouseKind | PierTool | "abriss";

/** Liegeplätze je Anlegergröße (Spec: 1/2/4) */
export const PIER_BERTHS: Record<PierSize, number> = { klein: 1, mittel: 2, gross: 4 };
export const PIER_SIZES = Object.keys(PIER_BERTHS) as PierSize[];

export interface Pier {
  id: number;
  size: PierSize;
  x: number;
  y: number;
}

export const pierSizeOf = (tool: Tool): PierSize | null =>
  tool.startsWith("anleger-") ? (tool.slice(8) as PierSize) : null;

export const TOOL_PATH: Partial<Record<Tool, PathCode>> = {
  sandweg: Path.Sand,
  pflasterweg: Path.Pflaster,
  bohlenweg: Path.Bohlen,
};

export const HOUSE_ROOMS: Record<HouseKind, number> = { wohnhaus: 4, ferienhaus: 3, hotel: 10 };
/** vermietete Zimmer eines neuen Wohnhauses */
export const WOHNHAUS_RENTED = 1;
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
  | "leer"
  | "kein-hafen"
  | "anleger"
  | "kein-weg-anleger"
  | "liegeplaetze";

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
  "kein-hafen": "Anleger gehen nur ins Hafenbecken",
  anleger: "Hier ist schon ein Anleger",
  "kein-weg-anleger": "Kein Weg daneben – der Anleger braucht einen Weg an Land",
  liegeplaetze: "Dann gibt es zu wenig Liegeplätze für die Schiffe",
};

const LAND = new Set<number>([Terrain.Wiese, Terrain.Salzwiese, Terrain.Gebuesch, Terrain.Duene]);

export class World {
  readonly paths: Uint8Array;
  /** Haus-ID je Kachel (0 = frei) */
  readonly occ: Int32Array;
  readonly houses = new Map<number, House>();
  /** Anleger nach Kachel-Index */
  readonly piers = new Map<number, Pier>();
  /** so viele Liegeplätze brauchen die Schiffe mindestens (setzt die Flotte) */
  berthsNeeded = 0;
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
    const pier = this.pierAt(x, y);
    if (pier) {
      return this.berths() - PIER_BERTHS[pier.size] < this.berthsNeeded ? "liegeplaetze" : "ok";
    }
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
      // Wohnhaus: 1 Zimmer vermietet (Spec „Vierte Stufe“), sonst alle
      rented: kind === "wohnhaus" ? WOHNHAUS_RENTED : rooms,
    };
    this.houses.set(h.id, h);
    this.occ[idx(this.map, x, y)] = h.id;
    this.version++;
    return h;
  }

  pierAt(x: number, y: number): Pier | undefined {
    return inBounds(this.map, x, y) ? this.piers.get(idx(this.map, x, y)) : undefined;
  }

  berths(): number {
    let n = 0;
    for (const p of this.piers.values()) n += PIER_BERTHS[p.size];
    return n;
  }

  canPier(x: number, y: number): Reason {
    const m = this.map;
    if (!inBounds(m, x, y)) return "rand";
    if (!(m.flags[idx(m, x, y)]! & FLAG_HAFEN)) return "kein-hafen";
    if (this.pierAt(x, y)) return "anleger";
    if (!this.hasRoadAccess(x, y)) return "kein-weg-anleger";
    return "ok";
  }

  placePier(x: number, y: number, size: PierSize): Pier | null {
    if (this.canPier(x, y) !== "ok") return null;
    const p: Pier = { id: this.nextId++, size, x, y };
    this.piers.set(idx(this.map, x, y), p);
    this.version++;
    return p;
  }

  /** Reißt Anleger, Haus oder Weg ab. Was wurde entfernt? */
  demolish(x: number, y: number): "anleger" | "haus" | "weg" | null {
    if (!inBounds(this.map, x, y)) return null;
    const i = idx(this.map, x, y);
    const pier = this.piers.get(i);
    if (pier) {
      if (this.berths() - PIER_BERTHS[pier.size] < this.berthsNeeded) return null;
      this.piers.delete(i);
      this.version++;
      return "anleger";
    }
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
    if (pierSizeOf(tool)) return this.canPier(x, y);
    return this.canHouse(x, y);
  }

  /** Alles abräumen (neues Spiel, Laden) */
  clear() {
    this.paths.fill(0);
    this.occ.fill(0);
    this.houses.clear();
    this.piers.clear();
    this.nextId = 1;
    this.version++;
  }

  /** Anleger aus einem Spielstand übernehmen (nur im Hafenbecken) */
  restorePier(size: PierSize, x: number, y: number): boolean {
    const m = this.map;
    if (!inBounds(m, x, y) || !(m.flags[idx(m, x, y)]! & FLAG_HAFEN) || this.pierAt(x, y)) {
      return false;
    }
    this.piers.set(idx(m, x, y), { id: this.nextId++, size, x, y });
    this.version++;
    return true;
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
