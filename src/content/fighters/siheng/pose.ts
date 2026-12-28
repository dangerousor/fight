import type { FighterPalette, FighterPose } from '../../../engine/types';
import { armJoints, between, black, faceBase, grip, legJoints, poseInk, torso, white } from '../../duelArt';
import type { FighterInk } from '../../pixelPainter';

function trousers(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean) {
  const { knee, hip, ankle, shoe, kx, ky } = legJoints(g, pose, front);
  const fabric = front ? p.outfitPrimary : p.outfitShadow;
  g.limb(p.outline, hip, knee, 4.3, 3.3);
  g.limb(p.outline, knee, ankle, 3.5, 2.6);
  g.limb(fabric, hip, knee, 3.9, 3.15);
  g.limb(fabric, knee, ankle, 3.15, 2.45);
  g.polygon(p.outfitSecondary, hip[0] + 2, hip[1], kx + 3, ky - 1, kx, ky + 1, kx + 1, ky - 2);
  g.polygon(p.outfitShadow, kx - 2, ky, kx + 1, ky + 1, ankle[0] - 1, ankle[1]);
  shoe(black, -2.9, -4, 1.7, -3, 6.7, -0.6, 6, 1, -3, 1);
  shoe('#494557', 0, -3, 6, -1, 2, -1);
  shoe(p.outfitSecondary, -3, -6, 2, -4, -1, -4);
}

function uniform(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const { paint: cloth, top: h } = torso(g, pose);
  cloth(p.outfitShadow, -7, h - 2, 5, h - 2, 7, h + 2, 5, -3, 7, 4, -10 - pose.wind * 0.4, 5, -5, -1);
  cloth(p.outfitPrimary, -6, h, 6, h, 5, -4, 6, 2, -7 - pose.wind * 0.3, 4, -4, -4);
  cloth(p.outfitSecondary, -7, h + 2, 2, h + 1, 5, h, -1, h + 4);
  cloth(p.outfitSecondary, -6, -6, 2, -3, -6, -4);
  cloth(p.outline, 1, h + 1, 3, h + 1, 2.3, -9, 3.2, 2, 2.3, 3);
  cloth(p.accent, -3, h - 3, 2, h - 5, 7, h - 2, -2, h - 1);
}

function head(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const { face } = faceBase(g, p, pose);
  face('#988fb5', -6, 4, -8, 0, -10, 1, -8, -4, -11, -7, -8, -7, -9, -11,
    -3, -9, -4, -14, 0, -11, 4, -14, 3, -10, 9, -12, 7, -7, 11, -7, 7, -3, 8, -1, 4, -2, -1, -1, -4, 0);
  for (let i = 0; i < 8; i++) {
    const x = i * 1.8 - 7;
    const h = (awake ? -8 : -11) - Math.sin(i * 2.1) * 2;
    face(p.hair, x - 2, -3, x - 3, -7, x * 1.65 + 1, h, x + 2.1, -7, x + 1, -2);
    face(p.hairHighlight, x - 1, -5, x * 1.65 + 1, h, x + 1.5, -6);
  }
  if (awake && pose.gesture !== 'uncover') {
    face('#707194', 0, -1.6, 4.8, -1, 5, -0.3, 0.5, -0.8);
    face(black, 0, -0.6, 5, -0.1, 4.3, 2, 1.4, 1.6);
    if (!pose.hurt) {
      face(white, 0.9, -0.1, 4.7, 0.4, 4, 1.7, 1.4, 1.2);
      face('#009df9', 2.4, -0.2, 4.3, 0.2, 4.1, 1.7, 2.5, 1.5);
      face('#91ffff', 2.5, 0, 3.8, 0.2, 4, 1, 2.8, 1);
    }
    face(p.hair, -7, -5, 5, -6, 8, -1, 5, -3, 4, 0, 3, -3, 0, 2, 0, -2, -2, 1, -3, -2, -5, 3);
    face(p.hairHighlight, -6, -6, -1, -7, 1, -4, -2, -5, -3, 0, -4, -4, -6, 1);
  } else {
    const y = pose.gesture === 'uncover' ? -2.5 : 0;
    face('#080915', -7, y - 2, 0, y - 3.5, 6, y - 2.5, 6.5, y + 0.6, 4.2, y + 2.3, 0.3, y + 2, -5, y + 0.6);
    face('#393752', -6, y - 1.2, 0, y - 3, 5, y - 2.5, 0, y - 1);
    face('#58516c', -2, y, 3, y + 0.5, 1, y + 1.1);
  }
  face('#7e4744', 1, 3.2, 4.5, 3.4, 3, 4.2);
  face(p.outfitShadow, -8, 1, -4, 4, 2, 6, 7, 5, 6, 10, -5, 10);
  face(p.outfitSecondary, -7, 2.3, 2, 6, 1, 7, -6, 5);
  face(p.accent, -7, 2.3, -1, 4.8, -5, 4.1);
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean) {
  const { base, elbow, hand } = armJoints(g, p, pose, near);
  const color = near ? p.outfitPrimary : p.outfitShadow;
  const cuff = between(elbow, hand, 0.81);
  g.limb(color, base, elbow, 3.95, 3.45);
  g.limb(color, elbow, cuff, 3.55, 2.85);
  g.limb(p.outfitSecondary, [base[0] - 1, base[1] - 2], [elbow[0] - 2, elbow[1]], 1.1, 0.46);
  g.limb(p.outfitSecondary, between(elbow, hand, 0.72), cuff, 2.8, 2.48);
  grip(g, p, hand, pose);
  if (!near) return;
  const [x, y] = hand;
  if (pose.gesture === 'palm') {
    g.limb(p.skin, hand, [x - 1, y - 5], 2.1, 1.2);
    g.limb(p.skin, [x + 1, y], [x + 3, y - 2], 1, 0.75);
  } else if (pose.gesture === 'point' || pose.gesture === 'uncover') {
    g.limb(p.skin, hand, [x + 1, y - 6], 1.2, 0.8);
    g.limb(p.skin, [x + 2, y - 1], [x + 4, y - 3], 0.85, 0.6);
  } else if (pose.gesture === 'flick') {
    g.limb(p.skin, hand, [x + 6, y - 1], 1, 0.78);
    g.limb(p.skin, hand, [x + 2, y - 4], 0.95, 0.77);
  } else if (pose.gesture === 'domain') {
    g.limb(p.skinShadow, [x - 1, y], [x + 2, y - 7], 1.1, 0.76);
    g.limb(p.skin, [x + 1, y], [x, y - 7], 1.1, 0.74);
  }
}

export function paint(pose: FighterPose, p: FighterPalette, awake: boolean) {
  const g = poseInk([pose.frontFoot, pose.hand, pose.offHand], -68);
  trousers(g, p, pose, false);
  arm(g, p, pose, false);
  trousers(g, p, pose, true);
  uniform(g, p, pose);
  head(g, p, pose, awake);
  arm(g, p, pose, true);
  if (pose.gesture === 'uncover') {
    const [x, y] = pose.hand;
    g.polygon(black, x, y, x - 6, y + 1, x - 18, y - 3, x - 11, y - 4, x - 5, y - 2);
  }
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
