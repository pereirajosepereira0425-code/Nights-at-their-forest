import * as THREE from 'three';
import { applyScotopicShader } from './darkness';
import { getPcSetupProfile } from './pcSetups';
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
  lit = false,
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
  } else if (st.kind === 'floor') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 3.4), woodMat);
    deck.position.y = 0.18;
    g.add(deck);
    for (let j = -1; j <= 1; j++) {
      const joist = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.1, 0.22), stoneMat);
      joist.position.set(0, 0.05, j * 1.35);
      g.add(joist);
    }
    const corners = [
      [-1.58, -1.58],
      [1.58, -1.58],
      [-1.58, 1.58],
      [1.58, 1.58],
    ];
    for (const [cx, cz] of corners) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.22), stoneMat);
      bracket.position.set(cx, 0.13, cz);
      g.add(bracket);
    }
  } else if (st.kind === 'stairs') {
    const steps = 8;
    const stairRise = 3.0;
    const stairRun = 3.6;
    for (let i = 0; i < steps; i++) {
      const frac = (i + 1) / steps;
      const treadY = frac * stairRise - 0.06;
      const treadZ = stairRun * 0.5 - ((i + 0.5) / steps) * stairRun;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.46), woodMat);
      tread.position.set(0, treadY, treadZ);
      g.add(tread);
    }
    const stringerLen = Math.hypot(stairRun, stairRise);
    const slopeAngle = Math.atan2(stairRise, stairRun);
    for (const side of [-1.1, 1.1]) {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, stringerLen), stoneMat);
      stringer.position.set(side, stairRise * 0.5, 0);
      stringer.rotation.x = slopeAngle;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, stringerLen), woodMat);
      rail.position.set(side, stairRise * 0.5 + 0.85, 0);
      rail.rotation.x = slopeAngle;
      const postBot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), stoneMat);
      postBot.position.set(side, 0.45, stairRun * 0.46);
      const postTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), stoneMat);
      postTop.position.set(side, stairRise + 0.45, -stairRun * 0.46);
      g.add(stringer, rail, postBot, postTop);
    }
  } else if (st.kind === 'pillar') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.68), stoneMat);
    plinth.position.y = 0.12;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.54, 0.36), woodMat);
    shaft.position.y = 1.51;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.72), stoneMat);
    cap.position.y = 2.89;
    g.add(plinth, shaft, cap);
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
    const profile = getPcSetupProfile(st.recipeId);
    const accentColor = parseInt(profile.accentHex.replace('#', ''), 16) || 0x38bdf8;

    if (profile.deskStyle === 'cardboard' || profile.deskStyle === 'crate') {
      // Poor Setup: Cardboard box or Milk crates + bulky CRT / netbook + duct tape
      const deskColor = profile.deskStyle === 'cardboard' ? 0x926239 : 0x1d4ed8;
      const boxDesk = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.62, 0.68),
        new THREE.MeshStandardMaterial({ color: deskColor, roughness: 0.92 }),
      );
      boxDesk.position.y = 0.31;
      const tapeStrip = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.06, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5 }),
      );
      tapeStrip.position.set(0, 0.56, 0.12);

      if (profile.deskStyle === 'cardboard') {
        const crtBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.46, 0.48),
          new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
        );
        crtBox.position.set(0, 0.85, -0.06);
        const crtScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.42, 0.32),
          new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }),
        );
        crtScreen.position.set(0, 0.86, 0.185);
        const beigeTower = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.42, 0.42),
          new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 }),
        );
        beigeTower.position.set(0.39, 0.83, -0.05);
        const oldKb = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.04, 0.17),
          new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
        );
        oldKb.position.set(-0.08, 0.64, 0.19);
        const crtGlow = new THREE.PointLight(0x4ade80, 1.1, 5.5, 1.8);
        crtGlow.position.set(0, 0.9, 0.35);
        g.add(boxDesk, tapeStrip, crtBox, crtScreen, beigeTower, oldKb, crtGlow);
      } else {
        // Milk-crate + cracked netbook
        const netBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.04, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
        );
        netBase.position.set(0, 0.64, 0.06);
        const netLid = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.32, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
        );
        netLid.position.set(0, 0.8, -0.1);
        netLid.rotation.x = -0.15;
        const netScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.42, 0.27),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
        );
        netScreen.position.set(0, 0.8, -0.08);
        netScreen.rotation.x = -0.15;
        const glow = new THREE.PointLight(0xf59e0b, 1.0, 5.0, 1.8);
        glow.position.set(0, 0.85, 0.25);
        g.add(boxDesk, tapeStrip, netBase, netLid, netScreen, glow);
      }
    } else if (profile.deskStyle === 'gamer' || profile.deskStyle === 'streamer') {
      // Mid-Range / High-End Gamer & Streamer Desk with Dual/Triple Monitors + RGB Strip + Gaming Chair
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.76, 0.82),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.45, roughness: 0.4 }),
      );
      desk.position.y = 0.38;
      const rgbTrim = new THREE.Mesh(
        new THREE.BoxGeometry(1.77, 0.04, 0.84),
        new THREE.MeshBasicMaterial({ color: accentColor }),
      );
      rgbTrim.position.y = 0.74;

      const angles = profile.monitorCount >= 3 ? [-0.36, 0, 0.36] : [-0.2, 0.2];
      const offsets = profile.monitorCount >= 3 ? [-0.6, 0, 0.6] : [-0.36, 0.36];
      for (let i = 0; i < angles.length; i++) {
        const mon = new THREE.Group();
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.42, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 }),
        );
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(0.56, 0.36),
          new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide }),
        );
        panel.position.z = 0.032;
        mon.add(frame, panel);
        mon.position.set(offsets[i], 1.12, -0.14 + Math.abs(angles[i]) * 0.2);
        mon.rotation.y = -angles[i];
        g.add(mon);
      }

      if (profile.deskStyle === 'streamer') {
        const ringLight = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.025, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
        );
        ringLight.position.set(0, 1.56, -0.18);
        g.add(ringLight);
      }

      const glassTower = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.52, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.2, emissive: accentColor, emissiveIntensity: 0.35 }),
      );
      glassTower.position.set(0.68, 1.02, 0.04);
      const gamerChairSeat = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.12, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
      );
      gamerChairSeat.position.set(0, 0.46, 0.68);
      const gamerChairBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.72, 0.1),
        new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45 }),
      );
      gamerChairBack.position.set(0, 0.84, 0.9);
      const rgbLight = new THREE.PointLight(accentColor, 2.2, 8.5, 1.6);
      rgbLight.position.set(0, 1.25, 0.35);
      g.add(desk, rgbTrim, glassTower, gamerChairSeat, gamerChairBack, rgbLight);
    } else if (profile.deskStyle === 'luxury_gold' || profile.deskStyle === 'diamond' || profile.deskStyle === 'cockpit') {
      // Filthy Rich / Billionaire / Trillionaire Luxury Setup
      const isDiamond = profile.deskStyle === 'diamond';
      const isCockpit = profile.deskStyle === 'cockpit';
      const baseColor = isDiamond ? 0xe0f2fe : isCockpit ? 0x1e1b4b : 0x18181b;
      const trimColor = isDiamond ? 0x67e8f9 : isCockpit ? 0xf472b6 : 0xfacc15;

      const marbleDesk = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.8, 0.94),
        new THREE.MeshStandardMaterial({ color: baseColor, metalness: 0.85, roughness: 0.15 }),
      );
      marbleDesk.position.y = 0.4;
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 0.98),
        new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.95, roughness: 0.1, emissive: trimColor, emissiveIntensity: 0.3 }),
      );
      goldTrim.position.y = 0.79;

      // 4 Curved panoramic screens
      const arcAngles = [-0.52, -0.18, 0.18, 0.52];
      for (const ang of arcAngles) {
        const mon = new THREE.Group();
        const bezel = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.46, 0.06),
          new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.92, roughness: 0.14 }),
        );
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.54, 0.4),
          new THREE.MeshBasicMaterial({ color: isDiamond ? 0xa5f3fc : isCockpit ? 0xf9a8d4 : 0xfef08a, side: THREE.DoubleSide }),
        );
        screen.position.z = 0.032;
        mon.add(bezel, screen);
        mon.position.set(Math.sin(ang) * 1.12, 1.24, -0.22 + (1 - Math.cos(ang)) * 0.72);
        mon.rotation.y = -ang;
        g.add(mon);
      }

      // Levitating Quantum / Gold Core Tower + Orbiting Ring
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.9, roughness: 0.1, emissive: trimColor, emissiveIntensity: 0.6 }),
      );
      core.position.set(0.86, 1.18, 0.08);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.03, 8, 28),
        new THREE.MeshBasicMaterial({ color: trimColor }),
      );
      halo.position.set(0.86, 1.18, 0.08);
      halo.rotation.x = Math.PI / 3;

      // Executive VIP Throne
      const throneSeat = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.14, 0.56),
        new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.7, roughness: 0.25 }),
      );
      throneSeat.position.set(0, 0.48, 0.76);
      const throneBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.92, 0.12),
        new THREE.MeshStandardMaterial({ color: isDiamond ? 0x0e7490 : 0x7f1d1d, roughness: 0.35 }),
      );
      throneBack.position.set(0, 0.96, 1.0);

      const luxLight = new THREE.PointLight(trimColor, 3.0, 11, 1.5);
      luxLight.position.set(0, 1.5, 0.3);
      g.add(marbleDesk, goldTrim, core, halo, throneSeat, throneBack, luxLight);
    } else {
      // Budget / Standard Survivor Chrome Terminal & 2007 Beige Office Cube
      const deskColor = profile.deskStyle === 'office' ? 0xcbd5e1 : undefined;
      const deskMat = deskColor
        ? new THREE.MeshStandardMaterial({ color: deskColor, roughness: 0.7 })
        : woodMat;
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.78), deskMat);
      desk.position.y = 0.36;
      const monitorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.62, 0.1),
        new THREE.MeshStandardMaterial({ color: profile.deskStyle === 'office' ? 0xd6d3d1 : 0x1e293b, roughness: 0.4, metalness: 0.6 }),
      );
      monitorFrame.position.set(0, 1.12, -0.1);
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.22, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }),
      );
      stand.position.set(0, 0.82, -0.1);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.52),
        new THREE.MeshBasicMaterial({ color: accentColor }),
      );
      screen.position.set(0, 1.12, -0.045);
      screen.rotation.y = Math.PI;
      const screenFront = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.52),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      );
      screenFront.position.set(0, 1.12, -0.044);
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
        new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.4, roughness: 0.3 }),
      );
      mouseBody.position.set(0.36, 0.752, 0.18);
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.44),
        new THREE.MeshStandardMaterial({ color: profile.deskStyle === 'office' ? 0xe7e5e4 : 0x0f172a, metalness: 0.5, roughness: 0.45 }),
      );
      tower.position.set(0.48, 0.96, -0.05);
      const screenLight = new THREE.PointLight(accentColor, 1.6, 7, 1.8);
      screenLight.position.set(0, 1.15, 0.25);
      g.add(desk, stand, monitorFrame, screen, screenFront, logoRing, logoCore, keyboard, mousepad, mouseBody, tower, screenLight);
    }
  } else if (st.kind === 'generator') {
    const genOn = st.powered !== false;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
    const tankColor = st.tier >= 3 ? 0xeab308 : 0xdc2626;
    const tankMat = new THREE.MeshStandardMaterial({ color: tankColor, metalness: 0.45, roughness: 0.35 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
    applyScotopicShader(frameMat);
    applyScotopicShader(tankMat);

    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.86), frameMat);
    skid.position.y = 0.07;
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.58, 0.56), stoneMat);
    engine.position.set(-0.12, 0.44, 0);
    const fuelTank = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.58), tankMat);
    fuelTank.position.set(0, 0.88, 0);
    const coilDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 12), copperMat);
    coilDrum.rotation.z = Math.PI / 2;
    coilDrum.position.set(0.42, 0.44, 0);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 8), frameMat);
    exhaust.position.set(-0.42, 1.15, -0.18);

    const fan = new THREE.Group();
    fan.name = 'gen-fan';
    fan.position.set(-0.55, 0.45, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10), copperMat);
    hub.rotation.z = Math.PI / 2;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), frameMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.34), frameMat);
    fan.add(hub, blade1, blade2);

    const statusLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.06),
      new THREE.MeshBasicMaterial({ color: genOn ? 0x22c55e : 0xef4444 }),
    );
    statusLed.position.set(0.32, 0.72, 0.32);

    const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), copperMat);
    outlet.position.set(0.55, 0.96, 0);

    if (genOn) {
      const genGlow = new THREE.PointLight(0x4ade80, 1.35, 5.5, 1.8);
      genGlow.position.set(0.3, 1.0, 0.45);
      g.add(genGlow);
    }
    g.add(skid, engine, fuelTank, coilDrum, exhaust, fan, statusLed, outlet);
  } else if (st.kind === 'light') {
    const isPole = st.recipeId.includes('pole') || st.name.toLowerCase().includes('pole');
    const isHanging = st.recipeId.includes('ceiling') || st.name.toLowerCase().includes('ceiling') || st.name.toLowerCase().includes('hang');
    const lightHex = st.recipeId.includes('pole') ? 0xbae6fd : 0xfff3c4;
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.32 });
    const housingMat = new THREE.MeshStandardMaterial({ color: isPole ? 0x475569 : 0xeab308, metalness: 0.45, roughness: 0.38 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: lit ? lightHex : 0x334155,
      emissive: lit ? lightHex : 0x0f172a,
      emissiveIntensity: lit ? 2.4 : 0.1,
      roughness: 0.2,
    });
    applyScotopicShader(metalMat);
    applyScotopicShader(housingMat);

    const statusDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: lit ? 0x22c55e : 0xef4444 }),
    );

    if (isPole) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.25, 8), stoneMat);
      base.position.y = 0.125;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.35, 8), metalMat);
      mast.position.y = 1.8;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.75), metalMat);
      arm.position.set(0, 3.4, -0.32);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.36), housingMat);
      hood.position.set(0, 3.32, -0.64);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.28), bulbMat);
      lens.position.set(0, 3.22, -0.64);
      statusDot.position.set(0, 0.65, 0.12);

      const pt = new THREE.PointLight(lightHex, lit ? 4.2 : 0, 22, 1.35);
      pt.name = 'electric-point-light';
      pt.visible = lit;
      pt.position.set(0, 3.05, -0.64);
      g.add(base, mast, arm, hood, lens, statusDot, pt);
    } else if (isHanging) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.12), woodMat);
      post.position.set(0, 1.25, 0.28);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.68), woodMat);
      arm.position.set(0, 2.46, 0);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 10), housingMat);
      shade.position.set(0, 2.25, -0.26);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), bulbMat);
      bulb.position.set(0, 2.1, -0.26);
      statusDot.position.set(0, 0.5, 0.2);

      const pt = new THREE.PointLight(lightHex, lit ? 3.5 : 0, 17, 1.45);
      pt.name = 'electric-point-light';
      pt.visible = lit;
      pt.position.set(0, 1.98, -0.26);
      g.add(post, arm, shade, bulb, statusDot, pt);
    } else {
      // Twin-head tripod work floodlight
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 6), metalMat);
        leg.position.set(Math.cos(a) * 0.26, 0.48, Math.sin(a) * 0.26);
        leg.rotation.z = Math.cos(a) * 0.34;
        leg.rotation.x = -Math.sin(a) * 0.34;
        g.add(leg);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), metalMat);
      stem.position.y = 1.18;
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), housingMat);
      crossbar.position.y = 1.54;
      for (const sx of [-0.22, 0.22]) {
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.16), housingMat);
        head.position.set(sx, 1.68, 0);
        const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), bulbMat);
        lens.position.set(sx, 1.68, -0.085);
        lens.rotation.y = Math.PI;
        const lensFront = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), bulbMat);
        lensFront.position.set(sx, 1.68, 0.085);
        g.add(head, lens, lensFront);
      }
      statusDot.position.set(0, 0.96, 0.08);
      const pt = new THREE.PointLight(lightHex, lit ? 3.8 : 0, 19, 1.4);
      pt.name = 'electric-point-light';
      pt.visible = lit;
      pt.position.set(0, 1.72, 0);
      g.add(stem, crossbar, statusDot, pt);
    }
  }

  return g;
}

export function getStructureWireAnchor(st: BuiltStructure): THREE.Vector3 {
  if (st.kind === 'generator') {
    return new THREE.Vector3(st.x, st.y + 0.96, st.z);
  }
  if (st.kind === 'light') {
    const isPole = st.recipeId.includes('pole') || st.name.toLowerCase().includes('pole');
    const isHanging = st.recipeId.includes('ceiling') || st.name.toLowerCase().includes('ceiling') || st.name.toLowerCase().includes('hang');
    const offset = isPole ? 3.2 : isHanging ? 2.25 : 1.54;
    return new THREE.Vector3(st.x, st.y + offset, st.z);
  }
  return new THREE.Vector3(st.x, st.y + 1.1, st.z);
}

export function createWireMesh(
  fromPos: THREE.Vector3,
  toPos: THREE.Vector3,
  powered: boolean,
): THREE.Mesh {
  const dist = fromPos.distanceTo(toPos);
  const mid = fromPos.clone().lerp(toPos, 0.5);
  const sag = Math.min(0.85, Math.max(0.18, dist * 0.08));
  mid.y = Math.max(Math.min(fromPos.y, toPos.y) - sag, groundHeightAt(mid.x, mid.z) + 0.18);
  const curve = new THREE.CatmullRomCurve3([fromPos.clone(), mid, toPos.clone()]);
  const geo = new THREE.TubeGeometry(curve, 12, 0.04, 5, false);
  const mat = new THREE.MeshStandardMaterial({
    color: powered ? 0xfacc15 : 0x334155,
    emissive: powered ? 0xca8a04 : 0x0f172a,
    emissiveIntensity: powered ? 0.95 : 0.15,
    roughness: 0.45,
    metalness: 0.4,
  });
  return new THREE.Mesh(geo, mat);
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
  else if (kind === 'floor') { sx = 3.4; sy = 0.26; sz = 3.4; }
  else if (kind === 'stairs') { sx = 2.3; sy = 3.0; sz = 3.6; }
  else if (kind === 'pillar') { sx = 0.65; sy = 3.0; sz = 0.65; }
  else if (kind === 'chest') { sx = 1.15; sy = 0.85; sz = 0.8; }
  else if (kind === 'fountain') { sx = 2.0; sy = 1.5; sz = 2.0; }
  else if (kind === 'purifier') { sx = 0.75; sy = 1.1; sz = 0.75; }
  else if (kind === 'torch') { sx = 0.4; sy = 1.8; sz = 0.4; }
  else if (kind === 'trap') { sx = 0.9; sy = 0.25; sz = 0.9; }
  else if (kind === 'computer') { sx = 1.3; sy = 1.45; sz = 0.8; }
  else if (kind === 'generator') { sx = 1.36; sy = 1.15; sz = 0.86; }
  else if (kind === 'light') { sx = 0.7; sy = 1.85; sz = 0.7; }

  solid.scale.set(sx / 1.4, sy / 1.4, sz / 0.8);
  solid.position.y = sy * 0.5;
  wire.scale.set(sx / 1.4, sy / 1.4, sz / 0.8);
  wire.position.y = sy * 0.5;

  const col = !valid ? 0xef4444 : kind === 'fountain' && nearRiver ? 0x38bdf8 : 0x22c55e;
  (solid.material as THREE.MeshBasicMaterial).color.setHex(col);
  (wire.material as THREE.MeshBasicMaterial).color.setHex(col);
}
