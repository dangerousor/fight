import type { FighterPose, ProjectileEntity, ShurikenKind, VfxEntity } from '../../../engine/types';
import { arc, disc, halo, turn } from '../../duelSupers';

type Ink = CanvasRenderingContext2D;

export function drawShurikenShot(c: Ink, p: ProjectileEntity, tick: number, still: boolean) {
  const frame = still ? 0 : tick;
  c.translate(p.x, p.y);
  if (p.kind === 'windShuriken' || p.kind === 'lavaShuriken' || p.kind === 'beastShuriken') {
    c.scale(p.facing, 1);
    if (p.holding) drawWindField(c, p, frame, still);
    else drawShuriken(c, p.kind, p.width / 2, p.height / 2, frame, true);
  } else {
    throw new Error(`意外的风刃类型：${p.kind}`);
  }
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

function windRibbon(c: Ink, rx: number, ry: number, angle: number, width: number, color: string) {
  c.save();
  c.scale(rx, ry);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-0.84, -0.55);
  c.bezierCurveTo(-0.3, -1.22, 0.76, -1.14, 1, -0.06);
  c.bezierCurveTo(0.66, -0.85 + width, 0.08, -1.33 + width, -0.84, -0.55);
  c.fillStyle = color;
  c.fill();
  c.restore();
}

function slipstream(c: Ink, rx: number, ry: number, frame: number, color: string) {
  c.save();
  c.globalAlpha *= 0.68;
  for (let i = 0; i < 5; i++) {
    const y = ry * (i - 2) * 0.5;
    const length = rx * (2.1 + ((i * 7 + frame) % 13) / 7);
    const curl = Math.sin(frame * 0.39 + i * 2) * ry;
    c.fillStyle = i % 2 ? '#efffff' : color;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(-rx, y - curl, -rx, y + curl, -length, y);
    c.quadraticCurveTo(-rx, y + 0.55 * curl, 0, y - 3);
    c.fill();
  }
  c.restore();
}

export function windBlades(c: Ink, rx: number, ry: number, frame: number, rim: string) {
  c.save();
  c.scale(1, ry / rx);
  c.rotate(frame * 0.25);
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    for (let j = 0; j < 2; j++) {
      const r = rx * (j ? 0.96 : 1);
      const w = r * (j ? 0.18 : 0.29);
      c.fillStyle = j ? '#fdffff' : rim;
      c.beginPath();
      c.moveTo(0, -w);
      c.quadraticCurveTo(r * 0.55, -w * 1.55, r, -w * 0.36);
      c.quadraticCurveTo(r * 0.56, -w * 0.28, 0, w * 1.35);
      c.fill();
    }
    c.strokeStyle = rim;
    c.lineWidth = 0.95;
    c.beginPath();
    c.arc(0, 0, rx * 0.92, 0.12, 0.76);
    c.stroke();
  }
  c.restore();
}

export function drawShuriken(c: Ink, kind: ShurikenKind, rx: number, ry: number, frame: number, flying = false) {
  const rim = kind === 'lavaShuriken' ? '#ffa334' : kind === 'beastShuriken' ? '#c693ff' : '#71e8ff';
  if (flying) slipstream(c, rx, ry, frame, rim);
  c.save();
  c.globalAlpha *= 0.55;
  halo(c, rx * 1.95, rim);
  for (let i = 0; i < 3; i++) {
    const a = frame * 0.21 + turn * i / 3;
    windRibbon(c, rx * 1.62, ry * 1.49, a, 0.14, rim);
    windRibbon(c, rx * 1.67, ry * 1.52, a + 0.1, 0.056, '#ffffff');
  }
  c.restore();
  windBlades(c, rx, ry, frame, rim);
  spiralCore(c, kind, rx * 0.4, frame);
}

export function drawWindField(c: Ink, shot: ProjectileEntity, frame: number, still: boolean) {
  const lava = shot.kind === 'lavaShuriken', beast = shot.kind === 'beastShuriken';
  const pulse = still ? 0.5 : 1 - shot.hitCooldown / shot.hitIntervalFrames;
  const collapse = shot.hitsRemaining === 1 ? pulse ** 3 : 0;
  const r = shot.width * 0.5 * (1 + 0.12 * Math.sin(Math.PI * pulse) - 0.44 * collapse);
  const rim = shot.colorPrimary;
  const light = lava ? '#ffeb76' : beast ? '#ffadf2' : '#e9ffff';
  c.save();
  c.globalAlpha = 0.48;
  halo(c, r * 2.36, rim);
  if (beast) disc(c, 0, 0, r * (0.45 + collapse * 0.48), '#0e0624');
  for (let i = 0; i < 4; i++) {
    const a = i * turn / 4 - frame * 0.14;
    windRibbon(c, r * 1.84, r * 1.56, a, 0.16, rim);
    arc(c, light, r * 1.62, r * 1.38, a + 0.19, 1);
  }
  c.restore();
  // Leave a clear centre between the outer wall and the low, tilted cuts.
  for (let i = 0; i < 3; i++) {
    const a = i * turn / 3 + frame * 0.23;
    windRibbon(c, r, r, a, 0.18, rim);
    windRibbon(c, r, r, a + 0.06, 0.06, light);
    c.save();
    c.rotate(beast ? -0.2 : i * 0.44 - 0.55);
    c.translate(0, (i - 1) * r * 0.35);
    windRibbon(c, r * 1.26, r * 0.36, a * -2, 0.21, light);
    c.restore();
  }
  for (let i = 0; i < 14; i++) {
    const a = frame * 0.17 + i * 2.4;
    const d = r * (0.9 + (i % 4) * 0.15);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (lava) {
      c.fillStyle = i % 2 ? '#581020' : '#ffbc46';
      c.fillRect(x, y, 2 + i % 3, 3);
    } else {
      disc(c, x, y, beast ? 1.6 : 0.85, beast && i % 2 ? '#76baff' : light);
    }
  }
}

export function drawHeldChakra(c: Ink, pose: FighterPose, frame: number, still: boolean, rushing = false) {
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
    if (rushing) slipstream(c, radius * 1.55, radius * 1.24, clock, '#59bcff');
    c.save();
    c.globalAlpha *= 0.72;
    for (let i = 0; i < 3; i++) {
      const a = i * turn / 3 - clock * 0.23;
      windRibbon(c, radius * 2.05, radius * 1.6, a, 0.19, '#38aeff');
      windRibbon(c, radius * 2.12, radius * 1.56, a + 0.14, 0.08, '#eaffff');
    }
    c.restore();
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
    for (let i = 0; i < 3; i++) {
      windRibbon(c, radius * 1.38, radius * 0.72, clock * -0.19 + i * turn / 3, 0.07, '#ecffff');
    }
    drawShuriken(c, kind, radius, radius * 0.58, clock);
  }
  c.restore();
}

export function drawVortex(c: Ink, v: VfxEntity, t: number, still: boolean) {
  c.translate(Math.round(v.x), Math.round(v.y));
  const big = v.kind === 'windVortex';
  const lava = v.impact?.projectile === 'lavaShuriken', beast = v.impact?.projectile === 'beastShuriken';
  const light = lava ? '#fff598' : beast ? '#ffd4ff' : '#eeffff';
  const age = still ? 0.45 : t;
  const size = big ? (beast ? 71 : 65) : 29;
  const r = size * (0.3 + 0.7 * (1 - (1 - age) ** 4) + age * 0.18);
  c.globalAlpha = 1 - t;
  c.scale(v.facing, 1);
  if (v.kind === 'windCut') {
    if (v.impact?.strikeAngle !== undefined) {
      const heavy = v.impact.stop >= 7;
      const color = v.burstActive ? '#ffc934' : '#65ebff';
      c.rotate(v.impact.strikeAngle);
      c.globalAlpha *= still ? 0.48 : 1;
      for (let i = 0; i < 3; i++) {
        const angle = i * turn / 3 + age * 3.2;
        const span = r * (heavy ? 1.52 : 0.78);
        windRibbon(c, span, span * 0.52, angle, 0.29, color);
        windRibbon(c, span, span * 0.53, angle + 0.12, 0.11, light);
      }
      return;
    }
    c.rotate(-0.52 + age * 0.97);
    c.translate(0, -6);
    for (let i = -1; i <= 1; i++) {
      windRibbon(c, r * 1.55, r * 0.33, 1.85, 0.42, i ? v.color : '#fff');
      c.translate(0, 6);
    }
    return;
  }
  if (!big) {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(r * (age * 1.25 - 0.32 + i * 0.23), 0);
      c.rotate(-0.13);
      windRibbon(c, r * 0.46, r * (0.68 + i * 0.15), i * 1.57 + age * 5, 0.27, i % 2 ? v.color : light);
      c.restore();
    }
    halo(c, r, v.color);
    return;
  }

  halo(c, r * 1.42, v.color);
  if (beast) {
    disc(c, 0, 0, r * 0.82, light);
    disc(c, 0, 0, r * 0.78, '#130925');
    c.rotate(-0.16);
    for (let i = 0; i < 3; i++) {
      const a = i * turn / 3 + age * 3;
      windRibbon(c, r * 1.62, r * 0.34, a, 0.25, light);
      windRibbon(c, r * 1.7, r * 0.38, a + 0.14, 0.13, v.color);
    }
    c.fillStyle = '#ffdcfb';
    c.fillRect(-r * 1.6, -1, r * 3.2, 2);
  } else if (lava) {
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * r / 7;
      const y = -r * (0.55 + (i * 13 % 7) / 7);
      c.fillStyle = i % 2 ? v.color : '#a32b12';
      c.beginPath();
      c.moveTo(x * 0.55 - 11, 20);
      c.lineTo(x * 1.27, y);
      c.lineTo(x * 0.6 + 10, 20);
      c.fill();
      disc(c, x, y * 0.7, 3 + i % 4, light);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const a = i * turn / 4 + age * 4.8;
      windRibbon(c, r, r, a, 0.47, v.color);
      windRibbon(c, r, r, a + 0.07, 0.18, light);
      windRibbon(c, r * 0.74, r * 0.74, a + 0.54, 0.15, light);
    }
  }
  for (let i = 0; i < 22; i++) {
    c.save();
    c.rotate(i * 2.4 + age * 0.8);
    const d = r * (0.39 + age * 0.68 + (i % 5) / 11);
    const w = lava ? 3.5 : 1.7;
    c.fillStyle = i % 3 ? light : v.color;
    c.beginPath();
    c.moveTo(d - r * 0.36, 0);
    c.lineTo(d, -w);
    c.lineTo(d + (lava ? 5 : r * 0.46), 0);
    c.lineTo(d, w);
    c.fill();
    if (lava) {
      c.fillStyle = '#720f28';
      c.fillRect(d, -2, 3, 4);
    }
    c.restore();
  }
  disc(c, 0, 0, r * Math.max(0, 0.65 - age * 1.6), '#fffceb');
}
