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
  type Reason,
  type Tile,
  type Tool,
  type World,
} from "./build.ts";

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
  onChange: () => void = () => {};

  constructor(private world: World) {}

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
    return tiles.map((t) => ({ ...t, ok: this.world.check(this.tool!, t.x, t.y) === "ok" }));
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
    const reasons = tiles.map((t) => this.world.check(this.tool!, t.x, t.y));
    if (reasons.some((r) => r === "ok")) return "";
    const r = reasons.find((x) => x !== "gleich") ?? reasons[0]!;
    return REASON_TEXT[r];
  }

  private commit() {
    const w = this.world;
    const tool = this.tool!;
    const c = this.cursor!;
    let reason: Reason;
    const path = TOOL_PATH[tool];
    if (path !== undefined) {
      const n = w.placePathLine(this.anchor ?? c, c, path);
      this.hint = n > 0 ? "" : this.firstProblem() || REASON_TEXT.gleich;
      return;
    }
    const pier = pierSizeOf(tool);
    if (tool === "abriss") {
      reason = w.canDemolish(c.x, c.y);
      if (reason === "ok") w.demolish(c.x, c.y);
    } else if (pier) {
      reason = w.canPier(c.x, c.y);
      if (reason === "ok") w.placePier(c.x, c.y, pier);
    } else {
      reason = w.check(tool, c.x, c.y);
      if (reason === "ok") w.placeHouse(c.x, c.y, tool as HouseKind);
    }
    this.hint = REASON_TEXT[reason];
  }
}
