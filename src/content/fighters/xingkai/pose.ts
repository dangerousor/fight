import type { FighterPalette, FighterPose, Joint } from '../../../engine/types';
import { armJoints, between, black, expression, faceBase, legJoints, poseInk, torso, white } from '../../duelArt';
import { at, ring } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';

function wings(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const [sx, sy] = pose.shoulder;
  const spread = pose.gesture === 'bow' || pose.gesture === 'loose' || pose.gesture === 'wings' ? 1 : 0;
  const far = at(g, sx + 2, sy, spread * 0.16);
  for (let i = 0; i < 4; i++) {
    const x = 11 + 2 * i, y = -18 + 5 * i;
    far(p.outfitShadow, 1, 1, 6, -10, x, y, x - 1, y + 11, 7, 8);
    far(p.outfitPrimary, 2, 1, 7, -8, x - 1, y + 2, x - 3, y + 9, 7, 6);
    far(p.accentGlow, 6, 0, x - 1, y + 2, x - 4, y + 9);
  }
  const wing = at(g, sx - 4, sy, pose.wind * 0.008 - spread * 0.14);
  for (let i = 0; i < 7; i++) {
    const x = -18 - 3 * i - spread * 9;
    const y = 27 - i * 5.4 - 23 * spread;
    wing(p.outline, 0, 1, -14, -14, x + 4, y - 9, x, y, x + 12, y - 4);
    wing(p.outfitShadow, 0, 0, -14, -13, x + 4, y - 8, x + 1, y - 1, x + 13, y - 5);
    wing(p.outfitPrimary, -5, -3, -15, -11, x + 5, y - 7, x + 1, y - 1);
    wing(p.accentGlow, -13, -10, x + 4, y - 6, x + 2, y - 2);
    wing(p.outfitPrimary, -12, -7, x + 2, y - 2, x + 7, y - 4);
    wing(p.accentGlow, -10, -4, x + 4, y - 3, x + 7, y - 6);
  }
  wing(p.outfitShadow, 2, 4, -9, -7, -15, -20, -20, -6, -13, 5, -12, 1, -7, 9);
  wing(p.outfitPrimary, 0, 2, -8, -6, -15, -19, -17, -6, -12, 2, -11, -2);
  wing(p.accentGlow, -9, -7, -15, -18, -16, -12, -13, -15);
}

function greave(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean, gold: boolean) {
  const { hip, knee, ankle, shoe } = legJoints(g, pose, front);
  const face = front ? p.outfitPrimary : p.boot;
  g.limb(gold ? p.outfitShadow : p.boot, hip, knee, 4.4, 3);
  g.limb(front ? white : p.outfitSecondary, hip, knee, 3.5, 2);
  const [x, y] = between(hip, knee, 0.56);
  if (gold) g.limb(face, hip, [x, y], 4, 3.2);
  else g.polygon(p.outfitShadow, x - 3, y - 1, x, y + 1, x + 3, y - 2, x + 2, y + 1, x, y + 2);
  g.limb(p.outfitShadow, knee, ankle, 4.2, 2.4);
  g.limb(face, knee, ankle, 3.5, 2);
  g.limb(p.accentGlow, [knee[0] + 1, knee[1]], [ankle[0] + 1, ankle[1]], 1.2, 0.4);
  const cap = at(g, ...knee);
  cap(p.outfitShadow, -4, -3, 2, -6, 4.5, -1, 3, 4, -1, 3);
  cap(face, -3, -2, 2, -5, 4, 0, 2, 3, -1, 2);
  cap(p.accentGlow, -2, -1, 2, -5, 2, 0, 0, 2);
  if (gold) ring(g, knee[0] + 1, knee[1] - 0.5, 1.65, p.outfitShadow, 0.45);
  shoe(p.outfitShadow, -3, -6, 3, -3, 7, -0.7, 6, 1.2, -3, 1);
  shoe(face, -2.6, -5, 2, -3, 6.7, -0.6, 5, 0.2, -2.6, 0);
  shoe(p.accentGlow, 0, -3.4, 2.5, -2, 6, -1, 3, -0.6);
  shoe(face, -2, -2, -6, -4, -7, -9, -5, -7, -3, -8, 0, -5);
  shoe(p.outfitShadow, -6, -7, -3, -4, -4, -4, -6, -5);
}

function cloth(g: FighterInk, p: FighterPalette, pose: FighterPose, gold: boolean) {
  const { paint: plate, top: h } = torso(g, pose);
  plate(p.skinShadow, -6, h, -3, h - 4, 4, h - 4, 6, -1, -5, 1);
  plate(p.skin, -3, h - 3, 4, h - 3, 5, -2, -2, -1);
  plate(p.outfitShadow, -9, h - 2, -3, h - 4, 2, h + 1, 7, h - 3, 9, h + 4, 4, -5, 1, -2, -7, -6);
  for (const side of [-1, 1]) {
    const x = side * 7;
    plate(p.outfitPrimary, 1, h + 2, x, h - 2, x, h + 6, 2, -5, 1, -4);
    plate(p.accentGlow, 1, h + 2, x, h - 2, x - side * 2, h + 3, 2, h + 5);
    plate(p.boot, 0, -3, x, -5, x, 2, x + side * 2, 5, 1, 2);
    plate(p.outfitPrimary, 0, -2, x, -4, x, 0, 2, 1);
  }
  plate(p.outfitShadow, -3, -4, 4, -4, 3, 1, 1, 5, -2, 2);
  plate(p.outfitPrimary, -2, -3, 3, -3, 2, 1, 1, 3, -1, 1);
  plate(p.accentGlow, -2, -3, 1, -3, 1, 2);
  if (gold) {
    plate(p.outfitShadow, -3, h + 2, 1, h + 5, 6, h + 1, 3, h + 7, 1, h + 6, -2, h + 8);
    plate(p.accent, 0, h + 3, 2, h + 2, 3, h + 5, 1, h + 7);
  }
}

function helm(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const { face } = faceBase(g, p, pose);
  face('#41191a', -6, 6, -9, 6, -8, 3, -12, 4, -10, 0, -11, -3, -9, -5, -10, -9,
    -5, -8, -4, -12, -1, -10, 3, -14, 3, -10, 8, -13, 7, -8, 11, -8, 8, -4,
    9, -2, 5, -1, 6, -4, 1, 0, 0, -3, -3, 2, -4, 0, -5, 4);
  face(p.hair, -8, 5, -7, 1, -10, 2, -9, -3, -7, -4, -9, -8, -4, -7, -3, -10, 0, -8, 2, -12,
    3, -8, 7, -12, 6, -6, 10, -7, 6, -3, 4, -5, 2, -1, 1, -5, -3, -0.5, -4, -4, -6, 2);
  face(p.hairHighlight, -8, -7, -4, -6, -3, -9, 0, -7, 2, -10, 2, -6, 6, -10, 3, -5, -3, -6, -7, -3);
  face('#ffd692', -9, -7, -5, -6, -7, -5, -9, -5);
  face('#e15722', 3, -7, 7, -10, 5, -6, 9, -6, 6, -4);
  expression(face, pose, '#3c83c8');
  if (!pose.hurt) face('#993d32', 0, 2.4, 2, 2, 0.2, 2.8);
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, gold: boolean) {
  const { hand, base, elbow } = armJoints(g, p, pose, near, pose.gesture === 'bow' ? 2 : 0);
  const [x, y] = base;
  g.limb(near ? p.skin : p.skinShadow, base, elbow, 3.35, 2.5);
  g.limb(p.outfitShadow, elbow, hand, 3.8, 2.8);
  g.limb(p.outfitPrimary, elbow, hand, 3.2, 2.35);
  g.limb(p.accentGlow, [elbow[0] - 1, elbow[1] - 1], [hand[0], hand[1] - 1], 1.2, 0.45);
  if (gold) {
    g.limb(p.outfitPrimary, base, elbow, 3.1, 2.35);
    const wrist = between(elbow, hand, 0.65);
    ring(g, ...wrist, 1.45, p.outfitShadow, 0.5);
  }
  const drive = Math.max(0, (hand[0] - x - 10) / 20);
  const plate = at(g, x + drive * 2, y - drive, (near ? -1 : 1) * (0.2 + 0.35 * drive));
  const tip = near ? -12 : 9;
  plate(p.outfitShadow, tip, -7, 3, -3, 5, 2, -2, 6, -6, 3);
  plate(p.outfitPrimary, tip, -7, 2, -3, 4, 1, -2, 4, -6, 1);
  plate(p.accentGlow, tip, -7, 1, -3, -2, -2, -6, -3);
  plate(p.boot, tip, -6, -4, 0, -2, 4, -6, 1);
  if (gold) {
    plate(p.outfitShadow, -5, -2, 0, 0, -1, 2, -3, 0);
    plate(p.accentGlow, -3, -2, 1, -1, 1, 1, -1, 0);
  }
  const fist = at(g, ...hand, drive * (near ? -0.24 : 0.24));
  const knuckle = 3 + drive;
  fist(p.outline, -3, -3, 2, -3.5, knuckle, -2, knuckle, 2, 1, 3.5, -3, 2);
  fist(p.outfitShadow, -3, -2, 2, -3, knuckle - 0.5, 0, 2, 2.5, -2, 2);
  fist(p.outfitPrimary, -2, -2.7, 2, -2.4, knuckle - 1, -0.5, 1, 1.4, -2, 1);
  for (let i = -2; i < 2; i++) fist(p.accentGlow, 1, i, knuckle - 0.5, i, knuckle - 1, i + 0.6, 1, i + 0.5);
}

function bow(g: FighterInk, pose: FighterPose, p: FighterPalette) {
  const [x, y] = pose.hand;
  const [nock, ny] = pose.offHand;
  const loose = pose.gesture === 'loose';
  for (const s of [-1, 1]) {
    const horn: Joint = [x - 6, y + s * 24];
    g.limb(white, horn, loose ? [x - 7, y] : pose.offHand, 0.35, 0.35);
    const draw = at(g, x, y);
    draw(p.outfitShadow, -2, 0, -4, 6 * s, -9, 9 * s, 0, 8 * s, -7, 26 * s, 4, 11 * s, 3, 4 * s, 1, 0);
    draw(p.outfitPrimary, -1, 0, -3, 6 * s, -6, 8 * s, 1, 7 * s, -5, 23 * s, 3, 11 * s, 2, 4 * s, 0, 0);
    draw(white, 0, 0, 2, 10 * s, -4, 21 * s, 3, 11 * s, 2, 5 * s);
  }
  if (!loose) {
    g.limb(black, [nock, ny], [nock + 38, y], 0.9, 0.7);
    g.limb('#ffda45', [nock, ny], [nock + 38, y], 0.5, 0.4);
    g.polygon('#ffe25c', nock + 34, y - 2, nock + 42, y, nock + 34, y + 2);
  }
}

export function paint(pose: FighterPose, p: FighterPalette, gold: boolean) {
  const aiming = pose.gesture === 'bow' || pose.gesture === 'loose';
  const g = poseInk([pose.frontFoot, pose.hand, gold ? [-62, -77] : undefined, aiming ? [56, -63] : undefined]);
  if (gold) wings(g, p, pose);
  greave(g, p, pose, false, gold);
  if (!aiming) arm(g, p, pose, false, gold);
  greave(g, p, pose, true, gold);
  cloth(g, p, pose, gold);
  helm(g, p, pose);
  arm(g, p, pose, true, gold);
  if (aiming) {
    arm(g, p, pose, false, gold);
    bow(g, pose, p);
  }
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
