import type { FighterPalette, FighterPose, Joint } from '../../../engine/types';
import { armJoints, between, black, expression, faceBase, grip, legJoints, poseInk, torso, white } from '../../duelArt';
import { at } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean, golden: boolean) {
  const { hip, ankle, knee, shoe } = legJoints(g, pose, front);
  const cloth = front ? p.outfitPrimary : p.outfitShadow;
  const fold = front ? p.outfitShadow : '#772913';
  const cuff = between(knee, ankle, 0.47);
  g.limb(black, hip, knee, 5.3, 4.9);
  g.limb(black, knee, ankle, 4.9, 2.9);
  g.limb(p.boot, knee, ankle, 3.6, 2.5);
  g.limb('#ed4342', [cuff[0] + 1.8, cuff[1]], [ankle[0] + 1.6, ankle[1]], 0.65, 0.45);
  shoe(black, -3, -4, 2, -4, 4, -2, 7, -1, 7, 1, -3, 1);
  shoe('#f6c373', -2.7, -2, 6.7, -0.5, 6.8, 0.7, -2.7, 0.7);
  shoe(p.boot, -2.6, -4, 2, -4, 6.8, -1, 5, 0, -2.6, -0.5);
  shoe('#eb3f39', 0, -4, 1, -4, 6, -1, 5, -0.7, 0, -2.5);
  const [kx, ky] = knee;
  const [x, y] = cuff;
  g.limb(cloth, hip, knee, 5, 4.7);
  g.limb(cloth, knee, cuff, 4.8, 4.1);
  g.limb(p.accent, [hip[0] + 1, hip[1]], [kx + 2, ky], 2, 1.6);
  g.polygon(fold, hip[0] - 5, hip[1], hip[0] - 2, hip[1] + 1, kx, ky + 2,
    kx + 3, ky + 0.5, kx - 1, ky + 4, x + 2, y, x - 3, y, kx - 5, ky + 1);
  g.polygon(cloth, kx - 2, ky - 2, kx - 5.5, ky + 1, x - 2, y, kx - 3, ky + 1);
  const hem = at(g, x, y);
  hem(fold, -4, -2, 1, -0.3, 4.4, -2, 3.5, 1, -3.5, 1.2);
  hem('#f6be70', -3.4, 1, 3.1, 0.4, 3.1, 1.5, -3.3, 2);
  if (golden && front) {
    hem(fold, -2, -5, 0, -3, 3, -5, 1, -2, -2, -2);
    hem(p.skin, -1.7, -4.5, 0.7, -3.1, 2.3, -4.2, 0, -2.8, -1.4, -3.3);
  }
}

function gi(g: FighterInk, p: FighterPalette, pose: FighterPose, golden: boolean) {
  const { paint: draw, top: h } = torso(g, pose);
  const blue = p.outfitSecondary;
  draw(p.skinShadow, -6, h, -2, h - 4, 4, h - 4, 7, h, 6, h + 6, -5, h + 7);
  draw(p.skin, -2, h - 4, 4, h - 4, 6, h + 3, 0, h + 2);
  if (golden) {
    draw('#0d1224', -8, h - 1, -6, h - 4, -2, h, 0, h + 4, 6, h + 1, 8, h - 2,
      7, h + 5, 5, -5, 7, -3, 5, 1, -2, -1, -4, 2, -5, -1, -8, -2, -6, -6);
    draw(blue, -7, h, -4, h + 1, -3, h + 3, 1, h + 4, 6, h + 2, 7, h + 6,
      3, -6, 6, -4, 0, -2, -3, -3, -4, -1, -6, -4, -3, -6);
    draw('#5d80ac', -5, h + 2, 1, h + 5, 6, h + 3, 4, h + 6, 0, h + 7);
    draw('#5d80ac', -4, -5, 4, -7, 0, -5, -2, -4);
    draw(p.skin, -4, h + 6, -2, h + 7, -3, h + 9);
  } else {
    draw(p.outfitShadow, -8, h - 1, -3, h - 3, 6, h - 2, 8, h + 4, 6, -4, 7, -1, -7, 1);
    draw(p.outfitPrimary, -7, h - 2, 0, h - 2, 5, h - 1, 7, h + 4, 4, -5, 6, -3, -3, -2, -6, -5);
    draw(p.accent, -6, h - 1, -4, h - 2, 1, -5, -4, -8);
    draw(blue, -3, h - 2, 3, h, 6, h - 1, 2, h + 7);
    draw(p.boot, -1, h, 3, h + 1, 5.7, h - 1, 4, h + 2, 2, h + 3);
    draw(p.outfitShadow, -4, h + 1, 2, h + 7, 5, h + 3, -1, -2, 1, h + 7);
    // The brush strokes are built in local coordinates so the crest turns with the gi.
    const mark = [3.7, h + 6];
    const plate = (color: string, r: number) => draw(color, mark[0] - r, mark[1], mark[0] - r * 0.7, mark[1] - r,
      mark[0] + r * 0.6, mark[1] - r, mark[0] + r, mark[1], mark[0] + r * 0.6, mark[1] + r, mark[0] - r * 0.6, mark[1] + r);
    plate(black, 2.9);
    plate(white, 2.5);
    draw(black, 2, h + 5, 2.6, h + 4, 2.6, h + 8, 2, h + 8);
    for (const dy of [4.2, 5.8, 7.2]) draw(black, 3, h + dy, 5.5, h + dy, 5.6, h + dy + 0.55, 3, h + dy + 0.55);
    draw(black, 4, h + 4, 4.6, h + 4, 3.8, h + 6.3, 3.2, h + 6);
    draw(black, 3, h + 6, 5.2, h + 6, 5.2, h + 7.8, 4.6, h + 7.8, 4.6, h + 6.6, 3.6, h + 6.6, 3.6, h + 7.8, 3, h + 7.8);
  }
  draw(p.boot, -7, -3, 6, -4, 6, 0, -6, 0.5);
  draw(blue, -7, -3, 6, -3.6, 5, -2.4, -6, -1.1);
  draw(blue, 3, -3, 5, -1, 4 - pose.wind * 0.3, 6, 2, 4, 2, 0, -3, 4, 0, -2);
}

function hair(g: FighterInk, p: FighterPalette, pose: FighterPose, golden: boolean) {
  const { face } = faceBase(g, p, pose);
  const shade = golden ? '#d47113' : '#080812';
  face(shade, -6, 4, -11, 3, -8, 1, -12, -4, -6, -8, 2, -8, 6, -4, 5, 0, 3, -2, 1, 0, -3, 0, -5, -1);
  const tips: Joint[] = golden ? [[-14, -6], [-13, -13], [-8, -17], [-3, -19], [2, -22], [6, -16], [12, -15], [9, -9]]
    : [[-14, 4], [-17, -1], [-18, -7], [-12, -13], [-5, -17], [5, -14], [13, -8], [11, -3]];
  tips.forEach(([x, y], i) => {
    const dx = (i - 4) * 1.42, dy = -5 + (i < 3 ? (3 - i) * 2 : 0);
    face(shade, dx - 5, dy + 1, (x + dx) / 2 - 2, (y + dy) / 2 - 1, x, y,
      (x + dx) / 2 + 3, (y + dy) / 2, dx + 3, dy + 3);
    face(p.hair, dx - 4, dy, x * 0.88, y * 0.89, (x + dx) / 2 + 2, (y + dy) / 2, dx + 2, dy + 2);
    face(p.hairHighlight, dx - 3.1, dy - 1, x * 0.85, y * 0.84, dx - 1, dy - 2);
  });
  face(p.hair, -8, -3, -5, -8, 4, -7, 6, -4, 3, -3, 0, -4, -3, -1, -4, 1, -5, -3);
  if (golden) {
    face(shade, -5, -3, -2, -4, 2, -2, 5, -5, 6, -4, 3, -1.5, 1, -1, -3, -3.5);
    face(p.hairHighlight, -2, -7, 0, -3, -1, -3.5, 4, -4, 2, -6, 6, -9, 4, -5, 1, -2);
    face(p.hair, 3, -6, 7, -5, 7, -2, 5, 1, 5, -2);
    face(p.skinShadow, 0, 2.2, 2, 1.8, 0, 2.8, 1, 3.5, -1, 3.3);
  } else {
    face(shade, -5, -5, 5, -5, 7, -3, 6, 0, 4, -2, 2, -0.5, 1, -3, -2, 1, -1, -2, -5, 0);
    face(p.hairHighlight, -5, -5, -2, -6, -3, -5, 0, -6, -1, -4);
  }
  expression(face, pose, golden ? '#00c4ab' : black);
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, golden: boolean) {
  const { base, elbow, hand } = armJoints(g, p, pose, near);
  const skin = near ? p.skin : p.skinShadow;
  g.limb(p.skinShadow, base, elbow, 3.5, 2.5);
  g.limb(skin, base, between(base, elbow, 0.76), 3.1, 2.4);
  g.limb(skin, elbow, hand, 2.55, 1.5);
  if (golden) {
    const torn = at(g, ...base, Math.atan2(elbow[1] - base[1], elbow[0] - base[0]));
    torn(p.outfitSecondary, -2, -4, 1, -4, 0, 0, 3, -1, 1, 3, 4, 4, -2, 4);
    torn('#6484ae', -1, -3, 1, -3, -1, 2);
  } else {
    g.limb(p.outfitSecondary, base, between(base, elbow, 0.34), 3.9, 3.4);
    g.limb(p.outfitPrimary, base, between(base, elbow, 0.15), 4.1, 3.85);
  }
  g.limb(p.boot, between(elbow, hand, 0.53), hand, 2.35, 1.9);
  g.limb(p.outfitSecondary, between(elbow, hand, 0.55), between(elbow, hand, 0.74), 2.25, 2.2);
  grip(g, p, hand, pose);
  if (pose.gesture === 'palm') {
    const palm = at(g, ...hand, hand[1] < -47 ? -1 : near ? 0 : 0.6);
    palm(skin, -2, 0, -2, -4, -1, -3, 0, -6, 0.6, -4, 2, -5, 2, 0, 1, 2);
  }
}

export function paint(pose: FighterPose, p: FighterPalette, golden: boolean) {
  const g = poseInk([pose.frontFoot, pose.hand, pose.offHand], -72);
  leg(g, p, pose, false, golden);
  const together = pose.gesture === 'palm' && Math.abs(pose.hand[0] - pose.offHand[0]) < 10;
  if (!together) arm(g, p, pose, false, golden);
  leg(g, p, pose, true, golden);
  gi(g, p, pose, golden);
  hair(g, p, pose, golden);
  if (together) arm(g, p, pose, false, golden);
  arm(g, p, pose, true, golden);
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
