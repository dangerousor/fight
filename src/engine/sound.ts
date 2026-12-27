import type { PlayerSlot, SfxId } from './types';

interface Voice {
  output: StereoPannerNode;
  charge: boolean;
  slot?: PlayerSlot;
}

export type SoundRecipe = (audio: Pick<SoundEngine, 'playTone' | 'playFilteredNoise'>, now: number, sfx: SfxId) => void;
export type SoundBank = Partial<Record<SfxId, { label: string; play: SoundRecipe }>>;

export function cue(label: string, play: SoundRecipe) {
  return { label, play };
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;
  private voice?: Voice;
  private sources = new Map<AudioScheduledSourceNode, Voice>();

  constructor(private readonly recipes: SoundBank) {}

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
      if (voice.charge && voice.slot === slot) {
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

  play(sfx: SfxId, pan = 0, slot?: PlayerSlot, charge = false): void {
    const recipe = this.recipes[sfx];
    if (!recipe) throw new Error(`未注册音效：${sfx}`);
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const output = this.ctx.createStereoPanner();
    output.pan.value = pan;
    output.connect(this.masterGain);
    this.voice = { output, charge, slot };
    recipe.play(this, now, sfx);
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

  playTone(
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

  playFilteredNoise(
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
