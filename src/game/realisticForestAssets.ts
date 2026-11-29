import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyScotopicShader } from './darkness';
import type { BuiltForest } from './forestBuilder';
import type { QualityPreset } from './types';
import {
  groundHeightAt,
  isProtectedCorridor,
  seededRandom,
  type WorldLayout,
} from './worldData';

const simplifier = new SimplifyModifier();

async function simplifyScanGeometry(
  geom: THREE.BufferGeometry,
  targetVerts: number,
): Promise<THREE.BufferGeometry> {
  try {
    const posCount = geom.getAttribute('position')?.count ?? 0;
    if (posCount <= targetVerts) return geom;
    const removeCount = Math.max(0, posCount - targetVerts);
    const simplified = await simplifier.modify(geom, removeCount);
    simplified.computeBoundingBox();
    simplified.computeBoundingSphere();
    return simplified;
  } catch {
    return geom;
  }
}

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function loadTextureAsync(
  loader: THREE.TextureLoader,
  url: string,
  colorSpace: THREE.ColorSpace,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = colorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = maxAnisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject,
    );
  });
}

/**
 * Extracts the lush upper-left pine needle sprig from polyhaven's pine_tree_01_twig_diff_1k.jpg
 * and converts its pure black background into clean anti-aliased alpha cutout transparency.
 */
async function createRealPineNeedleTexture(maxAnisotropy: number): Promise<THREE.CanvasTexture> {
  const img = await loadImageElement('/assets/models/pine_tree_01/textures/pine_tree_01_twig_diff_1k.jpg');
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Upper-left sprig sits cleanly inside (8..236, 20..462) of the 1024x1024 atlas
  const sx = Math.round(img.width * 0.015);
  const sy = Math.round(img.height * 0.02);
  const sw = Math.round(img.width * 0.22);
  const sh = Math.round(img.height * 0.43);

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const sum = r + g + b;
    if (sum <= 30) {
      data[i + 3] = 0;
    } else if (sum < 62) {
      data[i + 3] = Math.round(((sum - 30) / 32) * 255);
    } else {
      // Slightly lift pine needle albedo so moonlight & flashlight catch individual needles richly
      data[i] = Math.min(255, Math.round(r * 1.15));
      data[i + 1] = Math.min(255, Math.round(g * 1.18));
      data[i + 2] = Math.min(255, Math.round(b * 1.1));
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildRealisticPineTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Main tapered conifer trunk in 3 organic sections
  const low = new THREE.CylinderGeometry(0.30, 0.46, 3.0, 9);
  low.translate(0, 1.5, 0);
  parts.push(low);

  const mid = new THREE.CylinderGeometry(0.18, 0.30, 3.4, 8);
  mid.translate(0.03, 4.6, -0.02);
  parts.push(mid);

  const top = new THREE.CylinderGeometry(0.04, 0.18, 2.8, 7);
  top.translate(0.01, 7.6, 0.01);
  parts.push(top);

  // 4 root flare buttresses at base
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const root = new THREE.CylinderGeometry(0.08, 0.20, 1.05, 5);
    root.rotateZ(0.45);
    root.rotateY(a);
    root.translate(Math.cos(a) * 0.34, 0.38, Math.sin(a) * 0.34);
    parts.push(root);
  }

  return mergeGeometries(parts, false)!;
}

function buildRealisticPineFoliageGeometry(): THREE.BufferGeometry {
  const cards: THREE.BufferGeometry[] = [];

  // 4 lush radiating bough tiers (curved outward-drooping crossed real-needle planes)
  const tiers = [
    { y: 3.1, count: 6, radius: 2.05, tilt: 1.08, cardW: 1.85, cardH: 2.35 },
    { y: 4.5, count: 6, radius: 1.72, tilt: 1.02, cardW: 1.65, cardH: 2.15 },
    { y: 5.9, count: 5, radius: 1.32, tilt: 0.94, cardW: 1.38, cardH: 1.85 },
    { y: 7.2, count: 4, radius: 0.88, tilt: 0.82, cardW: 1.05, cardH: 1.48 },
  ];

  for (let tIdx = 0; tIdx < tiers.length; tIdx++) {
    const t = tiers[tIdx];
    for (let i = 0; i < t.count; i++) {
      const yaw = (i / t.count) * Math.PI * 2 + tIdx * 0.48;
      // Primary needle bough sloping outward
      const bough = new THREE.PlaneGeometry(t.cardW, t.cardH, 1, 2);
      bough.translate(0, t.cardH * 0.45, 0);
      bough.rotateX(t.tilt);
      bough.rotateY(yaw);
      bough.translate(Math.sin(yaw) * 0.16, t.y, Math.cos(yaw) * 0.16);
      cards.push(bough);

      // Crossed vertical-twist needle vane for volumetric 3D silhouette from every angle
      const cross = new THREE.PlaneGeometry(t.cardW * 0.88, t.cardH * 0.95, 1, 1);
      cross.translate(0, t.cardH * 0.42, 0);
      cross.rotateY(Math.PI / 2.3);
      cross.rotateX(t.tilt * 0.92);
      cross.rotateY(yaw);
      cross.translate(Math.sin(yaw) * 0.22, t.y + 0.06, Math.cos(yaw) * 0.22);
      cards.push(cross);
    }
  }

  // Crown spire tip (crossed vertical needle sprigs)
  for (let c = 0; c < 2; c++) {
    const spire = new THREE.PlaneGeometry(1.15, 1.85, 1, 1);
    spire.translate(0, 8.65, 0);
    spire.rotateY(c * (Math.PI / 2) + 0.25);
    cards.push(spire);
  }

  return mergeGeometries(cards, false)!;
}

function buildRealisticDeadTreeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.45, 5.4, 8);
  trunk.translate(0, 2.7, 0);
  parts.push(trunk);

  const limb1 = new THREE.CylinderGeometry(0.06, 0.14, 2.2, 6);
  limb1.rotateZ(0.85);
  limb1.translate(0.68, 3.6, 0.12);
  parts.push(limb1);

  const limb2 = new THREE.CylinderGeometry(0.05, 0.12, 1.8, 6);
  limb2.rotateZ(-0.78);
  limb2.rotateY(1.2);
  limb2.translate(-0.45, 4.1, -0.32);
  parts.push(limb2);

  return mergeGeometries(parts, false)!;
}

function normalizeMeshGeometryBottomCenter(
  rawGeom: THREE.BufferGeometry,
  targetSpanMeters: number,
  useHeightAsSpan = false,
): THREE.BufferGeometry {
  const geom = rawGeom.clone();
  geom.computeBoundingBox();
  const box = geom.boundingBox!;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const refDim = useHeightAsSpan ? Math.max(0.001, size.y) : Math.max(0.001, size.x, size.z);
  const scale = targetSpanMeters / refDim;

  geom.translate(-center.x, -box.min.y, -center.z);
  geom.scale(scale, scale, scale);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

function patchMaterialForForest(mat: THREE.Material, maxAnisotropy: number): THREE.MeshStandardMaterial {
  const src = mat as THREE.MeshStandardMaterial;
  if (src.map) {
    src.map.colorSpace = THREE.SRGBColorSpace;
    src.map.anisotropy = maxAnisotropy;
  }
  if (src.normalMap) src.normalMap.anisotropy = maxAnisotropy;
  if (src.roughnessMap) src.roughnessMap.anisotropy = maxAnisotropy;
  applyScotopicShader(src);
  return src;
}

export function applyForestQualityPreset(
  forest: BuiltForest,
  quality: QualityPreset,
): void {
  const isHigh = quality === 'high';
  const hasRealisticModels = forest.realisticObjects.length > 0;

  for (const obj of forest.realisticObjects) {
    obj.visible = isHigh;
  }

  for (const oldTree of forest.placeholderTrees) {
    oldTree.visible = !isHigh || !hasRealisticModels;
  }
  forest.placeholderRocks.visible = !isHigh || !hasRealisticModels;
  forest.placeholderFerns.visible = !isHigh || !hasRealisticModels;

  if (isHigh && forest.scanTerrainMaps) {
    forest.terrainMat.map = forest.scanTerrainMaps.diff;
    forest.terrainMat.normalMap = forest.scanTerrainMaps.nor;
    forest.terrainMat.normalScale.set(0.85, 0.85);
    forest.terrainMat.bumpMap = null;
    forest.terrainMat.roughnessMap = forest.scanTerrainMaps.arm;
    forest.terrainMat.roughness = 0.94;
    forest.terrainMat.color.setHex(0xd8e0d2);
  } else {
    forest.terrainMat.map = forest.retroTextures.groundColor;
    forest.terrainMat.normalMap = null;
    forest.terrainMat.bumpMap = forest.retroTextures.groundBump;
    forest.terrainMat.bumpScale = 0.05;
    forest.terrainMat.roughnessMap = null;
    forest.terrainMat.roughness = 0.94;
    forest.terrainMat.color.setHex(0xffffff);
  }
  forest.terrainMat.needsUpdate = true;

  for (const pt of forest.lanternLights) {
    pt.visible = isHigh;
  }
}

export async function upgradeForestWithRealScans(
  forest: BuiltForest,
  layout: WorldLayout,
  maxAnisotropy: number,
  enableShadows: boolean,
  getQuality: () => QualityPreset,
  isDisposed: () => boolean,
): Promise<void> {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const dummy = new THREE.Object3D();

  // 1. Upgrade Terrain with Real Photogrammetry 1K Forest Floor PBR Textures
  const floorUpgrade = Promise.all([
    loadTextureAsync(texLoader, '/assets/textures/forest_floor/forest_floor_Diffuse_1k.jpg', THREE.SRGBColorSpace, 26, 26, maxAnisotropy),
    loadTextureAsync(texLoader, '/assets/textures/forest_floor/forest_floor_nor_gl_1k.jpg', THREE.NoColorSpace, 26, 26, maxAnisotropy),
    loadTextureAsync(texLoader, '/assets/textures/forest_floor/forest_floor_arm_1k.jpg', THREE.NoColorSpace, 26, 26, maxAnisotropy),
  ])
    .then(([diff, nor, arm]) => {
      if (isDisposed()) return;
      forest.scanTerrainMaps = { diff, nor, arm };
      applyForestQualityPreset(forest, getQuality());
    })
    .catch((err) => console.warn('Forest floor scan texture fallback kept:', err));

  // 2. Upgrade Trees with Real Photogrammetry Pine & Fir Bark + Real Pine-Needle Sprigs
  const treeUpgrade = Promise.all([
    loadTextureAsync(texLoader, '/assets/models/pine_tree_01/textures/pine_tree_01_bark_diff_1k.jpg', THREE.SRGBColorSpace, 1, 2.4, maxAnisotropy),
    loadTextureAsync(texLoader, '/assets/models/pine_tree_01/textures/pine_tree_01_bark_nor_gl_1k.jpg', THREE.NoColorSpace, 1, 2.4, maxAnisotropy),
    loadTextureAsync(texLoader, '/assets/models/pine_tree_01/textures/pine_tree_01_bark_arm_1k.jpg', THREE.NoColorSpace, 1, 2.4, maxAnisotropy),
    loadTextureAsync(texLoader, '/assets/models/fir_tree_01/textures/fir_tree_01_bark_diff_1k.jpg', THREE.SRGBColorSpace, 1, 2, maxAnisotropy),
    createRealPineNeedleTexture(maxAnisotropy),
  ])
    .then(([barkDiff, barkNor, barkArm, firBarkDiff, needleTex]) => {
      if (isDisposed()) return;
      const pineTrees = layout.trees.filter((t) => t.kind === 'pine');
      const deadTrees = layout.trees.filter((t) => t.kind === 'dead');

      const realTrunkGeo = buildRealisticPineTrunkGeometry();
      const realBarkMat = new THREE.MeshStandardMaterial({
        color: 0xe6ddd4,
        map: barkDiff,
        normalMap: barkNor,
        normalScale: new THREE.Vector2(0.9, 0.9),
        roughnessMap: barkArm,
        roughness: 0.92,
      });
      applyScotopicShader(realBarkMat);

      const realFoliageGeo = buildRealisticPineFoliageGeometry();
      const realFoliageMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: needleTex,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.8,
        metalness: 0.02,
      });
      applyScotopicShader(realFoliageMat);

      const realTrunkInst = new THREE.InstancedMesh(realTrunkGeo, realBarkMat, pineTrees.length);
      const realFoliageInst = new THREE.InstancedMesh(realFoliageGeo, realFoliageMat, pineTrees.length);

      const foliageTints = [
        new THREE.Color(0xc2d4b8),
        new THREE.Color(0x9fb895),
        new THREE.Color(0xd2dec8),
        new THREE.Color(0x8fa888),
      ];

      pineTrees.forEach((t, i) => {
        const y = groundHeightAt(t.x, t.z);
        dummy.position.set(t.x, y - 0.14, t.z);
        dummy.rotation.set(0, t.rotation, 0);
        dummy.scale.set(t.scale, t.scale * (0.94 + (i % 3) * 0.08), t.scale);
        dummy.updateMatrix();
        realTrunkInst.setMatrixAt(i, dummy.matrix);
        realFoliageInst.setMatrixAt(i, dummy.matrix);
        realFoliageInst.setColorAt(i, foliageTints[t.tintIndex % foliageTints.length]);
      });

      const realDeadGeo = buildRealisticDeadTreeGeometry();
      const realDeadMat = new THREE.MeshStandardMaterial({
        color: 0xb0a79d,
        map: firBarkDiff,
        roughness: 0.95,
      });
      applyScotopicShader(realDeadMat);
      const realDeadInst = new THREE.InstancedMesh(realDeadGeo, realDeadMat, deadTrees.length);
      deadTrees.forEach((t, i) => {
        const y = groundHeightAt(t.x, t.z);
        dummy.position.set(t.x, y - 0.12, t.z);
        dummy.rotation.set(0, t.rotation, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        realDeadInst.setMatrixAt(i, dummy.matrix);
      });

      const isHigh = getQuality() === 'high';
      for (const inst of [realTrunkInst, realFoliageInst, realDeadInst]) {
        inst.castShadow = enableShadows;
        inst.receiveShadow = enableShadows;
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.computeBoundingSphere();
        inst.visible = isHigh;
        forest.group.add(inst);
        forest.realisticObjects.push(inst);
      }

      for (const oldTree of forest.placeholderTrees) {
        oldTree.visible = !isHigh;
      }
    })
    .catch((err) => console.warn('Real pine bark/needle upgrade fallback kept:', err));

  // 3. Load Real 3D Photogrammetry Boulder Scan (boulder_01)
  const boulderUpgrade = gltfLoader
    .loadAsync('/assets/models/boulder_01/boulder_01_1k.gltf')
    .then(async (gltf) => {
      if (isDisposed()) return;
      let srcMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if (!srcMesh && (obj as THREE.Mesh).isMesh) srcMesh = obj as THREE.Mesh;
      });
      if (!srcMesh) return;
      const mesh = srcMesh as THREE.Mesh;
      const rawNorm = normalizeMeshGeometryBottomCenter(mesh.geometry, 1.85, false);
      const geom = await simplifyScanGeometry(rawNorm, 1800);
      if (isDisposed()) return;
      const mat = patchMaterialForForest(mesh.material as THREE.Material, maxAnisotropy);

      const realRocks = new THREE.InstancedMesh(geom, mat, layout.rocks.length);
      layout.rocks.forEach((r, i) => {
        dummy.position.set(r.x, groundHeightAt(r.x, r.z) - 0.16, r.z);
        dummy.rotation.set(0, r.rotation, 0);
        dummy.scale.set(r.scaleX, r.scaleY, r.scaleZ);
        dummy.updateMatrix();
        realRocks.setMatrixAt(i, dummy.matrix);
      });
      const isHigh = getQuality() === 'high';
      realRocks.castShadow = enableShadows;
      realRocks.receiveShadow = enableShadows;
      realRocks.instanceMatrix.needsUpdate = true;
      realRocks.computeBoundingSphere();
      realRocks.visible = isHigh;
      forest.group.add(realRocks);
      forest.realisticObjects.push(realRocks);

      forest.placeholderRocks.visible = !isHigh;
    })
    .catch((err) => console.warn('Boulder scan failed, keeping fallback rocks:', err));

  // 4. Load Real 3D Photogrammetry Fern Scan (fern_02)
  const fernUpgrade = gltfLoader
    .loadAsync('/assets/models/fern_02/fern_02_1k.gltf')
    .then(async (gltf) => {
      if (isDisposed()) return;
      let srcMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if (!srcMesh && (obj as THREE.Mesh).isMesh) srcMesh = obj as THREE.Mesh;
      });
      if (!srcMesh) return;
      const mesh = srcMesh as THREE.Mesh;
      const rawNorm = normalizeMeshGeometryBottomCenter(mesh.geometry, 1.35, false);
      const geom = await simplifyScanGeometry(rawNorm, 1100);
      if (isDisposed()) return;
      const mat = patchMaterialForForest(mesh.material as THREE.Material, maxAnisotropy);
      mat.alphaTest = 0.42;
      mat.transparent = false;
      mat.side = THREE.DoubleSide;

      const ferns = layout.sprites.filter((s) => s.kind === 'fern');
      const realFerns = new THREE.InstancedMesh(geom, mat, ferns.length);
      ferns.forEach((s, i) => {
        dummy.position.set(s.x, groundHeightAt(s.x, s.z) - 0.04, s.z);
        dummy.rotation.set(0, i * 1.37, 0);
        dummy.scale.setScalar(s.scale * 1.15);
        dummy.updateMatrix();
        realFerns.setMatrixAt(i, dummy.matrix);
      });
      const isHigh = getQuality() === 'high';
      realFerns.receiveShadow = enableShadows;
      realFerns.instanceMatrix.needsUpdate = true;
      realFerns.computeBoundingSphere();
      realFerns.visible = isHigh;
      forest.group.add(realFerns);
      forest.realisticObjects.push(realFerns);

      forest.placeholderFerns.visible = !isHigh;
    })
    .catch((err) => console.warn('Fern scan failed, keeping billboard ferns:', err));

  // 5. Load Real 3D Photogrammetry Tree Stumps (tree_stump_01)
  const stumpUpgrade = gltfLoader
    .loadAsync('/assets/models/tree_stump_01/tree_stump_01_1k.gltf')
    .then(async (gltf) => {
      if (isDisposed()) return;
      let srcMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if (!srcMesh && (obj as THREE.Mesh).isMesh) srcMesh = obj as THREE.Mesh;
      });
      if (!srcMesh) return;
      const mesh = srcMesh as THREE.Mesh;
      const rawNorm = normalizeMeshGeometryBottomCenter(mesh.geometry, 1.1, true);
      const geom = await simplifyScanGeometry(rawNorm, 1600);
      if (isDisposed()) return;
      const mat = patchMaterialForForest(mesh.material as THREE.Material, maxAnisotropy);

      const rand = seededRandom(994411);
      const spots: Array<{ x: number; z: number; s: number; r: number }> = [];
      for (let i = 0; i < 60 && spots.length < 16; i++) {
        const angle = rand() * Math.PI * 2;
        const dist = 10.5 + rand() * 48;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        if (isProtectedCorridor(x, z, 1.8)) continue;
        spots.push({ x, z, s: 0.85 + rand() * 0.45, r: rand() * Math.PI * 2 });
      }

      const stumpInst = new THREE.InstancedMesh(geom, mat, spots.length);
      spots.forEach((sp, i) => {
        dummy.position.set(sp.x, groundHeightAt(sp.x, sp.z) - 0.08, sp.z);
        dummy.rotation.set(0, sp.r, 0);
        dummy.scale.setScalar(sp.s);
        dummy.updateMatrix();
        stumpInst.setMatrixAt(i, dummy.matrix);
      });
      stumpInst.castShadow = enableShadows;
      stumpInst.receiveShadow = enableShadows;
      stumpInst.instanceMatrix.needsUpdate = true;
      stumpInst.computeBoundingSphere();
      stumpInst.visible = getQuality() === 'high';
      forest.group.add(stumpInst);
      forest.realisticObjects.push(stumpInst);
    })
    .catch((err) => console.warn('Tree stump scan skipped:', err));

  // 6. Load Real 3D Photogrammetry Fallen Dead Logs (dead_tree_trunk)
  const logUpgrade = gltfLoader
    .loadAsync('/assets/models/dead_tree_trunk/dead_tree_trunk_1k.gltf')
    .then(async (gltf) => {
      if (isDisposed()) return;
      let srcMesh: THREE.Mesh | null = null;
      gltf.scene.traverse((obj) => {
        if (!srcMesh && (obj as THREE.Mesh).isMesh) srcMesh = obj as THREE.Mesh;
      });
      if (!srcMesh) return;
      const mesh = srcMesh as THREE.Mesh;
      const rawNorm = normalizeMeshGeometryBottomCenter(mesh.geometry, 4.6, false);
      const geom = await simplifyScanGeometry(rawNorm, 1800);
      if (isDisposed()) return;
      const mat = patchMaterialForForest(mesh.material as THREE.Material, maxAnisotropy);

      const rand = seededRandom(551177);
      const logs: Array<{ x: number; z: number; s: number; r: number }> = [];
      for (let i = 0; i < 60 && logs.length < 10; i++) {
        const angle = rand() * Math.PI * 2;
        const dist = 16 + rand() * 44;
        const x = Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        if (isProtectedCorridor(x, z, 3.2)) continue;
        logs.push({ x, z, s: 0.85 + rand() * 0.4, r: rand() * Math.PI * 2 });
      }

      const logInst = new THREE.InstancedMesh(geom, mat, logs.length);
      logs.forEach((lg, i) => {
        dummy.position.set(lg.x, groundHeightAt(lg.x, lg.z) - 0.14, lg.z);
        dummy.rotation.set(0, lg.r, 0);
        dummy.scale.setScalar(lg.s);
        dummy.updateMatrix();
        logInst.setMatrixAt(i, dummy.matrix);
      });
      logInst.castShadow = enableShadows;
      logInst.receiveShadow = enableShadows;
      logInst.instanceMatrix.needsUpdate = true;
      logInst.computeBoundingSphere();
      logInst.visible = getQuality() === 'high';
      forest.group.add(logInst);
      forest.realisticObjects.push(logInst);
    })
    .catch((err) => console.warn('Fallen log scan skipped:', err));

  // 7. Load Real 3D Scanned Wooden Lanterns at Key Landmarks
  const lanternUpgrade = gltfLoader
    .loadAsync('/assets/models/wooden_lantern_01/wooden_lantern_01_1k.gltf')
    .then((gltf) => {
      if (isDisposed()) return;
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const scale = 0.56 / Math.max(0.01, size.y);

      const template = new THREE.Group();
      const inner = gltf.scene.clone(true);
      inner.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh && mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) => patchMaterialForForest(m, maxAnisotropy));
          } else {
            mesh.material = patchMaterialForForest(mesh.material, maxAnisotropy);
          }
        }
      });
      inner.scale.setScalar(scale);
      inner.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      template.add(inner);

      const flameCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      flameCore.position.set(0, 0.22, 0);
      template.add(flameCore);

      const spots = [
        { x: 5.5, yOff: 2.63, z: -13.5, light: true },
        { x: 26.8, yOff: 0.34, z: -19.2, light: true },
        { x: -29.35, yOff: 3.05, z: 24.0, light: false },
        { x: -26.7, yOff: 4.94, z: -26.7, light: false },
      ];

      const isHigh = getQuality() === 'high';
      for (const sp of spots) {
        const clone = template.clone(true);
        clone.position.set(sp.x, groundHeightAt(sp.x, sp.z) + sp.yOff, sp.z);
        if (sp.light) {
          const pt = new THREE.PointLight(0xffad42, 2.2, 9.5, 1.7);
          pt.position.set(0, 0.24, 0);
          pt.visible = isHigh;
          clone.add(pt);
          forest.lanternLights.push(pt);
        }
        clone.visible = isHigh;
        forest.group.add(clone);
        forest.realisticObjects.push(clone);
      }
    })
    .catch((err) => console.warn('Wooden lantern scan skipped:', err));

  await Promise.allSettled([
    floorUpgrade,
    treeUpgrade,
    boulderUpgrade,
    fernUpgrade,
    stumpUpgrade,
    logUpgrade,
    lanternUpgrade,
  ]);
  if (!isDisposed()) {
    applyForestQualityPreset(forest, getQuality());
  }
}
