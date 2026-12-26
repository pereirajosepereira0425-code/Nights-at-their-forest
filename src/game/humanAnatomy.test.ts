import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ORIGINAL_ANATOMY_COUNT,
  SUPPLEMENTAL_ANATOMY_COUNT,
  TOTAL_ANATOMY_COUNT,
  activateCorpseState,
  computeAnatomyModifiers,
  createInitialAnatomyState,
  damageRegionAnatomy,
  damageSpecificAnatomyPart,
  ensureAnatomyState,
  getAllAnatomyParts,
  getAnatomyPartMeta,
  getAnatomySummary,
  getPartRuntimeState,
  repairAnatomyForMedicalTool,
  repairSpecificAnatomyPart,
  scrubCorpseTime,
  stepCorpseDecomposition,
} from './humanAnatomy';
import { ALL_ANATOMY_PART_NAMES } from './humanAnatomyData';
import {
  applyPlayerDamage,
  createInitialSimulationState,
  stepSimulation,
  useMedicalTool,
} from './rules';
import {
  createSavePayload,
  restoreSimulationFromSave,
} from './saveSystem';

test('contains all 1,866 uploaded entries verbatim with zero duplicates plus supplemental realism entries', () => {
  const txtPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/human_body_parts_list-v3_d95d8b9f.txt',
  );
  const rawText = fs.readFileSync(txtPath, 'utf8');
  const normalizedUploaded = rawText
    .split(/\r?\n/)
    .flatMap((line) => line.split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  assert.ok(normalizedUploaded.length >= 1866, `Expected >=1866 tokens, got ${normalizedUploaded.length}`);
  assert.equal(ALL_ANATOMY_PART_NAMES.length, 1866);
  assert.equal(ORIGINAL_ANATOMY_COUNT, 1866);
  assert.ok(SUPPLEMENTAL_ANATOMY_COUNT >= 200, `Expected >=200 supplemental parts, got ${SUPPLEMENTAL_ANATOMY_COUNT}`);
  assert.equal(TOTAL_ANATOMY_COUNT, ORIGINAL_ANATOMY_COUNT + SUPPLEMENTAL_ANATOMY_COUNT);

  const all = getAllAnatomyParts();
  assert.equal(all.length, TOTAL_ANATOMY_COUNT);

  // Verify every single uploaded entry (verbatim) is present in the merged catalog
  const allText = all.slice(0, 1866).map((p) => p.name).join(', ');
  for (const part of ALL_ANATOMY_PART_NAMES) {
    assert.ok(rawText.includes(part), `Uploaded file missing expected entry: ${part}`);
    assert.ok(allText.includes(part), `Catalog missing expected entry: ${part}`);
  }

  // Verify zero duplicate names across the entire merged catalog
  const seen = new Set<string>();
  for (const part of all) {
    const key = part.name.toLowerCase();
    assert.ok(!seen.has(key), `Duplicate part detected: ${part.name}`);
    seen.add(key);

    assert.ok(part.system.length > 0, `Missing system for ${part.name}`);
    assert.ok(part.region.length > 0, `Missing region for ${part.name}`);
    assert.ok(part.functionText.length > 10, `Missing functionText for ${part.name}`);
    assert.ok(part.damageEffect.length > 10, `Missing damageEffect for ${part.name}`);
    assert.ok(part.corpseStateEffect.length > 10, `Missing corpseStateEffect for ${part.name}`);
    assert.ok(part.treatment.length > 4, `Missing treatment for ${part.name}`);
  }
});

test('includes key missing mouth, brain, organ, tendon/bursa, immune, sensory, and soul entries', () => {
  const names = new Set(getAllAnatomyParts().map((p) => p.name.toLowerCase()));
  for (const required of [
    'taste buds',
    'pulp chamber',
    'wharton duct (submandibular duct)',
    'blood-brain barrier',
    'default mode network',
    'reticular activating system',
    'circle of willis',
    'pulmonary surfactant',
    'enteric nervous system ("second brain")',
    'sinoatrial (sa) node',
    'achilles tendon (calcaneal tendon)',
    'red bone marrow',
    'fibrinogen (factor i)',
    'atman',
    'prana',
    'crown chakra (sahasrara)',
    'proprioception (body position sense)',
    'soul',
    'vitality',
  ]) {
    assert.ok(names.has(required), `Expected anatomy catalog to contain "${required}"`);
  }
});

test('sparse damage, modifiers, and medical repair operate across all systems', () => {
  const anatomy = createInitialAnatomyState();
  assert.equal(Object.keys(anatomy.parts).length, 0);

  const hitIds = damageRegionAnatomy(anatomy, 'leftLeg', 45, 'Hound Bite', 42);
  assert.ok(hitIds.length >= 6);
  const summaryAfterHit = getAnatomySummary(anatomy);
  assert.ok(summaryAfterHit.damagedCount > 0);
  assert.ok(summaryAfterHit.byRegion.leftLeg > 0);

  const mods = computeAnatomyModifiers(anatomy);
  assert.ok(mods.legSpeedMult < 1.0, 'Damaged leg anatomy should slow movement slightly');

  const medkitRepaired = repairAnatomyForMedicalTool(anatomy, 'medkit');
  assert.ok(medkitRepaired > 0);

  // Direct damage & repair check
  const soulIdx = getAllAnatomyParts().findIndex((p) => p.name === 'Soul');
  assert.ok(soulIdx >= 0);
  damageSpecificAnatomyPart(anatomy, soulIdx, 100, 'Terror');
  assert.equal(getPartRuntimeState(anatomy, soulIdx).status, 'departed');
  repairSpecificAnatomyPart(anatomy, soulIdx, 100);
  assert.equal(getPartRuntimeState(anatomy, soulIdx).status, 'intact');
});

test('corpse activation and decomposition progress through all post-mortem stages', () => {
  const anatomy = createInitialAnatomyState();
  activateCorpseState(anatomy, 'HEART ATTACK', 12);
  assert.equal(anatomy.corpse.isCorpse, true);
  assert.equal(anatomy.corpse.stage, 'fresh');
  assert.equal(anatomy.corpse.soulDeparturePct, 10);

  const soulIdx = getAllAnatomyParts().findIndex((p) => p.name === 'Soul');
  assert.equal(getPartRuntimeState(anatomy, soulIdx).status, 'departed');

  scrubCorpseTime(anatomy, 3600 * 3, 12);
  assert.equal(anatomy.corpse.stage, 'algor_livor');
  assert.equal(anatomy.corpse.soulDeparturePct, 100);
  assert.ok(anatomy.corpse.coreTempC < 37);
  assert.ok(anatomy.corpse.livorMortisPct > 0);

  scrubCorpseTime(anatomy, 3600 * 14, 12);
  assert.equal(anatomy.corpse.stage, 'rigor_mortis');
  assert.equal(anatomy.corpse.rigorMortisPct, 100);

  scrubCorpseTime(anatomy, 3600 * 48, 12);
  assert.equal(anatomy.corpse.stage, 'autolysis');
  assert.ok(anatomy.corpse.autolysisPct > 0);

  scrubCorpseTime(anatomy, 86400 * 10, 12);
  assert.equal(anatomy.corpse.stage, 'putrefaction');
  assert.ok(anatomy.corpse.putrefactionPct > 0);

  scrubCorpseTime(anatomy, 86400 * 60, 12);
  assert.equal(anatomy.corpse.stage, 'skeletonized');
  assert.ok(anatomy.corpse.skeletonizationPct > 0);

  const femurIdx = getAllAnatomyParts().findIndex((p) => p.name === 'Femur');
  assert.equal(getPartRuntimeState(anatomy, femurIdx).status, 'skeletonized');

  // Verify incremental ticking works
  const prevSec = anatomy.corpse.timeSinceDeathSec;
  stepCorpseDecomposition(anatomy, 30, 26);
  assert.equal(anatomy.corpse.timeSinceDeathSec, prevSec + 30);
});

test('simulation trauma, survival stress, medical tools, corpse tick on gameover, and save/load preserve anatomy', () => {
  const sim = createInitialSimulationState();
  sim.phase = 'playing';

  const events: Parameters<typeof applyPlayerDamage>[4] = [];
  applyPlayerDamage(sim, 2, sim.player.x + 1, sim.player.z, events, 'leftLeg');
  assert.ok(Object.keys(sim.player.anatomy.parts).length > 0);

  // Use starter splint on fractured leg
  const splintRes = useMedicalTool(sim, 'splint', 'leftLeg', 'self');
  assert.equal(splintRes.ok, true);

  // Survival dehydration stresses kidneys/water/plasma
  sim.player.thirst = 10;
  for (let i = 0; i < 40; i++) {
    stepSimulation(
      sim,
      {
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
      },
      0.05,
    );
  }
  const summary = getAnatomySummary(sim.player.anatomy);
  assert.ok(summary.damagedCount > 0);

  // Save/load round-trip preserves anatomy
  const payload = createSavePayload(sim, 'test-anatomy-run');
  const restored = restoreSimulationFromSave(payload);
  assert.equal(restored.player.anatomy.totalParts, TOTAL_ANATOMY_COUNT);
  assert.ok(Object.keys(restored.player.anatomy.parts).length > 0);

  // Legacy save without anatomy field restores cleanly
  const legacyPayload = JSON.parse(JSON.stringify(payload));
  delete legacyPayload.player.anatomy;
  const legacyRestored = restoreSimulationFromSave(legacyPayload);
  assert.equal(legacyRestored.player.anatomy.totalParts, TOTAL_ANATOMY_COUNT);
  assert.equal(ensureAnatomyState(undefined).totalParts, TOTAL_ANATOMY_COUNT);

  // Verify gameover ticks corpse decay
  activateCorpseState(restored.player.anatomy, 'TEST DEATH');
  restored.phase = 'gameover';
  const before = restored.player.anatomy.corpse.timeSinceDeathSec;
  stepSimulation(
    restored,
    {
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
    },
    0.05,
  );
  assert.ok(restored.player.anatomy.corpse.timeSinceDeathSec > before);
  assert.ok(getAnatomyPartMeta(0).name === 'Frontal');
});
