/**
 * Bauen: Wege und Häuser (Spec Töwerland, „Erste Baustufe: Wege und Häuser“).
 * Reine Logik ohne Grafik, damit sie in Unit-Tests prüfbar ist.
 */
import { FLAG_HAFEN, FLAG_RUHEZONE, Terrain, idx, inBounds, type IslandMap } from "./terrain.ts";

export const Path = { None: 0, Sand: 1, Pflaster: 2, Bohlen: 3 } as const;
export type PathCode = (typeof Path)[keyof typeof Path];

export type HouseKind =
  "wohnhaus" | "ferienhaus" | "hotel" | "fahrradverleih" | ShopKind | LandmarkKind;
/** Läden (Stufe 0.17) */
export type ShopKind = "spielzeugladen" | "blumenladen" | "restaurant" | "apotheke";
/** Wahrzeichen: je genau einmal baubar */
export type LandmarkKind = "leuchtturm" | "kurhaus" | "flugplatz" | "gueterhalle";
export const SHOP_KINDS: ShopKind[] = ["spielzeugladen", "blumenladen", "restaurant", "apotheke"];
export const LANDMARK_KINDS: LandmarkKind[] = ["leuchtturm", "kurhaus", "flugplatz", "gueterhalle"];
export const isShop = (k: HouseKind): k is ShopKind => (SHOP_KINDS as string[]).includes(k);
export const isLandmark = (k: HouseKind): k is LandmarkKind =>
  (LANDMARK_KINDS as string[]).includes(k);
/** Fläche in Kacheln [breit (x), tief (y)]; sonst 1 × 1 */
export const HOUSE_SIZE: Partial<Record<HouseKind, [number, number]>> = {
  kurhaus: [3, 2],
  flugplatz: [16, 2],
  gueterhalle: [2, 2],
};
/** gedreht (Stufe 0.18, nur der Flugplatz): Breite und Tiefe getauscht */
export const sizeOf = (k: HouseKind, rot = false): [number, number] => {
  const [w, d] = HOUSE_SIZE[k] ?? [1, 1];
  return rot ? [d, w] : [w, d];
};
/** Bauten, die man drehen kann (Taste R) */
export const ROTATABLE: HouseKind[] = ["flugplatz"];
/** Flugplatz (Stufe 0.18): nur auf Wiese oder Salzwiese, höchstens so viele Flugzeuge */
export const AIRFIELD_STANDS = 3;
/** so nah (Kacheln) muss die Güterhalle am Anleger stehen (Stufe 0.19) */
export const HALL_RANGE = 10;
/** so nah (Kacheln) muss das Kurhaus am Strand stehen */
export const KURHAUS_BEACH = 3;
export type PierSize = "klein" | "mittel" | "gross";
export type PierTool = `anleger-${PierSize}`;
export type BeachTool = "uebergang" | "strandabschnitt" | "korbverleih" | "badeaufsicht";
export type Tool =
  "sandweg" | "pflasterweg" | "bohlenweg" | HouseKind | PierTool | BeachTool | "abriss";

/** Kacheln je Strandabschnitt und Gäste, die höchstens darauf passen */
export const SECTION_TILES = 10;
export const SECTION_CAPACITY = 100;
/** Betten je Zimmer */
export const BEDS_PER_ROOM = 2;

export interface Crossing {
  id: number;
  x: number;
  y: number;
}

/** Strandabschnitt mit seinen Kacheln und (je einmal) Verleih und Aufsicht */
export interface Section {
  id: number;
  tiles: Tile[];
  rental: Tile | null;
  guard: Tile | null;
}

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

export const HOUSE_ROOMS: Record<HouseKind, number> = {
  wohnhaus: 4,
  ferienhaus: 3,
  hotel: 10,
  fahrradverleih: 0,
  spielzeugladen: 0,
  blumenladen: 0,
  restaurant: 0,
  apotheke: 0,
  leuchtturm: 0,
  kurhaus: 50,
  flugplatz: 0,
  gueterhalle: 0,
};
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
  /** gedreht (nur Flugplatz): Landebahn quer statt längs */
  rot?: boolean;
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
  | "liegeplaetze"
  | "steg"
  | "kein-strand"
  | "kein-weg-steg"
  | "zu-klein"
  | "kein-uebergang"
  | "kein-abschnitt"
  | "schon-da"
  | "ausstattung"
  | "nur-strand"
  | "steht-schon"
  | "kein-strand-nah"
  | "nur-wiese"
  | "flugzeuge"
  | "kein-anleger";

export const REASON_TEXT: Record<Reason, string> = {
  ok: "",
  "kein-anleger": "Die Güterhalle muss nah am Anleger stehen (höchstens 10 Kacheln)",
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
  steg: "Hier ist ein Strandübergang",
  "kein-strand": "Ein Strandübergang gehört direkt an den Strand",
  "kein-weg-steg": "Kein Weg daneben – der Übergang braucht einen Weg",
  "zu-klein": "Hier ist zu wenig freier Strand (10 Kacheln)",
  "kein-uebergang": "Kein Strandübergang daneben",
  "kein-abschnitt": "Das geht nur auf einem Strandabschnitt",
  "schon-da": "Den gibt es auf diesem Abschnitt schon",
  ausstattung: "Erst Strandkorbverleih und Badeaufsicht abreißen",
  "nur-strand": "Ein Strandabschnitt gehört auf den Strand",
  "steht-schon": "Steht schon – das gibt es nur einmal",
  "kein-strand-nah": "Das Kurhaus gehört nahe an den Strand (höchstens 3 Kacheln)",
  "nur-wiese": "Der Flugplatz braucht Wiese oder Salzwiese",
  flugzeuge: "Erst die Flugzeuge abgeben",
};

const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

const LAND = new Set<number>([Terrain.Wiese, Terrain.Salzwiese, Terrain.Gebuesch, Terrain.Duene]);
const AIRFIELD_GROUND = new Set<number>([Terrain.Wiese, Terrain.Salzwiese]);

export class World {
  readonly paths: Uint8Array;
  /** Haus-ID je Kachel (0 = frei) */
  readonly occ: Int32Array;
  readonly houses = new Map<number, House>();
  /** Anleger nach Kachel-Index */
  readonly piers = new Map<number, Pier>();
  /** Strandübergänge nach Kachel-Index */
  readonly crossings = new Map<number, Crossing>();
  readonly sections = new Map<number, Section>();
  /** Abschnitt-ID je Kachel (0 = keiner) */
  readonly sectionOf: Int32Array;
  /** so viele Liegeplätze brauchen die Schiffe mindestens (setzt die Flotte) */
  berthsNeeded = 0;
  /** so viele Flugzeuge hat die Flotte (Flugplatz lässt sich dann nicht abreißen) */
  planesNeeded = 0;
  private nextId = 1;
  /** zählt jede Änderung hoch (zum Neuzeichnen) */
  version = 0;

  constructor(readonly map: IslandMap) {
    this.paths = new Uint8Array(map.w * map.h);
    this.occ = new Int32Array(map.w * map.h);
    this.sectionOf = new Int32Array(map.w * map.h);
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
    if (this.crossings.has(i)) return "steg";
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

  /** Haus an (x, y): bei großen Häusern ist (x, y) die vordere Ecke mit dem Eingang am Weg */
  canHouse(x: number, y: number, kind: HouseKind = "wohnhaus", rot = false): Reason {
    if (isLandmark(kind) && [...this.houses.values()].some((h) => h.kind === kind))
      return "steht-schon";
    for (const t of this.footprint(x, y, kind, rot)) {
      const g = this.ground(t.x, t.y);
      if (g !== "ok") return g;
      if (this.pathAt(t.x, t.y) !== Path.None) return "weg";
      if (kind === "flugplatz" && !AIRFIELD_GROUND.has(this.map.terrain[idx(this.map, t.x, t.y)]!))
        return "nur-wiese";
    }
    if (kind === "gueterhalle") {
      // Stufe 0.19: nah am Anleger (höchstens HALL_RANGE Kacheln)
      const near = [...this.piers.values()].some((p) =>
        this.footprint(x, y, kind).some(
          (t) => Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)) <= HALL_RANGE,
        ),
      );
      if (!near) return "kein-anleger";
    }
    if (!this.hasRoadAccess(x, y)) return "kein-weg";
    if (kind === "kurhaus" && !this.nearBeach(x, y, kind)) return "kein-strand-nah";
    return "ok";
  }

  /** Kacheln eines Hauses: von (x, y) nach hinten (−x, −y) */
  footprint(x: number, y: number, kind: HouseKind, rot = false): Tile[] {
    const [w, d] = sizeOf(kind, rot);
    const out: Tile[] = [];
    for (let dy = 0; dy < d; dy++)
      for (let dx = 0; dx < w; dx++) out.push({ x: x - dx, y: y - dy });
    return out;
  }

  private nearBeach(x: number, y: number, kind: HouseKind): boolean {
    const m = this.map;
    for (const t of this.footprint(x, y, kind)) {
      for (let dy = -KURHAUS_BEACH; dy <= KURHAUS_BEACH; dy++) {
        for (let dx = -KURHAUS_BEACH; dx <= KURHAUS_BEACH; dx++) {
          const [a, b] = [t.x + dx, t.y + dy];
          if (inBounds(m, a, b) && m.terrain[idx(m, a, b)] === Terrain.Strand) return true;
        }
      }
    }
    return false;
  }

  canDemolish(x: number, y: number): Reason {
    if (!inBounds(this.map, x, y)) return "rand";
    const pier = this.pierAt(x, y);
    if (pier) {
      return this.berths() - PIER_BERTHS[pier.size] < this.berthsNeeded ? "liegeplaetze" : "ok";
    }
    const sec = this.sectionAt(x, y);
    if (sec) {
      if (isAt(sec.rental, x, y) || isAt(sec.guard, x, y)) return "ok";
      return sec.rental || sec.guard ? "ausstattung" : "ok";
    }
    const h = this.houseAt(x, y);
    if (h?.kind === "flugplatz" && this.planesNeeded > 0) return "flugzeuge";
    if (h || this.pathAt(x, y) !== Path.None) return "ok";
    if (this.crossingAt(x, y)) return "ok";
    return "leer";
  }

  crossingAt(x: number, y: number): Crossing | undefined {
    return inBounds(this.map, x, y) ? this.crossings.get(idx(this.map, x, y)) : undefined;
  }

  sectionAt(x: number, y: number): Section | undefined {
    if (!inBounds(this.map, x, y)) return undefined;
    const id = this.sectionOf[idx(this.map, x, y)]!;
    return id ? this.sections.get(id) : undefined;
  }

  private isBeach(x: number, y: number): boolean {
    const m = this.map;
    if (!inBounds(m, x, y)) return false;
    const i = idx(m, x, y);
    return m.terrain[i] === Terrain.Strand && !(m.flags[i]! & FLAG_RUHEZONE);
  }

  canCrossing(x: number, y: number): Reason {
    const g = this.ground(x, y);
    if (g !== "ok") return g;
    if (this.pathAt(x, y) !== Path.None) return "weg";
    const m = this.map;
    if (
      !N4.some(
        ([dx, dy]) =>
          inBounds(m, x + dx, y + dy) && m.terrain[idx(m, x + dx, y + dy)] === Terrain.Strand,
      )
    )
      return "kein-strand";
    if (!this.hasRoadAccess(x, y)) return "kein-weg-steg";
    return "ok";
  }

  placeCrossing(x: number, y: number): Crossing | null {
    if (this.canCrossing(x, y) !== "ok") return null;
    const c: Crossing = { id: this.nextId++, x, y };
    this.crossings.set(idx(this.map, x, y), c);
    this.version++;
    return c;
  }

  /** Die 10 Kacheln eines neuen Abschnitts ab (x, y) oder null, wenn es zu wenige sind */
  sectionTiles(x: number, y: number): Tile[] | null {
    const m = this.map;
    if (!this.isBeach(x, y) || this.sectionOf[idx(m, x, y)]) return null;
    const out: Tile[] = [{ x, y }];
    const seen = new Set([idx(m, x, y)]);
    for (let q = 0; q < out.length && out.length < SECTION_TILES; q++) {
      const t = out[q]!;
      for (const [dx, dy] of N4) {
        const nx = t.x + dx;
        const ny = t.y + dy;
        if (!this.isBeach(nx, ny)) continue;
        const j = idx(m, nx, ny);
        if (seen.has(j) || this.sectionOf[j]) continue;
        seen.add(j);
        out.push({ x: nx, y: ny });
        if (out.length === SECTION_TILES) break;
      }
    }
    return out.length === SECTION_TILES ? out : null;
  }

  /** Strandübergang neben einer der Kacheln (oder null) */
  crossingNear(tiles: Tile[]): Crossing | null {
    for (const t of tiles) {
      for (const [dx, dy] of N4) {
        const c = this.crossingAt(t.x + dx, t.y + dy);
        if (c) return c;
      }
    }
    return null;
  }

  canSection(x: number, y: number): Reason {
    const m = this.map;
    if (!inBounds(m, x, y)) return "rand";
    const i = idx(m, x, y);
    if (m.terrain[i] !== Terrain.Strand) return "nur-strand";
    if (m.flags[i]! & FLAG_RUHEZONE) return "ruhezone";
    if (this.sectionOf[i]) return "schon-da";
    const tiles = this.sectionTiles(x, y);
    if (!tiles) return "zu-klein";
    if (!this.crossingNear(tiles)) return "kein-uebergang";
    return "ok";
  }

  placeSection(x: number, y: number): Section | null {
    if (this.canSection(x, y) !== "ok") return null;
    return this.addSection(this.sectionTiles(x, y)!, null, null);
  }

  private addSection(tiles: Tile[], rental: Tile | null, guard: Tile | null): Section {
    const sec: Section = { id: this.nextId++, tiles, rental, guard };
    this.sections.set(sec.id, sec);
    for (const t of tiles) this.sectionOf[idx(this.map, t.x, t.y)] = sec.id;
    this.version++;
    return sec;
  }

  /** Verleih oder Aufsicht auf einer Abschnitt-Kachel */
  canEquip(x: number, y: number, what: "rental" | "guard"): Reason {
    const sec = this.sectionAt(x, y);
    if (!sec) return "kein-abschnitt";
    if (sec[what]) return "schon-da";
    const other = what === "rental" ? sec.guard : sec.rental;
    if (isAt(other, x, y)) return "schon-da";
    return "ok";
  }

  equip(x: number, y: number, what: "rental" | "guard"): boolean {
    if (this.canEquip(x, y, what) !== "ok") return false;
    this.sectionAt(x, y)![what] = { x, y };
    this.version++;
    return true;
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

  placeHouse(x: number, y: number, kind: HouseKind, rot = false): House | null {
    if (this.canHouse(x, y, kind, rot) !== "ok") return null;
    const rooms = HOUSE_ROOMS[kind];
    const h: House = {
      id: this.nextId++,
      kind,
      x,
      y,
      rooms,
      // Wohnhaus: 1 Zimmer vermietet (Spec „Vierte Stufe“), sonst alle
      rented: kind === "wohnhaus" ? WOHNHAUS_RENTED : rooms,
      ...(rot ? { rot: true } : {}),
    };
    this.houses.set(h.id, h);
    for (const t of this.footprint(x, y, kind, rot)) this.occ[idx(this.map, t.x, t.y)] = h.id;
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
  demolish(
    x: number,
    y: number,
  ): "anleger" | "haus" | "weg" | "verleih" | "aufsicht" | "abschnitt" | "uebergang" | null {
    if (!inBounds(this.map, x, y)) return null;
    const i = idx(this.map, x, y);
    const pier = this.piers.get(i);
    if (pier) {
      if (this.berths() - PIER_BERTHS[pier.size] < this.berthsNeeded) return null;
      this.piers.delete(i);
      this.version++;
      return "anleger";
    }
    const sec = this.sectionAt(x, y);
    if (sec) {
      if (isAt(sec.rental, x, y)) {
        sec.rental = null;
        this.version++;
        return "verleih";
      }
      if (isAt(sec.guard, x, y)) {
        sec.guard = null;
        this.version++;
        return "aufsicht";
      }
      if (sec.rental || sec.guard) return null;
      for (const t of sec.tiles) this.sectionOf[idx(this.map, t.x, t.y)] = 0;
      this.sections.delete(sec.id);
      this.version++;
      return "abschnitt";
    }
    if (this.crossings.has(i)) {
      this.crossings.delete(i);
      this.version++;
      return "uebergang";
    }
    const h = this.houseAt(x, y);
    if (h) {
      if (h.kind === "flugplatz" && this.planesNeeded > 0) return null;
      this.houses.delete(h.id);
      for (const t of this.footprint(h.x, h.y, h.kind, h.rot))
        this.occ[idx(this.map, t.x, t.y)] = 0;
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
  check(tool: Tool, x: number, y: number, rot = false): Reason {
    const p = TOOL_PATH[tool];
    if (p !== undefined) return this.canPath(x, y, p);
    if (tool === "abriss") return this.canDemolish(x, y);
    if (pierSizeOf(tool)) return this.canPier(x, y);
    if (tool === "uebergang") return this.canCrossing(x, y);
    if (tool === "strandabschnitt") return this.canSection(x, y);
    if (tool === "korbverleih") return this.canEquip(x, y, "rental");
    if (tool === "badeaufsicht") return this.canEquip(x, y, "guard");
    return this.canHouse(x, y, tool as HouseKind, rot);
  }

  /** Der Flugplatz, falls gebaut */
  airfield(): House | undefined {
    for (const h of this.houses.values()) if (h.kind === "flugplatz") return h;
    return undefined;
  }

  /** Alles abräumen (neues Spiel, Laden) */
  clear() {
    this.paths.fill(0);
    this.occ.fill(0);
    this.houses.clear();
    this.piers.clear();
    this.crossings.clear();
    this.sections.clear();
    this.sectionOf.fill(0);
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
    const tiles = this.footprint(h.x, h.y, h.kind, h.rot);
    if (tiles.some((t) => !inBounds(m, t.x, t.y) || this.occ[idx(m, t.x, t.y)])) return false;
    if (isLandmark(h.kind) && [...this.houses.values()].some((o) => o.kind === h.kind))
      return false;
    const house: House = { ...h, id: this.nextId++ };
    this.houses.set(house.id, house);
    for (const t of tiles) this.occ[idx(m, t.x, t.y)] = house.id;
    this.version++;
    return true;
  }

  /** Strandübergang aus einem Spielstand (ohne Weg-Prüfung) */
  restoreCrossing(x: number, y: number): boolean {
    if (this.ground(x, y) !== "ok") return false;
    this.crossings.set(idx(this.map, x, y), { id: this.nextId++, x, y });
    this.version++;
    return true;
  }

  /** Strandabschnitt aus einem Spielstand (nur freie Strandkacheln) */
  restoreSection(tiles: Tile[], rental: Tile | null, guard: Tile | null): boolean {
    if (tiles.length !== SECTION_TILES) return false;
    for (const t of tiles) {
      if (!this.isBeach(t.x, t.y) || this.sectionOf[idx(this.map, t.x, t.y)]) return false;
    }
    const on = (p: Tile | null) => (p && tiles.some((t) => isAt(p, t.x, t.y)) ? p : null);
    this.addSection(tiles, on(rental), on(guard));
    return true;
  }

  /** Kann man über Wege, Übergänge und Abschnitte gehen? */
  walkable(i: number): boolean {
    return !!this.paths[i] || this.crossings.has(i) || !!this.sectionOf[i];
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

const isAt = (p: Tile | null | undefined, x: number, y: number) => !!p && p.x === x && p.y === y;
