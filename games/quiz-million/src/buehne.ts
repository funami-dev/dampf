/**
 * Bühne im Dampf-Stil (Canvas 2D): heller Hintergrund, Vorhang, Publikum und die Moderatorfigur
 * Professor Uhu. Alles per Code gezeichnet, keine Bilddateien.
 */

export type Laune = "neutral" | "spannung" | "freude" | "traurig" | "jubel";

interface Konfetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  c: string;
  w: number;
}

const FARBEN = ["#ff9f1c", "#2bb673", "#6b3fa0", "#e5484d", "#3fa7f5", "#ffd23f"];

export class Buehne {
  readonly canvas = document.createElement("canvas");
  private ctx = this.canvas.getContext("2d")!;
  laune: Laune = "neutral";
  /** Platzhalter-Element für Professor Uhu, null = nicht zeigen */
  uhu: HTMLElement | null = null;
  private konfetti: Konfetti[] = [];
  private t0 = performance.now();

  constructor(private root: HTMLElement) {
    this.canvas.className = "qm-bg";
    this.canvas.setAttribute("aria-hidden", "true");
    root.prepend(this.canvas);
    const loop = () => {
      this.zeichnen();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  feiern(menge = 160) {
    const w = this.root.clientWidth;
    for (let i = 0; i < menge; i++)
      this.konfetti.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 300,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1.5 + Math.random() * 2.5,
        r: Math.random() * Math.PI,
        c: FARBEN[i % FARBEN.length]!,
        w: 5 + Math.random() * 6,
      });
  }
  stoppeFeier() {
    this.konfetti = [];
  }

  private zeichnen() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    if (w === 0 || h === 0) return;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const c = this.ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = (performance.now() - this.t0) / 1000;
    this.hintergrund(c, w, h, t);
    if (this.uhu?.isConnected) {
      const a = this.uhu.getBoundingClientRect();
      const b = this.root.getBoundingClientRect();
      this.professor(c, new DOMRect(a.x - b.x, a.y - b.y, a.width, a.height), t);
    }
    this.konfettiZeichnen(c, h);
  }

  private hintergrund(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#fff7e8");
    g.addColorStop(1, "#ffe3c2");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // weiche Scheinwerfer
    for (const [x, ph] of [
      [0.3, 0],
      [0.7, 1.7],
    ] as const) {
      const cx = w * x + Math.sin(t * 0.4 + ph) * w * 0.05;
      const rg = c.createRadialGradient(cx, h * 0.35, 10, cx, h * 0.35, Math.max(w, h) * 0.45);
      rg.addColorStop(0, "rgba(255,255,255,0.55)");
      rg.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = rg;
      c.fillRect(0, 0, w, h);
    }
    // Vorhang links und rechts
    const breit = Math.min(90, w * 0.08);
    for (const seite of [0, 1]) {
      const x0 = seite ? w - breit : 0;
      const vg = c.createLinearGradient(x0, 0, x0 + breit, 0);
      vg.addColorStop(seite ? 1 : 0, "#b8336a");
      vg.addColorStop(seite ? 0 : 1, "#e0558f");
      c.fillStyle = vg;
      c.beginPath();
      c.moveTo(x0, 0);
      c.lineTo(x0 + breit, 0);
      const innen = seite ? x0 : x0 + breit;
      const aussen = seite ? x0 + breit : x0;
      c.quadraticCurveTo(innen + (seite ? 1 : -1) * breit * 0.3, h * 0.5, innen, h);
      c.lineTo(aussen, h);
      c.closePath();
      c.fill();
      c.strokeStyle = "rgba(120,20,60,0.25)";
      c.lineWidth = 2;
      for (let k = 1; k < 4; k++) {
        const fx = x0 + (breit * k) / 4;
        c.beginPath();
        c.moveTo(fx, 0);
        c.quadraticCurveTo(fx + (seite ? 1 : -1) * 8, h * 0.5, fx, h);
        c.stroke();
      }
    }
    // Volant oben
    c.fillStyle = "#c93d78";
    const bogen = 40;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, 0);
    c.lineTo(w, 14);
    for (let x = w; x > 0; x -= bogen) c.quadraticCurveTo(x - bogen / 2, 34, x - bogen, 14);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffd23f";
    for (let x = bogen / 2; x < w; x += bogen) {
      c.beginPath();
      c.arc(x, 27, 3, 0, Math.PI * 2);
      c.fill();
    }
    // Publikum unten
    const reihe = Math.min(54, h * 0.09);
    const farben = ["#6b3fa0", "#3fa7f5", "#2bb673", "#ff9f1c", "#e5484d", "#8a5a44"];
    c.globalAlpha = 0.35;
    for (let r = 0; r < 2; r++) {
      const y = h - reihe * (r === 0 ? 0.35 : 0.9);
      for (let i = 0, x = (r ? 14 : 0) + 10; x < w; i++, x += 30) {
        const hop = this.laune === "jubel" ? Math.abs(Math.sin(t * 6 + i)) * 8 : 0;
        c.fillStyle = farben[(i + r * 3) % farben.length]!;
        c.beginPath();
        c.arc(x, y - hop, 11, 0, Math.PI * 2);
        c.fill();
        c.fillRect(x - 13, y + 8 - hop, 26, 30);
      }
    }
    c.globalAlpha = 1;
  }

  private professor(c: CanvasRenderingContext2D, rect: DOMRect, t: number) {
    const s = Math.min(rect.width, rect.height) / 200;
    if (s <= 0) return;
    const laune = this.laune;
    const hop = laune === "jubel" ? Math.abs(Math.sin(t * 5)) * 10 : Math.sin(t * 1.6) * 2;
    c.save();
    c.translate(rect.x + rect.width / 2, rect.y + rect.height / 2 + 10 * s - hop * s);
    c.scale(s, s);
    // Flügel
    const flap =
      laune === "jubel" ? Math.sin(t * 10) * 0.5 - 0.6 : laune === "spannung" ? -0.2 : 0.15;
    for (const seite of [-1, 1]) {
      c.save();
      c.translate(seite * 52, 10);
      c.rotate(seite * flap);
      c.fillStyle = "#7a4f2c";
      c.beginPath();
      c.ellipse(seite * 10, 25, 20, 46, seite * 0.25, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    // Körper
    c.fillStyle = "#9a6638";
    c.beginPath();
    c.ellipse(0, 20, 62, 78, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#f3d9b1";
    c.beginPath();
    c.ellipse(0, 38, 40, 52, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#d8b98b";
    c.lineWidth = 2.5;
    for (let row = 0; row < 3; row++)
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.arc(k * 16 + (row % 2) * 8 - 4, 30 + row * 16, 7, 0.15 * Math.PI, 0.85 * Math.PI);
        c.stroke();
      }
    // Ohrbüschel
    c.fillStyle = "#7a4f2c";
    for (const seite of [-1, 1]) {
      c.beginPath();
      c.moveTo(seite * 30, -50);
      c.lineTo(seite * 52, -82);
      c.lineTo(seite * 50, -40);
      c.closePath();
      c.fill();
    }
    // Augen
    const blink = t % 4.2 < 0.12;
    for (const seite of [-1, 1]) {
      const ex = seite * 24;
      const ey = -28;
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(ex, ey, laune === "spannung" ? 21 : 19, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#2a2140";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(ex, ey, 22, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "#2a2140";
      if (blink) {
        c.fillRect(ex - 12, ey - 2, 24, 4);
      } else if (laune === "freude" || laune === "jubel") {
        c.lineWidth = 5;
        c.beginPath();
        c.arc(ex, ey + 6, 10, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else {
        const look = laune === "traurig" ? 5 : Math.sin(t * 0.7) * 3;
        c.beginPath();
        c.arc(ex + look * 0.6, ey + (laune === "traurig" ? 5 : 1), 8, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(ex + look * 0.6 + 3, ey - 2, 2.5, 0, Math.PI * 2);
        c.fill();
      }
      // Augenbrauen
      c.strokeStyle = "#5a3a1e";
      c.lineWidth = 5;
      c.beginPath();
      const tr = laune === "traurig" ? 1 : laune === "spannung" ? -0.6 : 0;
      c.moveTo(ex - 14, ey - 30 + seite * tr * -6);
      c.lineTo(ex + 14, ey - 30 + seite * tr * 6);
      c.stroke();
    }
    // Brille-Steg
    c.strokeStyle = "#2a2140";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-3, -30);
    c.lineTo(3, -30);
    c.stroke();
    // Schnabel
    c.fillStyle = "#ff9f1c";
    c.beginPath();
    c.moveTo(-9, -10);
    c.lineTo(9, -10);
    c.lineTo(0, laune === "jubel" || laune === "freude" ? 8 : 4);
    c.closePath();
    c.fill();
    // Fliege
    c.fillStyle = "#e5484d";
    c.beginPath();
    c.moveTo(0, 10);
    c.lineTo(-22, -1);
    c.lineTo(-22, 21);
    c.closePath();
    c.moveTo(0, 10);
    c.lineTo(22, -1);
    c.lineTo(22, 21);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(0, 10, 5, 0, Math.PI * 2);
    c.fillStyle = "#b8303a";
    c.fill();
    // Füße
    c.fillStyle = "#ff9f1c";
    for (const seite of [-1, 1]) {
      c.beginPath();
      c.ellipse(seite * 22, 96, 14, 6, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  private konfettiZeichnen(c: CanvasRenderingContext2D, h: number) {
    if (!this.konfetti.length) return;
    for (const k of this.konfetti) {
      k.x += k.vx;
      k.y += k.vy;
      k.r += 0.08;
      c.save();
      c.translate(k.x, k.y);
      c.rotate(k.r);
      c.fillStyle = k.c;
      c.fillRect(-k.w / 2, -k.w / 4, k.w, k.w / 2);
      c.restore();
    }
    this.konfetti = this.konfetti.filter((k) => k.y < h + 20);
  }
}
