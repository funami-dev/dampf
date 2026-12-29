import * as THREE from "three";

/** Himmel, Sonne, Mond, Sterne, Wolken, Regen, Schnee und Dampf. Alles folgt der Kamera. */

export interface HimmelLage {
  /** Sonnenhöhe −1..1 */
  sonne: number;
  /** Sonnenrichtung (Azimut, Bogenmaß) */
  azimut: number;
  licht: number;
  wolken: number;
  nebel: number;
  regen: number;
  schnee: number;
  wind: number;
  /** 0..1, sanftes Aufhellen bei Gewitter */
  blitz: number;
  imTunnel: boolean;
}

const c = (h: string) => new THREE.Color(h);
const TAG_OBEN = c("#5e8fc4");
const TAG_HORIZONT = c("#c9dbe6");
const ABEND_HORIZONT = c("#e7a46c");
const NACHT_OBEN = c("#0b1220");
const NACHT_HORIZONT = c("#1c2636");
const GRAU = c("#9aa3a8");
const GRAU_NACHT = c("#1b1f24");

export class Himmel3D {
  readonly gruppe = new THREE.Group();
  private kuppel: THREE.Mesh;
  private uni = {
    uOben: { value: new THREE.Color() },
    uHorizont: { value: new THREE.Color() },
    uSonneDir: { value: new THREE.Vector3() },
    uSonneFarbe: { value: new THREE.Color() },
  };
  private sterne: THREE.Points;
  private mond: THREE.Mesh;
  private wolken: THREE.Group;
  private wolkenMat: THREE.MeshBasicMaterial;
  private regen: THREE.LineSegments;
  private regenPos: Float32Array;
  private schnee: THREE.Points;
  private schneePos: Float32Array;
  readonly sonnenLicht = new THREE.DirectionalLight("#ffffff", 1);
  readonly hemi = new THREE.HemisphereLight("#cfe0f0", "#5a5a48", 0.6);
  readonly horizont = new THREE.Color();

  constructor(private scene: THREE.Scene) {
    const geo = new THREE.SphereGeometry(900, 24, 16);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uni,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `uniform vec3 uOben; uniform vec3 uHorizont; uniform vec3 uSonneDir; uniform vec3 uSonneFarbe; varying vec3 vDir;
        void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uHorizont, uOben, pow(max(h,0.0), 0.55));
          float s = max(dot(d, normalize(uSonneDir)), 0.0);
          col += uSonneFarbe * (pow(s, 900.0) * 1.2 + pow(s, 12.0) * 0.18);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.kuppel = new THREE.Mesh(geo, mat);
    this.kuppel.renderOrder = -10;
    this.kuppel.frustumCulled = false;
    this.gruppe.add(this.kuppel);

    // Sterne
    const sp: number[] = [];
    let seed = 3;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const u = r() * Math.PI * 2;
      const v = Math.acos(r() * 0.95);
      sp.push(Math.sin(v) * Math.cos(u) * 850, Math.cos(v) * 850, Math.sin(v) * Math.sin(u) * 850);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.sterne = new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        color: "#ffffff",
        size: 1.6,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0,
        fog: false,
        depthWrite: false,
      }),
    );
    this.sterne.frustumCulled = false;
    this.gruppe.add(this.sterne);
    this.mond = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({
        color: "#e8ecf2",
        fog: false,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.gruppe.add(this.mond);

    // Wolken
    this.wolkenMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false,
    });
    this.wolken = new THREE.Group();
    const kugel = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 26; i++) {
      const w = new THREE.Group();
      const n = 3 + Math.floor(r() * 4);
      for (let j = 0; j < n; j++) {
        const m = new THREE.Mesh(kugel, this.wolkenMat);
        const s = 30 + r() * 30;
        m.scale.set(s * 1.8, s * 0.35, s);
        m.position.set((j - n / 2) * 45 + r() * 15, r() * 8, r() * 30);
        w.add(m);
      }
      const a = r() * Math.PI * 2;
      const d = 150 + r() * 550;
      w.position.set(Math.cos(a) * d, 260 + r() * 120, Math.sin(a) * d);
      w.userData.schwelle = r();
      this.wolken.add(w);
    }
    this.gruppe.add(this.wolken);

    // Regen
    const N = 1400;
    this.regenPos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = (r() - 0.5) * 60;
      const y = r() * 30;
      const z = (r() - 0.5) * 60;
      this.regenPos.set([x, y, z, x, y - 0.6, z], i * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(this.regenPos, 3));
    this.regen = new THREE.LineSegments(
      rg,
      new THREE.LineBasicMaterial({ color: "#b9c6cf", transparent: true, opacity: 0 }),
    );
    this.regen.frustumCulled = false;
    scene.add(this.regen);
    const M = 1600;
    this.schneePos = new Float32Array(M * 3);
    for (let i = 0; i < M; i++)
      this.schneePos.set([(r() - 0.5) * 70, r() * 30, (r() - 0.5) * 70], i * 3);
    const sng = new THREE.BufferGeometry();
    sng.setAttribute("position", new THREE.BufferAttribute(this.schneePos, 3));
    this.schnee = new THREE.Points(
      sng,
      new THREE.PointsMaterial({ color: "#ffffff", size: 0.09, transparent: true, opacity: 0 }),
    );
    this.schnee.frustumCulled = false;
    scene.add(this.schnee);

    scene.add(this.gruppe, this.sonnenLicht, this.sonnenLicht.target, this.hemi);
    scene.fog = new THREE.Fog("#c9dbe6", 60, 700);
  }

  aktualisieren(l: HimmelLage, kamera: THREE.Vector3, richtung: number, dt: number, zeit: number) {
    this.gruppe.position.copy(kamera);
    const tag = l.licht;
    const daemmer = Math.max(0, 1 - Math.abs(l.sonne) / 0.18) * (l.sonne > -0.2 ? 1 : 0);
    const oben = NACHT_OBEN.clone().lerp(TAG_OBEN, tag);
    const hor = NACHT_HORIZONT.clone()
      .lerp(TAG_HORIZONT, tag)
      .lerp(ABEND_HORIZONT, daemmer * 0.6 * (1 - l.wolken * 0.7));
    const grau = GRAU_NACHT.clone().lerp(GRAU, tag);
    oben.lerp(grau, l.wolken * 0.85);
    hor.lerp(grau, l.wolken * 0.6);
    // Nebel: alles verschwimmt im Grau des Horizonts
    oben.lerp(hor, l.nebel * 0.85);
    if (l.blitz > 0) {
      oben.lerp(c("#c8ccd8"), l.blitz * 0.35);
      hor.lerp(c("#c8ccd8"), l.blitz * 0.35);
    }
    this.uni.uOben.value.copy(oben);
    this.uni.uHorizont.value.copy(hor);
    const elev = Math.asin(Math.max(-1, Math.min(1, l.sonne)));
    const dir = new THREE.Vector3(
      Math.cos(elev) * Math.sin(l.azimut),
      Math.sin(elev),
      Math.cos(elev) * Math.cos(l.azimut),
    );
    this.uni.uSonneDir.value.copy(dir);
    this.uni.uSonneFarbe.value
      .set(daemmer > 0.3 ? "#ffb070" : "#fff4dc")
      .multiplyScalar((1 - l.wolken * 0.9) * (l.sonne > -0.05 ? 1 : 0));

    // Nebel und Horizontfarbe
    const fog = this.scene.fog as THREE.Fog;
    const nebel = Math.max(l.nebel, l.regen * 0.4, l.schnee * 0.5);
    fog.color.copy(hor);
    fog.near = l.imTunnel ? 2 : 30 - nebel * 25;
    fog.far = l.imTunnel ? 40 : 750 - nebel * 600;
    if (l.imTunnel) fog.color.set("#0b0a09");
    this.horizont.copy(fog.color);

    // Licht
    const mondDir = dir.clone().multiplyScalar(-1);
    if (l.sonne > -0.05) {
      this.sonnenLicht.position.copy(kamera).addScaledVector(dir, 200);
      this.sonnenLicht.color.set(daemmer > 0.3 ? "#ffc89a" : "#fff6e8");
      this.sonnenLicht.intensity = (0.35 + tag * 1.5) * (1 - l.wolken * 0.6);
    } else {
      this.sonnenLicht.position.copy(kamera).addScaledVector(mondDir, 200);
      this.sonnenLicht.color.set("#9fb2d6");
      this.sonnenLicht.intensity = 0.25 * (1 - l.wolken * 0.7);
    }
    this.sonnenLicht.target.position.copy(kamera);
    this.hemi.color.copy(oben).lerp(c("#ffffff"), 0.3);
    this.hemi.groundColor.set(tag > 0.5 ? "#5a5a48" : "#1c1d22");
    this.hemi.intensity = 0.35 + tag * 0.9 + l.blitz * 0.6;
    if (l.imTunnel) {
      this.sonnenLicht.intensity *= 0.05;
      this.hemi.intensity *= 0.12;
    }

    // Sterne und Mond
    const nacht = 1 - tag;
    (this.sterne.material as THREE.PointsMaterial).opacity =
      Math.max(0, nacht - 0.25) * (1 - l.wolken) * 1.2;
    this.sterne.rotation.y = zeit * 0.0004;
    this.mond.position.copy(mondDir).multiplyScalar(800);
    this.mond.lookAt(0, 0, 0);
    (this.mond.material as THREE.MeshBasicMaterial).opacity =
      Math.max(0, nacht - 0.2) * (1 - l.wolken * 0.9);

    // Wolken: ziehen langsam mit dem Wind
    // Wolken: etwas heller als der Himmel, bei viel Bewölkung grauer
    this.wolkenMat.color.copy(hor).lerp(c("#ffffff"), 0.25 + tag * 0.45 - l.wolken * 0.3);
    if (daemmer > 0.2) this.wolkenMat.color.lerp(c("#e7b08f"), daemmer * 0.35);
    for (const w of this.wolken.children) {
      w.visible = w.userData.schwelle < 0.25 + l.wolken * 0.9;
      w.position.x += dt * (2 + l.wind * 14) * Math.cos(richtung + 1);
      w.position.z += dt * (2 + l.wind * 14) * Math.sin(richtung + 1);
      const d = Math.hypot(w.position.x, w.position.z);
      if (d > 750)
        w.position.multiplyScalar(-0.9).setY(260 + (w.userData.schwelle as number) * 120);
    }
    this.wolkenMat.opacity = (0.75 + l.wolken * 0.2) * (1 - l.nebel * 0.85);

    // Regen
    const rm = this.regen.material as THREE.LineBasicMaterial;
    rm.opacity = Math.min(0.55, l.regen * 0.6) * (l.imTunnel ? 0 : 1);
    this.regen.visible = rm.opacity > 0.01;
    if (this.regen.visible) {
      const fall = 14 * dt;
      const schraeg = l.wind * 6 * dt;
      const sx = Math.cos(richtung) * schraeg;
      const sz = -Math.sin(richtung) * schraeg;
      const lx = l.wind * 0.5;
      const p = this.regenPos;
      for (let i = 0; i < p.length; i += 6) {
        let y = p[i + 1]! - fall;
        let x = p[i]! + sx;
        let z = p[i + 2]! + sz;
        if (y < -4) y += 30;
        if (x > 30) x -= 60;
        if (x < -30) x += 60;
        if (z > 30) z -= 60;
        if (z < -30) z += 60;
        p[i] = x;
        p[i + 1] = y;
        p[i + 2] = z;
        p[i + 3] = x - Math.cos(richtung) * lx;
        p[i + 4] = y - 0.7;
        p[i + 5] = z + Math.sin(richtung) * lx;
      }
      this.regen.position.set(kamera.x, kamera.y - 8, kamera.z);
      this.regen.geometry.attributes.position!.needsUpdate = true;
    }
    const smat = this.schnee.material as THREE.PointsMaterial;
    smat.opacity = Math.min(0.9, l.schnee) * (l.imTunnel ? 0 : 1);
    this.schnee.visible = smat.opacity > 0.01;
    if (this.schnee.visible) {
      const p = this.schneePos;
      for (let i = 0; i < p.length; i += 3) {
        let y = p[i + 1]! - 1.2 * dt;
        let x = p[i]! + Math.sin(zeit * 0.7 + i) * 0.3 * dt + l.wind * 2 * dt;
        if (y < -4) y += 30;
        if (x > 35) x -= 70;
        p[i] = x;
        p[i + 1] = y;
      }
      this.schnee.position.set(kamera.x, kamera.y - 8, kamera.z);
      this.schnee.geometry.attributes.position!.needsUpdate = true;
    }
  }
}

/** Dampf aus dem Schornstein: weiche Wolken, die in der Welt stehen bleiben und aufsteigen. */
export class Dampf {
  private n = 70;
  private pos: Float32Array;
  private alter: Float32Array;
  private groesse: Float32Array;
  private hell: Float32Array;
  readonly punkte: THREE.Points;
  private naechster = 0;
  private mat: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene) {
    this.pos = new Float32Array(this.n * 3);
    this.alter = new Float32Array(this.n).fill(99);
    this.groesse = new Float32Array(this.n);
    this.hell = new Float32Array(this.n);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("alter", new THREE.BufferAttribute(this.alter, 1));
    g.setAttribute("groesse", new THREE.BufferAttribute(this.groesse, 1));
    g.setAttribute("hell", new THREE.BufferAttribute(this.hell, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uLicht: { value: 1 }, uHoehe: { value: 800 } },
      vertexShader: `attribute float alter; attribute float groesse; attribute float hell; varying float vA; varying float vH; uniform float uHoehe;
        void main(){ vA = alter; vH = hell; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = groesse * uHoehe / max(-mv.z, 0.5); }`,
      fragmentShader: `varying float vA; varying float vH; uniform float uLicht;
        void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d) * smoothstep(0.0, 0.4, vA) * clamp(1.0 - vA / 7.0, 0.0, 1.0) * 0.4;
          vec3 col = mix(vec3(0.85), vec3(0.98), 1.0 - d) * mix(0.25, 1.0, uLicht) * vH;
          gl_FragColor = vec4(col, a); }`,
    });
    this.punkte = new THREE.Points(g, this.mat);
    this.punkte.frustumCulled = false;
    scene.add(this.punkte);
  }

  /** p = Weltposition des Schornsteins, takt = Dampfstöße */
  schritt(
    dt: number,
    p: THREE.Vector3,
    takt: boolean,
    dunkel: number,
    licht: number,
    wind: THREE.Vector3,
    hoehe: number,
  ) {
    this.mat.uniforms.uLicht!.value = licht;
    this.mat.uniforms.uHoehe!.value = hoehe;
    if (takt) {
      const i = this.naechster;
      this.naechster = (this.naechster + 1) % this.n;
      this.pos.set([p.x, p.y, p.z], i * 3);
      this.alter[i] = 0;
      this.groesse[i] = 1.4;
      this.hell[i] = 1 - dunkel * 0.6;
    }
    for (let i = 0; i < this.n; i++) {
      if (this.alter[i]! > 8) continue;
      this.alter[i]! += dt;
      this.groesse[i]! += dt * 2.2;
      this.pos[i * 3]! += wind.x * dt;
      this.pos[i * 3 + 1]! += dt * (2.2 - this.alter[i]! * 0.2);
      this.pos[i * 3 + 2]! += wind.z * dt;
    }
    const g = this.punkte.geometry;
    g.attributes.position!.needsUpdate = true;
    g.attributes.alter!.needsUpdate = true;
    g.attributes.groesse!.needsUpdate = true;
    g.attributes.hell!.needsUpdate = true;
  }
}
