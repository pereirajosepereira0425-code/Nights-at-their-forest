import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS_BY_ID, MATERIALS_CATALOG } from './catalogMaterials';
import { RECIPES_BY_ID, RECIPES_CATALOG } from './catalogRecipes';
import {
  attackOrHunt,
  craftItem,
  createInitialSimulationState,
  placeStructure,
  stepSimulation,
  transferChestItem,
  useOrEquipCraftedItem,
} from './rules';
import type { InputState } from './types';
import { riverCenterXAtZ } from './worldData';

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

test('catalog contains 450 unique usable materials and 50,000 valid craftables (14k food, 10k medical)', () => {
  assert.equal(MATERIALS_CATALOG.length, 450);
  const matIds = new Set(MATERIALS_CATALOG.map((m) => m.id));
  assert.equal(matIds.size, 450, 'All 450 material IDs must be unique');

  assert.equal(RECIPES_CATALOG.length, 50_000);
  const recIds = new Set<string>();
  const foodNames = new Set<string>();
  const medNames = new Set<string>();
  let foodCount = 0;
  let medCount = 0;

  for (const rec of RECIPES_CATALOG) {
    assert.equal(recIds.has(rec.id), false, `Duplicate recipe ID: ${rec.id}`);
    recIds.add(rec.id);
    if (rec.category === 'food') {
      foodCount++;
      foodNames.add(rec.name);
    } else if (rec.category === 'medical') {
      medCount++;
      medNames.add(rec.name);
    }
    assert.ok(rec.ingredients.length >= 1, `Recipe ${rec.id} must have ingredients`);
    for (const ing of rec.ingredients) {
      assert.ok(
        MATERIALS_BY_ID.has(ing.materialId),
        `Recipe ${rec.id} references unknown material ${ing.materialId}`,
      );
      assert.ok(ing.count > 0);
    }
  }

  assert.equal(foodCount, 14_000, 'Should have exactly 14,000 food recipes');
  assert.equal(medCount, 10_000, 'Should have exactly 10,000 medical recipes');
  assert.equal(foodNames.size, 14_000, 'All 14,000 food recipe names must be unique');
  assert.equal(medNames.size, 10_000, 'All 10,000 medical recipe names must be unique');
});

test('generated food and medical items among the 50,000 catalog can be crafted and used in survival mode', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';

  const genFood = RECIPES_BY_ID.get('rec_food_8888')!;
  const genMed = RECIPES_BY_ID.get('rec_medical_7777')!;
  assert.ok(genFood && genFood.category === 'food');
  assert.ok(genMed && genMed.category === 'medical' && genMed.medicalTool);

  for (const rec of [genFood, genMed]) {
    for (const ing of rec.ingredients) {
      state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
    }
    assert.equal(craftItem(state, rec.id).ok, true, `Must craft ${rec.id}`);
  }

  state.player.hunger = 20;
  state.player.thirst = 20;
  state.player.energy = 20;
  const foodUse = useOrEquipCraftedItem(state, genFood.id);
  assert.equal(foodUse.ok, true);
  assert.ok(
    state.player.hunger > 20 || state.player.thirst > 20 || state.player.energy > 20,
    'Generated food must restore vitals',
  );
  assert.equal(state.craftedCounts[genFood.id], 0);

  state.player.hp = 2;
  state.player.bloodPct = 65;
  state.player.bodyParts.leftLeg.torn = true;
  const medUse = useOrEquipCraftedItem(state, genMed.id);
  assert.equal(medUse.ok, true, `Generated medical item should work: ${medUse.message}`);
  assert.equal(state.craftedCounts[genMed.id], 0);

  const genBandage = RECIPES_CATALOG.find(
    (r) => r.category === 'medical' && r.id.startsWith('rec_medical_') && r.medicalTool === 'bandage',
  )!;
  assert.ok(genBandage);
  for (const ing of genBandage.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, genBandage.id).ok, true);
  state.player.bodyParts.leftArm.bleeding = true;
  const bUse = useOrEquipCraftedItem(state, genBandage.id);
  assert.equal(bUse.ok, true, `Generated bandage should stop bleeding: ${bUse.message}`);
  assert.equal(state.craftedCounts[genBandage.id], 0);
});

test('snow weather causes frostbite away from fire and warms up near campfire', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  state.weather = 'snow';
  state.weatherTimer = 120;
  // Move far into freezing forest wilderness away from campfire & cabin
  state.player.x = -36;
  state.player.z = 34;

  for (let i = 0; i < 60 * 10; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(state.player.nearHeatSource, false);
  assert.ok(state.player.frostbite > 35, 'Frostbite should rise in snow away from fire');

  // Approach 100% frostbite -> hypothermia damage
  state.player.frostbite = 99.5;
  state.player.hurtCooldown = 0;
  const events = stepSimulation(state, emptyInput(), 1 / 60);
  assert.ok(events.some((e) => e.type === 'frostbite_damage'));
  assert.equal(state.player.hp, 4);

  // Return to campfire -> warmth lowers frostbite quickly
  state.player.x = 0.5;
  state.player.z = 1.5;
  const beforeWarm = state.player.frostbite;
  for (let i = 0; i < 120; i++) {
    stepSimulation(state, emptyInput(), 1 / 60);
  }
  assert.equal(state.player.nearHeatSource, true);
  assert.ok(state.player.frostbite < beforeWarm - 15, 'Campfire should warm frostbite');
});

test('summer weather accelerates thirst and energy drain; thunderstorm emits lightning', () => {
  const clearState = createInitialSimulationState(0, null, []);
  clearState.phase = 'playing';
  clearState.weather = 'clear';
  clearState.weatherTimer = 120;
  clearState.player.x = -25;
  clearState.player.z = -25;

  const summerState = createInitialSimulationState(0, null, []);
  summerState.phase = 'playing';
  summerState.weather = 'summer';
  summerState.weatherTimer = 120;
  summerState.player.x = -25;
  summerState.player.z = -25;

  const sprint = { ...emptyInput(), forward: true, sprint: true };
  for (let i = 0; i < 180; i++) {
    stepSimulation(clearState, sprint, 1 / 60);
    stepSimulation(summerState, sprint, 1 / 60);
  }
  assert.ok(
    summerState.player.thirst < clearState.player.thirst - 2,
    'Summer should drain thirst faster than clear weather',
  );
  assert.ok(
    summerState.player.energy < clearState.player.energy - 3,
    'Summer should drain energy faster while active',
  );

  // Thunderstorm periodic strike test
  const stormState = createInitialSimulationState(0, null, []);
  stormState.phase = 'playing';
  stormState.weather = 'thunderstorm';
  stormState.weatherTimer = 120;
  let heardThunder = false;
  for (let i = 0; i < 60 * 11; i++) {
    const ev = stepSimulation(stormState, emptyInput(), 1 / 60);
    if (ev.some((e) => e.type === 'thunder_strike')) {
      heardThunder = true;
      break;
    }
  }
  assert.equal(heardThunder, true, 'Thunderstorm should trigger periodic thunder strikes');
});

test('craft fountain & purifier, river water poison vs purified drink, wall collider, and chest transfer', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  // Give starter supplies needed for fountain first
  const fRec = RECIPES_BY_ID.get('rec_starter_river_fountain')!;
  for (const ing of fRec.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, 'rec_starter_river_fountain').ok, true);

  // Stand right beside river bank at z = -10 so built fountain connects to Pinewood Creek
  const bankX = riverCenterXAtZ(-10) + 4.2;
  state.player.x = bankX;
  state.player.z = -10;
  state.player.yaw = 0; // builds at z - 2.6 = -12.6 (~4.2m from river)

  // Place River Water Fountain without Purifier -> poisons on drink
  const fRes = placeStructure(state, 'rec_starter_river_fountain');
  assert.equal(fRes.ok, true);
  assert.equal(fRes.structure?.connectedToRiver, true);
  assert.equal(fRes.structure?.purified, false);

  state.player.thirst = 60;
  const poisonEvents = stepSimulation(state, { ...emptyInput(), interactJustPressed: true }, 1 / 60);
  assert.ok(poisonEvents.some((e) => e.type === 'water_poison'));
  assert.equal(state.player.hp, 4, 'Unpurified river fountain water should deal damage');
  state.hitstopTimer = 0;

  // Craft & Attach Purifier -> makes water purified & restores thirst safely
  const pRec = RECIPES_BY_ID.get('rec_starter_water_purifier')!;
  for (const ing of pRec.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, 'rec_starter_water_purifier').ok, true);
  const pRes = placeStructure(state, 'rec_starter_water_purifier');
  assert.equal(pRes.ok, true);
  assert.equal(fRes.structure?.purified, true);

  // Move back up to fountain after poison recoil knockback
  state.player.x = fRes.structure!.x;
  state.player.z = fRes.structure!.z + 1.8;
  state.player.thirst = 60;
  const cleanEvents = stepSimulation(state, { ...emptyInput(), interactJustPressed: true }, 1 / 60);
  assert.ok(cleanEvents.some((e) => e.type === 'water_purified'));
  assert.ok(state.player.thirst > 90);
  assert.equal(state.player.hp, 4, 'Purified water should not hurt player');

  // Craft & Place Wall -> adds solid structure collider
  const wRec = RECIPES_BY_ID.get('rec_starter_wood_wall')!;
  for (const ing of wRec.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, 'rec_starter_wood_wall').ok, true);
  const collidersBefore = state.colliders.length;
  state.player.x = 14;
  state.player.z = 14;
  const wRes = placeStructure(state, 'rec_starter_wood_wall');
  assert.equal(wRes.ok, true);
  assert.equal(state.colliders.length, collidersBefore + 1);

  // Craft & Place Chest & test deposit / withdraw round-trip
  const cRec = RECIPES_BY_ID.get('rec_starter_storage_chest')!;
  for (const ing of cRec.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  assert.equal(craftItem(state, 'rec_starter_storage_chest').ok, true);

  // Place Chest & test deposit / withdraw round-trip
  state.player.x = 18;
  state.player.z = 18;
  const cRes = placeStructure(state, 'rec_starter_storage_chest');
  assert.equal(cRes.ok, true);
  const chestId = cRes.structure!.id;
  const sampleMat = MATERIALS_CATALOG[0].id;
  state.inventory[sampleMat] = 5;
  assert.equal(transferChestItem(state, chestId, sampleMat, 'deposit', 2), true);
  assert.equal(state.inventory[sampleMat], 3);
  assert.equal(cRes.structure!.chestItems[sampleMat], 2);
  assert.equal(transferChestItem(state, chestId, sampleMat, 'withdraw', 1), true);
  assert.equal(state.inventory[sampleMat], 4);
  assert.equal(cRes.structure!.chestItems[sampleMat], 1);
});

test('hunting bunny with crafted spear awards drops and increments bunniesKilled', () => {
  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';

  const spear = RECIPES_BY_ID.get('rec_starter_bunny_spear')!;
  for (const ing of spear.ingredients) {
    state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
  }
  const crafted = craftItem(state, spear.id);
  assert.equal(crafted.ok, true);
  assert.equal(state.player.equippedWeaponId, spear.id);

  const bunny = state.animals.find((a) => a.kind === 'bunny' && a.alive)!;
  bunny.x = state.player.x;
  bunny.z = state.player.z - 1.5;
  bunny.hp = 1;
  state.player.yaw = 0;

  const events = attackOrHunt(state);
  assert.ok(events.some((e) => e.type === 'animal_kill'));
  assert.equal(bunny.alive, false);
  assert.equal(state.bunniesKilled, 1);
});

test('catalog includes craftable Google Chrome Computer, Keyboard, Mouse, and all 9 Medical Tools', () => {
  const pcIds = [
    'rec_pc_cardboard_crt',
    'rec_pc_milk_crate_netbook',
    'rec_starter_chrome_computer',
    'rec_pc_office_cube',
    'rec_pc_dual_rgb_gamer',
    'rec_pc_cybercafe_triple',
    'rec_pc_streamer_studio',
    'rec_pc_executive_glass',
    'rec_pc_gold_ultrawide',
    'rec_pc_diamond_quantum',
    'rec_pc_orbital_trillionaire',
  ];
  for (const id of pcIds) {
    const rec = RECIPES_BY_ID.get(id);
    assert.ok(rec, `PC setup recipe ${id} must exist`);
    assert.equal(rec.placeableKind, 'computer');
  }

  const keyboard = RECIPES_BY_ID.get('rec_chrome_keyboard');
  const mouse = RECIPES_BY_ID.get('rec_chrome_mouse');
  assert.ok(keyboard, 'Tactile Field Keyboard recipe must exist');
  assert.ok(mouse, 'Optical Field Mouse recipe must exist');

  const state = createInitialSimulationState(0, null, []);
  state.phase = 'playing';
  for (const rec of [keyboard, mouse]) {
    for (const ing of rec.ingredients) {
      state.inventory[ing.materialId] = (state.inventory[ing.materialId] ?? 0) + ing.count;
    }
    const res = craftItem(state, rec.id);
    assert.equal(res.ok, true, `Must be able to craft ${rec.id}`);
  }
  assert.equal(state.craftedCounts['rec_chrome_keyboard'], 1);
  assert.equal(state.craftedCounts['rec_chrome_mouse'], 1);

  const medToolIds = [
    'bandage',
    'splint',
    'blood_bag',
    'defibrillator',
    'heal_dart',
    'adrenaline',
    'medkit',
    'stitch_kit',
    'prosthetic_leg',
  ];
  for (const id of medToolIds) {
    const rec = RECIPES_BY_ID.get(`rec_med_${id}`);
    assert.ok(rec, `Medical recipe rec_med_${id} must exist`);
    assert.equal(rec.medicalTool, id);
    assert.equal(rec.category, 'medical');
  }
});

test('catalog includes multi-floor building parts, generators, electric lights, and copper power wire', () => {
  const floor = RECIPES_BY_ID.get('rec_starter_wood_floor');
  const stairs = RECIPES_BY_ID.get('rec_starter_wood_stairs');
  const pillar = RECIPES_BY_ID.get('rec_starter_stone_pillar');
  const gen = RECIPES_BY_ID.get('rec_starter_generator');
  const heavyGen = RECIPES_BY_ID.get('rec_heavy_generator');
  const flood = RECIPES_BY_ID.get('rec_light_floodlight');
  const hang = RECIPES_BY_ID.get('rec_light_ceiling_lamp');
  const pole = RECIPES_BY_ID.get('rec_light_street_pole');
  const wire = RECIPES_BY_ID.get('rec_power_wire');

  assert.equal(floor?.placeableKind, 'floor');
  assert.equal(stairs?.placeableKind, 'stairs');
  assert.equal(pillar?.placeableKind, 'pillar');
  assert.equal(gen?.placeableKind, 'generator');
  assert.equal(heavyGen?.placeableKind, 'generator');
  assert.equal(flood?.placeableKind, 'light');
  assert.equal(hang?.placeableKind, 'light');
  assert.equal(pole?.placeableKind, 'light');
  assert.equal(wire?.isWireTool, true);
  assert.ok((wire?.craftYield ?? 1) >= 2, 'Power wire recipe should craft multiple wire spools');
  assert.equal(RECIPES_CATALOG.length, 50_000);
});

