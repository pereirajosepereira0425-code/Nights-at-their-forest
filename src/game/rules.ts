import { MATERIALS_BY_CATEGORY, MATERIALS_CATALOG } from './catalogMaterials';
import { RECIPES_BY_ID } from './catalogRecipes';
import type {
  BuiltStructure,
  CircleCollider,
  EnemyState,
  InputState,
  SimEvent,
  SimulationState,
  TimePhase,
  WeatherKind,
} from './types';
import {
  EXTRACTION_GATE,
  INITIAL_PAGES,
  INITIAL_PICKUPS,
  PLAYABLE_RADIUS,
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
export const MAX_ATTACK_TOKENS = 2;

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

  // Starter backpack materials so player can test crafting/building right at camp, while foraging 300 materials outdoors
  const starterInventory: Record<string, number> = {
    [MATERIALS_BY_CATEGORY.wood[0].id]: 6,
    [MATERIALS_BY_CATEGORY.wood[1].id]: 3,
    [MATERIALS_BY_CATEGORY.stone[0].id]: 4,
    [MATERIALS_BY_CATEGORY.metal[0].id]: 2,
    [MATERIALS_BY_CATEGORY.botanical[0].id]: 3,
    [MATERIALS_BY_CATEGORY.botanical[1].id]: 2,
    [MATERIALS_BY_CATEGORY.water[0].id]: 2,
    [MATERIALS_BY_CATEGORY.fabric[0].id]: 2,
  };

  const enemies: EnemyState[] = [
    {
      id: 'enemy-watcher',
      kind: 'watcher',
      name: 'Guest_666 (The Watcher)',
      x: -16,
      y: groundHeightAt(-16, -38),
      z: -38,
      yaw: 0,
      vx: 0,
      vz: 0,
      state: 'stalk',
      stateTimer: 0,
      beamExposure: 0,
      attackCooldown: 0,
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
      x: 34,
      y: groundHeightAt(34, -8),
      z: -8,
      yaw: -Math.PI / 2,
      vx: 0,
      vz: 0,
      state: 'patrol',
      stateTimer: 0,
      beamExposure: 0,
      attackCooldown: 0,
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
      x: -26,
      y: groundHeightAt(-26, 20) + 1.1,
      z: 20,
      yaw: 0.6,
      vx: 0,
      vz: 0,
      state: 'orbit',
      stateTimer: 2.2,
      beamExposure: 0,
      attackCooldown: 3.5,
      patrolIndex: 0,
      orbitAngle: 2.1,
      orbitDir: 1,
      lungeDirX: 0,
      lungeDirZ: 1,
      hasAttackToken: false,
      hitFlashTimer: 0,
    },
  ];

  const startHour = 19.2; // Dramatic late dusk transitioning quickly into haunted night!

  return {
    phase: 'title',
    outcome: 'none',
    elapsedTime: 0,
    timeOfDay: startHour,
    dayCount: 1,
    timePhase: getTimePhase(startHour),
    weather: 'rain',
    weatherTimer: 42,
    lightningFlash: 0,
    hitstopTimer: 0,
    defeatDelayTimer: 0,
    trauma: 0,
    pagesCollected: 0,
    totalPages: INITIAL_PAGES.length,
    gateUnlocked: false,
    nearestThreatDist: 99,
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
    inventory: starterInventory,
    craftedCounts: {},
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
      frostbite: 0,
      nearHeatSource: true,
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
    activeChestId: null,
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

export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: CircleCollider[],
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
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

    const r = Math.hypot(nx, nz);
    const maxR = PLAYABLE_RADIUS - 1.5;
    if (r > maxR) {
      nx = (nx / r) * maxR;
      nz = (nz / r) * maxR;
    }
  }

  return { x: nx, z: nz };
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

export function canCraftRecipe(state: SimulationState, recipeId: string): boolean {
  const rec = RECIPES_BY_ID.get(recipeId);
  if (!rec) return false;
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

  for (const ing of rec.ingredients) {
    state.inventory[ing.materialId] = Math.max(0, (state.inventory[ing.materialId] ?? 0) - ing.count);
  }

  state.craftedCounts[recipeId] = (state.craftedCounts[recipeId] ?? 0) + 1;
  const events: SimEvent[] = [
    {
      type: 'craft_item',
      x: state.player.x,
      y: state.player.y + 1,
      z: state.player.z,
      label: rec.name,
    },
  ];

  // Auto-equip weapon or auto-select placeable for instant fluid UX
  if (rec.category === 'weapon' && rec.weaponDamage) {
    state.player.equippedWeaponId = rec.id;
    state.player.equippedWeaponDamage = rec.weaponDamage;
    state.player.equippedWeaponRange = rec.weaponRange ?? 3.2;
    setToast(state, `CRAFTED & EQUIPPED: ${rec.name.toUpperCase()}`);
  } else if (rec.placeableKind) {
    state.player.selectedBuildRecipeId = rec.id;
    state.player.buildMode = true;
    setToast(state, `CRAFTED ${rec.name.toUpperCase()} — BUILD MODE ACTIVE [E / TAP]`);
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
  if (owned <= 0) return { ok: false, message: 'None crafted' };

  if (rec.category === 'weapon' && rec.weaponDamage) {
    state.player.equippedWeaponId = rec.id;
    state.player.equippedWeaponDamage = rec.weaponDamage;
    state.player.equippedWeaponRange = rec.weaponRange ?? 3.2;
    state.player.buildMode = false;
    setToast(state, `EQUIPPED: ${rec.name.toUpperCase()}`);
    return { ok: true, message: `Equipped ${rec.name}` };
  }

  if (rec.placeableKind) {
    state.player.selectedBuildRecipeId = rec.id;
    state.player.buildMode = true;
    setToast(state, `BUILD PREVIEW: ${rec.name.toUpperCase()}`);
    return { ok: true, message: `Selected ${rec.name} for placement` };
  }

  // Consume food / gear / tool
  state.craftedCounts[recipeId] = owned - 1;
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

export function getBuildPreviewPose(state: SimulationState): {
  x: number;
  y: number;
  z: number;
  yaw: number;
  valid: boolean;
  nearRiver: boolean;
} {
  const p = state.player;
  const distAhead = 2.6;
  const x = p.x - Math.sin(p.yaw) * distAhead;
  const z = p.z - Math.cos(p.yaw) * distAhead;
  const y = groundHeightAt(x, z);
  const nearRiver = isNearRiver(x, z, 9.5);

  const rec = p.selectedBuildRecipeId ? RECIPES_BY_ID.get(p.selectedBuildRecipeId) : null;
  let valid = Math.hypot(x, z) < PLAYABLE_RADIUS - 3;

  if (rec?.placeableKind === 'fountain') {
    // Allow building outside water body, connected when near river
    valid = valid && distToRiver(x, z) >= 2.2;
  } else if (rec?.placeableKind === 'wall') {
    valid = valid && distToRiver(x, z) >= 1.8;
  }

  return { x, y, z, yaw: p.yaw, valid, nearRiver };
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
  if (count <= 0) return { ok: false, message: 'Craft this structure first', events: [] };

  const pose = getBuildPreviewPose(state);
  if (!pose.valid) {
    setToast(state, 'CANNOT BUILD THERE (TOO CLOSE TO EDGE OR DEEP WATER)');
    return { ok: false, message: 'Invalid placement location', events: [] };
  }

  // Special behavior: Placing a Purifier near an existing unpurified Fountain attaches directly to it!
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
      state.craftedCounts[recId] = count - 1;
      targetFountain.purified = true;
      if ((state.craftedCounts[recId] ?? 0) === 0) state.player.buildMode = false;
      setToast(state, 'PURIFIER ATTACHED — FOUNTAIN WATER IS NOW CLEAN & SAFE!');
      return {
        ok: true,
        structure: targetFountain,
        message: 'Purifier attached to fountain',
        events: [{ type: 'purifier_attached', x: targetFountain.x, y: targetFountain.y + 1, z: targetFountain.z }],
      };
    }
  }

  state.craftedCounts[recId] = count - 1;
  const kind = rec.placeableKind;
  const radius = kind === 'wall' ? 1.35 : kind === 'fountain' ? 1.15 : kind === 'chest' ? 0.72 : 0.45;
  const stId = `struct-${Date.now().toString(36)}-${state.structures.length}`;
  const connected = kind === 'fountain' ? isNearRiver(pose.x, pose.z, 9.5) : false;

  // If placed near a standalone purifier, auto-purify!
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
  };

  state.structures.push(built);
  if (kind === 'wall' || kind === 'chest' || kind === 'fountain') {
    state.colliders.push({ id: `col-${stId}`, x: built.x, z: built.z, radius: built.radius, kind: 'structure' });
  }

  if ((state.craftedCounts[recId] ?? 0) === 0) {
    state.player.buildMode = false;
  }

  if (kind === 'fountain') {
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
  if (p.passedOutTimer > 0 || p.attackCooldown > 0 || state.phase !== 'playing') return events;

  p.attackCooldown = 0.42;
  p.attackSwingTimer = 0.24;
  p.energy = Math.max(0, p.energy - 1.1);
  const range = p.equippedWeaponRange;
  const dmg = p.equippedWeaponDamage;
  const fx = -Math.sin(p.yaw);
  const fz = -Math.cos(p.yaw);

  events.push({ type: 'hunter_swing', x: p.x, y: p.y + 1, z: p.z });

  // 1. Check Huntable Animals in front arc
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
      // Award Pelt, Bone, Sinew + random 300-catalog bonus drops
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

  // 2. Also stagger nearby enemy if swinging a crafted weapon!
  if (!hitAnyAnimal && p.equippedWeaponId) {
    for (const e of state.enemies) {
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d <= range + 0.4) {
        e.hitFlashTimer = 0.25;
        e.attackCooldown = Math.max(e.attackCooldown, 2.2);
        e.hasAttackToken = false;
        e.state = 'recover';
        e.stateTimer = 1.1;
        const knock = resolveCircleCollisions(
          e.x + (dx / (d || 1)) * 2.2,
          e.z + (dz / (d || 1)) * 2.2,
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

export const WEATHER_SEQUENCE: WeatherKind[] = ['rain', 'thunderstorm', 'snow', 'summer', 'clear'];

export function cycleWeather(state: SimulationState, nextWeather?: WeatherKind): void {
  const idx = WEATHER_SEQUENCE.indexOf(state.weather);
  const next = nextWeather ?? WEATHER_SEQUENCE[(idx + 1) % WEATHER_SEQUENCE.length];
  state.weather = next;
  state.weatherTimer = 44;
  if (next === 'thunderstorm') {
    setToast(state, '⚡ THUNDERSTORM APPROACHING — SEEK SHELTER!');
  } else if (next === 'snow') {
    setToast(state, '❄️ BLIZZARD! STAY NEAR CAMPFIRES OR TORCHES TO PREVENT FROSTBITE!');
  } else if (next === 'summer') {
    setToast(state, '☀️ SUMMER HEATWAVE — ENERGY LOSES THIRST FASTER!');
  } else if (next === 'rain') {
    setToast(state, '🌧️ FOREST RAINFALL — MUDDY TRAILS');
  } else {
    setToast(state, '🌲 CLEAR NIGHT SKY');
  }
}

const CRAWLER_PATROL_POINTS = [
  { x: 26, z: -12 },
  { x: 18, z: 22 },
  { x: -18, z: 16 },
  { x: -24, z: -16 },
  { x: 8, z: -38 },
];

export function stepSimulation(
  state: SimulationState,
  input: InputState,
  rawDt: number,
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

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
      events.push({ type: 'defeat' });
    }
    return events;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return events;
  }

  state.elapsedTime += dt;
  // Day/Night Time Progression (~10s per in-game hour = ~4m per full 24h day/night cycle)
  state.timeOfDay += dt / 10;
  if (state.timeOfDay >= 24) {
    state.timeOfDay -= 24;
    state.dayCount++;
    setToast(state, `DAY ${state.dayCount} BEGINS — KEEP FORAGING & PURIFY WATER!`);
  }
  state.timePhase = getTimePhase(state.timeOfDay);

  // Weather System Cycle + Lightning Flashes
  if (state.lightningFlash > 0) {
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.8);
  }
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    cycleWeather(state);
  }
  if (state.weather === 'thunderstorm' && state.lightningFlash === 0) {
    // Deterministic periodic lightning strikes every ~9 seconds
    const phase = (state.elapsedTime * 0.115) % 1;
    if (phase < dt * 0.12) {
      state.lightningFlash = 1.0;
      state.trauma = Math.min(1, state.trauma + 0.32);
      state.player.sanity = Math.max(0, state.player.sanity - 4);
      events.push({ type: 'thunder_strike', x: state.player.x, y: state.player.y + 4, z: state.player.z });
    }
  }

  const p = state.player;
  if (p.hurtCooldown > 0) p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
  if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  if (p.passoutCooldown > 0) p.passoutCooldown = Math.max(0, p.passoutCooldown - dt);
  if (p.attackCooldown > 0) p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  if (p.attackSwingTimer > 0) p.attackSwingTimer = Math.max(0, p.attackSwingTimer - dt);

  if (p.passedOutTimer > 0) {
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
    if (p.battery > 1 || p.flashlightOn) {
      p.flashlightOn = !p.flashlightOn;
      events.push({ type: 'flashlight_toggle', x: p.x, y: p.y, z: p.z });
    }
  }

  if (p.flashlightOn) {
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
  p.isSprinting = wantsSprint && p.stamina > 0;
  if (p.isSprinting) {
    p.stamina = Math.max(0, p.stamina - dt * 24);
    if (p.stamina === 0) p.staminaExhausted = true;
  } else {
    const vitalityMult = p.hunger < 20 || p.thirst < 20 ? 0.55 : 1;
    const regenRate = (p.isMoving ? 11 : 19) * vitalityMult;
    p.stamina = Math.min(p.maxStamina, p.stamina + dt * regenRate);
    if (p.staminaExhausted && p.stamina >= 25) {
      p.staminaExhausted = false;
    }
  }

  // Survival Needs: Hunger, Thirst, Sanity, Energy, Weather (Snow Frostbite & Summer Heat Drain)
  let nearCampfireOrTorch = Math.hypot(p.x, p.z) < 5.0;
  if (!nearCampfireOrTorch) {
    for (const st of state.structures) {
      if ((st.kind === 'torch' || st.kind === 'campfire') && Math.hypot(st.x - p.x, st.z - p.z) < 5.5) {
        nearCampfireOrTorch = true;
        break;
      }
    }
  }
  // Check shelter near Logging Cabin porch too
  const nearCabinShelter = Math.hypot(p.x - 30, p.z + 22) < 5.2;
  p.nearHeatSource = nearCampfireOrTorch || nearCabinShelter;

  // Frostbite during Snow when out in the open wilderness away from heat/shelter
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
        p.hurtCooldown = 5.0; // Hypothermia tick every 5s while frozen solid
        p.frostbite = 88;
        events.push({ type: 'frostbite_damage', x: p.x, y: p.y + 1, z: p.z });
      }
    }
  } else {
    p.frostbite = Math.max(0, p.frostbite - (p.nearHeatSource ? 18 : 6) * dt);
  }

  // Summer heat accelerates thirst & energy loss dramatically!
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
    const threatDrain = state.staticIntensity * 4.5;
    p.sanity = Math.max(0, p.sanity - (darkDrain + threatDrain) * dt);
  }

  const frostSlow = p.frostbite >= 70 ? 0.76 : 1.0;
  const exhaustionSlow = (p.energy < 18 || p.hunger < 15 || p.thirst < 15 ? 0.78 : 1) * frostSlow;
  const speedMult = (p.speedBoostTimer > 0 ? COLA_SPEED_MULTIPLIER : 1) * exhaustionSlow;
  const speed = (p.isSprinting ? SPRINT_SPEED : WALK_SPEED) * speedMult * moveThrottle;

  const prevStepBucket = Math.floor(p.walkDistance / 1.75);
  if (p.isMoving) {
    const stepX = p.x + moveX * speed * dt;
    const stepZ = p.z + moveZ * speed * dt;
    const resolved = resolveCircleCollisions(stepX, stepZ, PLAYER_RADIUS, state.colliders);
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
    p.vy = JUMP_VELOCITY;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.energy = Math.max(0, p.energy - 1.6);
    p.squashX = 0.85;
    p.squashY = 1.18;
    events.push({ type: 'jump', x: p.x, y: p.y, z: p.z });
  }

  if (!input.jumpHeld && p.vy > 2.0) {
    p.vy *= 0.65;
  }

  const groundY = groundHeightAt(p.x, p.z);
  p.vy -= GRAVITY * dt;
  p.y += p.vy * dt;

  if (p.y <= groundY) {
    if (!p.grounded && p.vy < -4.0) {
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

  // Pass-out check
  if (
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

  // 1. Build mode active confirm prompt on [E]
  if (p.buildMode && p.selectedBuildRecipeId) {
    const rec = RECIPES_BY_ID.get(p.selectedBuildRecipeId);
    state.activePrompt = rec
      ? `Press [E] Place ${rec.name}${rec.placeableKind === 'fountain' ? (state.buildPreviewNearRiver ? ' (River Linked)' : ' (Move closer to River)') : ''}`
      : 'Press [E] Place Structure';
    if (input.interactJustPressed) {
      events.push(...placeStructure(state).events);
      interactConsumed = true;
    }
  }

  // 2. Built Structure Interactions (Chests, Water Fountains + Purifiers)
  if (!interactConsumed) {
    for (const st of state.structures) {
      const dist = Math.hypot(st.x - p.x, st.z - p.z);
      if (dist > 3.2) continue;

      if (st.kind === 'chest') {
        state.activePrompt = `Press [E] Open ${st.name}`;
        if (input.interactJustPressed) {
          state.activeChestId = st.id;
          interactConsumed = true;
        }
        break;
      }

      if (st.kind === 'fountain') {
        if (!st.connectedToRiver) {
          state.activePrompt = `${st.name} Dry (Must be <= 9.5m from River)`;
        } else if (!st.purified) {
          // Check if player holds any purifier recipe
          const purifierRecipeId = Object.keys(state.craftedCounts).find(
            (id) => (state.craftedCounts[id] ?? 0) > 0 && RECIPES_BY_ID.get(id)?.isPurifier,
          );
          if (purifierRecipeId) {
            state.activePrompt = `Press [E] Attach Water Purifier to ${st.name}`;
            if (input.interactJustPressed) {
              state.craftedCounts[purifierRecipeId]--;
              st.purified = true;
              setToast(state, 'PURIFIER INSTALLED — FOUNTAIN WATER CLEANSED!');
              events.push({ type: 'purifier_attached', x: st.x, y: st.y + 1, z: st.z });
              interactConsumed = true;
            }
          } else {
            state.activePrompt = `Press [E] Drink Unpurified River Water (DANGEROUS — NO PURIFIER!)`;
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
          state.activePrompt = `Press [E] Drink Purified Fountain Water`;
          if (input.interactJustPressed) {
            p.thirst = Math.min(100, p.thirst + 68);
            p.energy = Math.min(100, p.energy + 18);
            p.sanity = Math.min(100, p.sanity + 12);
            setToast(state, 'DRANK PURIFIED WATER (+68 THIRST, +18 ENR, +12 SAN)');
            events.push({ type: 'water_purified', x: st.x, y: st.y + 1, z: st.z });
            interactConsumed = true;
          }
        }
        break;
      }
    }
  }

  // 3. Stone Well & Campfire Prompts
  if (!interactConsumed && !state.activePrompt) {
    if (Math.hypot(p.x + 32, p.z - 24) < 3.8 && p.thirst < 96) {
      state.activePrompt = 'Press [E] Drink Fresh Well Water';
      if (input.interactJustPressed) {
        p.thirst = Math.min(100, p.thirst + 55);
        p.energy = Math.min(100, p.energy + 12);
        events.push({ type: 'pickup_water', x: -32, y: groundHeightAt(-32, 24) + 1.0, z: 24 });
        interactConsumed = true;
      }
    } else if (distToRiver(p.x, p.z) < 4.0) {
      state.activePrompt = 'Press [E] Drink Raw River Water (UNPURIFIED — RISK DAMAGE!)';
      if (input.interactJustPressed) {
        p.thirst = Math.min(100, p.thirst + 16);
        applyPlayerDamage(state, 1, p.x, p.z, events);
        setToast(state, 'RAW RIVER WATER DEALT 1 DMG — BUILD FOUNTAIN + PURIFIER!');
        events.push({ type: 'water_poison', x: p.x, y: p.y + 0.5, z: p.z });
        interactConsumed = true;
      }
    } else if (nearCampfireOrTorch && (p.energy < 92 || p.sanity < 92)) {
      state.activePrompt = 'Press [E] Rest by Warm Light';
      if (input.interactJustPressed) {
        p.energy = Math.min(100, p.energy + 18);
        p.sanity = Math.min(100, p.sanity + 15);
        interactConsumed = true;
      }
    }
  }

  // 4. Resource Node Gathering (feeds all 300 materials!)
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
      state.activePrompt = `Press [E] Gather ${node.name} (${node.remaining}/${node.maxRemaining})`;
    }
    if (!interactConsumed && dist < 2.8 && input.interactJustPressed) {
      node.remaining--;
      if (node.remaining === 0) node.respawnTimer = 35;

      // Grant 2 items from node's drops + 1 random 300-catalog material discovery
      const idxA = Math.floor(state.elapsedTime * 7 + node.remaining) % node.drops.length;
      const idxB = (idxA + 1) % node.drops.length;
      const matA = node.drops[idxA];
      const matB = node.drops[idxB];
      const rareMat = MATERIALS_CATALOG[Math.floor((state.elapsedTime * 31 + node.x * 13) % MATERIALS_CATALOG.length) >>> 0];
      addMaterial(state, matA, 2);
      addMaterial(state, matB, 1);
      addMaterial(state, rareMat.id, 1);
      p.energy = Math.max(0, p.energy - 0.8);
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

  // 5. Pages Collection
  for (const page of state.pages) {
    if (page.collected) continue;
    const dist = Math.hypot(page.x - p.x, page.z - p.z);
    if (dist < 2.8 && !state.activePrompt) {
      state.activePrompt = `Press [E] or Walk Closer · ${page.title}`;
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

  // 6. Supply Pickups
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
  state.staticIntensity = Math.max(0, Math.min(1, 1 - (minEnemyDist - 3) / 19));

  return events;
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

    // Check placed traps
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

function applyPlayerDamage(state: SimulationState, amount: number, srcX: number, srcZ: number, events: SimEvent[]): void {
  const p = state.player;
  if (p.hurtCooldown > 0 || state.defeatDelayTimer > 0 || p.passedOutTimer > 0) return;
  p.hp = Math.max(0, p.hp - amount);
  p.sanity = Math.max(0, p.sanity - 12);
  p.hurtCooldown = 1.15;
  state.damageTaken += amount;
  state.hitstopTimer = 0.055;
  state.trauma = Math.min(1, state.trauma + 0.85);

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
    state.defeatDelayTimer = 0.55;
    state.bestPages = Math.max(state.bestPages, state.pagesCollected);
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
  const nightBoost = state.timePhase === 'night' ? 1.24 : state.timePhase === 'day' ? 0.82 : 1.0;
  const difficulty = (1 + state.pagesCollected * 0.14 + Math.min(0.45, state.elapsedTime / 240)) * nightBoost;
  const openingGrace = state.elapsedTime < 10;

  for (const e of state.enemies) {
    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    const dx = p.x - e.x;
    const dz = p.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const dirX = dx / dist;
    const dirZ = dz / dist;

    if (e.kind === 'watcher') {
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
          e.stateTimer = 0.85;
          e.hitFlashTimer = 0.08;
          e.hasAttackToken = false;
          events.push({ type: 'enemy_freeze', x: e.x, y: e.y + 1.5, z: e.z });
        }
        e.beamExposure += dt;
        e.yaw = Math.atan2(-dirX, -dirZ);
        if (e.beamExposure >= 2.2) {
          e.beamExposure = 0;
          const flankAngle = p.yaw + Math.PI * (0.75 + (state.elapsedTime % 0.6));
          const tx = Math.max(-56, Math.min(56, p.x - Math.sin(flankAngle) * 23));
          const tz = Math.max(-56, Math.min(56, p.z - Math.cos(flankAngle) * 23));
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
            if (dist < 2.35) {
              applyPlayerDamage(state, 1, e.x, e.z, events);
            }
            e.state = 'recover';
            e.stateTimer = 1.0;
            e.attackCooldown = 2.2;
          }
        } else if (e.state === 'recover') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'stalk';
        } else {
          const stalkSpeed = (openingGrace ? 1.8 : 2.85) * difficulty;
          e.yaw = lerpAngle(e.yaw, Math.atan2(-dirX, -dirZ), Math.min(1, dt * 6));
          if (dist > 1.75) {
            const nx = e.x + dirX * stalkSpeed * dt;
            const nz = e.z + dirZ * stalkSpeed * dt;
            const res = resolveCircleCollisions(nx, nz, 0.65, state.colliders);
            e.x = res.x;
            e.z = res.z;
            e.y = groundHeightAt(e.x, e.z);
          } else if (
            !openingGrace &&
            e.attackCooldown <= 0 &&
            countActiveAttackTokens(state) < MAX_ATTACK_TOKENS
          ) {
            e.state = 'windup';
            e.stateTimer = 0.42;
            e.hasAttackToken = true;
            events.push({ type: 'enemy_telegraph', x: e.x, y: e.y + 1.5, z: e.z });
          }
        }
      }
      continue;
    }

    if (e.kind === 'crawler') {
      if (e.state === 'patrol') {
        const wp = CRAWLER_PATROL_POINTS[e.patrolIndex % CRAWLER_PATROL_POINTS.length];
        const wdx = wp.x - e.x;
        const wdz = wp.z - e.z;
        const wdist = Math.hypot(wdx, wdz) || 0.001;
        if (wdist < 2.0) {
          e.patrolIndex = (e.patrolIndex + 1) % CRAWLER_PATROL_POINTS.length;
        } else {
          const patrolSpeed = 3.2 * Math.min(1.35, difficulty);
          e.x += (wdx / wdist) * patrolSpeed * dt;
          e.z += (wdz / wdist) * patrolSpeed * dt;
          e.y = groundHeightAt(e.x, e.z);
          e.yaw = lerpAngle(e.yaw, Math.atan2(-wdx / wdist, -wdz / wdist), Math.min(1, dt * 6));
        }

        const aggroRange = openingGrace ? 0 : 17.5 + state.pagesCollected * 1.2 + (state.timePhase === 'night' ? 4.5 : 0);
        if (
          dist < aggroRange &&
          e.attackCooldown <= 0 &&
          countActiveAttackTokens(state) < MAX_ATTACK_TOKENS
        ) {
          e.state = 'windup';
          e.stateTimer = 0.55;
          e.lungeDirX = dirX;
          e.lungeDirZ = dirZ;
          e.hasAttackToken = true;
          events.push({ type: 'enemy_telegraph', x: e.x, y: e.y + 0.7, z: e.z });
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer > 0.2) {
          e.lungeDirX = dirX;
          e.lungeDirZ = dirZ;
        }
        e.yaw = lerpAngle(e.yaw, Math.atan2(-e.lungeDirX, -e.lungeDirZ), Math.min(1, dt * 12));
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = 0.62;
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= dt;
        const lungeSpeed = 11.4 * Math.min(1.3, difficulty);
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
          applyPlayerDamage(state, 1, e.x, e.z, events);
          e.state = 'recover';
          e.stateTimer = 1.1;
          e.hasAttackToken = false;
          e.attackCooldown = 2.6;
        } else if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.85;
          e.hasAttackToken = false;
          e.attackCooldown = 2.2;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'patrol';
      }
      continue;
    }

    if (e.kind === 'wisp') {
      e.orbitAngle += e.orbitDir * 0.72 * Math.min(1.4, difficulty) * dt;
      const desiredRadius = 11.0;
      const targetX = p.x + Math.cos(e.orbitAngle) * desiredRadius;
      const targetZ = p.z + Math.sin(e.orbitAngle) * desiredRadius;
      const toTargetX = targetX - e.x;
      const toTargetZ = targetZ - e.z;
      const toTargetDist = Math.hypot(toTargetX, toTargetZ) || 1;
      const moveSpeed = Math.min(7.0, toTargetDist * 2.2);

      e.x += (toTargetX / toTargetDist) * moveSpeed * dt;
      e.z += (toTargetZ / toTargetDist) * moveSpeed * dt;
      e.y = groundHeightAt(e.x, e.z) + 1.2 + Math.sin(state.elapsedTime * 3.1) * 0.28;
      e.yaw = Math.atan2(-dirX, -dirZ);

      if (!openingGrace && e.attackCooldown <= 0 && dist < 19) {
        if (countActiveAttackTokens(state) < MAX_ATTACK_TOKENS) {
          e.state = 'windup';
          e.stateTimer = 0.45;
          e.hasAttackToken = true;
          e.attackCooldown = Math.max(2.6, 4.6 - state.pagesCollected * 0.28);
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
            radius: 2.5,
            timer: 0.82,
            duration: 0.82,
            exploded: false,
          });
        }
      }
    }
  }
}

function updateHazardRings(state: SimulationState, dt: number, events: SimEvent[]): void {
  const p = state.player;
  for (let i = state.hazardRings.length - 1; i >= 0; i--) {
    const ring = state.hazardRings[i];
    ring.timer -= dt;
    if (ring.timer <= 0 && !ring.exploded) {
      ring.exploded = true;
      const d = Math.hypot(p.x - ring.x, p.z - ring.z);
      if (d <= ring.radius) {
        applyPlayerDamage(state, 1, ring.x, ring.z, events);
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
