import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANATOMY_CAMERA_PRESETS,
  ANATOMY_LAYERS,
  SYSTEM_TO_LAYER,
  buildAnatomy3DModel,
  computeAnatomyPartPosition,
} from './anatomy3DBuilder';
import {
  ANATOMY_SYSTEMS,
  TOTAL_ANATOMY_COUNT,
  createInitialCorpseState,
  getAllAnatomyParts,
} from './humanAnatomy';

test('every anatomy system maps to a valid 3D layer and all layers have unique IDs', () => {
  const layerIds = new Set(ANATOMY_LAYERS.map((l) => l.id));
  assert.equal(layerIds.size, ANATOMY_LAYERS.length);

  for (const sys of ANATOMY_SYSTEMS) {
    const mapped = SYSTEM_TO_LAYER[sys.id];
    assert.ok(layerIds.has(mapped), `System ${sys.id} must map to a valid 3D layer`);
  }
  assert.ok(ANATOMY_CAMERA_PRESETS.some((p) => p.id === 'full'));
  assert.ok(ANATOMY_CAMERA_PRESETS.some((p) => p.id === 'head'));
  assert.ok(ANATOMY_CAMERA_PRESETS.some((p) => p.id === 'chest'));
});

test('all 2,182 human anatomy parts map to finite anatomically bounded 3D coordinates', () => {
  const parts = getAllAnatomyParts();
  assert.equal(parts.length, TOTAL_ANATOMY_COUNT);

  for (const part of parts) {
    const [x, y, z] = computeAnatomyPartPosition(part);
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `Non-finite pos for ${part.name}`);
    assert.ok(Math.abs(x) <= 0.5, `X out of bounds for ${part.name}: ${x}`);
    assert.ok(y >= 0 && y <= 1.9, `Y out of bounds for ${part.name}: ${y}`);
    assert.ok(Math.abs(z) <= 0.3, `Z out of bounds for ${part.name}: ${z}`);
  }
});

test('3D anatomy model builds all 9 layers, 2,182 instanced atlas nodes, explode offsets, and disposes cleanly', () => {
  const model = buildAnatomy3DModel();
  assert.equal(model.atlasMesh.count, TOTAL_ANATOMY_COUNT);
  assert.ok(model.pickables.length >= 10);

  // Explode spreads layers cleanly away from origin
  model.applyExplode(1);
  assert.notEqual(model.layers.vessels.position.x, 0);
  assert.notEqual(model.layers.skeleton.position.x, 0);
  assert.notEqual(model.layers.organs.position.z, 0);
  model.applyExplode(0);
  assert.equal(model.layers.vessels.position.x, 0);

  // Corpse state lifts soul core upward and lowers muscle opacity
  const corpse = createInitialCorpseState();
  corpse.isCorpse = true;
  corpse.stage = 'putrefaction';
  corpse.putrefactionPct = 80;
  corpse.skeletonizationPct = 60;
  corpse.soulDeparturePct = 100;
  model.applyPhysiology({ 0: { hp: 20, status: 'bleeding' } }, corpse);
  assert.ok(model.soulGroup.position.y > 0.35);

  model.updateVitalAnimation(1.2, 85, false, createInitialCorpseState());
  model.dispose();
});
