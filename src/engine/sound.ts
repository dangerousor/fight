import type { PlayerSlot, SfxId } from './types';

interface Voice {
  output: StereoPannerNode;
  sfx: SfxId;
  slot?: PlayerSlot;
}

export function isChargeSound(sfx: SfxId): boolean {
  return sfx === 'charge' || sfx === 'spiralCharge' || sfx === 'windRise' || sfx === 'bladeGather' ||
    sfx === 'royalCharge' || sfx === 'volleyRise';
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;
  private voice?: Voice;
  private sources = new Map<AudioScheduledSourceNode, Voice>();

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopAll();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.01);
    }
  }

  stopAll(): void {
    for (const source of this.sources.keys()) source.stop();
    this.sources.clear();
  }

  cancelCharge(slot: PlayerSlot): void {
    for (const [source, voice] of this.sources) {
      if (isChargeSound(voice.sfx) && voice.slot === slot) {
        source.stop();
        this.sources.delete(source);
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  play(sfx: SfxId, pan = 0, slot?: PlayerSlot): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const output = this.ctx.createStereoPanner();
    output.pan.value = pan;
    output.connect(this.masterGain);
    this.voice = { output, sfx, slot };

    switch (sfx) {
      case 'bladeSwing':
        this.playFilteredNoise(now, 0.145, 380, 3200, 'bandpass', 0.51);
        this.playFilteredNoise(now + 0.028, 0.11, 4600, 760, 'bandpass', 0.46);
        this.playTone(now, 0.125, 'triangle', 149, 56, 0.18);
        break;
      case 'shortSwing':
        this.playFilteredNoise(now, 0.08, 6200, 1350, 'bandpass', 0.47);
        this.playTone(now, 0.065, 'sine', 1700, 690, 0.13);
        break;
      case 'bladeHit':
      case 'bladeFinish':
        this.playFilteredNoise(now, 0.078, 8100, 900, 'bandpass', 0.92, 0.001);
        this.playTone(now, 0.18, 'triangle', 205, 43, 0.76, 0.003);
        this.playTone(now + 0.006, 0.19, 'sine', 1255, 1218, 0.25, 0.002);
        this.playTone(now + 0.008, 0.115, 'sine', 3310, 3150, 0.13);
        this.playFilteredNoise(now + 0.034, 0.15, 920, 180, 'lowpass', 0.47);
        if (sfx === 'bladeFinish') {
          this.playTone(now + 0.022, 0.34, 'sine', 119, 35, 0.59, 0.003);
          this.playFilteredNoise(now + 0.047, 0.28, 4100, 260, 'bandpass', 0.44);
        }
        break;
      case 'shortHit':
        this.playFilteredNoise(now, 0.058, 5800, 2700, 'highpass', 0.46, 0.001);
        this.playTone(now, 0.076, 'triangle', 490, 89, 0.46, 0.002);
        this.playTone(now, 0.105, 'sine', 2140, 2030, 0.34, 0.002);
        break;
      case 'bladeWave':
        this.playFilteredNoise(now, 0.26, 3200, 200, 'bandpass', 0.66, 0.004);
        this.playTone(now, 0.24, 'triangle', 515, 96, 0.28);
        this.playTone(now + 0.035, 0.19, 'sine', 1460, 520, 0.11);
        break;
      case 'bladeGather':
        this.playFilteredNoise(now, 0.48, 170, 3400, 'bandpass', 0.63, 0.29);
        this.playTone(now, 0.42, 'sine', 91, 205, 0.38, 0.08);
        this.playTone(now + 0.14, 0.34, 'sine', 538, 1360, 0.17, 0.06);
        break;
      case 'moonHit':
      case 'moonBreak': {
        const heavy = sfx === 'moonBreak';
        this.playFilteredNoise(now, 0.1, 6700, 680, 'highpass', 0.46, 0.001);
        this.playTone(now, heavy ? 0.33 : 0.15, 'triangle', heavy ? 168 : 276, 46, 0.74, 0.002);
        this.playTone(now + 0.01, 0.22, 'sine', 1710, 1250, 0.23, 0.002);
        this.playFilteredNoise(now + 0.03, heavy ? 0.45 : 0.24, 3000, 150, 'lowpass', 0.61);
        if (heavy) this.playTone(now + 0.075, 0.4, 'sine', 106, 32, 0.64);
        break;
      }
      case 'crossLock':
        this.playTone(now, 0.18, 'triangle', 420, 84, 0.51, 0.003);
        this.playTone(now + 0.012, 0.31, 'sine', 730, 1880, 0.23);
        this.playFilteredNoise(now, 0.085, 6200, 1300, 'bandpass', 0.72, 0.002);
        break;
      case 'crossWave':
        this.playFilteredNoise(now, 0.24, 5100, 340, 'bandpass', 0.68, 0.003);
        this.playTone(now, 0.3, 'triangle', 430, 55, 0.5, 0.002);
        this.playTone(now + 0.028, 0.24, 'sine', 1740, 710, 0.14);
        break;
      case 'crossHit':
        this.playTone(now, 0.17, 'triangle', 320, 43, 0.67, 0.003);
        this.playFilteredNoise(now, 0.15, 5900, 500, 'bandpass', 0.86, 0.002);
        this.playTone(now + 0.014, 0.2, 'sine', 2330, 1640, 0.21);
        this.playTone(now + 0.028, 0.35, 'sine', 135, 42, 0.68, 0.004);
        this.playFilteredNoise(now + 0.04, 0.29, 1900, 110, 'lowpass', 0.58);
        break;
      case 'shellShatter':
        this.playFilteredNoise(now, 0.17, 7400, 1600, 'highpass', 0.46, 0.002);
        for (const [i, freq] of [1900, 3140, 2470, 4460].entries()) {
          this.playTone(now + i * 0.017, 0.22, 'sine', freq, freq * 0.91, 0.19, 0.001);
        }
        break;
      case 'skyCut':
        this.playTone(now, 0.35, 'triangle', 164, 39, 0.76, 0.002);
        this.playFilteredNoise(now, 0.46, 7400, 180, 'bandpass', 0.84, 0.003);
        this.playTone(now + 0.028, 0.56, 'sine', 2320, 1950, 0.22, 0.003);
        this.playFilteredNoise(now + 0.1, 0.41, 200, 3750, 'bandpass', 0.57, 0.21);
        break;
      case 'royalCharge':
        this.playTone(now, 0.72, 'sine', 74, 228, 0.51, 0.14);
        this.playFilteredNoise(now, 0.71, 125, 4200, 'bandpass', 0.82, 0.58);
        this.playTone(now + 0.34, 0.35, 'triangle', 430, 1620, 0.23, 0.068);
        break;
      case 'royalLaunch':
        this.playFilteredNoise(now, 0.49, 5900, 126, 'bandpass', 0.91, 0.005);
        this.playTone(now, 0.42, 'triangle', 292, 50, 0.64, 0.003);
        this.playTone(now + 0.045, 0.36, 'sine', 1520, 176, 0.23);
        break;
      case 'royalCut':
        this.playFilteredNoise(now, 0.09, 8700, 1650, 'highpass', 0.62, 0.001);
        this.playTone(now, 0.23, 'sine', 2070, 1620, 0.37, 0.001);
        this.playTone(now, 0.19, 'triangle', 328, 68, 0.58, 0.002);
        break;
      case 'royalBreak':
        this.playTone(now, 0.65, 'sine', 127, 31, 0.91, 0.005);
        this.playTone(now, 0.29, 'triangle', 257, 52, 0.49, 0.002);
        this.playFilteredNoise(now, 0.8, 5200, 82, 'lowpass', 0.77, 0.004);
        for (const delay of [0.074, 0.143, 0.201]) {
          this.playFilteredNoise(now + delay, 0.27, 3400, 420, 'bandpass', 0.63, 0.005);
        }
        break;
      case 'spiralCharge':
        this.playFilteredNoise(now, 0.23, 360, 4100, 'bandpass', 0.55);
        this.playTone(now, 0.21, 'sine', 250, 940, 0.21);
        this.playTone(now + 0.018, 0.18, 'sine', 308, 1150, 0.13);
        break;
      case 'windRise':
        this.playFilteredNoise(now, 0.22, 620, 4800, 'bandpass', 0.62, 0.175);
        this.playTone(now, 0.21, 'sine', 630, 1920, 0.14, 0.04);
        break;
      case 'spiralHit':
        this.playTone(now, 0.16, 'triangle', 237, 48, 0.73, 0.002);
        this.playFilteredNoise(now, 0.18, 4400, 260, 'lowpass', 0.65, 0.002);
        this.playTone(now + 0.008, 0.155, 'sine', 1100, 220, 0.24, 0.004);
        break;
      case 'shurikenThrow':
        this.playTone(now, 0.35, 'sine', 1930, 674, 0.19);
        for (let i = 0; i < 4; i++) {
          this.playFilteredNoise(now + 0.036 * i, 0.11, 5700, 1140, 'bandpass', 0.42);
        }
        break;
      case 'windCut':
        this.playFilteredNoise(now, 0.19, 5200, 1150, 'bandpass', 0.68, 0.002);
        this.playTone(now, 0.13, 'triangle', 385, 97, 0.5, 0.002);
        this.playFilteredNoise(now + 0.036, 0.17, 740, 4100, 'bandpass', 0.43, 0.095);
        break;
      case 'lavaBreak':
        this.playTone(now, 0.28, 'triangle', 158, 48, 0.76, 0.002);
        this.playFilteredNoise(now, 0.33, 2600, 135, 'lowpass', 0.7, 0.003);
        for (const delay of [0.009, 0.048, 0.072, 0.149]) {
          this.playFilteredNoise(now + delay, 0.07, 5700, 660, 'bandpass', 0.49, 0.002);
        }
        break;
      case 'beastBreak':
        this.playTone(now, 0.16, 'triangle', 414, 49, 0.61, 0.002);
        this.playTone(now + 0.012, 0.54, 'sine', 116, 31, 0.84, 0.006);
        this.playFilteredNoise(now, 0.49, 3800, 86, 'lowpass', 0.73, 0.003);
        this.playFilteredNoise(now + 0.068, 0.41, 260, 1950, 'bandpass', 0.49, 0.13);
        break;
      case 'sageCrash':
        this.playTone(now, 0.42, 'triangle', 174, 41, 0.85, 0.003);
        this.playFilteredNoise(now, 0.45, 4700, 220, 'lowpass', 0.72, 0.003);
        this.playTone(now + 0.036, 0.5, 'sine', 108, 36, 0.65);
        this.playFilteredNoise(now + 0.07, 0.44, 270, 2450, 'bandpass', 0.55, 0.105);
        break;
      case 'volleyRise':
        this.playFilteredNoise(now, 0.38, 215, 5600, 'bandpass', 0.67, 0.31);
        for (let i = 0; i < 4; i++) {
          this.playTone(now + 0.052 * i, 0.27, 'sine', 210 + 94 * i, 670 + 186 * i, 0.14, 0.05);
        }
        break;
      case 'volleyThrow':
        for (let i = 0; i < 5; i++) {
          this.playFilteredNoise(now + 0.025 * i, 0.25, 4650 - i * 530, 221, 'bandpass', 0.53, 0.006);
        }
        this.playTone(now, 0.34, 'triangle', 615, 102, 0.35);
        break;
      case 'tailHit':
        this.playFilteredNoise(now, 0.1, 5400, 980, 'bandpass', 0.68, 0.003);
        this.playTone(now, 0.116, 'triangle', 283, 68, 0.39, 0.002);
        break;
      case 'tailStorm':
        this.playTone(now, 0.53, 'triangle', 169, 42, 0.81, 0.002);
        this.playFilteredNoise(now, 0.71, 5300, 240, 'lowpass', 0.73, 0.004);
        this.playTone(now + 0.075, 0.64, 'sine', 105, 30, 0.71);
        this.playFilteredNoise(now + 0.09, 0.72, 510, 7600, 'bandpass', 0.58, 0.21);
        this.playFilteredNoise(now + 0.27, 0.6, 4600, 120, 'bandpass', 0.48, 0.04);
        break;
      case 'vortexHit':
        this.playTone(now, 0.33, 'triangle', 143, 35, 0.76, 0.002);
        this.playFilteredNoise(now, 0.38, 4200, 260, 'lowpass', 0.65, 0.001);
        this.playFilteredNoise(now + 0.04, 0.25, 1120, 6100, 'bandpass', 0.5);
        this.playTone(now + 0.06, 0.4, 'sine', 110, 36, 0.52);
        break;
      case 'bladeSplit':
        this.playTone(now, 0.26, 'triangle', 140, 41, 0.61);
        this.playFilteredNoise(now, 0.36, 420, 5800, 'bandpass', 0.56);
        this.playTone(now + 0.042, 0.29, 'sine', 965, 1030, 0.32, 0.002);
        this.playTone(now + 0.11, 0.31, 'sine', 1968, 2030, 0.24, 0.002);
        break;
      case 'palmSwing':
        this.playFilteredNoise(now, 0.085, 2100, 460, 'bandpass', 0.57, 0.005);
        break;
      case 'palmHit':
      case 'palmFinish':
        this.playTone(now, 0.116, 'triangle', 247, 52, 0.72, 0.002);
        this.playFilteredNoise(now, 0.05, 2600, 700, 'lowpass', 0.78, 0.001);
        this.playTone(now + 0.007, 0.067, 'sine', 150, 65, 0.39);
        if (sfx === 'palmFinish') {
          this.playTone(now + 0.013, 0.23, 'triangle', 165, 48, 0.51, 0.002);
          this.playFilteredNoise(now + 0.023, 0.19, 1840, 110, 'lowpass', 0.65);
        }
        break;
      case 'echoIn':
      case 'echoOut': {
        const enter = sfx === 'echoIn';
        this.playFilteredNoise(now, 0.118, enter ? 650 : 4400, enter ? 5700 : 1400, 'bandpass', enter ? 0.48 : 0.24);
        this.playFilteredNoise(now + 0.028, 0.06, 3700, 2200, 'highpass', 0.14);
        this.playTone(now, 0.09, 'sine', enter ? 540 : 940, enter ? 1130 : 410, 0.11);
        break;
      }
      case 'echoStep':
        this.playTone(now, 0.062, 'triangle', 252, 104, 0.26, 0.003);
        this.playFilteredNoise(now, 0.038, 3400, 1600, 'bandpass', 0.31, 0.002);
        break;
      case 'echoHit':
        this.playFilteredNoise(now, 0.056, 4700, 1600, 'bandpass', 0.88, 0.001);
        this.playTone(now, 0.096, 'triangle', 630, 123, 0.51, 0.002);
        this.playTone(now + 0.009, 0.13, 'sine', 163, 58, 0.56, 0.002);
        break;
      case 'echoBurst':
        this.playFilteredNoise(now, 0.42, 440, 4800, 'bandpass', 0.68);
        this.playTone(now, 0.32, 'sine', 240, 58, 0.68);
        for (let i = 0; i < 4; i++) {
          this.playTone(now + i * 0.048, 0.16, 'triangle', 540 + i * 140, 830 + i * 155, 0.17);
        }
        break;
      case 'groundImpact':
        this.playFilteredNoise(now, 0.15, 1800, 200, 'lowpass', 0.61, 0.002);
        this.playTone(now, 0.21, 'sine', 118, 36, 0.67, 0.004);
        break;
      case 'swingLight':
        this.playFilteredNoise(now, 0.07, 1400, 400, 'bandpass', 0.25);
        break;
      case 'swingHeavy':
        this.playFilteredNoise(now, 0.13, 900, 220, 'bandpass', 0.42);
        this.playTone(now, 0.1, 'triangle', 220, 95, 0.22);
        break;
      case 'hitLight':
        this.playTone(now, 0.09, 'square', 280, 68, 0.45);
        this.playFilteredNoise(now, 0.07, 2200, 600, 'lowpass', 0.35);
        break;
      case 'hitHeavy':
        this.playTone(now, 0.17, 'sawtooth', 175, 42, 0.65);
        this.playTone(now, 0.11, 'square', 420, 110, 0.32);
        this.playFilteredNoise(now, 0.15, 1600, 220, 'lowpass', 0.55);
        break;
      case 'hitSuper':
        this.playTone(now, 0.12, 'sawtooth', 320, 75, 0.5);
        this.playTone(now, 0.12, 'square', 960, 260, 0.28);
        this.playFilteredNoise(now, 0.11, 3200, 700, 'bandpass', 0.48);
        break;
      case 'block':
        this.playTone(now, 0.08, 'triangle', 1100, 520, 0.35);
        this.playTone(now, 0.06, 'square', 1650, 980, 0.24);
        break;
      case 'guardBreak':
        this.playTone(now, 0.24, 'sawtooth', 680, 95, 0.55);
        this.playFilteredNoise(now, 0.22, 3400, 400, 'bandpass', 0.6);
        break;
      case 'jump':
        this.playTone(now, 0.1, 'triangle', 210, 540, 0.28);
        break;
      case 'dash':
        // High-speed anime instant-step zip + crisp ring
        this.playTone(now, 0.06, 'sine', 1900, 460, 0.34);
        this.playTone(now + 0.035, 0.09, 'triangle', 720, 2400, 0.28);
        this.playFilteredNoise(now, 0.11, 4200, 900, 'highpass', 0.34);
        break;
      case 'kiBlast':
        this.playTone(now, 0.15, 'sawtooth', 980, 290, 0.38);
        this.playTone(now, 0.12, 'sine', 1520, 620, 0.26);
        this.playFilteredNoise(now, 0.12, 2800, 700, 'bandpass', 0.28);
        break;
      case 'charge':
        // Harmonic energy gathering rise
        this.playTone(now, 0.46, 'sawtooth', 120, 480, 0.34);
        this.playTone(now, 0.46, 'sine', 240, 960, 0.24);
        this.playFilteredNoise(now, 0.44, 500, 2400, 'bandpass', 0.28);
        break;
      case 'beamFire':
        // Massive energy wave blast + sustained plasma crackle
        this.playTone(now, 0.28, 'sawtooth', 140, 44, 0.68);
        this.playTone(now, 0.68, 'sawtooth', 520, 260, 0.36);
        this.playTone(now, 0.68, 'square', 1040, 580, 0.2);
        this.playFilteredNoise(now, 0.72, 2400, 480, 'bandpass', 0.62);
        break;
      case 'barrageTick':
        // Rapid meteor-punch / starlight flurry crack
        this.playTone(now, 0.045, 'square', 1120 + Math.random() * 340, 360, 0.28);
        this.playFilteredNoise(now, 0.045, 3600, 1200, 'bandpass', 0.36);
        break;
      case 'cometImpact':
        // Shimmering star chime + massive impact boom
        this.playTone(now, 0.08, 'sine', 1046, 1568, 0.26);
        this.playTone(now + 0.04, 0.1, 'sine', 1318, 2093, 0.24);
        this.playTone(now + 0.03, 0.34, 'sawtooth', 165, 38, 0.72);
        this.playFilteredNoise(now + 0.03, 0.36, 2600, 180, 'lowpass', 0.66);
        break;
      case 'burstAura':
        // Explosive golden flame / starlight power-up roar
        this.playTone(now, 0.55, 'sawtooth', 95, 360, 0.52);
        this.playTone(now + 0.06, 0.5, 'triangle', 330, 660, 0.34);
        this.playTone(now + 0.12, 0.45, 'sine', 495, 990, 0.25);
        this.playFilteredNoise(now, 0.58, 420, 3200, 'bandpass', 0.54);
        break;
      case 'assistCall':
        this.playTone(now, 0.09, 'square', 523, 784, 0.32);
        this.playTone(now + 0.07, 0.14, 'square', 784, 1175, 0.3);
        break;
      case 'roundBell':
        this.playTone(now, 0.45, 'triangle', 660, 650, 0.35);
        this.playTone(now, 0.45, 'sine', 1320, 1310, 0.24);
        break;
      case 'ko':
        this.playTone(now, 0.55, 'sawtooth', 190, 36, 0.72);
        this.playTone(now + 0.08, 0.42, 'square', 380, 88, 0.36);
        this.playFilteredNoise(now, 0.52, 2200, 150, 'lowpass', 0.65);
        break;
    }
  }

  private schedule(source: AudioScheduledSourceNode, gain: GainNode, start: number, duration: number): void {
    if (!this.voice) return;
    // Bound the simultaneous layers, including delayed notes in a burst.
    if (this.sources.size >= 32) {
      const oldest = this.sources.keys().next().value;
      if (oldest) {
        oldest.stop();
        this.sources.delete(oldest);
      }
    }
    this.sources.set(source, this.voice);
    source.onended = () => this.sources.delete(source);
    gain.connect(this.voice.output);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  private playTone(
    start: number,
    duration: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    volume: number,
    attack = 0.015
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    this.schedule(osc, gain, start, duration);
  }

  private playFilteredNoise(
    start: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    filterType: BiquadFilterType,
    volume: number,
    attack = 0.012
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), start + duration);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    this.schedule(src, gain, start, duration);
  }
}
