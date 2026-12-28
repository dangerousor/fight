import { cue, type SoundBank, type SoundRecipe } from '../../../engine/sound';

const gauntlet: SoundRecipe = (audio, t, sfx) => {
  const heavy = sfx === 'gauntletFinish';
  audio.playFilteredNoise(t, 0.036, 5600, 1080, 'lowpass', 0.74, 0.001);
  audio.playTone(t, 0.09, 'triangle', 310, 66, 0.69, 0.001);
  audio.playTone(t + 0.003, heavy ? 0.16 : 0.052, 'sine', 1780, 1640, 0.16, 0.001);
  if (heavy) {
    audio.playTone(t + 0.008, 0.27, 'sine', 175, 42, 0.94, 0.002);
    audio.playFilteredNoise(t + 0.022, 0.16, 2300, 160, 'lowpass', 0.85);
  }
};

export const sounds: SoundBank = {
  gauntletSwing: cue('护拳破风', (audio, t) => {
    audio.playFilteredNoise(t, 0.061, 1350, 5200, 'bandpass', 0.43);
  }),
  gauntletHit: cue('护拳快击', gauntlet),
  gauntletFinish: cue('贯拳收尾', gauntlet),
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
