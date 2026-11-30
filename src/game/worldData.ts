import { MATERIALS_BY_CATEGORY } from './catalogMaterials';
import type {
  AnimalState,
  CircleCollider,
  LandmarkDef,
  MaterialCategory,
  PageCollectible,
  ResourceNode,
  ResourceNodeKind,
  SupplyPickup,
} from './types';

export const PLAYABLE_RADIUS = 72;
export const WORLD_RADIUS = 112;
export const EXTRACTION_GATE = { x: 0, z: -58, radius: 4.2 };
export const SPAWN_POINT = { x: -2.6, z: 5.2, yaw: -0.12 };
export const RIVER_HALF_WIDTH = 2.9;

export const LANDMARKS: LandmarkDef[] = [
  { id: 'campfire', name: 'Trailhead Campfire', x: 0, z: 0, kind: 'campfire' },
  { id: 'watchtower', name: 'Ranger Watchtower', x: -28, z: -28, kind: 'watchtower' },
  { id: 'cabin', name: 'Derelict Logging Cabin', x: 30, z: -22, kind: 'cabin' },
  { id: 'well', name: 'Flooded Stone Well', x: -32, z: 24, kind: 'well' },
  { id: 'radiotower', name: 'Substation & Radio Tower', x: 28, z: 30, kind: 'radiotower' },
  { id: 'altar', name: 'Ancient Stone Altar', x: 0, z: -48, kind: 'altar' },
];

export const INITIAL_PAGES: Omit<PageCollectible, 'collected'>[] = [
  {
    id: 'page-1',
    index: 1,
    title: 'NOTE #1: STAY OUT OF THE DARK',
    hint: 'By the Trailhead Signpost',
    x: 4.5,
    z: -12.5,
  },
  {
    id: 'page-2',
    index: 2,
    title: 'NOTE #2: SHINE THE BEAM TO FREEZE IT',
    hint: 'Under the Ranger Watchtower',
    x: -24.5,
    z: -24.5,
  },
  {
    id: 'page-3',
    index: 3,
    title: 'NOTE #3: LISTEN FOR THE CRAWLER SCREECH',
    hint: 'On the Logging Cabin Porch',
    x: 24.5,
    z: -20.5,
  },
  {
    id: 'page-4',
    index: 4,
    title: 'NOTE #4: DO NOT STAND IN RED CIRCLES',
    hint: 'Beside the Flooded Well',
    x: -28.0,
    z: 21.5,
  },
  {
    id: 'page-5',
    index: 5,
    title: 'NOTE #5: THE RADIO TOWER NEVER STOPPED',
    hint: 'At the Relay Substation',
    x: 23.5,
    z: 27.5,
  },
  {
    id: 'page-6',
    index: 6,
    title: 'NOTE #6: RUN NORTH TO THE EXTRACTION GATE',
    hint: 'Upon the Ancient Stone Altar',
    x: 0,
    z: -45.5,
  },
];

export const INITIAL_PICKUPS: Omit<SupplyPickup, 'collected' | 'respawnTimer'>[] = [
  { id: 'bat-1', kind: 'battery', x: -13, z: -12 },
  { id: 'bat-2', kind: 'battery', x: 16, z: -10 },
  { id: 'bat-3', kind: 'battery', x: -17, z: 14 },
  { id: 'bat-4', kind: 'battery', x: 14, z: 18 },
  { id: 'bat-5', kind: 'battery', x: -12, z: -40 },
  { id: 'bat-6', kind: 'battery', x: 14, z: -38 },
  { id: 'cola-1', kind: 'cola', x: -2.8, z: -1.5 },
  { id: 'cola-2', kind: 'cola', x: -31, z: -23 },
  { id: 'cola-3', kind: 'cola', x: 27, z: -26 },
  { id: 'cola-4', kind: 'cola', x: -27, z: 27 },
  { id: 'cola-5', kind: 'cola', x: 25, z: 22 },
  { id: 'ration-1', kind: 'ration', x: 3.2, z: 1.8 },
  { id: 'ration-2', kind: 'ration', x: -21, z: -19 },
  { id: 'ration-3', kind: 'ration', x: 24, z: -16 },
  { id: 'ration-4', kind: 'ration', x: -20, z: 18 },
  { id: 'ration-5', kind: 'ration', x: 18, z: 24 },
  { id: 'ration-6', kind: 'ration', x: -4, z: -41 },
  { id: 'water-1', kind: 'water', x: -4.2, z: -2.4 },
  { id: 'water-2', kind: 'water', x: 12, z: -14 },
  { id: 'water-3', kind: 'water', x: -15, z: 7 },
  { id: 'water-4', kind: 'water', x: 22, z: 9 },
  { id: 'water-5', kind: 'water', x: 5, z: -39 },
];

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  rotation: number;
  kind: 'pine' | 'dead';
  tintIndex: number;
}

export interface RockPlacement {
  x: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotation: number;
}

export interface SpritePlacement {
  x: number;
  z: number;
  scale: number;
  kind: 'fern' | 'mushroom' | 'eyes';
}

export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Winding Pinewood Creek centerline X for any world Z coordinate */
export function riverCenterXAtZ(z: number): number {
  return 13.5 + Math.sin(z * 0.085) * 4.2 + Math.cos(z * 0.032) * 1.4;
}

export function distToRiver(x: number, z: number): number {
  if (Math.abs(z) > PLAYABLE_RADIUS + 18) return 999;
  return Math.abs(x - riverCenterXAtZ(z));
}

export function isNearRiver(x: number, z: number, maxBankDist = 8.5): boolean {
  return distToRiver(x, z) <= maxBankDist;
}

function baseTerrainHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const clearingBlend = Math.min(1, Math.max(0, (dist - 10) / 14));
  const hills =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.9 +
    Math.sin(x * 0.14 + 1.1) * Math.sin(z * 0.12 - 0.7) * 0.35;
  // Seamless infinite outer-wilderness rolling hills beyond Main Sector (no barrier wall!)
  const outerBlend = Math.min(1, Math.max(0, (dist - PLAYABLE_RADIUS) / 28));
  const outerHills =
    (Math.sin(x * 0.028 + 0.5) * Math.cos(z * 0.031 - 0.3) * 2.4 +
      Math.cos((x + z) * 0.055) * 0.85) *
    outerBlend;
  return hills * clearingBlend + outerHills;
}

export function riverWaterLevelAt(x: number, z: number): number {
  return baseTerrainHeightAt(riverCenterXAtZ(z), z) - 0.42;
}

/**
 * Deterministic rolling forest heightfield with carved riverbed channel.
 */
export function groundHeightAt(x: number, z: number): number {
  const base = baseTerrainHeightAt(x, z);
  const rDist = distToRiver(x, z);
  if (rDist < RIVER_HALF_WIDTH + 1.6) {
    const t = Math.max(0, 1 - rDist / (RIVER_HALF_WIDTH + 1.6));
    const smooth = t * t * (3 - 2 * t);
    return base - smooth * 0.92;
  }
  return base;
}

export function isProtectedCorridor(x: number, z: number, margin = 4.2): boolean {
  if (Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z) < 7.5 + margin) return true;
  if (Math.hypot(x - EXTRACTION_GATE.x, z - EXTRACTION_GATE.z) < 6.5 + margin) return true;
  if (distToRiver(x, z) < RIVER_HALF_WIDTH + margin * 0.65) return true;

  for (const lm of LANDMARKS) {
    const pad = lm.kind === 'cabin' || lm.kind === 'watchtower' ? 7.5 : 5.5;
    if (Math.hypot(x - lm.x, z - lm.z) < pad + margin) return true;
  }

  for (const page of INITIAL_PAGES) {
    if (Math.hypot(x - page.x, z - page.z) < 3.5 + margin) return true;
  }

  for (const lm of LANDMARKS) {
    if (lm.id === 'campfire') continue;
    const distToSeg = pointToSegmentDist(x, z, 0, 0, lm.x, lm.z);
    if (distToSeg < 2.6 + margin * 0.4) return true;
  }

  if (pointToSegmentDist(x, z, 0, -48, 0, -60) < 3.4 + margin * 0.4) return true;

  return false;
}

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(wx, wz);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

export interface WorldLayout {
  trees: TreePlacement[];
  rocks: RockPlacement[];
  sprites: SpritePlacement[];
  colliders: CircleCollider[];
}

export function generateWorldLayout(): WorldLayout {
  const rand = seededRandom(20110666);
  const trees: TreePlacement[] = [];
  const rocks: RockPlacement[] = [];
  const sprites: SpritePlacement[] = [];
  const colliders: CircleCollider[] = [];

  colliders.push({ id: 'lm-campfire', x: 0, z: 0, radius: 1.5, kind: 'structure' });
  colliders.push({ id: 'lm-signpost', x: 5.5, z: -13.5, radius: 0.65, kind: 'structure' });
  colliders.push({ id: 'lm-watchtower', x: -28, z: -28, radius: 2.8, kind: 'structure' });
  colliders.push({ id: 'lm-cabin', x: 30.5, z: -22, radius: 4.1, kind: 'structure' });
  colliders.push({ id: 'lm-well', x: -32, z: 24, radius: 2.0, kind: 'structure' });
  colliders.push({ id: 'lm-radiotower', x: 28, z: 30, radius: 2.7, kind: 'structure' });
  colliders.push({ id: 'lm-altar', x: 0, z: -48, radius: 1.6, kind: 'structure' });

  let attempts = 0;
  while (trees.length < 135 && attempts < 1800) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const r = 13 + Math.sqrt(rand()) * (PLAYABLE_RADIUS - 14);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    if (isProtectedCorridor(x, z, 2.2)) continue;

    let tooClose = false;
    for (const t of trees) {
      if (Math.hypot(t.x - x, t.z - z) < 4.1) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const scale = 0.85 + rand() * 0.42;
    const kind = rand() < 0.22 ? 'dead' : 'pine';
    const idx = trees.length;
    trees.push({
      x,
      z,
      scale,
      rotation: rand() * Math.PI * 2,
      kind,
      tintIndex: Math.floor(rand() * 4),
    });
    colliders.push({
      id: `tree-${idx}`,
      x,
      z,
      radius: 0.55 * scale,
      kind: 'tree',
    });
  }

  for (let i = 0; i < 64; i++) {
    const baseAngle = (i / 64) * Math.PI * 2 + (rand() - 0.5) * 0.04;
    const r = PLAYABLE_RADIUS - 2 + rand() * 8;
    const x = Math.cos(baseAngle) * r;
    const z = Math.sin(baseAngle) * r;
    if (Math.abs(x) < 8 && z < -PLAYABLE_RADIUS + 10 && z > -PLAYABLE_RADIUS - 10) continue;

    const scale = 1.0 + rand() * 0.5;
    trees.push({
      x,
      z,
      scale,
      rotation: rand() * Math.PI * 2,
      kind: rand() < 0.16 ? 'dead' : 'pine',
      tintIndex: Math.floor(rand() * 4),
    });
  }

  let rockAttempts = 0;
  while (rocks.length < 44 && rockAttempts < 600) {
    rockAttempts++;
    const angle = rand() * Math.PI * 2;
    const r = 11 + rand() * (PLAYABLE_RADIUS - 12);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    if (isProtectedCorridor(x, z, 2.0)) continue;

    let clash = false;
    for (const c of colliders) {
      if (Math.hypot(c.x - x, c.z - z) < c.radius + 2.4) {
        clash = true;
        break;
      }
    }
    if (clash) continue;

    const scaleX = 0.85 + rand() * 1.1;
    const scaleY = 0.65 + rand() * 0.8;
    const scaleZ = 0.85 + rand() * 1.1;
    rocks.push({
      x,
      z,
      scaleX,
      scaleY,
      scaleZ,
      rotation: rand() * Math.PI * 2,
    });
    colliders.push({
      id: `rock-${rocks.length}`,
      x,
      z,
      radius: Math.max(scaleX, scaleZ) * 0.85,
      kind: 'rock',
    });
  }

  for (let i = 0; i < 120; i++) {
    const angle = rand() * Math.PI * 2;
    const r = 8 + rand() * (PLAYABLE_RADIUS - 4);
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    if (Math.hypot(x - SPAWN_POINT.x, z - SPAWN_POINT.z) < 4) continue;
    if (distToRiver(x, z) < RIVER_HALF_WIDTH + 0.6) continue;

    const roll = rand();
    const kind: SpritePlacement['kind'] =
      roll < 0.65 ? 'fern' : roll < 0.92 || r < 32 ? 'mushroom' : 'eyes';
    sprites.push({
      x,
      z,
      scale: kind === 'eyes' ? 0.8 + rand() * 0.35 : 0.75 + rand() * 0.55,
      kind,
    });
  }

  return { trees, rocks, sprites, colliders };
}

function dropsFromCategories(cats: MaterialCategory[], seedIdx: number): string[] {
  const drops: string[] = [];
  for (let c = 0; c < cats.length; c++) {
    const list = MATERIALS_BY_CATEGORY[cats[c]];
    for (let k = 0; k < 4; k++) {
      drops.push(list[(seedIdx * 5 + k * 7 + c * 3) % list.length].id);
    }
  }
  return drops;
}

export function generateInitialResourceNodes(): ResourceNode[] {
  const nodes: ResourceNode[] = [];
  const rand = seededRandom(88332211);

  // Guaranteed camp-edge starter resource nodes so all crafting loops are immediately reachable
  const starters: Array<{ kind: ResourceNodeKind; name: string; x: number; z: number; cats: MaterialCategory[] }> = [
    { kind: 'timber', name: 'Fallen Pine Timber', x: 4.8, z: 3.4, cats: ['wood', 'fabric'] },
    { kind: 'ore', name: 'Flint & Iron Outcrop', x: -5.2, z: -2.2, cats: ['stone', 'metal'] },
    { kind: 'herb', name: 'Forest Herb Cluster', x: 2.2, z: -5.4, cats: ['botanical', 'fabric'] },
    { kind: 'riverbank', name: 'River Clay & Filter Silt', x: riverCenterXAtZ(2) - 3.6, z: 2, cats: ['water', 'stone'] },
    { kind: 'crate', name: 'Ranger Supply Crate', x: -6.4, z: 6.2, cats: ['metal', 'tech', 'occult'] },
    { kind: 'fungi', name: 'Bioluminescent Fungi Log', x: 6.5, z: -6.2, cats: ['fungi', 'occult'] },
  ];

  starters.forEach((s, i) => {
    nodes.push({
      id: `node-starter-${i}`,
      kind: s.kind,
      name: s.name,
      x: s.x,
      z: s.z,
      drops: dropsFromCategories(s.cats, i + 1),
      remaining: 5,
      maxRemaining: 5,
      respawnTimer: 0,
    });
  });

  const defs: Array<{ kind: ResourceNodeKind; name: string; cats: MaterialCategory[] }> = [
    { kind: 'timber', name: 'Pine & Cedar Stack', cats: ['wood'] },
    { kind: 'ore', name: 'Mineral & Scrap Vein', cats: ['stone', 'metal'] },
    { kind: 'herb', name: 'Wild Medicinal Herbs', cats: ['botanical', 'fabric'] },
    { kind: 'fungi', name: 'Cavern Glowcap Patch', cats: ['fungi', 'occult'] },
    { kind: 'scrap', name: 'Salvaged Radio Hardware', cats: ['metal', 'tech'] },
    { kind: 'riverbank', name: 'Riverbank Silt & Clay', cats: ['water', 'stone'] },
    { kind: 'crate', name: 'Abandoned Survivor Cache', cats: ['fabric', 'tech', 'occult', 'wood'] },
  ];

  for (let i = 0; i < 48; i++) {
    const def = defs[i % defs.length];
    let x = 0;
    let z = 0;
    if (def.kind === 'riverbank') {
      z = -46 + (i / 48) * 92 + (rand() - 0.5) * 6;
      const side = i % 2 === 0 ? -1 : 1;
      x = riverCenterXAtZ(z) + side * (RIVER_HALF_WIDTH + 1.2 + rand() * 1.4);
    } else {
      const a = rand() * Math.PI * 2;
      const r = 11 + rand() * (PLAYABLE_RADIUS - 14);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      if (distToRiver(x, z) < RIVER_HALF_WIDTH + 1.6) {
        x += x > riverCenterXAtZ(z) ? 4.2 : -4.2;
      }
    }

    nodes.push({
      id: `node-world-${i}`,
      kind: def.kind,
      name: def.name,
      x,
      z,
      drops: dropsFromCategories(def.cats, i + 10),
      remaining: 4,
      maxRemaining: 4,
      respawnTimer: 0,
    });
  }

  return nodes;
}

export function generateInitialAnimals(): AnimalState[] {
  const spots: Array<{ kind: AnimalState['kind']; name: string; hp: number; x: number; z: number }> = [
    { kind: 'bunny', name: 'Snowtail Bunny', hp: 2, x: 5.5, z: 7.4 },
    { kind: 'bunny', name: 'Pine Cottontail', hp: 2, x: -7.5, z: -6.5 },
    { kind: 'bunny', name: 'Meadow Bunny', hp: 2, x: 8.8, z: -2.5 },
    { kind: 'bunny', name: 'Riverbank Hare', hp: 2, x: 18.5, z: 8.0 },
    { kind: 'bunny', name: 'Briar Bunny', hp: 2, x: -16.0, z: 12.0 },
    { kind: 'bunny', name: 'Frost-Ear Bunny', hp: 2, x: -18.0, z: -22.0 },
    { kind: 'bunny', name: 'Cedar Cottontail', hp: 2, x: 22.0, z: -15.0 },
    { kind: 'bunny', name: 'Dusk Hare', hp: 2, x: -6.0, z: -34.0 },
    { kind: 'fox', name: 'Timber Fox', hp: 3, x: -24.0, z: 4.0 },
    { kind: 'fox', name: 'Silverback Fox', hp: 3, x: 24.0, z: 16.0 },
    { kind: 'stag', name: 'Woodland Stag', hp: 5, x: -14.0, z: -42.0 },
    { kind: 'stag', name: 'Pine Antler Stag', hp: 5, x: 19.0, z: -32.0 },
  ];

  return spots.map((s, idx) => ({
    id: `animal-${idx}`,
    kind: s.kind,
    name: s.name,
    x: s.x,
    y: groundHeightAt(s.x, s.z),
    z: s.z,
    yaw: (idx * 1.1) % (Math.PI * 2),
    hp: s.hp,
    maxHp: s.hp,
    alive: true,
    respawnTimer: 0,
    fleeTimer: 0,
    hopPhase: idx * 0.7,
    patrolAngle: idx * 0.85,
    homeX: s.x,
    homeZ: s.z,
    hitFlashTimer: 0,
  }));
}
