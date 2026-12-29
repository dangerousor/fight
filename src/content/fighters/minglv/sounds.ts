import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  searCut: cue('断焰斩落', (audio, t) => {
    audio.playTone(t, 0.105, 'triangle', 2110, 510, 0.27, 0.001);
    audio.playFilteredNoise(t, 0.065, 6900, 760, 'bandpass', 0.91, 0.001);
    audio.playTone(t + 0.009, 0.29, 'sine', 206, 34, 0.88, 0.002);
    audio.playFilteredNoise(t + 0.028, 0.33, 1780, 120, 'lowpass', 0.79);
  }),
  breath: cue('全集中呼吸', (audio, t) => {
    audio.playFilteredNoise(t, 0.49, 620, 3300, 'bandpass', 0.67, 0.16);
    audio.playTone(t + 0.05, 0.36, 'sine', 165, 260, 0.24);
  }),
  waterCut: cue('水流挥斩', (audio, t) => {
    audio.playFilteredNoise(t, 0.22, 2600, 470, 'bandpass', 0.45);
    audio.playTone(t + 0.03, 0.13, 'sine', 390, 850, 0.12);
  }),
  sunCut: cue('神乐挥斩', (audio, t) => {
    audio.playFilteredNoise(t, 0.22, 410, 3700, 'lowpass', 0.57);
    audio.playTone(t, 0.16, 'sawtooth', 175, 54, 0.14);
  }),
  nichirinHit: cue('日轮刀命中', (audio, t) => {
    audio.playTone(t, 0.17, 'triangle', 1540, 640, 0.22, 0.002);
    audio.playFilteredNoise(t, 0.12, 6100, 820, 'bandpass', 0.8, 0.002);
    audio.playTone(t, 0.14, 'sine', 230, 52, 0.48);
  }),
  bladeCrest: cue('日轮刀重击', (audio, t) => {
    audio.playFilteredNoise(t, 0.3, 4700, 110, 'lowpass', 0.8, 0.002);
    audio.playTone(t, 0.21, 'sine', 190, 36, 0.74);
    audio.playTone(t, 0.38, 'triangle', 1250, 590, 0.25);
  }),
};
