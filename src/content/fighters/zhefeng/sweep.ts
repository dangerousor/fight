import { contactLine, poseIndex } from '../../../engine/poses';
import { GROUND_Y, type FighterRuntime, type PoseTrack, type VfxEntity } from '../../../engine/types';
import { ease, glow, ice, impactOrigin, unit, white } from '../../duelSupers';
import { glint, polygon } from '../../finisherArt';

type Ink = CanvasRenderingContext2D;
type Blade = 'edge' | 'shortEdge';

// The return passes in front of the waist. A polar interpolation here would
// draw a vertical half-circle between two almost horizontal projections.
function returnArc(c: Ink, track: PoseTrack, first: number, last: number) {
  const [, a] = contactLine(track[first][1], 'edge');
  const [, b] = contactLine(track[last][1], 'edge');
  let low = a[1];
  for (let i = first + 1; i <= last; i++) low = Math.max(low, contactLine(track[i][1], 'edge')[1][1]);
  const x = (a[0] + b[0]) / 2, y = low * 2 - (a[1] + b[1]) / 2;
  const thickness = Math.min(19, Math.abs(b[0] - a[0]) * 0.24);
  for (const [fill, scale] of [['#102746', 1.3], [ice, 1], [white, 0.25]] as const) {
    c.beginPath();
    c.moveTo(...a);
    c.quadraticCurveTo(x, y, ...b);
    c.quadraticCurveTo(x, y - thickness * scale, ...a);
    c.fillStyle = fill;
    c.fill();
  }
}

// Sample only keys the fighter has passed. The pivot moves with the grip,
// and the projected length changes as the return stroke turns edge-on.
function ribbon(c: Ink, track: PoseTrack, first: number, last: number, blade: Blade, color: string, weight: number) {
  const points = [];
  for (let i = first + 1; i <= last; i++) {
    const [a, b] = contactLine(track[i - 1][1], blade);
    const [h, tip] = contactLine(track[i][1], blade);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const delta = Math.atan2(tip[1] - h[1], tip[0] - h[0]) - angle;
    const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const length = Math.hypot(tip[0] - h[0], tip[1] - h[1]);
    for (let j = i === first + 1 ? 0 : 1; j <= 5; j++) {
      const t = j / 5, theta = angle + sweep * t;
      const radius = r + (length - r) * t;
      const dx = Math.cos(theta) * radius, dy = Math.sin(theta) * radius;
      points.push({ x: a[0] + (h[0] - a[0]) * t + dx, y: a[1] + (h[1] - a[1]) * t + dy, dx, dy });
    }
  }
  const end = points.length - 1;
  for (const [rim, width, fill] of [[0, 0.54, '#110f2ec9'], [0, 0.41, color], [0.015, 0.105, white],
    [0.31, 0.028, white]] as const) {
    const path: number[] = [];
    for (let i = 0; i < points.length * 2; i++) {
      const k = i <= end ? i : end * 2 + 1 - i;
      const { x, y, dx, dy } = points[k];
      const depth = (rim + (i > end ? width : 0)) * weight * k / end;
      path.push(x - dx * depth, y - dy * depth);
    }
    polygon(c, fill, ...path);
  }
}

export function drawSweep(c: Ink, f: FighterRuntime, still: boolean): void {
  const move = f.currentMove;
  if (!move?.track || (f.moveHitIds.size > 0 && !f.moveConnected)) return;
  const track = move.track;
  let last = poseIndex(track, f.stateFrame);
  while (last > 0 && !track[last][1].sweep) last--;
  const [frame, pose] = track[last];
  const blade = pose.sweep;
  const age = f.stateFrame - frame;
  if (!blade || !last || age >= 4) return;
  const finish = move.id === 'light5';
  const returning = !f.moveAwakened && move.id === 'light2';
  const color = blade === 'shortEdge' ? ice : finish ? '#ff8c2a' : '#ffd34b';
  let first = last - 1;
  while (first > 0 && track[first][1].sweep === blade && f.stateFrame - track[first][0] < (still ? 2 : 5)) first--;
  c.save();
  c.beginPath();
  c.rect(-120, -122, 240, GROUND_Y - f.y + 123);
  c.clip();
  c.globalAlpha = (still ? 0.46 : 0.89) * (1 - age / 4);
  const weight = finish ? 1.18 : 0.88;
  if (finish && pose.shortEdge) ribbon(c, track, first, last, 'shortEdge', ice, weight);
  if (returning) returnArc(c, track, first, last);
  else ribbon(c, track, first, last, blade, color, weight);
  if (!still && age === 0) {
    const [, tip] = contactLine(pose, blade);
    glint(c, ...tip, finish ? 6 : 3.5);
  }
  c.restore();
}

export function drawBladeCut(c: Ink, v: VfxEntity, t: number, still: boolean): void {
  if (v.impact?.strikeAngle === undefined) throw new Error('挥砍缺少接触方向');
  impactOrigin(c, v, t, still);
  const heavy = v.scale > 1;
  const open = still ? 0.85 : ease(v.frame / (heavy ? 6 : 4));
  const split = still ? 0.35 : unit((v.frame - 3) / (v.duration - 3));
  const length = (heavy ? 60 : 33) * (0.52 + 0.48 * open);
  const gap = length * ease(split);
  const width = (heavy ? 6 : 3.5) * (1 - split);
  c.beginPath();
  c.rect(-100, -100, 200, GROUND_Y - v.y + 101);
  c.clip();
  c.rotate(v.impact.strikeAngle);
  glow(c, 0, 0, length, v.color, 0.47 * (1 - split));
  for (const side of [1, -1]) {
    c.rotate(Math.PI);
    polygon(c, '#201427', gap, -width, length, 0, gap, width);
    polygon(c, v.color, gap, -width * 0.72, length + 4, 0, gap, width * 0.72);
    polygon(c, white, gap, -width * 0.32, length, 0, gap, width * 0.32);
    if (still) continue;
    for (let j = 0; j < (heavy ? 7 : 4); j++) {
      const x = length * (0.23 + ((j * 7 + side + 2) % 9) / 11 + split * 0.35);
      const y = (j % 2 ? -1 : 1) * (3 + (j + 1) * (open + 3 * split));
      polygon(c, j % 3 ? v.color : white, x - (1 - t) * 13, y * 0.55, x, y - 1.5, x + 3, y, x, y + 1);
    }
  }
}
