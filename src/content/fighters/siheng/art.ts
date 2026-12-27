import { at } from '../../equipment';
import { drawPulseAura, drawStrike, ellipse, glint, polygon, weaponShot } from '../../finisherArt';
import type { FighterArt } from '../module';

export const art: FighterArt = {
  model: {
    kind: 'clips',
    pose(p, anim) {
      if (anim === 'idle') {
        const bob = p.hipY - 42;
        p.leanX = 0; p.headOffX = 0; p.frontHand = [45, 28 + bob]; p.backHand = [25, 37 + bob]; p.frontFoot = [37, 57];
      }
    },
    head(g, x, y, p) {
      const paint = at(g, x, y);
      paint(p.hair, -7, 3, -9, -5, -5, -10, 2, -10, 8, -6, 6, -1, 3, -4, -1, -2, -4, 3);
      paint(p.hairHighlight, -7, -6, -3, -10, 4, -9, 7, -6, 1, -4, -2, -1, -3, -4, -6, 2);
      paint(p.outfitShadow, -10, -6, -6, -13, 3, -13, 6, -7, 11, -5, -1, -4);
      paint(p.outfitPrimary, -6, -12, 1, -12, 5, -7, -8, -7);
      paint(p.accent, -10, -6, 5, -8, 11, -5, -2, -5);
      g.box(p.accentGlow, x - 3, y - 11, 1.5, 5);
      paint(p.outfitSecondary, -6, 1, -10, -3, -8, 6, 2, 8, 3, 5);
    },
    back(g, pose, p, awake, wave) {
      const x = pose.hipX + pose.leanX;
      const y = pose.hipY - 14;
      const paint = at(g, x, y);
      paint(p.outfitShadow, -4, -5, -10, -1, -13, 9, -24, 19 + wave, -5, 23, 6, 17, 5, 0);
      paint(p.outfitPrimary, -5, -3, -10, 9, -18, 18 + wave, -7, 19, 0, 14);
      paint(p.accent, -6, 1, -9, 12, -18, 18 + wave, -11, 16, -7, 11);
      if (awake) {
        for (const i of [-1, 1]) {
          const rail = at(g, x - 13, y + i * 12, i * 0.37);
          rail(p.outfitShadow, -17, -2, 16, -2, 20, 0, 16, 2, -17, 2, -20, 0);
          rail(p.auraPrimary, -19, 0, 17, -1, 13, 1);
          for (let tick = -15; tick < 0; tick += 5) rail(p.accentGlow, tick, -3, tick + 1, -3, tick + 1, 3, tick, 3);
        }
      }
    },
    equipment(g, pose, p, _awake, anim, frame) {
      const [x, y] = pose.frontHand;
      const [bx, by] = pose.backHand;
      const resting = anim === 'idle' || anim === 'block' || anim === 'run';
      const angle = resting ? -1.05 : anim === 'upAttack' ? -0.92 :
        pose.knockedFlat ? -1.8 : frame === 0 ? -1.27 : frame === 1 ? -0.13 : 0.34;
      const bar = at(g, x, y, resting ? -1.34 : angle);
      bar(p.outfitShadow, -12, -2, 17, -2, 20, 0, 17, 2, -12, 2);
      bar(p.accent, -11, -1.5, 17, -1.5, 20, 0, -11, 0);
      for (let i = -10; i < 18; i += 4) bar(p.accentGlow, i, -2, i + 1, -2, i + 1, 1, i, 1);
      const pendulum = at(g, bx, by, resting ? Math.sin(frame * 1.1) * 0.25 : 0.6);
      pendulum(p.accentGlow, -0.5, 0, 0.5, 0, 0.5, 11, -0.5, 11);
      pendulum(p.accent, -4, 11, 0, 8, 4, 11, 0, 17);
      pendulum(p.auraPrimary, 0, 9, 3, 11, 0, 15);
    },
  },
  shots: {
    pole: weaponShot((c, color, light, frame) => {
      c.rotate(frame * 0.08);
      ellipse(c, color, 0, 0, 8, 7, 0, 1);
      polygon(c, color, -10, -5, 0, -1, -10, 5);
      polygon(c, light, 10, -5, 0, 1, 10, 5);
      glint(c, 0, 0, 4);
    }),
  },
  action: (c, f) => drawStrike(c, f, 'ring'),
  aura: drawPulseAura,
};
