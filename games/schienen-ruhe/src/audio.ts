/**
 * Klänge ohne Audiodateien (SR-AK-10). Drei Regler: Fahrt, Natur, Musik. Draußen ist alles
 * lauter und heller, im Salon gedämpft, bei offenem Fenster dazwischen.
 */

export interface KlangLage {
  /** 0 = Salon zu, ~0,55 = Fenster offen, 1 = draußen */
  draussen: number;
  /** 0..1: Führerstand (noch lauter, Feuer) */
  lok: number;
  tempo: number;
  kruemmung: number;
  bruecke: boolean;
  tunnel: boolean;
  wind: number;
  regen: number;
  donner: number;
  tag: number;
  vogel: number;
  grillen: number;
  moewen: number;
  ofen: number;
  feuer: number;
  tee: "aus" | "kocht" | "pfeift" | "fertig";
  platte: boolean;
}

export interface Lautstaerke {
  fahrt: number;
  natur: number;
  musik: number;
  stumm: boolean;
}

export class Klang {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private aussen!: GainNode;
  private aussenFilter!: BiquadFilterNode;
  private innen!: GainNode;
  private bus!: { fahrt: GainNode; natur: GainNode; musik: GainNode };
  private rauschen!: AudioBuffer;
  private roll!: { g: GainNode; f: BiquadFilterNode };
  private quietsch!: { g: GainNode; f: BiquadFilterNode };
  private zisch!: GainNode;
  private wind!: { g: GainNode; f: BiquadFilterNode };
  private regenG!: { g: GainNode; f: BiquadFilterNode };
  private dach!: GainNode;
  private echo!: { g: GainNode; d: DelayNode };
  private kessel!: { o: OscillatorNode; g: GainNode };
  private ofenG!: GainNode;
  private naechsteUhr = 0;
  private naechsterVogel = 0;
  private naechsteGrille = 0;
  private naechsteMoewe = 0;
  private naechsterDonner = 0;
  private naechsteNote = 0;
  private akkord = 0;
  private knistern = 0;
  private gedaempft = false;
  vol: Lautstaerke = { fahrt: 0.8, natur: 0.8, musik: 0.6, stumm: false };

  /** muss nach einer Berührung aufgerufen werden */
  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    const komp = ctx.createDynamicsCompressor();
    komp.threshold.value = -14;
    komp.ratio.value = 3;
    this.master.connect(komp).connect(ctx.destination);
    this.aussenFilter = ctx.createBiquadFilter();
    this.aussenFilter.type = "lowpass";
    this.aussen = ctx.createGain();
    this.aussen.connect(this.aussenFilter).connect(this.master);
    this.innen = ctx.createGain();
    this.innen.connect(this.master);
    // Tunnel-Echo
    const d = ctx.createDelay(1);
    d.delayTime.value = 0.09;
    const fb = ctx.createGain();
    fb.gain.value = 0.45;
    const eg = ctx.createGain();
    eg.gain.value = 0;
    d.connect(fb).connect(d);
    d.connect(eg).connect(this.aussen);
    this.echo = { g: eg, d };
    const mk = (ziel: AudioNode) => {
      const g = ctx.createGain();
      g.connect(ziel);
      return g;
    };
    this.bus = { fahrt: mk(this.aussen), natur: mk(this.aussen), musik: mk(this.innen) };
    this.bus.fahrt.connect(d);

    // Rauschen (braun-rosa)
    const len = ctx.sampleRate * 3;
    this.rauschen = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.rauschen.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b = (b + 0.04 * w) / 1.04;
      data[i] = b * 3.2 + w * 0.12;
    }
    const dauer = (ziel: AudioNode, typ: BiquadFilterType, freq: number, q = 0.7) => {
      const src = ctx.createBufferSource();
      src.buffer = this.rauschen;
      src.loop = true;
      src.playbackRate.value = 0.9 + Math.random() * 0.2;
      const f = ctx.createBiquadFilter();
      f.type = typ;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(ziel);
      src.start();
      return { g, f };
    };
    this.roll = dauer(this.bus.fahrt, "lowpass", 220);
    this.quietsch = dauer(this.bus.fahrt, "bandpass", 3400, 18);
    this.zisch = dauer(this.bus.fahrt, "highpass", 3000).g;
    this.wind = dauer(this.bus.natur, "lowpass", 500);
    this.regenG = dauer(this.bus.natur, "highpass", 1200);
    // Regen aufs Dach: innen hörbar
    this.dach = dauer(this.innen, "bandpass", 900, 0.8).g;
    this.ofenG = dauer(this.innen, "lowpass", 300).g;
    const o = ctx.createOscillator();
    o.frequency.value = 1700;
    const kg = ctx.createGain();
    kg.gain.value = 0;
    o.connect(kg).connect(this.innen);
    o.start();
    this.kessel = { o, g: kg };
    this.setzeLautstaerke(this.vol);
  }

  setzeLautstaerke(v: Lautstaerke) {
    this.vol = v;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.bus.fahrt.gain.setTargetAtTime(v.fahrt, t, 0.1);
    this.bus.natur.gain.setTargetAtTime(v.natur, t, 0.1);
    this.bus.musik.gain.setTargetAtTime(v.musik, t, 0.1);
    this.masterSetzen();
  }

  /** bei Fokusverlust leiser */
  daempfen(an: boolean) {
    this.gedaempft = an;
    this.masterSetzen();
  }
  private masterSetzen() {
    if (!this.ctx) return;
    const z = this.vol.stumm ? 0 : this.gedaempft ? 0.12 : 0.9;
    this.master.gain.setTargetAtTime(z, this.ctx.currentTime, 0.3);
  }

  private stoss(
    ziel: AudioNode,
    wann: number,
    freq: number,
    dauer: number,
    laut: number,
    typ: BiquadFilterType = "bandpass",
    q = 1,
  ) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.rauschen;
    const f = ctx.createBiquadFilter();
    f.type = typ;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, wann);
    g.gain.linearRampToValueAtTime(laut, wann + Math.min(0.02, dauer * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, wann + dauer);
    src.connect(f).connect(g).connect(ziel);
    src.start(wann, Math.random() * 2);
    src.stop(wann + dauer + 0.05);
  }
  private ton(
    ziel: AudioNode,
    wann: number,
    freq: number,
    dauer: number,
    laut: number,
    typ: OscillatorType = "sine",
    gleiten?: number,
    angriff = 0.01,
  ) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = typ;
    o.frequency.setValueAtTime(freq, wann);
    if (gleiten) o.frequency.exponentialRampToValueAtTime(gleiten, wann + dauer);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, wann);
    g.gain.linearRampToValueAtTime(laut, wann + angriff);
    g.gain.exponentialRampToValueAtTime(0.0005, wann + dauer);
    o.connect(g).connect(ziel);
    o.start(wann);
    o.stop(wann + dauer + 0.05);
  }

  /** „ta-tamm“ am Schienenstoß; je Fahrzeug zwei Achsen */
  schienenstoss(bruecke: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    const achsen = [0, 0.28, 1.45, 1.73, 3.0, 3.28];
    for (const [i, a] of achsen.entries()) {
      const laut = (i % 2 ? 0.5 : 0.38) * (1 - a * 0.12);
      this.stoss(
        this.bus.fahrt,
        t + a,
        bruecke ? 260 : 900,
        bruecke ? 0.35 : 0.16,
        laut,
        "bandpass",
        1.4,
      );
      this.ton(
        this.bus.fahrt,
        t + a,
        bruecke ? 70 : 110,
        bruecke ? 0.4 : 0.18,
        laut * 0.5,
        "sine",
        55,
      );
    }
  }

  /** ein Dampfstoß „tschuff“ */
  dampfstoss(feuer: number, tunnel: boolean, betont: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const laut = (0.1 + feuer * 0.1) * (tunnel ? 1.3 : 1) * (betont ? 1.15 : 0.8);
    this.stoss(this.bus.fahrt, t, 480 + Math.random() * 80, 0.45, laut, "bandpass", 0.9);
    this.stoss(this.bus.fahrt, t, 1800, 0.25, laut * 0.35, "highpass");
  }

  /** Pfeife: weicher Dreiklang mit leichtem Vibrato */
  pfeife(laut = 0.22) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.02;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 1600;
    f.connect(this.bus.fahrt);
    for (const fr of [392, 494, 587]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = fr;
      const vib = ctx.createOscillator();
      vib.frequency.value = 5;
      const vg = ctx.createGain();
      vg.gain.value = fr * 0.006;
      vib.connect(vg).connect(o.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(laut / 3, t + 0.25);
      g.gain.setValueAtTime(laut / 3, t + 1.5);
      g.gain.linearRampToValueAtTime(0, t + 2.2);
      o.connect(g).connect(f);
      o.start(t);
      vib.start(t);
      o.stop(t + 2.3);
      vib.stop(t + 2.3);
    }
    this.stoss(this.bus.fahrt, t, 2500, 2.2, 0.08, "highpass");
  }

  /** Holz oder Kohle nachlegen */
  nachlegen() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 4; i++)
      this.stoss(this.innen, t + i * 0.12, 600 + i * 200, 0.12, 0.25, "bandpass", 2);
    this.knistern = 3;
  }
  klick(laut = 0.15) {
    if (!this.ctx) return;
    this.stoss(this.innen, this.ctx.currentTime, 2400, 0.05, laut, "bandpass", 3);
  }
  /** Gießen: leises Plätschern */
  giessen() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++)
      this.ton(
        this.innen,
        t + i * 0.09 + Math.random() * 0.04,
        900 + Math.random() * 900,
        0.08,
        0.05,
        "sine",
        500,
      );
  }
  seite() {
    if (!this.ctx) return;
    this.stoss(this.innen, this.ctx.currentTime, 3500, 0.35, 0.08, "highpass");
  }

  /** jedes Bild aufrufen */
  schritt(l: KlangLage, zeit: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const aussen = l.draussen;
    // draußen: lauter und heller; Führerstand noch lauter
    this.aussen.gain.setTargetAtTime(0.32 + aussen * 0.68 + l.lok * 0.2, t, 0.4);
    this.aussenFilter.frequency.setTargetAtTime(
      l.tunnel ? 1400 : 700 + aussen * aussen * 9000,
      t,
      0.4,
    );
    this.innen.gain.setTargetAtTime(1 - aussen * 0.75, t, 0.4);
    this.echo.g.gain.setTargetAtTime(l.tunnel ? 0.6 : 0, t, 0.3);

    const roll = 0.25 + (l.bruecke ? 0.2 : 0) + (l.tunnel ? 0.25 : 0);
    this.roll.g.gain.setTargetAtTime(roll, t, 0.3);
    this.roll.f.frequency.setTargetAtTime(l.bruecke ? 140 : 220, t, 0.3);
    const q = Math.max(0, Math.abs(l.kruemmung) * 450 - 0.55);
    this.quietsch.g.gain.setTargetAtTime(q * 0.05 * (0.6 + 0.4 * Math.sin(zeit * 3.1)), t, 0.2);
    this.zisch.gain.setTargetAtTime(0.025 + l.lok * 0.05, t, 0.3);
    this.wind.g.gain.setTargetAtTime(0.05 + l.wind * 0.55 * (l.tunnel ? 0.2 : 1), t, 0.5);
    this.wind.f.frequency.setTargetAtTime(
      300 + l.wind * 700 + Math.sin(zeit * 0.4) * 150 * l.wind,
      t,
      0.5,
    );
    this.regenG.g.gain.setTargetAtTime(l.tunnel ? 0 : l.regen * 0.35, t, 0.6);
    this.dach.gain.setTargetAtTime(l.tunnel ? 0 : l.regen * 0.25, t, 0.6);
    this.ofenG.gain.setTargetAtTime(l.ofen * 0.05, t, 0.5);
    const pf = l.tee === "pfeift" ? 0.07 : 0;
    this.kessel.g.gain.setTargetAtTime(pf, t, 0.3);
    this.kessel.o.frequency.setTargetAtTime(
      l.tee === "pfeift" ? 1750 + Math.sin(zeit * 9) * 40 : 1500,
      t,
      0.2,
    );

    // Uhr (innen)
    if (zeit >= this.naechsteUhr) {
      this.naechsteUhr = zeit + 1;
      this.stoss(this.innen, t, 3800, 0.03, 0.035, "bandpass", 6);
    }
    // Ofen knistert
    if (Math.random() < (l.ofen * 0.9 + this.knistern) * 0.02)
      this.stoss(
        this.innen,
        t,
        1500 + Math.random() * 2500,
        0.04,
        0.06 + Math.random() * 0.06,
        "bandpass",
        4,
      );
    if (Math.random() < l.lok * l.feuer * 0.04)
      this.stoss(this.bus.fahrt, t, 1200 + Math.random() * 2500, 0.05, 0.08, "bandpass", 4);
    this.knistern = Math.max(0, this.knistern - 0.016);
    // Vögel
    if (l.vogel > 0.05 && !l.tunnel && zeit >= this.naechsterVogel) {
      this.naechsterVogel = zeit + 1.5 + (Math.random() * 6) / l.vogel;
      const f = 2600 + Math.random() * 1800;
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++)
        this.ton(
          this.bus.natur,
          t + i * 0.13,
          f,
          0.09,
          0.03 * l.vogel,
          "sine",
          f * (1.2 + Math.random() * 0.3),
        );
    }
    if (l.grillen > 0.05 && !l.tunnel && zeit >= this.naechsteGrille) {
      this.naechsteGrille = zeit + 0.45 + Math.random() * 0.4;
      for (let i = 0; i < 3; i++)
        this.ton(this.bus.natur, t + i * 0.045, 4400, 0.03, 0.012 * l.grillen, "sine");
    }
    if (l.moewen > 0.05 && !l.tunnel && zeit >= this.naechsteMoewe) {
      this.naechsteMoewe = zeit + 4 + (Math.random() * 10) / l.moewen;
      for (let i = 0; i < 3; i++)
        this.ton(this.bus.natur, t + i * 0.32, 1500, 0.28, 0.025 * l.moewen, "sawtooth", 900, 0.05);
    }
    if (l.donner > 0.3 && zeit >= this.naechsterDonner) {
      this.naechsterDonner = zeit + 18 + Math.random() * 30;
      this.stoss(this.bus.natur, t + 0.5, 90, 5, 0.35 * l.donner, "lowpass");
      this.stoss(this.bus.natur, t + 1.2, 60, 6, 0.3 * l.donner, "lowpass");
    }
    // Plattenspieler: ruhige Akkorde in C-Dur/a-Moll, dazu leises Knistern
    if (l.platte) {
      if (zeit >= this.naechsteNote) {
        const akk = [
          [220, 261.6, 329.6],
          [174.6, 220, 261.6],
          [196, 246.9, 293.7],
          [164.8, 196, 246.9],
        ][this.akkord % 4]!;
        this.akkord++;
        this.naechsteNote = zeit + 4;
        for (const f of akk) this.ton(this.bus.musik, t, f, 4.4, 0.05, "triangle", undefined, 0.6);
        const mel = [523.3, 587.3, 659.3, 784, 880];
        for (let i = 0; i < 4; i++)
          if (Math.random() < 0.7)
            this.ton(
              this.bus.musik,
              t + i * 1 + Math.random() * 0.1,
              mel[Math.floor(Math.random() * mel.length)]!,
              1.3,
              0.03,
              "sine",
              undefined,
              0.02,
            );
      }
      if (Math.random() < 0.15) this.stoss(this.bus.musik, t, 5000, 0.01, 0.02, "highpass");
    }
  }
}
