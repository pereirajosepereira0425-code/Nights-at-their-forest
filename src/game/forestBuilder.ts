import * as THREE from 'three';
import { applyScotopicShader } from './darkness';
import type { WorldTextures } from './textures';
import {
  EXTRACTION_GATE,
  INITIAL_PAGES,
  INITIAL_PICKUPS,
  LANDMARKS,
  RIVER_HALF_WIDTH,
  WORLD_RADIUS,
  distToRiver,
  groundHeightAt,
  riverCenterXAtZ,
  riverWaterLevelAt,
  type WorldLayout,
} from './worldData';

export interface BuiltForest {
  group: THREE.Group;
  raycastBlockers: THREE.Object3D[];
  pageMeshes: Map<string, THREE.Group>;
  pickupMeshes: Map<string, THREE.Group>;
  campfireLight: THREE.PointLight;
  campfireFlames: THREE.Mesh[];
  radioBeaconMat: THREE.MeshStandardMaterial;
  gateBeamMat: THREE.MeshStandardMaterial;
  gateBeaconLight: THREE.PointLight;
  eyesSpritesMesh: THREE.InstancedMesh;
  terrainMat: THREE.MeshStandardMaterial;
  retroTextures: WorldTextures;
  placeholderTrees: THREE.InstancedMesh[];
  placeholderRocks: THREE.InstancedMesh;
  placeholderFerns: THREE.InstancedMesh;
  realisticObjects: THREE.Object3D[];
  scanTerrainMaps: {
    diff: THREE.Texture;
    nor: THREE.Texture;
    arm: THREE.Texture;
  } | null;
  lanternLights: THREE.PointLight[];
  riverWaterMat: THREE.MeshStandardMaterial;
}

function makeStudMat(
  color: number,
  tex: WorldTextures,
  roughness = 0.72,
  metalness = 0.05,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: tex.studsColor,
    bumpMap: tex.studsBump,
    bumpScale: 0.03,
    roughness,
    metalness,
  });
}

function createTrailheadNoticeSign(tex: WorldTextures): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plankColor,
    bumpMap: tex.plankBump,
    bumpScale: 0.03,
    roughness: 0.85,
  });
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 256;
  const ctx = signCanvas.getContext('2d')!;
  ctx.fillStyle = '#3b281a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#1c1109';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#e2d7be';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SECTOR 4 — PINEWOOD', 256, 66);
  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('DO NOT ENTER PAST DUSK', 256, 118);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '22px monospace';
  ctx.fillText('RECOVER 6 PAGES -> GATE NORTH', 256, 174);
  ctx.fillText('SHINE FLASHLIGHT ON WATCHERS', 256, 214);

  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const boardMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 });

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.22), postMat);
  leftPost.position.set(-1.1, 1.25, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 0.22), postMat);
  rightPost.position.set(1.1, 1.25, 0);
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 0.14), boardMat);
  board.position.set(0, 1.85, 0);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.28), postMat);
  cap.position.set(0, 2.55, 0);

  g.add(leftPost, rightPost, board, cap);
  return g;
}

function createCampfire(tex: WorldTextures): {
  group: THREE.Group;
  light: THREE.PointLight;
  flames: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xb8bec4,
    map: tex.stoneColor,
    roughness: 0.88,
  });
  const logMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.barkColor,
    bumpMap: tex.barkBump,
    bumpScale: 0.04,
    roughness: 0.9,
  });

  // Ring of 8 stones
  const stoneGeo = new THREE.BoxGeometry(0.45, 0.28, 0.36);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const s = new THREE.Mesh(stoneGeo, stoneMat);
    s.position.set(Math.cos(a) * 1.05, 0.14, Math.sin(a) * 1.05);
    s.rotation.y = -a;
    group.add(s);
  }

  // Charred crossed logs
  const logGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.4, 7);
  for (let i = 0; i < 4; i++) {
    const l = new THREE.Mesh(logGeo, logMat);
    l.rotation.z = Math.PI / 2.6;
    l.rotation.y = (i / 4) * Math.PI * 2;
    l.position.y = 0.24;
    group.add(l);
  }

  // Glowing ember bed
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x29150a,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.7,
  });
  const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 0.1, 10), emberMat);
  emberBed.position.y = 0.06;
  group.add(emberBed);

  // Retro blocky flames
  const flames: THREE.Mesh[] = [];
  const flameColors = [0xf97316, 0xfacc15, 0xef4444];
  for (let i = 0; i < 3; i++) {
    const fMat = new THREE.MeshBasicMaterial({ color: flameColors[i] });
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.32 - i * 0.07, 0.95 - i * 0.15, 5), fMat);
    f.position.set((i - 1) * 0.14, 0.52, (i % 2 === 0 ? 1 : -1) * 0.08);
    flames.push(f);
    group.add(f);
  }

  // Classic Roblox stud wooden benches around fire
  const benchMat = makeStudMat(0x6b4423, tex, 0.8);
  const benchOffsets = [
    { x: -2.4, z: 0.4, ry: Math.PI / 2.2 },
    { x: 2.3, z: -0.6, ry: -Math.PI / 2.4 },
  ];
  for (const b of benchOffsets) {
    const bench = new THREE.Group();
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.65), benchMat);
    plank.position.y = 0.48;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.52), benchMat);
    leg1.position.set(-0.75, 0.22, 0);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.52), benchMat);
    leg2.position.set(0.75, 0.22, 0);
    bench.add(plank, leg1, leg2);
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.ry;
    group.add(bench);
  }

  const light = new THREE.PointLight(0xff8c3a, 5.2, 18, 1.5);
  light.position.set(0, 1.35, 0);
  group.add(light);

  return { group, light, flames };
}

function createWatchtower(tex: WorldTextures, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plankColor,
    bumpMap: tex.plankBump,
    bumpScale: 0.04,
    roughness: 0.82,
  });
  const roofMat = makeStudMat(0x2d3a2d, tex, 0.75);

  const postOffsets = [
    [-1.6, -1.6],
    [1.6, -1.6],
    [-1.6, 1.6],
    [1.6, 1.6],
  ];
  for (const [px, pz] of postOffsets) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.6, 0.32), woodMat);
    post.position.set(px, 3.8, pz);
    post.castShadow = enableShadows;
    g.add(post);
  }

  // Deck platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.28, 4.0), woodMat);
  deck.position.set(0, 4.8, 0);
  deck.castShadow = enableShadows;
  deck.receiveShadow = enableShadows;
  g.add(deck);

  // Guardrails
  const railGeo = new THREE.BoxGeometry(3.8, 0.14, 0.14);
  for (const rz of [-1.8, 1.8]) {
    const r = new THREE.Mesh(railGeo, woodMat);
    r.position.set(0, 5.65, rz);
    g.add(r);
  }
  const sideRailGeo = new THREE.BoxGeometry(0.14, 0.14, 3.8);
  for (const rx of [-1.8, 1.8]) {
    const r = new THREE.Mesh(sideRailGeo, woodMat);
    r.position.set(rx, 5.65, 0);
    g.add(r);
  }

  // Ladder rungs
  for (let i = 0; i < 8; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), woodMat);
    rung.position.set(0, 0.6 + i * 0.56, 1.88);
    g.add(rung);
  }

  // Pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 8.3, 0);
  roof.castShadow = enableShadows;
  g.add(roof);

  // Hanging lantern emissive accent
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.42, 0.28),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    }),
  );
  lantern.position.set(1.3, 6.9, 1.3);
  g.add(lantern);

  return g;
}

function createLoggingCabin(tex: WorldTextures, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plankColor,
    bumpMap: tex.plankBump,
    bumpScale: 0.04,
    roughness: 0.85,
  });
  const roofMat = makeStudMat(0x28323d, tex, 0.78);
  const trimMat = makeStudMat(0x3a2618, tex, 0.85);

  // Base floor deck + porch
  const floor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.28, 7.2), trimMat);
  floor.position.set(0, 0.14, 0.5);
  floor.receiveShadow = enableShadows;
  g.add(floor);

  // Back & side walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 0.28), wallMat);
  backWall.position.set(0, 1.85, -2.5);
  backWall.castShadow = enableShadows;
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 5.2), wallMat);
  leftWall.position.set(-2.96, 1.85, 0);
  leftWall.castShadow = enableShadows;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 5.2), wallMat);
  rightWall.position.set(2.96, 1.85, 0);
  rightWall.castShadow = enableShadows;

  // Front wall with solid doorway jambs on both sides + lintel
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.28), wallMat);
  frontLeft.position.set(-2.05, 1.85, 2.46);
  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 0.28), wallMat);
  frontRight.position.set(2.05, 1.85, 2.46);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 0.28), wallMat);
  lintel.position.set(0, 3.0, 2.46);

  // Boarded window accent
  const winGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.9, 0.34),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.7,
    }),
  );
  winGlow.position.set(-2.0, 2.0, 2.47);

  // Pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 4.45, 0.1);
  roof.castShadow = enableShadows;

  // Porch pillars
  for (const px of [-2.8, 2.8]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), trimMat);
    p.position.set(px, 1.85, 3.7);
    g.add(p);
  }

  g.add(backWall, leftWall, rightWall, frontLeft, frontRight, lintel, winGlow, roof);
  return g;
}

function createStoneWell(tex: WorldTextures, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    map: tex.stoneColor,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plankColor,
    roughness: 0.84,
  });

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 1.15, 10), stoneMat);
  baseRing.position.y = 0.58;
  baseRing.castShadow = enableShadows;
  const waterDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.2, 0.1, 10),
    new THREE.MeshStandardMaterial({
      color: 0x0f2936,
      roughness: 0.15,
      metalness: 0.35,
    }),
  );
  waterDisc.position.y = 0.95;

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), woodMat);
  postL.position.set(-1.35, 1.8, 0);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 0.2), woodMat);
  postR.position.set(1.35, 1.8, 0);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), woodMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.4;

  // Crooked gravestones around the well
  const graveOffsets = [
    [-3.1, -1.6, 0.12],
    [3.2, -1.2, -0.15],
    [2.6, 2.4, 0.08],
  ];
  for (const [gx, gz, tilt] of graveOffsets) {
    const grave = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.22), stoneMat);
    grave.position.set(gx, 0.62, gz);
    grave.rotation.z = tilt;
    grave.rotation.y = gx * 0.4;
    g.add(grave);
  }

  g.add(baseRing, waterDisc, postL, postR, roof);
  return g;
}

function createRadioTower(tex: WorldTextures, enableShadows: boolean): {
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    map: tex.metalColor,
    roughness: 0.55,
    metalness: 0.65,
  });
  const shedMat = makeStudMat(0x3f4752, tex, 0.65, 0.3);

  // Generator shed beside tower
  const shed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.5, 2.8), shedMat);
  shed.position.set(-2.1, 1.25, 0);
  shed.castShadow = enableShadows;
  group.add(shed);

  // Tall 15m lattice tower (landmark visible above canopy!)
  const legs = [
    [-0.7, -0.7],
    [0.7, -0.7],
    [-0.7, 0.7],
    [0.7, 0.7],
  ];
  for (const [lx, lz] of legs) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 15.0, 0.18), metalMat);
    leg.position.set(1.4 + lx * 0.7, 7.5, lz * 0.7);
    leg.castShadow = enableShadows;
    group.add(leg);
  }
  for (let h = 2; h <= 14; h += 3) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.3), metalMat);
    brace.position.set(1.4, h, 0);
    group.add(brace);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.0, 6), metalMat);
  mast.position.set(1.4, 16.5, 0);
  group.add(mast);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), beaconMat);
  beacon.position.set(1.4, 18.1, 0);
  group.add(beacon);

  return { group, beaconMat };
}

function createRitualAltarAndGate(tex: WorldTextures): {
  group: THREE.Group;
  gateBeamMat: THREE.MeshStandardMaterial;
  gateBeaconLight: THREE.PointLight;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x8b949e,
    map: tex.stoneColor,
    roughness: 0.85,
  });

  // Altar dais at (0, -48)
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.45, 8), stoneMat);
  dais.position.set(0, 0.22, 0);
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.0), stoneMat);
  pedestal.position.set(0, 0.85, 0);
  group.add(dais, pedestal);

  // Standing monoliths
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const mono = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.4, 0.75), stoneMat);
    mono.position.set(Math.cos(a) * 3.8, 1.7, Math.sin(a) * 3.8);
    mono.rotation.y = a;
    group.add(mono);
  }

  // Extraction Gate at (0, -58) -> relative z = -10 from altar
  const gateZ = EXTRACTION_GATE.z - -48;
  const gateY = groundHeightAt(EXTRACTION_GATE.x, EXTRACTION_GATE.z) - groundHeightAt(0, -48);
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, gateY, gateZ);

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 0.9), stoneMat);
  pillarL.position.set(-2.6, 2.7, 0);
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 0.9), stoneMat);
  pillarR.position.set(2.6, 2.7, 0);
  const arch = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.9, 1.0), stoneMat);
  arch.position.set(0, 5.4, 0);

  const gateBeamMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    emissive: 0x991b1b,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const portalField = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 4.9), gateBeamMat);
  portalField.position.set(0, 2.5, 0);

  const gateBeaconLight = new THREE.PointLight(0xef4444, 1.8, 16, 1.5);
  gateBeaconLight.position.set(0, 3.5, 0);

  gateGroup.add(pillarL, pillarR, arch, portalField, gateBeaconLight);
  group.add(gateGroup);

  return { group, gateBeamMat, gateBeaconLight };
}

export function buildRetroForestScene(
  layout: WorldLayout,
  tex: WorldTextures,
  enableShadows: boolean,
): BuiltForest {
  const group = new THREE.Group();
  const raycastBlockers: THREE.Object3D[] = [];
  const pageMeshes = new Map<string, THREE.Group>();
  const pickupMeshes = new Map<string, THREE.Group>();

  // 1. Rolling Terrain Mesh with vertex color variation
  const terrainGeo = new THREE.PlaneGeometry(WORLD_RADIUS * 2.2, WORLD_RADIUS * 2.2, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cClearing = new THREE.Color(0x524635);
  const cForest = new THREE.Color(0x2d4026);
  const cRiverBed = new THREE.Color(0x2b363c);
  const cTemp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const dist = Math.hypot(x, z);
    const rDist = distToRiver(x, z);
    const dirtFactor = dist < 8 ? 0.75 : dist < 14 ? 0.35 : 0;
    cTemp.copy(cForest).lerp(cClearing, dirtFactor);
    if (rDist < RIVER_HALF_WIDTH + 1.6) {
      const bankMix = 1 - Math.min(1, rDist / (RIVER_HALF_WIDTH + 1.6));
      cTemp.lerp(cRiverBed, bankMix * 0.85);
    }
    colors[i * 3] = cTemp.r;
    colors[i * 3 + 1] = cTemp.g;
    colors[i * 3 + 2] = cTemp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.groundColor,
    bumpMap: tex.groundBump,
    bumpScale: 0.05,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = enableShadows;
  group.add(terrainMesh);
  raycastBlockers.push(terrainMesh);

  // Dirt trail stepping stones from campfire to each landmark (offset +0.03m on Y to prevent Z-fighting)
  const stoneStepMat = makeStudMat(0x574c3e, tex, 0.9);
  const stepGeo = new THREE.BoxGeometry(1.1, 0.08, 1.1);
  const stepCount = LANDMARKS.length * 10;
  const trailInst = new THREE.InstancedMesh(stepGeo, stoneStepMat, stepCount);
  const dummy = new THREE.Object3D();
  let stepIdx = 0;
  for (const lm of LANDMARKS) {
    if (lm.id === 'campfire') continue;
    for (let s = 1; s <= 9; s++) {
      const t = s / 10;
      const sx = lm.x * t + Math.sin(t * Math.PI * 2) * 0.8;
      const sz = lm.z * t;
      dummy.position.set(sx, groundHeightAt(sx, sz) + 0.03, sz);
      dummy.rotation.set(0, s * 0.4, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trailInst.setMatrixAt(stepIdx++, dummy.matrix);
    }
  }
  trailInst.count = stepIdx;
  trailInst.instanceMatrix.needsUpdate = true;
  trailInst.receiveShadow = enableShadows;
  trailInst.computeBoundingSphere();
  group.add(trailInst);

  // Winding Forest River Ribbon + Two Wooden Footbridges
  const riverSegs = 68;
  const riverZMin = -82;
  const riverZMax = 82;
  const riverPos: number[] = [];
  const riverUvs: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSegs; i++) {
    const t = i / riverSegs;
    const z = riverZMin + t * (riverZMax - riverZMin);
    const cx = riverCenterXAtZ(z);
    const wy = riverWaterLevelAt(cx, z);
    riverPos.push(cx - RIVER_HALF_WIDTH, wy, z);
    riverPos.push(cx + RIVER_HALF_WIDTH, wy, z);
    riverUvs.push(0, t * 14, 1, t * 14);
    if (i < riverSegs) {
      const b = i * 2;
      riverIndices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverPos, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  riverGeo.setIndex(riverIndices);
  riverGeo.computeVertexNormals();

  const riverWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    emissive: 0x083344,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.45,
    transparent: true,
    opacity: 0.86,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverWaterMat);
  riverMesh.receiveShadow = enableShadows;
  group.add(riverMesh);

  // Two rustic wooden bridges crossing Pinewood Creek (at z = -14 and z = 16)
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plankColor,
    roughness: 0.85,
  });
  for (const bz of [-14, 16]) {
    const bx = riverCenterXAtZ(bz);
    const by = riverWaterLevelAt(bx, bz) + 0.34;
    const bridge = new THREE.Group();
    bridge.position.set(bx, by, bz);
    for (let p = -4; p <= 4; p++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 2.3), bridgeMat);
      plank.position.set(p * 0.72, 0, 0);
      bridge.add(plank);
    }
    const railL = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 0.12), bridgeMat);
    railL.position.set(0, 0.75, -1.05);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.12, 0.12), bridgeMat);
    railR.position.set(0, 0.75, 1.05);
    bridge.add(railL, railR);
    group.add(bridge);
  }

  // 2. Instanced Retro Roblox Pine Trees (Trunk + 3 Foliage Crown Tiers)
  const pineTrees = layout.trees.filter((t) => t.kind === 'pine');
  const deadTrees = layout.trees.filter((t) => t.kind === 'dead');

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.2, 7);
  trunkGeo.translate(0, 1.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.barkColor,
    bumpMap: tex.barkBump,
    bumpScale: 0.04,
    roughness: 0.92,
  });

  const crown1Geo = new THREE.ConeGeometry(2.15, 3.2, 7);
  crown1Geo.translate(0, 3.9, 0);
  const crown2Geo = new THREE.ConeGeometry(1.65, 2.7, 7);
  crown2Geo.translate(0, 5.6, 0);
  const crown3Geo = new THREE.ConeGeometry(1.05, 2.2, 7);
  crown3Geo.translate(0, 7.1, 0);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.studsColor,
    bumpMap: tex.studsBump,
    bumpScale: 0.025,
    roughness: 0.82,
    metalness: 0.02,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, pineTrees.length);
  const crown1Inst = new THREE.InstancedMesh(crown1Geo, foliageMat, pineTrees.length);
  const crown2Inst = new THREE.InstancedMesh(crown2Geo, foliageMat, pineTrees.length);
  const crown3Inst = new THREE.InstancedMesh(crown3Geo, foliageMat, pineTrees.length);

  const pineTints = [
    new THREE.Color(0x1f3a24),
    new THREE.Color(0x28472b),
    new THREE.Color(0x1a311f),
    new THREE.Color(0x2f4e2a),
  ];

  pineTrees.forEach((t, i) => {
    const y = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, y - 0.1, t.z);
    dummy.rotation.set(0, t.rotation, 0);
    dummy.scale.set(t.scale, t.scale * (0.95 + (i % 3) * 0.08), t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crown1Inst.setMatrixAt(i, dummy.matrix);
    crown2Inst.setMatrixAt(i, dummy.matrix);
    crown3Inst.setMatrixAt(i, dummy.matrix);
    const col = pineTints[t.tintIndex % pineTints.length];
    crown1Inst.setColorAt(i, col);
    crown2Inst.setColorAt(i, col);
    crown3Inst.setColorAt(i, col);
  });

  for (const inst of [trunkInst, crown1Inst, crown2Inst, crown3Inst]) {
    inst.castShadow = enableShadows;
    inst.receiveShadow = enableShadows;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }
  raycastBlockers.push(trunkInst);

  // 3. Instanced Gnarled Dead Trees (Trunk + 2 crooked branches)
  const deadTrunkGeo = new THREE.CylinderGeometry(0.24, 0.44, 5.2, 6);
  deadTrunkGeo.translate(0, 2.6, 0);
  const deadBranchGeo = new THREE.BoxGeometry(0.22, 2.2, 0.22);
  deadBranchGeo.rotateZ(0.75);
  deadBranchGeo.translate(0.7, 3.8, 0);
  const deadMat = new THREE.MeshStandardMaterial({
    color: 0x6e6258,
    map: tex.barkColor,
    roughness: 0.95,
  });

  const deadTrunkInst = new THREE.InstancedMesh(deadTrunkGeo, deadMat, deadTrees.length);
  const deadBranchInst = new THREE.InstancedMesh(deadBranchGeo, deadMat, deadTrees.length);
  deadTrees.forEach((t, i) => {
    const y = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, y - 0.1, t.z);
    dummy.rotation.set(0, t.rotation, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    deadTrunkInst.setMatrixAt(i, dummy.matrix);
    deadBranchInst.setMatrixAt(i, dummy.matrix);
  });
  for (const inst of [deadTrunkInst, deadBranchInst]) {
    inst.castShadow = enableShadows;
    inst.receiveShadow = enableShadows;
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // 4. Instanced Mossy Boulders
  const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
  rockGeo.translate(0, 0.55, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ad,
    map: tex.stoneColor,
    roughness: 0.9,
  });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, layout.rocks.length);
  layout.rocks.forEach((r, i) => {
    dummy.position.set(r.x, groundHeightAt(r.x, r.z) - 0.12, r.z);
    dummy.rotation.set(0, r.rotation, 0);
    dummy.scale.set(r.scaleX, r.scaleY, r.scaleZ);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  });
  rockInst.castShadow = enableShadows;
  rockInst.receiveShadow = enableShadows;
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);
  raycastBlockers.push(rockInst);

  // 5. Retro 2D Forest Sprites (Crossed billboard quads for Ferns/Mushrooms + Fog Eyes)
  const ferns = layout.sprites.filter((s) => s.kind === 'fern');
  const mushrooms = layout.sprites.filter((s) => s.kind === 'mushroom');
  const eyes = layout.sprites.filter((s) => s.kind === 'eyes');

  const spriteGeo = new THREE.PlaneGeometry(1.2, 1.2);
  spriteGeo.translate(0, 0.6, 0);

  const fernMat = new THREE.MeshStandardMaterial({
    map: tex.fernSprite,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const fernInst = new THREE.InstancedMesh(spriteGeo, fernMat, ferns.length * 2);
  ferns.forEach((s, i) => {
    const y = groundHeightAt(s.x, s.z);
    for (let c = 0; c < 2; c++) {
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, c * (Math.PI / 2) + (i % 3), 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      fernInst.setMatrixAt(i * 2 + c, dummy.matrix);
    }
  });
  fernInst.instanceMatrix.needsUpdate = true;
  fernInst.computeBoundingSphere();
  group.add(fernInst);

  const mushMat = new THREE.MeshStandardMaterial({
    map: tex.mushroomSprite,
    emissiveMap: tex.mushroomSprite,
    emissive: new THREE.Color(0x2dd4bf),
    emissiveIntensity: 0.75,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  const mushInst = new THREE.InstancedMesh(spriteGeo, mushMat, mushrooms.length);
  mushrooms.forEach((s, i) => {
    dummy.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(s.scale * 0.7);
    dummy.updateMatrix();
    mushInst.setMatrixAt(i, dummy.matrix);
  });
  mushInst.instanceMatrix.needsUpdate = true;
  mushInst.computeBoundingSphere();
  group.add(mushInst);

  const eyesGeo = new THREE.PlaneGeometry(0.95, 0.48);
  const eyesMat = new THREE.MeshBasicMaterial({
    map: tex.eyesSprite,
    alphaTest: 0.35,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const eyesSpritesMesh = new THREE.InstancedMesh(eyesGeo, eyesMat, eyes.length);
  eyes.forEach((s, i) => {
    dummy.position.set(s.x, groundHeightAt(s.x, s.z) + 1.5 + (i % 3) * 0.45, s.z);
    dummy.rotation.set(0, Math.atan2(-s.x, -s.z), 0);
    dummy.scale.setScalar(s.scale);
    dummy.updateMatrix();
    eyesSpritesMesh.setMatrixAt(i, dummy.matrix);
  });
  eyesSpritesMesh.instanceMatrix.needsUpdate = true;
  eyesSpritesMesh.computeBoundingSphere();
  group.add(eyesSpritesMesh);

  // 6. Landmarks
  const campfire = createCampfire(tex);
  campfire.group.position.set(0, groundHeightAt(0, 0), 0);
  group.add(campfire.group);

  const sign = createTrailheadNoticeSign(tex);
  sign.position.set(5.5, groundHeightAt(5.5, -13.5), -13.5);
  sign.rotation.y = -0.3;
  group.add(sign);

  const watchtower = createWatchtower(tex, enableShadows);
  watchtower.position.set(-28, groundHeightAt(-28, -28), -28);
  group.add(watchtower);
  raycastBlockers.push(watchtower);

  const cabin = createLoggingCabin(tex, enableShadows);
  cabin.position.set(30, groundHeightAt(30, -22), -22);
  cabin.rotation.y = -0.65;
  group.add(cabin);
  raycastBlockers.push(cabin);

  const well = createStoneWell(tex, enableShadows);
  well.position.set(-32, groundHeightAt(-32, 24), 24);
  group.add(well);
  raycastBlockers.push(well);

  const radio = createRadioTower(tex, enableShadows);
  radio.group.position.set(28, groundHeightAt(28, 30), 30);
  group.add(radio.group);
  raycastBlockers.push(radio.group);

  const altar = createRitualAltarAndGate(tex);
  altar.group.position.set(0, groundHeightAt(0, -48), -48);
  group.add(altar.group);

  // 7. Collectible Cursed Pages (with glowing beacon post + floating scrawled paper)
  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.pageNote,
    emissive: 0xef4444,
    emissiveIntensity: 0.35,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const postMat = makeStudMat(0x3f2d20, tex, 0.85);
  const shadowDiscMat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  for (const p of INITIAL_PAGES) {
    const pg = new THREE.Group();
    const y = groundHeightAt(p.x, p.z);
    pg.position.set(p.x, y, p.z);

    const stake = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), postMat);
    stake.position.y = 0.67;
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xfca5a5 }),
    );
    lantern.position.y = 1.45;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.82), pageMat);
    sheet.position.set(0, 1.05, 0.11);
    sheet.name = 'page-sheet';

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.65, 14), shadowDiscMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;

    pg.add(stake, lantern, sheet, shadow);
    group.add(pg);
    pageMeshes.set(p.id, pg);
  }

  // 8. Supply Pickups (Batteries & Bloxy Cola cans)
  const batBodyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.5,
  });
  const batCapMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  const colaMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.6,
  });
  const colaLidMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.85,
  });

  const rationBodyMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
    roughness: 0.65,
  });
  const rationBandMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const waterBodyMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.5,
    roughness: 0.25,
    metalness: 0.2,
  });

  for (const pk of INITIAL_PICKUPS) {
    const pkGroup = new THREE.Group();
    const y = groundHeightAt(pk.x, pk.z);
    pkGroup.position.set(pk.x, y, pk.z);

    const meshHolder = new THREE.Group();
    meshHolder.name = 'pickup-spin';
    meshHolder.position.y = 0.65;

    if (pk.kind === 'battery') {
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.24), batBodyMat);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.26), batCapMat);
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), colaLidMat);
      term.position.y = 0.27;
      meshHolder.add(cell, stripe, term);
    } else if (pk.kind === 'cola') {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 10), colaMat);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.06, 10), colaLidMat);
      top.position.y = 0.24;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.12), batCapMat);
      meshHolder.add(can, top, stripe);
    } else if (pk.kind === 'ration') {
      const tin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.34), rationBodyMat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.36), rationBandMat);
      meshHolder.add(tin, band);
    } else {
      const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.44, 10), waterBodyMat);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 8), colaLidMat);
      neck.position.y = 0.26;
      meshHolder.add(flask, neck);
    }

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.48, 12), shadowDiscMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;

    pkGroup.add(meshHolder, shadow);
    group.add(pkGroup);
    pickupMeshes.set(pk.id, pkGroup);
  }

  const lanternLights: THREE.PointLight[] = [];
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => applyScotopicShader(m));
      } else {
        applyScotopicShader(mesh.material);
      }
    }
  });

  return {
    group,
    raycastBlockers,
    pageMeshes,
    pickupMeshes,
    campfireLight: campfire.light,
    campfireFlames: campfire.flames,
    radioBeaconMat: radio.beaconMat,
    gateBeamMat: altar.gateBeamMat,
    gateBeaconLight: altar.gateBeaconLight,
    eyesSpritesMesh,
    terrainMat,
    retroTextures: tex,
    placeholderTrees: [trunkInst, crown1Inst, crown2Inst, crown3Inst, deadTrunkInst, deadBranchInst],
    placeholderRocks: rockInst,
    placeholderFerns: fernInst,
    realisticObjects: [],
    scanTerrainMaps: null,
    lanternLights,
    riverWaterMat,
  };
}
