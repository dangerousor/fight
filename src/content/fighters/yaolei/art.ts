import { at } from '../../equipment';
import { drawPulseAura, drawStrike, glint, polygon, weaponShot } from '../../finisherArt';
import type { FighterArt } from '../module';

export const art: FighterArt = {
  model: {
    kind: 'clips',
    armor: true,
    coveredFace: true,
    pose(p, anim) {
      if (anim === 'idle') {
        const bob = p.hipY - 42;
        p.leanX = -1; p.frontHand = [44, 34 + bob]; p.backHand = [21, 39 + bob]; p.backFoot = [16, 57];
      }
    },
    head(g, x, y, p, awake) {
      const paint = at(g, x, y);
      paint(p.outline, -9, -8, -2, -12, 6, -9, 9, -2, 7, 5, 3, 7, -7, 4);
      paint(p.outfitShadow, -8, -7, -2, -11, 6, -8, 7, 2, 3, 6, -6, 3);
      paint(p.outfitPrimary, -7, -7, -1, -10, 5, -8, 8, -3, 2, -2, -6, 0);
      paint(p.accent, -6, -6, -2, -12, 2, -12, 5, -3, 2, -2, 0, -8);
      paint(p.outline, -3, -2, 8, -3, 7, 1, 4, 5, 2, 3, 1, 1);
      paint(p.accentGlow, -2, -1, 8, -2, 7, 0, 3, 1);
      paint('#fff', 2, -1, 7, -2, 4, 0);
      paint(p.accent, -7, -3, -4, -5, -3, 0, 1, 4, -6, 1);
      if (awake) paint(p.auraPrimary, -6, -4, -14, -13, -5, -9, 0, -3);
    },
    back(g, pose, p, awake) {
      const x = pose.hipX + pose.leanX;
      const y = pose.hipY - 14;
      for (const i of [-1, 1]) {
        const panel = at(g, x - 5, y + 1, awake ? i * 0.66 : i * 0.22);
        panel(p.outfitShadow, 1, -6, -17, -7, -20, 0, -15, 5, 0, 5);
        panel(p.outfitPrimary, -2, -4, -16, -5, -18, -2, 0, 2);
        panel(p.accent, -8, -5, -12, -5, -14, 4, -10, 4);
        if (awake) {
          panel(p.auraPrimary, -14, -3, -30, 0, -14, 2);
          panel('#fff', -15, -2, -25, 0, -15, 0);
        }
      }
    },
    equipment(g, pose, p, awake, anim) {
      const [x, y] = pose.frontHand;
      const shield = at(g, x, y, anim === 'block' ? 0 : 0.13);
      if (awake) {
        const cannon = at(g, pose.hipX + pose.leanX, pose.hipY - 17, anim === 'superUp' ? -0.24 : 0);
        cannon(p.outfitShadow, -13, -4, 17, -4, 22, -2, 22, 3, -9, 3);
        cannon(p.outfitPrimary, -12, -4, 17, -4, 14, 0, -6, 0);
        cannon(p.auraPrimary, -8, 1, 23, -2, 22, 1);
        cannon(p.accent, 14, -5, 17, -5, 17, 4, 14, 4);
      }
      const h = awake ? 8 : 15;
      shield(p.outline, -5, -h, 3, -h - 3, 10, -h + 2, 9, h - 2, 1, h + 3, -6, h - 4);
      shield(p.outfitPrimary, -4, -h + 1, 3, -h - 2, 9, -h + 3, 8, h - 3, 1, h + 2, -5, h - 4);
      shield(p.outfitShadow, 3, -h, 8, -h + 4, 7, h - 4, 1, h + 1);
      shield(p.accent, -4, -h + 2, 3, -h - 2, 9, -h + 3, 2, -h + 1, 1, h + 2, 0, -h + 1);
      shield(p.accentGlow, 2, -6, 6, 0, 2, 7, -2, 0);
      shield('#fff', 2, -5, 3, 0, 2, 3, 0, 0);
    },
  },
  shots: {
    shard: weaponShot((c, color, light) => {
      polygon(c, color, -12, 0, 2, -7, 11, 0, 2, 7);
      polygon(c, light, -9, 0, 2, -5, 9, 0, 2, 2);
      glint(c, 4, -3, 3);
    }),
  },
  action: (c, f) => drawStrike(c, f, 'diamond'),
  aura: drawPulseAura,
};
