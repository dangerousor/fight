import type { SfxId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.01);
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

  play(sfx: SfxId): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    switch (sfx) {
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

  private playTone(
    start: number,
    duration: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    volume: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private playFilteredNoise(
    start: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    filterType: BiquadFilterType,
    volume: number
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
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(start);
    src.stop(start + duration + 0.02);
  }
}
