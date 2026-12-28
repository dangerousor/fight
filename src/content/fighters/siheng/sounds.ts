import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  pressFinish: cue('推掌震开', (audio, t) => {
    audio.playTone(t, 0.053, 'sine', 1220, 360, 0.3, 0.001);
    audio.playFilteredNoise(t, 0.045, 4850, 740, 'bandpass', 0.86, 0.001);
    audio.playTone(t + 0.014, 0.29, 'triangle', 157, 37, 0.85, 0.003);
    audio.playFilteredNoise(t + 0.028, 0.19, 830, 130, 'lowpass', 0.66);
  }),
  attract: cue('苍·收束', (audio, t) => {
    audio.playTone(t, 0.23, 'sine', 90, 760, 0.51, 0.04);
    audio.playFilteredNoise(t, 0.2, 500, 3100, 'bandpass', 0.45, 0.08);
  }),
  repel: cue('赫·排斥', (audio, t) => {
    audio.playTone(t, 0.32, 'triangle', 440, 36, 0.85, 0.003);
    audio.playFilteredNoise(t, 0.28, 4900, 210, 'lowpass', 0.85, 0.003);
  }),
  voidMerge: cue('术式压缩', (audio, t) => {
    audio.playTone(t, 0.57, 'sine', 90, 440, 0.41, 0.13);
    audio.playTone(t, 0.57, 'triangle', 1220, 440, 0.22, 0.17);
  }),
  purple: cue('虚式·茈', (audio, t) => {
    audio.playFilteredNoise(t, 0.64, 4200, 280, 'bandpass', 0.85);
    audio.playTone(t, 0.58, 'sawtooth', 320, 32, 0.32);
    audio.playTone(t + 0.05, 0.4, 'sine', 90, 24, 0.72);
  }),
  domain: cue('无量空处', (audio, t) => {
    audio.playTone(t, 0.75, 'sine', 75, 36, 0.7);
    for (const hz of [247, 370, 494, 741]) audio.playTone(t, 0.69, 'sine', hz, hz * 0.99, 0.13, 0.09);
  }),
  sixEyes: cue('六眼', (audio, t) => {
    audio.playFilteredNoise(t, 0.33, 200, 5600, 'bandpass', 0.7);
    audio.playTone(t + 0.12, 0.44, 'sine', 1240, 1280, 0.26);
  }),
};
