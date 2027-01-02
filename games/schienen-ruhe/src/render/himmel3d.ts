import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";

/**
 * Himmel (physikalische Streuung nach Preetham, mit weichen Wolken), Sonne, Mond, Sterne, Regen,
 * Schnee und Dampf. Alles folgt der Kamera. Der Himmel liegt zusätzlich auf Ebene 1, damit er
 * allein für das Umgebungslicht aufgenommen werden kann.
 */

export const HIMMEL_EBENE = 1;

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

type SkyUniforms = Record<string, THREE.IUniform>;

export class Himmel3D {
  readonly gruppe = new THREE.Group();
  readonly himmel: Sky;
  private u: SkyUniforms;
  private sterne: THREE.Points;
  private mond: THREE.Mesh;
  private regen: THREE.LineSegments;
  private regenPos: Float32Array;
  private schnee: THREE.Points;
  private schneePos: Float32Array;
  private wolkenZeit = 0;
  readonly sonnenLicht = new THREE.DirectionalLight("#ffffff", 1);
  readonly hemi = new THREE.HemisphereLight("#cfe0f0", "#5a5a48", 0.3);
  /** Farbe des Horizonts, aus dem Himmel gemessen (setzt die Grafik) – Grundlage für den Nebel */
  readonly horizont = new THREE.Color("#b8c8d4");
  /** Richtung zum Licht (Sonne oder Mond) */
  readonly lichtRichtung = new THREE.Vector3(0, 1, 0);

  constructor(private scene: THREE.Scene) {
    this.himmel = new Sky();
    this.himmel.scale.setScalar(800);
    this.himmel.frustumCulled = false;
    this.himmel.renderOrder = -10;
    this.himmel.layers.enable(HIMMEL_EBENE);
    const mat = this.himmel.material as THREE.ShaderMaterial;
    mat.fog = false;
    Object.assign(mat.uniforms, {
      uHell: { value: 0.42 },
      uGrau: { value: new THREE.Color() },
      uBedeckt: { value: 0 },
      uNachtFarbe: { value: new THREE.Color() },
      uNebel: { value: 0 },
      uBlitz: { value: 0 },
    });
    mat.fragmentShader = mat.fragmentShader
      .replace(
        "uniform float time;",
        `uniform float time;
         uniform float uHell; uniform vec3 uGrau; uniform float uBedeckt; uniform vec3 uNachtFarbe;
         uniform float uNebel; uniform float uBlitz;`,
      )
      .replace(
        "gl_FragColor = vec4( texColor, 1.0 );",
        `texColor *= uHell;
         float ob = smoothstep( -0.05, 0.3, direction.y );
         // geschlossene Wolkendecke und Nebel: gleichmäßiges Grau, oben etwas heller
         texColor = mix( texColor, uGrau * mix( 0.9, 1.08, ob ), uBedeckt );
         texColor = mix( texColor, uGrau, uNebel * ( 1.0 - ob * 0.5 ) );
         texColor += uNachtFarbe * ( 0.55 + 0.45 * ob );
         texColor += vec3( 0.85, 0.88, 1.0 ) * uBlitz;
         gl_FragColor = vec4( texColor, 1.0 );`,
      );
    mat.needsUpdate = true;
    this.u = mat.uniforms;
    this.gruppe.add(this.himmel);

    let seed = 3;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Sterne
    const sp: number[] = [];
    for (let i = 0; i < 1100; i++) {
      const a = r() * Math.PI * 2;
      const v = Math.acos(r() * 0.95);
      sp.push(Math.sin(v) * Math.cos(a) * 700, Math.cos(v) * 700, Math.sin(v) * Math.sin(a) * 700);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.sterne = new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        color: new THREE.Color(1.6, 1.6, 1.7),
        size: 1.5,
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
      new THREE.CircleGeometry(11, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.2, 2.3, 2.5),
        fog: false,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.gruppe.add(this.mond);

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
    const nacht = 1 - tag;
    const daemmer = Math.max(0, 1 - Math.abs(l.sonne) / 0.2) * (l.sonne > -0.2 ? 1 : 0);
    const elev = Math.asin(Math.max(-1, Math.min(1, l.sonne)));
    const dir = new THREE.Vector3(
      Math.cos(elev) * Math.sin(l.azimut),
      Math.sin(elev),
      Math.cos(elev) * Math.cos(l.azimut),
    );

    // Himmel: klar = dünne Luft, bewölkt = dunstig; abends mehr Rot
    this.u.sunPosition!.value.copy(dir);
    this.u.turbidity!.value = 2.2 + l.wolken * 6 + l.nebel * 4;
    this.u.rayleigh!.value = 1.2 + daemmer * 1.6;
    this.u.mieCoefficient!.value = 0.004 + l.wolken * 0.006;
    this.u.mieDirectionalG!.value = 0.8;
    this.u.cloudCoverage!.value = Math.min(0.92, 0.12 + l.wolken * 0.78) * (1 - l.nebel * 0.8);
    this.u.cloudDensity!.value = 0.3 + l.wolken * 0.55;
    this.u.cloudElevation!.value = 0.55;
    this.wolkenZeit += dt * (1 + l.wind * 5);
    this.u.time!.value = this.wolkenZeit;
    const grau = new THREE.Color(0.5, 0.53, 0.58).multiplyScalar(0.02 + tag * 0.62);
    if (daemmer > 0)
      grau.lerp(new THREE.Color(0.45, 0.38, 0.36).multiplyScalar(0.5), daemmer * 0.3);
    (this.u.uGrau!.value as THREE.Color).copy(grau);
    this.u.uBedeckt!.value = THREE.MathUtils.smoothstep(l.wolken, 0.55, 1.0) * 0.9;
    this.u.uNebel!.value = l.nebel * 0.9;
    (this.u.uNachtFarbe!.value as THREE.Color).setRGB(0.004, 0.007, 0.016).multiplyScalar(nacht);
    this.u.uBlitz!.value = l.blitz * 0.5;

    // Nebel: Farbe vom Himmel am Horizont, Dichte nach Wetter
    const fog = this.scene.fog as THREE.Fog;
    const dunst = Math.max(l.nebel, l.regen * 0.45, l.schnee * 0.5);
    fog.color.copy(this.horizont);
    fog.near = l.imTunnel ? 2 : 40 - dunst * 35;
    fog.far = l.imTunnel ? 40 : 1150 - dunst * 1000;
    if (l.imTunnel) fog.color.set("#070605");

    // Licht: Sonne am Tag, Mond in der Nacht
    const mondDir = dir.clone().multiplyScalar(-1);
    if (l.sonne > -0.05) {
      this.lichtRichtung.copy(dir);
      this.sonnenLicht.color.set(daemmer > 0.3 ? "#ffb98a" : "#fff3e2");
      this.sonnenLicht.intensity = (0.4 + tag * 2.6) * (1 - l.wolken * 0.75) * (1 - l.nebel * 0.5);
    } else {
      this.lichtRichtung.copy(mondDir);
      this.sonnenLicht.color.set("#a4b6d8");
      this.sonnenLicht.intensity = 0.22 * (1 - l.wolken * 0.7);
    }
    if (this.lichtRichtung.y < 0.08) this.lichtRichtung.y = 0.08;
    this.lichtRichtung.normalize();
    this.sonnenLicht.position.copy(kamera).addScaledVector(this.lichtRichtung, 200);
    this.sonnenLicht.target.position.copy(kamera);
    this.hemi.color.set("#c9d8ea");
    this.hemi.groundColor.set(tag > 0.5 ? "#4f5040" : "#15161a");
    this.hemi.intensity = 0.12 + tag * 0.5 + l.blitz * 0.6;
    if (l.imTunnel) {
      this.sonnenLicht.intensity *= 0.03;
      this.hemi.intensity *= 0.1;
    }

    // Sterne und Mond
    (this.sterne.material as THREE.PointsMaterial).opacity =
      Math.max(0, nacht - 0.25) * (1 - l.wolken) * (1 - l.nebel) * 1.2;
    this.sterne.rotation.y = zeit * 0.0004;
    this.mond.position.copy(mondDir).multiplyScalar(680);
    this.mond.lookAt(0, 0, 0);
    (this.mond.material as THREE.MeshBasicMaterial).opacity =
      Math.max(0, nacht - 0.2) * (1 - l.wolken * 0.9) * (1 - l.nebel);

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
      vertexShader: `attribute float alter; attribute float groesse; attribute float hell; varying float vA; varying float vH; varying float vNah; uniform float uHoehe;
        void main(){ vA = alter; vH = hell; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = groesse * uHoehe / max(-mv.z, 0.5); vNah = smoothstep(1.5, 6.0, -mv.z); }`,
      fragmentShader: `varying float vA; varying float vH; varying float vNah; uniform float uLicht;
        void main(){ vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d) * smoothstep(0.0, 0.4, vA) * clamp(1.0 - vA / 7.0, 0.0, 1.0) * 0.4 * vNah;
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
