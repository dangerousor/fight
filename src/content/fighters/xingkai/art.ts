import { GRAB_END, METEOR_FINISH, METEOR_START, spiralPose, THROW_IMPACT } from '../../../engine/finishers';
import { awakenedPose } from '../../../engine/forms';
import { poseIndex } from '../../../engine/poses';
import { GROUND_Y, type FighterRuntime, type Joint, type MoveDef } from '../../../engine/types';
import { ease, fragments, glow, impactOrigin, turn, unit, white } from '../../duelSupers';
import { drawTrace, ellipse, glint, limbStroke, polygon } from '../../finisherArt';
import { bodyBounds, type FighterArt, type ShotPainter } from '../module';
import { ARROW_RELEASE } from './frames';
import { paint } from './pose';

type Ink = CanvasRenderingContext2D;

function fist(c: Ink, x: number, y: number, size: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  polygon(c, color, -19, -7, 1, -11, 10, -8, 12, 4, 6, 10, -16, 7);
  polygon(c, '#151946', -12, -5, 4, -9, 9, -6, 10, 4, 5, 8, -8, 6);
  for (let i = 0; i < 4; i++) {
    const v = -7 + i * 3.2;
    polygon(c, white, -9, v + 1, 6, v - 0.7, 8, v + 1, 7, v + 2, -7, v + 3);
  }
  polygon(c, color, -10, 4, 0, 1, 6, 6, 1, 8, -9, 6);
  c.restore();
}

function jet(c: Ink, start: Joint, end: Joint, bow: number, width: number, color: string) {
  const [x, y] = start, [u, v] = end;
  const cx = x + (u - x) * 0.5, cy = (y + v) * 0.5 + bow;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(cx, cy - width, u, v - width * 0.48);
  c.lineTo(u + 4, v);
  c.lineTo(u, v + width * 0.48);
  c.quadraticCurveTo(cx, cy + width, x, y);
  c.fillStyle = color;
  c.fill();
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(cx, cy - width * 0.42, u, v);
  c.strokeStyle = white;
  c.lineWidth = Math.max(0.65, width * 0.19);
  c.stroke();
}

const punch: ShotPainter = (c, p, frame, still) => {
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
  const r = p.height / 2, age = p.maxLife - p.life;
  const tail = Math.min(96, 16 + age * Math.abs(p.vx));
  const side = p.id % 2 ? 1 : -1;
  const bow = side * Math.min(16, age * 1.9);
  glow(c, 0, 0, 31, p.colorPrimary, 0.95);
  jet(c, [-tail, -bow], [0, 0], bow, r * 1.35, p.burstActive ? '#ffab3480' : '#1886ffa3');
  jet(c, [-tail * 0.9, -bow], [0, 0], bow, r * 0.7, p.colorPrimary);
  for (const d of [-1, 1]) polygon(c, p.colorPrimary, -tail * 0.86, -bow + d * 11, -10, d * r, -19, d * (r + 2));
  ellipse(c, '#ffffffb3', -7, 0, r * 0.7, r * 1.61, -0.17, 1);
  fist(c, 1, 0, r / 9.8, p.colorPrimary);
  glint(c, 6, -4, still ? 4 : 7 + 2 * Math.cos(frame * 0.7));
};

function meteors(c: Ink, move: MoveDef, n: number, still: boolean) {
  const { track, hitboxes: hits } = move;
  if (!track || n < METEOR_START || n >= METEOR_FINISH + 13) return;
  const finish = hits[hits.length - 1];
  if (n < METEOR_FINISH) {
    const close = unit((n - hits[hits.length - 2].endFrame) / 5);
    for (let i = 0; i < hits.length - 1; i++) {
      const hit = hits[i], age = n - hit.startFrame;
      if (age < 0) continue;
      const [, pose, part] = track[poseIndex(track, hit.startFrame)];
      const hand = part === 'offHand' ? pose.offHand : pose.hand;
      const length = hit.offsetX + hit.width / 2 - hand[0];
      const side = i % 2 ? 1 : -1;
      const depth = age < 2 ? 1 : 0.34 + (still ? i / 18 : ((age * 4 + i * 3) % 17) / 27);
      const x = (hand[0] + depth * (length - 10)) * (1 - close) + 23 * close;
      const y = hit.offsetY + (age < 2 ? 0 : side * (8 + (i * 13 % 22))) * (1 - close);
      const bend = (i % 2 ? 14 + i : -38 - i * 2) * (1 - close);
      const color = age < 2 ? white : i % 2 ? '#60d9ff' : '#8eaaff';
      c.save();
      c.globalAlpha = age < 2 ? 1 : 0.58;
      jet(c, hand, [x, y], bend, 7, i % 2 ? '#1d8effb3' : '#1061d991');
      jet(c, hand, [x, y], bend, 2.8, color);
      if (close < 0.55) {
        fist(c, x, y, age < 2 ? 0.96 : 0.7, color);
        glint(c, x + 3, y - 6, 5);
      }
      c.restore();
    }
    if (close > 0) {
      const [x, y] = track[poseIndex(track, n)][1].hand;
      glow(c, x, y, 20 + close * 39, '#13bdff', 1);
      for (let i = 0; i < 10; i++) {
        const a = i * turn / 10;
        const r = 16 + (1 - close) * 64;
        glint(c, x + r * Math.cos(a), y + r * 0.6 * Math.sin(a), 3, '#ffe885');
      }
      glint(c, x, y, 20 * close);
    }
  } else {
    const t = (n - METEOR_FINISH) / 13;
    const tip = finish.offsetX + finish.width / 2;
    const hand = track[poseIndex(track, METEOR_FINISH)][1].hand;
    const x = tip - 27;
    c.globalAlpha = (1 - t) ** 1.4;
    glow(c, x, finish.offsetY, 86, '#fcda59', 0.94);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const y = finish.offsetY + side * (11 + i * 3.2);
        polygon(c, i % 2 ? '#47ceff9e' : '#ffffff90', hand[0] - i * 11, y + i * 3 * side, x, y, x - 19, y + side * 3);
      }
    }
    for (const [w, color] of [[44, '#164eb4b0'], [29, '#129efe'], [20, '#88ffff'], [11, white]] as const) {
      jet(c, hand, [x, finish.offsetY], 0, w * (1 - t * 0.55), color);
    }
    c.translate(0, finish.offsetY);
    for (let i = 0; i < 4; i++) {
      const v = (i / 4 + (still ? 0 : t * 0.4)) % 1;
      ellipse(c, i % 2 ? '#ffeb98' : white, 39 + v * 160, 0, 6 + v * 8, 23 + v * 23, -0.15, 2);
    }
    fist(c, x, 0, 2.25, '#ffdf5d');
    glint(c, tip - 3, -4, 23);
  }
}

function constellation(c: Ink, n: number) {
  const stars = [[-34, 8], [-18, -19], [6, -14], [11, 5], [-14, 10], [-18, -19], [-2, -35], [15, -36], [25, -26]];
  const end = Math.min(stars.length, 2 + Math.floor(n * 0.8));
  c.strokeStyle = '#b4edff';
  c.lineWidth = 0.7;
  c.beginPath();
  for (const [x, y] of stars.slice(0, end)) c.lineTo(x, y);
  c.stroke();
  for (const [x, y] of stars.slice(0, end)) glint(c, x, y, 3.5);
}

function pegasus(c: Ink, n: number, still: boolean) {
  const t = ease((n - 3) / 16) * unit((METEOR_FINISH + 11 - n) / 9);
  if (!t) return;
  c.save();
  c.globalAlpha = t * (still ? 0.55 : 0.86);
  const dash = still ? 0 : ease((n - METEOR_FINISH + 1) / 8);
  c.translate(21 + 32 * t + dash * 133, -60 + dash * 26);
  c.scale(1.1 + 0.45 * t, 1 + 0.35 * t);
  glow(c, 0, 0, 56, '#3288ef', 0.9);
  for (let i = 0; i < 7; i++) {
    const x = -54 - 3 * i, y = -40 + i * 8;
    polygon(c, '#163eafad', -11, -9, -30, -18, x, y - 6, x + 10, y + 3, -24, -3);
    polygon(c, '#b5eaffce', -15, -8, x, y - 6, x + 12, y + 1, -34, y * 0.56);
  }
  polygon(c, '#8ad2ff', -20, -9, -54, -9, -69, 5, -46, 2, -19, 12, 0, -2);
  polygon(c, '#eafaff', -16, 3, 9, 15, 29, 10, 24, 16, 6, 19, -14, 11);
  polygon(c, '#8bdaff', -26, 5, -7, 20, 16, 27, 9, 28, -13, 24, -33, 6);
  polygon(c, '#5cbcff8c', -36, 9, -20, -15, -7, -22, -9, -33, 3, -26, 8, -32, 12, -19, 28, -4, 24, 3,
    19, 4, 6, -4, 1, -2, -6, 13, -11, 1, -25, 20, -24, 7);
  polygon(c, '#dbfdff', -48, -3, -21, -17, -6, -20, -25, -11, -22, -8, -39, -1, -17, -6, -26, 1);
  polygon(c, '#8ddaff', -50, 10, -25, 2, -11, -10, -20, 2, -17, 2, -36, 16, -29, 8);
  polygon(c, '#e7faff', -8, -31, 1, -23, 8, -23, 26, -5, 22, 1, 18, 0, 6, -7, 0, -5, -10, 6, -4, -10, 3, -13);
  polygon(c, '#3688d0', -8, -31, -2, -21, -6, -22);
  polygon(c, '#0e399c', 2, -17, 10, -13, 5, -12);
  glint(c, 6, -14, 5, '#fffbd6');
  c.restore();
}

function rollingCrush(c: Ink, f: FighterRuntime, still: boolean) {
  const spin = spiralPose(f);
  const n = f.stateFrame;
  if (spin) {
    const progress = (n - GRAB_END) / (THROW_IMPACT - GRAB_END);
    const height = Math.max(0, GROUND_Y - spin.y);
    const dive = unit((progress - 0.55) / 0.45);
    c.translate(spin.x, spin.y - 24);
    const phase = still ? 0 : spin.angle;
    glow(c, 0, 0, 76, f.moveAwakened ? '#ff920c' : '#356fff', 0.87);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (12 + i * 2.7), y = dive > 0 ? -124 * dive : height * 0.93;
      polygon(c, i % 3 ? '#86eaff87' : '#ffe981ad', x, 0, x + side * 11, y, x + side * 5, 9);
    }
    for (let i = 0; i < 4; i++) {
      const y = i * 15 - 21;
      const a = phase + i * 2.1;
      const r = 46 + 7 * Math.sin(a);
      c.beginPath();
      c.ellipse(0, y, r, 15, -0.24, a, a + 4.85);
      c.strokeStyle = i % 2 ? '#fcb432' : '#15aaff';
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = white;
      c.lineWidth = 1.5;
      c.stroke();
      glint(c, r * Math.cos(a), y + Math.sin(a) * 14 - 0.23 * r * Math.cos(a), 7);
    }
  } else if (n >= THROW_IMPACT && f.target && f.moveConnected &&
    f.currentMove?.hitboxes.some(hit => hit.startFrame === THROW_IMPACT && f.moveHitIds.has(hit.id))) {
    const t = unit((n - THROW_IMPACT) / 15);
    const spread = still ? 0.58 : ease(t);
    c.translate(f.target.x, GROUND_Y - 3);
    c.globalAlpha = (1 - t) * (still ? 0.55 : 1);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const x = side * (14 + i * 13 + spread * 37);
        const y = -(82 - i * 9 + 22 * Math.sin(i * 5) ** 2) * (1 - t);
        polygon(c, i % 2 ? '#329affb3' : '#ffbd39d4', 0, 1, x * 0.45, y * 0.56, x * 0.5, y * 0.44, x, y, x * 0.57, y * 0.28, x * 0.85, 0);
        polygon(c, white, 0, 1, x, y, x * 0.25, y * 0.19);
        glint(c, x, y, 3 + i % 4);
      }
    }
    fragments(c, '#8edbff', spread, 94);
    ellipse(c, '#fff09d', 0, 0, 54 + spread * 92, 12 + spread * 5, 0, 4);
    ellipse(c, white, 0, 0, 39 + spread * 102, 8, 0, 1.6);
  }
}

function drawBow(c: Ink, f: FighterRuntime, still: boolean) {
  const track = f.currentMove?.track, n = f.stateFrame;
  if (!track || n < 5 || n > ARROW_RELEASE + 10) return;
  const pose = track[poseIndex(track, n)][1];
  const focus = unit((n - 5) / (ARROW_RELEASE - 5));
  const release = unit((n - ARROW_RELEASE) / 10);
  const [x, y] = pose.hand;
  c.translate(x, y);
  c.globalAlpha = (1 - release) * (still ? 0.5 : 1);
  glow(c, 0, 0, 32 + focus * 48, '#ff9a10', 0.85);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const dx = -39 - i * 8 - focus * 21;
      const dy = side * (19 + focus * 43 - i * 6);
      const t = still ? 0.4 : (n * 0.063 + i * 0.71) % 1;
      polygon(c, '#ffb42e7d', -5, 0, dx, dy, dx + 21, dy * 0.64, -15, 0);
      polygon(c, '#fff4b7', -10, 0, dx, dy, dx + 17, dy * 0.8);
      glint(c, dx * (1 - t), dy * (1 - t), 2 + t * 3, '#fffbb1');
    }
  }
  ellipse(c, '#ffdb62', 0, 0, 12 + focus * 7 + release * 23, 19 + focus * 22, 0, 1.4);
  ellipse(c, white, 0, 0, 7 + focus * 8 + release * 23, 12 + focus * 23, 0, 0.8);
}

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: () => false },
  awakenedPreview: { x: 7, scale: 0.8 },
  portrait: f => ({ tile: f.moveAwakened ? 9 : 8, motif: 'flare', borrowsOutfit: false }),
  bounds(f) {
    const view = bodyBounds(f, awakenedPose(f) ? 60 : 42, f.currentMove?.id === 'super1' ? 91 : 64);
    if (f.currentMove?.ultimate === 'meteorRush') {
      view.top = f.y - 115;
      const finish = f.currentMove.hitboxes[f.currentMove.hitboxes.length - 1];
      const reach = finish.offsetX + finish.width / 2 + 16;
      if (f.facing === 1) view.right = f.x + reach;
      else view.left = f.x - reach;
    }
    return view;
  },
  shots: {
    starOrb: punch, groundWave: punch,
    goldArrow(c, p, frame, still) {
      c.translate(p.x, p.y);
      c.scale(p.facing, 1);
      const tail = Math.min(231, Math.abs(p.vx) * (p.maxLife - p.life));
      glow(c, 12, 0, 48, '#ffae24', 1);
      polygon(c, '#ffbc226b', -tail, -13, 21, 0, -tail, 13, -tail * 0.48, 0);
      polygon(c, '#fff2b2', -tail, -2.3, 22, 0, -tail, 2.3);
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        ellipse(c, '#fff4accc', -tail * t, 0, 5 * t, 6 + t * 18, 0.09, 1.3);
      }
      for (const side of [-1, 1]) {
        polygon(c, '#ffdc5a', 11, 0, -tail * 0.4, side * 7, -tail, side * 21, -tail * 0.32, side * 8);
      }
      polygon(c, '#df7410', -22, -4, -12, -1, 11, -1, 7, -6, 22, 0, 7, 6, 11, 1, -12, 1, -22, 4, -19, 0);
      polygon(c, '#fff47c', -21, 0, 13, -0.6, 10, -4, 22, 0, 10, 4, 13, 1);
      glint(c, 12, 0, still ? 9 : 15 + Math.sin(frame) * 3);
      for (let i = 0; i < 8; i++) glint(c, -tail * i / 8, Math.sin(i * 5) * 16, 3);
    },
  },
  impacts: {
    comet(c, v, t, still) {
      impactOrigin(c, v, t, still);
      if (v.impact?.strikeAngle !== undefined) {
        c.rotate(v.impact.strikeAngle);
        if (v.impact.stop <= 3) {
          const radius = 6 + (still ? 8 : ease(t) * 19);
          c.globalAlpha *= (1 - t) ** 2;
          glint(c, 0, 0, radius, v.color);
          glint(c, 0, 0, radius * 0.66);
          for (let i = 0; i < 4; i++) {
            c.rotate(turn / 4);
            glint(c, radius, radius * 0.68, radius * 0.24, v.color);
          }
          return;
        }
      }
      const heavy = (v.impact?.stop ?? 0) > 6;
      const arrow = v.impact?.projectile === 'goldArrow';
      const r = (heavy ? 52 : 18) * (still ? 0.6 : ease(t)) + 6;
      if (heavy) {
        const length = (arrow ? 124 : 54) * (1 - t);
        polygon(c, '#ffb318b8', -length, 0, 0, -13, length, 0, 0, 13);
        polygon(c, white, -length, 0, 0, -2.8, length, 0, 0, 2.8);
        ellipse(c, '#ffde53', 0, 0, r * 0.47, r, -0.18, 2);
        ellipse(c, white, 0, 0, r * 0.34, r * 0.84, -0.18, 0.8);
      }
      glow(c, 0, 0, r * 1.4, v.color, 0.94);
      for (let i = 0; i < 8; i++) {
        c.rotate(turn / 8);
        polygon(c, i % 2 ? v.color : white, r * 0.27, -2, r * (heavy && i % 2 ? 1.4 : 1), 0, r * 0.27, 2);
        glint(c, r * (1 + i % 3 * 0.25), 0, 2.8);
      }
    },
  },
  aura(c, f, clock) {
    glow(c, f.x, f.y - 28, 47, '#ffb82e', 0.64);
    for (let i = 0; i < 12; i++) {
      const t = ((clock + i * 11) % 47) / 47;
      glint(c, f.x + 26 * Math.cos(i * 1.9), f.y - 60 * t, 3.5 * Math.sin(t * Math.PI), '#fff4a3');
    }
  },
  action(c, f, _other, still) {
    const m = f.currentMove;
    if (!m) return;
    const n = f.stateFrame;
    c.save();
    if (m.ultimate === 'spiralThrow') {
      rollingCrush(c, f, still);
    } else {
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      const stroke = limbStroke(f);
      if (f.config.trial && m.id === 'specialDown') {
        const last = m.hitboxes[m.hitboxes.length - 1].startFrame;
        c.save();
        c.globalAlpha = unit((last + 5 - n) / 6) * (still ? 0.38 : 0.78);
        c.translate(-13, -29);
        c.scale(0.85 + unit(n / last) * 0.55, 1);
        constellation(c, n * 10 / last);
        c.restore();
      }
      if (stroke) {
        const { start, end, heavy, strength } = stroke;
        c.save();
        c.globalAlpha = (still ? 0.45 : 0.92) * strength;
        const color = f.moveAwakened ? '#ffe474' : '#70dcff';
        const count = heavy && !still ? 5 : 1;
        for (let i = 0; i < count; i++) {
          const lift = (i - (count - 1) / 2) * 14;
          const from: Joint = [start[0] - (heavy ? 41 : 18) - Math.abs(lift) * 0.45, start[1] + lift];
          const bend = lift * 0.45 + (end[1] < -24 ? -6 : 6);
          jet(c, from, end, bend, heavy ? 6 : 4, color);
          glint(c, ...from, heavy ? 4.4 : 2.7, color);
        }
        c.restore();
      }
      if (m.ultimate === 'meteorRush') {
        pegasus(c, n, still);
        meteors(c, m, n, still);
      }
      if ((m.id === 'super1' || m.id === 'burst' || m.ultimate === 'meteorRush') && n < 21) {
        c.save();
        c.translate(0, -32);
        c.globalAlpha = unit((21 - n) / 7);
        c.scale(1.48, 1.38);
        constellation(c, n);
        c.restore();
      }
      if (m.id === 'super1' && f.moveAwakened) drawBow(c, f, still);
    }
    c.restore();
  },
  overlay(c, f, still) {
    const m = f.currentMove;
    if (!m?.track) return;
    const [start, pose, part] = m.track[poseIndex(m.track, f.stateFrame)];
    if (m.id === 'super1' && f.moveAwakened && f.stateFrame >= 5 && f.stateFrame < ARROW_RELEASE) {
      const focus = unit((f.stateFrame - 5) / (ARROW_RELEASE - 5));
      const tip = pose.offHand[0] + 42;
      glow(c, tip, pose.hand[1], 30 * focus + 3, '#ffd11b', 0.88);
      glint(c, tip, pose.hand[1], focus * 17);
    } else if (part && f.stateFrame - start < 4 && m.ultimate !== 'spiralThrow') {
      const [x, y] = part === 'frontFoot' ? pose.frontFoot : part === 'offHand' ? pose.offHand : pose.hand;
      const color = f.moveAwakened ? '#ffca23' : '#36cbff';
      const power = m.id === 'light5' || m.energyCost ? 1.35 : 0.9;
      glow(c, x, y, 15 * power, color, 0.75);
      ellipse(c, color, x - 5, y, 4 * power, 9 * power, -0.24, 1.1);
      glint(c, x + 3, y - 3, 4.3 * power);
    }
    drawTrace(c, m.track, f.stateFrame, f.moveAwakened ? '#ffdf43' : '#8eeaff', still);
  },
};
