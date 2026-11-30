import type { WeatherKind } from './types';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private initialized = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.72;
      master.connect(ctx.destination);

      // Shared 2.5s white noise buffer for wind, rain, thunder, footsteps & static
      const bufSize = Math.floor(ctx.sampleRate * 2.5);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        out[i] = Math.random() * 2 - 1;
      }

      // 1. Sub-bass Forest Horror Drone
      const drone = ctx.createOscillator();
      drone.type = 'sawtooth';
      drone.frequency.value = 50;
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 135;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.05;
      drone.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      drone.start();

      // 2. Proximity VHS Static Bus
      const staticSrc = ctx.createBufferSource();
      staticSrc.buffer = noiseBuf;
      staticSrc.loop = true;
      const staticFilter = ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.value = 2100;
      staticFilter.Q.value = 0.7;
      const staticGain = ctx.createGain();
      staticGain.gain.value = 0;
      staticSrc.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(master);
      staticSrc.start();

      // 3. Continuous Pine Forest Wind Whoosh (slow LFO-swept bandpass)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 380;
      windFilter.Q.value = 1.6;
      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.14;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 180;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);
      windLfo.start();
      const windGain = ctx.createGain();
      windGain.gain.value = 0.04;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      // 4. Rain Patter Ambience Bus
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1650;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.droneOsc = drone;
      this.droneGain = droneGain;
      this.staticGain = staticGain;
      this.windGain = windGain;
      this.windFilter = windFilter;
      this.rainGain = rainGain;
      this.noiseBuffer = noiseBuf;
      this.initialized = true;
    } catch {
      // Ignore if AudioContext blocked
    }
  }

  public updateAmbience(
    staticIntensity: number,
    paused: boolean,
    weather: WeatherKind = 'clear',
    isNight = true,
  ): void {
    if (!this.ctx || !this.staticGain || !this.droneGain || !this.droneOsc || !this.windGain || !this.rainGain || !this.windFilter) {
      return;
    }
    const t = this.ctx.currentTime;
    const targetStatic = paused ? 0 : Math.pow(staticIntensity, 1.5) * 0.14 + (weather === 'red_moon' ? 0.025 : 0);
    const targetDrone = paused
      ? 0.01
      : (weather === 'red_moon' ? 0.1 : isNight ? 0.055 : 0.025) + staticIntensity * 0.09;

    const windVol = paused
      ? 0
      : weather === 'snow'
        ? 0.13
        : weather === 'thunderstorm'
          ? 0.11
          : weather === 'red_moon'
            ? 0.095
            : weather === 'rain'
              ? 0.07
              : weather === 'summer'
                ? 0.025
                : 0.045;
    const windFreq =
      weather === 'snow' ? 620 : weather === 'thunderstorm' ? 490 : weather === 'red_moon' ? 250 : 340;
    const rainVol = paused
      ? 0
      : weather === 'thunderstorm'
        ? 0.11
        : weather === 'rain'
          ? 0.065
          : 0;

    this.staticGain.gain.setTargetAtTime(targetStatic, t, 0.08);
    this.droneGain.gain.setTargetAtTime(targetDrone, t, 0.12);
    this.droneOsc.frequency.setTargetAtTime(
      (weather === 'red_moon' ? 42 : 50) + staticIntensity * 22,
      t,
      0.15,
    );
    this.windGain.gain.setTargetAtTime(windVol, t, 0.25);
    this.windFilter.frequency.setTargetAtTime(windFreq, t, 0.3);
    this.rainGain.gain.setTargetAtTime(rainVol, t, 0.25);
  }

  public playFootstep(sprinting: boolean, surface: 'dirt' | 'snow' | 'water' = 'dirt'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    // Low boot thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const pitchJitter = 0.9 + Math.random() * 0.2;
    osc.type = 'triangle';
    const baseFreq = surface === 'water' ? 145 : surface === 'snow' ? 125 : 96;
    osc.frequency.setValueAtTime((sprinting ? baseFreq * 1.18 : baseFreq) * pitchJitter, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.075);
    g.gain.setValueAtTime(sprinting ? 0.16 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.085);

    // Textured crunch / splash noise burst
    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = surface === 'water' ? 'bandpass' : surface === 'snow' ? 'highpass' : 'bandpass';
      filt.frequency.value = surface === 'water' ? 1800 : surface === 'snow' ? 2400 : 1150;
      filt.Q.value = surface === 'snow' ? 0.7 : 1.1;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(sprinting ? 0.095 : 0.06, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + (surface === 'snow' ? 0.11 : 0.08));
      nSrc.connect(filt);
      filt.connect(ng);
      ng.connect(this.masterGain);
      nSrc.start(t, Math.random() * 1.2, 0.14);
    }
  }

  public playThunder(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    // Sharp crack + long rolling thunder rumble
    if (this.noiseBuffer) {
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(1400, t);
      lowpass.frequency.exponentialRampToValueAtTime(95, t + 1.85);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.38, t);
      gain.gain.exponentialRampToValueAtTime(0.002, t + 2.1);
      crack.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.masterGain);
      crack.start(t, 0, 2.2);
    }

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(68, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 1.4);
    sg.gain.setValueAtTime(0.22, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 1.45);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 1.5);
  }

  public playRedMoonWarning(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [110, 103.83, 73.42].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + idx * 0.14);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, t + idx * 0.14 + 0.9);
      g.gain.setValueAtTime(0.18, t + idx * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.14 + 0.95);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + idx * 0.14);
      osc.stop(t + idx * 0.14 + 1.0);
    });
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(310, t + 0.12);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  public playLand(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.11);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playFlashlightClick(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.03);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playPageCollect(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [220, 277.18, 329.63, 466.16];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.045);
      g.gain.setValueAtTime(0.12, t + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.42);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.45);
    });
  }

  public playPickup(kind: 'battery' | 'cola' | 'ration' | 'water'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === 'cola' || kind === 'water' ? 'sine' : 'triangle';
    const f0 = kind === 'cola' ? 520 : kind === 'water' ? 600 : kind === 'ration' ? 360 : 440;
    const f1 = kind === 'cola' ? 920 : kind === 'water' ? 860 : kind === 'ration' ? 560 : 760;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + 0.16);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playPassout(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(95, t);
    thud.frequency.exponentialRampToValueAtTime(26, t + 0.38);
    thudGain.gain.setValueAtTime(0.34, t);
    thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(t);
    thud.stop(t + 0.45);

    const ring = this.ctx.createOscillator();
    const ringGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1480, t + 0.08);
    ringGain.gain.setValueAtTime(0.045, t + 0.08);
    ringGain.gain.exponentialRampToValueAtTime(0.0005, t + 1.6);
    ring.connect(ringGain);
    ringGain.connect(this.masterGain);
    ring.start(t + 0.08);
    ring.stop(t + 1.65);
  }

  public playTelegraph(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.34);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  public playFreeze(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.18);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  public playHurt(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.28);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  public playCraft(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [320, 480, 640].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      g.gain.setValueAtTime(0.14, t + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.16);
    });
  }

  public playBuild(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.14);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playSwing(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.11);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playHeartbeatPulse(bpm: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const intensity = Math.min(0.28, Math.max(0.05, (bpm - 110) / 360));
    [0, 0.14].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.09);
      g.gain.setValueAtTime(intensity * (idx === 0 ? 1 : 0.72), t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.11);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.12);
    });
  }

  public playMedicalUse(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      g.gain.setValueAtTime(0.14, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.22);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.24);
    });
  }

  public playDefibrillator(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.24);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playDartFire(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.09);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playVictory(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.08);
      g.gain.setValueAtTime(0.18, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.65);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.7);
    });
  }

  public dispose(): void {
    try {
      this.droneOsc?.stop();
      if (this.ctx && this.ctx.state !== 'closed') {
        void this.ctx.close();
      }
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
    this.initialized = false;
  }
}
