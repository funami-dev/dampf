import Phaser from "phaser";
import { TILE_H, TILE_W, tileToScreen, screenToTile, visibleRange } from "../logic/iso.ts";
import { FLAG_HAFEN, FLAG_RUHEZONE, Terrain, idx, type IslandMap } from "../logic/terrain.ts";
import { Path, sizeOf, type House, type World } from "../logic/build.ts";
import { runway } from "../logic/shipview.ts";
import type { BuildTool } from "../logic/tool.ts";
import { basketSpots } from "../logic/beach.ts";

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
  world: World;
  tool: BuildTool;
  /** true, solange ein Menü offen ist (keine Tasten für die Karte) */
  frozen: () => boolean;
  /** sichtbare Schiffe (Kachel-Koordinaten als Kommazahlen) */
  ships: () => ShipView[];
  /** sichtbare Menschen (Kachel-Koordinaten als Kommazahlen) */
  people: () => PersonView[];
  /** Tippen/Klicken ohne Werkzeug: Welt-Pixel und Kachel */
  pick: (wx: number, wy: number, tile: { x: number; y: number }) => void;
  /** Strandkörbe stehen draußen (Frühling bis Herbst) */
  baskets: () => boolean;
  /** Stufe 0.19, Karte „Norddeich“: Deko-Schicht (Straßen, Bahn, Gebäude …), nichts bebaubar */
  deco?: Uint8Array;
  /** eigene Zoomstufen (Norddeich: weiter heraus, damit die ganze Karte aufs Bild passt) */
  zooms?: readonly number[];
  /** Startansicht: Kachel und Zoomstufe (sonst Hafen, weiteste Stufe) */
  start?: {
    x: number;
    y: number;
    zoomIndex: number;
    /** Breite (Bildschirm-Pixel), die rechts von Kästen belegt ist */
    rightInset?: () => number;
    /** diese Kacheln sollen links neben den Kästen zu sehen sein (z. B. das Fahrwasser) */
    keepVisible?: readonly (readonly [number, number])[];
  };
  /** Stufe 0.19: Kisten mit Waren auf dem Kai (Kachel und Anzahl) */
  crates?: () => { x: number; y: number; n: number } | null;
}

export interface PersonView {
  id: number;
  x: number;
  y: number;
  /** Kleidungsfarbe */
  color: number;
  selected: boolean;
  /** fährt Rad */
  bike?: boolean;
}

/** Figur: Füße auf der Kachel-Position, Körper darüber (Welt-Pixel bei Zoom 1) */
export const FIGURE = { w: 10, h: 32 };

/** Figuren-Maßstab je Zoom, damit sie weit draußen nicht verschwinden */
export const figureScale = (zoom: number) => Math.max(1, 0.5 / zoom);

export interface ShipView {
  uid: number;
  name: string;
  x: number;
  y: number;
  /** Fahrtrichtung (Einheitsvektor in Kacheln) */
  dx: number;
  dy: number;
  /** Länge in Kacheln */
  length: number;
  /** Flugzeug (Stufe 0.18) mit Flughöhe in Bildpunkten */
  air?: boolean;
  alt?: number;
  /** Frachtschiff mit Kisten an Deck (Stufe 0.19) */
  cargo?: boolean;
}

/** Platzhalter-Farben der Wege */
const PATH_COLOR: Record<number, number> = {
  [Path.Sand]: 0xe6d3a0,
  [Path.Pflaster]: 0xa3a19b,
  [Path.Bohlen]: 0x8b5e3c,
};

/** Platzhalter-Farben der Häuser: Wand links, Wand rechts, Dach links, Dach rechts, Höhe */
const HOUSE_LOOK: Record<House["kind"], [number, number, number, number, number]> = {
  wohnhaus: [0xa8503c, 0x8a3e2e, 0x5e4a36, 0x4a3a2a, 40],
  ferienhaus: [0xeeeae0, 0xcfc9bb, 0xc0503e, 0x9c3e30, 34],
  hotel: [0xf4f2ea, 0xd6d1c4, 0x3f5f7a, 0x324c62, 90],
  fahrradverleih: [0x4f8f4a, 0x3e7339, 0xe8c547, 0xc9a633, 26],
  spielzeugladen: [0xf2c14e, 0xd9a83a, 0xd94f70, 0xb83d5c, 30],
  blumenladen: [0xf4efe2, 0xd8d1bf, 0x4f9a52, 0x3d7d40, 28],
  restaurant: [0xc98b5a, 0xa9714a, 0x2f5d7c, 0x264c66, 32],
  apotheke: [0xf6f6f2, 0xdcdcd6, 0xc8333a, 0xa52a30, 30],
  leuchtturm: [0xf6f6f2, 0xdcdcd6, 0xc8333a, 0xa52a30, 120],
  kurhaus: [0xfbfaf5, 0xe1ded4, 0xcfd8dc, 0xb0bec5, 70],
  flugplatz: [0xeef1f3, 0xd3d9de, 0x5a6b78, 0x4a5a66, 30],
  gueterhalle: [0x9a6b43, 0x7d5535, 0x6f7b85, 0x5b6670, 40],
};

/** Schildfarbe der Läden */
const SHOP_SIGN: Partial<Record<House["kind"], number>> = {
  spielzeugladen: 0x2e86ab,
  blumenladen: 0x4f9a52,
  restaurant: 0x2f5d7c,
  apotheke: 0xc8333a,
};

/** Tippen statt Verschieben, wenn sich der Finger weniger bewegt hat (Pixel) */
const TAP_PX = 12;

/**
 * Zeichnet die Insel isometrisch mit Platzhalter-Rauten. Gezeichnet wird nur der sichtbare
 * Ausschnitt plus Rand; neu gezeichnet wird erst, wenn die Kamera den Rand verlässt oder sich der
 * Wasserstand um eine Stufe ändert.
 */
export class MapScene extends Phaser.Scene {
  private data_!: MapSceneData;
  private gfx!: Phaser.GameObjects.Graphics;
  private objects!: Phaser.GameObjects.Graphics;
  private previewG!: Phaser.GameObjects.Graphics;
  private shipG!: Phaser.GameObjects.Graphics;
  private peopleG!: Phaser.GameObjects.Graphics;
  private shipLabels = new Map<number, Phaser.GameObjects.Text>();
  private previewDirty = true;
  private drawn = {
    x0: 0,
    x1: -1,
    y0: 0,
    y1: -1,
    level: NaN,
    zoomIndex: -1,
    ruhe: false,
    harbor: false,
    version: -1,
    baskets: false,
  };
  zoomIndex = 0;
  private labels: Phaser.GameObjects.Text[] = [];
  private drag: { x: number; y: number; sx: number; sy: number; moved: boolean } | null = null;
  /** Maus mit Werkzeug gedrückt (linke Taste) */
  private toolPress = false;
  private pinch: { dist: number; zoomIndex: number } | null = null;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(key = "map") {
    super(key);
  }

  init(d: MapSceneData) {
    this.data_ = d;
  }

  create() {
    const { map } = this.data_;
    this.gfx = this.add.graphics();
    this.objects = this.add.graphics().setDepth(5);
    this.previewG = this.add.graphics().setDepth(8);
    this.shipG = this.add.graphics().setDepth(6);
    this.peopleG = this.add.graphics().setDepth(7);
    this.input.mouse?.disableContextMenu();
    const cam = this.cameras.main;
    cam.setBackgroundColor(0x3a6f99);
    const left = tileToScreen(0, map.h).sx - TILE_W;
    const right = tileToScreen(map.w, 0).sx + TILE_W;
    const bottom = tileToScreen(map.w, map.h).sy + TILE_H;
    cam.setBounds(left, -TILE_H, right - left, bottom + TILE_H);
    // Start: weit genug heraus, dass Ort, Hafen und Watt zu sehen sind
    this.setZoomIndex(this.data_.start?.zoomIndex ?? 0);
    const [hx, hy] = map.meta.pois.hafen;
    if (this.data_.start) this.startView(this.data_.start);
    else this.centerOn(hx - 10, hy - 15);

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
    const tool = this.data_.tool;
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      const touches = this.input.manager.pointers.filter((q) => q.isDown);
      if (touches.length >= 2) {
        this.drag = null;
        this.pinch = { dist: this.pinchDistance(), zoomIndex: this.zoomIndex };
        return;
      }
      if (tool.active && !p.wasTouch && p.leftButtonDown()) {
        this.toolPress = true;
        tool.mouseDown(this.tileAt(p));
        return;
      }
      this.drag = { x: p.x, y: p.y, sx: cam.scrollX, sy: cam.scrollY, moved: false };
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (this.pinch) {
        const ratio = this.pinchDistance() / this.pinch.dist;
        const step = ratio > 1.6 ? 1 : ratio < 0.6 ? -1 : 0;
        this.setZoomIndex(this.pinch.zoomIndex + step);
        return;
      }
      if (this.drag && p.isDown) {
        if (Math.hypot(p.x - this.drag.x, p.y - this.drag.y) > TAP_PX) this.drag.moved = true;
        if (this.drag.moved) {
          cam.scrollX = this.drag.sx - (p.x - this.drag.x) / cam.zoom;
          cam.scrollY = this.drag.sy - (p.y - this.drag.y) / cam.zoom;
        }
        return;
      }
      if (tool.active && !p.wasTouch) tool.hover(this.tileAt(p));
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      const touches = this.input.manager.pointers.filter((q) => q.isDown);
      if (this.toolPress) {
        this.toolPress = false;
        tool.mouseUp(this.tileAt(p));
      } else if (this.drag && !this.drag.moved && !this.pinch && tool.active && p.wasTouch) {
        tool.tap(this.tileAt(p));
      } else if (this.drag && !this.drag.moved && !this.pinch && !tool.active) {
        const w = this.cameras.main.getWorldPoint(p.x, p.y);
        this.data_.pick(w.x, w.y, this.tileAt(p));
      }
      if (touches.length < 2) this.pinch = null;
      if (touches.length === 0) this.drag = null;
    });
    this.input.on("wheel", (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      this.setZoomIndex(this.zoomIndex + (dy < 0 ? 1 : -1));
    });

    const kb = this.input.keyboard!;
    // ohne „capture“, sonst lassen sich W, A, S, D nicht ins Namensfeld tippen
    this.keys = kb.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT", false) as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    kb.on("keydown-PLUS", () => !this.data_.frozen() && this.setZoomIndex(this.zoomIndex + 1));
    kb.on(
      "keydown-NUMPAD_ADD",
      () => !this.data_.frozen() && this.setZoomIndex(this.zoomIndex + 1),
    );
    kb.on("keydown-MINUS", () => !this.data_.frozen() && this.setZoomIndex(this.zoomIndex - 1));
    kb.on(
      "keydown-NUMPAD_SUBTRACT",
      () => !this.data_.frozen() && this.setZoomIndex(this.zoomIndex - 1),
    );

    this.scale.on("resize", () => this.redraw(true));
  }

  /** Kachel unter dem Zeiger */
  private tileAt(p: Phaser.Input.Pointer): { x: number; y: number } {
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    return screenToTile(w.x, w.y);
  }

  /** Vorschau neu zeichnen (nach Änderung am Werkzeug) */
  markPreview() {
    this.previewDirty = true;
  }

  /** Bildschirm-Position (CSS-Pixel im Fenster) einer Kachelmitte, für Tests */
  tileToClient(x: number, y: number): { x: number; y: number } {
    const cam = this.cameras.main;
    const p = tileToScreen(x, y);
    const rect = this.game.canvas.getBoundingClientRect();
    const sx = rect.width / this.scale.width;
    const sy = rect.height / this.scale.height;
    return {
      x: rect.left + ((p.sx - cam.worldView.x) * cam.zoom + cam.x) * sx,
      y: rect.top + ((p.sy - cam.worldView.y) * cam.zoom + cam.y) * sy,
    };
  }

  private pinchDistance(): number {
    const [a, b] = this.input.manager.pointers.filter((q) => q.isDown);
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) || 1 : 1;
  }

  /**
   * Startansicht mit Platz für Kästen am rechten Rand: so weit nach rechts rücken, dass die
   * gewünschten Kacheln (z. B. das Fahrwasser) links davon liegen. Passt das nicht, ohne dass
   * die letzte dieser Kacheln (z. B. der Anleger) links aus dem Bild fällt, eine Stufe weiter
   * herauszoomen.
   */
  private startView(st: NonNullable<MapSceneData["start"]>) {
    const cam = this.cameras.main;
    const inset = st.rightInset?.() ?? 0;
    const pts = st.keepVisible ?? [];
    for (let zi = st.zoomIndex; zi >= 0; zi--) {
      this.setZoomIndex(zi);
      this.centerOn(st.x, st.y);
      if (!inset || !pts.length) return;
      // Bildmitte ist die Startkachel (worldView ist erst nach dem nächsten Bild aktuell)
      const mid = tileToScreen(st.x, st.y).sx;
      const half = cam.width / 2 / cam.zoom;
      const maxX = Math.max(...pts.map(([x, y]) => tileToScreen(x, y).sx));
      const need = maxX - (mid + half - (inset + 16) / cam.zoom);
      const last = pts[pts.length - 1]!;
      const lastX = tileToScreen(last[0], last[1]).sx - Math.max(need, 0);
      if (lastX >= mid - half + 60 / cam.zoom || zi === 0) {
        if (need > 0) cam.scrollX += Math.min(need, half);
        return;
      }
    }
  }

  setZoomIndex(i: number) {
    const cam = this.cameras.main;
    const zooms = this.data_.zooms ?? ZOOMS;
    this.zoomIndex = Phaser.Math.Clamp(i, 0, zooms.length - 1);
    const mid = cam.midPoint.clone();
    cam.setZoom(zooms[this.zoomIndex]!);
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
    if (this.data_.frozen()) {
      this.redraw(false);
      return;
    }
    const speed = (900 * dtMs) / 1000 / cam.zoom;
    if (k.A?.isDown || k.LEFT?.isDown) cam.scrollX -= speed;
    if (k.D?.isDown || k.RIGHT?.isDown) cam.scrollX += speed;
    if (k.W?.isDown || k.UP?.isDown) cam.scrollY -= speed;
    if (k.S?.isDown || k.DOWN?.isDown) cam.scrollY += speed;
    this.redraw(false);
    if (this.previewDirty) this.drawPreview();
    this.drawShips();
    this.drawPeople();
  }

  /** Menschen jedes Bild neu, nur im Bildausschnitt */
  private drawPeople() {
    const g = this.peopleG;
    g.clear();
    const cam = this.cameras.main;
    const v = cam.worldView;
    const k = figureScale(cam.zoom);
    const w = FIGURE.w * k;
    const h = FIGURE.h * k;
    for (const p of this.data_.people()) {
      const { sx, sy } = tileToScreen(p.x, p.y);
      if (sx < v.x - w || sx > v.right + w || sy < v.y || sy > v.bottom + h) continue;
      if (p.selected) {
        g.lineStyle(3 * k, 0xffd23f, 1);
        g.strokeEllipse(sx, sy, w * 2.4, w * 1.2);
      }
      // Schatten, Beine, Körper, Kopf
      g.fillStyle(0x000000, 0.25);
      g.fillEllipse(sx, sy, w * 1.4, w * 0.6);
      if (p.bike) {
        // kleines Rad unter der Figur
        g.lineStyle(1.5 * k, 0x222222, 1);
        g.strokeCircle(sx - w * 0.8, sy - w * 0.2, w * 0.45);
        g.strokeCircle(sx + w * 0.8, sy - w * 0.2, w * 0.45);
        g.lineBetween(sx - w * 0.8, sy - w * 0.2, sx + w * 0.8, sy - w * 0.2);
      }
      g.fillStyle(0x2d3a4a, 1);
      g.fillRect(sx - w * 0.4, sy - h * 0.3, w * 0.8, h * 0.3);
      g.fillStyle(p.color, 1);
      g.fillRect(sx - w / 2, sy - h * 0.72, w, h * 0.45);
      g.fillStyle(0xf1c7a1, 1);
      g.fillCircle(sx, sy - h * 0.84, w * 0.45);
    }
  }

  /** Schiffe jedes Bild neu (es sind nur wenige) */
  private drawShips() {
    const g = this.shipG;
    g.clear();
    const seen = new Set<number>();
    for (const s of this.data_.ships()) {
      seen.add(s.uid);
      if (s.air) {
        this.drawPlane(g, s);
        this.shipLabel(s, 34 + (s.alt ?? 0));
        continue;
      }
      const half = s.length / 2;
      const w = Math.max(0.35, s.length * 0.16);
      const px = -s.dy;
      const py = s.dx;
      const pt = (along: number, side: number) =>
        tileToScreen(s.x + s.dx * along + px * side, s.y + s.dy * along + py * side);
      const poly = (pts: { sx: number; sy: number }[], color: number) => {
        g.fillStyle(color, 1);
        g.beginPath();
        g.moveTo(pts[0]!.sx, pts[0]!.sy);
        for (const p of pts.slice(1)) g.lineTo(p.sx, p.sy);
        g.closePath();
        g.fillPath();
      };
      // Rumpf (dunkelblau), Aufbau (weiß), etwas angehoben
      const lift = (p: { sx: number; sy: number }, h: number) => ({ sx: p.sx, sy: p.sy - h });
      const hull = [
        pt(half, 0),
        pt(half * 0.6, w),
        pt(-half, w),
        pt(-half, -w),
        pt(half * 0.6, -w),
      ];
      poly(hull, 0x1d3f6b);
      poly(
        hull.map((p) => lift(p, 10)),
        0x24538a,
      );
      const top = [
        pt(half * 0.4, w * 0.6),
        pt(-half * 0.7, w * 0.6),
        pt(-half * 0.7, -w * 0.6),
        pt(half * 0.4, -w * 0.6),
      ];
      poly(
        top.map((p) => lift(p, 24)),
        0xf2f2ee,
      );
      if (s.cargo) {
        // Stufe 0.19: Kisten an Deck (hinten)
        for (const k of [0, 1, 2]) {
          const c = lift(pt(-half * 0.55 + k * 0.35, (k % 2 ? -0.3 : 0.3) * w), 12);
          g.fillStyle(k % 2 ? 0xb38a4e : 0xc8a060, 1);
          g.fillRect(c.sx - 6, c.sy - 10, 12, 10);
        }
      }
      this.shipLabel(s, 34);
    }
    for (const [uid, l] of this.shipLabels) if (!seen.has(uid)) l.setVisible(false);
    // Stufe 0.19: Kisten mit Waren auf dem Kai in Norddeich
    const cr = this.data_.crates?.();
    if (cr && cr.n > 0) {
      const { sx, sy } = tileToScreen(cr.x, cr.y);
      for (let k = 0; k < Math.min(cr.n, 12); k++) {
        const bx = sx - 24 + (k % 4) * 12;
        const by = sy + 6 - Math.floor(k / 4) * 9 + (k % 4) * 3;
        g.fillStyle(k % 2 ? 0xb38a4e : 0xc8a060, 1);
        g.fillRect(bx, by - 9, 11, 9);
        g.lineStyle(1, 0x6e4a2a, 1);
        g.strokeRect(bx, by - 9, 11, 9);
      }
    }
  }

  /** Name über dem Schiff bzw. Flugzeug */
  private shipLabel(s: ShipView, lift: number) {
    {
      let label = this.shipLabels.get(s.uid);
      if (!label) {
        label = this.add
          .text(0, 0, s.name, {
            fontFamily: "system-ui, sans-serif",
            fontSize: "22px",
            fontStyle: "bold",
            color: "#ffffff",
            stroke: "#0e2f4d",
            strokeThickness: 5,
          })
          .setOrigin(0.5, 1)
          .setDepth(9);
        this.shipLabels.set(s.uid, label);
      }
      const c = tileToScreen(s.x, s.y);
      label
        .setText(s.name)
        .setPosition(c.sx, c.sy - lift)
        .setScale(0.6 / this.cameras.main.zoom)
        .setVisible(true);
    }
  }

  /** Inselflieger: weißer Rumpf, Flügel, Schatten am Boden, wenn er fliegt */
  private drawPlane(g: Phaser.GameObjects.Graphics, s: ShipView) {
    const alt = s.alt ?? 0;
    const half = s.length / 2;
    const span = s.length * 0.55;
    const px = -s.dy;
    const py = s.dx;
    const pt = (along: number, side: number, lift: number) => {
      const p = tileToScreen(s.x + s.dx * along + px * side, s.y + s.dy * along + py * side);
      return { sx: p.sx, sy: p.sy - lift };
    };
    const poly = (pts: { sx: number; sy: number }[], color: number, alpha = 1) => {
      g.fillStyle(color, alpha);
      g.beginPath();
      g.moveTo(pts[0]!.sx, pts[0]!.sy);
      for (const p of pts.slice(1)) g.lineTo(p.sx, p.sy);
      g.closePath();
      g.fillPath();
    };
    const shape = (lift: number) => ({
      body: [
        pt(half, 0, lift),
        pt(half * 0.7, 0.18, lift),
        pt(-half, 0.12, lift),
        pt(-half, -0.12, lift),
        pt(half * 0.7, -0.18, lift),
      ],
      wing: [
        pt(0.2, span, lift),
        pt(-0.25, span, lift),
        pt(-0.25, -span, lift),
        pt(0.2, -span, lift),
      ],
      tail: [
        pt(-half * 0.8, span * 0.4, lift),
        pt(-half, span * 0.4, lift),
        pt(-half, -span * 0.4, lift),
        pt(-half * 0.8, -span * 0.4, lift),
      ],
    });
    if (alt > 0) {
      const sh = shape(0);
      for (const part of [sh.body, sh.wing, sh.tail]) poly(part, 0x000000, 0.18);
    }
    const p = shape(alt + 6);
    poly(p.wing, 0xc8333a);
    poly(p.tail, 0xc8333a);
    poly(p.body, 0xfafafa);
  }

  private redraw(force: boolean) {
    const { map } = this.data_;
    const cam = this.cameras.main;
    const v = cam.worldView;
    const need = visibleRange(v.x, v.y, v.right, v.bottom, map.w, map.h, 1);
    // Wasserstand in 5-cm-Stufen, damit nicht jede Minute neu gezeichnet wird
    const level = Math.round(this.data_.level() / 5) * 5;
    const ruhe = this.data_.tool.active;
    const harbor = !!this.data_.tool.tool?.startsWith("anleger");
    const version = this.data_.world.version;
    const baskets = this.data_.baskets();
    const d = this.drawn;
    const covered =
      need.x0 >= d.x0 && need.x1 <= d.x1 && need.y0 >= d.y0 && need.y1 <= d.y1 && d.x1 >= d.x0;
    if (
      !force &&
      covered &&
      level === d.level &&
      d.zoomIndex === this.zoomIndex &&
      ruhe === d.ruhe &&
      harbor === d.harbor &&
      version === d.version &&
      baskets === d.baskets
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
    this.drawTiles(r, level, ruhe, harbor);
    this.drawObjects(r, baskets);
    this.drawn = { ...r, level, zoomIndex: this.zoomIndex, ruhe, harbor, version, baskets };
  }

  private drawTiles(
    r: { x0: number; x1: number; y0: number; y1: number },
    level: number,
    ruhe: boolean,
    harbor: boolean,
  ) {
    const { map, world } = this.data_;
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
        if (harbor && map.flags[i]! & FLAG_HAFEN) color = 0x5fc4e8;
        const { sx, sy } = tileToScreen(x, y);
        g.fillStyle(color, 1);
        g.beginPath();
        g.moveTo(sx, sy - hh);
        g.lineTo(sx + hw, sy);
        g.lineTo(sx, sy + hh);
        g.lineTo(sx - hw, sy);
        g.closePath();
        g.fillPath();
        const path = world.paths[i]!;
        if (path) this.drawPath(x, y, path);
        const deco = this.data_.deco?.[i];
        if (deco) this.drawDeco(sx, sy, deco, (x + y) & 1);
      }
    }
  }

  /** Stufe 0.19, Norddeich: Straße, Bahn, Landebahn, Parkplatz, Mole als flache Raute */
  private drawDeco(sx: number, sy: number, deco: number, odd: number) {
    const g = this.gfx;
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const diamond = (f: number, col: number) => {
      g.fillStyle(col, 1);
      g.beginPath();
      g.moveTo(sx, sy - hh * f);
      g.lineTo(sx + hw * f, sy);
      g.lineTo(sx, sy + hh * f);
      g.lineTo(sx - hw * f, sy);
      g.closePath();
      g.fillPath();
    };
    switch (deco) {
      case 1: // Straße
        diamond(1, odd ? 0x77797c : 0x7d7f82);
        break;
      case 2: // Bahn: Schotter mit Schwellen
        diamond(1, 0x8c7f72);
        g.fillStyle(0x5b4636, 1);
        for (const k of [-0.5, 0, 0.5]) g.fillRect(sx - 10 + k * 20, sy - 2 + k * 10, 20, 3);
        break;
      case 3: // Landebahn, Rollweg, Vorfeld
        diamond(1, odd ? 0x5f6468 : 0x666b70);
        break;
      case 4: // Parkplatz
        diamond(1, odd ? 0xa9abad : 0xb1b3b5);
        g.fillStyle(0xffffff, 0.7);
        g.fillRect(sx - 1, sy - hh * 0.6, 2, hh * 1.2);
        break;
      case 6: // Mole, Steg
        diamond(0.9, odd ? 0x9c9488 : 0xa49c90);
        break;
    }
  }

  /** Weg als schmale Raute mit Streifen zu den Nachbar-Wegen */
  private drawPath(x: number, y: number, path: number) {
    const { world } = this.data_;
    const g = this.gfx;
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const { sx, sy } = tileToScreen(x, y);
    g.fillStyle(PATH_COLOR[path] ?? 0xffffff, 1);
    const f = 0.42;
    const blob = (cx: number, cy: number) => {
      g.beginPath();
      g.moveTo(cx, cy - hh * f);
      g.lineTo(cx + hw * f, cy);
      g.lineTo(cx, cy + hh * f);
      g.lineTo(cx - hw * f, cy);
      g.closePath();
      g.fillPath();
    };
    blob(sx, sy);
    // Richtungen: x+1 → (hw, hh), x−1 → (−hw, −hh), y+1 → (−hw, hh), y−1 → (hw, −hh)
    const dirs: [number, number, number, number][] = [
      [1, 0, hw, hh],
      [-1, 0, -hw, -hh],
      [0, 1, -hw, hh],
      [0, -1, hw, -hh],
    ];
    for (const [dx, dy, vx, vy] of dirs) {
      if (world.pathAt(x + dx, y + dy) === Path.None) continue;
      for (const k of [0.2, 0.35, 0.5]) blob(sx + vx * k, sy + vy * k);
    }
  }

  /** Häuser im Ausschnitt, von hinten nach vorn */
  private drawObjects(r: { x0: number; x1: number; y0: number; y1: number }, baskets: boolean) {
    const g = this.objects;
    g.clear();
    this.drawBeach(g, r, baskets);
    if (this.data_.deco) this.drawBlocks(g, r, this.data_.deco);
    const list = [...this.data_.world.houses.values()]
      .filter((h) => h.x >= r.x0 && h.x <= r.x1 && h.y >= r.y0 && h.y <= r.y1)
      .sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
    // Anleger: Holzsteg mit Pfählen
    for (const p of this.data_.world.piers.values()) {
      if (p.x < r.x0 || p.x > r.x1 || p.y < r.y0 || p.y > r.y1) continue;
      const { sx, sy } = tileToScreen(p.x, p.y);
      const f = p.size === "klein" ? 0.6 : p.size === "mittel" ? 0.8 : 0.98;
      const w2 = (TILE_W / 2) * f;
      const h2 = (TILE_H / 2) * f;
      g.fillStyle(0x5b3b22, 1);
      for (const [px, py] of [
        [-w2, 0],
        [w2, 0],
        [0, -h2],
        [0, h2],
      ] as const) {
        g.fillRect(sx + px * 0.85 - 3, sy + py * 0.85 - 6, 6, 16);
      }
      g.fillStyle(0xa8794a, 1);
      g.beginPath();
      g.moveTo(sx, sy - h2 - 8);
      g.lineTo(sx + w2, sy - 8);
      g.lineTo(sx, sy + h2 - 8);
      g.lineTo(sx - w2, sy - 8);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x6e4a2a, 1);
      g.strokePath();
    }
    const hw = (TILE_W / 2) * 0.72;
    const hh = (TILE_H / 2) * 0.72;
    for (const h of list) {
      const [wl, wr, rl, rr, H] = HOUSE_LOOK[h.kind];
      const { sx, sy } = tileToScreen(h.x, h.y);
      const R = 34; // Dachhöhe
      const quad = (pts: number[], c: number) => {
        g.fillStyle(c, 1);
        g.beginPath();
        g.moveTo(pts[0]!, pts[1]!);
        for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!);
        g.closePath();
        g.fillPath();
      };
      if (h.kind === "kurhaus") {
        this.drawKurhaus(g, h.x, h.y);
        continue;
      }
      if (h.kind === "leuchtturm") {
        this.drawLighthouse(g, sx, sy);
        continue;
      }
      if (h.kind === "flugplatz") {
        this.drawAirfield(g, h);
        continue;
      }
      if (h.kind === "gueterhalle") {
        this.drawHall(g, h.x, h.y);
        continue;
      }
      // Wände
      quad([sx - hw, sy, sx, sy + hh, sx, sy + hh - H, sx - hw, sy - H], wl);
      quad([sx, sy + hh, sx + hw, sy, sx + hw, sy - H, sx, sy + hh - H], wr);
      // Tür und Fenster
      quad(
        [
          sx + hw * 0.3,
          sy + hh * 0.7,
          sx + hw * 0.5,
          sy + hh * 0.5,
          sx + hw * 0.5,
          sy + hh * 0.5 - 22,
          sx + hw * 0.3,
          sy + hh * 0.7 - 22,
        ],
        0x3b2a1e,
      );
      quad(
        [
          sx - hw * 0.7,
          sy + hh * 0.3 - 14,
          sx - hw * 0.4,
          sy + hh * 0.6 - 14,
          sx - hw * 0.4,
          sy + hh * 0.6 - 28,
          sx - hw * 0.7,
          sy + hh * 0.3 - 28,
        ],
        0xf4f1e6,
      );
      // Walmdach
      const top = sy - H;
      quad([sx - hw * 1.08, top, sx, top + hh * 1.08, sx, top - R], rl);
      quad([sx, top + hh * 1.08, sx + hw * 1.08, top, sx, top - R], rr);
      // Läden: Schild über der Tür
      const sign = SHOP_SIGN[h.kind];
      if (sign) {
        g.fillStyle(0xffffff, 1);
        g.fillRoundedRect(sx + hw * 0.1, sy + hh * 0.2 - H + 4, 26, 14, 3);
        g.fillStyle(sign, 1);
        g.fillRoundedRect(sx + hw * 0.1 + 2, sy + hh * 0.2 - H + 6, 22, 10, 2);
        if (h.kind === "apotheke") {
          g.fillStyle(0xffffff, 1);
          g.fillRect(sx + hw * 0.1 + 11, sy + hh * 0.2 - H + 7, 4, 8);
          g.fillRect(sx + hw * 0.1 + 9, sy + hh * 0.2 - H + 9, 8, 4);
        }
      }
      if (h.kind === "blumenladen") {
        for (let k = 0; k < 4; k++) {
          g.fillStyle([0xe84a5f, 0xf9d342, 0xb56be0, 0xff8c42][k]!, 1);
          g.fillCircle(sx - hw * 0.75 + k * 9, sy + hh * 0.45 + k * 4, 4);
        }
      }
      if (h.kind === "restaurant") {
        // Terrasse mit Sonnenschirm
        g.fillStyle(0x6b4a2f, 1);
        g.fillRect(sx + hw * 0.75, sy + hh * 0.35 - 18, 2, 18);
        g.fillStyle(0xd94f4f, 1);
        g.fillTriangle(
          sx + hw * 0.75 - 12,
          sy + hh * 0.35 - 16,
          sx + hw * 0.75 + 14,
          sy + hh * 0.35 - 16,
          sx + hw * 0.75 + 1,
          sy + hh * 0.35 - 26,
        );
      }
      // Fahrradverleih: Räder vor dem Haus
      if (h.kind === "fahrradverleih") {
        g.lineStyle(2, 0x222222, 1);
        for (let k = 0; k < 3; k++) {
          const bx = sx + hw * 0.55 + k * 9;
          const by = sy + hh * 0.75 - k * 4;
          g.strokeCircle(bx - 5, by, 4);
          g.strokeCircle(bx + 5, by, 4);
          g.lineBetween(bx - 5, by, bx + 5, by - 4);
        }
      }
    }
  }

  /** Kurhaus: großer weißer Bau über 3 × 2 Kacheln mit flachem Dach und Fensterreihen */
  private drawKurhaus(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const f = 0.86;
    const c = (tx: number, ty: number) => tileToScreen(tx, ty);
    // Ecken der Grundfläche (Kacheln x−2..x, y−1..y)
    const back = c(x - 2, y - 1);
    const right = c(x, y - 1);
    const front = c(x, y);
    const left = c(x - 2, y);
    const L = { x: left.sx - hw * f, y: left.sy };
    const F = { x: front.sx, y: front.sy + hh * f };
    const R = { x: right.sx + hw * f, y: right.sy };
    const B = { x: back.sx, y: back.sy - hh * f };
    const H = 70;
    const poly = (pts: { x: number; y: number }[], col: number) => {
      g.fillStyle(col, 1);
      g.beginPath();
      g.moveTo(pts[0]!.x, pts[0]!.y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.closePath();
      g.fillPath();
    };
    const up = (p: { x: number; y: number }, d = H) => ({ x: p.x, y: p.y - d });
    poly([L, F, up(F), up(L)], 0xfbfaf5);
    poly([F, R, up(R), up(F)], 0xe1ded4);
    poly([up(L), up(F), up(R), up(B)], 0xcfd8dc);
    // Fensterreihen
    const rows = [18, 38, 56];
    for (const [a, b, col] of [
      [L, F, 0x6f8fa8],
      [F, R, 0x5d7a91],
    ] as const) {
      const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 18);
      for (const r of rows) {
        for (let k = 1; k < n; k++) {
          const t = k / n;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t - r;
          g.fillStyle(col, 1);
          g.fillRect(px - 3, py - 6, 6, 8);
        }
      }
    }
    // Eingang mit Säulen und Fahne
    g.fillStyle(0xffffff, 1);
    g.fillRect(F.x - 14, F.y - 30, 28, 30);
    g.fillStyle(0x8a6a3a, 1);
    g.fillRect(F.x - 6, F.y - 18, 12, 18);
    g.fillStyle(0x555555, 1);
    g.fillRect(up(B).x, up(B).y - 30, 2, 30);
    g.fillStyle(0x2f6fb5, 1);
    g.fillRect(up(B).x + 2, up(B).y - 30, 14, 9);
  }

  /** Stufe 0.19, Norddeich: Gebäude als einfache Iso-Blöcke (kein genauer Nachbau) */
  private drawBlocks(
    g: Phaser.GameObjects.Graphics,
    r: { x0: number; x1: number; y0: number; y1: number },
    deco: Uint8Array,
  ) {
    const { map } = this.data_;
    const hw = (TILE_W / 2) * 0.8;
    const hh = (TILE_H / 2) * 0.8;
    for (let s = r.x0 + r.y0; s <= r.x1 + r.y1; s++) {
      for (let x = Math.max(r.x0, s - r.y1); x <= Math.min(r.x1, s - r.y0); x++) {
        const y = s - x;
        if (deco[idx(map, x, y)] !== 5) continue;
        const { sx, sy } = tileToScreen(x, y);
        const hash = (x * 73856093) ^ (y * 19349663);
        const H = 22 + (Math.abs(hash) % 3) * 8;
        const roof = [0xa8503c, 0x6f7b85, 0x8a3e2e][Math.abs(hash >> 3) % 3]!;
        const quad = (pts: number[], c: number) => {
          g.fillStyle(c, 1);
          g.beginPath();
          g.moveTo(pts[0]!, pts[1]!);
          for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!);
          g.closePath();
          g.fillPath();
        };
        quad([sx - hw, sy, sx, sy + hh, sx, sy + hh - H, sx - hw, sy - H], 0xe8e2d4);
        quad([sx, sy + hh, sx + hw, sy, sx + hw, sy - H, sx, sy + hh - H], 0xcdc6b6);
        quad([sx - hw, sy - H, sx, sy + hh - H, sx + hw, sy - H, sx, sy - hh - H], roof);
      }
    }
  }

  /** Güterhalle (Stufe 0.19): Holzschuppen über 2 × 2 Kacheln mit Satteldach und Kisten davor */
  private drawHall(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const f = 0.9;
    const c = (tx: number, ty: number) => tileToScreen(tx, ty);
    const back = c(x - 1, y - 1);
    const right = c(x, y - 1);
    const front = c(x, y);
    const left = c(x - 1, y);
    const L = { x: left.sx - hw * f, y: left.sy };
    const F = { x: front.sx, y: front.sy + hh * f };
    const R = { x: right.sx + hw * f, y: right.sy };
    const B = { x: back.sx, y: back.sy - hh * f };
    const H = 40;
    const poly = (pts: { x: number; y: number }[], col: number) => {
      g.fillStyle(col, 1);
      g.beginPath();
      g.moveTo(pts[0]!.x, pts[0]!.y);
      for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
      g.closePath();
      g.fillPath();
    };
    const up = (p: { x: number; y: number }, d = H) => ({ x: p.x, y: p.y - d });
    const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    });
    poly([L, F, up(F), up(L)], 0x9a6b43);
    poly([F, R, up(R), up(F)], 0x7d5535);
    // Satteldach: First von der Mitte links-hinten zur Mitte vorne-rechts
    const r1 = up(mid(L, B), H + 26);
    const r2 = up(mid(F, R), H + 26);
    poly([up(L), up(F), r2, r1], 0x6f7b85);
    poly([up(F), up(R), r2], 0x5b6670);
    // großes Tor
    const d = mid(F, R);
    poly(
      [
        { x: d.x - 14, y: d.y + 6 },
        { x: d.x + 14, y: d.y - 6 },
        { x: d.x + 14, y: d.y - 34 },
        { x: d.x - 14, y: d.y - 22 },
      ],
      0x4a3322,
    );
    // Kisten
    for (const [k, col] of [
      [0, 0xc8a060],
      [1, 0xb38a4e],
      [2, 0xc8a060],
    ] as const) {
      const bx = F.x - 30 + k * 12;
      const by = F.y - 4 - k * 2;
      g.fillStyle(col, 1);
      g.fillRect(bx, by - 10, 10, 10);
      g.lineStyle(1, 0x6e4a2a, 1);
      g.strokeRect(bx, by - 10, 10, 10);
    }
  }

  /** Flugplatz (Stufe 0.18): graue Landebahn mit Mittellinie, kleines Gebäude mit Turm am Anfang */
  private drawAirfield(g: Phaser.GameObjects.Graphics, h: House) {
    const [w, d] = sizeOf("flugplatz", h.rot);
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    const c = (tx: number, ty: number) => tileToScreen(tx, ty);
    const back = c(h.x - w + 1, h.y - d + 1);
    const right = c(h.x, h.y - d + 1);
    const front = c(h.x, h.y);
    const left = c(h.x - w + 1, h.y);
    const pts = [
      { x: left.sx - hw, y: left.sy },
      { x: front.sx, y: front.sy + hh },
      { x: right.sx + hw, y: right.sy },
      { x: back.sx, y: back.sy - hh },
    ];
    g.fillStyle(0x6d7378, 1);
    g.beginPath();
    g.moveTo(pts[0]!.x, pts[0]!.y);
    for (const p of pts.slice(1)) g.lineTo(p.x, p.y);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0xf2f2ee, 1);
    g.strokePath();
    // Mittellinie gestrichelt
    const rw = runway(h);
    const n = Math.round(Math.hypot(rw.end.x - rw.start.x, rw.end.y - rw.start.y));
    g.lineStyle(4, 0xffffff, 1);
    for (let k = 1; k < n; k += 2) {
      const a = c(
        rw.start.x + ((rw.end.x - rw.start.x) * k) / n,
        rw.start.y + ((rw.end.y - rw.start.y) * k) / n,
      );
      const b = c(
        rw.start.x + ((rw.end.x - rw.start.x) * (k + 0.6)) / n,
        rw.start.y + ((rw.end.y - rw.start.y) * (k + 0.6)) / n,
      );
      g.lineBetween(a.sx, a.sy, b.sx, b.sy);
    }
    // Abfertigungsgebäude mit kleinem Turm auf der Eingangskachel
    const { sx, sy } = front;
    const bw = hw * 0.6;
    const bh = hh * 0.6;
    const H = 26;
    const quad = (q: number[], col: number) => {
      g.fillStyle(col, 1);
      g.beginPath();
      g.moveTo(q[0]!, q[1]!);
      for (let i = 2; i < q.length; i += 2) g.lineTo(q[i]!, q[i + 1]!);
      g.closePath();
      g.fillPath();
    };
    quad([sx - bw, sy, sx, sy + bh, sx, sy + bh - H, sx - bw, sy - H], 0xeef1f3);
    quad([sx, sy + bh, sx + bw, sy, sx + bw, sy - H, sx, sy + bh - H], 0xd3d9de);
    quad([sx - bw, sy - H, sx, sy + bh - H, sx + bw, sy - H, sx, sy - bh - H], 0x5a6b78);
    g.fillStyle(0xd3d9de, 1);
    g.fillRect(sx - 5, sy - H - 30, 10, 30);
    g.fillStyle(0x7fb3d5, 1);
    g.fillRect(sx - 9, sy - H - 40, 18, 10);
    g.fillStyle(0x5a6b78, 1);
    g.fillRect(sx - 10, sy - H - 43, 20, 3);
    // Windsack
    g.fillStyle(0x555555, 1);
    g.fillRect(sx + bw + 6, sy - 34, 2, 34);
    g.fillStyle(0xff7a1a, 1);
    g.fillTriangle(sx + bw + 8, sy - 34, sx + bw + 8, sy - 26, sx + bw + 24, sy - 31);
  }

  /** Leuchtturm: rot-weiß gestreifter Turm mit Laterne und Leuchtfeuer */
  private drawLighthouse(g: Phaser.GameObjects.Graphics, sx: number, sy: number) {
    const H = 120;
    const bands = 6;
    for (let k = 0; k < bands; k++) {
      const y0 = sy - (H * k) / bands;
      const y1 = sy - (H * (k + 1)) / bands;
      const w0 = 16 - (6 * k) / bands;
      const w1 = 16 - (6 * (k + 1)) / bands;
      g.fillStyle(k % 2 ? 0xf6f6f2 : 0xc8333a, 1);
      g.beginPath();
      g.moveTo(sx - w0, y0);
      g.lineTo(sx + w0, y0);
      g.lineTo(sx + w1, y1);
      g.lineTo(sx - w1, y1);
      g.closePath();
      g.fillPath();
    }
    const top = sy - H;
    g.fillStyle(0x333333, 1);
    g.fillRect(sx - 13, top - 3, 26, 4);
    g.fillStyle(0xffe066, 1);
    g.fillRect(sx - 7, top - 15, 14, 12);
    g.fillStyle(0xc8333a, 1);
    g.fillTriangle(sx - 10, top - 15, sx + 10, top - 15, sx, top - 26);
    // Leuchtfeuer
    g.fillStyle(0xfff3a0, 0.35);
    g.fillTriangle(sx + 7, top - 9, sx + 90, top - 30, sx + 90, top + 12);
  }

  /** Strand: Übergänge, Abschnitt-Ränder, Strandkörbe, Verleih und Aufsicht */
  private drawBeach(
    g: Phaser.GameObjects.Graphics,
    r: { x0: number; x1: number; y0: number; y1: number },
    baskets: boolean,
  ) {
    const w = this.data_.world;
    const inR = (x: number, y: number) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    // Übergang: Holzsteg aus Bohlen
    for (const c of w.crossings.values()) {
      if (!inR(c.x, c.y)) continue;
      const { sx, sy } = tileToScreen(c.x, c.y);
      g.fillStyle(0xb98a55, 1);
      g.beginPath();
      g.moveTo(sx, sy - hh * 0.8);
      g.lineTo(sx + hw * 0.8, sy);
      g.lineTo(sx, sy + hh * 0.8);
      g.lineTo(sx - hw * 0.8, sy);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 0x7a5532, 1);
      for (let k = -2; k <= 2; k++) {
        const f = k * 0.16;
        g.lineBetween(
          sx - hw * 0.4 + f * hw,
          sy - hh * 0.4 - f * hh,
          sx + hw * 0.4 + f * hw,
          sy + hh * 0.4 - f * hh,
        );
      }
    }
    for (const sec of w.sections.values()) {
      if (!sec.tiles.some((t) => inR(t.x, t.y))) continue;
      const own = new Set(sec.tiles.map((t) => `${t.x},${t.y}`));
      const has = (x: number, y: number) => own.has(`${x},${y}`);
      // heller Rand nur außen
      g.lineStyle(3, 0xffffff, 0.75);
      for (const t of sec.tiles) {
        const { sx, sy } = tileToScreen(t.x, t.y);
        const top = [sx, sy - hh] as const;
        const right = [sx + hw, sy] as const;
        const bottom = [sx, sy + hh] as const;
        const left = [sx - hw, sy] as const;
        if (!has(t.x - 1, t.y)) g.lineBetween(...left, ...top);
        if (!has(t.x, t.y - 1)) g.lineBetween(...top, ...right);
        if (!has(t.x + 1, t.y)) g.lineBetween(...right, ...bottom);
        if (!has(t.x, t.y + 1)) g.lineBetween(...bottom, ...left);
      }
      const items: { x: number; y: number; draw: () => void }[] = [];
      if (sec.rental && baskets) {
        for (const b of basketSpots(sec)) {
          if (sec.rental && Math.hypot(b.x - sec.rental.x, b.y - sec.rental.y) < 0.35) continue;
          if (sec.guard && Math.hypot(b.x - sec.guard.x, b.y - sec.guard.y) < 0.35) continue;
          items.push({ x: b.x, y: b.y, draw: () => this.basket(g, b.x, b.y) });
        }
      }
      if (sec.rental) {
        const t = sec.rental;
        items.push({ x: t.x, y: t.y, draw: () => this.kiosk(g, t.x, t.y) });
      }
      if (sec.guard) {
        const t = sec.guard;
        items.push({ x: t.x, y: t.y, draw: () => this.tower(g, t.x, t.y) });
      }
      items.sort((a, b) => a.x + a.y - (b.x + b.y));
      for (const it of items) it.draw();
    }
  }

  /** Strandkorb: Kasten mit gestreiftem Dach */
  private basket(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    const { sx, sy } = tileToScreen(x, y);
    g.fillStyle(0x000000, 0.18);
    g.fillEllipse(sx + 3, sy + 2, 18, 7);
    g.fillStyle(0xe9dcc0, 1);
    g.fillRect(sx - 7, sy - 14, 14, 14);
    g.fillStyle(0x2e6fb5, 1);
    g.fillRect(sx - 8, sy - 22, 16, 9);
    g.fillStyle(0xffffff, 1);
    g.fillRect(sx - 3, sy - 22, 3, 9);
    g.fillRect(sx + 3, sy - 22, 3, 9);
  }

  /** Strandkorbverleih: kleine Bude mit Markise */
  private kiosk(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    const { sx, sy } = tileToScreen(x, y);
    g.fillStyle(0x000000, 0.2);
    g.fillEllipse(sx + 4, sy + 4, 46, 16);
    g.fillStyle(0xf4f1e6, 1);
    g.fillRect(sx - 18, sy - 30, 36, 30);
    g.fillStyle(0x3b2a1e, 1);
    g.fillRect(sx - 6, sy - 18, 12, 18);
    for (let k = 0; k < 6; k++) {
      g.fillStyle(k % 2 ? 0xffffff : 0x2e6fb5, 1);
      g.fillRect(sx - 22 + k * 7.4, sy - 40, 7.4, 11);
    }
  }

  /** Badeaufsicht: Turm auf Stelzen mit Fahne */
  private tower(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    const { sx, sy } = tileToScreen(x, y);
    g.fillStyle(0x000000, 0.2);
    g.fillEllipse(sx + 4, sy + 3, 36, 12);
    g.lineStyle(4, 0x7a5532, 1);
    g.lineBetween(sx - 12, sy, sx - 9, sy - 34);
    g.lineBetween(sx + 12, sy, sx + 9, sy - 34);
    g.fillStyle(0xd8342c, 1);
    g.fillRect(sx - 15, sy - 54, 30, 22);
    g.fillStyle(0xffffff, 1);
    g.fillRect(sx - 15, sy - 46, 30, 5);
    g.lineStyle(2, 0x333333, 1);
    g.lineBetween(sx + 12, sy - 54, sx + 12, sy - 82);
    g.fillStyle(0xf4c542, 1);
    g.fillRect(sx + 12, sy - 82, 16, 7);
    g.fillStyle(0xd8342c, 1);
    g.fillRect(sx + 12, sy - 75, 16, 6);
  }

  private drawPreview() {
    this.previewDirty = false;
    const g = this.previewG;
    g.clear();
    const hw = TILE_W / 2;
    const hh = TILE_H / 2;
    for (const t of this.data_.tool.preview()) {
      const { sx, sy } = tileToScreen(t.x, t.y);
      g.fillStyle(t.ok ? 0x3ccf4e : 0xe8453c, 0.5);
      g.lineStyle(4, t.ok ? 0x1f8f2e : 0xa0241c, 0.9);
      g.beginPath();
      g.moveTo(sx, sy - hh);
      g.lineTo(sx + hw, sy);
      g.lineTo(sx, sy + hh);
      g.lineTo(sx - hw, sy);
      g.closePath();
      g.fillPath();
      g.strokePath();
    }
  }
}
