import type { FighterPalette, FighterPose } from '../../../engine/types';
import { armJoints, between, black, expression, faceBase, grip, legJoints, poseInk, torso, white } from '../../duelArt';
import { at } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';
import type { SwordPose } from './frames';

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean) {
  const { knee, ankle, hip, shoe } = legJoints(g, pose, front);
  g.limb(p.outline, hip, knee, 5.6, 4.8);
  g.limb(front ? p.outfitSecondary : '#241728', hip, knee, 5, 4.5);
  g.limb(p.outline, knee, ankle, 3, 2);
  g.limb(front ? white : '#acabb5', between(knee, ankle, 0.14), ankle, 2.65, 1.8);
  for (const t of [0.35, 0.55, 0.75]) {
    const [x, y] = between(knee, ankle, t);
    g.polygon('#908ca1', x - 2, y + 0.7, x + 2, y - 0.7, x + 1, y, x - 2, y + 1.2);
  }
  shoe('#2e1a20', -3, -2.6, 2, -3, 6, -1, 6, 1.3, -3, 1);
  shoe('#efc390', -3, 0, 6, 0, 5.8, 1, -3, 0.7);
  shoe('#aa4039', -1, -3, 2, -2, 3, 0, 1, -0.6);
  g.limb(p.outfitSecondary, knee, between(knee, ankle, 0.15), 4.6, 4);
}

function haori(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const { paint: cloth, top: h } = torso(g, pose);
  const [sx, sy] = pose.shoulder;
  const [hx, hy] = pose.hip;
  const wind = pose.wind;
  // Widen the checks towards the flying hem instead of sliding a pattern over the body.
  const corner = (i: number, j: number) => {
    const u = i / 4, v = j / 5;
    const billow = u * u * wind;
    return [sx - 8 + (hx - sx + 2) * v - u * (5 + v * 7) - billow * (0.4 + 0.8 * v),
      sy - 2 + (hy - sy + 11) * v - billow * (0.38 + v * 0.86) + Math.sin(u * 5 + v * 3) * 2];
  };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
    g.polygon((i + j) % 2 ? p.outline : (i === 0 || j === 4 ? p.outfitShadow : p.outfitPrimary),
      ...corner(i, j), ...corner(i + 1, j), ...corner(i + 1, j + 1), ...corner(i, j + 1));
  }
  cloth(p.outfitSecondary, -8, h - 2, 5, h - 3, 7, h + 2, 5, -1, 6, 4, -8, 2);
  cloth(white, -5, h - 3, 4, h - 4, 6, h - 2, -4, h - 1);
  cloth(p.accent, -7, h, 0, h + 3, -3, -4, -5, -5);
  for (const t of [h + 3, h + 6, h + 9]) cloth('#f3c68b', 1, t, 2.2, t, 2, t + 1.2, 1, t + 1);
  cloth('#c8bfcd', -6, -3, 6, -4, 6, -1, -6, 0);
  cloth(white, -6, -3, 5, -4, 5, -2, -6, -1);
  cloth('#837c8e', 1, -4, 4, -4, 4, -1, 1, -1);
  cloth(white, 1.7, -3.5, 3.4, -3.5, 3.4, -1.7, 1.7, -1.7);
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = h - 1 + i * 4.6;
    cloth((i + side === 1 || i + side === 3) ? p.outfitPrimary : p.outline, side * 4, a, side * 8, a - 1,
      side * 9, a + 4.6, side * 4, a + 4.6);
  }
}

function head(g: FighterInk, p: FighterPalette, pose: FighterPose, sun: boolean) {
  const { face, x, y } = faceBase(g, p, pose);
  face('#290e1b', -6, 4, -10, 6, -8, 2, -13, 1, -10, -2, -14, -5, -8, -5, -11, -9,
    -6, -8, -7, -12, -3, -10, 0, -12, 1, -9, 5, -11, 4, -8, 9, -9, 6, -5, 7, -2, 4, -4, 0, -5, -3, -2, -4, 2);
  face(p.hair, -7, 3, -10, 1, -7, -1, -12, -4, -7, -4, -9, -8, -4, -6, -6, -11, -1, -8, 1, -9,
    1, -7, 7, -8, 4, -6, -2, -5);
  face(p.hairHighlight, -10, -4, -6, -3, -9, -8, -4, -5, -5, -9, -2, -6, 3, -8, 0, -6, -6, -4);
  face(sun ? '#f32b16' : '#8f2827', -2, -4, 0, -6, 2, -4, 3, -5, 5.3, -4, 5.7, -1.8, 3.3, -3,
    3, -1.9, 1, -3, 0, -2, -1.5, -1, -0.5, -3.5);
  expression(face, pose, '#ac2736');
  const tag = at(g, x - 3.5, y + 2, 0.15 + pose.wind * 0.049);
  tag(p.outline, -1.6, 0, 1.4, 0, 1.5, 7.5, -1.6, 7.5);
  tag(white, -1.2, 1, 1, 1, 1, 6.8, -1.2, 6.8);
  tag('#ee3526', -1, 2.5, 0, 1.6, 1, 2.5, 0, 3.5);
  tag('#7d8296', -1.2, 6.8, 0, 4, 1, 6.8);
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean) {
  const elbowOut = pose.hand[1] < pose.shoulder[1] ? 3 : 1;
  const { base, elbow, hand } = armJoints(g, p, pose, near, elbowOut);
  g.limb(near ? p.outfitSecondary : '#241728', elbow, hand, 3.05, 2);
  g.limb(white, between(elbow, hand, 0.66), between(elbow, hand, 0.78), 2.35, 2.2);
  const sleeve = at(g, ...base, Math.atan2(elbow[1] - base[1], elbow[0] - base[0]));
  const length = Math.hypot(elbow[1] - base[1], elbow[0] - base[0]) + 3;
  for (let i = 0; i < 3; i++) {
    const a = -2 + i * length / 3, b = a + length / 3;
    for (const side of [-1, 1]) {
      sleeve((i === 1) === (side > 0) ? p.outline : near ? p.outfitPrimary : p.outfitShadow,
        a, 0, a, (3.8 + i * 0.38) * side, b, (4.18 + i * 0.38) * side, b, 0);
    }
  }
}

export function paint(frame: SwordPose, p: FighterPalette, sun: boolean) {
  const pose = frame.flip?.source ?? frame;
  const g = poseInk([pose.edge, pose.frontFoot, [-60, -62]]);
  leg(g, p, pose, false);
  const across = pose.hand[0] > pose.shoulder[0] + 3 || pose.hand[1] < pose.shoulder[1];
  if (!across) arm(g, p, pose, false);
  leg(g, p, pose, true);
  const [x, y] = pose.hip;
  g.limb(black, [x + 2, y - 4], [x - 27, y + 7], 1.65, 1.4);
  g.limb('#b9b2bd', [x - 25, y + 6], [x - 27, y + 7], 1.3, 1);
  haori(g, p, pose);
  if (across) arm(g, p, pose, false);
  head(g, p, pose, sun);
  arm(g, p, pose, true);
  if (pose.edge) {
    const dx = pose.edge[0] - pose.hand[0], dy = pose.edge[1] - pose.hand[1];
    const length = Math.hypot(dx, dy);
    const blade = at(g, ...pose.hand, Math.atan2(dy, dx));
    blade(black, -11, -1.1, 5, -1.1, length - 5, -1.7, length, 0, length - 3, 0.8, 4, 1.35, -11, 1);
    blade(sun ? '#e52f16' : '#526682', 4, 0.4, length - 4, -1.3, length, 0, length - 4, 0.3, 5, 1.1);
    blade(sun ? '#ffde63' : white, 5, 1.2, length, 0, length - 3, 0.75, 5, 1.55);
    blade('#b62a16', 2, -4, 6, -5.4, 4.4, -1, 6, 4.6, 2, 3.4);
    blade('#ffa32c', 2.4, -3.6, 5, -4, 3.6, -1, 5, 4, 2.5, 3.2);
    for (let i = -10; i < 1; i += 2) blade('#ac3033', i, -0.9, i + 1, 0, i, 1, i - 1, 0);
  }
  grip(g, p, pose.offHand, pose);
  grip(g, p, pose.hand, pose);
  const angle = Math.atan2(pose.hand[1] - pose.offHand[1], pose.hand[0] - pose.offHand[0]);
  for (const wrist of [pose.hand, pose.offHand]) {
    const fingers = at(g, ...wrist, angle);
    fingers(p.skin, -2, -1, 1, -2, 2, 1, -1, 1.5);
    fingers(p.skinShadow, -1, -0.7, -0.45, -1.1, -0.3, 1.1, -0.9, 1.3);
  }
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone, frame.flip?.angle);
}
