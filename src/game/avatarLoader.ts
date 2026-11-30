import * as THREE from 'three';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { applyScotopicShader } from './darkness';

export interface PoolBiddRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hipsPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  flashlightLight: THREE.SpotLight;
  flashlightTarget: THREE.Object3D;
  flashlightBulbMat: THREE.MeshStandardMaterial;
  beamConeMat: THREE.MeshBasicMaterial;
  auraMeshes: THREE.Mesh[];
  leftProsthetic: THREE.Group;
  rightProsthetic: THREE.Group;
  leftNaturalShinMeshes: THREE.Object3D[];
  rightNaturalShinMeshes: THREE.Object3D[];
  isRealAvatar: boolean;
}

const HEAD_GROUPS = new Set([
  'Player1',
  'Handle2',
  'Handle6',
  'Handle9',
  'Handle11',
  'Handle12',
  'Handle13',
]);
const RIGHT_UPPER_ARM_GROUPS = new Set(['Player3']);
const RIGHT_FOREARM_GROUPS = new Set(['Player2']);
const LEFT_UPPER_ARM_GROUPS = new Set(['Player5']);
const LEFT_FOREARM_GROUPS = new Set(['Player4']);
const LEFT_THIGH_GROUPS = new Set(['Player8']);
const LEFT_SHIN_GROUPS = new Set(['Player7', 'Handle4']);
const RIGHT_THIGH_GROUPS = new Set(['Player10']);
const RIGHT_SHIN_GROUPS = new Set(['Player9']);

// Core humanoid OBJ coordinate anchor (measured directly from Player1..Player10, ignoring wide Aura/Back items)
const BODY_CENTER_X = 0;
const BODY_MIN_Y = 100.99;
const BODY_CENTER_Z = -0.02;
const AVATAR_SCALE = 0.36;

function fixRobloxMaterial(mat: THREE.Material, maxAnisotropy: number): THREE.MeshStandardMaterial {
  const src = mat as THREE.MeshPhongMaterial;
  const name = src.name || '';
  const hasDiffuseMap = Boolean(src.map);

  if (src.map) {
    src.map.colorSpace = THREE.SRGBColorSpace;
    src.map.anisotropy = maxAnisotropy;
  }

  const isAura = name.includes('Handle7');
  const isGlasses = name.includes('Handle13');

  const std = new THREE.MeshStandardMaterial({
    name,
    map: src.map ?? null,
    color: hasDiffuseMap ? new THREE.Color(0xffffff) : src.color ? src.color.clone() : new THREE.Color(0x9ca3af),
    bumpMap: src.bumpMap ?? null,
    bumpScale: src.bumpMap ? 0.018 : 0,
    roughness: isAura ? 0.2 : isGlasses ? 0.12 : 0.62,
    metalness: name.includes('Handle11') || isGlasses ? 0.32 : 0.06,
    emissive: isAura ? new THREE.Color(0x38bdf8) : new THREE.Color(0x000000),
    emissiveMap: isAura ? src.emissiveMap ?? src.map ?? null : null,
    emissiveIntensity: isAura ? 1.15 : 0,
    alphaMap: null,
    transparent: isAura || isGlasses,
    opacity: isAura ? 0.85 : isGlasses ? 0.82 : 1.0,
    depthWrite: !isAura,
    side: isAura ? THREE.DoubleSide : THREE.FrontSide,
  });

  if (std.emissiveMap) {
    std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  if (!isAura) {
    applyScotopicShader(std);
  }

  return std;
}

function attachRetroFlashlight(
  rightElbowPivot: THREE.Group,
  root: THREE.Group,
): {
  spot: THREE.SpotLight;
  spotTarget: THREE.Object3D;
  bulbMat: THREE.MeshStandardMaterial;
  beamConeMat: THREE.MeshBasicMaterial;
} {
  const torchGroup = new THREE.Group();
  // Anchored at the lower tip of the right forearm/hand, aligned horizontally along -Z when arm aims forward
  torchGroup.position.set(0.02, -0.26, -0.06);
  torchGroup.rotation.x = -Math.PI / 2;

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.45,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.26, 8), handleMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.1;

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.052, 0.08, 8), bezelMat);
  head.rotation.x = Math.PI / 2;
  head.position.z = -0.25;

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.064, 10), bulbMat);
  lens.rotation.y = Math.PI;
  lens.position.z = -0.292;

  const beamGeo = new THREE.ConeGeometry(1.75, 11, 14, 1, true);
  beamGeo.translate(0, -5.5, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamConeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const beamCone = new THREE.Mesh(beamGeo, beamConeMat);
  beamCone.position.z = -0.32;

  torchGroup.add(body, head, lens, beamCone);
  rightElbowPivot.add(torchGroup);

  const spot = new THREE.SpotLight(0xfff6d8, 22, 44, Math.PI / 4.2, 0.55, 1.15);
  spot.position.set(0.28, 1.45, -0.25);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0.9, -14);
  root.add(spot);
  root.add(spotTarget);
  spot.target = spotTarget;

  return { spot, spotTarget, bulbMat, beamConeMat };
}

function reanchorGeometryToWorldPivot(
  geom: THREE.BufferGeometry,
  pivotWorldPos: THREE.Vector3,
): void {
  geom.translate(-BODY_CENTER_X, -BODY_MIN_Y, -BODY_CENTER_Z);
  geom.scale(AVATAR_SCALE, AVATAR_SCALE, AVATAR_SCALE);
  geom.translate(-pivotWorldPos.x, -pivotWorldPos.y, -pivotWorldPos.z);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
}

type JacketBucket = 'torso' | 'leftUpper' | 'leftLower' | 'rightUpper' | 'rightLower';

/**
 * Splits poolBidd's white jacket (Handle3) into torso + 4 articulated arm sleeves
 * by triangle centroid so sleeves bend & swing naturally with upper arms & forearms.
 */
function splitJacketGeometry(srcMesh: THREE.Mesh): Record<JacketBucket, THREE.BufferGeometry | null> {
  const nonIdx = srcMesh.geometry.index ? srcMesh.geometry.toNonIndexed() : srcMesh.geometry;
  const pos = nonIdx.getAttribute('position');
  const norm = nonIdx.getAttribute('normal');
  const uv = nonIdx.getAttribute('uv');

  const buckets: Record<JacketBucket, { p: number[]; n: number[]; u: number[] }> = {
    torso: { p: [], n: [], u: [] },
    leftUpper: { p: [], n: [], u: [] },
    leftLower: { p: [], n: [], u: [] },
    rightUpper: { p: [], n: [], u: [] },
    rightLower: { p: [], n: [], u: [] },
  };

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;

    let key: JacketBucket = 'torso';
    if (cx < -0.66) {
      key = cy >= 103.32 ? 'leftUpper' : 'leftLower';
    } else if (cx > 0.66) {
      key = cy >= 103.32 ? 'rightUpper' : 'rightLower';
    }

    const b = buckets[key];
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      b.p.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
      if (norm) b.n.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx));
      if (uv) b.u.push(uv.getX(idx), uv.getY(idx));
    }
  }

  const out = {} as Record<JacketBucket, THREE.BufferGeometry | null>;
  for (const key of Object.keys(buckets) as JacketBucket[]) {
    const b = buckets[key];
    if (b.p.length === 0) {
      out[key] = null;
      continue;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    if (b.n.length > 0) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    if (b.u.length > 0) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    out[key] = g;
  }
  return out;
}

export async function loadPoolBiddAvatar(
  maxAnisotropy = 4,
  enableShadows = true,
): Promise<PoolBiddRig> {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const hipsPivot = new THREE.Group();
  const torsoGroup = new THREE.Group();
  const headPivot = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const leftElbowPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const rightElbowPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const leftKneePivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const rightKneePivot = new THREE.Group();
  const auraMeshes: THREE.Mesh[] = [];
  const leftNaturalShinMeshes: THREE.Object3D[] = [];
  const rightNaturalShinMeshes: THREE.Object3D[] = [];

  const prostheticMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.85,
    roughness: 0.25,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
  });
  const makeProsthetic = () => {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.36, 8), prostheticMat);
    rod.position.y = -0.18;
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), prostheticMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.22), prostheticMat);
    blade.position.set(0, -0.35, -0.04);
    g.add(rod, joint, blade);
    g.visible = false;
    return g;
  };
  const leftProsthetic = makeProsthetic();
  const rightProsthetic = makeProsthetic();
  leftKneePivot.add(leftProsthetic);
  rightKneePivot.add(rightProsthetic);

  root.add(bodyPivot);

  // World-space anatomical joint positions relative to grounded (0, 0, 0)
  const hipsWorld = new THREE.Vector3(0, (102.05 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const torsoWorld = new THREE.Vector3(0, (103.1 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const headWorld = new THREE.Vector3(0, (104.94 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const leftShoulderWorld = new THREE.Vector3(-0.92 * AVATAR_SCALE, (104.12 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const rightShoulderWorld = new THREE.Vector3(0.92 * AVATAR_SCALE, (104.12 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const leftElbowWorld = new THREE.Vector3(-0.98 * AVATAR_SCALE, (103.32 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const rightElbowWorld = new THREE.Vector3(0.98 * AVATAR_SCALE, (103.32 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const leftHipWorld = new THREE.Vector3(-0.3 * AVATAR_SCALE, (102.05 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const rightHipWorld = new THREE.Vector3(0.3 * AVATAR_SCALE, (102.05 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const leftKneeWorld = new THREE.Vector3(-0.3 * AVATAR_SCALE, (101.66 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const rightKneeWorld = new THREE.Vector3(0.3 * AVATAR_SCALE, (101.66 - BODY_MIN_Y) * AVATAR_SCALE, 0);
  const zeroPos = new THREE.Vector3(0, 0, 0);

  // Build hierarchical local transforms
  hipsPivot.position.copy(hipsWorld);
  torsoGroup.position.copy(torsoWorld).sub(hipsWorld);
  headPivot.position.copy(headWorld).sub(torsoWorld);
  leftArmPivot.position.copy(leftShoulderWorld).sub(torsoWorld);
  leftElbowPivot.position.copy(leftElbowWorld).sub(leftShoulderWorld);
  rightArmPivot.position.copy(rightShoulderWorld).sub(torsoWorld);
  rightElbowPivot.position.copy(rightElbowWorld).sub(rightShoulderWorld);
  leftLegPivot.position.copy(leftHipWorld).sub(hipsWorld);
  leftKneePivot.position.copy(leftKneeWorld).sub(leftHipWorld);
  rightLegPivot.position.copy(rightHipWorld).sub(hipsWorld);
  rightKneePivot.position.copy(rightKneeWorld).sub(rightHipWorld);

  bodyPivot.add(hipsPivot);
  hipsPivot.add(torsoGroup, leftLegPivot, rightLegPivot);
  torsoGroup.add(headPivot, leftArmPivot, rightArmPivot);
  leftArmPivot.add(leftElbowPivot);
  rightArmPivot.add(rightElbowPivot);
  leftLegPivot.add(leftKneePivot);
  rightLegPivot.add(rightKneePivot);

  try {
    const mtlLoader = new MTLLoader();
    mtlLoader.setPath('/assets/avatar/');
    mtlLoader.setResourcePath('/assets/avatar/');
    const materials = await mtlLoader.loadAsync('avatar.mtl');
    materials.preload();

    const objLoader = new OBJLoader();
    objLoader.setMaterials(materials);
    objLoader.setPath('/assets/avatar/');
    const loadedObj = await objLoader.loadAsync('avatar.obj');

    const fixedMaterialCache = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const meshesToAssign: THREE.Mesh[] = [];
    loadedObj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        meshesToAssign.push(child as THREE.Mesh);
      }
    });

    const mapMeshMaterial = (m: THREE.Material | THREE.Material[]) => {
      if (Array.isArray(m)) {
        return m.map((sub) => {
          if (!fixedMaterialCache.has(sub)) fixedMaterialCache.set(sub, fixRobloxMaterial(sub, maxAnisotropy));
          return fixedMaterialCache.get(sub)!;
        });
      }
      if (!fixedMaterialCache.has(m)) fixedMaterialCache.set(m, fixRobloxMaterial(m, maxAnisotropy));
      return fixedMaterialCache.get(m)!;
    };

    for (const mesh of meshesToAssign) {
      const groupName = mesh.name || '';
      const mappedMat = mapMeshMaterial(mesh.material);
      const isAura = groupName === 'Handle7';

      if (groupName === 'Handle3') {
        const split = splitJacketGeometry(mesh);
        const targetMap: Array<[JacketBucket, THREE.Group, THREE.Vector3]> = [
          ['torso', torsoGroup, torsoWorld],
          ['leftUpper', leftArmPivot, leftShoulderWorld],
          ['leftLower', leftElbowPivot, leftElbowWorld],
          ['rightUpper', rightArmPivot, rightShoulderWorld],
          ['rightLower', rightElbowPivot, rightElbowWorld],
        ];
        for (const [bucket, parentGrp, worldPivot] of targetMap) {
          const g = split[bucket];
          if (!g) continue;
          reanchorGeometryToWorldPivot(g, worldPivot);
          const partMesh = new THREE.Mesh(g, mappedMat);
          partMesh.castShadow = enableShadows;
          partMesh.receiveShadow = enableShadows;
          parentGrp.add(partMesh);
        }
        continue;
      }

      mesh.material = mappedMat;
      mesh.castShadow = enableShadows && !isAura;
      mesh.receiveShadow = enableShadows && !isAura;
      if (isAura) {
        auraMeshes.push(mesh);
        reanchorGeometryToWorldPivot(mesh.geometry, zeroPos);
        bodyPivot.add(mesh);
      } else if (HEAD_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, headWorld);
        headPivot.add(mesh);
      } else if (RIGHT_UPPER_ARM_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, rightShoulderWorld);
        rightArmPivot.add(mesh);
      } else if (RIGHT_FOREARM_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, rightElbowWorld);
        rightElbowPivot.add(mesh);
      } else if (LEFT_UPPER_ARM_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, leftShoulderWorld);
        leftArmPivot.add(mesh);
      } else if (LEFT_FOREARM_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, leftElbowWorld);
        leftElbowPivot.add(mesh);
      } else if (LEFT_THIGH_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, leftHipWorld);
        leftLegPivot.add(mesh);
      } else if (LEFT_SHIN_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, leftKneeWorld);
        leftKneePivot.add(mesh);
        leftNaturalShinMeshes.push(mesh);
      } else if (RIGHT_THIGH_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, rightHipWorld);
        rightLegPivot.add(mesh);
      } else if (RIGHT_SHIN_GROUPS.has(groupName)) {
        reanchorGeometryToWorldPivot(mesh.geometry, rightKneeWorld);
        rightKneePivot.add(mesh);
        rightNaturalShinMeshes.push(mesh);
      } else {
        reanchorGeometryToWorldPivot(mesh.geometry, torsoWorld);
        torsoGroup.add(mesh);
      }
    }

    const { spot, spotTarget, bulbMat, beamConeMat } = attachRetroFlashlight(rightElbowPivot, root);

    return {
      root,
      bodyPivot,
      hipsPivot,
      torsoGroup,
      headPivot,
      leftArmPivot,
      leftElbowPivot,
      rightArmPivot,
      rightElbowPivot,
      leftLegPivot,
      leftKneePivot,
      rightLegPivot,
      rightKneePivot,
      flashlightLight: spot,
      flashlightTarget: spotTarget,
      flashlightBulbMat: bulbMat,
      beamConeMat,
      auraMeshes,
      leftProsthetic,
      rightProsthetic,
      leftNaturalShinMeshes,
      rightNaturalShinMeshes,
      isRealAvatar: true,
    };
  } catch (err) {
    console.warn('Failed to load poolBidd OBJ/MTL, using emergency rig:', err);
    const { spot, spotTarget, bulbMat, beamConeMat } = attachRetroFlashlight(rightElbowPivot, root);
    return {
      root,
      bodyPivot,
      hipsPivot,
      torsoGroup,
      headPivot,
      leftArmPivot,
      leftElbowPivot,
      rightArmPivot,
      rightElbowPivot,
      leftLegPivot,
      leftKneePivot,
      rightLegPivot,
      rightKneePivot,
      flashlightLight: spot,
      flashlightTarget: spotTarget,
      flashlightBulbMat: bulbMat,
      beamConeMat,
      auraMeshes,
      leftProsthetic,
      rightProsthetic,
      leftNaturalShinMeshes,
      rightNaturalShinMeshes,
      isRealAvatar: false,
    };
  }
}

export interface AvatarAnimState {
  elapsed: number;
  walkDistance: number;
  vy: number;
  isMoving: boolean;
  isSprinting: boolean;
  grounded: boolean;
  flashlightOn: boolean;
  battery: number;
  aimPitch: number;
  squashX: number;
  squashY: number;
  energy: number;
  sanity: number;
  passedOut: boolean;
  leftLegTorn?: boolean;
  leftLegProsthetic?: boolean;
  rightLegTorn?: boolean;
  rightLegProsthetic?: boolean;
}

export function animatePoolBiddRig(
  rig: PoolBiddRig,
  s: AvatarAnimState,
  dt: number,
): void {
  const showLeftNat = !s.leftLegTorn && !s.leftLegProsthetic;
  const showRightNat = !s.rightLegTorn && !s.rightLegProsthetic;
  for (const m of rig.leftNaturalShinMeshes) m.visible = showLeftNat;
  for (const m of rig.rightNaturalShinMeshes) m.visible = showRightNat;
  rig.leftProsthetic.visible = Boolean(s.leftLegProsthetic);
  rig.rightProsthetic.visible = Boolean(s.rightLegProsthetic);
  const damp = 1 - Math.exp(-14 * dt);
  const slowDamp = 1 - Math.exp(-7 * dt);

  rig.bodyPivot.scale.set(s.squashX, s.squashY, s.squashX);

  const tired = s.energy < 24;
  const panicked = s.sanity < 30;

  let targetBodyY = 0;
  let targetBodyPitch = 0;
  let targetBodyRoll = 0;
  let targetHipsYaw = 0;
  let targetHipsRoll = 0;
  let targetTorsoPitch = tired ? -0.14 : 0;
  let targetTorsoYaw = 0;
  let targetHeadPitch = s.aimPitch * 0.42;
  let targetHeadYaw = 0;

  let targetLeftHipX = 0;
  let targetLeftKneeX = 0;
  let targetRightHipX = 0;
  let targetRightKneeX = 0;

  let targetLeftShoulderX = 0;
  let targetLeftShoulderZ = 0.06;
  let targetLeftElbowX = 0.22;

  let targetRightShoulderX = 0;
  let targetRightShoulderZ = -0.06;
  let targetRightElbowX = 0.22;

  if (s.passedOut) {
    // Realistic unconscious collapse forward onto forest floor
    targetBodyY = 0.22;
    targetBodyPitch = -Math.PI * 0.46;
    targetBodyRoll = 0.18;
    targetHeadPitch = -0.22;
    targetHeadYaw = -0.35;
    targetLeftShoulderX = 0.35;
    targetLeftShoulderZ = 0.42;
    targetLeftElbowX = 0.45;
    targetRightShoulderX = 0.25;
    targetRightShoulderZ = -0.38;
    targetRightElbowX = 0.55;
    targetLeftHipX = 0.18;
    targetLeftKneeX = -0.32;
    targetRightHipX = -0.12;
    targetRightKneeX = -0.22;
  } else if (!s.grounded) {
    // Realistic Jump Arc: Knee tuck on ascent, landing reach on descent
    const ascending = s.vy > 0.6;
    targetBodyY = 0;
    targetTorsoPitch = ascending ? -0.14 : 0.05;
    targetLeftHipX = ascending ? 0.85 : 0.32;
    targetLeftKneeX = ascending ? -1.15 : -0.45;
    targetRightHipX = ascending ? -0.35 : 0.12;
    targetRightKneeX = ascending ? -0.55 : -0.32;
    targetLeftShoulderX = ascending ? 0.95 : 0.45;
    targetLeftShoulderZ = 0.38;
    targetLeftElbowX = 0.65;
    targetRightShoulderX = s.flashlightOn ? 1.18 + s.aimPitch * 0.55 : ascending ? 0.85 : 0.35;
    targetRightShoulderZ = -0.32;
    targetRightElbowX = s.flashlightOn ? 0.35 : 0.55;
  } else if (s.isMoving) {
    // Realistic Multi-Joint Gait (Walk vs Athletic Sprint)
    const phase = s.walkDistance * (s.isSprinting ? 2.55 : 2.95);
    const sinP = Math.sin(phase);
    const cosP = Math.cos(phase);
    const bounce = Math.abs(sinP);

    const strideAmp = s.isSprinting ? 0.92 : tired ? 0.44 : 0.62;
    targetBodyY = bounce * (s.isSprinting ? 0.085 : 0.042);
    targetTorsoPitch = s.isSprinting ? -0.24 : tired ? -0.16 : -0.07;
    targetHipsYaw = sinP * (s.isSprinting ? 0.16 : 0.1);
    targetHipsRoll = cosP * (s.isSprinting ? 0.05 : 0.03);
    targetTorsoYaw = -sinP * (s.isSprinting ? 0.19 : 0.11);

    // Thigh drive + realistic swing-phase knee flexion (foot lifts behind as leg swings forward)
    targetLeftHipX = sinP * strideAmp;
    targetRightHipX = -sinP * strideAmp;
    const leftSwingLift = Math.max(0, cosP);
    const rightSwingLift = Math.max(0, -cosP);
    targetLeftKneeX = -(s.isSprinting ? 1.25 : 0.82) * leftSwingLift - 0.1;
    targetRightKneeX = -(s.isSprinting ? 1.25 : 0.82) * rightSwingLift - 0.1;

    // Counter-swinging arms with natural forward elbow flexion
    const armAmp = s.isSprinting ? 0.95 : 0.62;
    targetLeftShoulderX = -sinP * armAmp;
    targetLeftShoulderZ = s.isSprinting ? 0.18 : 0.1;
    targetLeftElbowX = s.isSprinting ? 1.12 : 0.42 + Math.max(0, -sinP) * 0.42;

    if (s.flashlightOn && s.battery > 0.5) {
      targetRightShoulderX = 1.16 + s.aimPitch * 0.65 + sinP * 0.08;
      targetRightShoulderZ = -0.06;
      targetRightElbowX = 0.34;
    } else {
      targetRightShoulderX = sinP * armAmp;
      targetRightShoulderZ = s.isSprinting ? -0.18 : -0.1;
      targetRightElbowX = s.isSprinting ? 1.12 : 0.42 + Math.max(0, sinP) * 0.42;
    }

    // Impact squash slightly flexes knees right after landing
    if (s.squashY < 0.96) {
      targetLeftKneeX -= 0.45;
      targetRightKneeX -= 0.45;
    }
  } else {
    // Realistic Breathing Idle + Tired Slouch / Low-Sanity Glance
    const breathRate = tired ? 3.8 : 2.1;
    const breath = Math.sin(s.elapsed * breathRate);
    targetBodyY = breath * (tired ? 0.022 : 0.012);
    targetTorsoPitch = (tired ? -0.15 : -0.02) + breath * 0.02;
    targetHipsRoll = Math.sin(s.elapsed * 0.9) * 0.02;
    targetHeadPitch += (tired ? -0.18 : 0) + breath * 0.025;
    targetHeadYaw = panicked ? Math.sin(s.elapsed * 2.4) * 0.22 : Math.sin(s.elapsed * 0.7) * 0.07;

    targetLeftShoulderX = breath * 0.04;
    targetLeftShoulderZ = 0.08 + breath * 0.02;
    targetLeftElbowX = 0.22;

    if (s.flashlightOn && s.battery > 0.5) {
      targetRightShoulderX = 1.12 + s.aimPitch * 0.65 + breath * 0.03;
      targetRightShoulderZ = -0.05;
      targetRightElbowX = 0.32;
    } else {
      targetRightShoulderX = -breath * 0.04;
      targetRightShoulderZ = -0.08 - breath * 0.02;
      targetRightElbowX = 0.22;
    }
  }

  // Smoothly interpolate every joint
  rig.bodyPivot.position.y += (targetBodyY - rig.bodyPivot.position.y) * (s.passedOut ? slowDamp : damp);
  rig.bodyPivot.rotation.x += (targetBodyPitch - rig.bodyPivot.rotation.x) * (s.passedOut ? slowDamp : damp);
  rig.bodyPivot.rotation.z += (targetBodyRoll - rig.bodyPivot.rotation.z) * (s.passedOut ? slowDamp : damp);

  rig.hipsPivot.rotation.y += (targetHipsYaw - rig.hipsPivot.rotation.y) * damp;
  rig.hipsPivot.rotation.z += (targetHipsRoll - rig.hipsPivot.rotation.z) * damp;

  rig.torsoGroup.rotation.x += (targetTorsoPitch - rig.torsoGroup.rotation.x) * damp;
  rig.torsoGroup.rotation.y += (targetTorsoYaw - rig.torsoGroup.rotation.y) * damp;

  rig.headPivot.rotation.x += (targetHeadPitch - rig.headPivot.rotation.x) * damp;
  rig.headPivot.rotation.y += (targetHeadYaw - rig.headPivot.rotation.y) * damp;

  rig.leftLegPivot.rotation.x += (targetLeftHipX - rig.leftLegPivot.rotation.x) * damp;
  rig.leftKneePivot.rotation.x += (targetLeftKneeX - rig.leftKneePivot.rotation.x) * damp;
  rig.rightLegPivot.rotation.x += (targetRightHipX - rig.rightLegPivot.rotation.x) * damp;
  rig.rightKneePivot.rotation.x += (targetRightKneeX - rig.rightKneePivot.rotation.x) * damp;

  rig.leftArmPivot.rotation.x += (targetLeftShoulderX - rig.leftArmPivot.rotation.x) * damp;
  rig.leftArmPivot.rotation.z += (targetLeftShoulderZ - rig.leftArmPivot.rotation.z) * damp;
  rig.leftElbowPivot.rotation.x += (targetLeftElbowX - rig.leftElbowPivot.rotation.x) * damp;

  rig.rightArmPivot.rotation.x += (targetRightShoulderX - rig.rightArmPivot.rotation.x) * damp;
  rig.rightArmPivot.rotation.z += (targetRightShoulderZ - rig.rightArmPivot.rotation.z) * damp;
  rig.rightElbowPivot.rotation.x += (targetRightElbowX - rig.rightElbowPivot.rotation.x) * damp;

  // Aim flashlight spot target directly ahead along camera pitch (dims if passed out)
  rig.flashlightTarget.position.set(0, 1.25 + Math.sin(s.aimPitch) * 14, -14);

  let flicker = 1;
  if (s.battery < 18 && s.flashlightOn) {
    flicker = Math.sin(s.elapsed * 37) > -0.35 ? 0.8 : 0.15;
  }
  const active = s.flashlightOn && s.battery > 0.5 && !s.passedOut;
  rig.flashlightLight.intensity = active ? 22 * flicker : 0;
  rig.flashlightBulbMat.emissiveIntensity = active ? 1.8 * flicker : 0.05;
  rig.beamConeMat.opacity = active ? 0.065 * flicker : 0;

  for (const aura of rig.auraMeshes) {
    const mat = aura.material as THREE.MeshStandardMaterial;
    if (mat) {
      mat.emissiveIntensity = s.passedOut ? 0.25 : 0.75 + Math.sin(s.elapsed * 3.2) * 0.25;
    }
  }
}

export function createRemoteTeammateMesh(name: string): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 });

  const bodyPivot = new THREE.Group();
  bodyPivot.name = 'remote-body';
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), coatMat);
  torso.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.66;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.48), hairMat);
  hair.position.set(0, 1.84, 0.04);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.26), pantsMat);
  leftLeg.name = 'remote-left-leg';
  leftLeg.position.set(-0.16, 0.34, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.26), pantsMat);
  rightLeg.name = 'remote-right-leg';
  rightLeg.position.set(0.16, 0.34, 0);

  const badge = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  badge.name = 'remote-status-orb';
  badge.position.set(0, 2.22, 0);

  bodyPivot.add(torso, head, hair, leftLeg, rightLeg);
  g.add(bodyPivot, badge);
  g.userData.name = name;
  return g;
}
