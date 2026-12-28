import { cue, type SoundBank, type SoundRecipe } from '../../../engine/sound';

const echoIn: SoundRecipe = (audio, now, sfx) => {
  const enter = sfx === 'echoIn';
  audio.playFilteredNoise(now, 0.118, enter ? 650 : 4400, enter ? 5700 : 1400, 'bandpass', enter ? 0.48 : 0.24);
  audio.playFilteredNoise(now + 0.028, 0.06, 3700, 2200, 'highpass', 0.14);
  audio.playTone(now, 0.09, 'sine', enter ? 540 : 940, enter ? 1130 : 410, 0.11);
};

export const sounds: SoundBank = {
  staffHit: cue('棒击', (audio, t) => {
    audio.playTone(t, 0.08, 'triangle', 478, 110, 0.63, 0.001);
    audio.playTone(t + 0.004, 0.1, 'sine', 982, 811, 0.22);
    audio.playFilteredNoise(t, 0.047, 2920, 540, 'lowpass', 0.83, 0.001);
  }),
  spiralCharge: cue('掌心聚能', (audio, now) => {
    audio.playFilteredNoise(now, 0.23, 360, 4100, 'bandpass', 0.55);
    audio.playTone(now, 0.21, 'sine', 250, 940, 0.21);
    audio.playTone(now + 0.018, 0.18, 'sine', 308, 1150, 0.13);
  }),
  windRise: cue('风旋蓄势', (audio, now) => {
    audio.playFilteredNoise(now, 0.22, 620, 4800, 'bandpass', 0.62, 0.175);
    audio.playTone(now, 0.21, 'sine', 630, 1920, 0.14, 0.04);
  }),
  spiralHit: cue('螺旋命中', (audio, now) => {
    audio.playTone(now, 0.16, 'triangle', 237, 48, 0.73, 0.002);
    audio.playFilteredNoise(now, 0.18, 4400, 260, 'lowpass', 0.65, 0.002);
    audio.playTone(now + 0.008, 0.155, 'sine', 1100, 220, 0.24, 0.004);
  }),
  spiralFinish: cue('旋风重踢', (audio, now) => {
    audio.playFilteredNoise(now, 0.065, 6200, 1200, 'bandpass', 0.93, 0.001);
    audio.playTone(now, 0.13, 'triangle', 327, 67, 0.75, 0.002);
    audio.playTone(now + 0.017, 0.29, 'sine', 158, 37, 0.78, 0.004);
    audio.playFilteredNoise(now + 0.04, 0.26, 620, 4800, 'bandpass', 0.55, 0.06);
  }),
  shurikenThrow: cue('投掷', (audio, now) => {
    audio.playTone(now, 0.35, 'sine', 1930, 674, 0.19);
    for (let i = 0; i < 4; i++) {
      audio.playFilteredNoise(now + 0.036 * i, 0.11, 5700, 1140, 'bandpass', 0.42);
    }
  }),
  windCut: cue('风刃切割', (audio, now) => {
    audio.playFilteredNoise(now, 0.19, 5200, 1150, 'bandpass', 0.68, 0.002);
    audio.playTone(now, 0.13, 'triangle', 385, 97, 0.5, 0.002);
    audio.playFilteredNoise(now + 0.036, 0.17, 740, 4100, 'bandpass', 0.43, 0.095);
  }),
  lavaBreak: cue('熔岩爆裂', (audio, now) => {
    audio.playTone(now, 0.28, 'triangle', 158, 48, 0.76, 0.002);
    audio.playFilteredNoise(now, 0.33, 2600, 135, 'lowpass', 0.7, 0.003);
    for (const delay of [0.009, 0.048, 0.072, 0.149]) {
      audio.playFilteredNoise(now + delay, 0.07, 5700, 660, 'bandpass', 0.49, 0.002);
    }
  }),
  beastBreak: cue('尾兽玉爆裂', (audio, now) => {
    audio.playTone(now, 0.16, 'triangle', 414, 49, 0.61, 0.002);
    audio.playTone(now + 0.012, 0.54, 'sine', 116, 31, 0.84, 0.006);
    audio.playFilteredNoise(now, 0.49, 3800, 86, 'lowpass', 0.73, 0.003);
    audio.playFilteredNoise(now + 0.068, 0.41, 260, 1950, 'bandpass', 0.49, 0.13);
  }),
  sageCrash: cue('巨丸落地', (audio, now) => {
    audio.playTone(now, 0.42, 'triangle', 174, 41, 0.85, 0.003);
    audio.playFilteredNoise(now, 0.45, 4700, 220, 'lowpass', 0.72, 0.003);
    audio.playTone(now + 0.036, 0.5, 'sine', 108, 36, 0.65);
    audio.playFilteredNoise(now + 0.07, 0.44, 270, 2450, 'bandpass', 0.55, 0.105);
  }),
  volleyRise: cue('合击蓄力', (audio, now) => {
    audio.playFilteredNoise(now, 0.38, 215, 5600, 'bandpass', 0.67, 0.31);
    for (let i = 0; i < 4; i++) {
      audio.playTone(now + 0.052 * i, 0.27, 'sine', 210 + 94 * i, 670 + 186 * i, 0.14, 0.05);
    }
  }),
  volleyThrow: cue('分身投掷', (audio, now) => {
    for (let i = 0; i < 5; i++) {
      audio.playFilteredNoise(now + 0.025 * i, 0.25, 4650 - i * 530, 221, 'bandpass', 0.53, 0.006);
    }
    audio.playTone(now, 0.34, 'triangle', 615, 102, 0.35);
  }),
  tailHit: cue('风刃命中', (audio, now) => {
    audio.playFilteredNoise(now, 0.1, 5400, 980, 'bandpass', 0.68, 0.003);
    audio.playTone(now, 0.116, 'triangle', 283, 68, 0.39, 0.002);
  }),
  tailStorm: cue('风柱爆发', (audio, now) => {
    audio.playTone(now, 0.53, 'triangle', 169, 42, 0.81, 0.002);
    audio.playFilteredNoise(now, 0.71, 5300, 240, 'lowpass', 0.73, 0.004);
    audio.playTone(now + 0.075, 0.64, 'sine', 105, 30, 0.71);
    audio.playFilteredNoise(now + 0.09, 0.72, 510, 7600, 'bandpass', 0.58, 0.21);
    audio.playFilteredNoise(now + 0.27, 0.6, 4600, 120, 'bandpass', 0.48, 0.04);
  }),
  vortexHit: cue('风旋炸开', (audio, now) => {
    audio.playTone(now, 0.33, 'triangle', 143, 35, 0.76, 0.002);
    audio.playFilteredNoise(now, 0.38, 4200, 260, 'lowpass', 0.65, 0.001);
    audio.playFilteredNoise(now + 0.04, 0.25, 1120, 6100, 'bandpass', 0.5);
    audio.playTone(now + 0.06, 0.4, 'sine', 110, 36, 0.52);
  }),
  echoIn: cue('分身出现', echoIn),
  echoOut: cue('分身消失', echoIn),
  echoStep: cue('分身踏步', (audio, now) => {
    audio.playTone(now, 0.062, 'triangle', 252, 104, 0.26, 0.003);
    audio.playFilteredNoise(now, 0.038, 3400, 1600, 'bandpass', 0.31, 0.002);
  }),
  echoHit: cue('分身补击', (audio, now) => {
    audio.playFilteredNoise(now, 0.056, 4700, 1600, 'bandpass', 0.88, 0.001);
    audio.playTone(now, 0.096, 'triangle', 630, 123, 0.51, 0.002);
    audio.playTone(now + 0.009, 0.13, 'sine', 163, 58, 0.56, 0.002);
  }),
  echoBurst: cue('分身展开', (audio, now) => {
    audio.playFilteredNoise(now, 0.42, 440, 4800, 'bandpass', 0.68);
    audio.playTone(now, 0.32, 'sine', 240, 58, 0.68);
    for (let i = 0; i < 4; i++) {
      audio.playTone(now + i * 0.048, 0.16, 'triangle', 540 + i * 140, 830 + i * 155, 0.17);
    }
  }),
};
