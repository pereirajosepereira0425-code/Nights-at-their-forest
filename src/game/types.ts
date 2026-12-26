import type {
  AnatomyPartDamage,
  CorpseState,
  PlayerAnatomyState,
} from './humanAnatomy';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'none' | 'victory' | 'defeat';

export type QualityPreset = 'high' | 'low';

export type PcOsMode = 'website' | 'windows10';

export type ComputerSetupTier = 'poor' | 'budget' | 'mid' | 'rich' | 'filthy_rich';

export type EnemyKind = 'watcher' | 'crawler' | 'wisp';

export type TimePhase = 'day' | 'dusk' | 'night' | 'dawn';

export type WeatherKind = 'clear' | 'rain' | 'thunderstorm' | 'snow' | 'summer' | 'red_moon';

export type MaterialCategory =
  | 'wood'
  | 'stone'
  | 'metal'
  | 'botanical'
  | 'fungi'
  | 'animal'
  | 'water'
  | 'fabric'
  | 'occult'
  | 'tech';

export interface MaterialDef {
  id: string;
  name: string;
  category: MaterialCategory;
  tier: 1 | 2 | 3 | 4;
  color: string;
  emoji: string;
  description: string;
}

export type RecipeCategory =
  | 'weapon'
  | 'wall'
  | 'chest'
  | 'water'
  | 'food'
  | 'trap'
  | 'torch'
  | 'power'
  | 'gear'
  | 'tool'
  | 'medical';

export type StructureKind =
  | 'wall'
  | 'floor'
  | 'stairs'
  | 'pillar'
  | 'chest'
  | 'fountain'
  | 'purifier'
  | 'campfire'
  | 'torch'
  | 'trap'
  | 'computer'
  | 'generator'
  | 'light';

export interface PowerWire {
  id: string;
  fromId: string;
  toId: string;
  ownerId?: string;
}

export type BodyPartId =
  | 'head'
  | 'torso'
  | 'leftArm'
  | 'rightArm'
  | 'leftLeg'
  | 'rightLeg';

export interface BodyPartState {
  id: BodyPartId;
  label: string;
  hp: number;
  bleeding: boolean;
  broken: boolean;
  torn: boolean;
  prosthetic: boolean;
}

export type MedicalToolId =
  | 'bandage'
  | 'splint'
  | 'blood_bag'
  | 'defibrillator'
  | 'heal_dart'
  | 'adrenaline'
  | 'medkit'
  | 'stitch_kit'
  | 'prosthetic_leg';

export interface RecipeIngredient {
  materialId: string;
  count: number;
}

export interface CraftRecipe {
  id: string;
  name: string;
  category: RecipeCategory;
  tier: 1 | 2 | 3 | 4;
  ingredients: RecipeIngredient[];
  emoji: string;
  description: string;
  placeableKind?: StructureKind;
  weaponDamage?: number;
  weaponRange?: number;
  healHp?: number;
  restoreHunger?: number;
  restoreThirst?: number;
  restoreEnergy?: number;
  restoreSanity?: number;
  batteryBoost?: number;
  speedBoostSec?: number;
  isPurifier?: boolean;
  isWireTool?: boolean;
  craftYield?: number;
  lightColorHex?: number;
  medicalTool?: MedicalToolId;
  selfUsable?: boolean;
  setupTier?: ComputerSetupTier;
}

export type ResourceNodeKind =
  | 'timber'
  | 'ore'
  | 'herb'
  | 'fungi'
  | 'scrap'
  | 'riverbank'
  | 'crate';

export interface ResourceNode {
  id: string;
  kind: ResourceNodeKind;
  name: string;
  x: number;
  z: number;
  drops: string[];
  remaining: number;
  maxRemaining: number;
  respawnTimer: number;
}

export type AnimalKind = 'bunny' | 'fox' | 'stag';

export interface AnimalState {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  fleeTimer: number;
  hopPhase: number;
  patrolAngle: number;
  homeX: number;
  homeZ: number;
  hitFlashTimer: number;
}

export interface BuiltStructure {
  id: string;
  recipeId: string;
  name: string;
  kind: StructureKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  radius: number;
  tier: number;
  connectedToRiver: boolean;
  purified: boolean;
  hp: number;
  maxHp: number;
  chestItems: Record<string, number>;
  triggered?: boolean;
  powered?: boolean;
  ownerId?: string;
}

export interface DartProjectile {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  senderId: string;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  bloodPct: number;
  heartBpm: number;
  heartStopped: boolean;
  downed: boolean;
  passedOut: boolean;
  walkDistance: number;
  isMoving: boolean;
  isSprinting: boolean;
  flashlightOn: boolean;
  bodyParts: Record<BodyPartId, BodyPartState>;
  lastSeen: number;
}

export type EnemyBehaviorState =
  | 'patrol'
  | 'stalk'
  | 'frozen'
  | 'windup'
  | 'lunge'
  | 'orbit'
  | 'recover'
  | 'cooldown';

export interface CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'tree' | 'rock' | 'structure';
  y?: number;
  height?: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  x: number;
  z: number;
  kind: 'campfire' | 'watchtower' | 'cabin' | 'well' | 'radiotower' | 'altar';
}

export interface PageCollectible {
  id: string;
  index: number;
  title: string;
  hint: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface SupplyPickup {
  id: string;
  kind: 'battery' | 'cola' | 'ration' | 'water';
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

export interface HazardRing {
  id: string;
  x: number;
  z: number;
  radius: number;
  timer: number;
  duration: number;
  exploded: boolean;
}

export interface EnemyState {
  id: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  state: EnemyBehaviorState;
  stateTimer: number;
  beamExposure: number;
  attackCooldown: number;
  patrolIndex: number;
  orbitAngle: number;
  orbitDir: number;
  lungeDirX: number;
  lungeDirZ: number;
  hasAttackToken: boolean;
  hitFlashTimer: number;
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  pitch: number;
  facingYaw: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  staminaExhausted: boolean;
  hunger: number;
  thirst: number;
  sanity: number;
  energy: number;
  passedOutTimer: number;
  passoutCooldown: number;
  passoutReason: string | null;
  battery: number;
  maxBattery: number;
  flashlightOn: boolean;
  speedBoostTimer: number;
  hurtCooldown: number;
  walkDistance: number;
  isMoving: boolean;
  isSprinting: boolean;
  squashX: number;
  squashY: number;
  equippedWeaponId: string | null;
  equippedWeaponDamage: number;
  equippedWeaponRange: number;
  attackCooldown: number;
  attackSwingTimer: number;
  buildMode: boolean;
  selectedBuildRecipeId: string | null;
  buildFloorLevel: number;
  wireMode: boolean;
  frostbite: number;
  nearHeatSource: boolean;
  creativeMode: boolean;
  heartBpm: number;
  cardiacOverloadTimer: number;
  heartStopped: boolean;
  bloodPct: number;
  downed: boolean;
  bodyParts: Record<BodyPartId, BodyPartState>;
  anatomy: PlayerAnatomyState;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  moveX?: number;
  moveY?: number;
  sprint: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  flashlightJustPressed: boolean;
  interactJustPressed: boolean;
  attackJustPressed?: boolean;
  buildConfirmJustPressed?: boolean;
  turnLeft: boolean;
  turnRight: boolean;
}

export type SimEventType =
  | 'footstep'
  | 'jump'
  | 'land'
  | 'flashlight_toggle'
  | 'page_collect'
  | 'pickup_battery'
  | 'pickup_cola'
  | 'pickup_ration'
  | 'pickup_water'
  | 'enemy_telegraph'
  | 'enemy_freeze'
  | 'player_hurt'
  | 'player_passout'
  | 'gate_unlock'
  | 'gather_material'
  | 'craft_item'
  | 'place_structure'
  | 'hunter_swing'
  | 'animal_hit'
  | 'animal_kill'
  | 'water_poison'
  | 'water_purified'
  | 'purifier_attached'
  | 'thunder_strike'
  | 'red_moon_rise'
  | 'frostbite_damage'
  | 'heart_attack'
  | 'blood_loss_death'
  | 'medical_use'
  | 'heal_dart_fire'
  | 'open_computer'
  | 'wire_connected'
  | 'generator_toggle'
  | 'victory'
  | 'defeat';

export interface SimEvent {
  type: SimEventType;
  x?: number;
  y?: number;
  z?: number;
  amount?: number;
  label?: string;
}

export interface SimulationState {
  phase: GamePhase;
  outcome: GameOutcome;
  deathReason: string | null;
  elapsedTime: number;
  timeOfDay: number;
  dayCount: number;
  timePhase: TimePhase;
  weather: WeatherKind;
  weatherTimer: number;
  lightningFlash: number;
  hitstopTimer: number;
  defeatDelayTimer: number;
  trauma: number;
  pagesCollected: number;
  totalPages: number;
  gateUnlocked: boolean;
  nearestThreatDist: number;
  staticIntensity: number;
  activePrompt: string | null;
  lastCollectedTitle: string | null;
  lastCollectedTimer: number;
  statusToast: string | null;
  statusToastTimer: number;
  bestPages: number;
  bestTimeSeconds: number | null;
  damageTaken: number;
  passoutCount: number;
  bunniesKilled: number;
  creativeMode: boolean;
  inventory: Record<string, number>;
  craftedCounts: Record<string, number>;
  player: PlayerState;
  pages: PageCollectible[];
  pickups: SupplyPickup[];
  resourceNodes: ResourceNode[];
  animals: AnimalState[];
  structures: BuiltStructure[];
  wires: PowerWire[];
  wiringFromId: string | null;
  darts: DartProjectile[];
  remotePlayers: RemotePlayerState[];
  roomCode: string;
  multiplayerConnected: boolean;
  localPlayerId: string;
  localPlayerName: string;
  activeChestId: string | null;
  activeComputerId: string | null;
  activeChunkKeys: string[];
  buildPreviewValid: boolean;
  buildPreviewNearRiver: boolean;
  enemies: EnemyState[];
  hazardRings: HazardRing[];
  colliders: CircleCollider[];
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  deathReason: string | null;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  thirst: number;
  sanity: number;
  energy: number;
  passedOut: boolean;
  passoutReason: string | null;
  battery: number;
  maxBattery: number;
  darkAdaptation: number;
  flashlightOn: boolean;
  speedBoostActive: boolean;
  pagesCollected: number;
  totalPages: number;
  gateUnlocked: boolean;
  elapsedSeconds: number;
  timeOfDay: number;
  dayCount: number;
  timePhase: TimePhase;
  formattedClock: string;
  weather: WeatherKind;
  frostbite: number;
  nearHeatSource: boolean;
  lightningFlash: number;
  nearestThreatDist: number;
  staticIntensity: number;
  activePrompt: string | null;
  lastCollectedTitle: string | null;
  statusToast: string | null;
  compassBearingRad: number;
  targetLabel: string;
  targetDistance: number;
  damageTaken: number;
  passoutCount: number;
  bunniesKilled: number;
  animalsAlive: number;
  bestPages: number;
  bestTimeSeconds: number | null;
  firstPerson: boolean;
  muted: boolean;
  quality: QualityPreset;
  creativeMode: boolean;
  heartBpm: number;
  heartStopped: boolean;
  bloodPct: number;
  downed: boolean;
  bodyParts: Record<BodyPartId, BodyPartState>;
  anatomyTotalParts: number;
  anatomyDamagedCount: number;
  anatomyVitalDamagedCount: number;
  anatomyDamagedMap: Record<number, AnatomyPartDamage>;
  anatomyCorpseState: CorpseState;
  anatomyLastDamagedPartIndex: number | null;
  inventory: Record<string, number>;
  craftedCounts: Record<string, number>;
  totalMaterialsFound: number;
  totalMaterialsCatalog: number;
  totalCraftablesCatalog: number;
  equippedWeaponId: string | null;
  equippedWeaponName: string | null;
  buildMode: boolean;
  selectedBuildRecipeId: string | null;
  selectedBuildName: string | null;
  buildFloorLevel: number;
  targetBuildStory: number;
  buildPreviewValid: boolean;
  buildPreviewNearRiver: boolean;
  wireMode: boolean;
  wiringFromId: string | null;
  wireCount: number;
  lightsCount: number;
  poweredLightsCount: number;
  generatorsCount: number;
  structures: BuiltStructure[];
  wires: PowerWire[];
  activeChestId: string | null;
  activeComputerId: string | null;
  remotePlayers: RemotePlayerState[];
  roomCode: string;
  multiplayerConnected: boolean;
  localPlayerName: string;
  distanceFromCamp: number;
  activeChunksCount: number;
}
