import * as THREE from 'three';
import {
  ANATOMY_SYSTEMS_BY_ID,
  getAllAnatomyParts,
  type AnatomyPartDamage,
  type AnatomyPartMeta,
  type AnatomySystemId,
  type CorpseState,
} from './humanAnatomy';
import type { BodyPartId } from './types';

export type AnatomyLayerId =
  | 'skin'
  | 'muscles'
  | 'skeleton'
  | 'organs'
  | 'vessels'
  | 'brain_nerves'
  | 'fluids_lymph'
  | 'cells_atlas'
  | 'soul';

export interface AnatomyLayerInfo {
  id: AnatomyLayerId;
  label: string;
  emoji: string;
  color: string;
  defaultVisible: boolean;
  explodeOffset: readonly [number, number, number];
}

export const ANATOMY_LAYERS: readonly AnatomyLayerInfo[] = [
  { id: 'organs', label: 'Organs', emoji: '🫀', color: '#fb7185', defaultVisible: true, explodeOffset: [0, 0, 0.42] },
  { id: 'vessels', label: 'Vessels', emoji: '🩸', color: '#ef4444', defaultVisible: true, explodeOffset: [0.58, 0, 0.14] },
  { id: 'skeleton', label: 'Skeleton', emoji: '🦴', color: '#e2e8f0', defaultVisible: true, explodeOffset: [-0.62, 0, 0] },
  { id: 'brain_nerves', label: 'Brain & Nerves', emoji: '🧠', color: '#facc15', defaultVisible: true, explodeOffset: [1.12, 0, -0.1] },
  { id: 'muscles', label: 'Muscles', emoji: '💪', color: '#b91c1c', defaultVisible: true, explodeOffset: [-1.18, 0, 0.12] },
  { id: 'fluids_lymph', label: 'Lymph & Fluids', emoji: '🧪', color: '#22d3ee', defaultVisible: true, explodeOffset: [0.28, 0, -0.45] },
  { id: 'cells_atlas', label: 'All 2,182 Nodes', emoji: '🔬', color: '#38bdf8', defaultVisible: true, explodeOffset: [0, 0, 0.18] },
  { id: 'soul', label: 'Mind & Soul', emoji: '✨', color: '#c084fc', defaultVisible: true, explodeOffset: [0, 0.48, -0.25] },
  { id: 'skin', label: 'Skin Shell', emoji: '🧍', color: '#d4a373', defaultVisible: true, explodeOffset: [0, 0, -0.9] },
] as const;

export const SYSTEM_TO_LAYER: Record<AnatomySystemId, AnatomyLayerId> = {
  skull_bone: 'skeleton',
  axial_bone: 'skeleton',
  appendicular_bone: 'skeleton',
  suture_joint: 'skeleton',
  ligament: 'skeleton',
  muscle: 'muscles',
  brain_cns: 'brain_nerves',
  nerve: 'brain_nerves',
  organ: 'organs',
  vascular: 'vessels',
  blood_fluid: 'fluids_lymph',
  tissue_cell: 'cells_atlas',
  cellular_genetic: 'cells_atlas',
  biochem_pathway: 'cells_atlas',
  receptor: 'cells_atlas',
  nutrient_element: 'cells_atlas',
  microbiome: 'cells_atlas',
  mind_soul: 'soul',
};

export interface AnatomyCameraPreset {
  id: 'full' | 'head' | 'chest' | 'abdomen' | 'limbs' | 'back';
  label: string;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const ANATOMY_CAMERA_PRESETS: readonly AnatomyCameraPreset[] = [
  { id: 'full', label: 'Full Body', position: [0.28, 1.02, 3.55], target: [0, 0.76, 0] },
  { id: 'head', label: 'Brain & Mouth', position: [0.18, 1.66, 0.68], target: [0, 1.61, 0] },
  { id: 'chest', label: 'Heart & Lungs', position: [0.15, 1.29, 0.85], target: [0, 1.24, 0.02] },
  { id: 'abdomen', label: 'Organs & Gut', position: [-0.14, 1.05, 0.92], target: [0, 1.02, 0.02] },
  { id: 'limbs', label: 'Vessels & Legs', position: [0.45, 0.56, 1.8], target: [0, 0.48, 0] },
  { id: 'back', label: 'Spine & Nerves', position: [-0.3, 1.15, -2.55], target: [0, 1.0, 0] },
] as const;

export interface InspectableOrganInfo {
  id: string;
  name: string;
  system: AnatomySystemId;
  layer: AnatomyLayerId;
  region: BodyPartId;
  description: string;
  partIndex?: number;
}

export interface Anatomy3DModel {
  root: THREE.Group;
  layers: Record<AnatomyLayerId, THREE.Group>;
  heartMesh: THREE.Mesh;
  leftLungMesh: THREE.Mesh;
  rightLungMesh: THREE.Mesh;
  soulGroup: THREE.Group;
  soulMaterials: THREE.MeshStandardMaterial[];
  skinMaterials: THREE.MeshPhysicalMaterial[];
  muscleMaterials: THREE.MeshPhysicalMaterial[];
  organMaterials: THREE.MeshStandardMaterial[];
  atlasMesh: THREE.InstancedMesh;
  atlasMeta: readonly AnatomyPartMeta[];
  pickables: THREE.Object3D[];
  applyVisibility: (vis: Record<AnatomyLayerId, boolean>) => void;
  applySkinOpacity: (opacity: number) => void;
  applyExplode: (amount: number) => void;
  applyPhysiology: (
    damagedMap: Record<number, AnatomyPartDamage>,
    corpse: CorpseState,
  ) => void;
  updateVitalAnimation: (elapsedSec: number, bpm: number, heartStopped: boolean, corpse: CorpseState) => void;
  dispose: () => void;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic anatomically placed 3D position for every single one of the
 * 2,182 real human anatomy entries inside a 1.78m standing figure.
 */
export function computeAnatomyPartPosition(part: AnatomyPartMeta): [number, number, number] {
  const n = part.name.toLowerCase();
  const h1 = hash01(part.index * 3.17 + 1);
  const h2 = hash01(part.index * 7.31 + 2);
  const h3 = hash01(part.index * 11.47 + 3);
  const side = n.includes('left') ? -1 : n.includes('right') ? 1 : h1 < 0.5 ? -1 : 1;

  // Specific iconic organs & structures first
  if (part.system === 'mind_soul') {
    const a = h1 * Math.PI * 2;
    const r = 0.04 + h2 * 0.14;
    return [Math.cos(a) * r, 1.38 + h3 * 0.42, Math.sin(a) * r];
  }
  if (n.includes('tooth') || n.includes('teeth') || n.includes('molar') || n.includes('incisor') || n.includes('canine') || n.includes('gum') || n.includes('gingiv') || n.includes('tongue') || n.includes('saliv') || n.includes('palat') || n.includes('lip') || n.includes('uvula') || n.includes('taste') || n.includes('mouth') || n.includes('oral')) {
    return [(h1 - 0.5) * 0.075, 1.545 + (h2 - 0.5) * 0.045, 0.068 + h3 * 0.04];
  }
  if (n.includes('eye') || n.includes('retina') || n.includes('cornea') || n.includes('iris') || n.includes('optic') || n.includes('lens') || n.includes('pupil') || n.includes('lacrimal')) {
    return [side * 0.036, 1.622 + (h2 - 0.5) * 0.016, 0.088 + h3 * 0.014];
  }
  if (n.includes('ear') || n.includes('cochlea') || n.includes('tympan') || n.includes('malleus') || n.includes('incus') || n.includes('stapes') || n.includes('vestibul')) {
    return [side * 0.082, 1.608 + (h2 - 0.5) * 0.022, (h3 - 0.5) * 0.028];
  }
  if (n.includes('brain') || n.includes('cerebr') || n.includes('cortex') || n.includes('brodmann') || n.includes('hippocamp') || n.includes('amygdala') || n.includes('thalam') || n.includes('pituitar') || n.includes('pineal') || n.includes('cerebell') || n.includes('pons') || n.includes('medulla') || n.includes('mening') || n.includes('dura') || n.includes('pia')) {
    const a = h1 * Math.PI * 2;
    const rad = 0.018 + h2 * 0.058;
    const zOff = n.includes('cerebell') ? -0.055 : n.includes('frontal') ? 0.04 : 0;
    const yBase = n.includes('cerebell') || n.includes('pons') || n.includes('medulla') ? 1.58 : 1.665;
    return [Math.cos(a) * rad, yBase + (h3 - 0.5) * 0.075, zOff + Math.sin(a) * rad * 1.15];
  }
  if (n.includes('heart') || n.includes('cardiac') || n.includes('ventric') || n.includes('atrium') || n.includes('myocard') || n.includes('coronary') || n.includes('pericard') || n.includes('mitral') || n.includes('aort')) {
    return [0.026 + (h1 - 0.5) * 0.065, 1.255 + (h2 - 0.5) * 0.068, 0.036 + (h3 - 0.5) * 0.048];
  }
  if (n.includes('lung') || n.includes('bronch') || n.includes('alveol') || n.includes('pleur')) {
    return [side * (0.072 + h1 * 0.055), 1.27 + (h2 - 0.5) * 0.14, (h3 - 0.5) * 0.085];
  }
  if (n.includes('liver') || n.includes('hepat') || n.includes('gallbladder') || n.includes('bile')) {
    return [-0.068 + (h1 - 0.5) * 0.095, 1.11 + (h2 - 0.5) * 0.07, 0.032 + (h3 - 0.5) * 0.055];
  }
  if (n.includes('stomach') || n.includes('gastric') || n.includes('pylor')) {
    return [0.045 + (h1 - 0.5) * 0.058, 1.095 + (h2 - 0.5) * 0.058, 0.038 + (h3 - 0.5) * 0.045];
  }
  if (n.includes('kidney') || n.includes('renal') || n.includes('nephron') || n.includes('adrenal')) {
    return [side * 0.07, 1.045 + (h2 - 0.5) * 0.052, -0.048 + (h3 - 0.5) * 0.026];
  }
  if (n.includes('spleen')) {
    return [0.1 + (h1 - 0.5) * 0.03, 1.11 + (h2 - 0.5) * 0.035, -0.01 + (h3 - 0.5) * 0.03];
  }
  if (n.includes('pancrea')) {
    return [0.01 + (h1 - 0.5) * 0.075, 1.06 + (h2 - 0.5) * 0.025, 0.01 + (h3 - 0.5) * 0.02];
  }
  if (n.includes('intestin') || n.includes('colon') || n.includes('duoden') || n.includes('jejun') || n.includes('ileum') || n.includes('cecum') || n.includes('appendix') || part.system === 'microbiome') {
    return [(h1 - 0.5) * 0.175, 0.965 + (h2 - 0.5) * 0.125, 0.02 + (h3 - 0.5) * 0.075];
  }
  if (n.includes('bladder') || n.includes('prostat') || n.includes('uter') || n.includes('ovar') || n.includes('pelv')) {
    return [(h1 - 0.5) * 0.11, 0.855 + (h2 - 0.5) * 0.06, (h3 - 0.5) * 0.06];
  }
  if (n.includes('thyroid') || n.includes('trachea') || n.includes('larynx') || n.includes('pharynx') || n.includes('esophag') || n.includes('neck') || n.includes('cervical') || n.includes('carotid') || n.includes('jugular')) {
    return [(h1 - 0.5) * 0.055, 1.455 + (h2 - 0.5) * 0.095, (h3 - 0.5) * 0.045];
  }

  // Fallback by region inside the standing human silhouette
  switch (part.region) {
    case 'head': {
      const a = h1 * Math.PI * 2;
      const r = 0.02 + h2 * 0.078;
      return [Math.cos(a) * r, 1.56 + h3 * 0.16, Math.sin(a) * r * 1.08];
    }
    case 'leftArm':
      return [-0.23 - h1 * 0.085, 0.82 + h2 * 0.56, (h3 - 0.5) * 0.075];
    case 'rightArm':
      return [0.23 + h1 * 0.085, 0.82 + h2 * 0.56, (h3 - 0.5) * 0.075];
    case 'leftLeg':
      return [-0.095 + (h1 - 0.5) * 0.075, 0.06 + h2 * 0.78, (h3 - 0.5) * 0.078];
    case 'rightLeg':
      return [0.095 + (h1 - 0.5) * 0.075, 0.06 + h2 * 0.78, (h3 - 0.5) * 0.078];
    default: {
      // Torso spread (chest + abdomen + spine)
      const isBack = n.includes('verteb') || n.includes('spine') || n.includes('dorsal') || n.includes('lumbar') || n.includes('sacr') || n.includes('thoracic');
      const z = isBack ? -0.065 - h3 * 0.025 : (h3 - 0.5) * 0.135;
      return [(h1 - 0.5) * 0.25, 0.88 + h2 * 0.51, z];
    }
  }
}

function makeTube(
  points: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
  mat: THREE.Material,
  tubularSegments = 20,
  radialSegments = 8,
): THREE.Mesh {
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geom = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
  return new THREE.Mesh(geom, mat);
}

function tagInspectable(obj: THREE.Object3D, info: InspectableOrganInfo, pickables: THREE.Object3D[]) {
  obj.userData.organInfo = info;
  pickables.push(obj);
}

function lerpHex(a: number, b: number, t: number, out: THREE.Color) {
  out.setHex(a).lerp(_tmpColor.setHex(b), Math.max(0, Math.min(1, t)));
}

const _tmpColor = new THREE.Color();
const _tmpObj = new THREE.Object3D();

export function buildAnatomy3DModel(): Anatomy3DModel {
  const root = new THREE.Group();
  const layers: Record<AnatomyLayerId, THREE.Group> = {
    skin: new THREE.Group(),
    muscles: new THREE.Group(),
    skeleton: new THREE.Group(),
    organs: new THREE.Group(),
    vessels: new THREE.Group(),
    brain_nerves: new THREE.Group(),
    fluids_lymph: new THREE.Group(),
    cells_atlas: new THREE.Group(),
    soul: new THREE.Group(),
  };

  for (const l of ANATOMY_LAYERS) {
    layers[l.id].name = `layer_${l.id}`;
    root.add(layers[l.id]);
  }

  const pickables: THREE.Object3D[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  // --- Shared PBR Materials ---
  const boneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.62, metalness: 0.05 }));
  const cartilageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.08, transparent: true, opacity: 0.85 }));
  const jointMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa5b4fc, roughness: 0.38, metalness: 0.1 }));

  const muscleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xa62639,
      roughness: 0.56,
      metalness: 0.04,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  const muscleMaterials = [muscleMat];

  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7ec8e3,
      emissive: 0x0b2238,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.05,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const skinMaterials = [skinMat];

  const heartMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbe123c, emissive: 0x4c0519, emissiveIntensity: 0.3, roughness: 0.36, metalness: 0.06 }));
  const lungMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a6a6, roughness: 0.68, metalness: 0.02, transparent: true, opacity: 0.82 }));
  const liverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f261d, roughness: 0.42, metalness: 0.05 }));
  const gallbladderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.05 }));
  const stomachMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.52, metalness: 0.04 }));
  const pancreasMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6, metalness: 0.02 }));
  const spleenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7e2249, roughness: 0.48, metalness: 0.04 }));
  const kidneyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.44, metalness: 0.04 }));
  const gutSmallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0a68b, roughness: 0.58, metalness: 0.02 }));
  const gutLargeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd28567, roughness: 0.62, metalness: 0.02 }));
  const bladderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5, metalness: 0.03 }));
  const thyroidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc06c84, roughness: 0.52, metalness: 0.04 }));
  const tracheaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.48, metalness: 0.05 }));
  const mouthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.46, metalness: 0.03 }));
  const toothMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.04 }));
  const eyeWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.02 }));
  const irisMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.1 }));

  const organMaterials = [heartMat, lungMat, liverMat, stomachMat, gutSmallMat, gutLargeMat, kidneyMat, spleenMat];

  const arteryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x450a0a, emissiveIntensity: 0.22, roughness: 0.34, metalness: 0.08 }));
  const veinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x0c1c45, emissiveIntensity: 0.22, roughness: 0.38, metalness: 0.08 }));
  const lymphMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x083344, emissiveIntensity: 0.32, roughness: 0.32, metalness: 0.12, transparent: true, opacity: 0.85 }));

  const brainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2a7bb, roughness: 0.55, metalness: 0.03 }));
  const cerebellumMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd98aa0, roughness: 0.62, metalness: 0.02 }));
  const nerveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x422006, emissiveIntensity: 0.25, roughness: 0.36, metalness: 0.08 }));

  const soulCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.3,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const soulGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xeab308,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const soulMaterials = [soulCoreMat, soulGoldMat];

  // =========================================================================
  // 1) TRANSLUCENT SKIN SILHOUETTE
  // =========================================================================
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.82),
    new THREE.Vector2(0.145, 0.85),
    new THREE.Vector2(0.16, 0.93),
    new THREE.Vector2(0.135, 1.05),
    new THREE.Vector2(0.168, 1.24),
    new THREE.Vector2(0.195, 1.38),
    new THREE.Vector2(0.13, 1.43),
    new THREE.Vector2(0.062, 1.46),
    new THREE.Vector2(0.056, 1.52),
  ];
  const skinTorso = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(torsoProfile, 28)), skinMat);
  skinTorso.scale.set(1.06, 1, 0.68);
  skinTorso.renderOrder = 10;
  layers.skin.add(skinTorso);

  const skinHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 24, 20)), skinMat);
  skinHead.scale.set(0.88, 1.15, 0.98);
  skinHead.position.set(0, 1.635, 0.01);
  skinHead.renderOrder = 10;
  layers.skin.add(skinHead);

  for (const s of [-1, 1]) {
    const skinArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.048, 0.52, 8, 14)), skinMat);
    skinArm.position.set(s * 0.275, 1.12, 0);
    skinArm.rotation.z = s * 0.14;
    skinArm.renderOrder = 10;
    layers.skin.add(skinArm);

    const skinLeg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.68, 8, 16)), skinMat);
    skinLeg.position.set(s * 0.1, 0.44, 0);
    skinLeg.rotation.z = s * -0.025;
    skinLeg.renderOrder = 10;
    layers.skin.add(skinLeg);

    const skinFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.055, 0.22)), skinMat);
    skinFoot.position.set(s * 0.1, 0.028, 0.05);
    skinFoot.renderOrder = 10;
    layers.skin.add(skinFoot);
  }

  // =========================================================================
  // 2) SKELETON: Skull, Jaw, Teeth, Spine, 12 Rib Pairs, Sternum, Pelvis, Limbs
  // =========================================================================
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 22, 18)), boneMat);
  cranium.scale.set(0.9, 1.04, 1.02);
  cranium.position.set(0, 1.66, 0.0);
  tagInspectable(cranium, {
    id: 'skull_cranium',
    name: 'Cranium & Facial Bones',
    system: 'skull_bone',
    layer: 'skeleton',
    region: 'head',
    description: 'Protects the brain, brainstem, inner ears, and eyes; fused by cranial sutures.',
  }, pickables);
  layers.skeleton.add(cranium);

  const mandible = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.012, 8, 18, Math.PI)), boneMat);
  mandible.position.set(0, 1.545, 0.032);
  mandible.rotation.x = Math.PI * 0.42;
  layers.skeleton.add(mandible);

  // Upper & lower dental arches (teeth inside the mouth!)
  const upperTeeth = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.032, 0.0055, 6, 16, Math.PI * 0.92)), toothMat);
  upperTeeth.position.set(0, 1.564, 0.054);
  upperTeeth.rotation.x = Math.PI * 0.5;
  tagInspectable(upperTeeth, {
    id: 'oral_teeth',
    name: 'Dental Arches (32 Teeth)',
    system: 'skull_bone',
    layer: 'skeleton',
    region: 'head',
    description: 'Incisors, canines, premolars, and molars anchored in maxilla & mandible.',
  }, pickables);
  layers.skeleton.add(upperTeeth);

  const lowerTeeth = upperTeeth.clone();
  lowerTeeth.position.set(0, 1.55, 0.052);
  layers.skeleton.add(lowerTeeth);

  // Spine (24 vertebral segments + intervertebral discs)
  const vertebraGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.02, 10));
  const discGeo = trackGeo(new THREE.CylinderGeometry(0.021, 0.021, 0.007, 10));
  const spineGroup = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    const y = 0.89 + t * 0.61;
    const zCurve = -0.072 + Math.sin(t * Math.PI * 2.1) * 0.014;
    const v = new THREE.Mesh(vertebraGeo, boneMat);
    const scale = 1.25 - t * 0.48;
    v.scale.set(scale, 1, scale * 0.9);
    v.position.set(0, y, zCurve);
    spineGroup.add(v);
    if (i < 23) {
      const d = new THREE.Mesh(discGeo, jointMat);
      d.scale.set(scale * 0.95, 1, scale * 0.85);
      d.position.set(0, y + 0.013, zCurve);
      spineGroup.add(d);
    }
  }
  tagInspectable(spineGroup, {
    id: 'spine_column',
    name: 'Vertebral Column & Discs',
    system: 'axial_bone',
    layer: 'skeleton',
    region: 'torso',
    description: 'C1–C7, T1–T12, L1–L5 vertebrae & fibrocartilage discs guarding the spinal cord.',
  }, pickables);
  layers.skeleton.add(spineGroup);

  // Sternum & 12 pairs of curved ribs
  const sternum = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.17, 0.015)), boneMat);
  sternum.position.set(0, 1.275, 0.095);
  layers.skeleton.add(sternum);

  const ribGroup = new THREE.Group();
  for (let r = 0; r < 12; r++) {
    const t = r / 11;
    const y = 1.38 - r * 0.025;
    const width = 0.098 + Math.sin(t * Math.PI * 0.85) * 0.055;
    const depth = 0.088 + Math.sin(t * Math.PI * 0.8) * 0.025;
    for (const s of [-1, 1]) {
      const frontTip: readonly [number, number, number] =
        r < 10 ? [s * (0.02 + t * 0.035), y - 0.018, depth] : [s * width * 0.8, y - 0.015, depth * 0.25];
      const rib = makeTube(
        [
          [s * 0.018, y, -0.072],
          [s * width, y - 0.008, -0.015],
          [s * width * 0.92, y - 0.016, depth * 0.65],
          frontTip,
        ],
        0.0055,
        r < 7 ? boneMat : cartilageMat,
        14,
        6,
      );
      geometriesToDispose.push(rib.geometry);
      ribGroup.add(rib);
    }
  }
  layers.skeleton.add(ribGroup);

  // Pelvis & Clavicles & Limb Bones
  const pelvis = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.098, 0.024, 10, 22)), boneMat);
  pelvis.scale.set(1.22, 0.72, 0.68);
  pelvis.position.set(0, 0.855, 0);
  layers.skeleton.add(pelvis);

  for (const s of [-1, 1]) {
    // Clavicle
    const clav = makeTube([[s * 0.02, 1.39, 0.082], [s * 0.11, 1.4, 0.055], [s * 0.2, 1.39, 0.01]], 0.008, boneMat, 10, 6);
    geometriesToDispose.push(clav.geometry);
    layers.skeleton.add(clav);

    // Shoulder joint cap
    const shoulderJ = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 10, 10)), jointMat);
    shoulderJ.position.set(s * 0.215, 1.365, 0);
    layers.skeleton.add(shoulderJ);

    // Humerus
    const humerus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.013, 0.28, 8)), boneMat);
    humerus.position.set(s * 0.242, 1.23, 0);
    humerus.rotation.z = s * 0.16;
    layers.skeleton.add(humerus);

    // Forearm Radius & Ulna
    const radius = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.008, 0.26, 8)), boneMat);
    radius.position.set(s * 0.285, 0.97, 0.01);
    radius.rotation.z = s * 0.13;
    layers.skeleton.add(radius);
    const ulna = radius.clone();
    ulna.position.set(s * 0.298, 0.97, -0.01);
    layers.skeleton.add(ulna);

    // Femur
    const femur = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.016, 0.39, 10)), boneMat);
    femur.position.set(s * 0.1, 0.64, 0);
    femur.rotation.z = s * -0.04;
    layers.skeleton.add(femur);

    // Patella (Knee Cap)
    const knee = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 10)), jointMat);
    knee.position.set(s * 0.095, 0.44, 0.025);
    layers.skeleton.add(knee);

    // Tibia & Fibula
    const tibia = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.012, 0.38, 10)), boneMat);
    tibia.position.set(s * 0.096, 0.245, 0.004);
    layers.skeleton.add(tibia);
    const fibula = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.006, 0.36, 8)), boneMat);
    fibula.position.set(s * 0.118, 0.245, -0.01);
    layers.skeleton.add(fibula);
  }

  // =========================================================================
  // 3) TRANSLUCENT MUSCLE SHELL
  // =========================================================================
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 14, 12)), muscleMat);
    pec.scale.set(1.15, 0.72, 0.48);
    pec.position.set(s * 0.075, 1.31, 0.092);
    layers.muscles.add(pec);

    const delt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 12, 10)), muscleMat);
    delt.scale.set(0.9, 1.15, 0.9);
    delt.position.set(s * 0.225, 1.355, 0);
    layers.muscles.add(delt);

    const bicep = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.033, 0.19, 6, 12)), muscleMat);
    bicep.position.set(s * 0.248, 1.21, 0.008);
    bicep.rotation.z = s * 0.15;
    layers.muscles.add(bicep);

    const quad = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.056, 0.28, 8, 14)), muscleMat);
    quad.position.set(s * 0.102, 0.64, 0.012);
    layers.muscles.add(quad);

    const calf = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.038, 0.22, 6, 12)), muscleMat);
    calf.position.set(s * 0.098, 0.275, -0.02);
    layers.muscles.add(calf);
  }
  const abs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.24, 0.045)), muscleMat);
  abs.position.set(0, 1.045, 0.082);
  layers.muscles.add(abs);

  // =========================================================================
  // 4) ALL MAJOR & MINOR INTERNAL ORGANS + MOUTH + EYES
  // =========================================================================
  // Heart (slightly left of midline)
  const heartMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 18, 16)), heartMat);
  heartMesh.scale.set(0.92, 1.18, 0.85);
  heartMesh.position.set(0.024, 1.26, 0.038);
  heartMesh.rotation.z = 0.28;
  tagInspectable(heartMesh, {
    id: 'organ_heart',
    name: 'Heart (4 Chambers & Valves)',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Pumps oxygenated blood through the aorta & systemic arteries and returns venous blood via the venae cavae.',
  }, pickables);
  layers.organs.add(heartMesh);

  // Trachea & Thyroid & Esophagus
  const trachea = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.015, 0.19, 12)), tracheaMat);
  trachea.position.set(0, 1.43, 0.02);
  layers.organs.add(trachea);

  const thyroid = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.022, 0.008, 8, 14, Math.PI * 1.3)), thyroidMat);
  thyroid.position.set(0, 1.465, 0.026);
  thyroid.rotation.x = Math.PI * 0.5;
  thyroid.rotation.z = -Math.PI * 0.15;
  tagInspectable(thyroid, {
    id: 'organ_thyroid',
    name: 'Thyroid & Parathyroid Glands',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Regulates metabolic rate, body heat, heart rate, and calcium balance.',
  }, pickables);
  layers.organs.add(thyroid);

  const esophagus = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 10)), stomachMat);
  esophagus.position.set(-0.008, 1.34, -0.005);
  layers.organs.add(esophagus);

  // Tongue / Oral Cavity
  const tongue = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 12, 10)), mouthMat);
  tongue.scale.set(0.85, 0.45, 1.45);
  tongue.position.set(0, 1.558, 0.046);
  tagInspectable(tongue, {
    id: 'organ_mouth',
    name: 'Oral Cavity & Tongue',
    system: 'organ',
    layer: 'organs',
    region: 'head',
    description: 'Taste buds, salivary glands, hard/soft palate, uvula, tonsils, and muscular tongue.',
  }, pickables);
  layers.organs.add(tongue);

  // Paired Eyeballs + Irises
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 12, 10)), eyeWhiteMat);
    eye.position.set(s * 0.035, 1.622, 0.088);
    const iris = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.007, 12)), irisMat);
    iris.position.set(0, 0, 0.0145);
    eye.add(iris);
    tagInspectable(eye, {
      id: `organ_eye_${s < 0 ? 'l' : 'r'}`,
      name: s < 0 ? 'Left Eye & Retina' : 'Right Eye & Retina',
      system: 'organ',
      layer: 'organs',
      region: 'head',
      description: 'Cornea, lens, iris, rods/cones retina (drives scotopic dark adaptation in game!).',
    }, pickables);
    layers.organs.add(eye);
  }

  // Lungs (Right 3-lobe slightly wider, Left 2-lobe with space for heart)
  const rightLungMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.056, 0.125, 10, 16)), lungMat);
  rightLungMesh.scale.set(1.06, 1.0, 0.88);
  rightLungMesh.position.set(-0.086, 1.28, 0.004);
  tagInspectable(rightLungMesh, {
    id: 'organ_lung_r',
    name: 'Right Lung (3 Lobes)',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Superior, middle, and inferior lobes exchanging O₂ and CO₂ across millions of alveoli.',
  }, pickables);
  layers.organs.add(rightLungMesh);

  const leftLungMesh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.05, 0.12, 10, 16)), lungMat);
  leftLungMesh.scale.set(0.95, 0.98, 0.85);
  leftLungMesh.position.set(0.09, 1.28, 0.0);
  tagInspectable(leftLungMesh, {
    id: 'organ_lung_l',
    name: 'Left Lung (2 Lobes)',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Features the cardiac notch cradling the heart.',
  }, pickables);
  layers.organs.add(leftLungMesh);

  // Liver & Gallbladder
  const liver = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 18, 14)), liverMat);
  liver.scale.set(1.38, 0.68, 0.88);
  liver.position.set(-0.056, 1.115, 0.036);
  liver.rotation.z = -0.18;
  tagInspectable(liver, {
    id: 'organ_liver',
    name: 'Liver & Gallbladder',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Detoxifies blood, synthesizes bile & clotting factors, and stores glycogen.',
  }, pickables);
  layers.organs.add(liver);

  const gallbladder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 10, 10)), gallbladderMat);
  gallbladder.scale.set(0.85, 1.35, 0.85);
  gallbladder.position.set(-0.048, 1.07, 0.068);
  layers.organs.add(gallbladder);

  // Stomach (curved J pouch)
  const stomach = makeTube(
    [
      [0.012, 1.155, 0.02],
      [0.062, 1.135, 0.042],
      [0.072, 1.078, 0.048],
      [0.018, 1.06, 0.032],
    ],
    0.032,
    stomachMat,
    18,
    10,
  );
  geometriesToDispose.push(stomach.geometry);
  tagInspectable(stomach, {
    id: 'organ_stomach',
    name: 'Stomach',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Breaks down food with gastric acid & pepsin enzymes before emptying into the duodenum.',
  }, pickables);
  layers.organs.add(stomach);

  // Pancreas & Spleen
  const pancreas = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.016, 0.11, 6, 10)), pancreasMat);
  pancreas.position.set(0.015, 1.06, 0.005);
  pancreas.rotation.z = Math.PI * 0.48;
  tagInspectable(pancreas, {
    id: 'organ_pancreas',
    name: 'Pancreas',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Produces insulin/glucagon hormones and digestive enzymes.',
  }, pickables);
  layers.organs.add(pancreas);

  const spleen = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 12, 10)), spleenMat);
  spleen.scale.set(0.85, 1.25, 0.68);
  spleen.position.set(0.105, 1.125, -0.016);
  tagInspectable(spleen, {
    id: 'organ_spleen',
    name: 'Spleen',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Filters aged red blood cells and mounts immune defense.',
  }, pickables);
  layers.organs.add(spleen);

  // Kidneys & Adrenals & Bladder
  for (const s of [-1, 1]) {
    const kidney = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 12, 10)), kidneyMat);
    kidney.scale.set(0.76, 1.32, 0.68);
    kidney.position.set(s * 0.068, 1.045 + (s < 0 ? -0.015 : 0), -0.044);
    tagInspectable(kidney, {
      id: `organ_kidney_${s < 0 ? 'r' : 'l'}`,
      name: s < 0 ? 'Right Kidney & Adrenal' : 'Left Kidney & Adrenal',
      system: 'organ',
      layer: 'organs',
      region: 'torso',
      description: 'Filters blood plasma, balances electrolytes, and drives adrenaline stress response.',
    }, pickables);
    layers.organs.add(kidney);

    const adrenal = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.016, 0.02, 8)), pancreasMat);
    adrenal.position.set(s * 0.068, 1.088 + (s < 0 ? -0.015 : 0), -0.042);
    layers.organs.add(adrenal);

    const ureter = makeTube(
      [
        [s * 0.06, 1.02, -0.038],
        [s * 0.045, 0.92, -0.01],
        [s * 0.018, 0.855, 0.028],
      ],
      0.004,
      bladderMat,
      10,
      6,
    );
    geometriesToDispose.push(ureter.geometry);
    layers.organs.add(ureter);
  }

  const bladder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 12, 10)), bladderMat);
  bladder.scale.set(1.1, 0.88, 0.95);
  bladder.position.set(0, 0.855, 0.034);
  layers.organs.add(bladder);

  // Small Intestine (coiled loops) & Large Intestine (Colon frame)
  const smallPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const x = Math.sin(t * Math.PI * 6) * 0.068;
    const y = 1.02 - t * 0.13;
    const z = 0.032 + Math.cos(t * Math.PI * 5) * 0.022;
    smallPts.push([x, y, z]);
  }
  const smallGut = makeTube(smallPts, 0.013, gutSmallMat, 56, 8);
  geometriesToDispose.push(smallGut.geometry);
  tagInspectable(smallGut, {
    id: 'organ_small_intestine',
    name: 'Small Intestine',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Duodenum, jejunum, and ileum absorbing nutrients & water across millions of villi.',
  }, pickables);
  layers.organs.add(smallGut);

  const largeGut = makeTube(
    [
      [-0.088, 0.9, 0.025],
      [-0.095, 1.03, 0.025],
      [-0.02, 1.045, 0.048],
      [0.092, 1.035, 0.025],
      [0.09, 0.91, 0.018],
      [0.025, 0.87, -0.01],
      [0, 0.815, -0.02],
    ],
    0.02,
    gutLargeMat,
    34,
    8,
  );
  geometriesToDispose.push(largeGut.geometry);
  tagInspectable(largeGut, {
    id: 'organ_colon',
    name: 'Large Intestine / Colon',
    system: 'organ',
    layer: 'organs',
    region: 'torso',
    description: 'Absorbs water and houses the core gut microbiome (source of putrefaction post-mortem).',
  }, pickables);
  layers.organs.add(largeGut);

  // =========================================================================
  // 5) FULL-BODY CIRCULATORY TREE (ARTERIES = RED, VEINS = BLUE)
  // =========================================================================
  const aorta = makeTube(
    [
      [0.02, 1.29, 0.035],
      [0.015, 1.355, 0.022],
      [-0.012, 1.35, -0.018],
      [-0.012, 1.15, -0.025],
      [-0.01, 0.92, -0.015],
    ],
    0.0115,
    arteryMat,
    24,
    8,
  );
  geometriesToDispose.push(aorta.geometry);
  tagInspectable(aorta, {
    id: 'vessel_aorta',
    name: 'Aorta & Arterial Tree',
    system: 'vascular',
    layer: 'vessels',
    region: 'torso',
    description: 'Main crimson arterial highway delivering oxygenated blood from the heart to head, organs, arms & legs.',
  }, pickables);
  layers.vessels.add(aorta);

  const venaCava = makeTube(
    [
      [0.032, 1.48, 0.01],
      [0.028, 1.32, 0.01],
      [0.026, 1.22, -0.012],
      [0.02, 0.92, -0.018],
    ],
    0.0115,
    veinMat,
    20,
    8,
  );
  geometriesToDispose.push(venaCava.geometry);
  tagInspectable(venaCava, {
    id: 'vessel_vena_cava',
    name: 'Venae Cavae & Venous Tree',
    system: 'vascular',
    layer: 'vessels',
    region: 'torso',
    description: 'Superior & inferior blue venous return vessels carrying deoxygenated blood back to the right atrium.',
  }, pickables);
  layers.vessels.add(venaCava);

  for (const s of [-1, 1]) {
    // Carotid artery + Jugular vein up neck into brain
    const carotid = makeTube([[s * 0.012, 1.35, 0.018], [s * 0.032, 1.49, 0.016], [s * 0.03, 1.62, 0.01]], 0.0055, arteryMat, 12, 6);
    const jugular = makeTube([[s * 0.022, 1.35, 0.01], [s * 0.042, 1.49, 0.008], [s * 0.038, 1.61, 0.0]], 0.0055, veinMat, 12, 6);
    // Arm arterial & venous loops
    const armArt = makeTube([[s * 0.015, 1.35, 0.012], [s * 0.16, 1.375, 0.01], [s * 0.245, 1.22, 0.015], [s * 0.29, 0.96, 0.02], [s * 0.31, 0.78, 0.022]], 0.005, arteryMat, 18, 6);
    const armVein = makeTube([[s * 0.025, 1.34, 0.004], [s * 0.17, 1.365, -0.004], [s * 0.258, 1.21, 0.0], [s * 0.302, 0.96, 0.006], [s * 0.32, 0.78, 0.008]], 0.005, veinMat, 18, 6);
    // Leg arterial & venous loops (Iliac -> Femoral -> Popliteal -> Tibial)
    const legArt = makeTube([[s * 0.01, 0.92, -0.012], [s * 0.088, 0.84, 0.015], [s * 0.095, 0.6, 0.018], [s * 0.095, 0.34, 0.012], [s * 0.095, 0.06, 0.03]], 0.0065, arteryMat, 20, 6);
    const legVein = makeTube([[s * 0.02, 0.91, -0.016], [s * 0.102, 0.835, 0.006], [s * 0.11, 0.59, 0.008], [s * 0.108, 0.34, 0.002], [s * 0.106, 0.06, 0.02]], 0.0065, veinMat, 20, 6);
    // Pulmonary loops (heart <-> lungs)
    const pulmA = makeTube([[0.018, 1.28, 0.03], [s * 0.06, 1.29, 0.02], [s * 0.088, 1.28, 0.0]], 0.005, veinMat, 10, 6);
    const pulmV = makeTube([[0.02, 1.255, 0.026], [s * 0.055, 1.25, 0.016], [s * 0.082, 1.245, 0.0]], 0.0045, arteryMat, 10, 6);

    for (const m of [carotid, jugular, armArt, armVein, legArt, legVein, pulmA, pulmV]) {
      geometriesToDispose.push(m.geometry);
      layers.vessels.add(m);
    }
  }

  // =========================================================================
  // 6) BRAIN, CEREBELLUM, SPINAL CORD & PERIPHERAL NERVES
  // =========================================================================
  for (const s of [-1, 1]) {
    const hemi = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 18, 14)), brainMat);
    hemi.scale.set(0.76, 0.92, 1.25);
    hemi.position.set(s * 0.03, 1.668, 0.005);
    tagInspectable(hemi, {
      id: `brain_hemi_${s < 0 ? 'l' : 'r'}`,
      name: s < 0 ? 'Left Cerebral Hemisphere' : 'Right Cerebral Hemisphere',
      system: 'brain_cns',
      layer: 'brain_nerves',
      region: 'head',
      description: 'Frontal, parietal, temporal, occipital lobes & all Brodmann cortical areas.',
    }, pickables);
    layers.brain_nerves.add(hemi);

    const cereb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 12, 10)), cerebellumMat);
    cereb.scale.set(1.15, 0.78, 0.88);
    cereb.position.set(s * 0.028, 1.6, -0.05);
    layers.brain_nerves.add(cereb);
  }

  const spinalCord = makeTube(
    [
      [0, 1.59, -0.022],
      [0, 1.48, -0.056],
      [0, 1.24, -0.072],
      [0, 0.9, -0.068],
    ],
    0.008,
    nerveMat,
    20,
    8,
  );
  geometriesToDispose.push(spinalCord.geometry);
  tagInspectable(spinalCord, {
    id: 'nerve_spinal_cord',
    name: 'Spinal Cord & Peripheral Nerves',
    system: 'nerve',
    layer: 'brain_nerves',
    region: 'torso',
    description: 'Central neural highway feeding cranial nerves, vagus nerve, brachial plexus, and sciatic trunks.',
  }, pickables);
  layers.brain_nerves.add(spinalCord);

  for (const s of [-1, 1]) {
    // Brachial plexus down arm
    const armNerve = makeTube([[0, 1.45, -0.05], [s * 0.14, 1.38, -0.02], [s * 0.252, 1.21, -0.015], [s * 0.296, 0.96, -0.015], [s * 0.318, 0.76, -0.01]], 0.0038, nerveMat, 16, 6);
    // Sciatic nerve down back of leg
    const sciatic = makeTube([[s * 0.02, 0.9, -0.058], [s * 0.095, 0.76, -0.04], [s * 0.096, 0.45, -0.032], [s * 0.096, 0.12, -0.024]], 0.0044, nerveMat, 18, 6);
    // Vagus nerve down to heart & gut
    const vagus = makeTube([[s * 0.014, 1.56, -0.018], [s * 0.028, 1.35, 0.012], [s * 0.018, 1.12, 0.024]], 0.0028, nerveMat, 12, 6);
    for (const m of [armNerve, sciatic, vagus]) {
      geometriesToDispose.push(m.geometry);
      layers.brain_nerves.add(m);
    }
  }

  // =========================================================================
  // 7) LYMPHATIC SYSTEM & FLUID DUCTS
  // =========================================================================
  const thoracicDuct = makeTube(
    [
      [0.01, 0.92, -0.032],
      [-0.006, 1.18, -0.035],
      [0.014, 1.38, -0.008],
    ],
    0.0045,
    lymphMat,
    14,
    6,
  );
  geometriesToDispose.push(thoracicDuct.geometry);
  layers.fluids_lymph.add(thoracicDuct);

  const lymphNodePos: ReadonlyArray<readonly [number, number, number]> = [
    [-0.05, 1.49, 0.02], [0.05, 1.49, 0.02], [-0.05, 1.45, 0.015], [0.05, 1.45, 0.015],
    [-0.17, 1.32, 0.01], [0.17, 1.32, 0.01], [-0.15, 1.29, 0.02], [0.15, 1.29, 0.02],
    [-0.08, 0.84, 0.04], [0.08, 0.84, 0.04], [-0.06, 0.82, 0.045], [0.06, 0.82, 0.045],
    [0, 1.0, 0.01], [-0.02, 1.04, 0.01], [0.02, 1.04, 0.01], [0, 0.96, 0.01],
  ];
  const nodeGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 8));
  const lymphNodes = new THREE.InstancedMesh(nodeGeo, lymphMat, lymphNodePos.length);
  lymphNodePos.forEach(([x, y, z], i) => {
    _tmpObj.position.set(x, y, z);
    _tmpObj.scale.setScalar(1);
    _tmpObj.updateMatrix();
    lymphNodes.setMatrixAt(i, _tmpObj.matrix);
  });
  lymphNodes.instanceMatrix.needsUpdate = true;
  lymphNodes.computeBoundingSphere();
  tagInspectable(lymphNodes, {
    id: 'lymph_nodes',
    name: 'Lymphatic Duct & Nodes',
    system: 'blood_fluid',
    layer: 'fluids_lymph',
    region: 'torso',
    description: 'Drains interstitial fluid, carries immune lymphocytes, and filters pathogens.',
  }, pickables);
  layers.fluids_lymph.add(lymphNodes);

  // =========================================================================
  // 8) ALL 2,182 ANATOMY NODES (InstancedMesh Atlas — Live Damage Glow!)
  // =========================================================================
  const atlasMeta = getAllAnatomyParts();
  const atlasGeo = trackGeo(new THREE.OctahedronGeometry(0.0046, 0));
  const atlasMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const atlasMesh = new THREE.InstancedMesh(atlasGeo, atlasMat, atlasMeta.length);
  const baseAtlasColors = new Float32Array(atlasMeta.length * 3);

  for (let i = 0; i < atlasMeta.length; i++) {
    const part = atlasMeta[i];
    const [x, y, z] = computeAnatomyPartPosition(part);
    _tmpObj.position.set(x, y, z);
    _tmpObj.scale.setScalar(part.vital ? 1.25 : 0.85);
    _tmpObj.rotation.set(i * 0.3, i * 0.7, 0);
    _tmpObj.updateMatrix();
    atlasMesh.setMatrixAt(i, _tmpObj.matrix);

    const sysColor = ANATOMY_SYSTEMS_BY_ID[part.system]?.color ?? '#38bdf8';
    _tmpColor.set(sysColor);
    baseAtlasColors[i * 3] = _tmpColor.r;
    baseAtlasColors[i * 3 + 1] = _tmpColor.g;
    baseAtlasColors[i * 3 + 2] = _tmpColor.b;
    atlasMesh.setColorAt(i, _tmpColor);
  }
  atlasMesh.instanceMatrix.needsUpdate = true;
  if (atlasMesh.instanceColor) atlasMesh.instanceColor.needsUpdate = true;
  atlasMesh.computeBoundingSphere();
  tagInspectable(atlasMesh, {
    id: 'atlas_all_2182',
    name: `Full 2,182-Part Anatomy Atlas`,
    system: 'tissue_cell',
    layer: 'cells_atlas',
    region: 'torso',
    description: 'Every single uploaded & supplemental real-life human body part plotted inside your 3D body.',
  }, pickables);
  layers.cells_atlas.add(atlasMesh);

  // =========================================================================
  // 9) MIND, PSYCHE & SOUL AURA
  // =========================================================================
  const soulGroup = new THREE.Group();
  const soulHeartRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.006, 8, 32)), soulCoreMat);
  soulHeartRing.position.set(0.01, 1.27, 0.02);
  soulHeartRing.rotation.x = Math.PI * 0.38;
  soulGroup.add(soulHeartRing);

  const soulCrownHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125, 0.006, 8, 32)), soulGoldMat);
  soulCrownHalo.position.set(0, 1.79, 0);
  soulCrownHalo.rotation.x = Math.PI * 0.5;
  soulGroup.add(soulCrownHalo);

  const soulCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.045, 0)), soulGoldMat);
  soulCore.position.set(0, 1.66, 0);
  tagInspectable(soulCore, {
    id: 'soul_core',
    name: 'Mind, Psyche & Soul Core',
    system: 'mind_soul',
    layer: 'soul',
    region: 'head',
    description: 'Consciousness, memory, psyche, spirit, atma & vitality aura — departs progressively post-mortem.',
  }, pickables);
  soulGroup.add(soulCore);
  layers.soul.add(soulGroup);

  // Floor contact shadow ring beneath feet (grounded at y = 0)
  const basePlateGeo = trackGeo(new THREE.RingGeometry(0.28, 0.48, 48));
  const basePlateMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  const basePlate = new THREE.Mesh(basePlateGeo, basePlateMat);
  basePlate.rotation.x = -Math.PI / 2;
  basePlate.position.y = 0.003;
  root.add(basePlate);

  // --- Dynamic Controller Methods ---
  const applyVisibility = (vis: Record<AnatomyLayerId, boolean>) => {
    for (const l of ANATOMY_LAYERS) {
      layers[l.id].visible = Boolean(vis[l.id]);
    }
  };

  const applySkinOpacity = (opacity: number) => {
    skinMat.opacity = Math.max(0, Math.min(0.85, opacity));
    skinMat.visible = opacity > 0.01;
  };

  const applyExplode = (amount: number) => {
    const k = Math.max(0, Math.min(1, amount));
    for (const l of ANATOMY_LAYERS) {
      layers[l.id].position.set(
        l.explodeOffset[0] * k,
        l.explodeOffset[1] * k,
        l.explodeOffset[2] * k,
      );
    }
  };

  const applyPhysiology = (damagedMap: Record<number, AnatomyPartDamage>, corpse: CorpseState) => {
    // Shift tissues visually during post-mortem stages
    if (corpse.isCorpse) {
      const decay = Math.min(1, corpse.putrefactionPct / 100);
      const livor = Math.min(1, corpse.livorMortisPct / 100);
      const skel = Math.min(1, corpse.skeletonizationPct / 100);
      lerpHex(0x7ec8e3, 0x6b7280, Math.max(livor * 0.6, decay), skinMat.color);
      lerpHex(0xa62639, 0x4b5563, decay, muscleMat.color);
      muscleMat.opacity = Math.max(0.05, 0.28 * (1 - skel * 0.85));
      lerpHex(0xbe123c, 0x4c1d24, Math.max(livor * 0.5, decay), heartMat.color);
      soulGroup.position.y = (corpse.soulDeparturePct / 100) * 0.42;
      const soulFade = Math.max(0.08, 1 - corpse.soulDeparturePct / 100);
      soulCoreMat.opacity = 0.42 * soulFade;
      soulGoldMat.opacity = 0.55 * soulFade;
    } else {
      skinMat.color.setHex(0x7ec8e3);
      muscleMat.color.setHex(0xa62639);
      muscleMat.opacity = 0.28;
      heartMat.color.setHex(0xbe123c);
      soulGroup.position.y = 0;
      soulCoreMat.opacity = 0.42;
      soulGoldMat.opacity = 0.55;
    }

    // Update all 2,182 instanced atlas colors to reflect live damage / decay
    if (atlasMesh.instanceColor) {
      const arr = atlasMesh.instanceColor.array as Float32Array;
      for (let i = 0; i < atlasMeta.length; i++) {
        const dmg = damagedMap[i];
        if (!dmg || dmg.status === 'intact') {
          arr[i * 3] = baseAtlasColors[i * 3];
          arr[i * 3 + 1] = baseAtlasColors[i * 3 + 1];
          arr[i * 3 + 2] = baseAtlasColors[i * 3 + 2];
        } else if (dmg.status === 'bleeding' || dmg.status === 'torn' || dmg.status === 'failing' || dmg.status === 'necrotic') {
          arr[i * 3] = 1.0;
          arr[i * 3 + 1] = 0.16;
          arr[i * 3 + 2] = 0.16;
        } else if (dmg.status === 'fractured' || dmg.status === 'bruised' || dmg.status === 'stressed') {
          arr[i * 3] = 1.0;
          arr[i * 3 + 1] = 0.72;
          arr[i * 3 + 2] = 0.12;
        } else {
          arr[i * 3] = 0.58;
          arr[i * 3 + 1] = 0.64;
          arr[i * 3 + 2] = 0.72;
        }
      }
      atlasMesh.instanceColor.needsUpdate = true;
    }
  };

  const updateVitalAnimation = (
    elapsedSec: number,
    bpm: number,
    heartStopped: boolean,
    corpse: CorpseState,
  ) => {
    if (!corpse.isCorpse && !heartStopped) {
      const freq = Math.max(0.5, bpm / 60);
      const beat = Math.pow(Math.max(0, Math.sin(elapsedSec * freq * Math.PI * 2)), 6);
      const hs = 1 + beat * 0.085;
      heartMesh.scale.set(0.92 * hs, 1.18 * hs, 0.85 * hs);

      const breath = 1 + Math.sin(elapsedSec * 1.45) * 0.032;
      rightLungMesh.scale.set(1.06 * breath, 1.0, 0.88 * breath);
      leftLungMesh.scale.set(0.95 * breath, 0.98, 0.85 * breath);
    } else {
      heartMesh.scale.set(0.92, 1.18, 0.85);
      rightLungMesh.scale.set(1.06, 1.0, 0.88);
      leftLungMesh.scale.set(0.95, 0.98, 0.85);
    }
    soulCore.rotation.y = elapsedSec * 0.65;
    soulCrownHalo.rotation.z = elapsedSec * 0.4;
  };

  const dispose = () => {
    for (const g of geometriesToDispose) g.dispose();
    for (const m of materialsToDispose) m.dispose();
  };

  return {
    root,
    layers,
    heartMesh,
    leftLungMesh,
    rightLungMesh,
    soulGroup,
    soulMaterials,
    skinMaterials,
    muscleMaterials,
    organMaterials,
    atlasMesh,
    atlasMeta,
    pickables,
    applyVisibility,
    applySkinOpacity,
    applyExplode,
    applyPhysiology,
    updateVitalAnimation,
    dispose,
  };
}
