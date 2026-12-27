import type { FighterPose, ShurikenKind } from '../engine/types';

type Ink = CanvasRenderingContext2D;
const turn = Math.PI * 2;

function disc(c: Ink, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fill();
}

function halo(c: Ink, r: number, color: string) {
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, `${color}00`);
  disc(c, 0, 0, r, gradient);
}

export function drawSmoke(c: Ink, age: number, still: boolean) {
  if (age < 0 || age > 5) return;
  const t = age / 6;
  c.save();
  c.globalAlpha *= 1 - t;
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const spread = still ? 1 : 0.75 + t * 0.65;
    const x = Math.cos(a) * (i % 3 === 1 ? 8 : 14) * spread;
    const y = -21 + Math.sin(a) * 17 * spread;
    const r = (9 + i % 4) * (1 - 0.58 * t);
    disc(c, x, y, r, '#697184');
    disc(c, x, y - 0.8, r - 0.9, '#c7c9d4');
    disc(c, x - 1, y - 2, r * 0.76, '#fffef5');
  }
  c.restore();
}

export function drawChakraCloak(c: Ink, clock: number, transforming: boolean, color: string) {
  c.save();
  c.translate(0, -25);
  c.globalAlpha = transforming ? 0.94 : 0.58;
  halo(c, transforming ? 39 : 32, color);
  const count = transforming ? 9 : 5;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1) - 0.5;
    const curl = Math.sin(clock * 0.28 + i * 2);
    const len = (transforming ? 48 - 24 * Math.abs(u) : 32) + 4 * curl;
    c.save();
    c.translate(u * 19, 11);
    c.rotate(u * (transforming ? 2.98 : 1.2));
    for (let j = 0; j < 2; j++) {
      const h = len * (j ? 0.82 : 1);
      const w = j ? 3 : 6;
      c.beginPath();
      c.moveTo(-w, 0);
      c.bezierCurveTo(-w * 2, -h * 0.45, w + curl * 11, -h * 0.64, curl * 6, -h);
      c.bezierCurveTo(w * 2 + curl * 9, -h * 0.72, 0, -h * 0.26, w, 0);
      c.fillStyle = j ? '#fff8a1' : color;
      c.fill();
    }
    c.restore();
  }
  if (clock) {
    for (let i = 0; i < 10; i++) {
      const age = ((i * 19 + clock) % 32) / 32;
      const x = (i % 2 ? 1 : -1) * (18 + 6 * Math.cos(i + age * turn));
      c.globalAlpha = 0.9 * Math.sin(Math.PI * age);
      c.fillStyle = i % 3 ? '#fff6a1' : color;
      c.fillRect(Math.round(x), Math.round(19 - 55 * age), 1.4, 3);
    }
  }
  c.restore();
}

function spiralCore(c: Ink, kind: 'rasengan' | ShurikenKind, r: number, frame: number) {
  const lava = kind === 'lavaShuriken', beast = kind === 'beastShuriken';
  const rim = lava ? '#ff641d' : beast ? '#b988ff' : '#43caff';
  halo(c, r * 1.9, rim);
  const fill = c.createRadialGradient(-0.2 * r, -0.2 * r, 0, 0, 0, r);
  fill.addColorStop(0, beast ? '#522056' : lava ? '#fff199' : '#ffffff');
  fill.addColorStop(0.52, beast ? '#1a0f2a' : lava ? '#ff8b0a' : '#61eaff');
  fill.addColorStop(0.91, beast ? '#070615' : lava ? '#8b1815' : '#1b79dd');
  fill.addColorStop(1, rim);
  disc(c, 0, 0, r, fill);
  c.save();
  c.clip();
  for (let i = 0; i < 12; i++) {
    c.rotate(2.4);
    const phase = frame * 0.38 + i * 2.13;
    const d = Math.cos(phase) * r;
    c.strokeStyle = lava ? (i % 2 ? '#ffe85d' : '#96230f') : beast ? '#8b3aa9' : '#eaffff';
    c.lineWidth = Math.max(0.45, r * (i % 3 === 0 ? 0.11 : 0.055));
    c.beginPath();
    if (lava) {
      c.moveTo(-r, d);
      c.lineTo(-r * 0.2, d * 0.44);
      c.lineTo(r * 0.45, d * 0.7);
      c.lineTo(r, -d * 0.2);
    } else {
      c.ellipse(0, 0, r, Math.max(0.1, Math.abs(d)), phase, phase, phase + Math.PI * 0.92);
    }
    c.stroke();
  }
  c.restore();
  if (beast) {
    disc(c, 0, 0, r * 0.72, '#100a1b');
    disc(c, -r * 0.3, -r * 0.33, r * 0.18, '#754267');
  }
  for (let i = 0; i < 8; i++) {
    const angle = frame * 0.31 + turn * i / 8;
    const spread = r * (1.05 + (i % 3) * 0.13);
    disc(c, Math.cos(angle) * spread, Math.sin(angle) * spread, 0.45 + (i % 2) * 0.38,
      beast ? (i % 2 ? '#ff568d' : '#64b8ff') : '#fffce4');
  }
}

export function drawShuriken(c: Ink, kind: ShurikenKind, rx: number, ry: number, frame: number) {
  c.save();
  c.scale(1, ry / rx);
  c.rotate(frame * 0.34);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    for (let j = 0; j < 2; j++) {
      const r = rx * (j ? 0.96 : 1);
      const w = r * (j ? 0.15 : 0.25);
      c.fillStyle = j ? '#fdffff' : '#a5edff';
      c.beginPath();
      c.moveTo(0, -w);
      c.quadraticCurveTo(r * 0.55, -w * 1.45, r, -w * 0.36);
      c.quadraticCurveTo(r * 0.56, -w * 0.28, 0, w * 1.35);
      c.fill();
    }
    c.strokeStyle = '#e0fdff';
    c.lineWidth = 0.95;
    c.beginPath();
    c.arc(0, 0, rx * 0.92, 0.12, 0.76);
    c.stroke();
  }
  c.restore();
  spiralCore(c, kind, rx * 0.4, frame);
}

export function drawHeldChakra(c: Ink, pose: FighterPose, frame: number, still: boolean) {
  if (!pose.chakra) return;
  const { kind, center, radius } = pose.chakra;
  const clock = still ? 0 : frame;
  c.save();
  c.translate(...center);
  if (kind === 'beastShuriken' && frame < 9) {
    const remaining = (9 - frame) / 6;
    disc(c, (-5 - center[0]) * remaining, (-55 - center[1]) * remaining, 3.5, '#130b21');
  }
  if (kind === 'rasengan') {
    spiralCore(c, kind, radius, clock);
    for (let i = 0; i < 3; i++) {
      const a = clock * 0.33 + i * turn / 3;
      c.beginPath();
      c.ellipse(0, 0, radius * 1.52, radius * 1.08, a, a, a + 2.1);
      c.strokeStyle = '#a1f8ff';
      c.lineWidth = 0.85;
      c.stroke();
    }
  } else if (radius <= 10) {
    spiralCore(c, kind, radius, clock);
  } else {
    drawShuriken(c, kind, radius, radius * 0.58, clock);
  }
  c.restore();
}

export function drawVortex(c: Ink, color: string, t: number, big: boolean, still: boolean) {
  const size = big ? 44 : 21;
  const r = size * (still ? 0.78 : 0.4 + 0.6 * Math.sqrt(t));
  c.globalAlpha = 1 - t;
  halo(c, r * 1.4, color);
  for (let i = 0; i < (big ? 14 : 7); i++) {
    const a = i * 2.39 + (still ? 0 : t * 7);
    c.beginPath();
    c.ellipse(0, 0, r, r * (0.16 + (i % 4) * 0.23), a, a, a + 2.6);
    c.lineWidth = i % 3 === 0 ? 2.2 : 1;
    c.strokeStyle = i % 2 ? '#f6ffff' : color;
    c.stroke();
  }
  disc(c, 0, 0, Math.max(0, (0.5 - t) * r), '#fff');
}
