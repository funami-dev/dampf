import { buildCharacter, charText } from "./character.ts";
/**
 * Werkzeug-Steuerung der Bauleiste (Spec Töwerland, „Erste Baustufe“): Maus (ziehen/klicken) und
 * Touch (antippen, dann „✓“). Ohne Grafik; die Szene meldet nur Kacheln.
 */
import {
  REASON_TEXT,
  TOOL_PATH,
  pathLine,
  pierSizeOf,
  type HouseKind,
  HOUSE_ROOMS,
  HOUSE_SIZE,
  ROTATABLE,
  type Reason,
  type Tile,
  type Tool,
  type World,
} from "./build.ts";
import {
  BEACH_PRICE,
  DEMOLISH_SHARE,
  HOUSE_PRICE,
  PIER_PRICE,
  euro,
  pathPrice,
  type BeachPart,
} from "./balance.ts";
import type { Economy } from "./economy.ts";
import { buildDamage, envText } from "./env.ts";

export const NO_MONEY = "Zu wenig Geld in der Kasse";

export interface PreviewTile extends Tile {
  ok: boolean;
}

export class BuildTool {
  tool: Tool | null = null;
  /** Anfang einer Weglinie (Maus gedrückt bzw. erster Tipp) */
  private anchor: Tile | null = null;
  /** Ende der Linie bzw. Kachel unter dem Zeiger */
  private cursor: Tile | null = null;
  /** Touch: wartet auf „✓“ */
  pending = false;
  /** letzter Hinweis (Grund, warum etwas nicht ging) */
  hint = "";
  private dragging = false;
  /** gedreht bauen (Taste R, nur Flugplatz) */
  rot = false;
  onChange: () => void = () => {};

  constructor(
    private world: World,
    /** Kasse (fehlt in Tests ohne Geld) */
    private econ?: Economy,
  ) {}

  /** Kacheln der aktuellen Aktion */
  private tiles(): Tile[] {
    if (!this.tool || !this.cursor) return [];
    return this.isPathTool() && this.anchor ? pathLine(this.anchor, this.cursor) : [this.cursor];
  }

  /** Was die Aktion auf den Kacheln kostet (nur erlaubte Kacheln zählen) */
  costAt(tool: Tool, tiles: Tile[]): number {
    const w = this.world;
    let n = 0;
    for (const t of tiles) {
      if (w.check(tool, t.x, t.y, this.rot) !== "ok") continue;
      const path = TOOL_PATH[tool];
      const pier = pierSizeOf(tool);
      if (path !== undefined) n += pathPrice(path);
      else if (pier) n += PIER_PRICE[pier];
      else if (tool === "abriss") n += demolishCost(w, t);
      else if (tool in BEACH_PRICE) n += BEACH_PRICE[tool as BeachPart];
      else n += HOUSE_PRICE[tool as HouseKind];
    }
    return n;
  }

  /** Kosten der Vorschau (0 ohne Werkzeug) */
  cost(): number {
    return this.tool ? this.costAt(this.tool, this.tiles()) : 0;
  }

  private affordable(): boolean {
    return !this.econ || this.econ.canPay(this.cost());
  }

  /** Kosten-Hinweis, wenn es eine Kasse gibt und die Aktion geht */
  costHint(): string {
    if (this.hint || !this.tool) return "";
    const dmg = buildDamage(this.world, this.tool, this.tiles(), this.rot);
    const env = dmg > 0 ? envText(dmg) : "";
    let ch = "";
    const t = this.tool;
    const at = this.tiles()[0];
    if (
      (t === "ferienhaus" || t === "hotel" || t === "leuchtturm" || t === "kurhaus") &&
      at &&
      this.world.canHouse(at.x, at.y, t) === "ok"
    ) {
      const d = buildCharacter(this.world, t, at.x, at.y, HOUSE_ROOMS[t]);
      if (d) ch = charText(d);
    }
    const c = this.econ?.hasCash ? this.cost() : 0;
    if (c && !this.affordable()) return NO_MONEY;
    return [c ? `Kosten: ${euro(c)}` : "", env, ch].filter(Boolean).join(" · ");
  }

  get active(): boolean {
    return this.tool !== null;
  }

  isPathTool(): boolean {
    return this.tool !== null && TOOL_PATH[this.tool] !== undefined;
  }

  select(tool: Tool | null) {
    this.tool = this.tool === tool ? null : tool;
    this.reset();
  }

  /** Kann das Werkzeug gedreht werden? */
  get canRotate(): boolean {
    return this.tool !== null && ROTATABLE.includes(this.tool as HouseKind);
  }

  /** Drehen (Taste R bzw. Knopf „Drehen“) */
  rotate() {
    if (!this.canRotate) return;
    this.rot = !this.rot;
    if (this.pending) this.hint = this.firstProblem();
    this.onChange();
  }

  reset() {
    this.anchor = null;
    this.cursor = null;
    this.pending = false;
    this.dragging = false;
    this.hint = "";
    this.onChange();
  }

  /** Kacheln, die gerade bebaut würden, mit grün/rot */
  preview(): PreviewTile[] {
    if (!this.tool || !this.cursor) return [];
    const tiles =
      this.isPathTool() && this.anchor ? pathLine(this.anchor, this.cursor) : [this.cursor];
    const money = this.affordable();
    if (this.tool === "strandabschnitt") {
      // ganzer Abschnitt (10 Kacheln), wenn er dort Platz hat
      const c = this.cursor;
      const ok = money && this.world.canSection(c.x, c.y) === "ok";
      const all = this.world.sectionTiles(c.x, c.y) ?? [c];
      return all.map((t) => ({ ...t, ok }));
    }
    const kind = this.tool as HouseKind;
    if (HOUSE_SIZE[kind]) {
      // ganze Fläche (Kurhaus 3 × 2, Flugplatz 16 × 2) hinter der Kachel unter der Maus
      const c = this.cursor;
      const ok = money && this.world.check(kind, c.x, c.y, this.rot) === "ok";
      return this.world.footprint(c.x, c.y, kind, this.rot).map((t) => ({ ...t, ok }));
    }
    return tiles.map((t) => ({
      ...t,
      ok: money && this.world.check(this.tool!, t.x, t.y) === "ok",
    }));
  }

  /** Maus bewegt sich (ohne Taste) oder Finger zieht eine Linie */
  hover(t: Tile) {
    if (this.pending) return;
    if (this.cursor?.x === t.x && this.cursor.y === t.y) return;
    this.cursor = t;
    this.onChange();
  }

  /** Maus: linke Taste gedrückt */
  mouseDown(t: Tile) {
    if (!this.tool) return;
    this.cursor = t;
    if (this.isPathTool()) {
      this.anchor = t;
      this.dragging = true;
    }
    this.onChange();
  }

  /** Maus: linke Taste losgelassen → bauen */
  mouseUp(t: Tile) {
    if (!this.tool) return;
    this.cursor = t;
    this.commit();
    this.anchor = null;
    this.dragging = false;
    this.onChange();
  }

  get isDragging(): boolean {
    return this.dragging;
  }

  /** Touch: Tipp auf eine Kachel */
  tap(t: Tile) {
    if (!this.tool) return;
    if (this.isPathTool() && !this.anchor) {
      this.anchor = t;
      this.cursor = t;
      this.pending = true;
    } else {
      this.cursor = t;
      this.pending = true;
    }
    this.hint = this.firstProblem();
    this.onChange();
  }

  /** Touch: „✓“ */
  confirm() {
    if (!this.tool || !this.pending) return;
    this.commit();
    this.anchor = null;
    this.cursor = null;
    this.pending = false;
    this.onChange();
  }

  /** Touch: „✗“ */
  cancel() {
    this.anchor = null;
    this.cursor = null;
    this.pending = false;
    this.hint = "";
    this.onChange();
  }

  private firstProblem(): string {
    if (!this.tool || !this.cursor) return "";
    const tiles =
      this.isPathTool() && this.anchor ? pathLine(this.anchor, this.cursor) : [this.cursor];
    const reasons = tiles.map((t) => this.world.check(this.tool!, t.x, t.y, this.rot));
    if (reasons.some((r) => r === "ok")) return this.affordable() ? "" : NO_MONEY;
    const r = reasons.find((x) => x !== "gleich") ?? reasons[0]!;
    return REASON_TEXT[r];
  }

  private commit() {
    const w = this.world;
    const tool = this.tool!;
    const c = this.cursor!;
    let reason: Reason;
    const path = TOOL_PATH[tool];
    const cost = this.cost();
    if (this.econ && !this.econ.canPay(cost)) {
      this.hint = NO_MONEY;
      return;
    }
    if (path !== undefined) {
      const n = w.placePathLine(this.anchor ?? c, c, path);
      this.hint = n > 0 ? "" : this.firstProblem() || REASON_TEXT.gleich;
      this.econ?.spend("bau", n * pathPrice(path));
      return;
    }
    const pier = pierSizeOf(tool);
    if (tool === "abriss") {
      reason = w.canDemolish(c.x, c.y);
      if (reason === "ok" && w.demolish(c.x, c.y)) this.econ?.spend("abriss", cost);
    } else if (pier) {
      reason = w.canPier(c.x, c.y);
      if (reason === "ok" && w.placePier(c.x, c.y, pier)) this.econ?.spend("bau", cost);
    } else if (tool in BEACH_PRICE) {
      reason = w.check(tool, c.x, c.y);
      if (reason === "ok" && placeBeach(w, tool as BeachPart, c)) this.econ?.spend("bau", cost);
    } else {
      reason = w.check(tool, c.x, c.y, this.rot);
      if (reason === "ok" && w.placeHouse(c.x, c.y, tool as HouseKind, this.rot)) {
        this.econ?.spend("bau", cost);
      }
    }
    this.hint = REASON_TEXT[reason];
  }
}

/** Abriss: 10 % des Baupreises von dem, was auf der Kachel zuerst abgerissen würde */
export function demolishCost(w: World, t: Tile): number {
  const pier = w.pierAt(t.x, t.y);
  if (pier) return PIER_PRICE[pier.size] * DEMOLISH_SHARE;
  const h = w.houseAt(t.x, t.y);
  if (h) return HOUSE_PRICE[h.kind] * DEMOLISH_SHARE;
  const sec = w.sectionAt(t.x, t.y);
  if (sec) {
    const at = (p: Tile | null) => !!p && p.x === t.x && p.y === t.y;
    const part: BeachPart = at(sec.rental)
      ? "korbverleih"
      : at(sec.guard)
        ? "badeaufsicht"
        : "strandabschnitt";
    return BEACH_PRICE[part] * DEMOLISH_SHARE;
  }
  if (w.crossingAt(t.x, t.y)) return BEACH_PRICE.uebergang * DEMOLISH_SHARE;
  return pathPrice(w.pathAt(t.x, t.y)) * DEMOLISH_SHARE;
}

function placeBeach(w: World, part: BeachPart, t: Tile): boolean {
  if (part === "uebergang") return !!w.placeCrossing(t.x, t.y);
  if (part === "strandabschnitt") return !!w.placeSection(t.x, t.y);
  return w.equip(t.x, t.y, part === "korbverleih" ? "rental" : "guard");
}
