import type { FighterPose, Joint, MoveDef, VfxEntity } from '../../../engine/types';
import { poseIndex } from '../../../engine/poses';
import { between } from '../../duelArt';
import { ease, glow, impactOrigin, turn, unit, white } from '../../duelSupers';
import { bladeSamples, ellipse, glint, polygon } from '../../finisherArt';
import { FALL_CUT } from './frames';

type Ink = CanvasRenderingContext2D;
const foam = ['#071b4c', '#0963c6', '#24d4ee', '#eefeff'];
const flame = ['#551127', '#eb330a', '#ff8f14', '#fff686'];

function stroke(c: Ink, points: Joint[], width: number, color: string) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function spray(c: Ink, x: number, y: number, angle: number, sun: boolean, size: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  if (sun) {
    polygon(c, '#9e1709', 3, 2, -9, 0, -15, -6, -10, -5, -21, -12, -6, -9, -2, -5, 5, -5);
    polygon(c, '#ff530e', 3, 1, -11, -2, -6, -3, -18, -11, -7, -8, 4, -3);
    polygon(c, '#fff568', 2, 0, -7, -6, -1, -4, -2, -7, 5, -2);
  } else {
    polygon(c, '#00357b', 2, 2, -11, 0, -18, -6, -11, -5, -14, -10, -5, -9, 1, -5);
    polygon(c, '#72e8ff', 2, 1, -11, -1, -16, -5, -7, -4, -12, -9, -4, -7);
    for (let j = 0; j < 5; j++) ellipse(c, white, -j * 2, -4 - 3 * Math.sin(j), 2.4, 1.8);
    ellipse(c, '#b5fcff', -12, -12, 2.1, 1.3, 0.55);
  }
  c.restore();
}

// Use the normal of the blade path for both sides of the taper. The bright leading edge
// stays on the blade; the uneven outer edge carries the foam or flame.
function ribbon(c: Ink, points: Joint[], sun: boolean, size: number, clock: number) {
  const colors = sun ? flame : foam;
  const upper: Joint[] = [], lower: Joint[] = [], streak: Joint[] = [];
  const end = points.length - 1;
  for (let i = 0; i <= end; i++) {
    const [x, y] = points[i];
    const a = points[Math.max(0, i - 1)], b = points[Math.min(end, i + 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const u = i / end;
    const w = size * Math.pow(Math.sin(u * Math.PI), 0.52) * (0.44 + u);
    const curl = Math.sin(u * 21 - clock * 0.45);
    const crest = sun ? (0.6 + 0.55 * Math.sin(45 * u + clock * 0.3) ** 4) : 0.72 + 0.12 * curl;
    const dx = Math.sin(angle) * w, dy = -Math.cos(angle) * w;
    upper.push([x + dx * crest, y + dy * crest]);
    lower.push([x - dx * 0.46, y - dy * 0.46]);
    streak.push([x + dx * 0.18 * curl, y + dy * 0.18 * curl]);
    if (i > 2 && i < end && i % 5 === 0) {
      spray(c, ...upper[i], angle, sun, w * (sun ? 0.059 : 0.052));
      ellipse(c, colors[3], x + dx * 1.24, y + dy * 1.24, 1 + w * 0.09, 1, angle);
    }
  }
  c.beginPath();
  for (const [x, y] of upper) c.lineTo(x, y);
  for (let i = end; i >= 0; i--) c.lineTo(...lower[i]);
  c.closePath();
  c.fillStyle = colors[1];
  c.fill();
  c.strokeStyle = colors[0];
  c.lineWidth = 2.2;
  c.stroke();
  stroke(c, streak, size * 0.44, colors[2]);
  stroke(c, points, Math.max(1, size * 0.14), colors[3]);
  stroke(c, lower, 1.2, sun ? '#ff6420' : '#81faff');
  if (!sun) stroke(c, upper, 1.7, white);
}

export function bladeWake(c: Ink, move: MoveDef, n: number, sun: boolean, clock: number) {
  const track = move.track;
  if (!track) return;
  const index = poseIndex(track, n);
  if (track[index][1].sweep) {
    let first = index;
    while (first > 0 && track[first][1].sweep && n - track[first][0] < 6) first--;
    const path = bladeSamples(track, first, index, 'edge', 9).map(({ x, y }): Joint => [x, y]);
    const heavy = move.id === 'waveRush' || move.id === 'light5';
    c.globalAlpha *= unit(1 - (n - track[index][0]) / 5);
    if (path.length) ribbon(c, path, sun, heavy ? 20 : 12, clock);
    return;
  }
  const [strike, pose, part] = track[index];
  if (part !== 'edge' || !pose.edge || !index) return;
  const age = n - strike;
  if (age > 6) return;
  const earlier = track[index - 1][1];
  if (!earlier.edge) return;
  const [x, y] = pose.edge;
  const a = Math.atan2(earlier.edge[1] - earlier.hand[1], earlier.edge[0] - earlier.hand[0]);
  const b = Math.atan2(y - pose.hand[1], x - pose.hand[0]);
  const sweep = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const heavy = move.id === 'light5' || move.id === 'downAttack';
  const strength = move.energyCost || heavy ? 16 : move.id.startsWith('light') ? 7 : 12;
  const path: Joint[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24, v = 1 - u;
    if (Math.abs(sweep) < 0.42) {
      path.push([x - v * 65, y - Math.sin(Math.PI * u) * (heavy ? 11 : 6) + v * 6]);
    } else {
      const [hx, hy] = between(earlier.hand, pose.hand, u);
      const r = 35 + Math.sin(u * Math.PI) * strength;
      path.push([hx + r * Math.cos(a + sweep * u), hy + r * Math.sin(a + sweep * u)]);
    }
  }
  c.globalAlpha *= unit((7 - age) / 5);
  ribbon(c, path, sun, strength, clock);
}

export function levelCut(c: Ink, tip: Joint, progress: number, clock: number, sun: boolean) {
  const path: Joint[] = [];
  const reach = sun ? 184 : 149;
  for (let i = 0; i <= 36; i++) {
    const u = i / 36, d = 1 - u;
    path.push([tip[0] - d * reach * progress, tip[1] + d * (Math.sin(u * 10 - clock * 0.22) * 10 - (sun ? 8 : 2))]);
  }
  ribbon(c, path, sun, (sun ? 28 : 22) * progress, clock);
  if (!sun) for (let i = 12; i < 34; i += 7) spray(c, path[i][0], path[i][1] - 6, -0.4, false, progress);
  for (let i = 1; i < 10; i++) {
    const x = tip[0] - reach * i / 10 * progress, y = tip[1] - 24 * Math.sin(i * 2.4);
    polygon(c, i % 3 ? (sun ? '#ffac26' : '#66ddff') : white, x, y, x - 23, y + 1, x + 11, y + 1.9);
  }
}

export function wheel(c: Ink, pose: FighterPose, sun: boolean, fraction: number, clock: number, aerial: boolean, ground: number) {
  if (!pose.edge || fraction <= 0) return;
  const [x, y] = pose.edge;
  const cx = pose.hip[0], cy = aerial ? -31 : -35;
  const rx = aerial ? 55 : 71, ry = aerial ? 54 : 51;
  const tip = Math.atan2((y - cy) / ry, (x - cx) / rx);
  const bottom = Math.min(ry, ground - cy - 6);
  const path: Joint[] = [];
  for (let i = 0; i <= 54; i++) {
    const u = i / 54, a = tip - (1 - u) * fraction * turn;
    const lift = Math.sin(a);
    const rim: Joint = [cx + rx * Math.cos(a), cy + (lift > 0 ? bottom : ry) * lift];
    path.push(between(rim, pose.edge, u ** 8));
  }
  glow(c, cx, cy, ry * 1.32, sun ? '#ff4106' : '#168fff', 0.34);
  ribbon(c, path, sun, (sun ? 20 : 18) * (0.35 + unit(fraction * 2) * 0.65), clock);
  if (fraction > 0.7) {
    c.globalAlpha *= 0.6;
    stroke(c, path.map(([u, v]) => [cx + (u - cx) * 0.78, cy + (v - cy) * 0.76]), 2, sun ? '#ffcb38' : '#a3ffff');
  }
}

export function waterfall(c: Ink, pose: FighterPose, n: number, x: number, ground: number, clock: number) {
  if (!pose.edge || n >= FALL_CUT + 26) return;
  if (n < FALL_CUT) {
    ellipse(c, '#76f7ff', x, ground - 1, 27, 4, 0, 1.5);
    ellipse(c, white, x, ground - 1, 27 * (1 - n / FALL_CUT), 2, 0, 0.8);
  }
  if (n < 7) return;
  const drop = unit((n - 24) / 9);
  const age = n - FALL_CUT;
  const spread = ease((age - 2) / 15);
  const end: Joint = age < 0 ? pose.edge : between(pose.edge, [x, ground - 4], unit(age / 5));
  const top = Math.max(-108, ground - 134);
  c.globalAlpha *= unit((26 - age) / 14);
  if (drop > 0) {
    const w = drop * 41;
    const sheet = c.createLinearGradient(0, top, 0, end[1] + 8);
    sheet.addColorStop(0, '#7edeff00');
    sheet.addColorStop(0.4, '#086cd5cf');
    sheet.addColorStop(1, '#6dffffaa');
    c.fillStyle = sheet;
    c.beginPath();
    c.moveTo(end[0] - w - 38, top);
    c.lineTo(end[0] + w, top);
    c.quadraticCurveTo(end[0] - 4, top + 28, end[0] + w, end[1]);
    c.lineTo(end[0] - w, end[1]);
    c.quadraticCurveTo(end[0] - 13, top + 42, end[0] - w - 38, top);
    c.fill();
    for (let i = 0; i < 15; i++) {
      const dy = ((i * 17 + clock * 5) % 51) / 51;
      const v = end[0] - w + 2 * w * i / 15;
      const y = top + (end[1] - top) * dy;
      polygon(c, '#cbffffbf', v - 8, y - 4, v + 1, y + 22, v, y + 11);
    }
  }
  for (let j = -1; j <= 1; j++) {
    const path: Joint[] = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32, v = 1 - u;
      const lift = Math.sin(u * Math.PI);
      const rise: Joint = [end[0] - v * 101, end[1] + v * 51 + 11 * Math.sin(u * turn) * v];
      const fall: Joint = [end[0] - v * v * 32 + 9 * Math.sin(u * turn - clock * 0.21) * lift,
        end[1] + v * (top - end[1])];
      const [px, py] = between(rise, fall, drop);
      path.push([px + j * drop * (18 + 18 * v + 12 * spread), py + 11 * j * (1 - drop)]);
    }
    ribbon(c, path, false, (j ? 13 : 24) * unit((n - 5) / 10), clock);
  }
  if (age < 3) return;
  glow(c, x, ground - 8, 86, foam[2], 0.73);
  ellipse(c, '#c1fcff', x, ground - 2, 39 + spread * 79, 8 + spread * 9, 0, 1.6);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(x, ground - 2);
    c.scale(side, 1);
    const wave: Joint[] = [];
    for (let i = 0; i <= 27; i++) {
      const u = i / 27;
      wave.push([u * (38 + spread * 78), -4 - 8 * Math.sin(u * 5) ** 2 - 38 * u ** 5 * Math.sin(spread * 2.6)]);
    }
    ribbon(c, wave, false, 16, clock);
    const lip = wave[wave.length - 1];
    spray(c, lip[0], lip[1], -1.33, false, 1.4);
    spray(c, lip[0] - 12, lip[1] + 6, -1.12, false, 1.05);
    for (let i = 0; i < 12; i++) {
      const t = unit((age - i % 5) / (14 + i % 7));
      if (t > 0 && t < 1) ellipse(c, white, (49 + 9 * i) * t, -(28 + i % 4 * 14) * Math.sin(t * Math.PI), 3, 1.4, t * 3 - 1.5);
    }
    c.restore();
  }
}

function dragonHead(c: Ink, [x, y]: Joint, angle: number, sun: boolean, scale: number, roar: boolean) {
  const [dark, base, light, edge] = sun ? flame : foam;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.translate(-9, -10);
  for (let i = 0; i < 6; i++) {
    const h = -21 + i * 6;
    polygon(c, dark, -8, h - 5, -53 + i * 3, h - 17, -36, h, -40, h + 2, -10, h + 9);
    polygon(c, i % 2 ? light : base, -15, h - 4, -49 + i * 3, h - 14, -32, h + 1, -17, h + 6);
    polygon(c, edge, -22, h - 2, -42 + i * 3, h - 10, -31, h);
  }
  c.scale(1, roar ? 1 : 0.76);
  polygon(c, dark, -42, -24, -22, -17, -22, -28, -4, -15, 5, -14, 11, -8, 24, -8, 29, -4, 27, 4,
    12, 2, 1, 5, 12, 15, 26, 12, 20, 21, -4, 19, -18, 9, -33, 13, -27, 3, -38, -3, -26, -5);
  polygon(c, base, -36, -20, -14, -13, -18, -23, -5, -12, 7, -10, 11, -5, 23, -7, 27, -3, 23, 1, 10, -1,
    -5, 4, 5, 15, 21, 15, 16, 19, -4, 17, -20, 6, -29, 10, -20, 0, -32, -3, -19, -5);
  polygon(c, light, -33, -19, -4, -10, 1, -3, 8, -9, 13, -4, 22, -6, 25, 0, 10, -2, -8, 5, -23, 6, -14, -3);
  polygon(c, edge, -32, -29, -18, -21, -20, -32, -14, -19, -1, -9, -24, -20);
  polygon(c, dark, -14, -11, 4, -6, -1, 0, -7, -3);
  polygon(c, '#fff48b', -9, -8, 2, -6, -1, -3);
  polygon(c, dark, 19, -5, 24, -5, 22, -3);
  glint(c, -4, -6, roar ? 5 : 2.8, '#fff290');
  for (let i = 0; i < 4; i++) {
    const dx = i * 5;
    polygon(c, white, 4 + dx, 1, 8 + dx, 0, 5 + dx, i === 3 ? 8 : 5);
    if (roar) polygon(c, white, 6 + dx, 14, 9 + dx, 14, 8 + dx, i === 2 ? 8 : 11);
  }
  if (!roar) polygon(c, light, 0, 4, 9, 6, 25, 5, 20, 17, 4, 15);
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(19, -1);
    c.bezierCurveTo(6, s * 25, -24, s * 17, -53, s * 34);
    c.strokeStyle = edge;
    c.lineWidth = 1.4;
    c.stroke();
  }
  c.restore();
}

export function dragon(c: Ink, move: MoveDef, frame: number, sun: boolean, clock: number) {
  const { track, hitboxes: strikes } = move;
  if (!track) return;
  const last = strikes[strikes.length - 1].startFrame;
  const t = unit(frame / last);
  const age = frame - last;
  if (age > 14) return;
  const index = strikes.findIndex(hit => hit.endFrame >= frame);
  const beat = index < 0 ? strikes.length - 1 : index;
  const previous = beat ? strikes[beat - 1].endFrame : 1;
  const strike = strikes[beat].startFrame;
  const u = unit((frame - previous) / (strike - previous));
  // Glide between cuts, but pin the jaws to the true blade tip throughout every active interval.
  const from = track[poseIndex(track, previous)][1].edge;
  const to = track[poseIndex(track, strike)][1].edge;
  if (!from || !to) throw new Error(`${move.displayName}：水火龙缺少刀锋`);
  const [hx, hy] = between(from, to, u);
  const head: Joint = [hx, hy - Math.sin(u * Math.PI) * (sun ? 22 : 34)];
  const power = (sun ? 0.78 : 1) * (0.45 + 0.55 * t);
  c.globalAlpha *= unit((14 - age) / 11) * unit(frame / 9);
  const colors = sun ? flame : foam;
  const path: Joint[] = [], spine: Joint[] = [];
  for (let i = 0; i <= 64; i++) {
    const s = i / 64, a = s * 9.5 - clock * 0.19;
    const coil = Math.sin(Math.PI * s);
    const x = head[0] - (1 - s) * (98 + 83 * power) + Math.sin(a) * coil * 18;
    const y = -44 + (head[1] + 44) * s ** 4 + (1 - s) * 22 * Math.sin(a) -
      coil * (29 + 19 * Math.cos(a)) - 8 * Math.sin(s * Math.PI * 2);
    path.push([x, y]);
    spine.push([x, y - (5 + 16 * s) * power]);
  }
  stroke(c, spine, 4, colors[2]);
  ribbon(c, path, sun, 32 * power, clock);
  for (let i = 5; i < 61; i += 3) {
    const [x, y] = path[i];
    const s = power * Math.sin(i * Math.PI / 64);
    const a = Math.atan2(path[i + 1][1] - y, path[i + 1][0] - x);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    polygon(c, colors[0], -5, -5, 2, -11, 7, -7, 3, 0);
    polygon(c, colors[2], -3, -5, 2, -9, 6, -7, 3, -2);
    stroke(c, [[-6, 5], [1, 10], [6, 6]], 1.3, colors[3]);
    c.restore();
    if (i % 2 === 0) spray(c, ...spine[i], a, sun, power);
  }
  glow(c, head[0], head[1] - 8, 50 * power, colors[2], 0.52);
  dragonHead(c, head, Math.atan2(head[1] + 36, 78), sun, power * (age >= 0 ? 1.32 : 1), age >= 0);
}

export const splash = (sun: boolean) => (c: Ink, v: VfxEntity, t: number, still: boolean) => {
  impactOrigin(c, v, t, still);
  const heavy = (v.impact?.stop ?? 0) > 6;
  if (v.impact?.strikeAngle !== undefined) {
    const scale = heavy ? 0.83 : 0.65;
    c.scale(scale, scale);
  }
  const r = (heavy ? 62 : 35) * (still ? 0.55 : ease(t)) + 6;
  const colors = sun ? flame : foam;
  const count = heavy ? 14 : 8;
  for (let i = 0; i < count; i++) {
    c.rotate(turn / count);
    const d = r * (i % 2 ? 0.93 : 0.6);
    spray(c, d, 0, 0.18, sun, (heavy ? 0.9 : 0.54) * (1 - t * 0.48));
    polygon(c, colors[3], d, -0.6, d + 7 + i % 3 * 5, 0, d, 1.5);
  }
  c.rotate(v.impact?.strikeAngle ?? (v.impact?.rising ? -0.86 : 0.72));
  const edge = (heavy ? 64 : 37) * (1 - t);
  polygon(c, colors[2], -edge, 0, 0, -3, edge, 0, 0, 3);
  polygon(c, white, -edge, 0, 0, -1, edge, 0, 0, 1);
};
