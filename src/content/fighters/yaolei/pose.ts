import type { FighterPalette, FighterPose, Joint } from '../../../engine/types';
import { between, legJoints, poseInk, torso, white } from '../../duelArt';
import { at, ring } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';

function silver(g: FighterInk, p: FighterPalette, a: Joint, b: Joint, w: number, tip: number, near: boolean) {
  g.limb(p.outline, a, b, w + 0.35, tip + 0.35);
  g.limb(p.boot, a, b, w, tip);
  g.limb(near ? p.outfitSecondary : p.boot, [a[0] + 0.6, a[1]], [b[0] + 0.5, b[1]], w * 0.8, tip * 0.78);
  g.limb(near ? white : p.outfitSecondary, [a[0] + 1, a[1] - 1], [b[0] + 0.6, b[1] - 0.6], w * 0.31, tip * 0.26);
}

function legs(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean, shin: boolean) {
  const { hip, knee, ankle, shoe } = legJoints(g, pose, front);
  const r = shin ? 3.2 : 3.9;
  silver(g, p, hip, knee, r + 0.8, r - 0.6, front);
  silver(g, p, knee, ankle, r, 2, front);
  const thigh = between(hip, knee, shin ? 0.38 : 0.63);
  g.limb(front ? p.outfitPrimary : p.outfitShadow, hip, thigh, r + 1, r + 0.05);
  g.limb(p.outfitShadow, [hip[0] - 2.6, hip[1]], [thigh[0] - 2.4, thigh[1]], 1.7, 1.1);
  const [x, y] = between(knee, ankle, 0.38);
  g.polygon(p.outfitPrimary, x - r, y + 1, x + 1, y - 3, x + 3, y + 1, x + 1, y, x - r + 0.6, y + 3);
  shoe(p.boot, -2.6, -4, 2, -3, 6.3, -1, 6, 1, -2.8, 1);
  shoe(p.outfitSecondary, -1.3, -4, 2, -3, 6.2, -1, 5, 0, -1.8, 0);
  shoe(white, 1, -3, 5, -1, 2, -1);
}

function chest(g: FighterInk, p: FighterPalette, pose: FighterPose, shin: boolean) {
  const { paint: suit, top: h } = torso(g, pose);
  const red = p.outfitPrimary;
  suit(p.boot, -8, h - 2, 6, h - 2, 9, h + 4, 6, -4, 6, 2, -7, 3, -6, -5, -9, h + 4);
  suit(p.outfitSecondary, -6, h - 1, 6, h - 2, 8, h + 4, 4, -3, -3, -1);
  suit(white, 0, h, 5, h, 8, h + 4, 5, h + 3, 2, h + 5, -3, h + 3);
  suit(p.outfitShadow, -7, -6, 2, -4, 7, -6, 6, 3, 2, 5, -5, 2);
  suit(red, -5, -6, 2, -3, 6, -6, 5, 2, 1, 4, -3, 0);
  suit(p.outfitShadow, -3, h - 6, 5, h - 6, 5, h - 2, 2, h + 4, -2, h);
  if (shin) {
    suit(red, -8, h - 2, -3, h - 2, -1, h + 2, 3, h + 4, 7, h, 8, h + 2, 4, h + 6,
      2, h + 10, 1, h + 6, -4, h + 4);
  } else {
    suit(red, -8, h - 1, -5, h - 2, -2, h + 5, 0, h + 6, 2, h + 1, 4, h + 6, 7, h, 9, h + 2,
      6, h + 8, 2, h + 10, -3, h + 8);
    const x = pose.shoulder[0] + 2, y = pose.shoulder[1] + 4;
    g.dot(p.outline, x, y, 2.5);
    ring(g, x, y, 2, p.boot, 0.46);
    g.dot('#0a92fb', x, y, 1.65);
    g.dot('#68ffff', x + 0.3, y - 0.1, 1.2);
    g.dot(white, x + 0.6, y - 0.6, 0.6);
  }
}

function mask(g: FighterInk, p: FighterPalette, pose: FighterPose, shin: boolean) {
  const face = at(g, pose.shoulder[0] + 1.5, pose.shoulder[1] - 8, pose.hurt ? -0.4 : (pose.shoulder[0] - pose.hip[0]) * 0.016);
  face(p.boot, -5, 1, -6, -3, -4, -7, 0, -9, 5, -7, 7, -3, 6, 3, 3, 7, 0, 7, -4, 4);
  face(p.outfitSecondary, -5, -2, -3, -7, 1, -8, 5, -6, 7, -2, 5, 3, 3, 6, 1, 6, -1, 2);
  face(white, -4, -4, -1, -7, 2, -7, 0, -5, 1, -4, -2, -3);
  face(p.outline, 1, -6, 2, -12, 3.8, -13, 4, -6, 4, 2);
  face(white, 1.6, -6, 2.4, -11, 3.2, -12, 3.6, -6, 3, -1);
  face(p.outfitSecondary, -6, -2, -4, -1, -3, 3, -5, 2);
  face(p.boot, 0.5, 3, 3, 3.4, 5, 2.8, 4, 5, 2, 5);
  face(white, 1.6, 3.6, 4.6, 3.4, 3.8, 4.2, 2.2, 4.2);
  for (const x of [0, 5.5]) {
    const k = x ? -1 : 1;
    face(p.boot, x - 2.5 * k, -3, x + 2.4 * k, -1, x + 2.4 * k, 1.4, x, 1.9, x - 2.6 * k, 0);
    face(shin ? '#bdecff' : '#ffda78', x - 2.4 * k, -2.8, x + 2 * k, -1, x + 1.9 * k, 1, x, 1.3, x - 2 * k, 0);
    face('#ffffff', x - 2 * k, -2.6, x + 1.3 * k, -1, x + 1.5 * k, 0.7, x, 0.8, x - 1.8 * k, -0.4);
  }
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, shin: boolean) {
  const hand = near ? pose.hand : pose.offHand;
  const base: Joint = [pose.shoulder[0] + (near ? -5 : 5), pose.shoulder[1]];
  const cross = pose.gesture === 'spacium';
  const elbow: Joint = cross ? (near ? [hand[0] - 1, hand[1] + 11] : [hand[0] - 12, hand[1]])
    : [(base[0] + hand[0]) / 2 - (near ? 2 : 0), (base[1] + hand[1]) / 2 + (hand[1] < -43 ? 0 : 4)];
  const r = shin ? 2.55 : 3.15;
  silver(g, p, base, elbow, r + 0.55, r - 0.65, near);
  silver(g, p, elbow, hand, r, 1.65, near);
  g.limb(p.outfitPrimary, between(base, elbow, 0.26), between(base, elbow, shin ? 0.52 : 0.9), r + 0.1, r - 0.38);
  if (!shin) g.limb(p.outfitPrimary, elbow, between(elbow, hand, 0.56), r, 2.25);
  if (pose.gesture === 'palm' || cross) {
    const angle = cross ? (near ? 0 : 1.57) : Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]) + Math.PI / 2;
    const draw = at(g, ...hand, angle);
    draw(p.boot, -2, 1, -2, -5, 0.7, -7, 1.8, -3, 2.7, -2, 1, 2);
    draw(p.outfitSecondary, -1, 1, -1.6, -4, 0.7, -6.7, 1.5, -2, 1, 0);
    draw(white, -1.5, -4, 0.6, -6.5, 0, -3, -1, 0);
  } else {
    g.dot(p.boot, ...hand, 2.9);
    g.dot(p.outfitSecondary, hand[0] + 0.4, hand[1] - 0.6, 2.3);
    g.box(white, hand[0] - 1, hand[1] - 2, 2.5, 0.7);
  }
}

export function paint(pose: FighterPose, p: FighterPalette, shin: boolean) {
  const g = poseInk([pose.hand, pose.offHand, pose.frontFoot], -69);
  legs(g, p, pose, false, shin);
  arm(g, p, pose, false, shin);
  legs(g, p, pose, true, shin);
  chest(g, p, pose, shin);
  mask(g, p, pose, shin);
  arm(g, p, pose, true, shin);
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
