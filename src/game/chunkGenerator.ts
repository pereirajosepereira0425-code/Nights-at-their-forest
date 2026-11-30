import { MATERIALS_BY_CATEGORY } from './catalogMaterials';
import type {
  AnimalState,
  CircleCollider,
  MaterialCategory,
  ResourceNode,
  ResourceNodeKind,
} from './types';
import {
  PLAYABLE_RADIUS,
  groundHeightAt,
  seededRandom,
  type RockPlacement,
  type TreePlacement,
} from './worldData';

export const CHUNK_SIZE = 32;
export const ACTIVE_CHUNK_RADIUS = 2; // Generates only chunks near player (within ~80m)

export interface GeneratedChunk {
  key: string;
  cx: number;
  cz: number;
  trees: TreePlacement[];
  rocks: RockPlacement[];
  colliders: CircleCollider[];
  resourceNodes: ResourceNode[];
  animals: AnimalState[];
}

export function chunkCoordsForPos(x: number, z: number): { cx: number; cz: number } {
  return {
    cx: Math.floor((x + CHUNK_SIZE * 0.5) / CHUNK_SIZE),
    cz: Math.floor((z + CHUNK_SIZE * 0.5) / CHUNK_SIZE),
  };
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function isOuterWildernessChunk(cx: number, cz: number): boolean {
  const centerX = cx * CHUNK_SIZE;
  const centerZ = cz * CHUNK_SIZE;
  // Main built Sector covers roughly radius <= PLAYABLE_RADIUS (72m)
  return Math.hypot(centerX, centerZ) > PLAYABLE_RADIUS - 4;
}

function hashChunkSeed(cx: number, cz: number): number {
  const h = (cx * 73856093) ^ (cz * 19349663) ^ 0x5f3759df;
  return h >>> 0;
}

function pickDrops(cats: MaterialCategory[], seedVal: number): string[] {
  const drops: string[] = [];
  for (let c = 0; c < cats.length; c++) {
    const arr = MATERIALS_BY_CATEGORY[cats[c]];
    for (let k = 0; k < 3; k++) {
      drops.push(arr[(seedVal + c * 7 + k * 11) % arr.length].id);
    }
  }
  return drops;
}

const NODE_TEMPLATES: Array<{ kind: ResourceNodeKind; name: string; cats: MaterialCategory[] }> = [
  { kind: 'timber', name: 'Deepwoods Fallen Timber', cats: ['wood', 'fabric'] },
  { kind: 'ore', name: 'Wilderness Iron Vein', cats: ['stone', 'metal'] },
  { kind: 'herb', name: 'Wild Medicinal Herbs', cats: ['botanical', 'fabric'] },
  { kind: 'fungi', name: 'Shadow Glowcap Patch', cats: ['fungi', 'occult'] },
  { kind: 'scrap', name: 'Rusted Explorer Wreckage', cats: ['metal', 'tech'] },
  { kind: 'crate', name: 'Lost Expedition Crate', cats: ['tech', 'water', 'occult'] },
];

export function generateInfiniteChunk(cx: number, cz: number): GeneratedChunk {
  const key = chunkKey(cx, cz);
  const rand = seededRandom(hashChunkSeed(cx, cz));
  const originX = cx * CHUNK_SIZE;
  const originZ = cz * CHUNK_SIZE;

  const trees: TreePlacement[] = [];
  const rocks: RockPlacement[] = [];
  const colliders: CircleCollider[] = [];
  const resourceNodes: ResourceNode[] = [];
  const animals: AnimalState[] = [];

  // 1. Procedural Trees in outer chunk (skip any overlap inside Main Sector radius)
  const treeCount = 7 + Math.floor(rand() * 5);
  for (let i = 0; i < treeCount; i++) {
    const x = originX + (rand() - 0.5) * (CHUNK_SIZE - 3);
    const z = originZ + (rand() - 0.5) * (CHUNK_SIZE - 3);
    if (Math.hypot(x, z) <= PLAYABLE_RADIUS + 3) continue;

    let clash = false;
    for (const c of colliders) {
      if (Math.hypot(c.x - x, c.z - z) < 3.6) {
        clash = true;
        break;
      }
    }
    if (clash) continue;

    const scale = 0.85 + rand() * 0.55;
    trees.push({
      x,
      z,
      scale,
      rotation: rand() * Math.PI * 2,
      kind: rand() < 0.24 ? 'dead' : 'pine',
      tintIndex: Math.floor(rand() * 4),
    });
    colliders.push({
      id: `chunk-${key}-tree-${i}`,
      x,
      z,
      radius: 0.55 * scale,
      kind: 'tree',
    });
  }

  // 2. Procedural Rocks
  const rockCount = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < rockCount; i++) {
    const x = originX + (rand() - 0.5) * (CHUNK_SIZE - 4);
    const z = originZ + (rand() - 0.5) * (CHUNK_SIZE - 4);
    if (Math.hypot(x, z) <= PLAYABLE_RADIUS + 3) continue;
    let clash = false;
    for (const c of colliders) {
      if (Math.hypot(c.x - x, c.z - z) < c.radius + 2.2) {
        clash = true;
        break;
      }
    }
    if (clash) continue;

    const sx = 0.85 + rand() * 1.1;
    const sy = 0.6 + rand() * 0.85;
    const sz = 0.85 + rand() * 1.1;
    rocks.push({ x, z, scaleX: sx, scaleY: sy, scaleZ: sz, rotation: rand() * Math.PI * 2 });
    colliders.push({
      id: `chunk-${key}-rock-${i}`,
      x,
      z,
      radius: Math.max(sx, sz) * 0.85,
      kind: 'rock',
    });
  }

  // 3. Procedural Material Resource Nodes (2-3 per outer chunk)
  const nodeCount = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < nodeCount; i++) {
    const x = originX + (rand() - 0.5) * (CHUNK_SIZE - 5);
    const z = originZ + (rand() - 0.5) * (CHUNK_SIZE - 5);
    if (Math.hypot(x, z) <= PLAYABLE_RADIUS + 4) continue;
    const tpl = NODE_TEMPLATES[Math.floor(rand() * NODE_TEMPLATES.length)];
    resourceNodes.push({
      id: `chunk-${key}-node-${i}`,
      kind: tpl.kind,
      name: tpl.name,
      x,
      z,
      drops: pickDrops(tpl.cats, Math.abs(cx * 31 + cz * 17 + i * 13)),
      remaining: 4,
      maxRemaining: 4,
      respawnTimer: 0,
    });
  }

  // 4. Procedural Outer Wildlife (Bunnies, Foxes, occasional Stag)
  if (rand() < 0.72) {
    const x = originX + (rand() - 0.5) * (CHUNK_SIZE - 6);
    const z = originZ + (rand() - 0.5) * (CHUNK_SIZE - 6);
    if (Math.hypot(x, z) > PLAYABLE_RADIUS + 5) {
      const roll = rand();
      const kind: AnimalState['kind'] = roll < 0.68 ? 'bunny' : roll < 0.9 ? 'fox' : 'stag';
      const hp = kind === 'bunny' ? 2 : kind === 'fox' ? 3 : 5;
      animals.push({
        id: `chunk-${key}-animal-0`,
        kind,
        name: kind === 'bunny' ? 'Wilderness Bunny' : kind === 'fox' ? 'Outer Woods Fox' : 'Timber Stag',
        x,
        y: groundHeightAt(x, z),
        z,
        yaw: rand() * Math.PI * 2,
        hp,
        maxHp: hp,
        alive: true,
        respawnTimer: 0,
        fleeTimer: 0,
        hopPhase: rand() * 5,
        patrolAngle: rand() * 6,
        homeX: x,
        homeZ: z,
        hitFlashTimer: 0,
      });
    }
  }

  return { key, cx, cz, trees, rocks, colliders, resourceNodes, animals };
}

export function getDesiredOuterChunkCoords(px: number, pz: number): Array<{ cx: number; cz: number; key: string }> {
  const { cx, cz } = chunkCoordsForPos(px, pz);
  const res: Array<{ cx: number; cz: number; key: string }> = [];
  for (let dx = -ACTIVE_CHUNK_RADIUS; dx <= ACTIVE_CHUNK_RADIUS; dx++) {
    for (let dz = -ACTIVE_CHUNK_RADIUS; dz <= ACTIVE_CHUNK_RADIUS; dz++) {
      const ncx = cx + dx;
      const ncz = cz + dz;
      if (isOuterWildernessChunk(ncx, ncz)) {
        res.push({ cx: ncx, cz: ncz, key: chunkKey(ncx, ncz) });
      }
    }
  }
  return res;
}
