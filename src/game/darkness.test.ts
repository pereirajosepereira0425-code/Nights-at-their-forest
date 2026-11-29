import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAmbientLightLevel,
  createDarkAdaptationState,
  stepDarkAdaptation,
} from './darkness';

test('dark adaptation rises gradually in darkness and lifts exposure while desaturating', () => {
  const dark = createDarkAdaptationState();
  const inDarkSample = {
    flashlightOn: false,
    battery: 50,
    playerX: 30,
    playerZ: 30,
    gateUnlocked: false,
  };

  assert.equal(computeAmbientLightLevel(inDarkSample), 0);

  let params = stepDarkAdaptation(dark, inDarkSample, 0.5);
  const earlyAdapt = params.adaptation;
  assert.ok(earlyAdapt > 0 && earlyAdapt < 0.25, 'Should adapt gradually at first');

  for (let i = 0; i < 300; i++) {
    params = stepDarkAdaptation(dark, inDarkSample, 0.05);
  }

  assert.ok(params.adaptation > 0.9, 'Eyes should be strongly dark-adapted after ~15s in darkness');
  assert.ok(params.desaturation > 0.75, 'Scotopic vision should strip most color');
  assert.ok(params.exposure > 1.9, 'Exposure should lift in dark adaptation');
  assert.ok(params.fogDensity < 0.02, 'Fog clarity should improve once eyes adjust');
});

test('turning flashlight on rapidly bleaches rod adaptation back to photopic color', () => {
  const dark = createDarkAdaptationState();
  dark.adaptation = 0.95;
  dark.darkDuration = 12;

  const litSample = {
    flashlightOn: true,
    battery: 80,
    playerX: 30,
    playerZ: 30,
    gateUnlocked: false,
  };

  for (let i = 0; i < 20; i++) {
    stepDarkAdaptation(dark, litSample, 0.05);
  }

  assert.ok(dark.adaptation < 0.1, 'Bright flashlight should rapidly reset dark adaptation');
});
