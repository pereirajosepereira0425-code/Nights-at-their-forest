import test from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES_BY_ID } from './catalogRecipes';
import { craftItem, createInitialSimulationState, placeStructure } from './rules';
import {
  deleteSaveSlot,
  loadSaveSlots,
  replaceSaveSlot,
  restoreSimulationFromSave,
  saveNewSlot,
  type StorageLike,
} from './saveSystem';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

test('saveNewSlot persists multiple runs, replaceSaveSlot overwrites cross-run, and deleteSaveSlot removes', () => {
  const storage = createMemoryStorage();

  // Run A
  const stateA = createInitialSimulationState(2, 42, []);
  stateA.phase = 'playing';
  stateA.dayCount = 3;
  stateA.pagesCollected = 2;
  stateA.pages[0].collected = true;
  stateA.pages[1].collected = true;
  stateA.weather = 'red_moon';
  stateA.weatherTimer = 45;
  stateA.player.x = 24;
  stateA.player.z = -18;
  stateA.craftedCounts['rec_chrome_keyboard'] = 1;

  const resA = saveNewSlot(stateA, 'Run Alpha Red Moon', 'run-alpha', storage, 1000);
  assert.equal(resA.slots.length, 1);
  assert.equal(resA.slot.runId, 'run-alpha');
  assert.equal(resA.slot.summary.weather, 'red_moon');

  // Run B (different runId)
  const stateB = createInitialSimulationState(2, 42, []);
  stateB.phase = 'playing';
  stateB.dayCount = 5;
  stateB.pagesCollected = 4;
  for (let i = 0; i < 4; i++) stateB.pages[i].collected = true;
  stateB.weather = 'snow';
  stateB.player.x = -30;
  stateB.player.z = 16;

  const resB = saveNewSlot(stateB, 'Run Beta Blizzard', 'run-beta', storage, 2000);
  assert.equal(resB.slots.length, 2);
  assert.equal(resB.slots[0].id, resB.slot.id, 'Newest save should be sorted first');

  // Replace Run Alpha's slot using Run Beta's state
  const replaced = replaceSaveSlot(resA.slot.id, stateB, 'run-beta', 'Run Beta Overwrote Alpha', storage, 3000);
  assert.ok(replaced.slot);
  assert.equal(replaced.slot.runId, 'run-beta');
  assert.equal(replaced.slot.name, 'Run Beta Overwrote Alpha');
  assert.equal(replaced.slot.summary.dayCount, 5);
  assert.equal(replaced.slot.summary.pagesCollected, 4);

  const loadedList = loadSaveSlots(storage);
  assert.equal(loadedList.length, 2);
  assert.equal(loadedList[0].id, resA.slot.id);

  // Delete one slot
  const afterDelete = deleteSaveSlot(resB.slot.id, storage);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, resA.slot.id);
});

test('restoreSimulationFromSave restores player coords, weather, structures, colliders, crafted items, and chunks', () => {
  const storage = createMemoryStorage();
  const state = createInitialSimulationState(1, 90, []);
  state.phase = 'playing';
  state.weather = 'red_moon';
  state.weatherTimer = 50;
  state.creativeMode = false;

  const wallRec = RECIPES_BY_ID.get('rec_starter_wood_wall')!;
  for (const ing of wallRec.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, wallRec.id).ok, true);
  state.player.x = 16;
  state.player.z = 12;
  state.player.yaw = 0.7;
  const placed = placeStructure(state, wallRec.id);
  assert.equal(placed.ok, true);

  state.player.x = 120;
  state.player.z = -110;
  state.craftedCounts['rec_chrome_mouse'] = 1;

  const { slot } = saveNewSlot(state, 'Base Save', 'run-restore', storage, 5000);
  const restored = restoreSimulationFromSave(slot.payload, 1, 90);

  assert.equal(restored.phase, 'playing');
  assert.equal(restored.weather, 'red_moon');
  assert.equal(restored.player.x, 120);
  assert.equal(restored.player.z, -110);
  assert.equal(restored.craftedCounts['rec_chrome_mouse'], 1);
  assert.equal(restored.structures.length, 1);
  assert.ok(restored.colliders.some((c) => c.id === `col-${placed.structure!.id}`));
  assert.ok(restored.activeChunkKeys.length > 0, 'Restored far coordinates should immediately stream nearby chunks');
});
