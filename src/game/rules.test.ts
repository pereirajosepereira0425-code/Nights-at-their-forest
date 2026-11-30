import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS_CATALOG } from './catalogMaterials';
import {
  applyIncomingMedicalAction,
  applyPlayerDamage,
  createInitialSimulationState,
  cycleWeather,
  isPointInFlashlightBeam,
  resolveCircleCollisions,
  rollNightWeather,
  stepSimulation,
  syncInfiniteChunksInState,
  toggleCreativeMode,
  useMedicalTool,
} from './rules';
import {
  EXTRACTION_GATE,
  INITIAL_PAGES,
  SPAWN_POINT,
  generateWorldLayout,
  groundHeightAt,
} from './worldData';
import type { InputState } from './types';

function emptyInput(): InputState {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jumpJustPressed: false,
    jumpHeld: false,
    flashlightJustPressed: false,
    interactJustPressed: false,
    turnLeft: false,
    turnRight: false,
  };
}

test('spawn point and all landmarks have clear paths without overlapping colliders', () => {
  const layout = generateWorldLayout();
  for (const c of layout.colliders) {
    const distToSpawn = Math.hypot(c.x - SPAWN_POINT.x, c.z - SPAWN_POINT.z);
    assert.ok(distToSpawn > c.radius + 1.2, `Collider ${c.id} overlaps spawn`);
  }
  for (const page of INITIAL_PAGES) {
    for (const c of layout.colliders) {
      const d = Math.hypot(c.x - page.x, c.z - page.z);
      assert.ok(d > c.radius + 0.5, `Collider ${c.id} blocks page ${page.id}`);
    }
  }
});

test('game survives initial 5 seconds idle without player death', () => {
  const state = createInitialSimulationState();
  state.phase = 'playing';
  const idle = emptyInput();
  for (let i = 0; i < 300; i++) {
    stepSimulation(state, idle, 1 / 60);
  }
  assert.equal(state.phase, 'playing');
  assert.equal(state.player.hp, state.player.maxHp);
  assert.equal(state.player.grounded, true);
});

test('player movement, sprint stamina drain, and jump coyote/buffer work deterministically', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  const startZ = state.player.z;

  const sprintFwd = { ...emptyInput(), forward: true, sprint: true };
  for (let i = 0; i < 30; i++) {
    stepSimulation(state, sprintFwd, 1 / 60);
  }
  assert.ok(state.player.z < startZ - 3.5, 'Player should move forward along -Z');
  assert.ok(state.player.stamina < 100, 'Sprinting should drain stamina');

  const jumpInput = { ...emptyInput(), jumpJustPressed: true, jumpHeld: true };
  const events = stepSimulation(state, jumpInput, 1 / 60);
  assert.ok(events.some((e) => e.type === 'jump'));
  assert.equal(state.player.grounded, false);
  assert.ok(state.player.y > groundHeightAt(state.player.x, state.player.z));
});

test('analog mobile thumbstick moveX and moveY steer player relative to camera yaw', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.player.yaw = 0;
  const startX = state.player.x;
  const startZ = state.player.z;

  const stickInput = { ...emptyInput(), moveX: 0.8, moveY: 0.6 };
  for (let i = 0; i < 20; i++) {
    stepSimulation(state, stickInput, 1 / 60);
  }
  assert.ok(state.player.x > startX + 0.8, 'Positive moveX should strafe right');
  assert.ok(state.player.z < startZ - 0.6, 'Positive moveY should move forward along -Z');
});

test('initial state starts clear and calm with distant enemies outside spawn safe zone', () => {
  const state = createInitialSimulationState(0, null, []);
  assert.equal(state.weather, 'clear');
  for (const e of state.enemies) {
    const dist = Math.hypot(e.x - state.player.x, e.z - state.player.z);
    assert.ok(dist > 45, `Enemy ${e.id} should start far from spawn (got ${dist.toFixed(1)}m)`);
  }

  // Rolling night weather at 1/150 probability: 0.5 -> clear, 0.001 -> weather
  const stayClear = rollNightWeather(state, () => 0.5);
  assert.equal(stayClear, 'clear');
  assert.equal(state.weather, 'clear');

  const triggerWeather = rollNightWeather(state, () => 0.001);
  assert.notEqual(triggerWeather, 'clear');
  assert.equal(state.weather, triggerWeather);
});

test('watcher freezes inside flashlight cone and stalks outside beam outside safe zone', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.elapsedTime = 28; // past 25s opening grace
  state.player.x = 26;
  state.player.z = 26; // outside 14m campfire safe zone
  const watcher = state.enemies.find((e) => e.kind === 'watcher')!;
  watcher.x = state.player.x;
  watcher.z = state.player.z - 10; // directly in front of player (yaw=0 -> -Z)

  assert.equal(
    isPointInFlashlightBeam(
      state.player.x,
      state.player.z,
      state.player.yaw,
      true,
      100,
      watcher.x,
      watcher.z,
    ),
    true,
  );

  const events = stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(watcher.state, 'frozen');
  assert.ok(events.some((e) => e.type === 'enemy_freeze'));

  // Turn flashlight off -> watcher resumes stalking
  state.player.flashlightOn = false;
  for (let i = 0; i < 65; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(watcher.state, 'stalk');
  assert.ok(watcher.z > state.player.z - 10, 'Watcher should advance toward player in the dark');
});

test('crawler enters windup telegraph before lunging outside safe zone', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.elapsedTime = 28;
  state.player.x = 28;
  state.player.z = -20; // outside 14m campfire safe zone
  const crawler = state.enemies.find((e) => e.kind === 'crawler')!;
  crawler.x = state.player.x + 10;
  crawler.z = state.player.z;
  crawler.attackCooldown = 0;

  const events = stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(crawler.state, 'windup');
  assert.ok(events.some((e) => e.type === 'enemy_telegraph'));

  for (let i = 0; i < 45; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(crawler.state, 'lunge');
});

test('collecting all 6 pages unlocks extraction gate and triggers victory', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';

  for (const page of state.pages) {
    state.player.x = page.x;
    state.player.z = page.z;
    stepSimulation(state, emptyInput(), 1 / 60);
  }

  assert.equal(state.pagesCollected, 6);
  assert.equal(state.gateUnlocked, true);

  state.player.x = EXTRACTION_GATE.x;
  state.player.z = EXTRACTION_GATE.z;
  const events = stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(state.phase, 'gameover');
  assert.equal(state.outcome, 'victory');
  assert.ok(events.some((e) => e.type === 'victory'));
});

test('lethal hazard damage triggers defeat gameover after defeat beat', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.elapsedTime = 15;
  state.player.hp = 1;
  state.hazardRings.push({
    id: 'test-ring',
    x: state.player.x,
    z: state.player.z,
    radius: 3,
    timer: 0.01,
    duration: 0.8,
    exploded: false,
  });

  stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(state.player.hp, 0);
  assert.ok(state.defeatDelayTimer > 0);

  for (let i = 0; i < 45; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(state.phase, 'gameover');
  assert.equal(state.outcome, 'defeat');
});

test('hunger, thirst, sanity, and energy drain in darkness and trigger pass-out at 0 energy or low hunger/thirst', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.player.x = 28;
  state.player.z = 28;
  state.player.flashlightOn = false;

  const sprintInput = { ...emptyInput(), forward: true, sprint: true };
  for (let i = 0; i < 60; i++) {
    stepSimulation(state, sprintInput, 1 / 60);
  }
  assert.ok(state.player.hunger < 100, 'Hunger should decrease over time');
  assert.ok(state.player.thirst < 100, 'Thirst should decrease over time');
  assert.ok(state.player.sanity < 100, 'Sanity should decrease in darkness');
  assert.ok(state.player.energy < 100, 'Energy should decrease while sprinting');

  // Force low energy -> triggers passout blackout and wakes back up with recovered baseline
  state.player.energy = 0;
  const passEvents = stepSimulation(state, emptyInput(), 1 / 60);
  assert.ok(passEvents.some((e) => e.type === 'player_passout'));
  assert.ok(state.player.passedOutTimer > 0);
  assert.equal(state.passoutCount, 1);

  for (let i = 0; i < 200; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(state.player.passedOutTimer, 0);
  assert.ok(state.player.energy >= 35, 'Player wakes up with recovered energy');

  // Force low hunger + thirst -> triggers passout too
  state.player.passoutCooldown = 0;
  state.player.hunger = 6;
  state.player.thirst = 7;
  const starveEvents = stepSimulation(state, emptyInput(), 1 / 60);
  assert.ok(starveEvents.some((e) => e.type === 'player_passout'));
  assert.equal(state.passoutCount, 2);
});

test('infinite wilderness allows walking past main sector and dynamically streams/unloads outer chunks', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';

  // Ensure no circular hard-clamp at 72m
  const resolved = resolveCircleCollisions(145, -132, 0.55, state.colliders);
  assert.equal(resolved.x, 145);
  assert.equal(resolved.z, -132);

  state.player.x = 120;
  state.player.z = 120;
  const loaded = syncInfiniteChunksInState(state);
  assert.ok(loaded.loadedKeys.length > 0, 'Outer chunks should stream near x=120,z=120');
  const farKeys = [...state.activeChunkKeys];

  // Move far away to a distant quadrant -> previous chunks unload and new ones load
  state.player.x = 320;
  state.player.z = 320;
  const shifted = syncInfiniteChunksInState(state);
  assert.ok(shifted.unloadedKeys.some((k) => farKeys.includes(k)), 'Old distant chunks should unload');
  assert.ok(shifted.loadedKeys.length > 0, 'New chunks around player should load');
});

test('creative mode grants invincibility and unlocks all 300 materials and 500 craftables', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  toggleCreativeMode(state, true);

  assert.equal(state.creativeMode, true);
  assert.equal(state.inventory[MATERIALS_CATALOG[0].id], 999);
  assert.equal(state.craftedCounts['rec_starter_chrome_computer'], 99);
  assert.equal(state.craftedCounts['rec_med_defibrillator'], 99);

  const hpBefore = state.player.hp;
  applyPlayerDamage(state, 3, 10, 10, []);
  assert.equal(state.player.hp, hpBefore, 'Creative mode must block all damage');
});

test('high heart BPM triggers cardiac arrest death and active bleeding drains blood to exsanguination', () => {
  // 1) Heart Attack (>200 BPM sustained >= 2.5s)
  const heartState = createInitialSimulationState(0, null, []);
  heartState.phase = 'playing';
  heartState.elapsedTime = 30;
  heartState.player.x = 26;
  heartState.player.z = 26;
  heartState.player.heartBpm = 205;
  heartState.player.bloodPct = 35;
  heartState.player.sanity = 10;
  heartState.player.bodyParts.torso.torn = true;
  heartState.player.bodyParts.torso.bleeding = true;
  let sawHeartAttack = false;
  for (let i = 0; i < 60 * 4; i++) {
    const ev = stepSimulation(heartState, { ...emptyInput(), forward: true, sprint: true }, 1 / 60);
    if (ev.some((e) => e.type === 'heart_attack')) {
      sawHeartAttack = true;
      break;
    }
  }
  assert.equal(sawHeartAttack, true);
  assert.equal(heartState.player.heartStopped, true);

  // 2) Blood Loss Death (<= 15% blood while bleeding)
  const bleedState = createInitialSimulationState(0, null, []);
  bleedState.phase = 'playing';
  bleedState.player.x = 26;
  bleedState.player.z = 26;
  bleedState.player.bloodPct = 16;
  bleedState.player.bodyParts.leftArm.bleeding = true;
  let sawBloodDeath = false;
  for (let i = 0; i < 120; i++) {
    const ev = stepSimulation(bleedState, emptyInput(), 1 / 60);
    if (ev.some((e) => e.type === 'blood_loss_death')) {
      sawBloodDeath = true;
      break;
    }
  }
  assert.equal(sawBloodDeath, true);
  assert.ok(bleedState.player.bloodPct <= 15);
});

test('medical tools follow IRL self-use vs teammate-only rules and heal bones, blood, heart, and prosthetics', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  for (const id of [
    'bandage',
    'splint',
    'blood_bag',
    'defibrillator',
    'heal_dart',
    'adrenaline',
    'medkit',
    'stitch_kit',
    'prosthetic_leg',
  ]) {
    state.craftedCounts[`rec_med_${id}`] = 2;
  }

  // Self-use blocked for Defib, Adrenaline, Stitch Kit IRL
  assert.equal(useMedicalTool(state, 'defibrillator', undefined, 'self').ok, false);
  assert.equal(useMedicalTool(state, 'adrenaline', undefined, 'self').ok, false);
  assert.equal(useMedicalTool(state, 'stitch_kit', undefined, 'self').ok, false);

  // Self-use works for Bandage, Splint, Blood Bag, Medkit, and Prosthetic Leg (if blood >= 50%)
  state.player.bodyParts.leftLeg.bleeding = true;
  state.player.bodyParts.leftLeg.broken = true;
  state.player.bodyParts.leftLeg.torn = true;
  state.player.bloodPct = 35;

  assert.equal(useMedicalTool(state, 'prosthetic_leg', 'leftLeg', 'self').ok, false, 'Prosthetic requires >=50% blood');
  assert.equal(useMedicalTool(state, 'bandage', 'leftLeg', 'self').ok, true);
  assert.equal(state.player.bodyParts.leftLeg.bleeding, false);

  assert.equal(useMedicalTool(state, 'splint', 'leftLeg', 'self').ok, true);
  assert.equal(state.player.bodyParts.leftLeg.broken, false);

  assert.equal(useMedicalTool(state, 'blood_bag', undefined, 'self').ok, true);
  assert.ok(state.player.bloodPct >= 70);

  assert.equal(useMedicalTool(state, 'prosthetic_leg', 'leftLeg', 'self').ok, true);
  assert.equal(state.player.bodyParts.leftLeg.prosthetic, true);
  assert.equal(state.player.bodyParts.leftLeg.torn, false);

  // Heal dart spawns projectile in world
  const dartRes = useMedicalTool(state, 'heal_dart', undefined, 'self');
  assert.equal(dartRes.ok, true);
  assert.equal(state.darts.length, 1);

  // Co-op teammate usage: Stitch Kit requires proximity <= 3.5m; Adrenaline requires teammate blood >= 45%
  state.remotePlayers.push({
    id: 'ally-1',
    name: 'Friend',
    x: state.player.x + 8,
    y: state.player.y,
    z: state.player.z,
    yaw: 0,
    hp: 0,
    maxHp: 5,
    bloodPct: 30,
    heartBpm: 0,
    heartStopped: true,
    downed: true,
    passedOut: false,
    walkDistance: 0,
    isMoving: false,
    isSprinting: false,
    flashlightOn: true,
    bodyParts: state.player.bodyParts,
    lastSeen: Date.now(),
  });
  assert.equal(useMedicalTool(state, 'stitch_kit', 'rightArm', 'ally-1').ok, false, 'Too far (>3.5m) for Stitch Kit');
  state.remotePlayers[0].x = state.player.x + 1.5;
  assert.equal(useMedicalTool(state, 'adrenaline', undefined, 'ally-1').ok, false, 'Teammate needs blood bag before adrenaline');
  state.remotePlayers[0].bloodPct = 65;
  assert.equal(useMedicalTool(state, 'adrenaline', undefined, 'ally-1').ok, true);
  assert.equal(useMedicalTool(state, 'defibrillator', undefined, 'ally-1').ok, true);
  assert.equal(useMedicalTool(state, 'stitch_kit', 'rightArm', 'ally-1').ok, true);

  // Receiving defibrillator + stitch kit + adrenaline from teammate
  state.player.heartStopped = true;
  state.player.downed = true;
  state.player.bodyParts.rightArm.torn = true;
  applyIncomingMedicalAction(state, 'defibrillator', 'Friend');
  assert.equal(state.player.heartStopped, false);
  assert.equal(state.player.downed, false);
  applyIncomingMedicalAction(state, 'stitch_kit', 'Friend', 'rightArm');
  assert.equal(state.player.bodyParts.rightArm.torn, false);
});

test('red moon weather spawns extra monsters, boosts speed & 2x damage, and cleans up on clear', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  const baseCount = state.enemies.length;

  cycleWeather(state, 'red_moon');
  assert.equal(state.weather, 'red_moon');
  const redMoonSpawns = state.enemies.filter((e) => e.id.startsWith('redmoon-'));
  assert.equal(redMoonSpawns.length, 3, 'Red Moon must spawn 3 additional crimson monsters');
  assert.equal(state.enemies.length, baseCount + 3);

  // Move player & watcher outside safe zone and test 2 HP windup hit under Red Moon
  state.player.x = 28;
  state.player.z = 28;
  state.player.flashlightOn = false;
  state.player.hp = 5;
  state.player.hurtCooldown = 0;
  const watcher = state.enemies.find((e) => e.kind === 'watcher')!;
  watcher.x = state.player.x;
  watcher.z = state.player.z + 1.5;
  watcher.state = 'windup';
  watcher.stateTimer = 0.01;
  watcher.hasAttackToken = true;

  stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(state.player.hp, 3, 'Red Moon hits must deal 2 HP (2x lethality)');

  // Clearing weather despawns dynamic Red Moon monsters
  cycleWeather(state, 'clear');
  assert.equal(state.enemies.filter((e) => e.id.startsWith('redmoon-')).length, 0);
  assert.equal(state.enemies.length, baseCount);
});

test('interactive prompts show both PC and Mobile controls', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  const node = state.resourceNodes[0];
  state.player.x = node.x;
  state.player.z = node.z + 1.2;

  stepSimulation(state, emptyInput(), 1 / 60);
  assert.ok(state.activePrompt?.includes('PC: [E]'), 'Prompt must state PC control');
  assert.ok(state.activePrompt?.includes('Mobile: [USE]'), 'Prompt must state Mobile control');
});

