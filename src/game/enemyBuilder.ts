import * as THREE from 'three';
import { applyScotopicShader } from './darkness';
import type { EnemyState } from './types';
import type { WorldTextures } from './textures';

export interface EnemyVisual {
  id: string;
  kind: EnemyState['kind'];
  root: THREE.Group;
  body: THREE.Group;
  headPivot: THREE.Object3D;
  jawPivot: THREE.Object3D;
  leftLimb: THREE.Object3D;
  rightLimb: THREE.Object3D;
  tendrils: THREE.Object3D[];
  eyeMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshStandardMaterial;
  telegraphMat: THREE.MeshBasicMaterial;
  telegraphRing: THREE.Mesh;
  materialsToFlash: THREE.MeshStandardMaterial[];
}

export function createEnemyVisual(
  enemy: EnemyState,
  tex: WorldTextures,
  enableShadows: boolean,
): EnemyVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 16),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.55, 24), telegraphMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  root.add(telegraphRing);

  const materialsToFlash: THREE.MeshStandardMaterial[] = [];
  const tendrils: THREE.Object3D[] = [];
  let leftLimb: THREE.Object3D = new THREE.Group();
  let rightLimb: THREE.Object3D = new THREE.Group();
  let headPivot: THREE.Object3D = new THREE.Group();
  let jawPivot: THREE.Object3D = new THREE.Group();

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.42,
    metalness: 0.08,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xdc2626,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x1a0b0b,
    emissive: 0x450a0a,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.55,
  });
  materialsToFlash.push(boneMat, coreMat, clawMat);

  if (enemy.kind === 'watcher') {
    // NIGHTMARE GUEST_666: 3.35m gaunt void entity with exposed ribs, gaping fanged skull,
    // 6 glowing horror eyes, 4 writhing back tendrils & razor scythe claws.
    const voidMat = new THREE.MeshStandardMaterial({
      color: 0x07080c,
      map: tex.studsColor,
      roughness: 0.9,
      metalness: 0.12,
    });
    const tornCoatMat = new THREE.MeshStandardMaterial({
      color: 0x161922,
      roughness: 0.78,
      metalness: 0.15,
    });
    const bloodTrimMat = new THREE.MeshStandardMaterial({
      color: 0x5c0d0d,
      emissive: 0x3b0707,
      emissiveIntensity: 0.8,
      roughness: 0.4,
    });
    materialsToFlash.push(voidMat, tornCoatMat, bloodTrimMat);

    // Gaunt elongated spine & hollow ribcage torso
    const spineCol = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.55, 0.28), voidMat);
    spineCol.position.y = 1.75;
    spineCol.castShadow = enableShadows;

    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.44), tornCoatMat);
    shoulders.position.y = 2.42;
    shoulders.castShadow = enableShadows;

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.26, 0.42), tornCoatMat);
    pelvis.position.y = 1.05;

    // 4 pairs of exposed curved ivory ribs wrapping a pulsing red heart core
    const heartCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
    heartCore.position.set(0, 1.85, -0.05);
    body.add(heartCore);

    for (let r = 0; r < 4; r++) {
      const ry = 1.48 + r * 0.22;
      const w = 0.38 + (r === 2 ? 0.08 : 0);
      const ribL = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.36), boneMat);
      ribL.position.set(-0.22, ry, -0.04);
      ribL.rotation.z = 0.22;
      const ribR = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.36), boneMat);
      ribR.position.set(0.22, ry, -0.04);
      ribR.rotation.z = -0.22;
      body.add(ribL, ribR);
    }

    // Cracked Head & Unhinged Fanged Jaw
    headPivot = new THREE.Group();
    headPivot.position.set(0, 2.75, -0.06);

    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.72), voidMat);
    cranium.position.y = 0.28;
    cranium.castShadow = enableShadows;

    const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), bloodTrimMat);
    hatBrim.position.set(0, 0.58, 0.02);
    hatBrim.rotation.z = 0.09;
    const hatCrown = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.66), voidMat);
    hatCrown.position.set(0, 0.72, 0.02);
    hatCrown.rotation.z = 0.09;

    // 6 Asymmetrical Glowing Crimson Eyes
    const eyeCoords = [
      [-0.17, 0.34, -0.37, 0.14, 0.06],
      [0.17, 0.36, -0.37, 0.15, 0.055],
      [-0.22, 0.23, -0.37, 0.08, 0.04],
      [0.21, 0.24, -0.37, 0.09, 0.04],
      [-0.06, 0.44, -0.37, 0.06, 0.045],
      [0.07, 0.43, -0.37, 0.06, 0.045],
    ];
    for (const [ex, ey, ez, ew, eh] of eyeCoords) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, 0.04), eyeMat);
      eye.position.set(ex, ey, ez);
      headPivot.add(eye);
    }

    // Upper skull teeth
    for (let t = -2; t <= 2; t++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 4), boneMat);
      fang.rotation.x = Math.PI;
      fang.position.set(t * 0.1, 0.02, -0.34);
      headPivot.add(fang);
    }

    // Hinged unhinging lower jaw with bottom fangs
    jawPivot = new THREE.Group();
    jawPivot.position.set(0, 0.03, -0.02);
    const jawBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.62), voidMat);
    jawBox.position.set(0, -0.16, -0.06);
    jawPivot.add(jawBox);
    for (let t = -2; t <= 2; t++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.13, 4), boneMat);
      fang.position.set(t * 0.095, -0.05, -0.33);
      jawPivot.add(fang);
    }
    headPivot.add(cranium, hatBrim, hatCrown, jawPivot);

    // Skeletal elongated arms with 3 long scythe claws each
    const buildWatcherArm = (side: -1 | 1): THREE.Group => {
      const armP = new THREE.Group();
      armP.position.set(side * 0.72, 2.38, 0);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.92, 0.22), voidMat);
      upper.position.y = -0.46;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.18), tornCoatMat);
      lower.position.set(0, -1.25, -0.18);
      lower.rotation.x = -0.38;
      armP.add(upper, lower);
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.48, 4), clawMat);
        claw.rotation.x = Math.PI + 0.42;
        claw.position.set(c * 0.06, -1.78, -0.38);
        armP.add(claw);
      }
      return armP;
    };
    leftLimb = buildWatcherArm(-1);
    rightLimb = buildWatcherArm(1);

    // 4 Writhing Back Shadow Tendrils
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const tier = i % 2;
      const tp = new THREE.Group();
      tp.position.set(side * (0.28 + tier * 0.14), 2.18 - tier * 0.35, 0.22);
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), voidMat);
      seg1.position.set(side * 0.32, 0.35, 0.25);
      seg1.rotation.z = -side * (0.55 + tier * 0.28);
      seg1.rotation.x = -0.4;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.72, 4), clawMat);
      tip.position.set(side * 0.65, 0.76, 0.05);
      tip.rotation.z = -side * 0.9;
      tip.rotation.x = 0.5;
      tp.add(seg1, tip);
      tendrils.push(tp);
      body.add(tp);
    }

    // Gaunt reversed-knee legs
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.06, 0.28), voidMat);
    legL.position.set(-0.24, 0.53, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.06, 0.28), voidMat);
    legR.position.set(0.24, 0.53, 0);

    body.add(spineCol, shoulders, pelvis, headPivot, leftLimb, rightLimb, legL, legR);
  } else if (enemy.kind === 'crawler') {
    // NIGHTMARE TIMBER HOUND: Fleshless bark-scarred Wendigo hound with 7 dorsal bone spikes,
    // twisted bone antlers, 5-eye cluster, split jaw mandibles & spiked lash tail.
    const hideMat = new THREE.MeshStandardMaterial({
      color: 0x261110,
      map: tex.barkColor,
      roughness: 0.92,
    });
    materialsToFlash.push(hideMat);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 1.56), hideMat);
    torso.position.set(0, 0.74, 0.12);
    torso.castShadow = enableShadows;

    // 7 protruding dorsal spine bone spikes
    for (let s = 0; s < 7; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34 + (s % 2) * 0.12, 4), boneMat);
      spike.position.set(0, 1.08, -0.5 + s * 0.22);
      spike.rotation.x = -0.25;
      body.add(spike);
    }

    // Exposed flank ribs on hound
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.09), boneMat);
      rib.position.set(0, 0.72, -0.22 + r * 0.25);
      body.add(rib);
    }

    // Twisted Horror Skull + Bone Antlers + Split Mandibles
    headPivot = new THREE.Group();
    headPivot.position.set(0, 0.88, -0.74);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.76), boneMat);
    skull.position.set(0, 0.08, -0.26);
    skull.castShadow = enableShadows;

    // Branching twisted antlers
    for (const side of [-1, 1]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.62, 5), boneMat);
      stem.position.set(side * 0.26, 0.46, -0.05);
      stem.rotation.z = -side * 0.55;
      stem.rotation.x = -0.25;
      const prong = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 4), boneMat);
      prong.position.set(side * 0.44, 0.66, -0.18);
      prong.rotation.z = -side * 0.2;
      headPivot.add(stem, prong);
    }

    // 5 Glowing Red Eyes across skull
    const houndEyes = [
      [-0.16, 0.16, -0.65, 0.1, 0.08],
      [0.16, 0.16, -0.65, 0.1, 0.08],
      [-0.08, 0.25, -0.65, 0.06, 0.06],
      [0.09, 0.24, -0.65, 0.06, 0.06],
      [0.0, 0.17, -0.65, 0.07, 0.05],
    ];
    for (const [ex, ey, ez, ew, eh] of houndEyes) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(ew, eh, 0.05), eyeMat);
      eye.position.set(ex, ey, ez);
      headPivot.add(eye);
    }

    jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.08, -0.06);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.68), boneMat);
    jaw.position.set(0, -0.09, -0.26);
    jawPivot.add(jaw);
    for (let f = -2; f <= 2; f++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 4), boneMat);
      tooth.position.set(f * 0.08, 0.02, -0.52);
      jawPivot.add(tooth);
    }
    headPivot.add(skull, jawPivot);

    // 4 Limbs + Razor Claws
    const makeQuadLeg = (x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0.68, z);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), hideMat);
      leg.position.y = -0.34;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 4), clawMat);
      c1.rotation.x = -Math.PI / 2.2;
      c1.position.set(-0.05, -0.65, -0.16);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 4), clawMat);
      c2.rotation.x = -Math.PI / 2.2;
      c2.position.set(0.05, -0.65, -0.16);
      g.add(leg, c1, c2);
      return g;
    };

    leftLimb = makeQuadLeg(-0.44, -0.44);
    rightLimb = makeQuadLeg(0.44, -0.44);
    const backL = makeQuadLeg(-0.42, 0.65);
    const backR = makeQuadLeg(0.42, 0.65);

    // Whipped spiked tail tendril
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.8, 0.88);
    const tailStem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.85), hideMat);
    tailStem.position.set(0, 0.15, 0.36);
    tailStem.rotation.x = 0.35;
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), boneMat);
    stinger.position.set(0, 0.35, 0.84);
    stinger.rotation.x = 0.9;
    tailPivot.add(tailStem, stinger);
    tendrils.push(tailPivot);

    body.add(torso, headPivot, leftLimb, rightLimb, backL, backR, tailPivot);
  } else {
    // NIGHTMARE LOST NOOB SPECTER: Torn-open corrupted Noob with hollow glowing rib cavity,
    // detached spinning weeping jawless skull, spectral chains & orbiting cursed shards.
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      emissive: 0x451a03,
      emissiveIntensity: 0.4,
      roughness: 0.5,
    });
    const torsoMat = new THREE.MeshStandardMaterial({
      color: 0x172554,
      map: tex.studsColor,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.55,
      roughness: 0.65,
    });
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x022c22,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.82,
      roughness: 0.8,
    });
    materialsToFlash.push(headMat, torsoMat, shroudMat);

    // Torn chest cavity with glowing phantom core & exposed bones
    const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.02, 0.24), torsoMat);
    backShell.position.set(0, 0.72, 0.14);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coreMat);
    coreMat.emissive.setHex(0x0ea5e9);
    core.position.set(0, 0.72, -0.02);
    body.add(backShell, core);

    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.28), boneMat);
      rib.position.set(0, 0.52 + r * 0.2, -0.04);
      body.add(rib);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.15, 6), shroudMat);
    tail.rotation.x = Math.PI;
    tail.position.y = -0.06;
    body.add(tail);

    // Detached Floating Jawless Crying Horror Head
    headPivot = new THREE.Group();
    headPivot.position.set(0, 1.56, 0);
    const skullCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.58, 10), headMat);
    eyeMat.color.setHex(0x38bdf8);

    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.06), eyeMat);
    eyeL.position.set(-0.13, 0.08, -0.32);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.06), eyeMat);
    eyeR.position.set(0.13, 0.08, -0.32);

    // Gaping black screaming mouth void with needle teeth
    const mouthVoid = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x020305 }),
    );
    mouthVoid.position.set(0, -0.14, -0.3);
    headPivot.add(skullCyl, eyeL, eyeR, mouthVoid);
    for (let f = -2; f <= 2; f++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 4), boneMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(f * 0.06, -0.06, -0.34);
      headPivot.add(tooth);
    }

    // Stretched spectral clawed arms + orbiting shadow tendrils
    const makeSpecterArm = (side: -1 | 1) => {
      const g = new THREE.Group();
      g.position.set(side * 0.58, 1.05, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.08, 0.24), headMat);
      arm.position.set(0, -0.35, -0.25);
      arm.rotation.x = Math.PI / 2.7;
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 4), clawMat);
        claw.rotation.x = -Math.PI / 2;
        claw.position.set(c * 0.06, -0.68, -0.82);
        g.add(claw);
      }
      g.add(arm);
      return g;
    };
    leftLimb = makeSpecterArm(-1);
    rightLimb = makeSpecterArm(1);

    for (let i = 0; i < 3; i++) {
      const tp = new THREE.Group();
      const a = (i / 3) * Math.PI * 2;
      tp.position.set(Math.cos(a) * 0.72, 0.85, Math.sin(a) * 0.72);
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), clawMat);
      tp.add(shard);
      tendrils.push(tp);
      body.add(tp);
    }

    body.add(headPivot, leftLimb, rightLimb);
  }

  for (const m of materialsToFlash) {
    applyScotopicShader(m);
  }

  return {
    id: enemy.id,
    kind: enemy.kind,
    root,
    body,
    headPivot,
    jawPivot,
    leftLimb,
    rightLimb,
    tendrils,
    eyeMat,
    coreMat,
    telegraphMat,
    telegraphRing,
    materialsToFlash,
  };
}

export function updateEnemyVisual(
  vis: EnemyVisual,
  enemy: EnemyState,
  elapsed: number,
  isNight = false,
): void {
  vis.root.position.set(enemy.x, enemy.y, enemy.z);
  vis.body.rotation.y = enemy.yaw;

  const flashing = enemy.hitFlashTimer > 0;
  for (const m of vis.materialsToFlash) {
    if (flashing) {
      m.emissive.setHex(0xf8fafc);
      m.emissiveIntensity = 1.4;
    } else if (enemy.kind === 'watcher') {
      m.emissive.setHex(enemy.state === 'windup' ? 0xef4444 : isNight ? 0x3b0505 : 0x220505);
      m.emissiveIntensity = enemy.state === 'windup' ? 1.05 : isNight ? 0.38 : 0.2;
    } else if (enemy.kind === 'crawler') {
      m.emissive.setHex(enemy.state === 'windup' ? 0xdc2626 : 0x180404);
      m.emissiveIntensity = enemy.state === 'windup' ? 0.85 : isNight ? 0.25 : 0.05;
    } else {
      m.emissive.setHex(0x0ea5e9);
      m.emissiveIntensity = enemy.state === 'windup' ? 1.25 : isNight ? 0.6 : 0.38;
    }
  }

  // Heart / spectral core pulse
  vis.coreMat.emissiveIntensity = 1.1 + Math.sin(elapsed * (enemy.state === 'windup' ? 22 : 7)) * 0.55;

  // Violent horror head twitch & jaw unhinge
  if (enemy.state !== 'frozen') {
    const spasm = Math.sin(elapsed * 29) > 0.9 ? Math.sin(elapsed * 53) * 0.36 : 0;
    if (enemy.kind === 'wisp') {
      vis.headPivot.rotation.z = Math.sin(elapsed * 2.4) * 0.25 + spasm;
      vis.headPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.65;
    } else {
      vis.headPivot.rotation.z = Math.sin(elapsed * 3.1) * 0.14 + spasm;
      vis.headPivot.rotation.x = Math.sin(elapsed * 4.5) * 0.08;
      vis.jawPivot.rotation.x =
        enemy.state === 'windup'
          ? 0.62 + Math.sin(elapsed * 30) * 0.12
          : 0.18 + Math.max(0, Math.sin(elapsed * 5)) * 0.25;
    }
  }

  // Telegraph ring + windup crouch/scale
  if (enemy.state === 'windup') {
    vis.telegraphMat.opacity = 0.6 + Math.sin(elapsed * 24) * 0.28;
    vis.telegraphRing.scale.setScalar(1.0 + Math.sin(elapsed * 18) * 0.14);
    vis.body.scale.set(1.1, 0.84, 1.1);
    vis.eyeMat.color.setHex(0xffffff);
  } else if (enemy.state === 'frozen') {
    vis.telegraphMat.opacity = 0;
    vis.body.scale.set(0.98, 1.02, 0.98);
    vis.body.position.x = Math.sin(elapsed * 58) * 0.05;
    vis.eyeMat.color.setHex(0xfef08a);
  } else {
    vis.telegraphMat.opacity = 0;
    vis.body.scale.set(1, 1, 1);
    vis.body.position.x = 0;
    vis.eyeMat.color.setHex(enemy.kind === 'wisp' ? 0x38bdf8 : 0xff1e1e);
  }

  // Writhing tendrils & erratic claw limbs
  const speed = enemy.state === 'lunge' ? 16 : enemy.state === 'frozen' ? 0 : 7.5;
  const swing = speed > 0 ? Math.sin(elapsed * speed) * 0.52 : 0;
  vis.leftLimb.rotation.x = swing;
  vis.rightLimb.rotation.x = -swing;

  for (let i = 0; i < vis.tendrils.length; i++) {
    const t = vis.tendrils[i];
    if (enemy.kind === 'wisp') {
      const ang = elapsed * 2.8 + (i * Math.PI * 2) / vis.tendrils.length;
      t.position.set(Math.cos(ang) * 0.78, 0.85 + Math.sin(elapsed * 4 + i) * 0.18, Math.sin(ang) * 0.78);
      t.rotation.y = elapsed * 4;
    } else {
      t.rotation.x = Math.sin(elapsed * 5.4 + i * 1.3) * 0.28;
      t.rotation.z = Math.cos(elapsed * 4.2 + i * 1.7) * 0.22;
    }
  }
}
