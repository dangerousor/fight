import { getHitboxWorldRect } from '../../../engine/combat';
import { poseIndex } from '../../../engine/poses';
import type { FighterRuntime, Rect } from '../../../engine/types';
import { arc, disc, ease, glow, impactOrigin, turn, unit, white } from '../../duelSupers';
import { drawTrace, ellipse, glint, limbStroke, polygon } from '../../finisherArt';
import { bodyBounds, type FighterArt, type ShotPainter } from '../module';
import { DOMAIN_CLOSE, DOMAIN_END, fingertip } from './frames';
import { paint } from './pose';

type Ink = CanvasRenderingContext2D;
const blue = '#238bff', red = '#ff173f', purple = '#af39ff';

function lens(c: Ink, r: number, color: string, clock: number) {
  const inward = color === blue;
  for (let i = 0; i < 3; i++) {
    const age = (i / 3 + clock * 0.038) % 1;
    const t = inward ? 1 - age : age;
    const radius = r * (1 + t * 1.24);
    c.save();
    c.globalAlpha *= 0.7 * (1 - t);
    c.rotate(i * turn / 3 + (inward ? -1 : 1) * clock * 0.09);
    arc(c, color, radius, radius, 0, 2.5);
    arc(c, white, radius, radius, 0.04, 0.9);
    if (inward) {
      c.beginPath();
      c.moveTo(-radius, 0);
      c.bezierCurveTo(-radius, -radius * 0.82, radius, -radius, 0, 0);
      c.strokeStyle = '#84eaff';
      c.stroke();
    } else {
      polygon(c, '#ff6c7b', r, -1, radius * 1.32, 0, r, 1);
    }
    c.restore();
  }
}

function singularity(c: Ink, x: number, y: number, r: number, color: string, clock: number) {
  if (r <= 0) return;
  c.save();
  c.translate(x, y);
  const inward = color === blue;
  const both = color === purple;
  glow(c, 0, 0, r * 3.4, color, 0.95);
  if (both) {
    for (let i = 0; i < 6; i++) {
      const angle = i * turn / 6 + clock * 0.035;
      const s = r * (1.1 + 0.32 * (i % 2));
      arc(c, i % 2 ? '#ff608cc9' : '#66beffc9', s, s, angle, 1.45);
      const dx = Math.cos(angle) * r, dy = Math.sin(angle) * r;
      c.beginPath();
      c.moveTo(dx, dy);
      c.lineTo(dx * 1.24 + dy * 0.2, dy * 1.24 - dx * 0.2);
      c.lineTo(dx * 1.22 - dy * 0.09, dy * 1.22 + dx * 0.09);
      c.lineTo(dx * 1.89, dy * 1.89);
      c.lineWidth = 1;
      c.strokeStyle = '#f3b6ffcc';
      c.stroke();
    }
  } else lens(c, r, color, clock);
  for (let i = 0; i < (both ? 22 : 10); i++) {
    const t = (clock * 0.044 + i * 0.317) % 1;
    const distance = r * (1 + (inward ? 1 - t : t) * 1.6);
    c.rotate(2.4);
    polygon(c, i % 2 ? color : '#fffaffd9', distance, 0, distance + (inward ? r * 0.63 : -r * 0.63), 1.5, distance, -0.7);
  }
  disc(c, 0, 0, r, color);
  disc(c, 0, 0, r * 0.85, inward ? '#050c32' : both ? '#390577' : '#ff8599');
  for (let i = 0; i < 5; i++) {
    c.rotate(clock * 0.014 + 1.3);
    arc(c, both ? i % 2 ? '#ffa8f6' : '#75d7ff' : white, 1.05 * r, 0.62 * r, i, 1.5);
  }
  if (inward) {
    ellipse(c, '#98ecff', 0, 0, r * 0.69, r * 0.69, 0, 1.2);
    disc(c, 0, 0, r * 0.38, '#000216');
  } else if (both) {
    for (let i = 0; i < 9; i++) {
      c.rotate(turn / 9);
      const s = r * (0.58 + 0.39 * Math.cos(i * 6 + clock * 0.57));
      polygon(c, i % 2 ? '#db71ff' : white, 0, 1, s, -4, s * 0.72, 0, r * 1.14, -1, s * 0.55, 3);
    }
    glow(c, 0, 0, r, '#fff3ff', 1);
  } else glint(c, 0, 0, r * 1.25);
  c.restore();
}

const orb: ShotPainter = (c, p, frame, still) => {
  const both = p.kind === 'purple';
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  const r = Math.min(p.width, p.height) * 0.5;
  if (both) {
    const reach = Math.min(197, (p.maxLife - p.life) * Math.abs(p.vx));
    for (const side of [-1, 1]) {
      const y = side * r;
      c.beginPath();
      c.moveTo(-reach, y * 1.66);
      c.bezierCurveTo(-reach * 0.55, -y * 1.3, -reach * 0.35, y * 2.2, 0, y);
      c.quadraticCurveTo(-reach * 0.46, -y * 0.3, -reach, y * 1.66);
      c.fillStyle = side < 0 ? '#1682ff9c' : '#ff1d75a8';
      c.fill();
      c.strokeStyle = side < 0 ? '#8aceff' : '#feb0d6';
      c.lineWidth = 0.82;
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const y = Math.cos(i * 2.4) * r;
      const x = -reach * (0.5 + 0.5 * Math.sin(i + (still ? 0 : frame * 0.29)));
      polygon(c, i % 2 ? '#cb88ffa8' : '#561e9ad4', 0, y, x, y * 0.35, -r, y + 7);
      polygon(c, '#100620', x, y - 4, x + 3, y, x - 5, y + 3);
    }
  } else {
    const repel = p.kind === 'red', tail = Math.min(65, (p.maxLife - p.life) * Math.hypot(p.vx, p.vy));
    c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, r * s);
      c.quadraticCurveTo(-tail * 0.48, r * (repel ? 0.62 : 2.1) * s, -tail, r * s * (repel ? 1.7 : 0.12));
      c.quadraticCurveTo(-tail * 0.48, r * (repel ? 0.16 : 1.36) * s, 0, 0);
      c.fillStyle = repel ? '#ff1f5ba8' : '#359effb8';
      c.fill();
    }
  }
  singularity(c, 0, 0, r, both ? purple : p.kind === 'red' ? red : blue, still ? 0 : frame);
};

function domain(c: Ink, rect: Rect, f: FighterRuntime, opponent: FighterRuntime, still: boolean) {
  const n = f.stateFrame;
  const active = f.moveConnected && (opponent.state === 'hurt' || n >= DOMAIN_END);
  if (n >= DOMAIN_CLOSE && !active) return;
  const r = rect.w / 2, clock = still ? 0 : n;
  const expansion = unit((n - 8) / (DOMAIN_CLOSE - 8));
  const end = unit((DOMAIN_END + 11 - n) / 11);
  c.save();
  c.translate(rect.x + r, rect.y + rect.h);
  c.globalAlpha = end;
  c.save();
  c.translate(0, -rect.h / 2);
  c.globalAlpha *= expansion * (active ? 1 : 0.61);
  glow(c, 0, 0, r * 3.8, '#030318', 1);
  if (active) {
    const depth = still ? 0.6 : ease((n - DOMAIN_CLOSE) / 20);
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4, dx = Math.cos(a), dy = Math.sin(a);
      const d = r * (1 + (i % 7 + 1) * 0.3 * depth);
      const x = dx * d, y = dy * d * 0.47;
      polygon(c, i % 3 ? '#7255ee8c' : '#7de9fca6', x * 0.26, y * 0.26, x, y, x * 0.48 + dy * 2, y * 0.48 + dx * 2);
      glint(c, x, y, i % 4 + 0.5, '#baf2ff');
    }
    for (let i = 0; i < 4; i++) {
      const q = (i * 0.25 + clock * 0.014) % 1;
      ellipse(c, i % 2 ? '#7b59ec9c' : '#8ceafb6b', 0, -3, r * (1 + q * 1.65), r * (0.36 + q * 0.46), -0.19, 1);
    }
  }
  disc(c, 0, 0, r * expansion, '#030317');
  ellipse(c, '#5d6aca', 0, 0, r * expansion, r * expansion, 0, 1.4);
  ellipse(c, '#99ebff', 0, 0, (r - 0.7) * expansion, (r - 0.7) * expansion, 0, 0.5);
  for (let i = 0; i < 96; i++) {
    const a = i * 2.4;
    const t = ((i * 23 + clock * 3) % 97) / 97;
    const d = r * (0.19 + t * 0.8) * expansion;
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    polygon(c, ['#8a6cf3', '#95efff', '#ffffff', '#293bd1'][i % 4], x, y,
      x * 0.77 + 0.6, y * 0.77 + 0.7, x * (active ? 1.66 : 1.06), y * (active ? 1.66 : 1.06));
  }
  const horizon = 13 + 14 * expansion;
  glow(c, 0, -9, 71, '#2588ff', 0.96);
  glow(c, 0, -9, horizon * 1.84, '#d0fcff', 0.94);
  disc(c, 0, -9, horizon, '#020114');
  ellipse(c, '#dbffff', 0, -9, horizon, horizon, 0, 1.3);
  ellipse(c, '#7876ff', 0, -9, horizon - 3, horizon - 3, 0, 0.8);
  for (let i = 0; i < 6; i++) {
    ellipse(c, i % 2 ? '#7b59ec' : '#8ceafb', 0, -9, 29 + i * 6, 6 + i * 3, i * 0.46 + clock * 0.014, 0.9);
  }
  c.restore();
  ellipse(c, '#87eaff', 0, 0, r, 6, 0, 1.5);
  for (const side of [-1, 1]) {
    const x = r * side;
    polygon(c, '#deedff', x, -rect.h, x + side * 2, 0, x - side * 2, 0);
    glint(c, x, 0, 5);
  }
  c.restore();
}

function field(c: Ink, rect: Rect, repel: boolean, t: number, clock: number) {
  const x = rect.x + rect.w / 2, y = rect.y + rect.h / 2;
  const radius = Math.min(rect.w, rect.h) / 2;
  c.save();
  c.globalAlpha = 1 - t * 0.65;
  c.translate(x, y);
  ellipse(c, repel ? '#ff717b' : '#64ceff', 0, 0, rect.w / 2, radius, 0, 1);
  const s = repel ? 0.36 + 0.64 * t : 1 - 0.75 * t;
  ellipse(c, white, 0, 0, rect.w * 0.5 * s, radius * s, 0, 1);
  singularity(c, 0, 0, radius * 0.68, repel ? red : blue, clock);
  c.restore();
}

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: () => false },
  awakenedPreview: { x: 0, scale: 0.95 },
  portrait: f => ({ tile: f.moveAwakened ? 15 : 14, motif: 'flare', borrowsOutfit: false }),
  bounds(f) {
    const view = bodyBounds(f, 46, f.currentMove?.id === 'superDown' && !f.moveAwakened ? 119 : 73);
    if (f.target && f.currentMove?.targetRange) {
      view.left = Math.min(view.left, f.target.x - 75);
      view.right = Math.max(view.right, f.target.x + 75);
    }
    return view;
  },
  stageShots: ['purple'],
  shots: { blue: orb, red: orb, purple: orb, groundWave: orb },
  impacts: {
    refraction(c, v, t, still) {
      impactOrigin(c, v, t, still);
      const inward = v.impact?.projectile === 'blue';
      const heavy = (v.impact?.stop ?? 0) >= 9;
      const spread = still ? 0.6 : ease(t);
      const r = 5 + (heavy ? 48 : 26) * (inward ? 1 - spread : spread);
      c.rotate(v.impact?.strikeAngle ?? (v.burstActive ? -0.38 : 0));
      glow(c, 0, 0, 1.35 * r, v.color, 0.74);
      if (inward) disc(c, 0, 0, 9 * (1 - t), '#080e34');
      for (const side of [1, -1]) {
        c.save();
        c.scale(side, 1);
        arc(c, v.color, r * 0.5, r, -1.25, heavy ? 4 : 2);
        arc(c, white, r * 0.5 + 1, r, -1.25, 1);
        for (let i = -2; i <= 2; i++) {
          const x = r * (0.72 + (i % 2 ? 0 : 0.38)), y = r * i * 0.35;
          const tail = inward ? x + 16 : 0.38 * x;
          polygon(c, i % 2 ? white : v.color, x, y, tail, y * 0.65 - 1, tail, y * 0.65 + 1);
        }
        c.restore();
      }
      if (heavy) {
        const x = r * 1.8;
        polygon(c, white, -9, 0, 4, -2.4, x, 0, 4, 2.4);
        ellipse(c, '#ff9bbe', r * 0.38, 0, 0.46 * r, 1.3 * r, -0.22, 1);
      }
    },
    infinity(c, v, t, still) {
      impactOrigin(c, v, t, still);
      const both = v.impact?.projectile === 'purple';
      const r = (both ? 78 : 35) * (still ? 0.5 : ease(t)) + 2;
      glow(c, 0, 0, r * 1.7, v.color, 0.66);
      if (both) {
        for (const s of [-1, 1]) {
          polygon(c, '#912bffcf', s * 11, -6, s * r * 1.76, -s * r * 0.55, s * 16, 7);
          polygon(c, white, 0, -1.5, s * r * 1.8, -s * r * 0.55, 0, 1);
        }
      }
      for (let i = 0; i < (both ? 19 : 8); i++) {
        c.rotate(2.4);
        polygon(c, i % 2 ? v.color : white, r * 0.27, 0, r * 0.75, -4, r, 2, r * 0.63, 0);
        if (both) polygon(c, '#1c083e', r, 0, r * 1.31, 1, r * 1.06, 6);
      }
      ellipse(c, '#f3d0ff', 0, 0, r * 0.58, r, -0.2, 1.6);
    },
  },
  action(c, f, opponent, still) {
    const m = f.currentMove;
    if (!m) return;
    const stroke = limbStroke(f);
    if (stroke) {
      c.save();
      c.translate(f.x + stroke.end[0] * f.facing, f.y + stroke.end[1]);
      c.scale(f.facing * 0.5, 1);
      c.globalAlpha = stroke.strength * (still ? 0.42 : 0.92);
      lens(c, stroke.heavy ? 18 : 8, stroke.heavy ? red : blue, still ? 0 : f.stateFrame);
      c.restore();
    }
    if (m.id === 'superDown' && !f.moveAwakened) {
      domain(c, getHitboxWorldRect(f, m.hitboxes[0]), f, opponent, still);
      return;
    }
    for (const hit of m.hitboxes) {
      const age = f.stateFrame - hit.startFrame;
      if (!hit.anchor || age < -8 || age > 6) continue;
      field(c, getHitboxWorldRect(f, hit), hit.knockbackX > 0, (age + 8) / 14, still ? 0 : f.stateFrame);
    }
  },
  overlay(c, f, still) {
    const m = f.currentMove;
    if (!m?.track) return;
    const n = f.stateFrame, clock = still ? 0 : n;
    const pose = m.track[poseIndex(m.track, n)][1];
    const next = m.projectiles?.find(s => n < s.frame);
    if (next?.kind === 'purple') {
      const t = n / next.frame;
      const merge = unit((t - 0.28) / 0.5);
      const r = next.width / 2;
      const x = 19 + t * 14, y = -31;
      if (t < 0.81) {
        const size = 1 + r * 0.47 * unit(t * 2.2);
        const arc = still ? 0 : Math.sin(merge * Math.PI) * 28;
        const [bx, by] = fingertip(pose), [rx, ry] = pose.offHand;
        singularity(c, bx + (x - bx) * merge + arc, by + (y - by) * merge + arc, size, blue, clock);
        singularity(c, rx + (x - rx) * merge - arc, ry + (y - ry) * merge - arc, size, red, clock);
      }
      if (t > 0.68) singularity(c, x, y, r * unit((t - 0.68) / 0.32), purple, clock);
    } else if (next && (next.kind === 'red' || next.kind === 'blue')) {
      singularity(c, ...fingertip(pose),
        2 + next.height * 0.27 * unit(1 - (next.frame - n) / 12), next.kind === 'red' ? red : blue, clock);
    } else {
      drawTrace(c, m.track, n, '#80eaff', still);
    }
    if (f.moveAwakened && !pose.hurt && pose.gesture !== 'uncover') {
      glow(c, pose.shoulder[0] + 5, pose.shoulder[1] - 7, 5, '#51f5ff', 0.72);
    }
  },
  aura(c, f, clock) {
    glow(c, f.x, f.y - 28, 33, '#6663ff', 0.41);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + clock * 0.028;
      glint(c, f.x + 21 * Math.cos(a), f.y - 28 + 29 * Math.sin(a), 1.7, i % 2 ? '#94f7ff' : '#ce92ff');
    }
  },
};
