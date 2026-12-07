import { ActiveEventSnapshot, BiomeId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private rainActive = false;

  private ambienceInitialized = false;
  private ambientNoiseSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private thermalGain: GainNode | null = null;
  private wetlandGain: GainNode | null = null;
  private chorusOsc: OscillatorNode | null = null;
  private chorusGain: GainNode | null = null;
  private lastSoundscapeUpdateMs = 0;
  private lastBiomeKey = '';
  private lastTargetLevels = { wind: -1, surf: -1, thermal: -1, wetland: -1, chorus: -1 };

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public initAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceInitialized) return;

    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.996 * b0 + white * 0.032;
      b1 = 0.98 * b1 + white * 0.06;
      ch[i] = (b0 + b1) * 0.4;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;

    const makeBus = (type: BiquadFilterType, freq: number, q = 0.9) => {
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      return gain;
    };

    this.windGain = makeBus('bandpass', 520, 0.7);
    this.surfGain = makeBus('lowpass', 360, 0.8);
    this.thermalGain = makeBus('bandpass', 180, 1.8);
    this.wetlandGain = makeBus('bandpass', 980, 1.2);
    noiseSrc.start();
    this.ambientNoiseSource = noiseSrc;

    const chorusOsc = ctx.createOscillator();
    chorusOsc.type = 'sine';
    chorusOsc.frequency.value = 392;
    const chorusGain = ctx.createGain();
    chorusGain.gain.setValueAtTime(0, ctx.currentTime);
    chorusOsc.connect(chorusGain);
    chorusGain.connect(ctx.destination);
    chorusOsc.start();
    this.chorusOsc = chorusOsc;
    this.chorusGain = chorusGain;

    this.ambienceInitialized = true;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted && !this.ambienceInitialized) {
      this.initAmbience();
    }
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.rainGain) {
        this.rainGain.gain.setTargetAtTime(muted ? 0 : this.rainActive ? 0.045 : 0, now, 0.25);
      }
      if (muted) {
        this.windGain?.gain.setTargetAtTime(0, now, 0.2);
        this.surfGain?.gain.setTargetAtTime(0, now, 0.2);
        this.thermalGain?.gain.setTargetAtTime(0, now, 0.2);
        this.wetlandGain?.gain.setTargetAtTime(0, now, 0.2);
        this.chorusGain?.gain.setTargetAtTime(0, now, 0.2);
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBiomeSoundscape(
    biome: BiomeId,
    ecosystemHealth: number,
    activeEvent: ActiveEventSnapshot | null,
    nowMs = Date.now(),
  ) {
    if (this.muted || !this.ctx || !this.ambienceInitialized) return;
    const key = `${biome}:${activeEvent?.id ?? ''}:${activeEvent?.phase ?? ''}`;
    if (key === this.lastBiomeKey && nowMs - this.lastSoundscapeUpdateMs < 250) {
      return;
    }
    if (nowMs - this.lastSoundscapeUpdateMs < 250 && key === this.lastBiomeKey) {
      return;
    }

    const healthNorm = Math.max(0, Math.min(1, ecosystemHealth / 100));
    const isTide = activeEvent?.id === 'marea' && activeEvent.phase === 'activo';
    const isVolcano = activeEvent?.id === 'pulso_volcanico' && activeEvent.phase === 'activo';

    const wind = biome === 'pradera' || biome === 'volcan' ? 0.018 : 0.008;
    const surf = biome === 'costa' ? (isTide ? 0.032 : 0.02) : 0;
    const thermal =
      biome === 'canon' || biome === 'volcan' ? (isVolcano ? 0.026 : 0.012) : 0;
    const wetland = biome === 'humedal' ? 0.012 : 0;
    const chorus =
      biome === 'bosque' || biome === 'pradera' || biome === 'claro'
        ? 0.004 * healthNorm
        : 0.0015 * healthNorm;

    const prev = this.lastTargetLevels;
    const maxDelta = Math.max(
      Math.abs(wind - prev.wind),
      Math.abs(surf - prev.surf),
      Math.abs(thermal - prev.thermal),
      Math.abs(wetland - prev.wetland),
      Math.abs(chorus - prev.chorus),
    );
    if (maxDelta <= 0.01 && key === this.lastBiomeKey) {
      return;
    }

    this.lastSoundscapeUpdateMs = nowMs;
    this.lastBiomeKey = key;
    this.lastTargetLevels = { wind, surf, thermal, wetland, chorus };

    const t = this.ctx.currentTime;
    this.windGain?.gain.setTargetAtTime(wind, t, 0.5);
    this.surfGain?.gain.setTargetAtTime(surf, t, 0.5);
    this.thermalGain?.gain.setTargetAtTime(thermal, t, 0.5);
    this.wetlandGain?.gain.setTargetAtTime(wetland, t, 0.5);
    this.chorusGain?.gain.setTargetAtTime(chorus, t, 0.6);
  }

  public playStormThunder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playVolcanoRumble() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 1.1);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  public playBiomeBloomChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.07;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.07, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  public dispose() {
    const stopSafe = (node: { stop?: () => void; disconnect: () => void } | null) => {
      if (!node) return;
      try {
        node.stop?.();
      } catch {
        // Ignore already-stopped nodes
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };

    stopSafe(this.rainSource);
    stopSafe(this.ambientNoiseSource);
    stopSafe(this.chorusOsc);
    stopSafe(this.rainGain);
    stopSafe(this.windGain);
    stopSafe(this.surfGain);
    stopSafe(this.thermalGain);
    stopSafe(this.wetlandGain);
    stopSafe(this.chorusGain);

    this.rainSource = null;
    this.rainGain = null;
    this.ambientNoiseSource = null;
    this.windGain = null;
    this.surfGain = null;
    this.thermalGain = null;
    this.wetlandGain = null;
    this.chorusOsc = null;
    this.chorusGain = null;
    this.ambienceInitialized = false;
    this.lastBiomeKey = '';
    this.lastSoundscapeUpdateMs = 0;
    this.lastTargetLevels = { wind: -1, surf: -1, thermal: -1, wetland: -1, chorus: -1 };

    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  public setRainAmbience(active: boolean) {
    this.rainActive = active;
    if (!this.ctx && !active) return;
    const ctx = this.ctx || (active ? this.ensureContext() : null);
    if (!ctx) return;

    if (active && !this.rainSource) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.055;
        ch[i] = (b0 + b1 + white * 0.14) * 0.45;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rainSource = src;
      this.rainGain = gain;
    }

    if (this.rainGain) {
      const targetVol = !this.muted && active ? 0.045 : 0;
      this.rainGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.35);
    }
  }

  public playFootstep(sprinting: boolean, crouching = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const interval = crouching ? 0.56 : sprinting ? 0.25 : 0.38;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;

    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = crouching
      ? 340 + Math.random() * 60
      : sprinting
        ? 620 + Math.random() * 140
        : 480 + Math.random() * 100;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(crouching ? 0.018 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playSplash(intensity = 0.7) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.28 + intensity * 0.16;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.34));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750 + intensity * 350, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + duration);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playWaterStroke(sprinting: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const interval = sprinting ? 0.34 : 0.52;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;

    const duration = 0.18;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI) * Math.exp(-t * 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(sprinting ? 520 : 380, now);
    filter.frequency.exponentialRampToValueAtTime(210, now + duration);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(sprinting ? 0.06 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playAnimalCall(speciesId: string, volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (speciesId === 'buho_nival') {
      [260, 225].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + i * 0.28;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t0 + 0.22);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(volume, t0 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
    } else if (speciesId === 'rana_esmeralda') {
      [0, 0.14].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + offset;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(640, t0);
        osc.frequency.exponentialRampToValueAtTime(920, t0 + 0.08);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(volume * 0.9, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.11);
      });
    } else if (speciesId === 'halcon_crater') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.34);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 2.0;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume * 0.65, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      [980, 1260, 1140].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + i * 0.09;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t0 + 0.07);
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.linearRampToValueAtTime(volume * 0.75, t0 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.09);
      });
    }
  }

  public playCameraShutter() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.25));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playSampleCollect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.055;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  }

  public playHealChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.08, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.48);
    });
  }

  public playScanTick(progress: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420 + progress * 440, now);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playDiscoveryChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playActionSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.06;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  public playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.09;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }
}

export const soundEngine = new SoundEngine();
