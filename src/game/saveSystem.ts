import { ensureAnatomyState } from './humanAnatomy';
import { FLOOR_HEIGHT, syncInfiniteChunksInState } from './rules';
import type {
  AnimalState,
  BuiltStructure,
  EnemyState,
  PageCollectible,
  PlayerState,
  PowerWire,
  ResourceNode,
  SimulationState,
  SupplyPickup,
  TimePhase,
  WeatherKind,
} from './types';
import { formatGameClock, getTimePhase } from './rules';
import { generateWorldLayout } from './worldData';

export const SAVE_SLOTS_STORAGE_KEY = 'dead_timber_save_slots_v1';
export const MAX_SAVE_SLOTS = 24;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SaveSlotSummary {
  dayCount: number;
  formattedClock: string;
  weather: WeatherKind;
  pagesCollected: number;
  totalPages: number;
  hp: number;
  maxHp: number;
  bloodPct: number;
  creativeMode: boolean;
  structuresCount: number;
  elapsedSeconds: number;
}

export interface SaveSlotPayload {
  version: 1;
  runId: string;
  elapsedTime: number;
  timeOfDay: number;
  dayCount: number;
  timePhase: TimePhase;
  weather: WeatherKind;
  weatherTimer: number;
  pagesCollected: number;
  gateUnlocked: boolean;
  damageTaken: number;
  passoutCount: number;
  bunniesKilled: number;
  creativeMode: boolean;
  roomCode: string;
  localPlayerName: string;
  player: PlayerState;
  inventory: Record<string, number>;
  craftedCounts: Record<string, number>;
  pages: PageCollectible[];
  pickups: SupplyPickup[];
  resourceNodes: ResourceNode[];
  animals: AnimalState[];
  structures: BuiltStructure[];
  wires?: PowerWire[];
  enemies: EnemyState[];
}

export interface SaveSlot {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  runId: string;
  summary: SaveSlotSummary;
  payload: SaveSlotPayload;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function createSavePayload(state: SimulationState, runId: string): SaveSlotPayload {
  return {
    version: 1,
    runId,
    elapsedTime: state.elapsedTime,
    timeOfDay: state.timeOfDay,
    dayCount: state.dayCount,
    timePhase: state.timePhase,
    weather: state.weather,
    weatherTimer: state.weatherTimer,
    pagesCollected: state.pagesCollected,
    gateUnlocked: state.gateUnlocked,
    damageTaken: state.damageTaken,
    passoutCount: state.passoutCount,
    bunniesKilled: state.bunniesKilled,
    creativeMode: state.creativeMode,
    roomCode: state.roomCode,
    localPlayerName: state.localPlayerName,
    player: cloneJson(state.player),
    inventory: { ...state.inventory },
    craftedCounts: { ...state.craftedCounts },
    pages: cloneJson(state.pages),
    pickups: cloneJson(state.pickups),
    // Keep core sector resource nodes & animals (outer chunk nodes regenerate deterministically from player coords)
    resourceNodes: cloneJson(state.resourceNodes.filter((n) => !n.id.startsWith('chunk-'))),
    animals: cloneJson(state.animals.filter((a) => !a.id.startsWith('chunk-'))),
    structures: cloneJson(state.structures),
    wires: cloneJson(state.wires),
    enemies: cloneJson(state.enemies).map((e) => ({
      ...e,
      hasAttackToken: false,
      hitFlashTimer: 0,
    })),
  };
}

export function buildSaveSummary(state: SimulationState): SaveSlotSummary {
  return {
    dayCount: state.dayCount,
    formattedClock: formatGameClock(state.timeOfDay),
    weather: state.weather,
    pagesCollected: state.pagesCollected,
    totalPages: state.totalPages,
    hp: Math.round(state.player.hp),
    maxHp: state.player.maxHp,
    bloodPct: Math.round(state.player.bloodPct),
    creativeMode: state.creativeMode,
    structuresCount: state.structures.length,
    elapsedSeconds: Math.floor(state.elapsedTime),
  };
}

export function loadSaveSlots(storage: StorageLike | null = getDefaultStorage()): SaveSlot[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is SaveSlot => Boolean(s && typeof s.id === 'string' && s.payload))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function persistSaveSlots(slots: SaveSlot[], storage: StorageLike | null = getDefaultStorage()): SaveSlot[] {
  const sorted = [...slots].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_SAVE_SLOTS);
  if (storage) {
    try {
      storage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(sorted));
    } catch {
      // Ignore storage quota errors
    }
  }
  return sorted;
}

export function saveNewSlot(
  state: SimulationState,
  name: string,
  runId: string,
  storage: StorageLike | null = getDefaultStorage(),
  nowMs = Date.now(),
): { slots: SaveSlot[]; slot: SaveSlot } {
  const existing = loadSaveSlots(storage);
  const cleanedName =
    name.trim().slice(0, 40) ||
    `Day ${state.dayCount} · ${formatGameClock(state.timeOfDay)} (${state.pagesCollected}/${state.totalPages} Pages)`;

  const slot: SaveSlot = {
    id: `save-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanedName,
    createdAt: nowMs,
    updatedAt: nowMs,
    runId,
    summary: buildSaveSummary(state),
    payload: createSavePayload(state, runId),
  };

  const slots = persistSaveSlots([slot, ...existing], storage);
  return { slots, slot };
}

export function replaceSaveSlot(
  slotId: string,
  state: SimulationState,
  runId: string,
  overrideName?: string,
  storage: StorageLike | null = getDefaultStorage(),
  nowMs = Date.now(),
): { slots: SaveSlot[]; slot: SaveSlot | null } {
  const existing = loadSaveSlots(storage);
  const idx = existing.findIndex((s) => s.id === slotId);
  if (idx < 0) return { slots: existing, slot: null };

  const prev = existing[idx];
  const updated: SaveSlot = {
    ...prev,
    name: overrideName?.trim() ? overrideName.trim().slice(0, 40) : prev.name,
    updatedAt: nowMs,
    runId,
    summary: buildSaveSummary(state),
    payload: createSavePayload(state, runId),
  };

  const next = [...existing];
  next[idx] = updated;
  return { slots: persistSaveSlots(next, storage), slot: updated };
}

export function deleteSaveSlot(
  slotId: string,
  storage: StorageLike | null = getDefaultStorage(),
): SaveSlot[] {
  const existing = loadSaveSlots(storage);
  const next = existing.filter((s) => s.id !== slotId);
  return persistSaveSlots(next, storage);
}

export function restoreSimulationFromSave(
  payload: SaveSlotPayload,
  bestPages = 0,
  bestTimeSeconds: number | null = null,
): SimulationState {
  const layout = generateWorldLayout();
  const colliders = [...layout.colliders];
  const structures = cloneJson(payload.structures || []);
  const wires = cloneJson(payload.wires || []);

  for (const st of structures) {
    if (
      st.kind === 'wall' ||
      st.kind === 'pillar' ||
      st.kind === 'chest' ||
      st.kind === 'fountain' ||
      st.kind === 'computer' ||
      st.kind === 'generator'
    ) {
      const colHeight =
        st.kind === 'pillar' ? FLOOR_HEIGHT : st.kind === 'wall' ? 2.75 : st.kind === 'generator' ? 1.45 : 1.6;
      colliders.push({
        id: `col-${st.id}`,
        x: st.x,
        z: st.z,
        radius: st.radius,
        kind: 'structure',
        y: st.y,
        height: colHeight,
      });
    }
  }

  const player = cloneJson(payload.player);
  player.passedOutTimer = 0;
  player.passoutReason = null;
  player.hurtCooldown = 0.6;
  player.attackCooldown = 0;
  player.attackSwingTimer = 0;
  player.buildFloorLevel = player.buildFloorLevel ?? 0;
  player.wireMode = false;
  player.creativeMode = Boolean(payload.creativeMode);
  player.anatomy = ensureAnatomyState(player.anatomy);

  const pages = cloneJson(payload.pages);
  const collectedCount = pages.filter((p) => p.collected).length;

  const restored: SimulationState = {
    phase: 'playing',
    outcome: 'none',
    deathReason: null,
    elapsedTime: payload.elapsedTime ?? 0,
    timeOfDay: payload.timeOfDay ?? 19.0,
    dayCount: payload.dayCount ?? 1,
    timePhase: payload.timePhase ?? getTimePhase(payload.timeOfDay ?? 19.0),
    weather: payload.weather ?? 'clear',
    weatherTimer: payload.weatherTimer ?? 0,
    lightningFlash: 0,
    hitstopTimer: 0,
    defeatDelayTimer: 0,
    trauma: 0,
    pagesCollected: collectedCount,
    totalPages: pages.length,
    gateUnlocked: Boolean(payload.gateUnlocked || collectedCount >= pages.length),
    nearestThreatDist: 45,
    staticIntensity: 0,
    activePrompt: null,
    lastCollectedTitle: null,
    lastCollectedTimer: 0,
    statusToast: '💾 SAVE LOADED — WELCOME BACK TO PINEWOOD SECTOR 4!',
    statusToastTimer: 3.4,
    bestPages: Math.max(bestPages, collectedCount),
    bestTimeSeconds,
    damageTaken: payload.damageTaken ?? 0,
    passoutCount: payload.passoutCount ?? 0,
    bunniesKilled: payload.bunniesKilled ?? 0,
    creativeMode: Boolean(payload.creativeMode),
    inventory: { ...(payload.inventory || {}) },
    craftedCounts: { ...(payload.craftedCounts || {}) },
    player,
    pages,
    pickups: cloneJson(payload.pickups || []),
    resourceNodes: cloneJson(payload.resourceNodes || []),
    animals: cloneJson(payload.animals || []),
    structures,
    wires,
    wiringFromId: null,
    darts: [],
    remotePlayers: [],
    roomCode: payload.roomCode || 'FOREST-1',
    multiplayerConnected: false,
    localPlayerId: `p-${Math.random().toString(36).slice(2, 9)}`,
    localPlayerName: payload.localPlayerName || 'poolBidd',
    activeChestId: null,
    activeComputerId: null,
    activeChunkKeys: [],
    buildPreviewValid: false,
    buildPreviewNearRiver: false,
    enemies: cloneJson(payload.enemies || []),
    hazardRings: [],
    colliders,
  };

  syncInfiniteChunksInState(restored);
  return restored;
}
