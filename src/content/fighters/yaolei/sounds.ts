import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  chopHit: cue('横手刀', (audio, t) => {
    audio.playFilteredNoise(t, 0.044, 6800, 1200, 'bandpass', 0.94, 0.001);
    audio.playTone(t, 0.12, 'triangle', 416, 68, 0.62, 0.001);
    audio.playTone(t + 0.009, 0.14, 'sine', 157, 55, 0.48);
  }),
  chopFinish: cue('破空重击', (audio, t) => {
    audio.playFilteredNoise(t, 0.087, 5300, 320, 'lowpass', 0.89, 0.001);
    audio.playTone(t, 0.16, 'triangle', 243, 47, 0.92, 0.001);
    audio.playTone(t + 0.021, 0.34, 'sine', 135, 38, 0.92, 0.004);
    audio.playFilteredNoise(t + 0.046, 0.24, 1150, 75, 'lowpass', 0.71);
  }),
  ultraRise: cue('双臂聚光', (audio, t) => {
    audio.playTone(t, 0.46, 'triangle', 238, 1790, 0.26, 0.08);
    audio.playTone(t + 0.06, 0.42, 'sine', 472, 1990, 0.22, 0.08);
  }),
  ultraRay: cue('手里剑光线', (audio, t) => {
    audio.playTone(t, 0.16, 'square', 1900, 370, 0.16);
    audio.playFilteredNoise(t, 0.16, 3900, 770, 'bandpass', 0.5);
  }),
  slashRing: cue('八分光轮飞旋', (audio, t) => {
    for (let i = 0; i < 4; i++) {
      audio.playTone(t + i * 0.045, 0.13, 'triangle', 1770 - i * 170, 470, 0.2);
      audio.playFilteredNoise(t + i * 0.045, 0.08, 5100, 2200, 'bandpass', 0.25);
    }
  }),
  spacium: cue('斯派修姆放电', (audio, t) => {
    audio.playTone(t, 0.49, 'sawtooth', 1110, 250, 0.15);
    audio.playFilteredNoise(t, 0.53, 5700, 1350, 'lowpass', 0.65);
    for (let i = 0; i < 6; i++) audio.playTone(t + i * 0.05, 0.12, 'square', 1800, 720, 0.1);
  }),
  specHit: cue('光线炸裂', (audio, t) => {
    audio.playFilteredNoise(t, 0.15, 4400, 800, 'lowpass', 0.58, 0.002);
    audio.playTone(t, 0.14, 'sine', 320, 55, 0.57);
  }),
};
