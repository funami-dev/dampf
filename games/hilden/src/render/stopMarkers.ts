import * as THREE from "three";
import type { StopMarker } from "../logic/stops.ts";

// Von weiter oben (Version 2.4): kleine runde „H“-Markierungen an den Haltestellen (DOM über dem Bild).

const MAX = 60;

export class StopMarkers {
  private els = new Map<StopMarker, HTMLElement>();
  private v = new THREE.Vector3();
  /** gerade gezeigte Markierungen mit Bildschirmposition (für Antippen und Tests) */
  shown: { m: StopMarker; sx: number; sy: number }[] = [];

  constructor(
    private root: HTMLElement,
    private markers: StopMarker[],
  ) {}

  update(camera: THREE.PerspectiveCamera, width: number, height: number, on: boolean) {
    const cands: { m: StopMarker; sx: number; sy: number; d: number }[] = [];
    if (on) {
      const cam = camera.position;
      for (const m of this.markers) {
        this.v.set(m.x, 1, -m.y).project(camera);
        if (this.v.z > 1 || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05) continue;
        cands.push({
          m,
          sx: (this.v.x * 0.5 + 0.5) * width,
          sy: (-this.v.y * 0.5 + 0.5) * height,
          d: Math.hypot(m.x - cam.x, -m.y - cam.z),
        });
      }
      cands.sort((a, b) => a.d - b.d);
    }
    this.shown = cands.slice(0, MAX);
    const keep = new Set(this.shown.map((c) => c.m));
    for (const [m, el] of this.els)
      if (!keep.has(m)) {
        el.remove();
        this.els.delete(m);
      }
    for (const c of this.shown) {
      let el = this.els.get(c.m);
      if (!el) {
        el = document.createElement("div");
        el.className = "hi-stop";
        el.textContent = "H";
        this.root.append(el);
        this.els.set(c.m, el);
      }
      el.style.transform = `translate(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  /** Markierung nahe dem Bildschirmpunkt (relativ zur Bühne) */
  at(x: number, y: number, r = 26): StopMarker | null {
    let best: StopMarker | null = null;
    let bestD = r;
    for (const c of this.shown) {
      const d = Math.hypot(c.sx - x, c.sy - y);
      if (d < bestD) {
        bestD = d;
        best = c.m;
      }
    }
    return best;
  }
}
