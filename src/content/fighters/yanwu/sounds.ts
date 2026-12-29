import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  heelDrop: cue('落踵断空', (audio, t) => {
    audio.playFilteredNoise(t, 0.044, 7100, 1250, 'bandpass', 0.89, 0.001);
    audio.playTone(t, 0.072, 'triangle', 650, 120, 0.42, 0.001);
    audio.playTone(t + 0.012, 0.19, 'sine', 194, 39, 0.93, 0.002);
    audio.playFilteredNoise(t + 0.032, 0.15, 2300, 190, 'lowpass', 0.82, 0.005);
  }),
  risingBlow: cue('冲天拳收尾', (audio, t) => {
    audio.playTone(t, 0.19, 'triangle', 270, 46, 0.94, 0.001);
    audio.playFilteredNoise(t, 0.08, 3500, 430, 'lowpass', 0.92, 0.002);
    audio.playTone(t + 0.014, 0.28, 'sine', 131, 35, 0.77);
    audio.playFilteredNoise(t + 0.048, 0.16, 690, 3900, 'bandpass', 0.38);
  }),
  kiFocus: cue('双掌聚气', (audio, t) => {
    audio.playTone(t, 0.48, 'sine', 180, 930, 0.28, 0.09);
    audio.playFilteredNoise(t, 0.39, 620, 4700, 'bandpass', 0.46, 0.12);
  }),
  kiSurge: cue('龟派气功发射', (audio, t) => {
    audio.playTone(t, 0.54, 'sawtooth', 270, 48, 0.21);
    audio.playFilteredNoise(t, 0.63, 3800, 350, 'lowpass', 0.76);
    audio.playTone(t, 0.31, 'triangle', 1430, 164, 0.3);
  }),
  spiritBurst: cue('元气弹落地', (audio, t) => {
    audio.playFilteredNoise(t, 0.73, 1500, 70, 'lowpass', 1.2);
    audio.playTone(t + 0.05, 0.73, 'sine', 165, 30, 0.9);
  }),
  superSaiyan: cue('超级赛亚人爆气', (audio, t) => {
    audio.playFilteredNoise(t, 0.69, 200, 6600, 'bandpass', 0.85);
    audio.playTone(t, 0.58, 'triangle', 85, 650, 0.46);
    audio.playTone(t + 0.1, 0.5, 'square', 870, 105, 0.1);
  }),
};
