import { at, ring } from '../../equipment';
import { drawPulseAura, drawStrike, weaponShot } from '../../finisherArt';
import { bodyBounds, type FighterArt } from '../module';

export const art: FighterArt = {
  model: {
    kind: 'clips',
    pose(p, anim, frame) {
      if (anim === 'idle') {
        const bob = p.hipY - 42;
        p.leanX = -2; p.headOffX = -1; p.frontHand = [42, 32 + bob]; p.backHand = [21, 34 + bob];
      }
      if (anim === 'light2' || anim === 'light5' || anim === 'airAttack') {
        p.frontHand = frame === 1 ? [52, anim === 'light2' ? 40 : 29] : [38, 32];
        p.frontFoot = [43, anim === 'airAttack' ? 46 : 57];
        p.leanX = frame === 1 ? 5 : 1;
      }
      if (anim === 'light4' && frame === 1) p.frontHand = [46, 27];
      p.chargeOrb = undefined;
      p.slashArc = undefined;
    },
    head(g, x, y, p) {
      const paint = at(g, x, y);
      paint(p.hair, -7, 3, -9, -5, -5, -10, 2, -10, 8, -6, 6, -1, 3, -4, -1, -2, -4, 3);
      paint(p.hair, -8, -6, -12, -11, -9, -15, -3, -14, -2, -8, -5, -5);
      paint(p.hairHighlight, -11, -11, -9, -14, -5, -13, -7, -12);
      paint(p.accent, -12, -7, 0, -11, 5, -8, -4, -8, -9, -4);
      paint(p.hairHighlight, -6, -4, 0, -7, 6, -4, 1, -4, -1, 1, -2, -3);
      ring(g, x - 5, y + 3, 2, p.accent);
      g.box(p.accentGlow, x - 5.5, y + 5, 1, 2.5);
    },
    back(g, pose, p, awake, wave) {
      const x = pose.hipX + pose.leanX;
      const y = pose.hipY - 14;
      const paint = at(g, x, y);
      paint(p.outfitShadow, -1, -1, -12, 5, -24, wave, -17, 9, -6, 11, -15, 27 + wave, 2, 15);
      paint(p.outfitPrimary, -6, 2, -15, 6, -25, wave, -17, 3, -13, 1);
      paint(p.accent, -5, 4, -10, 12, -19, 19 + wave, -14, 18 + wave);
      if (awake) {
        for (let i = 0; i < 3; i++) {
          const end = -22 - i * 4;
          paint(p.auraPrimary, -5, 0, end, -20 + i * 11 + wave, end + 6, -10 + i * 10 + wave);
        }
      }
    },
    equipment(g, pose, p, awake, anim, frame) {
      const [x, y] = pose.frontHand;
      const waist = at(g, pose.hipX, pose.hipY - 5);
      const resting = anim === 'idle' || anim === 'block' || anim === 'run';
      const angle = resting ? -1.05 : anim === 'upAttack' ? -0.92 :
        pose.knockedFlat ? -1.8 : frame === 0 ? -1.27 : frame === 1 ? -0.13 : 0.34;
      const dx = pose.hipX - 7;
      const dy = pose.hipY - 3;
      waist(p.outfitShadow, -14, -3, -6, -10, 1, -4, -6, 5);
      ring(g, dx, dy, 5, p.accent, 1.4);
      ring(g, dx, dy, 2, p.accentGlow, 1);
      const edge = at(g, x, y, angle);
      edge(p.outfitShadow, -5, -1, 22, -2, 27, -6, 23, 1, 5, 2, -5, 1);
      edge(awake ? p.auraPrimary : '#ffecd3', 3, 0, 21, -1, 27, -6, 23, 1, 5, 2);
      edge(p.accent, 2, -4, 4, -4, 4, 4, 2, 4);
      if (awake) edge('#fff', 4, -1, 13, -6, 26, -8, 22, -5, 13, -4);
      for (const d of [8, 13, 18]) ring(g, x + d * Math.cos(angle), y + d * Math.sin(angle) - 2, 1.7, p.accent);
    },
  },
  bounds: (f) => bodyBounds(f, 53),
  shots: { pulse: wave(true), crescent: wave(false) },
  action: (c, f) => drawStrike(c, f, 'chime'),
  aura: drawPulseAura,
};

function wave(pulse: boolean) {
  return weaponShot((c, color, light) => {
    for (let i = 0; i < (pulse ? 3 : 1); i++) {
      const x = 3 - i * 6;
      c.beginPath();
      c.moveTo(x - 6, -8);
      c.quadraticCurveTo(x + 16, 0, x - 6, 8);
      c.quadraticCurveTo(x + (pulse ? 9 : 0), 0, x - 6, -8);
      c.fillStyle = i === 1 ? light : color;
      c.fill();
    }
  });
}
