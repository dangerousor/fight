import { getHitboxWorldRect, getProjectileRect } from '../../../engine/combat';
import { ROYAL_RELEASE, SHELL_BREAK } from '../../../engine/finishers';
import { fighterPalette } from '../../../engine/forms';
import { contactLine, poseIndex } from '../../../engine/poses';
import { GROUND_Y, type FighterPose, type FighterRuntime, type PoseTrack, type ProjectileEntity, type VfxEntity } from '../../../engine/types';
import { arc, dark, ease, fragments, glow, ice, impactOrigin, unit, white } from '../../duelSupers';
import { drawTrace, ellipse, glint, polygon } from '../../finisherArt';
import { drawSweep } from './sweep';

type Ink = CanvasRenderingContext2D;
const red = '#ff1c44';

function moon(c: Ink, width: number, height: number, color: string, dark: boolean, cold: boolean) {
  const x = width / 2, y = height / 2;
  glow(c, 0, 0, y * 1.67, color, dark ? 0.74 : 0.52);
  for (const k of [0, 1]) {
    const tail = -x * (1.58 + k * 0.62);
    const h = y * (1.13 + k * 0.17);
    c.beginPath();
    c.moveTo(tail, -h);
    c.bezierCurveTo(x * 1.33, -y * 0.56, x * 1.33, y * 0.56, tail, h);
    c.quadraticCurveTo(x * (0.45 - k * 0.38), 0, tail, -h);
    c.fillStyle = dark ? '#ff295f44' : cold ? '#2375ff59' : '#ffdb5059';
    c.fill();
    c.strokeStyle = k ? color : white;
    c.lineWidth = k ? 1 : 1.6;
    c.stroke();
  }
  for (const [scale, fill, bend] of [[1.06, color, -0.16], [1, '#fffdde', 0.04], [0.91, dark ? '#100817' : color, 0.22]] as const) {
    c.beginPath();
    c.moveTo(-x * scale, -y * scale);
    c.bezierCurveTo(x * 1.58 * scale, -y * 0.62, x * 1.58 * scale, y * 0.62, -x * scale, y * scale);
    c.bezierCurveTo(x * bend, y * 0.43, x * bend, -y * 0.43, -x * scale, -y * scale);
    c.fillStyle = fill;
    c.fill();
  }
  polygon(c, dark ? '#ff395c' : '#ffffe9', -x * 2.1, 0, x * 0.52, -2, x, 0, x * 0.6, 1);
  glint(c, x * 0.83, 0, x * 0.35);
}

function horizontalMoon(c: Ink, r: number, color: string) {
  for (const [edge, fill] of [[0.65, '#b4430c'], [0.57, color], [0.36, '#fffef5']] as const) {
    c.beginPath();
    c.moveTo(-r, -r * 0.22);
    c.quadraticCurveTo(0, r * edge, r, -r * 0.22);
    c.quadraticCurveTo(0, 0, -r, -r * 0.22);
    c.fillStyle = fill;
    c.fill();
  }
}

export function drawGetsuga(c: Ink, p: ProjectileEntity, tick: number, still: boolean) {
  const clock = still ? 0 : tick;
  c.translate(p.x, p.y);
  const r = p.width / 2;
  const color = p.colorPrimary;
  const dark = p.kind === 'blackGetsuga';
  c.scale(p.facing, 1);
  c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
  if (!p.holding) {
    c.save();
    const sweep = dark && !p.knockdown ? (p.knockbackY < 0 ? 1 : -1) : 0;
    const trail = still ? 0.45 : Math.min(1, clock / 4);
    for (let i = 0; i < 11; i++) {
      const u = (i - 5) / 6;
      const y = u * p.height / 2;
      const x = r * (0.69 - 1.35 * u * u);
      const len = (1 - u * u * 0.6) * (42 + (i * 17 + clock * 4) % 37) * trail * (p.knockdown ? 1.62 : 1);
      const tailY = y + sweep * len * 0.19;
      c.globalAlpha = dark ? 0.85 : 0.51;
      polygon(c, dark ? '#1b0719' : color, x, y - 4, x - len, tailY, x - len * 0.24, y + 2, x, y + 4);
      polygon(c, dark ? color : '#ffffd9', x - len, tailY, x, y - 0.85, x, y + 0.9);
    }
    c.restore();
  }
  if (p.kind === 'getsugaCross') {
    glow(c, 0, 0, r * 2.3, '#ff9512', 0.72);
    if (p.holding) {
      const charge = still ? 0.55 : 1 - p.hitCooldown / p.hitIntervalFrames;
      const close = 1 - charge ** 3 * 0.45;
      c.scale(close, close);
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        const d = r * (0.35 + (1 - charge) * (0.75 + (i % 2) * 0.55));
        polygon(c, color, d, -1.5, d + 9, 0, d - 5, 1);
      }
      ellipse(c, '#fff5a8', 0, 0, r, r, 0, 1.1);
    }
    for (const angle of [0, Math.PI / 2]) {
      c.save();
      c.rotate(angle);
      for (const s of [-1, 1]) {
        polygon(c, '#ff9d146e', 0, -r * 0.46, s * r * 1.55, -r * 0.34, s * r, 0, 0, r * 0.38);
        polygon(c, '#fff5b7', s * r * 0.65, 0, s * r * 1.45, -r * 0.34, s * r * 0.95, -r * 0.19);
      }
      horizontalMoon(c, r, color);
      c.restore();
    }
    glint(c, 0, 0, r * (0.65 + 0.08 * Math.sin(clock)));
    c.rotate(Math.PI / 4);
    glint(c, 0, 0, r * 0.38, '#ffdf5c');
  } else {
    moon(c, p.width, p.height, color, dark, p.impact === 'moonFracture');
  }
}

export function drawMoonFracture(c: Ink, v: VfxEntity, t: number, still: boolean): void {
  impactOrigin(c, v, t, still);
  const black = v.impact?.projectile === 'blackGetsuga';
  const heavy = v.scale > 1;
  const shadow = black ? dark : '#123b8b';
  const cut = still ? 1 : ease(v.frame / 6);
  const split = still ? 0.32 : ease((t - 0.13) / 0.87);
  const reach = (heavy ? 76 : 53) * (0.56 + cut * 0.44);
  const gap = split * reach * 0.6;
  const width = (heavy ? 11 : 7) * (1 - split * 0.85);
  glow(c, 0, 0, reach, v.color, 0.69 * (1 - split));
  const floor = GROUND_Y - v.y;
  if (floor < reach) {
    const spread = (heavy ? 43 : 23) * (cut + split * 0.5);
    ellipse(c, v.color, 0, floor, spread, 2 * (1 - t));
    ellipse(c, white, 0, floor, spread * 0.68, 0.75 * (1 - t));
    c.beginPath();
    c.rect(-2 * reach, -2 * reach, 4 * reach, 2 * reach + floor + 1);
    c.clip();
  }
  c.rotate(v.impact?.rising ? -1 : 1);
  for (let side = 0; side < 2; side++) {
    c.rotate(Math.PI);
    const tip = reach + gap * 0.65;
    polygon(c, shadow, gap - 4, -width, tip, 0, gap - 4, width);
    polygon(c, v.color, gap, -width * 0.7, tip + 6, 0, gap, width * 0.67);
    polygon(c, white, gap, -1.5, tip, 0, gap, 1.5);
    if (still) continue;
    for (let i = 0; i < (heavy ? 8 : 4); i++) {
      const x = gap + (0.12 + (i * 11 + side * 3) % 13 / 20) * reach;
      const y = (i % 2 ? -1 : 1) * (6 + split * (10 + i * 3));
      const len = (1 - t) * (10 + i * 2);
      polygon(c, i % 3 ? v.color : white, x - len, y * 0.69, x, y - 2, x + 4, y, x, y + 1);
    }
  }
  if (heavy) {
    const radius = reach * (0.28 + split * 0.52);
    arc(c, v.color, radius, radius * 0.54, split, 2.4 * (1 - t));
    arc(c, white, radius, radius * 0.54, split + Math.PI, 1.5 * (1 - t));
  }
}

export function drawBladeBurst(c: Ink, v: VfxEntity, t: number, still: boolean): void {
  c.translate(Math.round(v.x), Math.round(v.y));
  const cross = v.kind === 'crossRift';
  const dark = v.impact?.projectile === 'blackGetsuga';
  const stop = v.impact?.stop ?? 1;
  const cut = still ? 1 : 1 - (1 - Math.min(1, v.frame / stop)) ** 3;
  const scatter = still ? 0.15 : Math.max(0, v.frame - stop) / (v.duration - stop);
  const r = (27 + stop * 3.55) * (0.55 + 0.45 * cut + scatter * 0.45);
  const width = (cross ? 8 : 13) * (1 - t);
  const deep = dark ? '#120819' : '#dd5110';
  c.globalAlpha = Math.min(1, (1 - t) * 1.45);
  c.scale(v.facing, 1);
  if (cross || dark) {
    glow(c, 0, 0, r * 1.38, v.color, 0.56);
    c.save();
    c.rotate(-0.17);
    arc(c, v.color, r * 1.52, r * 0.87, scatter * 4, 2.5);
    arc(c, white, r * 1.55, r * 0.91, scatter * 4 + 3.14, 1.2);
    c.restore();
  }
  if (v.y + r >= GROUND_Y) {
    ellipse(c, v.color, 0, GROUND_Y - v.y, r, 3 * (1 - t));
    ellipse(c, '#fff5cc', 0, GROUND_Y - v.y, r * 0.76, 1);
  }
  if (dark && v.scale > 1) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * r * 0.26;
      const y = -r * (0.65 + (i * 7 % 9) * 0.086);
      const tip = x * 1.17 + r * 0.41;
      polygon(c, deep, x * 0.65 - 9, 15, x, y * 0.41, tip, y, x + 6, y * 0.22, x * 0.65 + 6, 18);
      polygon(c, v.color, x, y * 0.41, tip, y, x + 5, y * 0.32, x - 1, y * 0.41, x * 0.68, 10);
    }
  }
  if (!cross) c.rotate(v.impact?.rising ? -1 : 1);
  for (let i = 0; i < (cross ? 4 : 2); i++) {
    c.rotate(cross ? Math.PI / 2 : Math.PI);
    const gap = r * scatter;
    polygon(c, deep, gap, -width, r * 1.35, 0, gap, width);
    polygon(c, v.color, gap, -width * 0.73, r * 1.28, 0, gap, width * 0.7);
    polygon(c, dark ? '#0e0817' : '#fff7b7', gap, -width * 0.41, r, 0, gap, width * 0.53);
    polygon(c, '#fffef1', gap, -1.7, r * 1.45, 0, gap, 1.5);
    for (let j = 0; j < 6; j++) {
      const x = r * (0.13 + ((j * 13 + i * 3) % 17) * 0.049 + scatter * 0.6);
      const y = (j % 2 ? 1 : -1) * (7 + j * 1.2 + (cut + scatter * 3) * (3 + j));
      polygon(c, j % 3 ? v.color : deep, x - 17, y * 0.6, x, y - 2, x + 7, y + 1, x, y + 2);
    }
  }
}

function drawSplit(c: Ink, track: PoseTrack, frame: number, color: string, still: boolean): void {
  if (frame < 4 || frame >= 24) return;
  const t = (frame - 4) / 20;
  const pose = track[poseIndex(track, frame)][1];
  const spread = still ? 1 : 1 - (1 - t) ** 4;
  c.globalAlpha = 1 - t;
  if (pose.edge && pose.shortEdge) {
    for (const [x, y] of [pose.edge, pose.shortEdge]) glint(c, x, y, 10 * (1 - t));
    for (const dir of [-1, 1]) {
      const x = dir * (20 + 39 * spread);
      polygon(c, color, 0, -22, x, -68, x * 0.52, -35, -x, -7);
      polygon(c, '#fff5cd', -x, -7, x, -68, x * 0.34, -44);
    }
  }
}

function windUpBlade(c: Ink, f: FighterRuntime, track: PoseTrack, color: string, still: boolean) {
  const move = f.currentMove;
  if (!move) return;
  const frame = f.stateFrame;
  const shot = move.projectiles?.find((p) => p.frame > frame);
  const charging = move.id === 'specialMotion' && !f.moveAwakened && frame < move.hitboxes[0].startFrame;
  if (!shot && !charging) return;
  const pose = track[poseIndex(track, frame)][1];
  if (!pose.edge) return;
  const dark = shot?.kind === 'blackGetsuga';
  const heavy = dark && shot.knockdown;
  const until = (shot?.frame ?? move.hitboxes[0].startFrame) - frame;
  const buildup = 1 - (until - 1) / (heavy ? 29 : dark ? 14 : 16);
  if (buildup <= 0 && shot?.kind !== 'getsugaCross') return;
  const ink = dark ? '#ff2344' : shot?.impact === 'moonFracture' ? shot.colorPrimary : color;
  if (shot?.kind === 'getsugaCross') {
    const held = track.find(([, , part]) => part === 'shortEdge');
    if (held && frame >= held[0]) {
      c.save();
      c.translate(shot.offsetX + shot.vx, shot.offsetY + shot.vy);
      const t = (frame - held[0]) / (shot.frame - held[0]);
      glow(c, 0, 0, 18 + 23 * t, '#ff9625', 0.66);
      for (const s of [-1, 1]) {
        const length = shot.width * (0.6 + 0.48 * t);
        polygon(c, '#ffba3e99', 0, -4, s * length, -6, s * length * 0.53, 2, 0, 5);
        polygon(c, white, 0, -1, s * length, -6, 0, 1);
      }
      horizontalMoon(c, shot.width / 2, ink);
      glint(c, 0, 0, 4 + 11 * t);
      if (!still) glint(c, shot.width * (t - 0.5), -2, 4);
      c.restore();
    }
  }
  if (buildup <= 0) return;
  const [a, b] = contactLine(pose, 'edge');
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  c.globalAlpha = Math.min(0.95, buildup * 1.8);
  const w = 4 + buildup * (heavy ? 14 : 6);
  glow(c, len * 0.62, 0, 2.5 * w, ink, 0.56);
  polygon(c, ink, 0, -3, len * 0.65, -w, len + w, 0, len * 0.65, w, 0, 3);
  polygon(c, dark ? '#110822' : '#fffce0', 1, -2, len * 0.6, 2 - w, len + w - 2, 0, len * 0.6, w - 2, 1, 2);
  if (dark && !still) {
    for (let i = 0; i < (heavy ? 16 : 7); i++) {
      const phase = (i * 7 + frame) % 15 / 15;
      const x = (i * 13 % 41) + 8;
      const y = (i % 2 ? 1 : -1) * (1 - phase) * (heavy ? 45 : 24);
      polygon(c, i % 3 ? ink : '#ffefdb', x + 15, y, x, y * 0.55, x + 5, y * 0.57 + 1.6);
    }
  }
  glint(c, len + 2, 0, (heavy ? 15 : 7) * buildup);
  c.restore();
}

export function drawBladeAction(c: Ink, f: FighterRuntime, still: boolean): void {
  if (!f.currentMove?.track) return;
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);
  const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened);
  if (f.currentMove.id === 'burst') drawSplit(c, f.currentMove.track, f.stateFrame, p.auraPrimary, still);
  else if (f.currentMove.track.some(([, pose]) => pose.sweep)) drawSweep(c, f, still);
  else {
    const shot = f.currentMove.projectiles?.[0];
    windUpBlade(c, f, f.currentMove.track, p.auraPrimary, still);
    drawTrace(c, f.currentMove.track, f.stateFrame, shot?.colorPrimary ?? p.auraPrimary, still, shot?.kind === 'blackGetsuga');
  }
  c.restore();
}

function drawTensa(c: Ink, f: FighterRuntime, pose: FighterPose, still: boolean) {
  if (!f.target || !f.currentMove) return;
  const frame = f.stateFrame;
  const split = frame - SHELL_BREAK;
  if (split >= 0 && split < 16 && pose.edge) {
    c.save();
    c.translate(f.x + f.facing * pose.hand[0], f.y + pose.hand[1]);
    c.globalAlpha = 1 - split / 16;
    if (!still) fragments(c, '#c9efff', split / 16, 51);
    glint(c, 0, -19, 24 - split);
    c.restore();
  }
  for (const hit of f.currentMove.hitboxes) {
    const age = frame - hit.startFrame;
    if (age < -12 || age > 21) continue;
    const rect = getHitboxWorldRect(f, hit);
    const x = rect.x + rect.w / 2, y = rect.y + rect.h;
    const w = rect.w / 2, h = rect.h;
    c.save();
    c.translate(x, y);
    c.scale(f.facing, 1);
    const fade = 1 - unit((age - 5) / 17);
    c.globalAlpha = fade;
    ellipse(c, ice, 0, 0, w, 4, 0, 1.6);
    if (age < 0) {
      const from = (f.x - x) * f.facing;
      const to = from * (1 - ease((age + 12) / 12));
      polygon(c, ice, from, 0, to, -3, to + 4, 0, to, 1);
      glint(c, to, -2, 7);
    } else if (!hit.knockdown) {
      glow(c, 0, -h * 0.5, h * 0.65, ice, 0.7);
      for (const [bend, color] of [[1, '#2385cb'], [0.88, white], [0.54, '#77eaff']] as const) {
        c.beginPath();
        c.moveTo(-w, 0);
        c.bezierCurveTo(w * 1.8 * bend, -h * 0.15, w * bend, -h * 0.66, w * 0.24, -h);
        c.bezierCurveTo(w * 0.21, -h * 0.64, -w * 0.27, -h * 0.33, -w, 0);
        c.fillStyle = color;
        c.fill();
      }
      if (!still) fragments(c, ice, age / 22, w * 1.43);
    } else {
      const color = '#1798ff';
      glow(c, 0, -h * 0.45, h * 0.68, color, 0.74);
      const expansion = still ? 0.5 : ease(age / 17);
      for (const s of [-1, 1]) {
        const x = s * w * (1 + 1.48 * expansion);
        polygon(c, '#68c9ff80', s * w * 0.13, -h, x, -h * 0.18, s * w, -h * 0.46, x * 1.46, 0, 0, -h * 0.64);
        polygon(c, ice, s * w * 0.27, -h * 0.82, x * 0.98, -h * 0.21, x * 0.63, -h * 0.39);
      }
      for (let i = -3; i <= 3; i++) {
        const dx = w * i / 3;
        const top = -h * (1 - Math.abs(i) * 0.09);
        polygon(c, i % 2 ? color : white, dx - 9 * fade, 0, dx * 0.75, top, dx + 9 * fade, 0);
      }
      polygon(c, dark, -w * 0.53 * fade, 0, 0, -h, w * 0.53 * fade, 0);
      polygon(c, white, -3, 0, 0, -h, 3, 0);
      for (let i = 0; i < 3; i++) {
        const rise = (i / 3 + (still ? 0 : age * 0.06)) % 1;
        ellipse(c, i === 1 ? ice : white, 0, -h * rise, w * (1.4 - rise), 5, -0.16, 1.6);
      }
      if (!still) fragments(c, color, age / 22, w * 1.6);
    }
    c.restore();
  }
}

export function drawRoyalCharge(c: Ink, pose: FighterPose, frame: number, still: boolean) {
  if (!pose.edge || frame >= ROYAL_RELEASE) return;
  c.save();
  const t = unit((frame - 10) / 32);
  const r = (3 + 12 * t) * (1 - 0.6 * unit((frame - 44) / 9));
  const phase = still ? 0 : frame * 0.19;
  const [x, y] = pose.edge;
  polygon(c, red, ...pose.hand, x - 4, y + 7, x, y, x + 4, y - 6);
  c.translate(x * 0.8 + pose.hand[0] * 0.2, y * 0.8 + pose.hand[1] * 0.2);
  glow(c, 0, 0, r * 4.2, red, 0.93);
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate(i * 2.39 + phase * 0.42);
    arc(c, i % 2 ? red : white, r * (1.6 + i * 0.3), r * 0.72, phase * 2, 1.2);
    c.restore();
  }
  if (!still) {
    for (let i = 0; i < 28; i++) {
      const u = (i * 7 + frame) % 23 / 23;
      const a = i * 2.4 + u * 0.55;
      const d = r + 49 * (1 - u);
      const px = d * Math.cos(a), py = d * Math.sin(a);
      polygon(c, i % 4 ? red : white, px, py, px * 0.65, py * 0.54, px * 0.68 + 1.5, py * 0.6);
    }
  }
  ellipse(c, red, 0, 0, r * 1.15, r * 1.15);
  ellipse(c, white, 0, 0, r, r);
  ellipse(c, dark, 0, 0, r * 0.91, r * 0.91);
  glint(c, 0, 0, r * 0.64);
  polygon(c, white, -r * 3.6, 0, 0, -0.64, r * 3.6, 0, 0, 0.64);
  c.restore();
}

export function drawRoyalWave(c: Ink, p: ProjectileEntity, _frame: number, still: boolean) {
  const r = p.height / 2;
  const clock = still ? 0 : p.maxLife - p.life;
  const length = p.holding ? 168 : Math.min(195, p.width + clock * 12);
  const rect = getProjectileRect(p);
  c.translate(rect.x + rect.w / 2, rect.y + r);
  c.scale(p.facing, 1);
  c.translate(p.width / 2, 0);
  if (p.holding) c.globalAlpha = still ? 0.48 : 0.27 + 0.55 * p.hitCooldown / p.hitIntervalFrames;
  glow(c, -19, 0, r * 1.6, red, 0.87);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    c.beginPath();
    c.moveTo(-6, 0);
    c.quadraticCurveTo(-20, r * 0.97, -length * 0.92, r * 1.12);
    c.quadraticCurveTo(-length * 0.4, r * 0.41, -6, 0);
    c.fillStyle = '#ed093c70';
    c.fill();
    c.strokeStyle = red;
    c.lineWidth = 1.6;
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < 17; i++) {
    const y = (i - 8) * r * 0.084;
    const tip = -length * (0.48 + ((i * 17 + clock * 4) % 43) / 86);
    polygon(c, i % 3 ? dark : red, 0, 0, tip, y, tip * 0.45, y * 0.3, -4, y * 0.69);
  }
  polygon(c, red, 0, -19, -length, -3, -length, 3, 0, 19);
  polygon(c, dark, 0, -13, -length, 0, 0, 14);
  polygon(c, white, 0, -2.6, -length, 0, 0, 2.6);
  for (let i = 1; i <= 4; i++) {
    ellipse(c, i % 2 ? red : white, -length * i / 6, 0, 6, 20 + Math.sin(clock * 0.34 + i) * 6, -0.14, 1);
  }
  for (const [scale, color] of [[1.04, red], [1, white], [0.96, red], [0.86, dark]] as const) {
    c.save();
    c.scale(scale, scale);
    c.beginPath();
    c.moveTo(-p.width, -r);
    c.bezierCurveTo(7, -r * 0.92, 35, -4, -p.width * 0.73, r);
    c.bezierCurveTo(-17, 9, -21, -r * 0.63, -p.width, -r);
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    const j = 4 * Math.sin(clock * 0.41);
    polygon(c, red, -1, 0, -34, 14, -28, 14, -48, 39 + j, -23, 13, -29, 13);
    c.restore();
  }
  glint(c, -2, 0, 15);
}

export function drawBladeSuper(c: Ink, f: FighterRuntime, still: boolean) {
  const move = f.currentMove;
  if (!move?.track) return;
  const frame = f.stateFrame;
  const pose = move.track[poseIndex(move.track, frame)][1];
  if (move.ultimate === 'tensa') drawTensa(c, f, pose, still);
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);
  if (move.ultimate === 'royalGetsuga') {
    drawTrace(c, move.track, frame, red, still, true);
    if (pose.finisher === 'horn' && !still) {
      const spread = 20 + 37 * ease((frame - 10) / 23);
      ellipse(c, red, 0, 0, spread, 4, 0, 1.2);
      for (let i = 0; i < 21; i++) {
        const t = ((i * 7 + frame) % 35) / 35;
        const x = Math.sin(i * 2.4) * (spread + t * 17);
        const y = -t * 98;
        polygon(c, i % 4 ? red : white, x, y, x + 3, y - 6, x + 1.5, y - 1);
      }
    }
  } else if (move.ultimate === 'tensa') {
    drawTrace(c, move.track, frame, ice, still);
  }
  c.restore();
}

function skyRift(c: Ink, t: number, still: boolean) {
  const open = ease(t * 3);
  c.rotate(-0.64);
  glow(c, 0, 0, 146 * open, red, 0.89);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const h = Math.sin(i * 2.41) * 87 * open;
    const w = 10 + i % 7 * 4;
    const tip = side * (65 + 229 * ((i * 0.41 + t * 0.53) % 1));
    polygon(c, i % 5 ? red : white, -side * 49, h * 0.19, tip * 0.53, h - w * open, tip, h, tip * 0.39, h + w * open);
    polygon(c, dark, -side * 49, h * 0.18, tip * 0.53, h - w * open + 4, tip * 0.95, h, tip * 0.39, h + w * open - 3);
  }
  for (const [w, color] of [[47, red], [39, dark], [10, red], [3, white]] as const) {
    polygon(c, color, -365, 0, 0, -w * open, 365, 0, 0, w * open);
  }
  if (!still) fragments(c, red, t, 147);
}

export function drawRoyalImpact(c: Ink, v: VfxEntity, t: number, still: boolean) {
  impactOrigin(c, v, t, still);
  if (v.kind === 'royalCut') {
    c.rotate(-0.64);
    const width = (still ? 4 : 12) * (1 - t);
    polygon(c, red, -213, 0, 0, -width, 213, 0, 0, width);
    polygon(c, white, -208, 0, 0, -width * 0.38, 208, 0, 0, width * 0.38);
  } else if (v.kind === 'skyRift') {
    skyRift(c, still ? 0.33 : t, still);
  }
}
