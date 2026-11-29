import * as THREE from 'three';
import type { TimePhase } from './types';

export interface DarkAdaptationState {
  adaptation: number; // 0 = bright photopic color, 1 = full scotopic rod night-vision
  darkDuration: number;
}

export interface DarkEnvironmentSample {
  flashlightOn: boolean;
  battery: number;
  playerX: number;
  playerZ: number;
  gateUnlocked: boolean;
  ambientSunLevel?: number;
  nearCampfireOrTorch?: boolean;
}

export interface DarknessVisualParams {
  adaptation: number;
  desaturation: number;
  exposure: number;
  hemiIntensity: number;
  fogDensity: number;
}

export interface DayNightAtmosphere {
  timePhase: TimePhase;
  sunStrength: number; // 0 = deep night, 1 = bright noon
  skyHex: number;
  fogHex: number;
  sunColorHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  sunIntensity: number;
  hemiBaseIntensity: number;
  fogBaseDensity: number;
  sunAngleRad: number;
}

export function createDarkAdaptationState(): DarkAdaptationState {
  return {
    adaptation: 0,
    darkDuration: 0,
  };
}

export function computeDayNightAtmosphere(timeOfDay: number): DayNightAtmosphere {
  const h = ((timeOfDay % 24) + 24) % 24;
  let timePhase: TimePhase = 'night';
  if (h >= 7 && h < 17.5) timePhase = 'day';
  else if (h >= 17.5 && h < 20) timePhase = 'dusk';
  else if (h >= 5 && h < 7) timePhase = 'dawn';

  // Smooth daylight curve: peaks around 12:30, near 0 from 20:00..05:00
  let sunStrength = 0;
  if (h >= 5 && h < 7) {
    sunStrength = (h - 5) / 2;
  } else if (h >= 7 && h <= 17.5) {
    sunStrength = 1;
  } else if (h > 17.5 && h <= 20) {
    sunStrength = 1 - (h - 17.5) / 2.5;
  }
  sunStrength = Math.max(0, Math.min(1, sunStrength));
  const smoothSun = sunStrength * sunStrength * (3 - 2 * sunStrength);

  const nightSky = new THREE.Color(0x050811);
  const duskSky = new THREE.Color(0x2d1828);
  const daySky = new THREE.Color(0x3a5878);

  const skyColor = new THREE.Color();
  if (timePhase === 'dusk' || timePhase === 'dawn') {
    const blend = smoothSun < 0.5 ? smoothSun * 2 : (smoothSun - 0.5) * 2;
    if (smoothSun < 0.5) skyColor.copy(nightSky).lerp(duskSky, blend);
    else skyColor.copy(duskSky).lerp(daySky, blend);
  } else {
    skyColor.copy(nightSky).lerp(daySky, smoothSun);
  }

  const sunColor = new THREE.Color(0x8bb0f0).lerp(
    timePhase === 'dusk' || timePhase === 'dawn' ? new THREE.Color(0xf97316) : new THREE.Color(0xfff1d6),
    smoothSun > 0.05 ? Math.max(0.35, smoothSun) : 0,
  );

  const hemiSky = new THREE.Color(0x4b6b9e).lerp(new THREE.Color(0xb8d4f5), smoothSun);
  const hemiGround = new THREE.Color(0x101810).lerp(new THREE.Color(0x2f3b26), smoothSun);

  return {
    timePhase,
    sunStrength: smoothSun,
    skyHex: skyColor.getHex(),
    fogHex: skyColor.getHex(),
    sunColorHex: sunColor.getHex(),
    hemiSkyHex: hemiSky.getHex(),
    hemiGroundHex: hemiGround.getHex(),
    sunIntensity: 0.78 + smoothSun * 1.15,
    hemiBaseIntensity: 0.58 + smoothSun * 0.65,
    fogBaseDensity: 0.03 - smoothSun * 0.015,
    sunAngleRad: ((h - 6) / 24) * Math.PI * 2,
  };
}

export function computeAmbientLightLevel(sample: DarkEnvironmentSample): number {
  let light = sample.ambientSunLevel ?? 0;

  if (sample.flashlightOn && sample.battery > 0.5) {
    light += 0.85;
  }

  // Spawn campfire at (0, 0) casts warm photopic light within ~9m
  const campfireDist = Math.hypot(sample.playerX, sample.playerZ);
  if (campfireDist < 9.0) {
    light += Math.max(0, 1 - campfireDist / 9.0) * 0.55;
  }

  if (sample.nearCampfireOrTorch) {
    light += 0.5;
  }

  // Unlocked Extraction Gate at (0, -58) casts emerald light
  if (sample.gateUnlocked) {
    const gateDist = Math.hypot(sample.playerX, sample.playerZ + 58);
    if (gateDist < 11) {
      light += Math.max(0, 1 - gateDist / 11) * 0.55;
    }
  }

  return Math.min(1, Math.max(0, light));
}

/**
 * Models real human rod-cell dark adaptation & Purkinje shift:
 * - Exposure to daylight, flashlight, or campfire rapidly bleaches rhodopsin (~0.45s drop).
 * - Sitting in true night darkness gradually sensitizes rod cells over ~7s, lifting
 *   visibility while desaturating color perception into cool silver-blue.
 */
export function stepDarkAdaptation(
  state: DarkAdaptationState,
  sample: DarkEnvironmentSample,
  dt: number,
): DarknessVisualParams {
  const ambient = computeAmbientLightLevel(sample);
  const targetAdapt = Math.max(0, 1 - ambient * 1.15);

  if (targetAdapt > state.adaptation) {
    state.darkDuration += dt;
    const rampBoost = state.darkDuration > 0.5 ? 0.165 : 0.065;
    state.adaptation = Math.min(targetAdapt, state.adaptation + rampBoost * dt);
  } else {
    state.darkDuration = Math.max(0, state.darkDuration - dt * 4);
    state.adaptation = Math.max(targetAdapt, state.adaptation - 2.35 * dt);
  }

  const a = state.adaptation;
  const sunBoost = (sample.ambientSunLevel ?? 0) * 0.35;
  return {
    adaptation: a,
    desaturation: a * 0.88,
    exposure: 1.08 + sunBoost + a * 1.12,
    hemiIntensity: 0.65 + sunBoost * 0.8 + a * 0.9,
    fogDensity: Math.max(0.011, 0.029 - sunBoost * 0.014 - a * 0.011),
  };
}

export const scotopicUniforms = {
  uScotopicAdapt: { value: 0 },
};

export function applyScotopicShader(mat: THREE.Material): void {
  if (mat.userData.__scotopicPatched) return;
  mat.userData.__scotopicPatched = true;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(mat, shader, renderer);
    shader.uniforms.uScotopicAdapt = scotopicUniforms.uScotopicAdapt;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uScotopicAdapt;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        if (uScotopicAdapt > 0.001) {
          float sLuma = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float liftedLuma = pow(clamp(sLuma, 0.0, 1.0), 0.86);
          vec3 rodColor = vec3(liftedLuma) * vec3(0.72, 0.85, 1.12);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, rodColor, clamp(uScotopicAdapt * 0.88, 0.0, 0.9));
        }`,
      );
  };
  mat.customProgramCacheKey = () => 'scotopic_v1';
}
