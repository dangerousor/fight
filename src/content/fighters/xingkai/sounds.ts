import { cue, type SoundBank } from '../../../engine/sound';

export const sounds: SoundBank = {
  barrageTick: cue('连拳', (audio, now) => {
    // Rapid meteor-punch / starlight flurry crack
    audio.playTone(now, 0.045, 'square', 1120 + Math.random() * 340, 360, 0.28);
    audio.playFilteredNoise(now, 0.045, 3600, 1200, 'bandpass', 0.36);
  }),
};
