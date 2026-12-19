import * as THREE from "three";

// Einfaches Low-Poly-Männchen (eigene Figur): Kopf, Körper, Arme, Beine; etwa 1,7 m groß.

export interface Figure {
  group: THREE.Group;
  animate(dt: number, speed: number): void;
}

export function buildFigure(): Figure {
  const group = new THREE.Group();
  const mat = (c: string) => new THREE.MeshLambertMaterial({ color: c });
  const skin = mat("#f2c9a0");
  const shirt = mat("#e8553e");
  const pants = mat("#2f5d9e");
  const shoes = mat("#3b3330");
  const hair = mat("#6b4428");

  const box = (w: number, h: number, d: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.castShadow = true;
    return mesh;
  };
  const body = box(0.42, 0.55, 0.24, shirt);
  body.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), skin);
  head.position.y = 1.58;
  head.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    hair,
  );
  cap.position.y = 1.6;
  group.add(body, head, cap);

  const limb = (
    x: number,
    y: number,
    len: number,
    w: number,
    m: THREE.Material,
    foot?: THREE.Material,
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const l = box(w, len, w, m);
    l.position.y = -len / 2;
    pivot.add(l);
    if (foot) {
      const f = box(w + 0.02, 0.08, w + 0.12, foot);
      f.position.set(0, -len + 0.02, 0.05);
      pivot.add(f);
    }
    group.add(pivot);
    return pivot;
  };
  const legL = limb(-0.11, 0.86, 0.8, 0.15, pants, shoes);
  const legR = limb(0.11, 0.86, 0.8, 0.15, pants, shoes);
  const armL = limb(-0.29, 1.36, 0.55, 0.11, shirt);
  const armR = limb(0.29, 1.36, 0.55, 0.11, shirt);
  // Hände
  for (const arm of [armL, armR]) {
    const hand = box(0.11, 0.1, 0.11, skin);
    hand.position.y = -0.6;
    arm.add(hand);
  }

  // nach dem Boden zeichnen (der Boden schreibt keine Tiefe, siehe tileMesh.ts)
  group.traverse((o) => (o.renderOrder = 40));
  let phase = 0;
  return {
    group,
    animate(dt, speed) {
      phase += dt * (speed > 0.1 ? 3 + speed * 1.6 : 0);
      const swing = speed > 0.1 ? Math.min(0.75, 0.35 + speed * 0.1) : 0;
      const s = Math.sin(phase) * swing;
      legL.rotation.x = s;
      legR.rotation.x = -s;
      armL.rotation.x = -s * 0.8;
      armR.rotation.x = s * 0.8;
      body.position.y = 1.12 + Math.abs(Math.cos(phase)) * swing * 0.04;
    },
  };
}
