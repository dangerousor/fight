import { CORE_IMPACT, CORE_RELEASE, skyCore } from '../../../engine/finishers';
import { poseIndex } from '../../../engine/poses';
import { GROUND_Y, type FighterRuntime, type Joint } from '../../../engine/types';
import { arc, disc, ease, fragments, glow, impactOrigin, turn, unit, white } from '../../duelSupers';
import { drawTrace, ellipse, glint, limbStroke, polygon } from '../../finisherArt';
import { bodyBounds, type FighterArt, type ShotPainter } from '../module';
import { paint } from './pose';

type Ink = CanvasRenderingContext2D;

function wave(c: Ink, length: number, h: number, time: number) {
  glow(c, 0, 0, h * 3.5, '#0bcfff', 0.94);
  const pressure = c.createLinearGradient(0, -h * 2.55, 0, h * 2.55);
  pressure.addColorStop(0, '#005eff00');
  pressure.addColorStop(0.5, '#007effde');
  pressure.addColorStop(1, '#005eff00');
  c.fillStyle = pressure;
  c.fillRect(0, -h * 2.55, length, h * 5.1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const pulse = (i * 0.37 + time * 0.046) % 1;
      const x = length * pulse, y = side * h * (1.21 + 0.82 * pulse);
      polygon(c, i % 2 ? '#4ffcffad' : '#329effa3', 0, side * h * 0.46, x, y,
        x * 0.57, y * 0.67, Math.min(length, x + 35), y * 0.9, 0, side * h * 0.1);
    }
    polygon(c, '#a0ffff', -4, 0, -h * 1.62, side * h * 1.85, h * 0.43, side * h * 0.45);
  }
  for (const [size, color] of [[1.4, '#0073ff6b'], [1.05, '#186bff'], [0.87, '#43eaff'], [0.53, '#ffffff']] as const) {
    const r = size * h;
    polygon(c, color, -4, 0, 1, -r * 0.62, length * 0.8, -r, length, -r * 0.8,
      length + r * 0.6, 0, length, r * 0.9, length * 0.6, r, 1, r * 0.62);
    disc(c, 1, 0, r * 0.8, color);
  }
  const streaks = length < 150 ? 3 : 7;
  for (let i = 0; i < streaks; i++) {
    const t = (time * 0.065 + i / streaks) % 1;
    const x = t * length;
    const y = (i % 2 ? 1 : -1) * h * (0.8 + 0.24 * Math.cos(3 * time + i));
    polygon(c, white, x, y, Math.max(0, x - 45), y - 2, x + 6, y - 3);
    ellipse(c, i % 3 ? '#efffff' : '#a9fbff', x, 0, h * (0.21 + 0.38 * t), h * (1.08 + t), 0.14, 1.4);
  }
  ellipse(c, '#8aeaff', h * 0.8, 0, h * 0.56, h * 2.2, -0.07, 2);
  glint(c, 6, 0, h * 1.34);
}

const bolt: ShotPainter = (c, p, frame, still) => {
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
  const r = p.height / 2;
  const age = p.maxLife - p.life;
  const tail = Math.min(r * 6, 10 + age * Math.hypot(p.vx, p.vy));
  glow(c, 0, 0, r * 3.4, p.colorPrimary, 0.93);
  for (const s of [-1, 1]) {
    polygon(c, p.colorPrimary + 'a0', -tail, s * r * 1.3, 0, -s * r, -r * 1.4, s * r * 0.63);
    polygon(c, '#fff8cb', -tail * 0.88, s * r, 0, 0, -r, s * r * 0.61);
  }
  polygon(c, p.colorPrimary, -r * 3.6, 0, 0, -r, 0, r);
  disc(c, 0, 0, r, p.colorPrimary);
  disc(c, 0, 0, r * 0.7, '#ffffff');
  arc(c, white, r + 1, r + 1, still ? 0 : frame * 0.5, 1.15);
};

function spirit(c: Ink, f: FighterRuntime, clock: number) {
  const ball = skyCore(f);
  const age = f.stateFrame - CORE_IMPACT;
  if (age > 19) return;
  if (age < 0 && f.target) {
    ellipse(c, '#6ef6ff', f.target.x, GROUND_Y - 2, 72, 6, 0, 1.4);
    ellipse(c, '#efffff', f.target.x, GROUND_Y - 2, 72 * (1 - f.stateFrame / CORE_IMPACT), 3, 0, 1);
  }
  c.translate(ball.x, ball.y);
  const r = ball.radius + Math.max(0, age) * 3.5;
  c.globalAlpha = unit((19 - age) / 10);
  if (age >= 0) {
    const spread = ease((age + 1) / 19);
    c.save();
    c.translate(0, GROUND_Y - ball.y);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = s * (54 + spread * 103) * (0.26 + i * 0.118);
        const y = -(128 - i * 17) * (1 - age / 24);
        polygon(c, i % 2 ? '#2086ffb0' : '#64ebffc2', 0, -6, x * 0.57, y * 0.58, x, y, x * 0.64, -6);
        polygon(c, '#d6ffff', x * 0.45, -5, x, y, x * 0.54, -5);
      }
    }
    if (clock) fragments(c, '#71eaff', spread, 129);
    ellipse(c, white, 0, -3, 43 + spread * 155, 10 + spread * 8, 0, 2.4);
    c.restore();
  }
  if (age < 0 && f.stateFrame <= CORE_RELEASE) {
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const t = (clock / 24 + i * 0.17) % 1;
      const x = side * (54 + i * 11), y = 49 + i % 4 * 14;
      const stream = (u: number): Joint => [x * (1 - u), y * (1 - u) ** 2 - Math.sin(Math.PI * u) * (i % 4) * 17];
      c.beginPath();
      for (let j = 0; j < 9; j++) c.lineTo(...stream(unit(t - 0.48 + j * 0.06)));
      c.strokeStyle = i % 3 ? '#7cf6ffa1' : '#fff098c4';
      c.lineWidth = 1.6;
      c.stroke();
      glint(c, ...stream(t), 3 + 4 * t);
    }
  }
  glow(c, 0, 0, r * 2.45, '#36dcff', 1);
  for (let i = 0; i < 7; i++) {
    const t = (i / 7 + clock * 0.018) % 1;
    c.save();
    c.rotate(turn * t);
    arc(c, i % 2 ? '#7cfcffbd' : '#71a6ffea', r * 1.7, r * 1.16, 0.1, 1.6);
    glint(c, r * 1.6, r * 0.1, 3.3);
    c.restore();
  }
  disc(c, 0, 0, r, '#0788fd');
  disc(c, 0, 0, r * 0.92, '#8bffff');
  disc(c, -1, -2, r * 0.8, white);
  for (let i = 0; i < 5; i++) {
    ellipse(c, i ? '#ecffff' : '#ffed80', 0, 0, r * 1.07, r * (0.41 + i * 0.11), clock * 0.06 + i * 1.1, 1.2);
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4 + clock * 0.018;
    const t = ((i * 17 + clock * 3) % 57) / 57;
    const d = r + (age < 0 ? (1 - t) * (f.stateFrame < CORE_RELEASE ? 85 : 14) : t * 56);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (i % 3 === 0) glint(c, x, y, 2 + 3 * t);
    else polygon(c, i % 2 ? '#5eeaff' : '#fff5ae', x, y - 1, x * 1.24, y * 1.24, x + 1.5, y + 1);
  }
  if (age >= 0) {
    ellipse(c, white, 0, 20, r * 1.55, r * 0.21, 0, 2);
    ellipse(c, '#7ae8ff', 0, 21, r * 1.9, r * 0.24, 0, 1);
  }
}

function charge(c: Ink, [x, y]: Joint, [u, v]: Joint, t: number, time: number) {
  c.translate((x + u) / 2, (y + v) / 2);
  const r = 2 + t * 8;
  glow(c, 0, 0, 3.7 * r, '#00afff', 0.94);
  for (const d of [-1, 1]) {
    ellipse(c, '#8defff', 0, 0, 2.4 * r, r * 0.63, d * (0.6 + time * 0.08), 1.2);
  }
  for (let i = 0; i < 7; i++) {
    c.rotate(turn / 7 + time * 0.007);
    polygon(c, '#91faff', 1, 0, r * (i % 2 ? 2.1 : 3.7), -0.4, r, 1);
  }
  disc(c, 0, 0, r, '#41d8ff');
  disc(c, 0, 0, r * 0.74, white);
}

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: () => false },
  awakenedPreview: { x: 0, scale: 0.9 },
  portrait: f => ({ tile: f.moveAwakened ? 7 : 6, motif: 'flare', borrowsOutfit: false }),
  bounds: f => bodyBounds(f, 42, f.currentMove?.ultimate === 'skyCore' && f.stateFrame < CORE_IMPACT ? 124 : 66),
  shots: {
    orb: bolt, groundWave: bolt,
    beam(c, p, frame, still) {
      c.translate(p.x, p.y);
      c.scale(p.facing, 1);
      wave(c, p.width, p.height / 2, still ? 0 : frame);
    },
  },
  impacts: {
    kiBurst(c, v, t, still) {
      impactOrigin(c, v, t, still);
      if (v.impact?.strikeAngle !== undefined) {
        const heavy = v.impact.stop >= 7;
        const rush = still ? 0.5 : ease(v.frame / (heavy ? 10 : 6));
        const radius = (heavy ? 42 : 21) * rush + 5;
        c.rotate(v.impact.strikeAngle);
        glow(c, 0, 0, radius * 1.4, v.color, 0.6 * (1 - t));
        for (const s of [-1, 1]) {
          c.save();
          c.translate(s * radius * 0.22, 0);
          arc(c, v.color, radius * 0.42, radius, s === 1 ? -1.2 : 1.94, (heavy ? 5 : 3) * (1 - t));
          arc(c, white, radius * 0.44, radius, s === 1 ? -1.16 : 2, 1);
          c.restore();
        }
        for (let i = -3; i <= 3; i++) {
          const length = radius * (1.95 - 0.36 * Math.abs(i)), y = i * radius * 0.31;
          const base = length * (0.22 + 0.8 * t);
          polygon(c, i % 2 ? v.color : white, base, y * t - 1.5, length, y, base, y * t + 1.5);
        }
        return;
      }
      const r = 6 + ((v.impact?.stop ?? 0) > 6 ? 42 : 26) * (still ? 0.5 : ease(t));
      glow(c, 0, 0, r * 1.55, v.color, 0.57);
      for (let i = 0; i < 11; i++) {
        c.rotate(turn / 11);
        polygon(c, i % 2 ? white : v.color, r * 0.48, -1.6, r * (1 + (i % 3) * 0.42), 0, r * 0.55, 1.6);
      }
      ellipse(c, '#caffff', 0, 0, r * 0.65, r, 0, 2);
    },
  },
  action(c, f, _opponent, still) {
    const n = f.stateFrame;
    const stroke = limbStroke(f);
    if (stroke) {
      const { start: [x, y], end: [u, v], strength, heavy, foot } = stroke;
      const color = f.moveAwakened ? '#ffb628' : '#32c9ff';
      const bow = foot ? 16 : 5;
      const width = heavy ? 16 : 8;
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      c.globalAlpha = strength * (still ? 0.46 : 0.88);
      for (const [rim, ink] of [[1, '#102658'], [0.78, color], [0.23, white]] as const) {
        c.beginPath();
        c.moveTo(x - 9, y);
        c.quadraticCurveTo(Math.max(x, u) + bow, (y + v) / 2 - width * rim, u + 2, v);
        c.quadraticCurveTo(Math.max(x, u) + bow - width * rim, (y + v) / 2 + width * rim, x - 9, y);
        c.fillStyle = ink;
        c.fill();
      }
      if (heavy && !still) {
        for (let i = 0; i < 5; i++) {
          const dy = (i - 2) * 7;
          polygon(c, i % 2 ? color : white, -37 - 7 * (i % 2), y + dy, u, v, 0, (v + y) / 2 + dy * 0.65 + 1.3);
        }
      }
      c.restore();
    }
    if (f.currentMove?.ultimate === 'skyCore') {
      c.save();
      spirit(c, f, still ? 0 : n);
      c.restore();
    } else if (f.currentMove?.ultimate === 'blinkBlast' && n >= 16 && n < 35) {
      const zone = f.currentMove.hitboxes[0];
      c.save();
      c.translate(f.x + f.facing * (zone.offsetX - zone.width / 2), f.y + zone.offsetY);
      c.scale(f.facing, 1);
      wave(c, zone.width, zone.height / 2 * unit((35 - n) / 4), still ? 0 : n);
      c.restore();
    }
  },
  overlay(c, f, still) {
    const m = f.currentMove, n = f.stateFrame;
    if (!m?.track) return;
    const [, pose] = m.track[poseIndex(m.track, n)];
    const time = still ? 0 : n;
    if ((m.id === 'super1' || m.ultimate === 'blinkBlast' || (f.moveAwakened && m.id === 'superDown')) &&
      n < (m.projectiles?.[0].frame ?? 16) && pose.gesture === 'palm') {
      charge(c, pose.hand, pose.offHand, unit(n / 12), time);
    } else if (m.id === 'specialDown' && !f.moveAwakened && n >= 7 && n < 15) {
      c.translate(0, -24);
      arc(c, '#fdf5b2', 34 + n * 2, 28, -1.2, 2);
    } else drawTrace(c, m.track, n, f.moveAwakened ? '#ffce37' : '#9cefff', still);
  },
  aura(c, f, clock, still) {
    c.translate(f.x, f.y - 1);
    const rise = f.currentMove?.id === 'burst' ? 1.34 : 1;
    glow(c, 0, -23, 55 * rise, '#ffb70d', 0.68);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      for (let i = 0; i < 8; i++) {
        const t = (clock * 0.027 + i * 0.127) % 1, x = 10 + 13 * Math.sin(t * Math.PI);
        const y = -t * 48, h = (12 + 16 * Math.sin(i * 4) ** 2) * rise;
        c.globalAlpha = still ? 0.32 : 0.38 + t * 0.36;
        polygon(c, '#ffb800', 5, y, x, y + 3, x + 6, y - h * 0.6, x, y - 6, x - 6, y - h, x - 8, y - 4);
        polygon(c, '#fffaa4', x - 8, y, x - 2, y + 3, x + 2, y - h * 0.54, x - 4, y - 6, x - 6, y - h * 0.7);
      }
      c.restore();
    }
  },
};
