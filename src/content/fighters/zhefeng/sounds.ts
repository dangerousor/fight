import { cue, type SoundBank, type SoundRecipe } from '../../../engine/sound';

const bladeHit: SoundRecipe = (audio, now, sfx) => {
  audio.playFilteredNoise(now, 0.078, 8100, 900, 'bandpass', 0.92, 0.001);
  audio.playTone(now, 0.18, 'triangle', 205, 43, 0.76, 0.003);
  audio.playTone(now + 0.006, 0.19, 'sine', 1255, 1218, 0.25, 0.002);
  audio.playTone(now + 0.008, 0.115, 'sine', 3310, 3150, 0.13);
  audio.playFilteredNoise(now + 0.034, 0.15, 920, 180, 'lowpass', 0.47);
  if (sfx === 'bladeFinish') {
    audio.playTone(now + 0.022, 0.34, 'sine', 119, 35, 0.59, 0.003);
    audio.playFilteredNoise(now + 0.047, 0.28, 4100, 260, 'bandpass', 0.44);
  }
};

const moonHit: SoundRecipe = (audio, now, sfx) => {
  const heavy = sfx === 'moonBreak';
  audio.playFilteredNoise(now, 0.1, 6700, 680, 'highpass', 0.46, 0.001);
  audio.playTone(now, heavy ? 0.33 : 0.15, 'triangle', heavy ? 168 : 276, 46, 0.74, 0.002);
  audio.playTone(now + 0.01, 0.22, 'sine', 1710, 1250, 0.23, 0.002);
  audio.playFilteredNoise(now + 0.03, heavy ? 0.45 : 0.24, 3000, 150, 'lowpass', 0.61);
  if (heavy) audio.playTone(now + 0.075, 0.4, 'sine', 106, 32, 0.64);
};

const fracture: SoundRecipe = (audio, now, sfx) => {
  const finish = sfx === 'moonCrash';
  audio.playFilteredNoise(now, 0.068, 8200, 1120, 'bandpass', 0.88, 0.001);
  audio.playTone(now, 0.15, 'triangle', finish ? 245 : 364, 54, 0.74, 0.002);
  audio.playTone(now + 0.009, 0.24, 'sine', 2180, 1680, 0.19, 0.002);
  audio.playFilteredNoise(now + 0.048, finish ? 0.39 : 0.21, 3900, 210, 'lowpass', 0.58);
  if (finish) {
    audio.playTone(now + 0.038, 0.4, 'sine', 132, 33, 0.81, 0.004);
    audio.playFilteredNoise(now + 0.11, 0.22, 870, 3600, 'bandpass', 0.32, 0.05);
  }
};

export const sounds: SoundBank = {
  bladeSwing: cue('挥刀', (audio, now) => {
    audio.playFilteredNoise(now, 0.145, 380, 3200, 'bandpass', 0.51);
    audio.playFilteredNoise(now + 0.028, 0.11, 4600, 760, 'bandpass', 0.46);
    audio.playTone(now, 0.125, 'triangle', 149, 56, 0.18);
  }),
  bladeHit: cue('刀锋命中', bladeHit),
  bladeFinish: cue('重斩收尾', bladeHit),
  returnSlice: cue('回扫切入', (audio, now) => {
    audio.playFilteredNoise(now, 0.085, 7800, 950, 'bandpass', 0.9, 0.001);
    audio.playTone(now, 0.14, 'triangle', 294, 58, 0.68, 0.002);
    audio.playTone(now + 0.012, 0.17, 'sine', 1650, 2290, 0.21, 0.003);
    audio.playFilteredNoise(now + 0.025, 0.13, 680, 4800, 'bandpass', 0.37, 0.027);
  }),
  twinCleave: cue('双刃交剪', (audio, now) => {
    audio.playFilteredNoise(now, 0.12, 6800, 420, 'bandpass', 0.86, 0.001);
    audio.playTone(now, 0.14, 'triangle', 305, 57, 0.64, 0.002);
    audio.playTone(now, 0.22, 'sine', 1900, 1430, 0.25, 0.002);
    audio.playTone(now + 0.012, 0.21, 'sine', 2340, 2910, 0.17, 0.003);
    audio.playTone(now + 0.035, 0.34, 'sine', 133, 34, 0.78, 0.004);
    audio.playFilteredNoise(now + 0.045, 0.26, 2110, 170, 'lowpass', 0.55);
  }),
  bladeWave: cue('月牙出手', (audio, now) => {
    audio.playFilteredNoise(now, 0.26, 3200, 200, 'bandpass', 0.66, 0.004);
    audio.playTone(now, 0.24, 'triangle', 515, 96, 0.28);
    audio.playTone(now + 0.035, 0.19, 'sine', 1460, 520, 0.11);
  }),
  bladeGather: cue('刀锋蓄力', (audio, now) => {
    audio.playFilteredNoise(now, 0.48, 170, 3400, 'bandpass', 0.63, 0.29);
    audio.playTone(now, 0.42, 'sine', 91, 205, 0.38, 0.08);
    audio.playTone(now + 0.14, 0.34, 'sine', 538, 1360, 0.17, 0.06);
  }),
  moonHit: cue('月牙命中', moonHit),
  moonBreak: cue('月牙爆裂', moonHit),
  moonCut: cue('月牙截击', fracture),
  moonCrash: cue('月牙碎裂', fracture),
  crossLock: cue('十字截停', (audio, now) => {
    audio.playTone(now, 0.18, 'triangle', 420, 84, 0.51, 0.003);
    audio.playTone(now + 0.012, 0.31, 'sine', 730, 1880, 0.23);
    audio.playFilteredNoise(now, 0.085, 6200, 1300, 'bandpass', 0.72, 0.002);
  }),
  crossWave: cue('十字出手', (audio, now) => {
    audio.playFilteredNoise(now, 0.24, 5100, 340, 'bandpass', 0.68, 0.003);
    audio.playTone(now, 0.3, 'triangle', 430, 55, 0.5, 0.002);
    audio.playTone(now + 0.028, 0.24, 'sine', 1740, 710, 0.14);
  }),
  crossHit: cue('十字爆开', (audio, now) => {
    audio.playTone(now, 0.17, 'triangle', 320, 43, 0.67, 0.003);
    audio.playFilteredNoise(now, 0.15, 5900, 500, 'bandpass', 0.86, 0.002);
    audio.playTone(now + 0.014, 0.2, 'sine', 2330, 1640, 0.21);
    audio.playTone(now + 0.028, 0.35, 'sine', 135, 42, 0.68, 0.004);
    audio.playFilteredNoise(now + 0.04, 0.29, 1900, 110, 'lowpass', 0.58);
  }),
  shellShatter: cue('碎壳', (audio, now) => {
    audio.playFilteredNoise(now, 0.17, 7400, 1600, 'highpass', 0.46, 0.002);
    for (const [i, freq] of [1900, 3140, 2470, 4460].entries()) {
      audio.playTone(now + i * 0.017, 0.22, 'sine', freq, freq * 0.91, 0.19, 0.001);
    }
  }),
  skyCut: cue('纵斩', (audio, now) => {
    audio.playTone(now, 0.35, 'triangle', 164, 39, 0.76, 0.002);
    audio.playFilteredNoise(now, 0.46, 7400, 180, 'bandpass', 0.84, 0.003);
    audio.playTone(now + 0.028, 0.56, 'sine', 2320, 1950, 0.22, 0.003);
    audio.playFilteredNoise(now + 0.1, 0.41, 200, 3750, 'bandpass', 0.57, 0.21);
  }),
  royalCharge: cue('虚闪蓄力', (audio, now) => {
    audio.playTone(now, 0.72, 'sine', 74, 228, 0.51, 0.14);
    audio.playFilteredNoise(now, 0.71, 125, 4200, 'bandpass', 0.82, 0.58);
    audio.playTone(now + 0.34, 0.35, 'triangle', 430, 1620, 0.23, 0.068);
  }),
  royalLaunch: cue('虚闪发射', (audio, now) => {
    audio.playFilteredNoise(now, 0.49, 5900, 126, 'bandpass', 0.91, 0.005);
    audio.playTone(now, 0.42, 'triangle', 292, 50, 0.64, 0.003);
    audio.playTone(now + 0.045, 0.36, 'sine', 1520, 176, 0.23);
  }),
  royalCut: cue('虚闪斩击', (audio, now) => {
    audio.playFilteredNoise(now, 0.09, 8700, 1650, 'highpass', 0.62, 0.001);
    audio.playTone(now, 0.23, 'sine', 2070, 1620, 0.37, 0.001);
    audio.playTone(now, 0.19, 'triangle', 328, 68, 0.58, 0.002);
  }),
  royalBreak: cue('虚闪爆裂', (audio, now) => {
    audio.playTone(now, 0.65, 'sine', 127, 31, 0.91, 0.005);
    audio.playTone(now, 0.29, 'triangle', 257, 52, 0.49, 0.002);
    audio.playFilteredNoise(now, 0.8, 5200, 82, 'lowpass', 0.77, 0.004);
    for (const delay of [0.074, 0.143, 0.201]) {
      audio.playFilteredNoise(now + delay, 0.27, 3400, 420, 'bandpass', 0.63, 0.005);
    }
  }),
  bladeSplit: cue('双刀解放', (audio, now) => {
    audio.playTone(now, 0.26, 'triangle', 140, 41, 0.61);
    audio.playFilteredNoise(now, 0.36, 420, 5800, 'bandpass', 0.56);
    audio.playTone(now + 0.042, 0.29, 'sine', 965, 1030, 0.32, 0.002);
    audio.playTone(now + 0.11, 0.31, 'sine', 1968, 2030, 0.24, 0.002);
  }),
};
