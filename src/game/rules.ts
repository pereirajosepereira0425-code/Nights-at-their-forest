import { MATERIALS_BY_CATEGORY, MATERIALS_CATALOG } from './catalogMaterials';
import { RECIPES_BY_ID, RECIPES_CATALOG, STARTER_RECIPE_IDS } from './catalogRecipes';
import { generateInfiniteChunk, getDesiredOuterChunkCoords } from './chunkGenerator';
import {
  activateCorpseState,
  applySystemStress,
  computeAnatomyModifiers,
  createInitialAnatomyState,
  damageRegionAnatomy,
  getAnatomyPartMeta,
  repairAnatomyForMedicalTool,
  stepCorpseDecomposition,
} from './humanAnatomy';
import type {
  BodyPartId,
  BodyPartState,
  BuiltStructure,
  CircleCollider,
  EnemyState,
  InputState,
  MedicalToolId,
  PowerWire,
  RemotePlayerState,
  SimEvent,
  SimulationState,
  TimePhase,
  WeatherKind,
} from './types';
import {
  EXTRACTION_GATE,
  INITIAL_PAGES,
  INITIAL_PICKUPS,
  SPAWN_POINT,
  distToRiver,
  generateInitialAnimals,
  generateInitialResourceNodes,
  generateWorldLayout,
  groundHeightAt,
  isNearRiver,
} from './worldData';

export const PLAYER_RADIUS = 0.55;
export const WALK_SPEED = 5.8;
export const SPRINT_SPEED = 9.4;
export const COLA_SPEED_MULTIPLIER = 1.28;
export const GRAVITY = 24;
export const JUMP_VELOCITY = 8.6;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER_TIME = 0.12;
export const FLASHLIGHT_RANGE = 25;
export const FLASHLIGHT_CONE_COS = 0.84;
export const MAX_ATTACK_TOKENS = 1;
export const CAMPFIRE_SAFE_RADIUS = 14.0;
export const NIGHT_WEATHER_CHANCE = 1 / 150;
export const FLOOR_HEIGHT = 3.0;

export function createInitialBodyParts(): Record<BodyPartId, BodyPartState> {
  return {
    head: { id: 'head', label: 'Skull / Head', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
    torso: { id: 'torso', label: 'Ribcage / Torso', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
    leftArm: { id: 'leftArm', label: 'Left Arm', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
    rightArm: { id: 'rightArm', label: 'Right Arm', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
    leftLeg: { id: 'leftLeg', label: 'Left Leg', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
    rightLeg: { id: 'rightLeg', label: 'Right Leg', hp: 100, bleeding: false, broken: false, torn: false, prosthetic: false },
  };
}

export function getTimePhase(hour: number): TimePhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 7 && h < 17.5) return 'day';
  if (h >= 17.5 && h < 20) return 'dusk';
  if (h >= 5 && h < 7) return 'dawn';
  return 'night';
}

export function formatGameClock(hour: number): string {
  const hNorm = ((hour % 24) + 24) % 24;
  const hh = Math.floor(hNorm);
  const mm = Math.floor((hNorm - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function createInitialSimulationState(
  bestPages = 0,
  bestTimeSeconds: number | null = null,
  collidersOverride?: CircleCollider[],
): SimulationState {
  const colliders = collidersOverride ? [...collidersOverride] : [...generateWorldLayout().colliders];
  const spawnY = groundHeightAt(SPAWN_POINT.x, SPAWN_POINT.z);

  const starterInventory: Record<string, number> = {
    [MATERIALS_BY_CATEGORY.wood[0].id]: 6,
    [MATERIALS_BY_CATEGORY.wood[1].id]: 3,
    [MATERIALS_BY_CATEGORY.stone[0].id]: 4,
    [MATERIALS_BY_CATEGORY.metal[0].id]: 3,
    [MATERIALS_BY_CATEGORY.botanical[0].id]: 3,
    [MATERIALS_BY_CATEGORY.botanical[1].id]: 2,
    [MATERIALS_BY_CATEGORY.water[0].id]: 2,
    [MATERIALS_BY_CATEGORY.fabric[0].id]: 3,
    [MATERIALS_BY_CATEGORY.tech[0].id]: 2,
  };

  // Provide 1 Bandage + 1 Splint starter first-aid kit; all 9 medical tools & Chrome PC craftable in workbench
  const starterCrafted: Record<string, number> = {
    rec_med_bandage: 2,
    rec_med_splint: 1,
  };

  // Enemies start deep in the outer pines away from camp clearing so players aren't swarmed on load
  const enemies: EnemyState[] = [
    {
      id: 'enemy-watcher',
      kind: 'watcher',
      name: 'Guest_666 (The Watcher)',
      x: -44,
      y: groundHeightAt(-44, -50),
      z: -50,
      yaw: 0.4,
      vx: 0,
      vz: 0,
      state: 'stalk',
      stateTimer: 0,
      beamExposure: 0,
      attackCooldown: 3.0,
      patrolIndex: 0,
      orbitAngle: 0,
      orbitDir: 1,
      lungeDirX: 0,
      lungeDirZ: 1,
      hasAttackToken: false,
      hitFlashTimer: 0,
    },
    {
      id: 'enemy-crawler',
      kind: 'crawler',
      name: 'Timber Hound',
      x: 48,
      y: groundHeightAt(48, -32),
      z: -32,
      yaw: -Math.PI / 2,
      vx: 0,
      vz: 0,
      state: 'patrol',
      stateTimer: 0,
      beamExposure: 0,
      attackCooldown: 3.5,
      patrolIndex: 0,
      orbitAngle: 0,
      orbitDir: 1,
      lungeDirX: 0,
      lungeDirZ: 1,
      hasAttackToken: false,
      hitFlashTimer: 0,
    },
    {
      id: 'enemy-wisp',
      kind: 'wisp',
      name: 'Lost Noob Specter',
      x: -46,
      y: groundHeightAt(-46, 38) + 1.1,
      z: 38,
      yaw: 0.6,
      vx: 0,
      vz: 0,
      state: 'patrol',
      stateTimer: 3.0,
      beamExposure: 0,
      attackCooldown: 5.5,
      patrolIndex: 0,
      orbitAngle: 2.1,
      orbitDir: 1,
      lungeDirX: 0,
      lungeDirZ: 1,
      hasAttackToken: false,
      hitFlashTimer: 0,
    },
  ];

  const startHour = 19.0; // Late dusk moving into nightfall — always starts CLEAR

  return {
    phase: 'title',
    outcome: 'none',
    deathReason: null,
    elapsedTime: 0,
    timeOfDay: startHour,
    dayCount: 1,
    timePhase: getTimePhase(startHour),
    weather: 'clear',
    weatherTimer: 0,
    lightningFlash: 0,
    hitstopTimer: 0,
    defeatDelayTimer: 0,
    trauma: 0,
    pagesCollected: 0,
    totalPages: INITIAL_PAGES.length,
    gateUnlocked: false,
    nearestThreatDist: 56,
    staticIntensity: 0,
    activePrompt: null,
    lastCollectedTitle: null,
    lastCollectedTimer: 0,
    statusToast: null,
    statusToastTimer: 0,
    bestPages,
    bestTimeSeconds,
    damageTaken: 0,
    passoutCount: 0,
    bunniesKilled: 0,
    creativeMode: false,
    inventory: starterInventory,
    craftedCounts: starterCrafted,
    player: {
      x: SPAWN_POINT.x,
      y: spawnY,
      z: SPAWN_POINT.z,
      vy: 0,
      yaw: SPAWN_POINT.yaw,
      pitch: -0.1,
      facingYaw: SPAWN_POINT.yaw,
      grounded: true,
      coyoteTimer: COYOTE_TIME,
      jumpBufferTimer: 0,
      hp: 5,
      maxHp: 5,
      stamina: 100,
      maxStamina: 100,
      staminaExhausted: false,
      hunger: 100,
      thirst: 100,
      sanity: 100,
      energy: 100,
      passedOutTimer: 0,
      passoutCooldown: 0,
      passoutReason: null,
      battery: 100,
      maxBattery: 100,
      flashlightOn: true,
      speedBoostTimer: 0,
      hurtCooldown: 0,
      walkDistance: 0,
      isMoving: false,
      isSprinting: false,
      squashX: 1,
      squashY: 1,
      equippedWeaponId: null,
      equippedWeaponDamage: 1,
      equippedWeaponRange: 2.35,
      attackCooldown: 0,
      attackSwingTimer: 0,
      buildMode: false,
      selectedBuildRecipeId: null,
      buildFloorLevel: 0,
      wireMode: false,
      frostbite: 0,
      nearHeatSource: true,
      creativeMode: false,
      heartBpm: 72,
      cardiacOverloadTimer: 0,
      heartStopped: false,
      bloodPct: 100,
      downed: false,
      bodyParts: createInitialBodyParts(),
      anatomy: createInitialAnatomyState(),
    },
    pages: INITIAL_PAGES.map((p) => ({ ...p, collected: false })),
    pickups: INITIAL_PICKUPS.map((pk) => ({
      ...pk,
      collected: false,
      respawnTimer: 0,
    })),
    resourceNodes: generateInitialResourceNodes(),
    animals: generateInitialAnimals(),
    structures: [],
    wires: [],
    wiringFromId: null,
    darts: [],
    remotePlayers: [],
    roomCode: 'FOREST-1',
    multiplayerConnected: false,
    localPlayerId: `p-${Math.random().toString(36).slice(2, 9)}`,
    localPlayerName: 'poolBidd',
    activeChestId: null,
    activeComputerId: null,
    activeChunkKeys: [],
    buildPreviewValid: false,
    buildPreviewNearRiver: false,
    enemies,
    hazardRings: [],
    colliders,
  };
}

export function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function lerpAngle(current: number, target: number, t: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * t;
}

/** Infinite world collider resolution with vertical floor-height clearance */
export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: CircleCollider[],
  actorY?: number,
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (actorY !== undefined && c.y !== undefined && c.height !== undefined) {
        if (actorY + 1.55 <= c.y || actorY >= c.y + c.height) continue;
      }
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minDist = radius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-5) {
          const push = minDist - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          nx += minDist;
        }
      }
    }
  }

  return { x: nx, z: nz };
}

/** Returns walkable surface Y across terrain, multi-floor decks, and climbable staircases */
export function getWalkableSurfaceY(
  state: SimulationState,
  x: number,
  z: number,
  actorY: number,
): number {
  let bestY = groundHeightAt(x, z);

  for (let i = 0; i < state.structures.length; i++) {
    const st = state.structures[i];
    if (st.kind !== 'floor' && st.kind !== 'stairs') continue;

    const dx = x - st.x;
    const dz = z - st.z;
    const cosY = Math.cos(st.yaw);
    const sinY = Math.sin(st.yaw);
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;

    if (st.kind === 'floor') {
      if (Math.abs(lx) <= 1.78 && Math.abs(lz) <= 1.78) {
        const topY = st.y + 0.26;
        if (actorY >= st.y - 0.65 && topY > bestY) {
          bestY = topY;
        }
      }
    } else if (st.kind === 'stairs') {
      if (Math.abs(lx) <= 1.28 && Math.abs(lz) <= 1.92) {
        const t = Math.max(0, Math.min(1, (1.8 - lz) / 3.6));
        const stairY = st.y + t * FLOOR_HEIGHT;
        if (actorY >= st.y - 0.95 && actorY <= st.y + FLOOR_HEIGHT + 1.15 && stairY > bestY) {
          bestY = stairY;
        }
      }
    }
  }

  return bestY;
}

export function getTargetBuildStory(state: SimulationState): number {
  const p = state.player;
  const playerGround = groundHeightAt(p.x, p.z);
  const currentStory = Math.max(0, Math.round((p.y - playerGround) / FLOOR_HEIGHT));
  return Math.max(0, Math.min(10, currentStory + p.buildFloorLevel));
}

export function stepBuildFloorLevel(state: SimulationState, delta: number): number {
  state.player.buildFloorLevel = Math.max(-4, Math.min(8, state.player.buildFloorLevel + delta));
  const targetStory = getTargetBuildStory(state);
  setToast(state, `🏗️ BUILD LEVEL: FLOOR ${targetStory + 1} (+${(targetStory * FLOOR_HEIGHT).toFixed(0)}M)`);
  return targetStory;
}

export function getOwnedWireCount(state: SimulationState): number {
  if (state.creativeMode) return 99;
  let total = 0;
  for (const [id, count] of Object.entries(state.craftedCounts)) {
    if (count > 0 && RECIPES_BY_ID.get(id)?.isWireTool) {
      total += count;
    }
  }
  return total;
}

function consumeOneWire(state: SimulationState): boolean {
  if (state.creativeMode) return true;
  for (const [id, count] of Object.entries(state.craftedCounts)) {
    if (count > 0 && RECIPES_BY_ID.get(id)?.isWireTool) {
      state.craftedCounts[id] = Math.max(0, count - 1);
      return true;
    }
  }
  return false;
}

export function getGeneratorMaxLoads(gen: BuiltStructure): number {
  return gen.tier >= 3 ? 20 : 8;
}

function computePoweredStructureIds(state: SimulationState): Set<string> {
  const poweredIds = new Set<string>();
  const adj = new Map<string, string[]>();
  for (const w of state.wires) {
    if (!adj.has(w.fromId)) adj.set(w.fromId, []);
    if (!adj.has(w.toId)) adj.set(w.toId, []);
    adj.get(w.fromId)!.push(w.toId);
    adj.get(w.toId)!.push(w.fromId);
  }

  const byId = new Map(state.structures.map((s) => [s.id, s]));

  for (const gen of state.structures) {
    if (gen.kind !== 'generator' || gen.powered === false) continue;
    const maxLoads = getGeneratorMaxLoads(gen);
    let loads = 0;
    const visited = new Set<string>([gen.id]);
    const queue: string[] = [gen.id];
    poweredIds.add(gen.id);

    while (queue.length > 0 && loads < maxLoads) {
      const cur = queue.shift()!;
      const neighbors = adj.get(cur);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (visited.has(nxt)) continue;
        visited.add(nxt);
        const st = byId.get(nxt);
        if (!st) continue;
        if (st.kind === 'light' || st.kind === 'computer') {
          if (loads < maxLoads) {
            loads++;
            poweredIds.add(nxt);
            queue.push(nxt);
          }
        } else {
          queue.push(nxt);
        }
      }
    }
  }

  return poweredIds;
}

export function isStructureLit(state: SimulationState, structId: string): boolean {
  return computePoweredStructureIds(state).has(structId);
}

export function getGeneratorLoad(state: SimulationState, genId: string): { poweredCount: number; maxLoads: number } {
  const gen = state.structures.find((s) => s.id === genId && s.kind === 'generator');
  if (!gen) return { poweredCount: 0, maxLoads: 0 };
  const maxLoads = getGeneratorMaxLoads(gen);
  const adj = new Map<string, string[]>();
  for (const w of state.wires) {
    if (!adj.has(w.fromId)) adj.set(w.fromId, []);
    if (!adj.has(w.toId)) adj.set(w.toId, []);
    adj.get(w.fromId)!.push(w.toId);
    adj.get(w.toId)!.push(w.fromId);
  }
  const byId = new Map(state.structures.map((s) => [s.id, s]));
  const visited = new Set<string>([gen.id]);
  const queue: string[] = [gen.id];
  let loads = 0;
  while (queue.length > 0 && loads < maxLoads) {
    const cur = queue.shift()!;
    for (const nxt of adj.get(cur) ?? []) {
      if (visited.has(nxt)) continue;
      visited.add(nxt);
      const st = byId.get(nxt);
      if (!st) continue;
      if (st.kind === 'light' || st.kind === 'computer') loads++;
      queue.push(nxt);
    }
  }
  return { poweredCount: Math.min(loads, maxLoads), maxLoads };
}

export function toggleWireMode(state: SimulationState, force?: boolean): boolean {
  const next = force ?? !state.player.wireMode;
  if (next && getOwnedWireCount(state) <= 0) {
    state.player.wireMode = false;
    state.wiringFromId = null;
    setToast(state, '🔌 NEED COPPER POWER WIRE — CRAFT IN WORKBENCH (PC: [C] | Mobile: [CRAFT])');
    return false;
  }
  state.player.wireMode = next;
  if (next) {
    state.player.buildMode = false;
    setToast(state, '🔌 WIRE MODE ON — WALK TO A LIGHT OR GENERATOR & PRESS [E] / [USE]!');
  } else {
    state.wiringFromId = null;
    setToast(state, '🔌 WIRE MODE OFF');
  }
  return next;
}

export function cancelWire(state: SimulationState): void {
  state.wiringFromId = null;
  state.player.wireMode = false;
  setToast(state, '🔌 WIRING CANCELLED');
}

export function connectPowerWire(
  state: SimulationState,
  fromId: string,
  toId: string,
): { ok: boolean; wire?: PowerWire; message: string; events: SimEvent[] } {
  if (fromId === toId) {
    return { ok: false, message: 'Pick a different light or generator to connect', events: [] };
  }
  const a = state.structures.find((s) => s.id === fromId);
  const b = state.structures.find((s) => s.id === toId);
  if (!a || !b) {
    state.wiringFromId = null;
    return { ok: false, message: 'Target structure missing', events: [] };
  }
  const dup = state.wires.some(
    (w) => (w.fromId === fromId && w.toId === toId) || (w.fromId === toId && w.toId === fromId),
  );
  if (dup) {
    state.wiringFromId = null;
    setToast(state, '🔌 THOSE TWO ARE ALREADY WIRED TOGETHER!');
    return { ok: false, message: 'Already wired together', events: [] };
  }
  if (!consumeOneWire(state)) {
    state.wiringFromId = null;
    state.player.wireMode = false;
    setToast(state, '🔌 OUT OF COPPER POWER WIRE — CRAFT MORE IN [C]!');
    return { ok: false, message: 'Out of power wire', events: [] };
  }

  const wire: PowerWire = {
    id: `wire-${Date.now().toString(36)}-${state.wires.length}`,
    fromId,
    toId,
    ownerId: state.localPlayerId,
  };
  state.wires.push(wire);
  state.wiringFromId = null;
  if (getOwnedWireCount(state) <= 0) {
    state.player.wireMode = false;
  }

  const poweredNow = isStructureLit(state, a.id) || isStructureLit(state, b.id);
  setToast(
    state,
    poweredNow
      ? '⚡ WIRE CONNECTED — LIGHTS POWERED ON!'
      : '🔌 WIRE CONNECTED — NOW CONNECT TO A RUNNING GENERATOR!',
  );

  return {
    ok: true,
    wire,
    message: poweredNow ? 'Connected & Powered' : 'Connected wire',
    events: [{ type: 'wire_connected', x: b.x, y: b.y + 1, z: b.z }],
  };
}

export function syncInfiniteChunksInState(state: SimulationState): {
  loadedKeys: string[];
  unloadedKeys: string[];
} {
  const distFromOrigin = Math.hypot(state.player.x, state.player.z);
  if (distFromOrigin < 38 && state.activeChunkKeys.length === 0) {
    return { loadedKeys: [], unloadedKeys: [] };
  }

  const desired = getDesiredOuterChunkCoords(state.player.x, state.player.z);
  const desiredSet = new Set(desired.map((d) => d.key));
  const existingSet = new Set(state.activeChunkKeys);

  const unloadedKeys = state.activeChunkKeys.filter((k) => !desiredSet.has(k));
  if (unloadedKeys.length > 0) {
    const unloadPrefixes = unloadedKeys.map((k) => `chunk-${k}-`);
    const matchesUnload = (id: string) => unloadPrefixes.some((p) => id.startsWith(p));
    state.colliders = state.colliders.filter((c) => !matchesUnload(c.id));
    state.resourceNodes = state.resourceNodes.filter((n) => !matchesUnload(n.id));
    state.animals = state.animals.filter((a) => !matchesUnload(a.id));
  }

  const loadedKeys: string[] = [];
  for (const item of desired) {
    if (existingSet.has(item.key)) continue;
    const chunk = generateInfiniteChunk(item.cx, item.cz);
    state.colliders.push(...chunk.colliders);
    state.resourceNodes.push(...chunk.resourceNodes);
    state.animals.push(...chunk.animals);
    loadedKeys.push(item.key);
  }

  state.activeChunkKeys = desired.map((d) => d.key);
  return { loadedKeys, unloadedKeys };
}

export function isPointInFlashlightBeam(
  px: number,
  pz: number,
  yaw: number,
  flashlightOn: boolean,
  battery: number,
  tx: number,
  tz: number,
): boolean {
  if (!flashlightOn || battery <= 0.5) return false;
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.hypot(dx, dz);
  if (dist > FLASHLIGHT_RANGE || dist < 0.05) return false;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const dot = (dx / dist) * fx + (dz / dist) * fz;
  return dot >= FLASHLIGHT_CONE_COS;
}

export function setToast(state: SimulationState, msg: string, sec = 3.2): void {
  state.statusToast = msg;
  state.statusToastTimer = sec;
}

export function addMaterial(state: SimulationState, materialId: string, amount = 1): void {
  state.inventory[materialId] = (state.inventory[materialId] ?? 0) + amount;
}

export function toggleCreativeMode(state: SimulationState, forceState?: boolean): boolean {
  const next = forceState ?? !state.creativeMode;
  state.creativeMode = next;
  state.player.creativeMode = next;

  if (next) {
    for (const mat of MATERIALS_CATALOG) {
      state.inventory[mat.id] = Math.max(999, state.inventory[mat.id] ?? 0);
    }
    // Unlock starter handcrafted recipes in craftedCounts so saves stay tiny;
    // Creative Mode already grants unlimited direct crafting/use/placement of all 50,000 recipes.
    for (const id of STARTER_RECIPE_IDS) {
      state.craftedCounts[id] = Math.max(99, state.craftedCounts[id] ?? 0);
    }
    const p = state.player;
    p.hp = p.maxHp;
    p.stamina = p.maxStamina;
    p.staminaExhausted = false;
    p.hunger = 100;
    p.thirst = 100;
    p.sanity = 100;
    p.energy = 100;
    p.battery = p.maxBattery;
    p.frostbite = 0;
    p.bloodPct = 100;
    p.heartBpm = 68;
    p.heartStopped = false;
    p.cardiacOverloadTimer = 0;
    p.downed = false;
    p.passedOutTimer = 0;
    p.passoutReason = null;
    p.bodyParts = createInitialBodyParts();
    for (const e of state.enemies) {
      e.hasAttackToken = false;
      e.beamExposure = 0;
      e.stateTimer = 0;
      e.state = e.kind === 'watcher' ? 'stalk' : e.kind === 'crawler' ? 'patrol' : 'orbit';
    }
    state.hazardRings.length = 0;
    state.staticIntensity = 0;
    setToast(
      state,
      `✨ CREATIVE MODE: ON — INVINCIBLE, ENEMIES IGNORE YOU & ALL ${(MATERIALS_CATALOG.length + RECIPES_CATALOG.length).toLocaleString()} ITEMS UNLOCKED!`,
    );
  } else {
    setToast(state, '🌲 SURVIVAL MODE RESTORED — MORTAL NEEDS & TRAUMA ACTIVE');
  }
  return next;
}

export function canCraftRecipe(state: SimulationState, recipeId: string): boolean {
  const rec = RECIPES_BY_ID.get(recipeId);
  if (!rec) return false;
  if (state.creativeMode) return true;
  for (const ing of rec.ingredients) {
    if ((state.inventory[ing.materialId] ?? 0) < ing.count) {
      return false;
    }
  }
  return true;
}

export function craftItem(
  state: SimulationState,
  recipeId: string,
): { ok: boolean; message: string; events: SimEvent[] } {
  const rec = RECIPES_BY_ID.get(recipeId);
  if (!rec) return { ok: false, message: 'Unknown recipe', events: [] };
  if (!canCraftRecipe(state, recipeId)) {
    return { ok: false, message: 'Missing required materials', events: [] };
  }

  if (!state.creativeMode) {
    for (const ing of rec.ingredients) {
      state.inventory[ing.materialId] = Math.max(0, (state.inventory[ing.materialId] ?? 0) - ing.count);
    }
  }

  const yieldCount = rec.craftYield ?? 1;
  state.craftedCounts[recipeId] = (state.craftedCounts[recipeId] ?? 0) + yieldCount;
  const events: SimEvent[] = [
    {
      type: 'craft_item',
      x: state.player.x,
      y: state.player.y + 1,
      z: state.player.z,
      label: rec.name,
    },
  ];

  if (rec.category === 'weapon' && rec.weaponDamage) {
    state.player.equippedWeaponId = rec.id;
    state.player.equippedWeaponDamage = rec.weaponDamage;
    state.player.equippedWeaponRange = rec.weaponRange ?? 3.2;
    setToast(state, `CRAFTED & EQUIPPED: ${rec.name.toUpperCase()}`);
  } else if (rec.placeableKind) {
    state.player.selectedBuildRecipeId = rec.id;
    state.player.buildMode = true;
    state.player.wireMode = false;
    setToast(
      state,
      `CRAFTED ${rec.name.toUpperCase()} — BUILD MODE ACTIVE (PC: [E]/Click | Mobile: [PLACE] · +/- FLOOR: [Z]/[X])`,
    );
  } else if (rec.isWireTool) {
    state.player.wireMode = true;
    state.player.buildMode = false;
    setToast(
      state,
      `🔌 CRAFTED +${yieldCount} WIRE! WALK TO A LIGHT OR GENERATOR & PRESS [E] | [USE] TO CONNECT!`,
    );
  } else if (rec.id === 'rec_chrome_keyboard') {
    setToast(state, '⌨️ CRAFTED KEYBOARD — CHROME TYPING UNLOCKED AT COMPUTER TERMINAL!');
  } else if (rec.id === 'rec_chrome_mouse') {
    setToast(state, '🖱️ CRAFTED MOUSE — CHROME CLICKING UNLOCKED AT COMPUTER TERMINAL!');
  } else {
    setToast(state, `CRAFTED: ${rec.name.toUpperCase()}`);
  }

  return { ok: true, message: `Crafted ${rec.name}`, events };
}

export function useOrEquipCraftedItem(
  state: SimulationState,
  recipeId: string,
): { ok: boolean; message: string } {
  const rec = RECIPES_BY_ID.get(recipeId);
  if (!rec) return { ok: false, message: 'Unknown item' };
  const owned = state.craftedCounts[recipeId] ?? 0;
  if (owned <= 0 && !state.creativeMode) return { ok: false, message: 'None crafted' };

  if (rec.medicalTool) {
    const res = useMedicalTool(state, rec.medicalTool, undefined, 'self', recipeId);
    if (res.ok) {
      const p = state.player;
      if (rec.healHp) p.hp = Math.min(p.maxHp, p.hp + Math.min(rec.healHp, 2));
      if (rec.restoreThirst) p.thirst = Math.min(100, p.thirst + rec.restoreThirst);
      if (rec.restoreEnergy) p.energy = Math.min(100, p.energy + rec.restoreEnergy);
      if (rec.restoreSanity) p.sanity = Math.min(100, p.sanity + rec.restoreSanity);
    }
    return { ok: res.ok, message: res.message };
  }

  if (rec.isWireTool) {
    toggleWireMode(state, true);
    return { ok: true, message: 'Wire Mode active' };
  }

  if (rec.category === 'weapon' && rec.weaponDamage) {
    state.player.equippedWeaponId = rec.id;
    state.player.equippedWeaponDamage = rec.weaponDamage;
    state.player.equippedWeaponRange = rec.weaponRange ?? 3.2;
    state.player.buildMode = false;
    state.player.wireMode = false;
    setToast(state, `EQUIPPED: ${rec.name.toUpperCase()}`);
    return { ok: true, message: `Equipped ${rec.name}` };
  }

  if (rec.placeableKind) {
    state.player.selectedBuildRecipeId = rec.id;
    state.player.buildMode = true;
    state.player.wireMode = false;
    setToast(state, `BUILD PREVIEW: ${rec.name.toUpperCase()} (FLOOR +/-: [Z]/[X])`);
    return { ok: true, message: `Selected ${rec.name} for placement` };
  }

  if (!state.creativeMode) {
    state.craftedCounts[recipeId] = Math.max(0, owned - 1);
  }
  const p = state.player;
  if (rec.healHp) p.hp = Math.min(p.maxHp, p.hp + rec.healHp);
  if (rec.restoreHunger) p.hunger = Math.min(100, p.hunger + rec.restoreHunger);
  if (rec.restoreThirst) p.thirst = Math.min(100, p.thirst + rec.restoreThirst);
  if (rec.restoreEnergy) p.energy = Math.min(100, p.energy + rec.restoreEnergy);
  if (rec.restoreSanity) p.sanity = Math.min(100, p.sanity + rec.restoreSanity);
  if (rec.batteryBoost) p.battery = Math.min(p.maxBattery, p.battery + rec.batteryBoost);
  if (rec.speedBoostSec) p.speedBoostTimer = Math.max(p.speedBoostTimer, rec.speedBoostSec);
  setToast(state, `USED: ${rec.name.toUpperCase()}`);
  return { ok: true, message: `Used ${rec.name}` };
}

// --- 9 Medical Tools with IRL Self-Use vs Teammate Rules ---
export function useMedicalTool(
  state: SimulationState,
  toolId: MedicalToolId,
  partId?: BodyPartId,
  targetRemoteId = 'self',
  sourceRecipeId?: string,
): {
  ok: boolean;
  message: string;
  events: SimEvent[];
  forwardedAction?: { toolId: MedicalToolId; targetId: string; partId?: BodyPartId };
} {
  const recipeId = sourceRecipeId ?? `rec_med_${toolId}`;
  const owned = state.craftedCounts[recipeId] ?? 0;
  if (owned <= 0 && !state.creativeMode) {
    const msg = `NEED ${toolId.replace('_', ' ').toUpperCase()} — CRAFT IN WORKBENCH (PC: [C] | Mobile: [CRAFT])`;
    setToast(state, msg);
    return { ok: false, message: msg, events: [] };
  }

  const p = state.player;
  const events: SimEvent[] = [];
  const isSelf = !targetRemoteId || targetRemoteId === 'self' || targetRemoteId === state.localPlayerId;

  // Ranged Heal Dart can be fired in world even in solo!
  if (toolId === 'heal_dart') {
    if (isSelf && state.remotePlayers.length === 0) {
      // Allow firing forward for testing/hunting teammates, or warn if intended on self
      const fx = -Math.sin(p.yaw) * Math.cos(p.pitch);
      const fy = Math.sin(p.pitch);
      const fz = -Math.cos(p.yaw) * Math.cos(p.pitch);
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      state.darts.push({
        id: `dart-${Date.now().toString(36)}-${state.darts.length}`,
        x: p.x - Math.sin(p.yaw) * 0.6,
        y: p.y + 1.35,
        z: p.z - Math.cos(p.yaw) * 0.6,
        vx: fx * 26,
        vy: fy * 26 + 1.1,
        vz: fz * 26,
        life: 1.8,
        senderId: state.localPlayerId,
      });
      events.push({ type: 'heal_dart_fire', x: p.x, y: p.y + 1.3, z: p.z });
      setToast(state, '💉 FIRED HEAL DART (FOR TEAMMATES — CANNOT SHOOT YOURSELF IRL)');
      return { ok: true, message: 'Fired Heal Dart forward', events };
    }
    if (isSelf) {
      const msg = 'HEAL DART IS FOR RANGED TEAMMATE HEALING (NOT SELF IRL)';
      setToast(state, msg);
      return { ok: false, message: msg, events: [] };
    }
    // Fire dart towards selected teammate or forward
    const fx = -Math.sin(p.yaw) * Math.cos(p.pitch);
    const fy = Math.sin(p.pitch);
    const fz = -Math.cos(p.yaw) * Math.cos(p.pitch);
    if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
    state.darts.push({
      id: `dart-${Date.now().toString(36)}-${state.darts.length}`,
      x: p.x - Math.sin(p.yaw) * 0.6,
      y: p.y + 1.35,
      z: p.z - Math.cos(p.yaw) * 0.6,
      vx: fx * 26,
      vy: fy * 26 + 1.1,
      vz: fz * 26,
      life: 1.8,
      senderId: state.localPlayerId,
    });
    events.push({ type: 'heal_dart_fire', x: p.x, y: p.y + 1.3, z: p.z });
    setToast(state, '💉 FIRED RANGED HEAL DART!');
    return {
      ok: true,
      message: 'Fired Heal Dart at teammate',
      events,
      forwardedAction: { toolId, targetId: targetRemoteId, partId },
    };
  }

  // Enforce IRL Self-Use Restrictions
  if (isSelf) {
    if (toolId === 'defibrillator') {
      const msg = '⚡ CANNOT USE DEFIBRILLATOR ON YOURSELF IRL (TEAMMATE REVIVE ONLY)';
      setToast(state, msg);
      return { ok: false, message: msg, events: [] };
    }
    if (toolId === 'adrenaline') {
      const msg = '💉 ADRENALINE REVIVAL REQUIRES A TEAMMATE WHEN KNOCKED OUT (CO-OP ONLY)';
      setToast(state, msg);
      return { ok: false, message: msg, events: [] };
    }
    if (toolId === 'stitch_kit') {
      const msg = '🧵 STITCH KIT REQUIRES ANOTHER PLAYER CLOSE BY TO REATTACH TORN PARTS IRL';
      setToast(state, msg);
      return { ok: false, message: msg, events: [] };
    }

    // Apply self-usable medical tools!
    if (toolId === 'bandage') {
      const chosen =
        (partId && p.bodyParts[partId]?.bleeding ? p.bodyParts[partId] : null) ??
        Object.values(p.bodyParts).find((bp) => bp.bleeding) ??
        (partId ? p.bodyParts[partId] : null);
      if (!chosen || (!chosen.bleeding && chosen.hp >= 95)) {
        const msg = 'NO ACTIVE BLEEDING TO BANDAGE';
        setToast(state, msg);
        return { ok: false, message: msg, events: [] };
      }
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      chosen.bleeding = false;
      chosen.hp = Math.min(100, chosen.hp + 15);
      repairAnatomyForMedicalTool(p.anatomy, 'bandage', chosen.id);
      events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: 'Bandage' });
      setToast(state, `🩹 BANDAGED ${chosen.label.toUpperCase()} — BLEEDING STOPPED`);
      return { ok: true, message: `Bandaged ${chosen.label}`, events };
    }

    if (toolId === 'splint') {
      const limbs: BodyPartId[] = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'];
      const chosen =
        partId && limbs.includes(partId) && p.bodyParts[partId].broken
          ? p.bodyParts[partId]
          : limbs.map((id) => p.bodyParts[id]).find((bp) => bp.broken);
      if (!chosen) {
        const msg = 'NO BROKEN ARM OR LEG TO SPLINT';
        setToast(state, msg);
        return { ok: false, message: msg, events: [] };
      }
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      chosen.broken = false;
      chosen.hp = Math.min(100, chosen.hp + 20);
      repairAnatomyForMedicalTool(p.anatomy, 'splint', chosen.id);
      events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: 'Splint' });
      setToast(state, `🦴 SPLINTED ${chosen.label.toUpperCase()} — BONE STABILIZED`);
      return { ok: true, message: `Splinted ${chosen.label}`, events };
    }

    if (toolId === 'blood_bag') {
      if (p.bloodPct >= 99) {
        const msg = 'BLOOD VOLUME ALREADY AT 100%';
        setToast(state, msg);
        return { ok: false, message: msg, events: [] };
      }
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      p.bloodPct = Math.min(100, p.bloodPct + 38);
      repairAnatomyForMedicalTool(p.anatomy, 'blood_bag');
      events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: 'Blood Bag' });
      setToast(state, `🩸 TRANSFUSED BLOOD BAG — BLOOD NOW ${Math.round(p.bloodPct)}%`);
      return { ok: true, message: `Blood restored to ${Math.round(p.bloodPct)}%`, events };
    }

    if (toolId === 'medkit') {
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      p.hp = Math.min(p.maxHp, p.hp + 2);
      p.bloodPct = Math.min(100, p.bloodPct + 22);
      for (const bp of Object.values(p.bodyParts)) {
        if (!bp.torn) {
          bp.bleeding = false;
          bp.hp = Math.min(100, bp.hp + 28);
        }
      }
      repairAnatomyForMedicalTool(p.anatomy, 'medkit');
      events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: 'Medkit' });
      setToast(state, '🧰 MEDKIT APPLIED — +2 HP, +22% BLOOD, BLEEDS SEALED');
      return { ok: true, message: 'Medkit applied', events };
    }

    if (toolId === 'prosthetic_leg') {
      if (p.bloodPct < 50) {
        const msg = 'NEED >= 50% BLOOD BEFORE ATTACHING PROSTHETIC LEG (USE BLOOD BAG FIRST)';
        setToast(state, msg);
        return { ok: false, message: msg, events: [] };
      }
      const legs: BodyPartId[] = ['leftLeg', 'rightLeg'];
      const chosen =
        partId && legs.includes(partId) && p.bodyParts[partId].torn
          ? p.bodyParts[partId]
          : legs.map((id) => p.bodyParts[id]).find((bp) => bp.torn);
      if (!chosen) {
        const msg = 'NO MISSING/TORN LEG TO REPLACE WITH PROSTHETIC';
        setToast(state, msg);
        return { ok: false, message: msg, events: [] };
      }
      if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
      chosen.torn = false;
      chosen.broken = false;
      chosen.bleeding = false;
      chosen.prosthetic = true;
      chosen.hp = 85;
      repairAnatomyForMedicalTool(p.anatomy, 'prosthetic_leg', chosen.id);
      events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: 'Prosthetic Leg' });
      setToast(state, `🦿 FITTED PROSTHETIC ON ${chosen.label.toUpperCase()} — MOBILITY RESTORED!`);
      return { ok: true, message: `Fitted prosthetic on ${chosen.label}`, events };
    }
  }

  // Co-op Target Remote Teammate
  const peer = state.remotePlayers.find((rp) => rp.id === targetRemoteId);
  if (!peer) {
    const msg = 'TEAMMATE NOT FOUND IN ROOM';
    setToast(state, msg);
    return { ok: false, message: msg, events: [] };
  }

  const dist = Math.hypot(peer.x - p.x, peer.z - p.z);
  if (dist > 3.5) {
    const msg = `MOVE CLOSER TO ${peer.name.toUpperCase()} (${dist.toFixed(1)}M / MAX 3.5M)`;
    setToast(state, msg);
    return { ok: false, message: msg, events: [] };
  }

  if (toolId === 'adrenaline' && peer.bloodPct < 45) {
    const msg = `GIVE ${peer.name.toUpperCase()} A BLOOD BAG FIRST (${Math.round(peer.bloodPct)}% < 45%)`;
    setToast(state, msg);
    return { ok: false, message: msg, events: [] };
  }
  if (toolId === 'prosthetic_leg' && peer.bloodPct < 50) {
    const msg = `TEAMMATE NEEDS >= 50% BLOOD BEFORE PROSTHETIC ATTACHMENT`;
    setToast(state, msg);
    return { ok: false, message: msg, events: [] };
  }

  if (!state.creativeMode) state.craftedCounts[recipeId] = Math.max(0, owned - 1);
  events.push({
    type: 'medical_use',
    x: peer.x,
    y: peer.y + 1,
    z: peer.z,
    label: toolId,
  });
  setToast(state, `🩺 USED ${toolId.replace('_', ' ').toUpperCase()} ON ${peer.name.toUpperCase()}`);
  return {
    ok: true,
    message: `Applied ${toolId} to ${peer.name}`,
    events,
    forwardedAction: { toolId, targetId: peer.id, partId },
  };
}

export function applyIncomingMedicalAction(
  state: SimulationState,
  toolId: MedicalToolId,
  fromName: string,
  partId?: BodyPartId,
): SimEvent[] {
  const p = state.player;
  const events: SimEvent[] = [];

  if (toolId === 'bandage') {
    const bp = (partId && p.bodyParts[partId]?.bleeding ? p.bodyParts[partId] : null) ??
      Object.values(p.bodyParts).find((b) => b.bleeding);
    if (bp) {
      bp.bleeding = false;
      bp.hp = Math.min(100, bp.hp + 15);
    }
    setToast(state, `🩹 ${fromName.toUpperCase()} BANDAGED YOUR WOUNDS`);
  } else if (toolId === 'splint') {
    const limbs: BodyPartId[] = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'];
    const bp =
      (partId && limbs.includes(partId) ? p.bodyParts[partId] : null) ??
      limbs.map((id) => p.bodyParts[id]).find((b) => b.broken);
    if (bp) {
      bp.broken = false;
      bp.hp = Math.min(100, bp.hp + 20);
    }
    setToast(state, `🦴 ${fromName.toUpperCase()} SPLINTED YOUR FRACTURE`);
  } else if (toolId === 'blood_bag') {
    p.bloodPct = Math.min(100, p.bloodPct + 42);
    setToast(state, `🩸 ${fromName.toUpperCase()} GAVE YOU A BLOOD BAG (${Math.round(p.bloodPct)}%)`);
  } else if (toolId === 'defibrillator') {
    p.heartStopped = false;
    p.heartBpm = 78;
    p.cardiacOverloadTimer = 0;
    p.downed = false;
    p.hp = Math.max(2, p.hp);
    p.bloodPct = Math.max(30, p.bloodPct);
    setToast(state, `⚡ ${fromName.toUpperCase()} RESTARTED YOUR HEART WITH DEFIBRILLATOR!`);
  } else if (toolId === 'heal_dart') {
    p.hp = Math.min(p.maxHp, p.hp + 2);
    p.bloodPct = Math.min(100, p.bloodPct + 18);
    setToast(state, `💉 HIT BY ${fromName.toUpperCase()}'S HEAL DART (+2 HP, +18% BLOOD)`);
  } else if (toolId === 'adrenaline') {
    if (p.bloodPct >= 45) {
      p.passedOutTimer = 0;
      p.downed = false;
      p.energy = Math.max(65, p.energy);
      p.hp = Math.max(2, p.hp);
      p.heartBpm = 112;
      setToast(state, `💉 ${fromName.toUpperCase()} REVIVED YOU WITH ADRENALINE!`);
    }
  } else if (toolId === 'medkit') {
    p.hp = Math.min(p.maxHp, p.hp + 3);
    p.bloodPct = Math.min(100, p.bloodPct + 25);
    p.downed = false;
    for (const bp of Object.values(p.bodyParts)) {
      if (!bp.torn) {
        bp.bleeding = false;
        bp.hp = Math.min(100, bp.hp + 30);
      }
    }
    setToast(state, `🧰 ${fromName.toUpperCase()} TREATED YOU WITH A MEDKIT!`);
  } else if (toolId === 'stitch_kit') {
    const bp =
      (partId && p.bodyParts[partId]?.torn ? p.bodyParts[partId] : null) ??
      Object.values(p.bodyParts).find((b) => b.torn);
    if (bp) {
      bp.torn = false;
      bp.bleeding = false;
      bp.broken = false;
      bp.hp = 68;
    }
    setToast(state, `🧵 ${fromName.toUpperCase()} STITCHED YOUR TORN BODY PART BACK!`);
  } else if (toolId === 'prosthetic_leg') {
    if (p.bloodPct >= 50) {
      const legs: BodyPartId[] = ['leftLeg', 'rightLeg'];
      const bp =
        (partId && legs.includes(partId) && p.bodyParts[partId].torn ? p.bodyParts[partId] : null) ??
        legs.map((id) => p.bodyParts[id]).find((b) => b.torn);
      if (bp) {
        bp.torn = false;
        bp.broken = false;
        bp.bleeding = false;
        bp.prosthetic = true;
        bp.hp = 85;
      }
      setToast(state, `🦿 ${fromName.toUpperCase()} ATTACHED YOUR PROSTHETIC LEG!`);
    }
  }

  repairAnatomyForMedicalTool(p.anatomy, toolId, partId);
  events.push({ type: 'medical_use', x: p.x, y: p.y + 1, z: p.z, label: toolId });
  return events;
}

export function serializeLocalToRemoteState(state: SimulationState): RemotePlayerState {
  const p = state.player;
  return {
    id: state.localPlayerId,
    name: state.localPlayerName,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.facingYaw,
    hp: p.hp,
    maxHp: p.maxHp,
    bloodPct: p.bloodPct,
    heartBpm: p.heartBpm,
    heartStopped: p.heartStopped,
    downed: p.downed,
    passedOut: p.passedOutTimer > 0,
    walkDistance: p.walkDistance,
    isMoving: p.isMoving,
    isSprinting: p.isSprinting,
    flashlightOn: p.flashlightOn,
    bodyParts: {
      head: { ...p.bodyParts.head },
      torso: { ...p.bodyParts.torso },
      leftArm: { ...p.bodyParts.leftArm },
      rightArm: { ...p.bodyParts.rightArm },
      leftLeg: { ...p.bodyParts.leftLeg },
      rightLeg: { ...p.bodyParts.rightLeg },
    },
    lastSeen: Date.now(),
  };
}

export function getBuildPreviewPose(state: SimulationState): {
  x: number;
  y: number;
  z: number;
  yaw: number;
  valid: boolean;
  nearRiver: boolean;
  story: number;
} {
  const p = state.player;
  const distAhead = 2.6;
  const x = p.x - Math.sin(p.yaw) * distAhead;
  const z = p.z - Math.cos(p.yaw) * distAhead;
  const baseGround = groundHeightAt(x, z);
  const story = getTargetBuildStory(state);
  const rec = p.selectedBuildRecipeId ? RECIPES_BY_ID.get(p.selectedBuildRecipeId) : null;

  // Story >= 1 Floor decks sit at story*FLOOR_HEIGHT - 0.26 so top walkable surface matches stair tops exactly!
  const y =
    rec?.placeableKind === 'floor' && story >= 1
      ? baseGround + story * FLOOR_HEIGHT - 0.26
      : baseGround + story * FLOOR_HEIGHT;
  const nearRiver = isNearRiver(x, z, 9.5);

  let valid = true;
  if (story === 0) {
    if (rec?.placeableKind === 'fountain') {
      valid = distToRiver(x, z) >= 2.2;
    } else if (rec?.placeableKind === 'wall') {
      valid = distToRiver(x, z) >= 1.8;
    }
  }

  return { x, y, z, yaw: p.yaw, valid, nearRiver, story };
}

export function placeStructure(
  state: SimulationState,
  overrideRecipeId?: string,
): { ok: boolean; structure?: BuiltStructure; message: string; events: SimEvent[] } {
  const recId = overrideRecipeId ?? state.player.selectedBuildRecipeId;
  if (!recId) return { ok: false, message: 'No build item selected', events: [] };
  const rec = RECIPES_BY_ID.get(recId);
  if (!rec || !rec.placeableKind) return { ok: false, message: 'Item is not placeable', events: [] };
  const count = state.craftedCounts[recId] ?? 0;
  if (count <= 0 && !state.creativeMode) return { ok: false, message: 'Craft this structure first', events: [] };

  const pose = getBuildPreviewPose(state);
  if (!pose.valid) {
    setToast(state, 'CANNOT BUILD INSIDE DEEP WATER');
    return { ok: false, message: 'Invalid placement location', events: [] };
  }

  // Purifier near existing unpurified Fountain attaches directly to it
  if (rec.isPurifier || rec.placeableKind === 'purifier') {
    let targetFountain: BuiltStructure | null = null;
    let bestD = 4.5;
    for (const st of state.structures) {
      if (st.kind === 'fountain' && !st.purified) {
        const d = Math.hypot(st.x - state.player.x, st.z - state.player.z);
        if (d < bestD) {
          bestD = d;
          targetFountain = st;
        }
      }
    }
    if (targetFountain) {
      if (!state.creativeMode) state.craftedCounts[recId] = Math.max(0, count - 1);
      targetFountain.purified = true;
      if ((state.craftedCounts[recId] ?? 0) === 0 && !state.creativeMode) state.player.buildMode = false;
      setToast(state, 'PURIFIER ATTACHED — FOUNTAIN WATER IS NOW CLEAN & SAFE!');
      return {
        ok: true,
        structure: targetFountain,
        message: 'Purifier attached to fountain',
        events: [{ type: 'purifier_attached', x: targetFountain.x, y: targetFountain.y + 1, z: targetFountain.z }],
      };
    }
  }

  if (!state.creativeMode) {
    state.craftedCounts[recId] = Math.max(0, count - 1);
  }
  const kind = rec.placeableKind;
  const radius =
    kind === 'wall'
      ? 1.35
      : kind === 'fountain'
        ? 1.15
        : kind === 'chest'
          ? 0.72
          : kind === 'computer'
            ? 0.9
            : kind === 'generator'
              ? 0.72
              : kind === 'pillar'
                ? 0.28
                : 0.45;
  const stId = `struct-${Date.now().toString(36)}-${state.structures.length}`;
  const connected = kind === 'fountain' ? isNearRiver(pose.x, pose.z, 9.5) : false;

  let purified = false;
  if (kind === 'fountain') {
    for (const existing of state.structures) {
      if (existing.kind === 'purifier' && Math.hypot(existing.x - pose.x, existing.z - pose.z) < 4.5) {
        purified = true;
        break;
      }
    }
  } else if (kind === 'purifier') {
    for (const existing of state.structures) {
      if (existing.kind === 'fountain' && Math.hypot(existing.x - pose.x, existing.z - pose.z) < 4.5) {
        existing.purified = true;
      }
    }
  }

  const built: BuiltStructure = {
    id: stId,
    recipeId: rec.id,
    name: rec.name,
    kind,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    yaw: pose.yaw,
    radius,
    tier: rec.tier,
    connectedToRiver: connected,
    purified,
    hp: 100 * rec.tier,
    maxHp: 100 * rec.tier,
    chestItems: {},
    powered: kind === 'generator' ? true : false,
    ownerId: state.localPlayerId,
  };

  state.structures.push(built);

  // Elevation-aware blocking colliders (floors, stairs & lights are walkable/non-blocking)
  if (
    kind === 'wall' ||
    kind === 'pillar' ||
    kind === 'chest' ||
    kind === 'fountain' ||
    kind === 'computer' ||
    kind === 'generator'
  ) {
    const colHeight =
      kind === 'pillar' ? FLOOR_HEIGHT : kind === 'wall' ? 2.75 : kind === 'generator' ? 1.45 : 1.6;
    state.colliders.push({
      id: `col-${stId}`,
      x: built.x,
      z: built.z,
      radius: built.radius,
      kind: 'structure',
      y: built.y,
      height: colHeight,
    });
  }

  if (
    kind === 'computer' ||
    kind === 'chest' ||
    kind === 'fountain' ||
    ((state.craftedCounts[recId] ?? 0) === 0 && !state.creativeMode)
  ) {
    state.player.buildMode = false;
  }

  if (kind === 'computer') {
    setToast(state, '💻 CHROME TERMINAL BUILT — PC: [E] | Mobile: [USE] TO OPEN!');
  } else if (kind === 'generator') {
    setToast(state, '⚡ GENERATOR BUILT (ON)! WIRE LIGHTS TO IT WITH POWER WIRE ([G] / [E])!');
  } else if (kind === 'light') {
    setToast(state, '💡 LIGHT PLACED! USE COPPER WIRE ([E] / [G]) TO CONNECT IT TO A GENERATOR!');
  } else if (kind === 'stairs') {
    setToast(state, `🪜 STAIRS BUILT AT FLOOR ${pose.story + 1} — WALK UP TO REACH FLOOR ${pose.story + 2}!`);
  } else if (kind === 'floor') {
    setToast(state, `🪵 FLOOR DECK BUILT AT FLOOR ${pose.story + 1}!`);
  } else if (kind === 'fountain') {
    setToast(
      state,
      connected
        ? purified
          ? 'RIVER FOUNTAIN PLACED (PURIFIED)'
          : 'RIVER FOUNTAIN CONNECTED — ATTACH A PURIFIER BEFORE DRINKING!'
        : 'FOUNTAIN PLACED DRY — BUILD WITHIN 9.5M OF RIVER TO CONNECT!',
    );
  } else {
    setToast(state, `BUILT ${rec.name.toUpperCase()}`);
  }

  return {
    ok: true,
    structure: built,
    message: `Built ${rec.name}`,
    events: [{ type: 'place_structure', x: built.x, y: built.y + 0.5, z: built.z, label: rec.name }],
  };
}

export function transferChestItem(
  state: SimulationState,
  chestId: string,
  itemKey: string,
  direction: 'deposit' | 'withdraw',
  amount = 1,
): boolean {
  const chest = state.structures.find((s) => s.id === chestId && s.kind === 'chest');
  if (!chest) return false;
  const isRecipe = itemKey.startsWith('rec_');
  const playerMap = isRecipe ? state.craftedCounts : state.inventory;

  if (direction === 'deposit') {
    const have = playerMap[itemKey] ?? 0;
    const qty = Math.min(amount, have);
    if (qty <= 0) return false;
    playerMap[itemKey] = have - qty;
    chest.chestItems[itemKey] = (chest.chestItems[itemKey] ?? 0) + qty;
    return true;
  } else {
    const inChest = chest.chestItems[itemKey] ?? 0;
    const qty = Math.min(amount, inChest);
    if (qty <= 0) return false;
    chest.chestItems[itemKey] = inChest - qty;
    if (chest.chestItems[itemKey] <= 0) delete chest.chestItems[itemKey];
    playerMap[itemKey] = (playerMap[itemKey] ?? 0) + qty;
    return true;
  }
}

export function attackOrHunt(state: SimulationState): SimEvent[] {
  const events: SimEvent[] = [];
  const p = state.player;
  if (p.passedOutTimer > 0 || p.downed || p.attackCooldown > 0 || state.phase !== 'playing') return events;

  const armPenalty = (p.bodyParts.rightArm.broken || p.bodyParts.rightArm.torn ? 0.25 : 0) +
    (p.bodyParts.leftArm.broken ? 0.12 : 0);
  p.attackCooldown = 0.42 + armPenalty;
  p.attackSwingTimer = 0.24;
  if (!state.creativeMode) p.energy = Math.max(0, p.energy - 1.1);
  const range = p.equippedWeaponRange;
  const dmg = state.creativeMode ? Math.max(5, p.equippedWeaponDamage) : p.equippedWeaponDamage;
  const fx = -Math.sin(p.yaw);
  const fz = -Math.cos(p.yaw);

  events.push({ type: 'hunter_swing', x: p.x, y: p.y + 1, z: p.z });

  let hitAnyAnimal = false;
  for (const a of state.animals) {
    if (!a.alive) continue;
    const dx = a.x - p.x;
    const dz = a.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > range + 0.6) continue;
    const dot = d > 0.05 ? (dx / d) * fx + (dz / d) * fz : 1;
    if (dot < 0.15 && d > 1.35) continue;

    a.hp -= dmg;
    a.hitFlashTimer = 0.2;
    a.fleeTimer = 5.5;
    hitAnyAnimal = true;

    if (a.hp <= 0) {
      a.alive = false;
      a.respawnTimer = 45;
      if (a.kind === 'bunny') state.bunniesKilled++;
      const baseIdx = a.kind === 'bunny' ? 0 : a.kind === 'fox' ? 3 : 6;
      addMaterial(state, MATERIALS_BY_CATEGORY.animal[baseIdx].id, a.kind === 'stag' ? 3 : 2);
      addMaterial(state, MATERIALS_BY_CATEGORY.animal[baseIdx + 1].id, 1);
      addMaterial(state, MATERIALS_BY_CATEGORY.animal[baseIdx + 2].id, 1);
      addMaterial(state, MATERIALS_BY_CATEGORY.wood[0].id, 1);
      setToast(state, `HUNTED ${a.name.toUpperCase()} — +PELT, BONE & MEAT MATERIALS!`);
      events.push({ type: 'animal_kill', x: a.x, y: a.y + 0.4, z: a.z, label: a.name });
    } else {
      events.push({ type: 'animal_hit', x: a.x, y: a.y + 0.4, z: a.z });
    }
    break;
  }

  if (!hitAnyAnimal && (p.equippedWeaponId || state.creativeMode)) {
    for (const e of state.enemies) {
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d <= range + 0.5) {
        e.hitFlashTimer = 0.25;
        e.attackCooldown = Math.max(e.attackCooldown, 3.2);
        e.hasAttackToken = false;
        e.state = 'recover';
        e.stateTimer = 1.6;
        const knock = resolveCircleCollisions(
          e.x + (dx / (d || 1)) * 3.5,
          e.z + (dz / (d || 1)) * 3.5,
          0.6,
          state.colliders,
        );
        e.x = knock.x;
        e.z = knock.z;
        events.push({ type: 'enemy_freeze', x: e.x, y: e.y + 1, z: e.z });
        setToast(state, `REPELLED ${e.name.toUpperCase()}!`);
        break;
      }
    }
  }

  return events;
}

export const WEATHER_SEQUENCE: WeatherKind[] = ['rain', 'thunderstorm', 'snow', 'summer', 'red_moon', 'clear'];

export function syncRedMoonEnemies(state: SimulationState, rng: () => number = Math.random): void {
  if (state.weather !== 'red_moon') {
    if (state.enemies.some((e) => e.id.startsWith('redmoon-'))) {
      state.enemies = state.enemies.filter((e) => !e.id.startsWith('redmoon-'));
    }
    return;
  }

  const desiredSpecs: Array<{ id: string; kind: EnemyState['kind']; name: string; angle: number }> = [
    { id: 'redmoon-watcher-1', kind: 'watcher', name: 'Crimson Guest_666', angle: 0.65 },
    { id: 'redmoon-crawler-1', kind: 'crawler', name: 'Blood Moon Hound', angle: 2.75 },
    { id: 'redmoon-wisp-1', kind: 'wisp', name: 'Scarlet Specter', angle: 4.85 },
  ];

  for (const spec of desiredSpecs) {
    if (state.enemies.some((e) => e.id === spec.id)) continue;
    const distFromPlayer = 26 + rng() * 10;
    let sx = state.player.x + Math.cos(spec.angle) * distFromPlayer;
    let sz = state.player.z + Math.sin(spec.angle) * distFromPlayer;
    if (isPointNearCampfireSafeZone(state, sx, sz)) {
      const len = Math.hypot(sx, sz) || 1;
      sx = (sx / len) * (CAMPFIRE_SAFE_RADIUS + 14);
      sz = (sz / len) * (CAMPFIRE_SAFE_RADIUS + 14);
    }
    state.enemies.push({
      id: spec.id,
      kind: spec.kind,
      name: spec.name,
      x: sx,
      y: groundHeightAt(sx, sz) + (spec.kind === 'wisp' ? 1.1 : 0),
      z: sz,
      yaw: 0,
      vx: 0,
      vz: 0,
      state: spec.kind === 'watcher' ? 'stalk' : 'patrol',
      stateTimer: 0,
      beamExposure: 0,
      attackCooldown: 1.5,
      patrolIndex: 0,
      orbitAngle: spec.angle,
      orbitDir: 1,
      lungeDirX: 0,
      lungeDirZ: 1,
      hasAttackToken: false,
      hitFlashTimer: 0,
    });
  }
}

export function cycleWeather(state: SimulationState, nextWeather?: WeatherKind): void {
  const idx = WEATHER_SEQUENCE.indexOf(state.weather);
  const next = nextWeather ?? WEATHER_SEQUENCE[(idx + 1) % WEATHER_SEQUENCE.length];
  state.weather = next;
  state.weatherTimer = next === 'clear' ? 0 : next === 'red_moon' ? 60 : 48;
  syncRedMoonEnemies(state);
  if (next === 'red_moon') {
    setToast(state, '🔴 RED MOON RISING (1/150) — ENEMIES 2X LETHAL & EXTRA MONSTERS HUNTING!');
  } else if (next === 'thunderstorm') {
    setToast(state, '⚡ RARE THUNDERSTORM (1/150 NIGHT EVENT) — SEEK SHELTER!');
  } else if (next === 'snow') {
    setToast(state, '❄️ RARE BLIZZARD (1/150 NIGHT EVENT) — STAY NEAR FIRE!');
  } else if (next === 'summer') {
    setToast(state, '☀️ RARE HEATWAVE (1/150 NIGHT EVENT) — 2X THIRST DRAIN!');
  } else if (next === 'rain') {
    setToast(state, '🌧️ RARE NIGHT RAINFALL (1/150 NIGHT EVENT)!');
  } else {
    setToast(state, '🌲 CLEAR NIGHT SKY');
  }
}

export function rollNightWeather(state: SimulationState, rng: () => number = Math.random): WeatherKind {
  if (rng() < NIGHT_WEATHER_CHANCE) {
    const activeTypes: WeatherKind[] = ['rain', 'thunderstorm', 'snow', 'summer', 'red_moon'];
    const picked = activeTypes[Math.floor(rng() * activeTypes.length) % activeTypes.length];
    cycleWeather(state, picked);
    return picked;
  }
  return state.weather;
}

const CRAWLER_PATROL_POINTS = [
  { x: 46, z: -26 },
  { x: 38, z: 32 },
  { x: -36, z: 28 },
  { x: -42, z: -34 },
  { x: 18, z: -50 },
];

function isPointNearCampfireSafeZone(state: SimulationState, x: number, z: number): boolean {
  if (Math.hypot(x, z) < CAMPFIRE_SAFE_RADIUS) return true;
  let poweredIds: Set<string> | null = null;
  for (const st of state.structures) {
    if (st.kind === 'campfire' || st.kind === 'torch') {
      if (Math.hypot(st.x - x, st.z - z) < CAMPFIRE_SAFE_RADIUS) return true;
    } else if (st.kind === 'light') {
      if (!poweredIds) poweredIds = computePoweredStructureIds(state);
      if (poweredIds.has(st.id) && Math.hypot(st.x - x, st.z - z) < CAMPFIRE_SAFE_RADIUS) {
        return true;
      }
    }
  }
  return false;
}

export function stepSimulation(
  state: SimulationState,
  input: InputState,
  rawDt: number,
  rng: () => number = Math.random,
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (state.phase === 'gameover') {
    if (state.player.anatomy.corpse.isCorpse) {
      const ambientTempC =
        state.weather === 'snow' ? 4 : state.weather === 'summer' ? 26 : state.weather === 'rain' || state.weather === 'thunderstorm' ? 9 : 12;
      stepCorpseDecomposition(state.player.anatomy, dt, ambientTempC);
    }
    return events;
  }
  if (state.phase !== 'playing') return events;

  state.trauma = Math.max(0, state.trauma - dt * 1.9);
  if (state.lastCollectedTimer > 0) {
    state.lastCollectedTimer = Math.max(0, state.lastCollectedTimer - dt);
    if (state.lastCollectedTimer === 0) state.lastCollectedTitle = null;
  }
  if (state.statusToastTimer > 0) {
    state.statusToastTimer = Math.max(0, state.statusToastTimer - dt);
    if (state.statusToastTimer === 0) state.statusToast = null;
  }

  for (const e of state.enemies) {
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
  }
  for (const a of state.animals) {
    if (a.hitFlashTimer > 0) a.hitFlashTimer = Math.max(0, a.hitFlashTimer - dt);
  }

  if (state.defeatDelayTimer > 0) {
    state.defeatDelayTimer = Math.max(0, state.defeatDelayTimer - dt);
    if (state.defeatDelayTimer === 0) {
      state.phase = 'gameover';
      state.outcome = 'defeat';
      state.bestPages = Math.max(state.bestPages, state.pagesCollected);
      const ambientTempC =
        state.weather === 'snow' ? 4 : state.weather === 'summer' ? 26 : state.weather === 'rain' || state.weather === 'thunderstorm' ? 9 : 12;
      activateCorpseState(state.player.anatomy, state.deathReason ?? 'CLINICAL DEATH', ambientTempC);
      events.push({ type: 'defeat' });
    }
    return events;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  state.elapsedTime += dt;
  state.timeOfDay += dt / 10;
  if (state.timeOfDay >= 24) {
    state.timeOfDay -= 24;
    state.dayCount++;
    setToast(state, `DAY ${state.dayCount} BEGINS — KEEP FORAGING & EXPLORE THE WOODS!`);
  }
  const prevPhase = state.timePhase;
  state.timePhase = getTimePhase(state.timeOfDay);
  if (prevPhase !== 'night' && state.timePhase === 'night') {
    const rolled = rollNightWeather(state, rng);
    if (rolled === 'red_moon') {
      events.push({ type: 'red_moon_rise', x: state.player.x, y: state.player.y + 6, z: state.player.z });
    }
  }
  syncRedMoonEnemies(state, rng);

  // Weather Duration & Lightning
  if (state.lightningFlash > 0) {
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);
  }
  if (state.weather !== 'clear') {
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      cycleWeather(state, 'clear');
    }
  }
  if (state.weather === 'thunderstorm' && state.lightningFlash === 0) {
    const phase = (state.elapsedTime * 0.115) % 1;
    if (phase < dt * 0.12) {
      state.lightningFlash = 1.0;
      state.trauma = Math.min(1, state.trauma + 0.32);
      if (!state.creativeMode) state.player.sanity = Math.max(0, state.player.sanity - 4);
      events.push({ type: 'thunder_strike', x: state.player.x, y: state.player.y + 4, z: state.player.z });
    }
  }

  const p = state.player;
  if (p.hurtCooldown > 0) p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
  if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  if (p.passoutCooldown > 0) p.passoutCooldown = Math.max(0, p.passoutCooldown - dt);
  if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  if (p.attackSwingTimer > 0) p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);

  // Sync dynamic outer infinite wilderness chunks near player
  syncInfiniteChunksInState(state);

  // Update flying Heal Darts
  updateDarts(state, dt, events);

  // Handle downed (multiplayer awaiting teammate revive) or passedOut state
  if (p.downed && !state.creativeMode) {
    p.isMoving = false;
    p.isSprinting = false;
    updateAnimals(state, dt, events);
    updateEnemies(state, dt, events);
    updateHazardRings(state, dt, events);
    return events;
  }

  if (p.passedOutTimer > 0 && !state.creativeMode) {
    p.passedOutTimer = Math.max(0, p.passedOutTimer - dt);
    p.isMoving = false;
    p.isSprinting = false;
    p.vy -= GRAVITY * dt;
    const gY = groundHeightAt(p.x, p.z);
    p.y = Math.max(gY, p.y + p.vy * dt);
    if (p.y <= gY) {
      p.y = gY;
      p.vy = 0;
      p.grounded = true;
    }
    if (p.passedOutTimer === 0) {
      const starvedBoth = p.hunger <= 2 && p.thirst <= 2;
      p.energy = Math.max(38, p.energy);
      p.hunger = Math.max(22, p.hunger);
      p.thirst = Math.max(22, p.thirst);
      p.sanity = Math.max(25, p.sanity);
      p.passoutReason = null;
      p.passoutCooldown = 5.5;
      if (starvedBoth) {
        applyPlayerDamage(state, 1, p.x, p.z, events);
      }
    }
    updateAnimals(state, dt, events);
    updateEnemies(state, dt, events);
    updateHazardRings(state, dt, events);
    return events;
  }

  if (input.turnLeft) p.yaw += 2.2 * dt;
  if (input.turnRight) p.yaw -= 2.2 * dt;

  if (input.flashlightJustPressed) {
    if (p.battery > 1 || p.flashlightOn || state.creativeMode) {
      p.flashlightOn = !p.flashlightOn;
      events.push({ type: 'flashlight_toggle', x: p.x, y: p.y, z: p.z });
    }
  }

  if (state.creativeMode) {
    p.battery = p.maxBattery;
    p.stamina = p.maxStamina;
    p.staminaExhausted = false;
    p.hunger = 100;
    p.thirst = 100;
    p.sanity = 100;
    p.energy = 100;
    p.hp = p.maxHp;
    p.bloodPct = 100;
    p.frostbite = 0;
    p.heartStopped = false;
    p.downed = false;
    p.cardiacOverloadTimer = 0;
  } else if (p.flashlightOn) {
    p.battery = Math.max(0, p.battery - dt * 1.45);
    if (p.battery === 0) {
      p.flashlightOn = false;
      events.push({ type: 'flashlight_toggle', x: p.x, y: p.y, z: p.z });
    }
  } else if (p.battery < 18) {
    p.battery = Math.min(18, p.battery + dt * 2.5);
  }

  let rawFwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.moveY ?? 0);
  let rawStrafe = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.moveX ?? 0);
  const rawMag = Math.hypot(rawFwd, rawStrafe);
  if (rawMag > 1) {
    rawFwd /= rawMag;
    rawStrafe /= rawMag;
  }

  const fwdX = -Math.sin(p.yaw);
  const fwdZ = -Math.cos(p.yaw);
  const rightX = Math.cos(p.yaw);
  const rightZ = -Math.sin(p.yaw);

  let moveX = fwdX * rawFwd + rightX * rawStrafe;
  let moveZ = fwdZ * rawFwd + rightZ * rawStrafe;

  const moveLen = Math.hypot(moveX, moveZ);
  p.isMoving = moveLen > 0.05;
  const moveThrottle = Math.min(1, moveLen);
  if (p.isMoving) {
    moveX /= moveLen;
    moveZ /= moveLen;
    const targetFacing = Math.atan2(-moveX, -moveZ);
    p.facingYaw = lerpAngle(p.facingYaw, targetFacing, Math.min(1, dt * 12));
  }

  const wantsSprint = input.sprint && p.isMoving && !p.staminaExhausted;
  p.isSprinting = wantsSprint && (p.stamina > 0 || state.creativeMode);
  if (!state.creativeMode) {
    if (p.isSprinting) {
      p.stamina = Math.max(0, p.stamina - dt * 24);
      if (p.stamina === 0) p.staminaExhausted = true;
    } else {
      const vitalityMult = p.hunger < 20 || p.thirst < 20 ? 0.55 : 1;
      const frameAnatomyMods = computeAnatomyModifiers(p.anatomy);
      const regenRate = (p.isMoving ? 11 : 19) * vitalityMult * frameAnatomyMods.staminaRegenMult;
      p.stamina = Math.min(p.maxStamina, p.stamina + dt * regenRate);
      if (p.staminaExhausted && p.stamina >= 25) {
        p.staminaExhausted = false;
      }
    }
  }

  // Heat & Electric Light Safety Check (Campfire, Built Torches, Powered Lights, Cabin Porch)
  let nearCampfireOrTorch = Math.hypot(p.x, p.z) < 5.0;
  if (!nearCampfireOrTorch) {
    let poweredIds: Set<string> | null = null;
    for (const st of state.structures) {
      if (st.kind === 'torch' || st.kind === 'campfire') {
        if (Math.hypot(st.x - p.x, st.z - p.z) < 5.5 && Math.abs(st.y - p.y) < 3.8) {
          nearCampfireOrTorch = true;
          break;
        }
      } else if (st.kind === 'light') {
        if (!poweredIds) poweredIds = computePoweredStructureIds(state);
        if (poweredIds.has(st.id) && Math.hypot(st.x - p.x, st.z - p.z) < 7.2 && Math.abs(st.y - p.y) < 4.0) {
          nearCampfireOrTorch = true;
          break;
        }
      }
    }
  }
  const nearCabinShelter = Math.hypot(p.x - 30, p.z + 22) < 5.2;
  p.nearHeatSource = nearCampfireOrTorch || nearCabinShelter;

  // Survival Needs + Frostbite + Heart BPM + Blood Loss
  if (!state.creativeMode) {
    if (state.weather === 'snow') {
      if (p.nearHeatSource) {
        p.frostbite = Math.max(0, p.frostbite - 14 * dt);
      } else {
        const prevFrost = p.frostbite;
        p.frostbite = Math.min(100, p.frostbite + 4.4 * dt);
        if (prevFrost < 75 && p.frostbite >= 75) {
          setToast(state, '❄️ SEVERE FROSTBITE! GET TO A CAMPFIRE OR CRAFT A TORCH!');
        }
        if (p.frostbite >= 99 && p.hurtCooldown <= 0) {
          applyPlayerDamage(state, 1, p.x, p.z, events);
          p.hurtCooldown = 5.0;
          p.frostbite = 88;
          events.push({ type: 'frostbite_damage', x: p.x, y: p.y + 1, z: p.z });
        }
      }
    } else {
      p.frostbite = Math.max(0, p.frostbite - (p.nearHeatSource ? 18 : 6) * dt);
    }

    const summerThirstMult = state.weather === 'summer' ? 2.15 : 1.0;
    const summerEnergyMult = state.weather === 'summer' ? 1.75 : 1.0;
    const rainStaminaMult = state.weather === 'rain' || state.weather === 'thunderstorm' ? 1.15 : 1.0;

    const hungerDrain = p.isSprinting ? 0.85 : p.isMoving ? 0.48 : 0.32;
    const thirstDrain = (p.isSprinting ? 1.18 : p.isMoving ? 0.65 : 0.44) * summerThirstMult * rainStaminaMult;
    p.hunger = Math.max(0, p.hunger - hungerDrain * dt);
    p.thirst = Math.max(0, p.thirst - thirstDrain * dt);

    if (nearCampfireOrTorch) {
      p.energy = Math.min(100, p.energy + 7.5 * dt);
      p.sanity = Math.min(100, p.sanity + 4.8 * dt);
    } else {
      const starvationPenalty = (p.hunger < 25 ? 0.5 : 0) + (p.thirst < 25 ? 0.65 : 0);
      if (p.isSprinting) {
        p.energy = Math.max(0, p.energy - (2.6 + starvationPenalty) * summerEnergyMult * dt);
      } else if (p.isMoving) {
        p.energy = Math.max(0, p.energy - (0.42 + starvationPenalty * 0.5) * summerEnergyMult * dt);
      } else {
        const idleRegen = p.hunger > 20 && p.thirst > 20 ? (state.weather === 'summer' ? 0.6 : 1.45) : -0.25;
        p.energy = Math.max(0, Math.min(100, p.energy + idleRegen * dt));
      }

      const nightMult = state.timePhase === 'night' ? 1.25 : state.timePhase === 'day' ? 0.45 : 0.9;
      const stormSanityPenalty = state.weather === 'thunderstorm' ? 0.55 : state.weather === 'snow' ? 0.3 : 0;
      const inPitchDark = !p.flashlightOn || p.battery <= 0.5;
      const darkDrain = (inPitchDark ? 1.4 : 0.15) * nightMult + stormSanityPenalty;
      const anatomyMods = computeAnatomyModifiers(p.anatomy);
      const threatDrain = state.staticIntensity * 4.5;
      p.sanity = Math.max(0, p.sanity - (darkDrain + threatDrain) * anatomyMods.sanityDrainMult * dt);
    }

    // Continuous physiological stress on internal anatomy sub-parts (sparse, mild rates)
    if (p.thirst < 30) {
      applySystemStress(p.anatomy, ['water', 'kidney', 'plasma', 'vasopressin'], -dt * 1.4, 'Dehydration', 6);
    }
    if (p.hunger < 30) {
      applySystemStress(p.anatomy, ['glucose', 'glycogen', 'stomach', 'atp'], -dt * 1.3, 'Starvation', 6);
    }
    if (p.bloodPct < 55) {
      applySystemStress(p.anatomy, ['erythrocyte', 'hemoglobin', 'iron', 'oxygen'], -dt * 1.8, 'Hypovolemia / Blood Loss', 6);
    }
    if (p.heartBpm >= 165) {
      applySystemStress(p.anatomy, ['heart', 'myocard', 'sa node', 'adrenaline'], -dt * 1.6, 'Cardiac Overload', 6);
    }
    if (p.frostbite >= 55) {
      applySystemStress(p.anatomy, ['skin', 'epiderm', 'capillar', 'hypothalam'], -dt * 1.5, 'Frostbite Exposure', 6);
    }
    if (p.sanity < 35 || state.weather === 'red_moon') {
      applySystemStress(p.anatomy, ['amygdala', 'cortisol', 'serotonin', 'consciousness', 'soul', 'vitality'], -dt * 1.1, 'Psychological Dread', 6);
    }

    // Active Bleeding & Torn Limb Blood Loss
    const parts = Object.values(p.bodyParts);
    const activeBleeds = parts.filter((bp) => bp.bleeding).length;
    const activeBreaks = parts.filter((bp) => bp.broken).length;
    const activeTorns = parts.filter((bp) => bp.torn).length;
    const liveAnatomyMods = computeAnatomyModifiers(p.anatomy);

    if (activeBleeds > 0 || activeTorns > 0) {
      const bloodLossRate = (activeBleeds * 1.65 + activeTorns * 2.45) * liveAnatomyMods.bleedRateMult;
      p.bloodPct = Math.max(0, p.bloodPct - bloodLossRate * dt);
      if (p.bloodPct <= 15) {
        if (state.remotePlayers.length > 0) {
          p.downed = true;
          p.hp = 0;
          setToast(state, '🩸 CRITICAL BLOOD LOSS — AWAITING TEAMMATE BLOOD BAG + ADRENALINE!');
        } else {
          p.hp = 0;
          state.deathReason = 'EXSANGUINATION — BLOOD DROPPED BELOW 15%';
          state.defeatDelayTimer = 0.65;
          state.bestPages = Math.max(state.bestPages, state.pagesCollected);
          activateCorpseState(p.anatomy, state.deathReason);
          events.push({ type: 'blood_loss_death', x: p.x, y: p.y, z: p.z });
          return events;
        }
      }
    } else if (p.bloodPct < 100 && p.hunger > 45 && p.thirst > 45) {
      p.bloodPct = Math.min(100, p.bloodPct + 0.18 * dt);
    }

    // Heart BPM Counter + Cardiac Arrest check (>= 200 BPM sustained 2.5s)
    const targetBpm = Math.min(
      225,
      Math.max(
        52,
        72 +
          (p.isSprinting ? 48 : p.isMoving ? 14 : 0) +
          state.staticIntensity * 62 +
          (100 - p.sanity) * 0.35 +
          activeBleeds * 16 +
          activeBreaks * 12 +
          activeTorns * 24 +
          (100 - p.bloodPct) * 0.55 +
          liveAnatomyMods.bpmBonus +
          (state.weather === 'thunderstorm' ? 14 : 0) -
          (p.nearHeatSource && !p.isSprinting ? 10 : 0),
      ),
    );
    const bpmRate = targetBpm > p.heartBpm ? 0.9 : 0.55;
    p.heartBpm += (targetBpm - p.heartBpm) * Math.min(1, dt * bpmRate);

    if (p.heartBpm >= 200) {
      p.cardiacOverloadTimer += dt;
      if (p.cardiacOverloadTimer >= 2.5) {
        p.heartStopped = true;
        p.heartBpm = 0;
        p.hp = 0;
        if (state.remotePlayers.length > 0) {
          p.downed = true;
          setToast(state, '💔 CARDIAC ARREST! AWAITING TEAMMATE DEFIBRILLATOR!');
        } else {
          state.deathReason = 'HEART ATTACK — FATAL CARDIAC ARREST (>200 BPM)';
          state.defeatDelayTimer = 0.65;
          state.bestPages = Math.max(state.bestPages, state.pagesCollected);
          activateCorpseState(p.anatomy, state.deathReason);
          events.push({ type: 'heart_attack', x: p.x, y: p.y, z: p.z });
          return events;
        }
      }
    } else {
      if (p.heartBpm >= 182 && p.cardiacOverloadTimer === 0) {
        setToast(state, '💓 DANGER: HEART BPM > 180! REST TO PREVENT HEART ATTACK!', 2.5);
      }
      p.cardiacOverloadTimer = Math.max(0, p.cardiacOverloadTimer - dt * 1.5);
    }
  } else {
    p.heartBpm += (68 - p.heartBpm) * Math.min(1, dt * 3);
  }

  // Limb Injury Mobility Modifiers (Prosthetic restores ~94% stride!)
  const legMods = computeAnatomyModifiers(p.anatomy);
  let legSpeedMult = legMods.legSpeedMult;
  for (const leg of [p.bodyParts.leftLeg, p.bodyParts.rightLeg]) {
    if (leg.torn && !leg.prosthetic) legSpeedMult *= 0.64;
    else if (leg.broken) legSpeedMult *= 0.8;
    else if (leg.prosthetic) legSpeedMult *= 0.95;
  }

  const frostSlow = p.frostbite >= 70 ? 0.76 : 1.0;
  const exhaustionSlow = (p.energy < 18 || p.hunger < 15 || p.thirst < 15 ? 0.78 : 1) * frostSlow;
  const creativeFast = state.creativeMode && p.isSprinting ? 1.45 : 1.0;
  const speedMult = (p.speedBoostTimer > 0 ? COLA_SPEED_MULTIPLIER : 1) * exhaustionSlow * legSpeedMult * creativeFast;
  const speed = (p.isSprinting ? SPRINT_SPEED : WALK_SPEED) * speedMult * moveThrottle;

  const prevStepBucket = Math.floor(p.walkDistance / 1.75);
  if (p.isMoving) {
    const stepX = p.x + moveX * speed * dt;
    const stepZ = p.z + moveZ * speed * dt;
    const resolved = resolveCircleCollisions(stepX, stepZ, PLAYER_RADIUS, state.colliders, p.y);
    const actualDist = Math.hypot(resolved.x - p.x, resolved.z - p.z);
    p.x = resolved.x;
    p.z = resolved.z;
    if (p.grounded) {
      p.walkDistance += actualDist;
      const nextStepBucket = Math.floor(p.walkDistance / 1.75);
      if (nextStepBucket > prevStepBucket) {
        events.push({ type: 'footstep', x: p.x, y: p.y, z: p.z });
      }
    }
  }

  // Smooth step-up onto stair treads and floor deck edges
  const wasGrounded = p.grounded;
  const preSurfaceY = getWalkableSurfaceY(state, p.x, p.z, p.y);
  if (wasGrounded && preSurfaceY > p.y && preSurfaceY - p.y <= 0.98) {
    p.y = preSurfaceY;
    p.vy = 0;
  }

  if (p.grounded) {
    p.coyoteTimer = COYOTE_TIME;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    const jumpPenalty = p.bodyParts.leftLeg.torn || p.bodyParts.rightLeg.torn ? 0.74 : 1.0;
    p.vy = JUMP_VELOCITY * jumpPenalty;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    if (!state.creativeMode) p.energy = Math.max(0, p.energy - 1.6);
    p.squashX = 0.85;
    p.squashY = 1.18;
    events.push({ type: 'jump', x: p.x, y: p.y, z: p.z });
  }

  if (!input.jumpHeld && p.vy > 2.0) {
    p.vy *= 0.65;
  }

  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;
  const groundY = getWalkableSurfaceY(state, p.x, p.z, p.y);

  if (p.y <= groundY || (wasGrounded && !input.jumpJustPressed && p.vy <= 0 && p.y - groundY <= 0.32)) {
    if (!wasGrounded && p.vy < -4.0) {
      p.squashX = 1.2;
      p.squashY = 0.8;
      events.push({ type: 'land', x: p.x, y: groundY, z: p.z });
    }
    p.y = groundY;
    p.vy = 0;
    p.grounded = true;
  } else {
    p.grounded = false;
  }

  const squashDamp = 1 - Math.exp(-14 * dt);
  p.squashX += (1 - p.squashX) * squashDamp;
  p.squashY += (1 - p.squashY) * squashDamp;

  // Build preview check
  if (p.buildMode && p.selectedBuildRecipeId) {
    const pose = getBuildPreviewPose(state);
    state.buildPreviewValid = pose.valid;
    state.buildPreviewNearRiver = pose.nearRiver;
    if (input.buildConfirmJustPressed) {
      events.push(...placeStructure(state).events);
    }
  } else {
    state.buildPreviewValid = false;
    state.buildPreviewNearRiver = false;
  }

  if (input.attackJustPressed && !p.buildMode) {
    events.push(...attackOrHunt(state));
  }

  // Pass-out check (skipped in Creative Mode)
  if (
    !state.creativeMode &&
    p.passoutCooldown <= 0 &&
    (p.energy <= 0.1 || (p.hunger <= 8 && p.thirst <= 8) || p.hunger <= 0.1 || p.thirst <= 0.1)
  ) {
    p.passedOutTimer = 2.8;
    p.passoutReason =
      p.energy <= 0.1
        ? 'PASSED OUT — EXHAUSTED (0 ENERGY)'
        : p.hunger <= 8 && p.thirst <= 8
          ? 'PASSED OUT — STARVATION & DEHYDRATION'
          : p.hunger <= 0.1
            ? 'PASSED OUT — SEVERE HUNGER'
            : 'PASSED OUT — SEVERE DEHYDRATION';
    state.passoutCount++;
    state.trauma = Math.min(1, state.trauma + 0.72);
    p.isMoving = false;
    p.isSprinting = false;
    events.push({ type: 'player_passout', x: p.x, y: p.y, z: p.z, label: p.passoutReason });
    return events;
  }

  // Interactive Prompts & World Actions ([E])
  state.activePrompt = null;
  let interactConsumed = false;

  if (p.buildMode && p.selectedBuildRecipeId) {
    const rec = RECIPES_BY_ID.get(p.selectedBuildRecipeId);
    state.activePrompt = rec
      ? `PC: [E]/Click | Mobile: [PLACE] · ${rec.name}${rec.placeableKind === 'fountain' ? (state.buildPreviewNearRiver ? ' (River Linked)' : ' (Move closer to River)') : ''}`
      : 'PC: [E]/Click | Mobile: [PLACE] · Place Structure';
    if (input.interactJustPressed) {
      events.push(...placeStructure(state).events);
      interactConsumed = true;
    }
  }

  // Built Structure Interactions (Generators, Lights + Wires, Chrome Computer, Chests, Water Fountains + Purifiers)
  if (!interactConsumed) {
    let bestStruct: BuiltStructure | null = null;
    let bestDist = 3.5;
    for (const st of state.structures) {
      if (st.kind === 'floor' || st.kind === 'stairs' || st.kind === 'pillar' || st.kind === 'trap' || st.kind === 'torch' || st.kind === 'campfire' || st.kind === 'wall') {
        continue;
      }
      const distXZ = Math.hypot(st.x - p.x, st.z - p.z);
      const distY = Math.abs(st.y - p.y);
      if (distXZ <= 3.45 && distY <= 3.1 && distXZ < bestDist) {
        bestDist = distXZ;
        bestStruct = st;
      }
    }

    if (bestStruct) {
      const st = bestStruct;
      const ownedWires = getOwnedWireCount(state);

      if (st.kind === 'generator') {
        const genOn = st.powered !== false;
        const load = getGeneratorLoad(state, st.id);
        if (state.wiringFromId) {
          if (state.wiringFromId === st.id) {
            state.activePrompt = `Wiring from ${st.name} · Walk to any Light & press PC: [E] | Mobile: [USE]`;
          } else {
            state.activePrompt = `PC: [E] | Mobile: [USE] · Connect Power Wire to ${st.name} (${load.poweredCount}/${load.maxLoads} Loads)`;
            if (input.interactJustPressed) {
              events.push(...connectPowerWire(state, state.wiringFromId, st.id).events);
              interactConsumed = true;
            }
          }
        } else if (p.wireMode) {
          state.activePrompt = `PC: [E] | Mobile: [USE] · Start Power Wire from ${st.name} (${ownedWires} Left)`;
          if (input.interactJustPressed) {
            state.wiringFromId = st.id;
            setToast(state, `🔌 WIRE STARTED AT ${st.name.toUpperCase()} — NOW CLICK [E]/[USE] ON A LIGHT!`);
            interactConsumed = true;
          }
        } else {
          state.activePrompt = `PC: [E] | Mobile: [USE] · ${st.name} [${genOn ? 'ON' : 'OFF'}] (${load.poweredCount}/${load.maxLoads}) · [G] Wire`;
          if (input.interactJustPressed) {
            st.powered = !genOn;
            setToast(
              state,
              st.powered
                ? `⚡ ${st.name.toUpperCase()} STARTED — WIRED LIGHTS ON!`
                : `🔇 ${st.name.toUpperCase()} STOPPED — WIRED LIGHTS OFF`,
            );
            events.push({ type: 'generator_toggle', x: st.x, y: st.y + 0.8, z: st.z });
            interactConsumed = true;
          }
        }
      } else if (st.kind === 'light') {
        const lit = isStructureLit(state, st.id);
        if (state.wiringFromId) {
          if (state.wiringFromId === st.id) {
            state.activePrompt = `Wiring from ${st.name} · Walk to a Generator (or Light) & press PC: [E] | Mobile: [USE]`;
          } else {
            state.activePrompt = `PC: [E] | Mobile: [USE] · Connect Power Wire to ${st.name}`;
            if (input.interactJustPressed) {
              events.push(...connectPowerWire(state, state.wiringFromId, st.id).events);
              interactConsumed = true;
            }
          }
        } else if (p.wireMode || (!lit && ownedWires > 0)) {
          state.activePrompt = `PC: [E] | Mobile: [USE] · Attach Wire to ${st.name} (${ownedWires} Wire${ownedWires === 1 ? '' : 's'})`;
          if (input.interactJustPressed) {
            if (ownedWires <= 0) {
              setToast(state, '🔌 CRAFT COPPER POWER WIRE IN WORKBENCH (PC: [C] | Mobile: [CRAFT])');
            } else {
              state.wiringFromId = st.id;
              state.player.wireMode = true;
              setToast(state, `🔌 WIRE ATTACHED TO ${st.name.toUpperCase()} — WALK TO GENERATOR & PRESS [E] / [USE]!`);
            }
            interactConsumed = true;
          }
        } else if (!lit) {
          state.activePrompt = `${st.name} (Unpowered — Craft Power Wire in [C] & Connect to Generator)`;
        } else {
          state.activePrompt = `💡 ${st.name} · POWERED ON (Press [G] to Daisy-Chain Wire)`;
        }
      } else if (st.kind === 'computer') {
        state.activePrompt = `PC: [E] | Mobile: [USE] · Open ${st.name} (Google Chrome)`;
        if (input.interactJustPressed) {
          state.activeComputerId = st.id;
          events.push({ type: 'open_computer', x: st.x, y: st.y + 1, z: st.z, label: st.id });
          interactConsumed = true;
        }
      } else if (st.kind === 'chest') {
        state.activePrompt = `PC: [E] | Mobile: [USE] · Open ${st.name}`;
        if (input.interactJustPressed) {
          state.activeChestId = st.id;
          interactConsumed = true;
        }
      } else if (st.kind === 'fountain') {
        if (!st.connectedToRiver) {
          state.activePrompt = `${st.name} Dry (Must be <= 9.5m from River)`;
        } else if (!st.purified) {
          const purifierRecipeId = Object.keys(state.craftedCounts).find(
            (id) => (state.craftedCounts[id] ?? 0) > 0 && RECIPES_BY_ID.get(id)?.isPurifier,
          );
          if (purifierRecipeId) {
            state.activePrompt = `PC: [E] | Mobile: [USE] · Attach Purifier to ${st.name}`;
            if (input.interactJustPressed) {
              if (!state.creativeMode) state.craftedCounts[purifierRecipeId]--;
              st.purified = true;
              setToast(state, 'PURIFIER INSTALLED — FOUNTAIN WATER CLEANSED!');
              events.push({ type: 'purifier_attached', x: st.x, y: st.y + 1, z: st.z });
              interactConsumed = true;
            }
          } else {
            state.activePrompt = `PC: [E] | Mobile: [USE] · Drink Unpurified Water (NO PURIFIER!)`;
            if (input.interactJustPressed) {
              p.thirst = Math.min(100, p.thirst + 18);
              p.sanity = Math.max(0, p.sanity - 10);
              applyPlayerDamage(state, 1, st.x, st.z, events);
              setToast(state, 'CONTAMINATED WATER DEALT 1 DMG! CRAFT A WATER PURIFIER!');
              events.push({ type: 'water_poison', x: st.x, y: st.y + 1, z: st.z });
              interactConsumed = true;
            }
          }
        } else {
          state.activePrompt = `PC: [E] | Mobile: [USE] · Drink Purified Fountain Water`;
          if (input.interactJustPressed) {
            p.thirst = Math.min(100, p.thirst + 68);
            p.energy = Math.min(100, p.energy + 18);
            p.sanity = Math.min(100, p.sanity + 12);
            setToast(state, 'DRANK PURIFIED WATER (+68 THIRST, +18 ENR, +12 SAN)');
            events.push({ type: 'water_purified', x: st.x, y: st.y + 1, z: st.z });
            interactConsumed = true;
          }
        }
      }
    }
  }

  // Stone Well & Campfire Prompts
  if (!interactConsumed && !state.activePrompt) {
    if (Math.hypot(p.x + 32, p.z - 24) < 3.8 && p.thirst < 96) {
      state.activePrompt = 'PC: [E] | Mobile: [USE] · Drink Fresh Well Water';
      if (input.interactJustPressed) {
        p.thirst = Math.min(100, p.thirst + 55);
        p.energy = Math.min(100, p.energy + 12);
        events.push({ type: 'pickup_water', x: -32, y: groundHeightAt(-32, 24) + 1.0, z: 24 });
        interactConsumed = true;
      }
    } else if (distToRiver(p.x, p.z) < 4.0) {
      state.activePrompt = 'PC: [E] | Mobile: [USE] · Drink Raw River Water (RISK DAMAGE!)';
      if (input.interactJustPressed) {
        p.thirst = Math.min(100, p.thirst + 16);
        applyPlayerDamage(state, 1, p.x, p.z, events);
        setToast(state, 'RAW RIVER WATER DEALT 1 DMG — BUILD FOUNTAIN + PURIFIER!');
        events.push({ type: 'water_poison', x: p.x, y: p.y + 0.5, z: p.z });
        interactConsumed = true;
      }
    } else if (nearCampfireOrTorch && (p.energy < 92 || p.sanity < 92)) {
      state.activePrompt = 'PC: [E] | Mobile: [USE] · Rest by Warm Light';
      if (input.interactJustPressed) {
        p.energy = Math.min(100, p.energy + 18);
        p.sanity = Math.min(100, p.sanity + 15);
        interactConsumed = true;
      }
    }
  }

  // Resource Node Gathering
  for (const node of state.resourceNodes) {
    if (node.remaining <= 0) {
      node.respawnTimer -= dt;
      if (node.respawnTimer <= 0) {
        node.remaining = node.maxRemaining;
      }
      continue;
    }
    const dist = Math.hypot(node.x - p.x, node.z - p.z);
    if (!state.activePrompt && dist < 2.8) {
      state.activePrompt = `PC: [E] | Mobile: [USE] · Gather ${node.name} (${node.remaining}/${node.maxRemaining})`;
    }
    if (!interactConsumed && dist < 2.8 && input.interactJustPressed) {
      node.remaining--;
      if (node.remaining === 0) node.respawnTimer = 35;

      const idxA = Math.floor(state.elapsedTime * 7 + node.remaining) % node.drops.length;
      const idxB = (idxA + 1) % node.drops.length;
      const matA = node.drops[idxA];
      const matB = node.drops[idxB];
      const rareMat = MATERIALS_CATALOG[Math.floor((state.elapsedTime * 31 + Math.abs(node.x) * 13) % MATERIALS_CATALOG.length) >>> 0];
      addMaterial(state, matA, 2);
      addMaterial(state, matB, 1);
      addMaterial(state, rareMat.id, 1);
      if (!state.creativeMode) p.energy = Math.max(0, p.energy - 0.8);
      setToast(state, `GATHERED +${rareMat.name.toUpperCase()} & CAMP MATERIALS!`);
      events.push({
        type: 'gather_material',
        x: node.x,
        y: groundHeightAt(node.x, node.z) + 0.6,
        z: node.z,
        label: rareMat.name,
      });
      interactConsumed = true;
    }
  }

  // Pages Collection
  for (const page of state.pages) {
    if (page.collected) continue;
    const dist = Math.hypot(page.x - p.x, page.z - p.z);
    if (dist < 2.8 && !state.activePrompt) {
      state.activePrompt = `PC: [E] | Mobile: [USE] (or Walk) · ${page.title}`;
    }
    if (dist < 1.8 || (!interactConsumed && dist < 3.1 && input.interactJustPressed)) {
      page.collected = true;
      state.pagesCollected++;
      p.sanity = Math.min(100, p.sanity + 15);
      state.lastCollectedTitle = page.title;
      state.lastCollectedTimer = 3.6;
      state.bestPages = Math.max(state.bestPages, state.pagesCollected);
      events.push({
        type: 'page_collect',
        x: page.x,
        y: groundHeightAt(page.x, page.z) + 1.2,
        z: page.z,
        label: page.title,
      });

      if (state.pagesCollected >= state.totalPages && !state.gateUnlocked) {
        state.gateUnlocked = true;
        events.push({
          type: 'gate_unlock',
          x: EXTRACTION_GATE.x,
          y: groundHeightAt(EXTRACTION_GATE.x, EXTRACTION_GATE.z),
          z: EXTRACTION_GATE.z,
        });
      }
    }
  }

  // Supply Pickups
  for (const pk of state.pickups) {
    if (pk.collected) {
      pk.respawnTimer -= dt;
      if (pk.respawnTimer <= 0) {
        pk.collected = false;
      }
      continue;
    }
    const dist = Math.hypot(pk.x - p.x, pk.z - p.z);
    if (dist < 1.85) {
      pk.collected = true;
      pk.respawnTimer = 42;
      if (pk.kind === 'battery') {
        p.battery = Math.min(p.maxBattery, p.battery + 45);
        addMaterial(state, MATERIALS_BY_CATEGORY.tech[3].id, 1);
        events.push({ type: 'pickup_battery', x: pk.x, y: groundHeightAt(pk.x, pk.z) + 0.6, z: pk.z });
      } else if (pk.kind === 'cola') {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        p.stamina = p.maxStamina;
        p.staminaExhausted = false;
        p.thirst = Math.min(100, p.thirst + 34);
        p.energy = Math.min(100, p.energy + 18);
        p.hunger = Math.min(100, p.hunger + 10);
        p.speedBoostTimer = 4.5;
        events.push({ type: 'pickup_cola', x: pk.x, y: groundHeightAt(pk.x, pk.z) + 0.6, z: pk.z });
      } else if (pk.kind === 'ration') {
        p.hunger = Math.min(100, p.hunger + 44);
        p.energy = Math.min(100, p.energy + 12);
        p.sanity = Math.min(100, p.sanity + 10);
        events.push({ type: 'pickup_ration', x: pk.x, y: groundHeightAt(pk.x, pk.z) + 0.6, z: pk.z });
      } else {
        p.thirst = Math.min(100, p.thirst + 48);
        p.energy = Math.min(100, p.energy + 16);
        events.push({ type: 'pickup_water', x: pk.x, y: groundHeightAt(pk.x, pk.z) + 0.6, z: pk.z });
      }
    }
  }

  // Extraction Gate Victory
  if (state.gateUnlocked) {
    const gateDist = Math.hypot(EXTRACTION_GATE.x - p.x, EXTRACTION_GATE.z - p.z);
    if (gateDist < EXTRACTION_GATE.radius) {
      state.phase = 'gameover';
      state.outcome = 'victory';
      state.bestPages = state.totalPages;
      if (state.bestTimeSeconds === null || state.elapsedTime < state.bestTimeSeconds) {
        state.bestTimeSeconds = state.elapsedTime;
      }
      events.push({ type: 'victory', x: p.x, y: p.y, z: p.z });
      return events;
    }
  }

  updateAnimals(state, dt, events);
  updateEnemies(state, dt, events);
  updateHazardRings(state, dt, events);

  let minEnemyDist = 999;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (d < minEnemyDist) minEnemyDist = d;
  }
  state.nearestThreatDist = minEnemyDist;
  state.staticIntensity = state.creativeMode
    ? 0
    : Math.max(0, Math.min(1, 1 - (minEnemyDist - 3) / 19));

  return events;
}

function updateDarts(state: SimulationState, dt: number, events: SimEvent[]): void {
  for (let i = state.darts.length - 1; i >= 0; i--) {
    const dart = state.darts[i];
    dart.life -= dt;
    dart.x += dart.vx * dt;
    dart.y += dart.vy * dt;
    dart.z += dart.vz * dt;
    dart.vy -= 4.2 * dt;

    // Hit remote teammate?
    let hit = false;
    for (const rp of state.remotePlayers) {
      if (Math.hypot(rp.x - dart.x, rp.z - dart.z) < 1.1 && Math.abs(rp.y + 1.0 - dart.y) < 1.5) {
        hit = true;
        events.push({ type: 'medical_use', x: rp.x, y: rp.y + 1, z: rp.z, label: 'heal_dart' });
        break;
      }
    }
    if (hit || dart.life <= 0 || dart.y <= groundHeightAt(dart.x, dart.z)) {
      state.darts.splice(i, 1);
    }
  }
}

function updateAnimals(state: SimulationState, dt: number, events: SimEvent[]): void {
  const p = state.player;
  for (const a of state.animals) {
    if (!a.alive) {
      a.respawnTimer -= dt;
      if (a.respawnTimer <= 0) {
        a.alive = true;
        a.hp = a.maxHp;
        a.x = a.homeX;
        a.z = a.homeZ;
        a.y = groundHeightAt(a.x, a.z);
        a.fleeTimer = 0;
      }
      continue;
    }

    const dx = a.x - p.x;
    const dz = a.z - p.z;
    const dist = Math.hypot(dx, dz);

    for (const st of state.structures) {
      if (st.kind === 'trap' && !st.triggered && Math.hypot(st.x - a.x, st.z - a.z) < 1.15) {
        st.triggered = true;
        a.alive = false;
        a.respawnTimer = 45;
        if (a.kind === 'bunny') state.bunniesKilled++;
        addMaterial(state, MATERIALS_BY_CATEGORY.animal[0].id, 2);
        addMaterial(state, MATERIALS_BY_CATEGORY.animal[1].id, 1);
        setToast(state, `TRAP CAUGHT ${a.name.toUpperCase()}!`);
        events.push({ type: 'animal_kill', x: a.x, y: a.y + 0.3, z: a.z });
        break;
      }
    }
    if (!a.alive) continue;

    if (dist < 4.5 && p.isSprinting) {
      a.fleeTimer = Math.max(a.fleeTimer, 2.5);
    }

    if (a.fleeTimer > 0) {
      a.fleeTimer = Math.max(0, a.fleeTimer - dt);
      const fleeSpeed = a.kind === 'bunny' ? 6.4 : a.kind === 'fox' ? 7.2 : 7.8;
      const dirX = dist > 0.01 ? dx / dist : Math.cos(a.patrolAngle);
      const dirZ = dist > 0.01 ? dz / dist : Math.sin(a.patrolAngle);
      const nx = a.x + dirX * fleeSpeed * dt;
      const nz = a.z + dirZ * fleeSpeed * dt;
      const res = resolveCircleCollisions(nx, nz, 0.35, state.colliders);
      a.x = res.x;
      a.z = res.z;
      a.yaw = Math.atan2(-dirX, -dirZ);
      a.hopPhase += dt * 15;
    } else {
      a.patrolAngle += dt * (a.kind === 'bunny' ? 0.9 : 0.55);
      const radius = a.kind === 'bunny' ? 2.4 : 4.2;
      const tx = a.homeX + Math.cos(a.patrolAngle) * radius;
      const tz = a.homeZ + Math.sin(a.patrolAngle) * radius;
      const moveX = tx - a.x;
      const moveZ = tz - a.z;
      const mDist = Math.hypot(moveX, moveZ) || 1;
      const hopSpeed = a.kind === 'bunny' ? 2.1 : 1.8;
      a.x += (moveX / mDist) * hopSpeed * dt;
      a.z += (moveZ / mDist) * hopSpeed * dt;
      a.yaw = lerpAngle(a.yaw, Math.atan2(-moveX / mDist, -moveZ / mDist), Math.min(1, dt * 8));
      a.hopPhase += dt * 7.5;
    }

    a.y = groundHeightAt(a.x, a.z);
  }
}

export function applyPlayerDamage(
  state: SimulationState,
  amount: number,
  srcX: number,
  srcZ: number,
  events: SimEvent[],
  targetPartOverride?: BodyPartId,
): void {
  const p = state.player;
  if (state.creativeMode || p.hurtCooldown > 0 || state.defeatDelayTimer > 0 || p.passedOutTimer > 0 || p.downed) {
    return;
  }
  p.hp = Math.max(0, p.hp - amount);
  p.sanity = Math.max(0, p.sanity - 12);
  p.heartBpm = Math.min(220, p.heartBpm + 26);
  p.hurtCooldown = 1.25;
  state.damageTaken += amount;
  state.hitstopTimer = 0.055;
  state.trauma = Math.min(1, state.trauma + 0.85);

  // Inflict realistic skeletal & tissue trauma on a targeted body part
  const partOrder: BodyPartId[] = ['leftLeg', 'rightLeg', 'leftArm', 'rightArm', 'torso', 'head'];
  const partId =
    targetPartOverride ??
    partOrder[Math.floor((state.damageTaken * 3 + Math.abs(srcX) + Math.abs(srcZ)) % partOrder.length) % partOrder.length];
  const bp = p.bodyParts[partId];
  const partDamage = Math.min(82, Math.round(36 * Math.max(1, amount * 0.85)));
  bp.hp = Math.max(0, bp.hp - partDamage);
  bp.bleeding = true;
  if (bp.hp <= 58 && partId !== 'head' && partId !== 'torso') {
    bp.broken = true;
  }
  const hitInternal = damageRegionAnatomy(
    p.anatomy,
    partId,
    partDamage,
    `Trauma (${bp.label})`,
    state.damageTaken * 17 + Math.abs(srcX) * 3 + Math.abs(srcZ) * 5,
  );
  const samplePart = hitInternal.length > 0 ? getAnatomyPartMeta(hitInternal[0]).name : null;
  if (bp.hp <= 15 && !bp.prosthetic && (partId === 'leftLeg' || partId === 'rightLeg' || partId === 'leftArm' || partId === 'rightArm')) {
    bp.torn = true;
    bp.bleeding = true;
    setToast(state, `🩸 ${bp.label.toUpperCase()} TORN${samplePart ? ` (${samplePart})` : ''}! CHECK ANATOMY (PC: [K] | Mobile: [MEDS])`);
  } else if (bp.broken) {
    setToast(state, `🦴 ${bp.label.toUpperCase()} FRACTURED${samplePart ? ` (${samplePart})` : ''}! USE SPLINT+BANDAGE (PC: [K] | Mobile: [MEDS])`);
  }

  const dx = p.x - srcX;
  const dz = p.z - srcZ;
  const dist = Math.hypot(dx, dz) || 1;
  const pushed = resolveCircleCollisions(
    p.x + (dx / dist) * 1.4,
    p.z + (dz / dist) * 1.4,
    PLAYER_RADIUS,
    state.colliders,
  );
  p.x = pushed.x;
  p.z = pushed.z;

  events.push({ type: 'player_hurt', x: p.x, y: p.y + 1, z: p.z, amount });

  if (p.hp <= 0) {
    if (state.remotePlayers.length > 0) {
      p.downed = true;
      setToast(state, '🆘 DOWNED! TEAMMATE CAN REVIVE YOU WITH MEDKIT / BLOOD BAG / DEFIBRILLATOR!');
    } else {
      state.deathReason = 'MAULED BY FOREST HORRORS';
      state.defeatDelayTimer = 0.55;
      state.bestPages = Math.max(state.bestPages, state.pagesCollected);
      activateCorpseState(p.anatomy, state.deathReason);
    }
  }
}

function countActiveAttackTokens(state: SimulationState): number {
  let count = 0;
  for (const e of state.enemies) {
    if (e.hasAttackToken) count++;
  }
  return count;
}

function updateEnemies(state: SimulationState, dt: number, events: SimEvent[]): void {
  const p = state.player;
  const creativePeaceful = state.creativeMode;
  const isRedMoon = state.weather === 'red_moon';
  const redMoonDmg = isRedMoon ? 2 : 1;
  const maxTokens = isRedMoon ? 2 : MAX_ATTACK_TOKENS;
  const redMoonSpeedMult = isRedMoon ? 1.28 : 1.0;
  const nightBoost = state.timePhase === 'night' || isRedMoon ? 1.18 : state.timePhase === 'day' ? 0.78 : 1.0;
  const difficulty = (1 + state.pagesCollected * 0.1 + Math.min(0.35, state.elapsedTime / 300)) * nightBoost * redMoonSpeedMult;
  const openingGrace = state.elapsedTime < 25 && !isRedMoon;

  for (const e of state.enemies) {
    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    // Campfire / Torch Repellent Safe Zone: push monsters gently out of 14m fire perimeter!
    if (isPointNearCampfireSafeZone(state, e.x, e.z)) {
      const outX = e.x || 1;
      const outZ = e.z || 1;
      const outLen = Math.hypot(outX, outZ) || 1;
      e.x += (outX / outLen) * 6.5 * dt;
      e.z += (outZ / outLen) * 6.5 * dt;
      e.y = groundHeightAt(e.x, e.z);
      e.hasAttackToken = false;
      e.state = 'recover';
      e.stateTimer = 1.8;
      continue;
    }

    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    if (e.kind === 'watcher') {
      if (creativePeaceful) {
        e.state = 'stalk';
        e.beamExposure = 0;
        e.hasAttackToken = false;
        e.stateTimer = 0;
        if (dist < 22) {
          const rx = e.x - dirX * 2.6 * dt;
          const rz = e.z - dirZ * 2.6 * dt;
          const res = resolveCircleCollisions(rx, rz, 0.65, state.colliders);
          e.x = res.x;
          e.z = res.z;
          e.y = groundHeightAt(e.x, e.z);
        }
        continue;
      }

      const lit = isPointInFlashlightBeam(
        p.x,
        p.z,
        p.yaw,
        p.flashlightOn,
        p.battery,
        e.x,
        e.z,
      );

      if (lit) {
        if (e.state !== 'frozen') {
          e.state = 'frozen';
          e.stateTimer = isRedMoon ? 0.72 : 1.05;
          e.hitFlashTimer = 0.08;
          e.hasAttackToken = false;
          events.push({ type: 'enemy_freeze', x: e.x, y: e.y + 1.5, z: e.z });
        }
        e.beamExposure += dt;
        e.yaw = Math.atan2(-dirX, -dirZ);
        if (e.beamExposure >= (isRedMoon ? 1.5 : 2.0)) {
          e.beamExposure = 0;
          const flankAngle = p.yaw + Math.PI * (0.75 + (state.elapsedTime % 0.6));
          const tx = p.x - Math.sin(flankAngle) * 26;
          const tz = p.z - Math.cos(flankAngle) * 26;
          const resolved = resolveCircleCollisions(tx, tz, 0.7, state.colliders);
          e.x = resolved.x;
          e.z = resolved.z;
          e.y = groundHeightAt(e.x, e.z);
          e.state = 'stalk';
        }
      } else {
        e.beamExposure = Math.max(0, e.beamExposure - dt * 0.6);
        if (e.state === 'frozen') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'stalk';
        } else if (e.state === 'windup') {
          e.stateTimer -= dt;
          e.yaw = Math.atan2(-dirX, -dirZ);
          if (e.stateTimer <= 0) {
            e.hasAttackToken = false;
            if (dist < (isRedMoon ? 2.6 : 2.25)) {
              applyPlayerDamage(state, redMoonDmg, e.x, e.z, events);
            }
            e.state = 'recover';
            e.stateTimer = isRedMoon ? 1.05 : 1.6;
            e.attackCooldown = isRedMoon ? 2.2 : 4.0;
          }
        } else if (e.state === 'recover') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'stalk';
        } else {
          // Watcher paces far back during grace or when player is inside campfire safety
          if (openingGrace || isPointNearCampfireSafeZone(state, p.x, p.z)) {
            if (dist < 28) {
              e.x -= dirX * 2.4 * dt;
              e.z -= dirZ * 2.4 * dt;
              e.y = groundHeightAt(e.x, e.z);
            }
          } else {
            const stalkSpeed = 2.55 * difficulty;
            e.yaw = lerpAngle(e.yaw, Math.atan2(-dirX, -dirZ), Math.min(1, dt * 6));
            if (dist > 1.85) {
              const nx = e.x + dirX * stalkSpeed * dt;
              const nz = e.z + dirZ * stalkSpeed * dt;
              const res = resolveCircleCollisions(nx, nz, 0.65, state.colliders);
              e.x = res.x;
              e.z = res.z;
              e.y = groundHeightAt(e.x, e.z);
            } else if (
              e.attackCooldown <= 0 &&
              countActiveAttackTokens(state) < maxTokens
            ) {
              e.state = 'windup';
              e.stateTimer = isRedMoon ? 0.42 : 0.55;
              e.hasAttackToken = true;
              events.push({ type: 'enemy_telegraph', x: e.x, y: e.y + 1.5, z: e.z });
            }
          }
        }
      }
      continue;
    }

    if (e.kind === 'crawler') {
      if (creativePeaceful && e.state !== 'patrol') {
        e.state = 'patrol';
        e.stateTimer = 0;
        e.hasAttackToken = false;
      }
      if (e.state === 'patrol') {
        const wp = CRAWLER_PATROL_POINTS[e.patrolIndex % CRAWLER_PATROL_POINTS.length];
        const wdx = wp.x - e.x;
        const wdz = wp.z - e.z;
        const wdist = Math.hypot(wdx, wdz) || 0.001;
        if (wdist < 2.2) {
          e.patrolIndex = (e.patrolIndex + 1) % CRAWLER_PATROL_POINTS.length;
        } else {
          const patrolSpeed = 2.9 * Math.min(isRedMoon ? 1.55 : 1.25, difficulty);
          e.x += (wdx / wdist) * patrolSpeed * dt;
          e.z += (wdz / wdist) * patrolSpeed * dt;
          e.y = groundHeightAt(e.x, e.z);
          e.yaw = lerpAngle(e.yaw, Math.atan2(-wdx / wdist, -wdz / wdist), Math.min(1, dt * 6));
        }

        const aggroRange = creativePeaceful || openingGrace || isPointNearCampfireSafeZone(state, p.x, p.z)
          ? 0
          : 15.5 + state.pagesCollected * 1.1 + (state.timePhase === 'night' ? 3.5 : 0) + (isRedMoon ? 7.5 : 0);
        if (
          dist < aggroRange &&
          e.attackCooldown <= 0 &&
          countActiveAttackTokens(state) < maxTokens
        ) {
          e.state = 'windup';
          e.stateTimer = isRedMoon ? 0.5 : 0.68;
          e.lungeDirX = dirX;
          e.lungeDirZ = dirZ;
          e.hasAttackToken = true;
          events.push({ type: 'enemy_telegraph', x: e.x, y: e.y + 0.7, z: e.z });
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer > 0.24) {
          e.lungeDirX = dirX;
          e.lungeDirZ = dirZ;
        }
        e.yaw = lerpAngle(e.yaw, Math.atan2(-e.lungeDirX, -e.lungeDirZ), Math.min(1, dt * 12));
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = 0.58;
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= dt;
        const lungeSpeed = 10.6 * Math.min(isRedMoon ? 1.5 : 1.25, difficulty);
        const res = resolveCircleCollisions(
          e.x + e.lungeDirX * lungeSpeed * dt,
          e.z + e.lungeDirZ * lungeSpeed * dt,
          0.6,
          state.colliders,
        );
        e.x = res.x;
        e.z = res.z;
        e.y = groundHeightAt(e.x, e.z);

        if (Math.hypot(p.x - e.x, p.z - e.z) < 1.55) {
          applyPlayerDamage(state, redMoonDmg, e.x, e.z, events);
          e.state = 'recover';
          e.stateTimer = isRedMoon ? 1.15 : 1.6;
          e.hasAttackToken = false;
          e.attackCooldown = isRedMoon ? 2.2 : 4.2;
        } else if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = isRedMoon ? 0.9 : 1.25;
          e.hasAttackToken = false;
          e.attackCooldown = isRedMoon ? 2.0 : 3.6;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
      continue;
    }

    if (e.kind === 'wisp') {
      if (creativePeaceful || openingGrace || isPointNearCampfireSafeZone(state, p.x, p.z)) {
        e.state = 'orbit';
        e.hasAttackToken = false;
        e.stateTimer = 0;
        e.orbitAngle += 0.45 * dt;
        const idleX = -42 + Math.cos(e.orbitAngle) * 10;
        const idleZ = 34 + Math.sin(e.orbitAngle) * 10;
        e.x += (idleX - e.x) * Math.min(1, dt * 1.5);
        e.z += (idleZ - e.z) * Math.min(1, dt * 1.5);
        e.y = groundHeightAt(e.x, e.z) + 1.25;
        continue;
      }

      e.orbitAngle += e.orbitDir * 0.65 * Math.min(isRedMoon ? 1.65 : 1.3, difficulty) * dt;
      const desiredRadius = isRedMoon ? 10.5 : 12.5;
      const targetX = p.x + Math.cos(e.orbitAngle) * desiredRadius;
      const targetZ = p.z + Math.sin(e.orbitAngle) * desiredRadius;
      const toTargetX = targetX - e.x;
      const toTargetZ = targetZ - e.z;
      const toTargetDist = Math.hypot(toTargetX, toTargetZ) || 1;
      const moveSpeed = Math.min(isRedMoon ? 7.8 : 6.2, toTargetDist * 2.0);

      e.x += (toTargetX / toTargetDist) * moveSpeed * dt;
      e.z += (toTargetZ / toTargetDist) * moveSpeed * dt;
      e.y = groundHeightAt(e.x, e.z) + 1.2 + Math.sin(state.elapsedTime * 3.1) * 0.28;
      e.yaw = Math.atan2(-dirX, -dirZ);

      if (e.attackCooldown <= 0 && dist < (isRedMoon ? 24 : 18)) {
        if (countActiveAttackTokens(state) < maxTokens) {
          e.state = 'windup';
          e.stateTimer = isRedMoon ? 0.45 : 0.55;
          e.hasAttackToken = true;
          e.attackCooldown = isRedMoon
            ? Math.max(2.4, 3.8 - state.pagesCollected * 0.2)
            : Math.max(3.8, 6.2 - state.pagesCollected * 0.25);
          events.push({ type: 'enemy_telegraph', x: e.x, y: e.y, z: e.z });
        }
      }

      if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'orbit';
          e.hasAttackToken = false;
          e.orbitDir = -e.orbitDir;
          state.hazardRings.push({
            id: `ring-${state.elapsedTime.toFixed(2)}`,
            x: p.x,
            z: p.z,
            radius: isRedMoon ? 2.65 : 2.35,
            timer: isRedMoon ? 0.8 : 0.92,
            duration: isRedMoon ? 0.8 : 0.92,
            exploded: false,
          });
        }
      }
    }
  }
}

function updateHazardRings(state: SimulationState, dt: number, events: SimEvent[]): void {
  const p = state.player;
  const dmg = state.weather === 'red_moon' ? 2 : 1;
  for (let i = state.hazardRings.length - 1; i >= 0; i--) {
    const ring = state.hazardRings[i];
    ring.timer -= dt;
    if (ring.timer <= 0 && !ring.exploded) {
      ring.exploded = true;
      const d = Math.hypot(p.x - ring.x, p.z - ring.z);
      if (d <= ring.radius) {
        applyPlayerDamage(state, dmg, ring.x, ring.z, events);
      }
      state.hazardRings.splice(i, 1);
    }
  }
}

export function computeTargetGuidance(state: SimulationState): {
  label: string;
  distance: number;
  bearingRad: number;
} {
  const p = state.player;
  let tx = EXTRACTION_GATE.x;
  let tz = EXTRACTION_GATE.z;
  let label = 'EXTRACTION GATE (NORTH)';

  if (!state.gateUnlocked) {
    let bestDist = Infinity;
    for (const page of state.pages) {
      if (page.collected) continue;
      const d = Math.hypot(page.x - p.x, page.z - p.z);
      if (d < bestDist) {
        bestDist = d;
        tx = page.x;
        tz = page.z;
        label = page.hint.toUpperCase();
      }
    }
  }

  const dx = tx - p.x;
  const dz = tz - p.z;
  const distance = Math.hypot(dx, dz);
  const worldAngle = Math.atan2(-dx, -dz);
  const bearingRad = normalizeAngle(worldAngle - p.yaw);
  return { label, distance, bearingRad };
}
