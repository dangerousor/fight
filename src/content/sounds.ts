import { cue, type SoundBank, type SoundRecipe } from '../engine/sound';

const palmHit: SoundRecipe = (audio, now, sfx) => {
  audio.playTone(now, 0.116, 'triangle', 247, 52, 0.72, 0.002);
  audio.playFilteredNoise(now, 0.05, 2600, 700, 'lowpass', 0.78, 0.001);
  audio.playTone(now + 0.007, 0.067, 'sine', 150, 65, 0.39);
  if (sfx === 'palmFinish') {
    audio.playTone(now + 0.013, 0.23, 'triangle', 165, 48, 0.51, 0.002);
    audio.playFilteredNoise(now + 0.023, 0.19, 1840, 110, 'lowpass', 0.65);
  }
};

const kickHit: SoundRecipe = (audio, t, sfx) => {
  const finish = sfx === 'kickFinish';
  audio.playFilteredNoise(t, 0.042, 5200, 1150, 'bandpass', 0.78, 0.001);
  audio.playTone(t, 0.11, 'triangle', 330, 62, 0.67, 0.001);
  audio.playTone(t + 0.008, finish ? 0.26 : 0.12, 'sine', 147, finish ? 38 : 69, finish ? 0.93 : 0.5, 0.003);
  if (finish) audio.playFilteredNoise(t + 0.027, 0.21, 1800, 120, 'lowpass', 0.87);
};

export const commonSounds: SoundBank = {
  shortSwing: cue('短刃挥动', (audio, now) => {
    audio.playFilteredNoise(now, 0.08, 6200, 1350, 'bandpass', 0.47);
    audio.playTone(now, 0.065, 'sine', 1700, 690, 0.13);
  }),
  shortHit: cue('短刃命中', (audio, now) => {
    audio.playFilteredNoise(now, 0.058, 5800, 2700, 'highpass', 0.46, 0.001);
    audio.playTone(now, 0.076, 'triangle', 490, 89, 0.46, 0.002);
    audio.playTone(now, 0.105, 'sine', 2140, 2030, 0.34, 0.002);
  }),
  palmSwing: cue('出掌', (audio, now) => {
    audio.playFilteredNoise(now, 0.085, 2100, 460, 'bandpass', 0.57, 0.005);
  }),
  palmHit: cue('掌击', palmHit),
  palmFinish: cue('掌击收尾', palmHit),
  kickHit: cue('腿击', kickHit),
  kickFinish: cue('重踢收尾', kickHit),
  bodyBlow: cue('沉拳', (audio, t) => {
    audio.playFilteredNoise(t, 0.065, 1750, 360, 'lowpass', 0.77, 0.001);
    audio.playTone(t, 0.11, 'triangle', 205, 54, 0.8, 0.002);
    audio.playTone(t + 0.012, 0.13, 'sine', 116, 48, 0.46);
  }),
  groundImpact: cue('落地', (audio, now) => {
    audio.playFilteredNoise(now, 0.15, 1800, 200, 'lowpass', 0.61, 0.002);
    audio.playTone(now, 0.21, 'sine', 118, 36, 0.67, 0.004);
  }),
  swingLight: cue('轻挥', (audio, now) => {
    audio.playFilteredNoise(now, 0.07, 1400, 400, 'bandpass', 0.25);
  }),
  swingHeavy: cue('重挥', (audio, now) => {
    audio.playFilteredNoise(now, 0.13, 900, 220, 'bandpass', 0.42);
    audio.playTone(now, 0.1, 'triangle', 220, 95, 0.22);
  }),
  hitLight: cue('轻击', (audio, now) => {
    audio.playTone(now, 0.09, 'square', 280, 68, 0.45);
    audio.playFilteredNoise(now, 0.07, 2200, 600, 'lowpass', 0.35);
  }),
  hitHeavy: cue('重击', (audio, now) => {
    audio.playTone(now, 0.17, 'sawtooth', 175, 42, 0.65);
    audio.playTone(now, 0.11, 'square', 420, 110, 0.32);
    audio.playFilteredNoise(now, 0.15, 1600, 220, 'lowpass', 0.55);
  }),
  hitSuper: cue('必杀命中', (audio, now) => {
    audio.playTone(now, 0.12, 'sawtooth', 320, 75, 0.5);
    audio.playTone(now, 0.12, 'square', 960, 260, 0.28);
    audio.playFilteredNoise(now, 0.11, 3200, 700, 'bandpass', 0.48);
  }),
  block: cue('格挡', (audio, now) => {
    audio.playTone(now, 0.08, 'triangle', 1100, 520, 0.35);
    audio.playTone(now, 0.06, 'square', 1650, 980, 0.24);
  }),
  guardBreak: cue('破防', (audio, now) => {
    audio.playTone(now, 0.24, 'sawtooth', 680, 95, 0.55);
    audio.playFilteredNoise(now, 0.22, 3400, 400, 'bandpass', 0.6);
  }),
  jump: cue('跳跃', (audio, now) => {
    audio.playTone(now, 0.1, 'triangle', 210, 540, 0.28);
  }),
  dash: cue('瞬步', (audio, now) => {
    // High-speed anime instant-step zip + crisp ring
    audio.playTone(now, 0.06, 'sine', 1900, 460, 0.34);
    audio.playTone(now + 0.035, 0.09, 'triangle', 720, 2400, 0.28);
    audio.playFilteredNoise(now, 0.11, 4200, 900, 'highpass', 0.34);
  }),
  kiBlast: cue('气弹', (audio, now) => {
    audio.playTone(now, 0.15, 'sawtooth', 980, 290, 0.38);
    audio.playTone(now, 0.12, 'sine', 1520, 620, 0.26);
    audio.playFilteredNoise(now, 0.12, 2800, 700, 'bandpass', 0.28);
  }),
  charge: cue('蓄力', (audio, now) => {
    // Harmonic energy gathering rise
    audio.playTone(now, 0.46, 'sawtooth', 120, 480, 0.34);
    audio.playTone(now, 0.46, 'sine', 240, 960, 0.24);
    audio.playFilteredNoise(now, 0.44, 500, 2400, 'bandpass', 0.28);
  }),
  beamFire: cue('光束发射', (audio, now) => {
    // Massive energy wave blast + sustained plasma crackle
    audio.playTone(now, 0.28, 'sawtooth', 140, 44, 0.68);
    audio.playTone(now, 0.68, 'sawtooth', 520, 260, 0.36);
    audio.playTone(now, 0.68, 'square', 1040, 580, 0.2);
    audio.playFilteredNoise(now, 0.72, 2400, 480, 'bandpass', 0.62);
  }),
  cometImpact: cue('彗星冲击', (audio, now) => {
    // Shimmering star chime + massive impact boom
    audio.playTone(now, 0.08, 'sine', 1046, 1568, 0.26);
    audio.playTone(now + 0.04, 0.1, 'sine', 1318, 2093, 0.24);
    audio.playTone(now + 0.03, 0.34, 'sawtooth', 165, 38, 0.72);
    audio.playFilteredNoise(now + 0.03, 0.36, 2600, 180, 'lowpass', 0.66);
  }),
  burstAura: cue('爆气', (audio, now) => {
    // Explosive golden flame / starlight power-up roar
    audio.playTone(now, 0.55, 'sawtooth', 95, 360, 0.52);
    audio.playTone(now + 0.06, 0.5, 'triangle', 330, 660, 0.34);
    audio.playTone(now + 0.12, 0.45, 'sine', 495, 990, 0.25);
    audio.playFilteredNoise(now, 0.58, 420, 3200, 'bandpass', 0.54);
  }),
  assistCall: cue('援护登场', (audio, now) => {
    audio.playTone(now, 0.09, 'square', 523, 784, 0.32);
    audio.playTone(now + 0.07, 0.14, 'square', 784, 1175, 0.3);
  }),
  roundBell: cue('开局', (audio, now) => {
    audio.playTone(now, 0.45, 'triangle', 660, 650, 0.35);
    audio.playTone(now, 0.45, 'sine', 1320, 1310, 0.24);
  }),
  ko: cue('击倒', (audio, now) => {
    audio.playTone(now, 0.55, 'sawtooth', 190, 36, 0.72);
    audio.playTone(now + 0.08, 0.42, 'square', 380, 88, 0.36);
    audio.playFilteredNoise(now, 0.52, 2200, 150, 'lowpass', 0.65);
  }),
};
