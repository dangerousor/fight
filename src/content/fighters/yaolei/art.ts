import { poseIndex } from '../../../engine/poses';
import { arc, disc, ease, glow, impactOrigin, turn, unit, white } from '../../duelSupers';
import { drawTrace, ellipse, glint, limbStroke, polygon } from '../../finisherArt';
import { bodyBounds, type FighterArt, type ShotPainter } from '../module';
import { paint } from './pose';

type Ink = CanvasRenderingContext2D;

function wheel(c: Ink, r: number, phase: number) {
  glow(c, 0, 0, r * 2.2, '#00deff', 0.8);
  for (let i = 0; i < 4; i++) {
    const a = phase + i * turn / 4;
    arc(c, i % 2 ? '#8ef8ff9c' : '#fff4b1ba', r * 1.22, r * 1.22, a, 1.5);
    glint(c, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * 0.27, '#fff886');
  }
  ellipse(c, '#599fff', 0, 0, r * 0.68, r * 0.68, 0, r * 0.13);
  ellipse(c, '#fef273', 0, 0, r * 0.78, r * 0.78, 0, r * 0.25);
  ellipse(c, '#ffffff', 0, 0, r * 0.8, r * 0.8, 0, r * 0.15);
  c.rotate(phase);
  for (let i = 0; i < 24; i++) {
    c.rotate(turn / 24);
    polygon(c, '#ffb400', r * 0.72, -r * 0.18, r, -r * 0.22, r * 0.8, r * 0.14);
    polygon(c, i % 2 ? white : '#ffffac', r * 0.7, -r * 0.15, r, -r * 0.2, r * 0.79, r * 0.08);
    if (i % 6 === 0) glint(c, r * 0.76, 0, r * 0.32);
  }
}

const cutter: ShotPainter = (c, p, frame, still) => {
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
  const h = p.height / 2, d = Math.min(p.width * 2.3, 9 + Math.abs(p.vx) * (p.maxLife - p.life));
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(1, h * side);
    c.quadraticCurveTo(-d * 0.2, h * 1.75 * side, -d, h * 0.23 * side);
    c.quadraticCurveTo(-d * 0.3, h * 0.71 * side, 1, h * 0.68 * side);
    c.fillStyle = '#6bfaffe0';
    c.fill();
    polygon(c, '#fffbb3', 0, h * side, -d * 0.84, h * side, -d * 0.2, h * side * 0.78);
  }
  if (!still) {
    for (let i = 0; i < 6; i++) {
      const t = (i * 0.19 + frame * 0.042) % 1;
      glint(c, -d * t, h * Math.sin(frame * 0.36 + i * 2.4) * 1.12, (1 - t) * 4, white);
    }
  }
  c.scale(1, p.height / p.width);
  wheel(c, p.width / 2, still ? 0 : frame * 0.25);
};

const beam: ShotPainter = (c, p, frame, still) => {
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  const r = p.height / 2, n = still ? 0 : frame;
  const spread = r * (p.burstActive ? 1.85 : 2.4);
  glow(c, 0, 0, r * 5.3, '#68dcff', 1);
  const rim = c.createLinearGradient(0, -spread, 0, spread);
  for (const [stop, color] of [[0, '#50caff00'], [0.25, '#87e8ffcb'], [0.5, '#ffffff'], [0.75, '#87e8ffcb'], [1, '#50caff00']] as const) {
    rim.addColorStop(stop, color);
  }
  c.fillStyle = rim;
  c.fillRect(0, -spread, p.width, spread * 2);
  for (const s of [-1, 1]) {
    const y = s * r;
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 1; i <= 38; i++) {
      const j = 0.4 + Math.sin(i * 7 + n * 0.92) ** 4;
      c.lineTo(i * p.width / 38, y * (i % 3 === 0 ? j * 0.67 + 1.24 : 1.04));
    }
    c.lineTo(p.width, y * 0.75);
    c.fillStyle = '#3abaec90';
    c.fill();
    c.strokeStyle = '#c7ffffcc';
    c.lineWidth = 0.9;
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const x = (i / 5 + n * 0.031) % 1 * p.width;
      glint(c, x, y, r * 0.65);
    }
  }
  for (let i = 0; i < 15; i++) {
    const y = r * (i / 7 - 1);
    c.beginPath();
    c.moveTo(0, y * 0.35);
    for (let x = 6; x < p.width; x += 6) {
      c.lineTo(x, y + Math.sin(7 * i + x * 0.78 + n * 2) * (i % 3 ? 1.15 : 2.65));
    }
    c.lineTo(p.width, y);
    c.lineWidth = i % 2 ? 0.8 : 1.2;
    c.strokeStyle = i % 4 ? '#ffffff' : '#5fc6ff';
    c.stroke();
  }
  for (let i = 0; i < 17; i++) {
    const x = (n * 8 + 49 * i) % p.width, y = (i % 2 ? r : -r) * (1 + 0.46 * Math.cos(n + 4 * i));
    glint(c, x, y, 1.7 + i % 4, '#bffaff');
  }
  ellipse(c, '#bbeeff', 4, 0, r * 0.85, r * 2.34, -0.04, 1.5);
  ellipse(c, white, 7, 0, r * 0.72, r * 1.96, -0.05, 1);
  glint(c, 0, 0, r * 2.2);
};

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: () => false },
  portrait: f => ({ tile: f.moveAwakened ? 11 : 10, motif: 'flare', borrowsOutfit: false }),
  awakenedPreview: { x: 0, scale: 0.91 },
  bounds: f => bodyBounds(f, 48, f.currentMove?.id === 'superUp' ? 87 : 64),
  shots: {
    beam, ultraSlash: cutter, groundWave: cutter,
    ultraRay(c, p, frame, still) {
      c.translate(p.x, p.y);
      c.scale(p.facing, 1);
      c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
      const w = p.width / 2;
      glow(c, 0, 0, w * 2.35, '#64e6ff', 0.85);
      polygon(c, '#72dfff', -w * 3.3, -7, w, 0, -w * 3.3, 7, -w, 0);
      for (let i = 0; i < 3; i++) glint(c, -w * (0.67 + i), (i % 2 ? -1 : 1) * 4, 3, '#a5f8ff');
      polygon(c, white, -w, 0, w * 0.5, -2, w, 0, w * 0.5, 2);
      glint(c, w * 0.5, 0, still ? 6 : 7 + 2 * Math.sin(frame * 1.5));
    },
  },
  impacts: {
    lightBurst(c, v, t, still) {
      impactOrigin(c, v, t, still);
      if (v.impact?.strikeAngle !== undefined) {
        const heavy = v.impact.stop >= 8;
        const open = still ? 0.55 : ease(t);
        const d = (heavy ? 50 : 23) * open + 5;
        c.rotate(v.impact.strikeAngle);
        glow(c, 0, 0, d * 1.45, '#50e4ff', 0.56);
        for (const side of [-1, 1]) {
          c.save();
          c.scale(1, side);
          polygon(c, '#185998', -d, -1, -d * 0.32, -4, d * 0.5, -2, d * 1.3, 0, -d, 1);
          polygon(c, white, -d, 0, -d * 0.32, -2.4, d * 1.28, 0);
          for (let i = 0; i < (heavy ? 7 : 4); i++) {
            const x = (i - 2) * d * 0.26, y = d * (i % 2 ? 0.97 : 0.54);
            const w = (1 - t) * (heavy ? 5 : 3);
            polygon(c, i % 2 ? v.color : '#6aeaff', x - w, y - w, x + w * 0.3, y - 2 * w, x + w, y + w, x - w, y);
            polygon(c, white, x - w, y - w, x + w * 0.3, y - 2 * w, x + w, y + w);
          }
          c.restore();
        }
        return;
      }
      const cutter = v.impact?.projectile === 'ultraSlash';
      const r = 7 + (still ? 0.55 : ease(t)) * (cutter ? 47 : 28);
      if (cutter) {
        const slash = (1 - t) * 61;
        polygon(c, '#fff699', -slash, 9, 0, -4, slash, -9, 0, 4);
        polygon(c, white, -slash, 9, 0, -1.5, slash, -9, 0, 1.5);
      }
      disc(c, 0, 0, 7 * (1 - t), '#ffffff');
      for (let i = 0; i < 17; i++) {
        c.rotate(2.4);
        polygon(c, i % 2 ? '#67f0ff' : '#fff68f', r * 0.24, 0, r * (0.33 + (i % 4) * 0.23), 1, r * 0.4, 2);
        if (i % 3 === 0) glint(c, r, 2, 3);
      }
    },
  },
  aura(c, f, clock, still) {
    glow(c, f.x, f.y - 26, 40, '#97eaff', 0.42);
    if (still) return;
    for (let i = 0; i < 6; i++) {
      const u = (clock * 0.024 + i / 6) % 1;
      const x = f.x + Math.cos(i * 4) * 16, y = f.y - u * 51;
      glint(c, x, y, Math.sin(u * Math.PI) * 3, '#d8ffff');
    }
  },
  action(c, f, _target, still) {
    const move = f.currentMove, n = f.stateFrame;
    if (!move?.track) return;
    const stroke = limbStroke(f);
    if (stroke) {
      const { start: [x, y], end: [u, v], heavy, strength } = stroke;
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      c.globalAlpha = strength * (still ? 0.42 : 0.82);
      const depth = heavy ? 27 : 14;
      const light = f.moveAwakened ? '#73f5ff' : '#fff372';
      polygon(c, '#2d75c1', x - depth, y - 6, x + 7, y - 4, u + 5, v, u - depth, v + 2);
      polygon(c, light, x - depth, y - 6, x + 6, y - 3, u + 4, v, u - depth, v);
      polygon(c, white, x - depth, y - 6, x + 5, y - 2, u + 4, v, u - 5, v - 4);
      if (heavy) {
        ellipse(c, '#92f7ff', 4, -3, 46, 5, -0.04, 1.4);
        glint(c, u, v, 9);
      }
      c.restore();
    }
    const first = move.projectiles?.[0];
    if (first?.kind === 'beam' && n < first.frame) {
      const pose = move.track[poseIndex(move.track, n)][1];
      const t = n / first.frame;
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      for (const side of [-1, 1]) {
        const point = side < 0 ? pose.hand : pose.offHand;
        const [x, y] = point;
        const color = side < 0 ? '#71eaff' : '#fff596';
        for (let i = 0; i < 6; i++) {
          const a = turn * i / 6 + (still ? 0 : n * 0.1 * side);
          const d = 16 + 24 * (1 - t);
          const u = x + d * Math.cos(a), v = y + d * Math.sin(a);
          polygon(c, color, x, y, u, v, (u + x) * 0.5 + 1, (v + y) * 0.5 + 1.5);
        }
        glow(c, x, y, 13 + 24 * t, color, 0.75);
      }
      c.restore();
      return;
    }
    if (move.id !== 'burst') return;
    c.save();
    const t = unit(f.stateFrame / 30);
    c.globalAlpha = (1 - t) * (still ? 0.25 : 0.84);
    for (let i = 0; i < 12; i++) {
      const x = f.x + Math.cos(i * 2.4) * 47 * t;
      polygon(c, i % 2 ? '#7eeaff' : '#fff8e9', f.x, f.y, x - 3, f.y - 112, x + 3, f.y - 112);
    }
    c.restore();
  },
  overlay(c, f, still) {
    const m = f.currentMove;
    if (!m?.track) return;
    const n = f.stateFrame, pose = m.track[poseIndex(m.track, n)][1];
    const pending = m.projectiles?.find(s => s.frame > n);
    if (pending?.kind === 'beam') {
      const q = n / pending.frame;
      for (const hand of [pose.hand, pose.offHand]) {
        glow(c, ...hand, 6 + 18 * q, '#56caff', 0.96);
        glint(c, ...hand, 2 + q * 10);
      }
    } else if (pending?.kind === 'ultraSlash' && pending.frame - n <= 8) {
      c.translate(...pose.hand);
      const size = pending.width * (1 - (pending.frame - n) / 10);
      wheel(c, size * 0.42, still ? 0 : n * 0.19);
    } else drawTrace(c, m.track, n, '#a0f4ff', still);
  },
};
