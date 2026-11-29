import * as THREE from 'three';
import { applyScotopicShader } from './darkness';
import type { AnimalState } from './types';

export interface AnimalVisual {
  id: string;
  kind: AnimalState['kind'];
  root: THREE.Group;
  body: THREE.Group;
  earL?: THREE.Object3D;
  earR?: THREE.Object3D;
  tail?: THREE.Object3D;
  mats: THREE.MeshStandardMaterial[];
}

export function createAnimalVisual(
  animal: AnimalState,
  enableShadows: boolean,
): AnimalVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mats: THREE.MeshStandardMaterial[] = [];

  if (animal.kind === 'bunny') {
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xe7dfd5,
      roughness: 0.85,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xf4a7b9,
      roughness: 0.7,
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const noseMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    mats.push(furMat, innerEarMat, tailMat);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.56), furMat);
    torso.position.set(0, 0.26, 0.04);
    torso.castShadow = enableShadows;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.34), furMat);
    head.position.set(0, 0.42, -0.28);
    head.castShadow = enableShadows;

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), eyeMat);
    eyeL.position.set(-0.11, 0.46, -0.45);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), eyeMat);
    eyeR.position.set(0.11, 0.46, -0.45);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.04), noseMat);
    nose.position.set(0, 0.39, -0.46);

    const makeEar = (x: number) => {
      const ear = new THREE.Group();
      ear.position.set(x, 0.55, -0.2);
      const outer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.07), furMat);
      outer.position.y = 0.16;
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.02), innerEarMat);
      inner.position.set(0, 0.16, -0.035);
      ear.add(outer, inner);
      ear.rotation.x = 0.18;
      return ear;
    };
    const earL = makeEar(-0.09);
    const earR = makeEar(0.09);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), tailMat);
    tail.position.set(0, 0.28, 0.36);

    const hindL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.26), furMat);
    hindL.position.set(-0.16, 0.09, 0.18);
    const hindR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.26), furMat);
    hindR.position.set(0.16, 0.09, 0.18);
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.12), furMat);
    frontL.position.set(-0.13, 0.09, -0.18);
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.12), furMat);
    frontR.position.set(0.13, 0.09, -0.18);

    body.add(torso, head, eyeL, eyeR, nose, earL, earR, tail, hindL, hindR, frontL, frontR);
    mats.forEach((m) => applyScotopicShader(m));
    return { id: animal.id, kind: animal.kind, root, body, earL, earR, tail, mats };
  }

  if (animal.kind === 'fox') {
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    mats.push(coatMat, whiteMat, darkMat);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.9), coatMat);
    torso.position.set(0, 0.42, 0);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.26), whiteMat);
    chest.position.set(0, 0.38, -0.36);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.42), coatMat);
    head.position.set(0, 0.62, -0.52);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), darkMat);
    snout.position.set(0, 0.56, -0.78);
    const tail = new THREE.Group();
    tail.position.set(0, 0.46, 0.46);
    const tailBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.58), coatMat);
    tailBody.position.set(0, 0.08, 0.25);
    const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), whiteMat);
    tailTip.position.set(0, 0.08, 0.56);
    tail.add(tailBody, tailTip);

    for (const [lx, lz] of [[-0.14, -0.32], [0.14, -0.32], [-0.14, 0.32], [0.14, 0.32]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), darkMat);
      leg.position.set(lx, 0.17, lz);
      body.add(leg);
    }
    body.add(torso, chest, head, snout, tail);
    mats.forEach((m) => applyScotopicShader(m));
    return { id: animal.id, kind: animal.kind, root, body, tail, mats };
  }

  // Woodland Stag
  const stagMat = new THREE.MeshStandardMaterial({ color: 0x785032, roughness: 0.82 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe5dcc5, roughness: 0.65 });
  mats.push(stagMat, antlerMat);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 1.48), stagMat);
  torso.position.set(0, 1.05, 0);
  torso.castShadow = enableShadows;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.36), stagMat);
  neck.position.set(0, 1.48, -0.62);
  neck.rotation.x = 0.25;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.54), stagMat);
  head.position.set(0, 1.78, -0.84);

  for (const s of [-1, 1]) {
    const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.58, 5), antlerMat);
    a1.position.set(s * 0.22, 2.15, -0.78);
    a1.rotation.z = -s * 0.42;
    const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.36, 5), antlerMat);
    a2.position.set(s * 0.38, 2.28, -0.88);
    a2.rotation.x = 0.45;
    body.add(a1, a2);
  }
  for (const [lx, lz] of [[-0.22, -0.52], [0.22, -0.52], [-0.22, 0.52], [0.22, 0.52]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), stagMat);
    leg.position.set(lx, 0.42, lz);
    body.add(leg);
  }
  body.add(torso, neck, head);
  mats.forEach((m) => applyScotopicShader(m));
  return { id: animal.id, kind: animal.kind, root, body, mats };
}

export function updateAnimalVisual(
  vis: AnimalVisual,
  animal: AnimalState,
  elapsed: number,
): void {
  vis.root.visible = animal.alive;
  if (!animal.alive) return;

  vis.root.position.set(animal.x, animal.y, animal.z);
  vis.body.rotation.y = animal.yaw;

  // Bunny realistic hop arc + ear twitch
  if (animal.kind === 'bunny') {
    const hop = Math.abs(Math.sin(animal.hopPhase)) * (animal.fleeTimer > 0 ? 0.46 : 0.24);
    vis.body.position.y = hop;
    vis.body.rotation.x = Math.cos(animal.hopPhase) * 0.16;
    if (vis.earL && vis.earR) {
      const twitch = Math.sin(elapsed * 8.5 + animal.hopPhase) * 0.14;
      vis.earL.rotation.z = 0.12 + twitch;
      vis.earR.rotation.z = -0.12 - twitch;
    }
  } else {
    vis.body.position.y = Math.abs(Math.sin(animal.hopPhase)) * 0.12;
    if (vis.tail) {
      vis.tail.rotation.y = Math.sin(elapsed * 7) * 0.25;
    }
  }

  for (const m of vis.mats) {
    if (animal.hitFlashTimer > 0) {
      m.emissive.setHex(0xef4444);
      m.emissiveIntensity = 1.2;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }
}
