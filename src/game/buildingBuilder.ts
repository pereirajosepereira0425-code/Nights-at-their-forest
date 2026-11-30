import * as THREE from 'three';
import { applyScotopicShader } from './darkness';
import type { WorldTextures } from './textures';
import type { BuiltStructure, ResourceNode, StructureKind } from './types';
import { groundHeightAt } from './worldData';

export function createResourceNodeMesh(
  node: ResourceNode,
  tex: WorldTextures,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(node.x, groundHeightAt(node.x, node.z), node.z);

  const holder = new THREE.Group();
  holder.name = 'node-mesh';

  if (node.kind === 'timber') {
    const logMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.barkColor,
      roughness: 0.9,
    });
    applyScotopicShader(logMat);
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.35, 7), logMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.18 + (i === 2 ? 0.24 : 0), i === 0 ? -0.22 : i === 1 ? 0.22 : 0);
      holder.add(log);
    }
  } else if (node.kind === 'ore') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, map: tex.stoneColor, roughness: 0.75 });
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.25,
    });
    applyScotopicShader(rockMat);
    applyScotopicShader(veinMat);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), rockMat);
    rock.position.y = 0.42;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), veinMat);
    shard.position.set(0.25, 0.72, 0.15);
    holder.add(rock, shard);
  } else if (node.kind === 'herb') {
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.35,
      roughness: 0.65,
    });
    applyScotopicShader(leafMat);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 4), leafMat);
      blade.position.set(Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2);
      blade.rotation.z = Math.cos(a) * 0.35;
      blade.rotation.x = Math.sin(a) * 0.35;
      holder.add(blade);
    }
  } else if (node.kind === 'fungi') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.95,
      roughness: 0.4,
    });
    applyScotopicShader(stemMat);
    applyScotopicShader(capMat);
    for (let i = 0; i < 3; i++) {
      const sc = 0.7 + i * 0.22;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.09 * sc, 0.35 * sc, 6), stemMat);
      stem.position.set((i - 1) * 0.24, 0.18 * sc, (i % 2) * 0.15);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22 * sc, 0.18 * sc, 7), capMat);
      cap.position.set((i - 1) * 0.24, 0.38 * sc, (i % 2) * 0.15);
      holder.add(stem, cap);
    }
  } else if (node.kind === 'riverbank') {
    const clayMat = new THREE.MeshStandardMaterial({ color: 0x78716c, map: tex.stoneColor, roughness: 0.9 });
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, emissive: 0x0ea5e9, emissiveIntensity: 0.25 });
    applyScotopicShader(clayMat);
    applyScotopicShader(reedMat);
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.28, 7), clayMat);
    mound.position.y = 0.14;
    holder.add(mound);
    for (let i = 0; i < 3; i++) {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.78, 5), reedMat);
      reed.position.set((i - 1) * 0.18, 0.45, 0);
      holder.add(reed);
    }
  } else {
    // scrap or crate
    const crateMat = new THREE.MeshStandardMaterial({
      color: node.kind === 'crate' ? 0x92400e : 0x475569,
      map: node.kind === 'crate' ? tex.plankColor : tex.metalColor,
      roughness: 0.6,
      metalness: node.kind === 'crate' ? 0.1 : 0.65,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
    });
    applyScotopicShader(crateMat);
    applyScotopicShader(bandMat);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.75), crateMat);
    box.position.y = 0.31;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.1, 0.79), bandMat);
    strap.position.y = 0.42;
    holder.add(box, strap);
  }

  g.add(holder);
  return g;
}

export function createStructureMesh(
  st: BuiltStructure,
  tex: WorldTextures,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(st.x, st.y, st.z);
  g.rotation.y = st.yaw;

  const woodMat = new THREE.MeshStandardMaterial({
    color: st.tier >= 3 ? 0x475569 : 0xffffff,
    map: st.tier >= 3 ? tex.metalColor : tex.plankColor,
    roughness: 0.75,
    metalness: st.tier >= 3 ? 0.55 : 0.08,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    map: tex.stoneColor,
    roughness: 0.85,
  });
  applyScotopicShader(woodMat);
  applyScotopicShader(stoneMat);

  if (st.kind === 'wall') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.35, 0.48), woodMat);
    base.position.y = 1.18;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 0.56), stoneMat);
    beam.position.y = 2.2;
    g.add(base, beam);
    for (let i = -2; i <= 2; i++) {
      const stake = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 5), woodMat);
      stake.position.set(i * 0.55, 2.55, 0);
      g.add(stake);
    }
  } else if (st.kind === 'chest') {
    const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.78), woodMat);
    chestBody.position.y = 0.34;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.82), stoneMat);
    lid.position.y = 0.78;
    const clasp = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.65,
        metalness: 0.8,
        roughness: 0.25,
      }),
    );
    clasp.position.set(0, 0.62, -0.41);
    g.add(chestBody, lid, clasp);
  } else if (st.kind === 'fountain') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.68, 12), stoneMat);
    basin.position.y = 0.34;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.45, 8), stoneMat);
    pillar.position.y = 0.75;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.3, 0.22, 10), stoneMat);
    bowl.position.y = 1.38;

    const waterColor = !st.connectedToRiver
      ? 0x475569
      : st.purified
        ? 0x38bdf8
        : 0x84cc16;
    const waterEmissive = !st.connectedToRiver
      ? 0x0f172a
      : st.purified
        ? 0x0284c7
        : 0x3f6212;

    const waterMat = new THREE.MeshStandardMaterial({
      color: waterColor,
      emissive: waterEmissive,
      emissiveIntensity: st.connectedToRiver ? 0.9 : 0.2,
      roughness: 0.15,
      metalness: 0.35,
    });
    applyScotopicShader(waterMat);

    const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.14, 12), waterMat);
    waterPool.name = 'fountain-water';
    waterPool.position.y = 0.66;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.75, 8), waterMat);
    spout.name = 'fountain-spout';
    spout.position.y = 1.05;
    spout.visible = st.connectedToRiver;

    // Purifier cartridge mounted visibly on fountain when purified
    const purifierGroup = new THREE.Group();
    purifierGroup.name = 'fountain-purifier-unit';
    purifierGroup.visible = st.purified;
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.72, 10),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.7,
        metalness: 0.65,
        roughness: 0.25,
      }),
    );
    tank.position.set(0.68, 0.86, 0);
    const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.1), stoneMat);
    pipe.position.set(0.36, 1.06, 0);
    purifierGroup.add(tank, pipe);

    g.add(basin, pillar, bowl, waterPool, spout, purifierGroup);
  } else if (st.kind === 'purifier') {
    const tankMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.8,
      metalness: 0.6,
      roughness: 0.3,
    });
    applyScotopicShader(tankMat);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.7), stoneMat);
    stand.position.y = 0.18;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.95, 10), tankMat);
    cyl.position.y = 0.8;
    g.add(stand, cyl);
  } else if (st.kind === 'torch' || st.kind === 'campfire') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, st.kind === 'campfire' ? 0.35 : 1.7, 7), woodMat);
    post.position.y = st.kind === 'campfire' ? 0.18 : 0.85;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.56, 6),
      new THREE.MeshBasicMaterial({ color: 0xfb923c }),
    );
    flame.position.y = st.kind === 'campfire' ? 0.55 : 1.92;
    const pt = new THREE.PointLight(0xff8c3a, 2.8, 12, 1.6);
    pt.position.y = st.kind === 'campfire' ? 0.8 : 2.05;
    g.add(post, flame, pt);
  } else if (st.kind === 'trap') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.06, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    const bait = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: st.triggered ? 0xef4444 : 0xfbbf24 }),
    );
    bait.position.y = 0.08;
    g.add(ring, bait);
  } else if (st.kind === 'computer') {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.78), woodMat);
    desk.position.y = 0.36;
    const monitorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.62, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 }),
    );
    monitorFrame.position.set(0, 1.12, -0.1);
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }),
    );
    stand.position.set(0, 0.82, -0.1);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.52),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    screen.position.set(0, 1.12, -0.045);
    screen.rotation.y = Math.PI;
    const screenFront = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.52),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    );
    screenFront.position.set(0, 1.12, -0.044);
    // Chrome logo emblem on screen
    const logoRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.15, 16),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
    );
    logoRing.position.set(0, 1.13, -0.04);
    const logoCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.075, 16),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide }),
    );
    logoCore.position.set(0, 1.13, -0.038);
    const keyboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
    );
    keyboard.position.set(-0.08, 0.74, 0.18);
    const mousepad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.012, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }),
    );
    mousepad.position.set(0.36, 0.726, 0.18);
    const mouseBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.045, 0.13),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.3 }),
    );
    mouseBody.position.set(0.36, 0.752, 0.18);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.48, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.4 }),
    );
    tower.position.set(0.48, 0.96, -0.05);
    const screenLight = new THREE.PointLight(0x38bdf8, 1.6, 7, 1.8);
    screenLight.position.set(0, 1.15, 0.25);
    g.add(desk, stand, monitorFrame, screen, screenFront, logoRing, logoCore, keyboard, mousepad, mouseBody, tower, screenLight);
  }

  return g;
}

export function createBuildPreviewMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.42,
    wireframe: false,
    depthWrite: false,
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.8), mat);
  box.name = 'preview-solid';
  box.position.y = 0.7;
  const wire = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 0.82), wireMat);
  wire.name = 'preview-wire';
  wire.position.y = 0.7;
  g.add(box, wire);
  g.visible = false;
  return g;
}

export function updateBuildPreviewMesh(
  preview: THREE.Group,
  kind: StructureKind | undefined,
  x: number,
  y: number,
  z: number,
  yaw: number,
  valid: boolean,
  nearRiver: boolean,
): void {
  if (!kind) {
    preview.visible = false;
    return;
  }
  preview.visible = true;
  preview.position.set(x, y, z);
  preview.rotation.y = yaw;

  const solid = preview.getObjectByName('preview-solid') as THREE.Mesh;
  const wire = preview.getObjectByName('preview-wire') as THREE.Mesh;

  let sx = 1.2, sy = 1.2, sz = 0.8;
  if (kind === 'wall') { sx = 2.8; sy = 2.3; sz = 0.5; }
  else if (kind === 'chest') { sx = 1.15; sy = 0.85; sz = 0.8; }
  else if (kind === 'fountain') { sx = 2.0; sy = 1.5; sz = 2.0; }
  else if (kind === 'purifier') { sx = 0.75; sy = 1.1; sz = 0.75; }
  else if (kind === 'torch') { sx = 0.4; sy = 1.8; sz = 0.4; }
  else if (kind === 'trap') { sx = 0.9; sy = 0.25; sz = 0.9; }
  else if (kind === 'computer') { sx = 1.3; sy = 1.45; sz = 0.8; }

  solid.scale.set(sx / 1.4, sy / 1.4, sz / 0.8);
  solid.position.y = sy * 0.5;
  wire.scale.set(sx / 1.4, sy / 1.4, sz / 0.8);
  wire.position.y = sy * 0.5;

  const col = !valid ? 0xef4444 : kind === 'fountain' && nearRiver ? 0x38bdf8 : 0x22c55e;
  (solid.material as THREE.MeshBasicMaterial).color.setHex(col);
  (wire.material as THREE.MeshBasicMaterial).color.setHex(col);
}
