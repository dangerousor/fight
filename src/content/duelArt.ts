import type { FighterPalette, FighterPose, Joint } from '../engine/types';
import { at } from './equipment';
import { FighterInk } from './pixelPainter';

export const white = '#fffdf4';
export const black = '#10111a';
export const steel = '#b1b4c2';

export function poseInk(tips: (Joint | undefined)[], minTop = -65) {
  let left = -46, top = minTop, right = 46, bottom = 8;
  for (const tip of tips) {
    if (!tip) continue;
    left = Math.min(left, Math.floor(tip[0]) - 6);
    top = Math.min(top, Math.floor(tip[1]) - 6);
    right = Math.max(right, Math.ceil(tip[0]) + 6);
    bottom = Math.max(bottom, Math.ceil(tip[1]) + 6);
  }
  return new FighterInk(-left, -top, right - left, bottom - top, 3);
}

export function between(a: Joint, b: Joint, t: number): Joint {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export function torso(g: FighterInk, { hip: [x, y], shoulder: [sx, sy] }: FighterPose) {
  return { paint: at(g, x, y, Math.atan2(sx - x, y - sy)), top: -Math.hypot(sx - x, sy - y) };
}

export function legJoints(g: FighterInk, pose: FighterPose, front: boolean) {
  const [x, y] = front ? pose.frontFoot : pose.backFoot;
  const hip: Joint = [pose.hip[0] + (front ? 2 : -2), pose.hip[1]];
  const ankle: Joint = [x, y - 2];
  const reach = Math.abs(x - hip[0]) > 21;
  const knee: Joint = front && pose.frontKnee ? pose.frontKnee : [(hip[0] + x) / 2 + (reach ? 1 : front ? 4 : 0),
    (hip[1] + y) / 2 - (reach ? 1 : front ? 4 : 2)];
  const [kx, ky] = knee;
  const shoe = at(g, x, y, y < -3 && front ? -0.36 : 0);
  return { x, y, hip, ankle, knee, kx, ky, shoe };
}

export function faceBase(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const [sx, sy] = pose.shoulder;
  const x = sx + (pose.hurt ? -1 : 2), y = sy - 7.8;
  const face = at(g, x, y, pose.hurt ? -0.4 : (sx - pose.hip[0]) * 0.014);
  const skin = pose.kurama ? p.accentGlow : p.skin;
  const shadow = pose.kurama ? p.outfitShadow : p.skinShadow;
  face(black, -6, -4, 5.4, -5, 6.2, 0, 7.3, 1.6, 6.2, 2, 5.6, 4, 2.5, 6.6, -4, 3.8);
  face(shadow, -5.5, -4, 5, -4, 5.7, 0, 6.6, 1.5, 5.6, 2, 5.1, 3.8, 2.4, 6, -4, 3);
  face(skin, -2, -3, 4.8, -4, 5.5, 0, 6.5, 1.4, 5.3, 1.6, 4.9, 3.8, 2.6, 5.6, -2, 3.2);
  face(shadow, -4.6, -1, -2.5, 0, -1.5, 3, -4.4, 2);
  face(skin, -4, 0, -3, 0, -2.8, 1.7, -3.6, 1.3);
  return { face, x, y };
}

export function expression(face: ReturnType<typeof at>, pose: FighterPose, eye: string) {
  face(black, 0, -1.4, 4.9, -0.3, 4.4, 0.4, 0.4, -0.5);
  if (pose.hurt) {
    face(black, 0.6, 1.4, 4.5, 0, 4.3, 1, 1.8, 2);
    face(black, 1.6, 3.3, 4.6, 3, 4.3, 4.6, 2, 4.2);
  } else {
    face(black, 0.7, -0.5, 4.6, 0, 4.4, 2, 1.9, 1.7);
    face(white, 1.2, 0.1, 4.2, 0.4, 4, 1.65, 2, 1.3);
    face(eye, 2.7, 0, 4, 0.3, 4, 1.7, 2.8, 1.4);
    face(black, 3.2, 0.1, 3.8, 0.2, 3.7, 1.6, 3.2, 1.5);
    face(black, 2, 4, 4.8, 3.4, 4.6, 4.1, 3, 4.4);
  }
}

export function armJoints(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, spread = 0) {
  const hand = near ? pose.hand : pose.offHand;
  // Turn the shoulders towards the viewer for the open two-weapon stance.
  const open = !!pose.weapon?.offTip || (!!pose.shortEdge &&
    pose.hand[0] > pose.shoulder[0] + 5 && pose.offHand[0] < pose.shoulder[0] - 5);
  const side = near === open ? 1 : -1;
  const base: Joint = [pose.shoulder[0] + side * (open ? 5.5 : 4), pose.shoulder[1] + 1];
  const bend = Math.max(0, 9 - Math.hypot(hand[0] - base[0], hand[1] - base[1]) * 0.42);
  const elbow: Joint = near && pose.elbow ? pose.elbow :
    [(base[0] + hand[0]) / 2 + (side === -1 ? -2 : 1) + side * spread, (base[1] + hand[1]) / 2 + bend];
  g.limb(p.outline, base, elbow, 3.7, 2.9);
  g.limb(p.outline, elbow, hand, 2.9, 2.1);
  return { hand, base, elbow };
}

export function grip(g: FighterInk, p: FighterPalette, [x, y]: Joint, pose: FighterPose) {
  const fist = at(g, x, y);
  const skin = pose.kurama ? p.accentGlow : p.skin;
  fist(black, -2.4, -1, -1, -2.6, 2.2, -2.3, 2.7, 1, 1, 2.6, -2.1, 1.7);
  fist(pose.kurama ? p.outfitPrimary : p.skinShadow, -2, -1, -0.6, -2, 2, -1.6, 2, 1, 0, 2, -1.7, 1);
  fist(skin, -1.8, -1, 0, -2.1, 2, -1.5, 1.7, 0.3, -1, 0.6);
  if (pose.seal) {
    g.limb(skin, [x, y], [x + 0.3, y - 5], 1.05, 0.7);
    g.box(black, x - 0.2, y - 5, 0.32, 3);
  }
}
