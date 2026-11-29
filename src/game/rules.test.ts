import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSimulationState,
  isPointInFlashlightBeam,
  stepSimulation,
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

test('watcher freezes inside flashlight cone and stalks outside beam', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.elapsedTime = 15; // past opening grace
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

test('crawler enters windup telegraph before lunging', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.elapsedTime = 15;
  const crawler = state.enemies.find((e) => e.kind === 'crawler')!;
  crawler.x = state.player.x + 10;
  crawler.z = state.player.z;

  const events = stepSimulation(state, emptyInput(), 1 / 60);
  assert.equal(crawler.state, 'windup');
  assert.ok(events.some((e) => e.type === 'enemy_telegraph'));

  for (let i = 0; i < 40; i++) {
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
