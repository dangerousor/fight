import { poseIndex } from '../../../engine/poses';
import { GROUND_Y } from '../../../engine/types';
import { glow, unit, white } from '../../duelSupers';
import { glint, polygon } from '../../finisherArt';
import { bodyBounds, type FighterArt } from '../module';
import { bladeWake, dragon, levelCut, splash, spray, waterfall, wheel } from './effects';
import { paint } from './pose';

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: () => false },
  awakenedPreview: { x: 4, scale: 0.89 },
  portrait: f => ({ tile: f.moveAwakened ? 13 : 12, motif: 'slash', borrowsOutfit: false }),
  bounds(f) {
    const view = bodyBounds(f, 64, f.currentMove?.energyCost ? 109 : 85);
    if (f.currentMove?.id === 'superDown' && !f.moveAwakened) {
      if (f.facing === 1) view.left = f.x - 139;
      else view.right = f.x + 139;
    }
    return view;
  },
  impacts: { tide: splash(false), ember: splash(true) },
  aura(c, f, frame) {
    glow(c, f.x, f.y - 22, 36, '#fa400e', 0.5);
    for (let i = 0; i < 9; i++) {
      const t = (frame + i * 3) % 26 / 26;
      const x = f.x + Math.sin(i * 41 + t) * 23, y = f.y - t * 44;
      polygon(c, i % 2 ? '#f94311' : '#fff33b', x - 1, y, x + 1, y + 2, x + 3, y - 5);
    }
  },
  action(c, f, _opponent, still) {
    const m = f.currentMove, n = f.stateFrame;
    if (!m?.track) return;
    const sun = f.moveAwakened, clock = still ? 0 : n;
    const pose = m.track[poseIndex(m.track, n)][1];
    c.save();
    c.translate(f.x, f.y);
    c.scale(f.facing, 1);
    if (still) c.globalAlpha = 0.74;
    if (!sun && m.id === 'superUp' && f.target) {
      waterfall(c, pose, n, (f.target.x - f.x) * f.facing, f.target.y - f.y, clock);
    } else if ((!sun && m.id === 'superDown') || (sun && m.id === 'specialMotion')) {
      dragon(c, m, n, sun, clock);
    } else if ((!sun && m.id === 'specialForward') || (sun && m.id === 'superDown')) {
      const hit = m.hitboxes[0].startFrame;
      const tip = m.track[poseIndex(m.track, hit)][1].edge;
      const start = sun ? 10 : hit - 2;
      if (tip && n > start && n < hit + 13) {
        const progress = unit((n - start) / (hit - start));
        c.globalAlpha *= unit((hit + 13 - n) / 9);
        levelCut(c, n < hit && pose.edge ? pose.edge : tip, progress, clock, sun);
      }
    } else if (m.id === 'super1' || m.id === 'burst' || (sun && (m.id === 'specialForward' || m.id === 'superUp'))) {
      const peak = m.id === 'burst' ? 21 : m.hitboxes[m.hitboxes.length - 1].startFrame;
      const aerial = !sun || m.id === 'superUp';
      const start = aerial ? 5 : m.id === 'super1' ? 8 : 2;
      const span = m.id === 'specialForward' ? 0.82 : 0.99;
      c.globalAlpha *= unit((peak + 12 - n) / 9);
      const current = m.track[poseIndex(m.track, Math.min(n, peak))][1];
      if (n < peak + 12) {
        wheel(c, current, sun, span * unit((n - start) / (peak - start)), clock, aerial, GROUND_Y - f.y);
      }
    } else {
      if (f.config.trial) {
        c.beginPath();
        c.rect(-105, -108, 210, GROUND_Y - f.y + 109);
        c.clip();
        if (f.moveHitIds.size && !f.moveConnected) c.globalAlpha *= 0.26;
      }
      bladeWake(c, m, n, sun, clock);
    }
    c.restore();
  },
  overlay(c, f, still) {
    const m = f.currentMove;
    if (!m?.track) return;
    const [start, pose, part] = m.track[poseIndex(m.track, f.stateFrame)];
    const age = f.stateFrame - start;
    if ((part !== 'edge' && !pose.sweep) || !pose.edge || age > 5) return;
    const [x, y] = pose.edge;
    const a = Math.atan2(y - pose.hand[1], x - pose.hand[0]);
    c.globalAlpha = (still ? 0.55 : 1) * (1 - age * 0.16);
    c.translate(...pose.hand);
    c.rotate(a);
    polygon(c, f.moveAwakened ? '#ffb321' : '#48eaff', 4, -1.4, 35, -2.4, 37, 0, 34, 2.1, 5, 1);
    polygon(c, white, 3, 0, 32, -1.2, 36, 0, 33, 0.9);
    spray(c, 34, 0, 0, f.moveAwakened, m.energyCost ? 1.14 : 0.73);
    glint(c, 35, 0, m.energyCost ? 7 : 4);
  },
};
