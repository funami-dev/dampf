import Phaser from "phaser";
import { TILE_H, TILE_W, tileToScreen, screenToTile, visibleRange } from "../logic/iso.ts";
import { FLAG_RUHEZONE, Terrain, idx, type IslandMap } from "../logic/terrain.ts";

/** Zoomstufen (Spec: 25 %, 50 %, 100 %) */
export const ZOOMS = [0.25, 0.5, 1] as const;

/** Platzhalter-Farben je Geländeart (trocken), bis die Bilder da sind. */
const DRY: Record<number, number> = {
  [Terrain.See]: 0x3a6f99,
  [Terrain.Priel]: 0x2f5f88,
  [Terrain.Watt]: 0x9c8a6c,
  [Terrain.Strand]: 0xead9a6,
  [Terrain.Duene]: 0xcfcf93,
  [Terrain.Salzwiese]: 0x86a079,
  [Terrain.Wiese]: 0x79ad55,
  [Terrain.Gebuesch]: 0x4f7f45,
  [Terrain.Suesswasser]: 0x4f8fb8,
};

/** Wasserfarbe nach Wassertiefe in cm (Tidestufen). */
function waterColor(depth: number): number {
  if (depth < 15) return 0x8f9c95; // sehr flach, Grund scheint durch
  if (depth < 60) return 0x6f9db5; // flach
  if (depth < 200) return 0x4f82a8;
  return 0x3a6f99; // tief
}

/** nasses Watt kurz nach dem Trockenfallen */
const WET_WATT = 0x857559;

function shade(color: number, f: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((color >> 8) & 255) * f));
  const b = Math.min(255, Math.round((color & 255) * f));
  return (r << 16) | (g << 8) | b;
}

export interface MapSceneData {
  map: IslandMap;
  /** aktueller Wasserstand in cm über NHN */
  level: () => number;
  showRuhezonen: () => boolean;
}

/**
 * Zeichnet die Insel isometrisch mit Platzhalter-Rauten. Gezeichnet wird nur der sichtbare
 * Ausschnitt plus Rand; neu gezeichnet wird erst, wenn die Kamera den Rand verlässt oder sich der
 * Wasserstand um eine Stufe ändert.
 */
export class MapScene extends Phaser.Scene {
  private data_!: MapSceneData;
  private gfx!: Phaser.GameObjects.Graphics;
  private drawn = { x0: 0, x1: -1, y0: 0, y1: -1, level: NaN, zoomIndex: -1, ruhe: false };
  zoomIndex = 0;
  private labels: Phaser.GameObjects.Text[] = [];
  private drag: { x: number; y: number; sx: number; sy: number } | null = null;
  private pinch: { dist: number; zoomIndex: number } | null = null;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() {
    super("map");
  }

  init(d: MapSceneData) {
    this.data_ = d;
  }

  create() {
    const { map } = this.data_;
    this.gfx = this.add.graphics();
    const cam = this.cameras.main;
    cam.setBackgroundColor(0x3a6f99);
    const left = tileToScreen(0, map.h).sx - TILE_W;
    const right = tileToScreen(map.w, 0).sx + TILE_W;
    const bottom = tileToScreen(map.w, map.h).sy + TILE_H;
    cam.setBounds(left, -TILE_H, right - left, bottom + TILE_H);
    // Start: weit genug heraus, dass Ort, Hafen und Watt zu sehen sind
    this.setZoomIndex(0);
    const [hx, hy] = map.meta.pois.hafen;
    this.centerOn(hx - 10, hy - 15);

    for (const l of map.meta.labels) {
      const p = tileToScreen(l.tile[0], l.tile[1]);
      const t = this.add
        .text(p.sx, p.sy, l.name, {
          fontFamily: "system-ui, sans-serif",
          fontSize: "28px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#1d3550",
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(10);
      this.labels.push(t);
    }

    this.input.addPointer(1);
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      const touches = this.input.manager.pointers.filter((q) => q.isDown);
      if (touches.length >= 2) {
        this.drag = null;
        this.pinch = { dist: this.pinchDistance(), zoomIndex: this.zoomIndex };
      } else {
        this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY };
      }
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (this.pinch) {
        const ratio = this.pinchDistance() / this.pinch.dist;
        const step = ratio > 1.6 ? 1 : ratio < 0.6 ? -1 : 0;
        this.setZoomIndex(this.pinch.zoomIndex + step);
        return;
      }
      if (!this.drag || !p.isDown) return;
      cam.scrollX = this.drag.sx - (p.x - this.drag.x) / cam.zoom;
      cam.scrollY = this.drag.sy - (p.y - this.drag.y) / cam.zoom;
    });
    this.input.on("pointerup", () => {
      const touches = this.input.manager.pointers.filter((q) => q.isDown);
      if (touches.length < 2) this.pinch = null;
      if (touches.length === 0) this.drag = null;
    });
    this.input.on("wheel", (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      this.setZoomIndex(this.zoomIndex + (dy < 0 ? 1 : -1));
    });

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT") as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    kb.on("keydown-PLUS", () => this.setZoomIndex(this.zoomIndex + 1));
    kb.on("keydown-NUMPAD_ADD", () => this.setZoomIndex(this.zoomIndex + 1));
    kb.on("keydown-MINUS", () => this.setZoomIndex(this.zoomIndex - 1));
    kb.on("keydown-NUMPAD_SUBTRACT", () => this.setZoomIndex(this.zoomIndex - 1));

    this.scale.on("resize", () => this.redraw(true));
  }

  private pinchDistance(): number {
    const [a, b] = this.input.manager.pointers.filter((q) => q.isDown);
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) || 1 : 1;
  }

  setZoomIndex(i: number) {
    const cam = this.cameras.main;
    this.zoomIndex = Phaser.Math.Clamp(i, 0, ZOOMS.length - 1);
    const mid = cam.midPoint.clone();
    cam.setZoom(ZOOMS[this.zoomIndex]!);
    cam.centerOn(mid.x, mid.y);
    // Beschriftungen gleich groß lesbar halten
    for (const l of this.labels) l.setScale(0.5 / cam.zoom);
  }

  centerOn(x: number, y: number) {
    const p = tileToScreen(x, y);
    this.cameras.main.centerOn(p.sx, p.sy);
  }

  /** Kachel in der Bildmitte */
  centerTile(): { x: number; y: number } {
    const m = this.cameras.main.midPoint;
    return screenToTile(m.x, m.y);
  }

  override update(_t: number, dtMs: number) {
    const cam = this.cameras.main;
    const k = this.keys;
    const speed = (900 * dtMs) / 1000 / cam.zoom;
    if (k.A?.isDown || k.LEFT?.isDown) cam.scrollX -= speed;
    if (k.D?.isDown || k.RIGHT?.isDown) cam.scrollX += speed;
    if (k.W?.isDown || k.UP?.isDown) cam.scrollY -= speed;
    if (k.S?.isDown || k.DOWN?.isDown) cam.scrollY += speed;
    this.redraw(false);
  }

  private redraw(force: boolean) {
    const { map } = this.data_;
    const cam = this.cameras.main;
    const v = cam.worldView;
    const need = visibleRange(v.x, v.y, v.right, v.bottom, map.w, map.h, 1);
    // Wasserstand in 5-cm-Stufen, damit nicht jede Minute neu gezeichnet wird
    const level = Math.round(this.data_.level() / 5) * 5;
    const ruhe = this.data_.showRuhezonen();
    const d = this.drawn;
    const covered =
      need.x0 >= d.x0 && need.x1 <= d.x1 && need.y0 >= d.y0 && need.y1 <= d.y1 && d.x1 >= d.x0;
    if (
      !force &&
      covered &&
      level === d.level &&
      d.zoomIndex === this.zoomIndex &&
      ruhe === d.ruhe
    ) {
      return;
    }
    // mit großzügigem Rand zeichnen, damit Verschieben nicht sofort neu zeichnet
    const mx = Math.ceil((need.x1 - need.x0) * 0.5) + 4;
    const my = Math.ceil((need.y1 - need.y0) * 0.5) + 4;
    const r = {
      x0: Math.max(0, need.x0 - mx),
      x1: Math.min(map.w - 1, need.x1 + mx),
      y0: Math.max(0, need.y0 - my),
      y1: Math.min(map.h - 1, need.y1 + my),
    };
    this.drawTiles(r, level, ruhe);
    this.drawn = { ...r, level, zoomIndex: this.zoomIndex, ruhe };
  }

  private drawTiles(
    r: { x0: number; x1: number; y0: number; y1: number },
    level: number,
    ruhe: boolean,
  ) {
    const { map } = this.data_;
    const g = this.gfx;
    g.clear();
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    for (let y = r.y0; y <= r.y1; y++) {
      for (let x = r.x0; x <= r.x1; x++) {
        const i = idx(map, x, y);
        const t = map.terrain[i]!;
        const height = map.height[i]!;
        let color: number;
        if (t === Terrain.Suesswasser) color = DRY[t]!;
        else if (height < level) color = waterColor(level - height);
        else if (t === Terrain.Watt || t === Terrain.Priel || t === Terrain.See)
          color = height - level < 25 ? WET_WATT : DRY[Terrain.Watt]!;
        else if (t === Terrain.Strand && height - level < 40) color = 0xcdb98a;
        else {
          color = DRY[t]!;
          if (t === Terrain.Duene) color = shade(color, 0.9 + Math.min(height, 1500) / 9000);
        }
        // leichte Schachbrett-Schattierung, damit man Kacheln erkennt
        if ((x + y) & 1) color = shade(color, 0.96);
        if (ruhe && map.flags[i]! & FLAG_RUHEZONE && height >= level) {
          color = shade(color, 0.85) | 0x200000;
        }
        const { sx, sy } = tileToScreen(x, y);
        g.fillStyle(color, 1);
        g.beginPath();
        g.moveTo(sx, sy - hh);
        g.lineTo(sx + hw, sy);
        g.lineTo(sx, sy + hh);
        g.lineTo(sx - hw, sy);
        g.closePath();
        g.fillPath();
      }
    }
  }
}
