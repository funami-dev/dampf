import * as THREE from "three";
import {
  BloomEffect,
  BrightnessContrastEffect,
  HueSaturationEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  BlendFunction,
  RenderPass,
  SMAAEffect,
  SMAAPreset,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { N8AOPostPass } from "n8ao";
import { HIMMEL_EBENE, type Himmel3D } from "./himmel3d.ts";

/**
 * Realistische Grafik: Tone Mapping (AgX), Bloom, SMAA, Vignette, Filmkorn, Tiefenunschärfe,
 * Schatten, Ambient Occlusion, Umgebungslicht aus dem Himmel und Höhennebel; dazu Grafikstufen.
 */

export type Stufe = "einfach" | "mittel" | "hoch";
export type Wahl = "auto" | Stufe;

export interface StufenWerte {
  schatten: number; // Größe der Schattenkarte, 0 = aus
  schattenRadius: number; // Meter um den Zug
  ao: "" | "halb" | "voll";
  gras: { anzahl: number; breite: number; hinten: number; vorne: number };
  pixel: number; // höchstes Pixelverhältnis
}

export const STUFEN: Record<Stufe, StufenWerte> = {
  einfach: {
    schatten: 0,
    schattenRadius: 0,
    ao: "",
    gras: { anzahl: 0, breite: 0, hinten: 0, vorne: 0 },
    pixel: 1.25,
  },
  mittel: {
    schatten: 1024,
    schattenRadius: 32,
    ao: "halb",
    gras: { anzahl: 2600, breite: 9, hinten: 1, vorne: 2 },
    pixel: 1.5,
  },
  hoch: {
    schatten: 2048,
    schattenRadius: 60,
    ao: "voll",
    gras: { anzahl: 7000, breite: 18, hinten: 2, vorne: 4 },
    pixel: 2,
  },
};

/** Höhennebel: Dinge weiter oben (Hügelkuppen) sind weniger verschleiert als der Talgrund. */
function hoehenNebel() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex =
    "#ifdef USE_FOG\n varying float vFogDepth;\n varying float vFogHoehe;\n#endif";
  C.fog_vertex =
    "#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogHoehe = (modelMatrix * vec4(position, 1.0)).y;\n#endif";
  C.fog_pars_fragment =
    "#ifdef USE_FOG\n uniform vec3 fogColor;\n varying float vFogDepth;\n varying float vFogHoehe;\n #ifdef FOG_EXP2\n  uniform float fogDensity;\n #else\n  uniform float fogNear;\n  uniform float fogFar;\n #endif\n#endif";
  C.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
    #endif
    float fogHoch = vFogHoehe - ( cameraPosition.y - 3.0 );
    fogFactor *= 1.0 - 0.5 * smoothstep( 0.0, 90.0, fogHoch );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #endif`;
}
hoehenNebel();

export class Grafik {
  wahl: Wahl;
  stufe: Stufe;
  fokus = false;
  private composer: EffectComposer | null = null;
  private dof: DepthOfFieldEffect | null = null;
  private ao: N8AOPostPass | null = null;
  private fokusDist = 30;
  private langsam = 0;
  private abkuehlen = 0;
  private bisUmgebung = 0;
  private cubeRT: THREE.WebGLCubeRenderTarget;
  private cubeCam: THREE.CubeCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLCubeRenderTarget | null = null;
  private lesePuffer = new Uint16Array(32 * 4);
  /** wird aufgerufen, wenn sich Schatten an- oder ausschalten (Materialien neu übersetzen) */
  beiWechsel: () => void = () => {};

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private kamera: THREE.PerspectiveCamera,
    private himmel: Himmel3D,
    private mobil: boolean,
    wahl: Wahl,
  ) {
    this.wahl = wahl;
    this.stufe = wahl === "auto" ? (mobil ? "einfach" : "mittel") : wahl;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const l = himmel.sonnenLicht;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.05;
    l.shadow.camera.near = 1;
    l.shadow.camera.far = 420;
    // Umgebungslicht: der Himmel allein, klein aufgenommen
    this.cubeRT = new THREE.WebGLCubeRenderTarget(32, {
      type: THREE.HalfFloatType,
      generateMipmaps: false,
    });
    this.cubeCam = new THREE.CubeCamera(0.5, 1000, this.cubeRT);
    for (const c of this.cubeCam.children) c.layers.set(HIMMEL_EBENE);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    scene.environmentIntensity = 0.7;
    this.anwenden();
  }

  get werte(): StufenWerte {
    return STUFEN[this.stufe];
  }

  setzeWahl(w: Wahl) {
    this.wahl = w;
    this.stufe = w === "auto" ? (this.mobil ? "einfach" : "mittel") : w;
    this.langsam = 0;
    this.anwenden();
  }
  setzeFokus(an: boolean) {
    this.fokus = an;
    this.aufbauen();
  }

  private anwenden() {
    const w = this.werte;
    const l = this.himmel.sonnenLicht;
    const vorher = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = w.schatten > 0;
    l.castShadow = w.schatten > 0;
    if (w.schatten > 0) {
      l.shadow.mapSize.set(w.schatten, w.schatten);
      l.shadow.map?.dispose();
      l.shadow.map = null;
      const c = l.shadow.camera;
      c.left = c.bottom = -w.schattenRadius;
      c.right = c.top = w.schattenRadius;
      c.updateProjectionMatrix();
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w.pixel));
    if (vorher !== this.renderer.shadowMap.enabled) this.beiWechsel();
    this.aufbauen();
  }

  /** Kette der Bildeffekte neu aufbauen (robuster als einzelne Durchgänge umzuschalten) */
  aufbauen() {
    this.composer?.dispose();
    const w = this.werte;
    const c = new EffectComposer(this.renderer, { frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(this.scene, this.kamera));
    this.ao = null;
    if (w.ao) {
      const ao = new N8AOPostPass(this.scene, this.kamera, 1, 1);
      ao.setQualityMode(w.ao === "voll" ? "Medium" : "Performance");
      ao.configuration.halfRes = w.ao === "halb";
      ao.configuration.aoRadius = 1.6;
      ao.configuration.distanceFalloff = 0.6;
      ao.configuration.intensity = 2.2;
      ao.configuration.gammaCorrection = false;
      c.addPass(ao);
      this.ao = ao;
    }
    this.dof = null;
    if (this.fokus) {
      this.dof = new DepthOfFieldEffect(this.kamera, {
        focusDistance: this.fokusDist,
        focusRange: 4,
        bokehScale: this.mobil ? 1.6 : 2.6,
      });
      c.addPass(new EffectPass(this.kamera, this.dof));
    }
    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 1.0,
      luminanceSmoothing: 0.3,
      intensity: 0.55,
      radius: 0.7,
    });
    const ton = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.42 });
    const korn = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN });
    korn.blendMode.opacity.value = 0.045;
    // AgX ist sehr neutral: etwas Sättigung und Kontrast zurückgeben
    const farbe = new HueSaturationEffect({ saturation: 0.24 });
    const kontrast = new BrightnessContrastEffect({ contrast: 0.14 });
    c.addPass(new EffectPass(this.kamera, bloom, ton, farbe, kontrast, vignette, korn));
    c.addPass(new EffectPass(this.kamera, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
    this.composer = c;
    this.groesse();
  }

  groesse() {
    const s = this.renderer.getSize(new THREE.Vector2());
    this.composer?.setSize(s.x, s.y);
  }

  /** zielDist: Abstand zu dem, was in der Bildmitte liegt (für den Fokus) */
  schritt(dt: number, fps: number, zeit: number, zielDist: number) {
    // Automatisch: bei dauerhaft wenigen Bildern eine Stufe herunter
    if (this.wahl === "auto" && zeit > 8) {
      this.abkuehlen = Math.max(0, this.abkuehlen - dt);
      this.langsam = fps < 40 ? this.langsam + dt : Math.max(0, this.langsam - dt * 2);
      if (this.langsam > 6 && this.abkuehlen === 0 && this.stufe !== "einfach") {
        this.stufe = this.stufe === "hoch" ? "mittel" : "einfach";
        this.langsam = 0;
        this.abkuehlen = 10;
        this.anwenden();
      }
    }
    if (this.dof) {
      this.fokusDist += (zielDist - this.fokusDist) * Math.min(1, dt * 4);
      this.dof.cocMaterial.focusDistance = this.fokusDist;
      this.dof.cocMaterial.focusRange = Math.max(0.5, this.fokusDist * 0.45);
    }
    // Schattenkamera folgt dem Zug, in ganzen Texeln (sonst flimmern die Kanten)
    const l = this.himmel.sonnenLicht;
    if (l.castShadow) {
      const r = this.werte.schattenRadius;
      const texel = (2 * r) / this.werte.schatten;
      const f = this.himmel.lichtRichtung.clone().negate();
      const rechts = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), f).normalize();
      const oben = new THREE.Vector3().crossVectors(f, rechts).normalize();
      const ziel = l.target.position;
      const a = ziel.dot(rechts);
      const b = ziel.dot(oben);
      const da = a - Math.round(a / texel) * texel;
      const db = b - Math.round(b / texel) * texel;
      const schieb = rechts.multiplyScalar(-da).addScaledVector(oben, -db);
      ziel.add(schieb);
      l.position.add(schieb);
    }
    // Umgebungslicht und Horizontfarbe alle 2 s aus dem Himmel
    this.bisUmgebung -= dt;
    if (this.bisUmgebung <= 0) {
      this.bisUmgebung = 2;
      this.umgebung();
    }
  }

  private umgebung() {
    const u = (this.himmel.himmel.material as THREE.ShaderMaterial).uniforms;
    u.showSunDisc!.value = 0;
    this.cubeCam.position.copy(this.kamera.position);
    this.cubeCam.update(this.renderer, this.scene);
    u.showSunDisc!.value = 1;
    this.envRT = this.pmrem.fromCubemap(this.cubeRT.texture, this.envRT);
    this.scene.environment = this.envRT.texture;
    // Horizont: mittlere Zeile der vier Seitenflächen
    const sum = new THREE.Color(0, 0, 0);
    let n = 0;
    for (const face of [0, 1, 4, 5]) {
      this.renderer.readRenderTargetPixels(this.cubeRT, 0, 15, 32, 1, this.lesePuffer, face);
      for (let i = 0; i < 32; i++) {
        const h = THREE.DataUtils.fromHalfFloat;
        sum.r += Math.min(3, h(this.lesePuffer[i * 4]!));
        sum.g += Math.min(3, h(this.lesePuffer[i * 4 + 1]!));
        sum.b += Math.min(3, h(this.lesePuffer[i * 4 + 2]!));
        n++;
      }
    }
    if (n && Number.isFinite(sum.r)) this.himmel.horizont.setRGB(sum.r / n, sum.g / n, sum.b / n);
  }

  /** Umgebungslicht im Tunnel fast aus */
  tunnel(an: boolean) {
    this.scene.environmentIntensity = an ? 0.03 : 0.7;
  }

  zeichnen(dt: number) {
    this.composer!.render(dt);
  }
}
