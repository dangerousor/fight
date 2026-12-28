import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  cosmos: cue('小宇宙燃烧', (audio, t) => {
    [392, 587, 784, 1175].forEach((hz, i) => audio.playTone(t + i * 0.038, 0.31, 'sine', hz, hz * 1.5, 0.22));
    audio.playFilteredNoise(t, 0.3, 240, 3100, 'bandpass', 0.57);
  }),
  bowDraw: cue('黄金弓满弦', (audio, t) => {
    audio.playTone(t, 0.33, 'triangle', 170, 850, 0.28, 0.07);
    audio.playTone(t + 0.1, 0.25, 'sine', 650, 1620, 0.24);
  }),
  goldArrow: cue('黄金箭离弦', (audio, t) => {
    audio.playTone(t, 0.25, 'square', 860, 90, 0.12, 0.002);
    audio.playFilteredNoise(t, 0.27, 5600, 1300, 'bandpass', 0.7);
  }),
  arrowStrike: cue('黄金箭命中', (audio, t) => {
    audio.playTone(t, 0.38, 'sine', 168, 39, 0.9, 0.003);
    audio.playTone(t, 0.4, 'triangle', 1920, 880, 0.2);
    audio.playFilteredNoise(t, 0.28, 2800, 330, 'lowpass', 0.85);
  }),
  barrageTick: cue('连拳', (audio, now) => {
    // Rapid meteor-punch / starlight flurry crack
    audio.playTone(now, 0.045, 'square', 1120 + Math.random() * 340, 360, 0.28);
    audio.playFilteredNoise(now, 0.045, 3600, 1200, 'bandpass', 0.36);
  }),
};
