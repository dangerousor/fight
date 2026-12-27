import { at } from '../../equipment';
import { drawStrike, ellipse, glint, polygon } from '../../finisherArt';
import { BLINK_FRAME, CORE_IMPACT, CORE_RELEASE, skyCore } from '../../../engine/finishers';
import { GROUND_Y, type FighterRuntime } from '../../../engine/types';
import { bodyBounds, type FighterArt } from '../module';

type Ink = CanvasRenderingContext2D;

export const art: FighterArt = {
  model: {
    kind: 'clips',
    gearOnBurstOnly: true,
    superFrames: {
      blinkBlast(frame) {
        if (frame < BLINK_FRAME) return Math.floor(frame / 4);
        if (frame < 16) return 3;
        if (frame < 33) return 4 + Math.floor(frame / 3) % 3;
        return frame < 40 ? 7 : 8;
      },
      skyCore(frame) {
        if (frame < CORE_RELEASE) return Math.min(2, Math.floor(frame / 5));
        return Math.min(6, 3 + Math.floor((frame - CORE_RELEASE) / 5));
      },
    },
    pose(p, anim, _frame, awake) {
      if (awake && anim === 'idle') {
        const bob = p.hipY - 42;
        p.frontHand = [49, 32 + bob]; p.backHand = [21, 31 + bob]; p.backFoot = [15, 57];
      }
    },
    head(g, x, y, p, burst) {
      const paint = at(g, x, y);
      const lift = burst ? 2 : 0;
      paint(p.hair, -4, 5, -8, 2, -6, 1, -11, 0, -7, -3, -13, -7, -6.5, -6,
        -10, -11 - lift, -3, -8, -3.5, -13 - lift, 1, -9, 5.5, -12 - lift, 5, -8, 9, -8,
        5, -4, 6, -1, 2, -3.5, -1, 0.5, -2, -3, -3.5, 2);
      paint(p.hairHighlight, -9, -9, -2, -6.5, -6, -6, -3, -4.5, -8, -6);
      paint(p.hairHighlight, -2.5, -11 - lift, 1, -7.5, 5, -11 - lift, 2.5, -6, -1, -6);
      paint(p.accent, 5, -8, 8, -8, 4.5, -6.5);
      paint(p.outfitShadow, -8, -2.5, 4.5, -4, 5.5, -2.5, -7, -0.5);
      paint(p.outfitPrimary, -8, -3, 4, -4, 5, -3, -7, -1.5);
      paint(p.hair, -3, -6, 1, -5, -1, 0.5);
    },
    scarf(g, pose, pal, wave) {
      const x = pose.hipX;
      const y = pose.hipY - 4;
      g.polygon(pal.outfitSecondary, x, y - 2, x - 10, y, x - 22, y + 4 + wave, x - 17, y + 5 + wave,
        x - 20, y + 7 + wave, x - 9, y + 3, x, y + 1);
      g.polygon(pal.accent, x, y, x - 11, y + 2, x - 15, y + 10 - wave, x - 9, y + 4);
    },
    equipment(g, pose, p) {
      for (const [hx, hy] of [pose.frontHand, pose.backHand]) {
        const fist = at(g, hx, hy);
        fist(p.outfitShadow, -9, -7, -3, -4, -2, -7, 4, -3, 4, 2, -4, 5, -10, 3, -6, 1);
        fist(p.auraPrimary, -9, -6, 0, -2, -1, -5, 3, -2, 2, 1, -4, 4, -8, 3, -4, 1);
        fist('#fff8d0', -5, -3, 2, -1, 3, 2, -1, 1);
        fist(p.outfitShadow, -3, -2, -2, -2, -1, 3, -2, 3);
      }
    },
  },
  portrait: (f) => f.moveAwakened ? 'sprite' : 'flameEye',
  bounds: (f) => bodyBounds(f, 36, f.currentMove?.ultimate === 'skyCore' && f.stateFrame < CORE_IMPACT ? 121 : 62),
  action(c, f, _opponent, still) {
    const kind = f.currentMove?.ultimate;
    if (kind !== 'skyCore' && kind !== 'blinkBlast') {
      if (f.moveAwakened) drawStrike(c, f, 'arc');
      return;
    }
    const clock = still ? 0 : f.stateFrame;
    c.save();
    if (kind === 'skyCore') {
      drawCore(c, f, clock);
    } else {
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      drawFlash(c, f.stateFrame, clock);
    }
    c.restore();
  },
  aura(ctx, f, frameCount) {
    const cx = Math.round(f.x);
    const cy = Math.round(f.y - 26);
    const pal = f.config.burstPalette;
    // Surging golden flame tongues + crackling pixel lightning arcs
    for (let i = 0; i < 6; i++) {
      const phase = (frameCount * 0.25 + i * 1.1) % (Math.PI * 2);
      const fx = cx + Math.round(Math.sin(phase * 1.7 + i) * 14);
      const fh = 24 + Math.round(Math.abs(Math.cos(phase)) * 22);
      ctx.fillStyle = i % 2 === 0 ? pal.auraPrimary : '#fb923c';
      ctx.globalAlpha = 0.45;
      ctx.fillRect(fx - 4, f.y - fh, 8, fh);
      ctx.fillStyle = '#fffbeb';
      ctx.globalAlpha = 0.6;
      ctx.fillRect(fx - 2, f.y - Math.round(fh * 0.65), 4, Math.round(fh * 0.55));
    }
    // Crackling arcs every few frames
    if (frameCount % 6 < 3) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1;
      const side = frameCount % 12 < 6 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx + side * 14, cy - 18);
      ctx.lineTo(cx + side * 20, cy - 6);
      ctx.lineTo(cx + side * 13, cy + 4);
      ctx.lineTo(cx + side * 19, cy + 16);
      ctx.stroke();
    }
  },
};

function drawCore(c: Ink, f: FighterRuntime, clock: number): void {
  const orb = skyCore(f);
  const age = f.stateFrame - CORE_IMPACT;
  if (age > 19) return;
  if (age < 0 && f.target) {
    const radius = 60 + (1 - Math.min(f.stateFrame / CORE_IMPACT, 1)) * 20;
    ellipse(c, '#96f9ff', f.target.x, GROUND_Y - 1, radius, 4, 0, 0.9);
    ellipse(c, '#60cfff', f.target.x, GROUND_Y - 1, radius * 0.6, 2, 0, 0.7);
  }
  c.translate(orb.x, orb.y);
  const r = orb.radius + Math.max(0, age) * 3.5;
  c.globalAlpha = age > 10 ? (20 - age) / 10 : 1;
  const aura = c.createRadialGradient(-r * 0.13, -r * 0.18, 0, 0, 0, r * 1.55);
  aura.addColorStop(0, '#ffffff');
  aura.addColorStop(0.32, '#e6fffd');
  aura.addColorStop(0.5, '#72ecff');
  aura.addColorStop(0.61, '#138fea');
  aura.addColorStop(0.64, '#d1ffff');
  aura.addColorStop(0.68, 'rgba(0,181,255,.66)');
  aura.addColorStop(1, 'rgba(12,105,226,0)');
  c.fillStyle = aura;
  c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
  for (let i = 0; i < 3; i++) {
    ellipse(c, i === 0 ? '#ffeeab' : '#eaffff', 0, 0, r * (1.18 + 0.07 * i), r * (0.36 + 0.1 * i),
      clock * 0.045 + i * 1.1, i === 0 ? 1.6 : 0.7);
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + clock * 0.018;
    const t = ((i * 17 + clock * 3) % 57) / 57;
    const distance = r + (age < 0 ? (1 - t) * (f.stateFrame < CORE_RELEASE ? 58 : 15) : t * 53);
    const x = Math.cos(a) * distance;
    const y = Math.sin(a) * distance;
    if (i % 3 === 0) glint(c, x, y, 2 + 3 * t);
    else polygon(c, i % 2 ? '#5eeaff' : '#fff5ae', x, y - 1, x * 1.19, y * 1.19, x + 1.5, y + 1);
  }
  if (age >= 0) {
    ellipse(c, '#ffffff', 0, 21, r * 1.45, r * 0.2, 0, 2);
    ellipse(c, '#7ae8ff', 0, 20, r * 1.9, r * 0.24, 0, 1);
  }
}

function drawFlash(c: Ink, frame: number, clock: number): void {
  if (frame < 16) {
    const x = frame < BLINK_FRAME ? -5 : 0;
    ellipse(c, '#88edff', x, -21, 11 + frame * 0.35, 7, clock * 0.16, 1);
    glint(c, x, -21, 6 + frame, '#adfdff');
    return;
  }
  if (frame > 36) return;
  c.translate(21, -29);
  const fade = Math.min(1, (37 - frame) / 7);
  const width = (25 + Math.sin(clock * 1.2) * 3) * fade;
  const length = 103 * Math.min(1, (frame - 13) / 4);
  c.globalAlpha = fade;
  for (const [scale, color] of [[1.25, '#126ae0'], [1, '#27deff'], [0.69, '#cfffff'], [0.42, '#ffffff']] as const) {
    const h = width * scale;
    polygon(c, color, -5, 0, 0, -h * 0.35, length * 0.79, -h, length * 0.7, -h * 0.58,
      length + h * 0.8, -h * 0.4, length, 0, length + h, h * 0.57, length * 0.75, h * 0.5,
      length * 0.93, h, 0, h * 0.32);
  }
  for (let i = 0; i < 4; i++) {
    const t = ((clock * 5 + i * 26) % 104) / 104;
    ellipse(c, i % 2 ? '#fff2ae' : '#fff', length * t, 0, 4 + 6 * t, width * (0.55 + t), 0.15, 1.4);
  }
  glint(c, 4, 0, 17 * fade);
}
