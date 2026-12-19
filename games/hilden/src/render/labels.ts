import * as THREE from "three";
import type { Label, Place } from "../logic/city.ts";

// Beschriftungen als DOM-Elemente über dem Bild: Straßen erst nah, Flächen/Orte schon von weiter
// weg, nie überlappend (wichtigere zuerst, bereits sichtbare bleiben bevorzugt stehen).

interface Item {
  kind: "s" | "p" | "e" | "w" | "o";
  text: string;
  x: number;
  y: number;
  a: number;
  prio: number;
  maxDist: number;
  el: HTMLElement | null;
  shown: boolean;
}

const MAX_DIST = { s: 950, p: 2600, e: 1800, w: 2400, o: 4200 } as const;
/** Zu Fuß: nur was in der Nähe ist, wie Straßenschilder */
const WALK_DIST = { s: 130, p: 110, e: 90, w: 90, o: 45 } as const;
const BASE_PRIO = { o: 0, w: 20, p: 30, e: 40, s: 100 } as const;

export class Labels {
  private items: Item[];
  private v = new THREE.Vector3();
  private w = new THREE.Vector3();
  visible = 0;

  constructor(
    private root: HTMLElement,
    labels: Label[],
    places: Place[],
  ) {
    this.items = [
      ...places.filter((p) => p.star).map((p) => this.item("o", `★ ${p.n}`, p.x, p.y, 0, 0)),
      ...labels.map((l) => this.item(l.t, l.n, l.x, l.y, l.a ?? 0, l.p ?? 0)),
    ];
  }

  private item(kind: Item["kind"], text: string, x: number, y: number, a: number, p: number): Item {
    return {
      kind,
      text,
      x,
      y,
      a,
      prio: BASE_PRIO[kind] + p,
      maxDist: MAX_DIST[kind],
      el: null,
      shown: false,
    };
  }

  update(camera: THREE.PerspectiveCamera, width: number, height: number, walking = false) {
    const lift = walking ? 2.8 : 0.5;
    const cam = camera.position;
    const cands: { it: Item; sx: number; sy: number; ang: number; box: number[]; score: number }[] =
      [];
    for (const it of this.items) {
      const dx = it.x - cam.x;
      const dz = -it.y - cam.z;
      const dist = Math.hypot(dx, dz, cam.y);
      if (dist > (walking ? WALK_DIST[it.kind] : it.maxDist)) continue;
      this.v.set(it.x, lift, -it.y).project(camera);
      if (this.v.z > 1 || Math.abs(this.v.x) > 1.1 || Math.abs(this.v.y) > 1.1) continue;
      const sx = (this.v.x * 0.5 + 0.5) * width;
      const sy = (-this.v.y * 0.5 + 0.5) * height;
      let ang = 0;
      if (it.kind === "s" && !walking) {
        const r = (it.a * Math.PI) / 180;
        this.w.set(it.x + Math.cos(r) * 10, lift, -(it.y + Math.sin(r) * 10)).project(camera);
        const ex = (this.w.x * 0.5 + 0.5) * width;
        const ey = (-this.w.y * 0.5 + 0.5) * height;
        ang = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
        if (ang > 90) ang -= 180;
        if (ang < -90) ang += 180;
      }
      const tw = it.text.length * (it.kind === "s" ? 6.4 : 7.2) + 10;
      const th = it.kind === "s" ? 15 : 18;
      const r = (ang * Math.PI) / 180;
      const hw = (Math.abs(Math.cos(r)) * tw + Math.abs(Math.sin(r)) * th) / 2;
      const hh = (Math.abs(Math.sin(r)) * tw + Math.abs(Math.cos(r)) * th) / 2;
      const box = [sx - hw, sy - hh, sx + hw, sy + hh];
      cands.push({ it, sx, sy, ang, box, score: it.prio + dist / 200 - (it.shown ? 15 : 0) });
    }
    cands.sort((a, b) => a.score - b.score);
    const placed: number[][] = [];
    const show = new Set<Item>();
    for (const c of cands) {
      if (placed.length >= 45) break;
      const [x0, y0, x1, y1] = c.box as [number, number, number, number];
      if (placed.some(([a, b, cc, d]) => x0 < cc! && x1 > a! && y0 < d! && y1 > b!)) continue;
      placed.push(c.box);
      show.add(c.it);
      if (!c.it.el) {
        const el = document.createElement("div");
        el.className = `hi-label hi-label-${c.it.kind}`;
        el.textContent = c.it.text;
        c.it.el = el;
      }
      if (!c.it.el.isConnected) this.root.append(c.it.el);
      c.it.el.style.transform = `translate(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px) translate(-50%, -50%) rotate(${c.ang.toFixed(1)}deg)`;
    }
    for (const it of this.items) {
      it.shown = show.has(it);
      if (!it.shown && it.el?.isConnected) it.el.remove();
    }
    this.visible = show.size;
  }

  /** Sichtbare Beschriftungen (für Tests) */
  shownTexts(): string[] {
    return this.items.filter((i) => i.shown).map((i) => i.text);
  }
}
