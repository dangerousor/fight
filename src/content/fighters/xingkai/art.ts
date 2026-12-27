import { at, ring } from '../../equipment';
import { drawStrike, ellipse, glint, polygon, weaponShot } from '../../finisherArt';
import { PAD } from '../../pixelPainter';
import { GRAB_END, METEOR_FINISH, METEOR_START, THROW_IMPACT, spiralPose } from '../../../engine/finishers';
import { GROUND_Y, type FighterRuntime } from '../../../engine/types';
import type { FighterArt } from '../module';

type Ink = CanvasRenderingContext2D;

export const art: FighterArt = {
  model: {
    kind: 'clips',
    gearOnBurstOnly: true,
    armor: true,
    acrobatic: true,
    superFrames: {
      meteorRush(frame) {
        if (frame < METEOR_START) return frame < 4 ? 0 : 1;
        if (frame < METEOR_FINISH - 6) return 2 + Math.floor(frame / 2) % 4;
        return frame < METEOR_FINISH ? 6 : frame < METEOR_FINISH + 9 ? 7 : 8;
      },
      spiralThrow(frame) {
        if (frame <= GRAB_END) return frame < 4 ? 0 : 1;
        if (frame < THROW_IMPACT) return frame < 23 ? 2 : 3;
        return Math.min(6, 4 + Math.floor((frame - THROW_IMPACT) / 6));
      },
    },
    pose(p, anim, _frame, awake) {
      if (awake && anim === 'idle') {
        const bob = p.hipY - 42;
        p.leanX = 6; p.frontHand = [51, 31 + bob]; p.backHand = [16, 38 + bob];
      }
    },
    head(g, x, y, p) {
      const paint = at(g, x, y);
      paint(p.hair, -5, 5, -11, 4, -7, 1, -13, 0, -7, -3, -13, -7, -6, -6, -8, -10,
        -1, -8.5, 3, -11, 2, -8, 7.5, -7, 5, -5, 7, -2, 2, -4, -2, 0, -3, 3, -5, 1);
      paint(p.hairHighlight, -11, -6, -4, -5.5, -6, -8.5, 3, -7.5, -5, -4);
      paint(p.hairHighlight, -10, 0, -3.5, -3.5, -5.5, -0.5);
      paint(p.outfitShadow, -7, -1, -10, -7, -4, -4, 6, -5, 5.5, -2, -2, -1, -4, 2);
      paint(p.outfitPrimary, -8.5, -5.5, -4, -3.5, 6, -4.5, 5.5, -3, -3, -2, -4, 0);
      paint('#ffffff', -6, -4, -1, -3.5, -3, -3);
      paint(p.outfitSecondary, 1, -4.5, 3.5, -6.5, 5, -4, 3.5, -2);
      paint(p.accentGlow, 2, -4, 3.5, -6, 4.5, -4, 3.5, -2.5);
      g.box('#ffffff', x + 3, y - 5, 1, 1);
    },
    back(g, pose, p) {
      const x = pose.hipX + pose.leanX;
      const y = pose.hipY - 14;
      const paint = at(g, x, y);
      ring(g, x - 7, y - 6, 18, p.outfitShadow, 1.6);
      ring(g, x - 7, y - 6, 18, p.auraSecondary);
      for (const [u, v] of [[-25, -6], [-7, -24], [11, -6], [-7, 12]]) {
        paint(p.accent, u, v - 4, u + 2, v, u, v + 4, u - 2, v);
      }
    },
    scarf(g, pose, pal, wave) {
      const x = pose.hipX;
      const y = pose.hipY - 4;
      const sx = x + pose.leanX;
      const sy = y - 12;
      const tail = Math.max(-PAD + 2, sx - 26 - pose.scarfWave * 0.6);
      g.polygon(pal.accent, sx, sy, sx - 9, sy - 1, sx - 16, sy + 2 + wave, tail, sy - 2 + wave,
        tail + 6, sy + 3 + wave, tail + 2, sy + 6 + wave, sx - 14, sy + 6 + wave, sx, sy + 3);
      g.polygon('#ffcd9c', sx - 2, sy, sx - 16, sy + 3 + wave, tail, sy - 2 + wave, sx - 16, sy + 1.5 + wave);
      g.polygon(pal.accent, sx - 4, sy + 1, sx - 14, sy + 9, tail + 3, sy + 10 - wave, sx - 14, sy + 6);
    },
    equipment(g, pose, p) {
      const [x, y] = pose.frontHand;
      const sx = pose.hipX + pose.leanX;
      const shoulder = at(g, sx - 5, pose.hipY - 14);
      shoulder(p.outfitShadow, -12, -9, 4, -1, 2, 5, -8, 3);
      shoulder(p.outfitPrimary, -12, -9, 4, -1, -5, 0);
      shoulder(p.accent, -9, -4, 2, 1, -5, 2);
      ring(g, x, y, 5.6, p.auraPrimary, 1.2);
      ring(g, x, y, 4.6, '#fff');
    },
  },
  portrait: (f) => f.moveAwakened ? 'sprite' : 'starEye',
  shots: {
    ring: weaponShot((c, color, light, frame) => {
      c.rotate(frame * 0.15);
      ellipse(c, color, 0, 0, 9, 7, 0, 2.5);
      ellipse(c, light, 0, 0, 8, 6, 0, 1);
      glint(c, 8, 0, 4);
      glint(c, -8, 0, 3);
    }),
  },
  action(c, f, opponent, still) {
    const kind = f.currentMove?.ultimate;
    if (kind !== 'spiralThrow' && kind !== 'meteorRush') {
      if (f.moveAwakened) drawStrike(c, f, 'ring');
      return;
    }
    const clock = still ? 0 : f.stateFrame;
    c.save();
    if (kind === 'spiralThrow') {
      const spin = spiralPose(f);
      if (spin) {
        for (let i = 0; i < 6; i++) {
          const angle = i * 1.04 + clock * 0.18;
          const y = spin.y - 42 + i * 8;
          ellipse(c, i % 2 ? '#ffdf8d' : '#72dfff', spin.x, y, 30 + i * 2, 11, -0.27, 1.2);
          glint(c, spin.x + Math.cos(angle) * (30 + i * 2), y + Math.sin(angle) * 10, 5);
        }
      } else if (f.target && f.stateFrame >= THROW_IMPACT) {
        const t = Math.min(1, (f.stateFrame - THROW_IMPACT) / 16);
        c.globalAlpha = 1 - t;
        ellipse(c, '#9cecff', f.target.x, GROUND_Y - 4, 35 + 62 * t, 12 + 13 * t, 0, 3);
        glint(c, f.target.x, GROUND_Y - 20, 49 + t * 17);
      }
    } else {
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      drawMeteors(c, f, opponent);
    }
    c.restore();
  },
  aura(ctx, f, frameCount) {
    const cx = Math.round(f.x);
    const cy = Math.round(f.y - 26);
    const pal = f.config.burstPalette;
    // Rotating starlight constellation ring + shimmering star motes
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = pal.auraPrimary;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 + Math.sin(frameCount * 0.2) * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 6; i++) {
      const ang = frameCount * 0.1 + (i * Math.PI) / 3;
      const sx = Math.round(cx + Math.cos(ang) * 22);
      const sy = Math.round(cy + Math.sin(ang) * 28);
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7dd3fc';
      ctx.fillRect(sx - 2, sy, 5, 1);
      ctx.fillRect(sx, sy - 2, 1, 5);
    }
  },
};

function drawFist(c: Ink, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  polygon(c, '#247ac7', -18, -6, -7, -10, 7, -9, 11, -5, 10, 5, 4, 10, -8, 9, -17, 5);
  polygon(c, '#a2f7ff', -19, -4, -7, -8, 6, -8, 9, -4, 8, 5, 3, 8, -10, 7);
  for (let i = 0; i < 4; i++) {
    const y0 = -8 + 3.5 * i;
    const x0 = 7 - Math.abs(i - 1) * 1.2;
    polygon(c, '#ffffff', x0 - 9, y0, x0, y0, x0 + 1, y0 + 2.5, x0 - 6, y0 + 2.8);
  }
  polygon(c, '#478ddd', -10, 5, 0, 0, 6, 6, 2, 8, -8, 7);
  polygon(c, '#fff9d4', -10, 4, 0, 1, 4, 5, -3, 7);
  c.restore();
}

function drawMeteors(c: Ink, f: FighterRuntime, opponent: FighterRuntime): void {
  const frame = f.stateFrame;
  if (frame < METEOR_START || frame > METEOR_FINISH + 10) return;
  c.translate(19, -28);
  const dx = (opponent.x - f.x) * f.facing;
  const length = Math.min(207, dx > 0 ? Math.max(29, dx - 14) : 207);
  if (frame < METEOR_FINISH) {
    const focus = Math.min(1, (METEOR_FINISH - frame) / 7);
    for (let i = 0; i < 11; i++) {
      const phase = ((frame * 3 + i * 7) % 23) / 23;
      const x = (0.22 + phase * 0.78) * length * focus;
      const y = (i - 5) * 5.8 * focus;
      const arc = y * (1.8 - phase);
      c.beginPath();
      c.moveTo(-11, y * 0.12);
      c.quadraticCurveTo(x * 0.54, arc - 4, x, y);
      c.quadraticCurveTo(x * 0.5, arc + 5, -11, y * 0.12);
      c.fillStyle = i % 2 ? '#42c6ffb3' : '#a0edffdb';
      c.fill();
      if (i % 2 === frame % 2) drawFist(c, x, y, 0.32 + phase * 0.32);
      else glint(c, x, y, phase * 5);
    }
  } else {
    const t = (frame - METEOR_FINISH) / 11;
    c.globalAlpha = 1 - t;
    const x = length + t * 24;
    polygon(c, '#187ee6', -19, 0, x - 30, -22, x, -15, x + 8, 20);
    polygon(c, '#8feeff', -10, 0, x, -15, x, 16);
    polygon(c, '#fffdf1', -20, -5, x, -9, x, 6);
    ellipse(c, '#fff4ae', x, 0, 9 + t * 10, 32 + t * 25, -0.18, 2.5);
    drawFist(c, x, 0, 1.95);
    glint(c, x + 20, -4, 13);
  }
}
