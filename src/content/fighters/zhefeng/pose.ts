import type { FighterPalette, FighterPose, Joint } from '../../../engine/types';
import { armJoints, between, black, expression, faceBase, grip, legJoints, poseInk, steel, white } from '../../duelArt';
import { at, ring } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean) {
  const { x, y, hip, ankle, knee, kx, ky, shoe } = legJoints(g, pose, front);
  const cloth = front ? p.outfitPrimary : p.outfitShadow;
  const crease = front ? p.outfitSecondary : p.outfitPrimary;
  g.limb(white, [x, y - 6], ankle, 2.1, 1.9);
  shoe(black, -3, -3, 1, -4, 3, -2, 6, -1, 6, 1, -3, 1);
  shoe(white, -2, -4, 1, -4, 3, -2, 5.6, -1, 5, 0, -2, 0);
  shoe(black, -2, -2, 0, -2.5, 2, -1, 4, -1.8, 2, 0.3);
  // The pleats open at the ankle, not at the hip like a short coat.
  const hem = Math.min(-3, y - 3);
  const trailing = front ? 0 : Math.max(0, pose.wind * 0.38);
  g.limb(cloth, hip, knee, 5.4, 5.6);
  g.polygon(cloth, hip[0] - 4, hip[1] - 2, kx - 6, ky - 1, x - 7 - trailing, hem - 2,
    x - 5, hem + 0.5, x + 4, hem + 0.5, x + 6, hem - 1, kx + 5, ky - 3, hip[0] + 5, hip[1] - 1);
  g.polygon(crease, hip[0] + 1, hip[1] - 1, kx + 4, ky - 3, x + 4, hem - 1, kx + 1, ky - 2);
  g.polygon(p.outfitShadow, hip[0], hip[1], kx - 1, ky - 3, x - 2, hem, x + 0.5, hem - 1, kx + 1, ky);
  g.polygon(crease, kx - 5, ky, x - 6 - trailing, hem - 2, x - 3, hem - 1);
}

function shihakusho(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const [x, y] = pose.hip;
  const [sx, sy] = pose.shoulder;
  const cloth = at(g, x, y, Math.atan2(sx - x, y - sy));
  const h = -Math.hypot(sx - x, sy - y);
  cloth(p.outfitShadow, -8, h - 1, 6, h - 2, 8, h + 3, 5, -2, 7, 3, -7, 4, -6, -4);
  cloth(p.outfitPrimary, -6, h, 6, h - 1, 7, h + 4, 5, -4, -4, -1);
  cloth(p.outfitSecondary, -6, h + 2, 1, -5, 6, -8, -2, -3);
  cloth(white, -3, h - 3, 2, h + 4, 5, h - 3, 2, h + 7);
  cloth(p.skinShadow, -2, h - 4, 4, h - 4, 2, h + 2);
  if (pose.shortEdge) {
    cloth('#b2bbd1', -9, h - 4, -4, h - 6, 7, 0, 4, 0, -7, h + 1, -10, h);
    cloth(white, -8, h - 4, -4, h - 6, 7, -1, 3.5, 0);
    cloth(white, 5, h - 5, 8, h - 3, -3, 0, -7, 0);
    cloth(p.accent, -8, h - 3, -5, h - 3, -3, h + 1, -6, h + 2);
    cloth(white, -8, h - 2, -5, h - 2, -5, h - 1, -8, h - 1);
    const tail = -14 - pose.wind;
    const belt = at(g, x, y);
    belt('#b9bed0', -3, -3, -11, 1, tail, 9, tail + 4, 8, tail + 3, 13, -6, 6);
    belt(white, -4, -2, -10, 1, tail, 9, -11, 6, -8, 8);
    belt(white, 3, -1, 10, 3, 14, 9, 9, 6, 6, 7);
  } else {
    cloth(p.accent, -6, h - 2, -3, h - 2, 6, -4, 5, -2, 2, -3);
    for (let i = 0; i < 6; i++) {
      const u = -5 + i * 1.6, v = h + i * 1.9;
      cloth('#f97657', u, v, u + 1.8, v - 1, u + 2, v, u + 0.5, v + 0.6);
    }
  }
  cloth('#c4c3cb', -7, -3, 6, -4, 6, 0, -6, 1);
  cloth(white, -7, -3, 6, -4, 6, -2, -6, -0.5);
  cloth(white, 2, -2, 4, -1, 5, 4, 3, 3, 2, 1, 1, 4, -1, 4);
}

function head(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const { face } = faceBase(g, p, pose);
  face('#b44d17', -5, 4, -6, 1, -8, 2, -7, -1, -9, -1, -7, -3, -10, -4, -7, -5, -9, -8,
    -5, -7, -7, -10, -3, -9, -4, -12, -1, -10, 1, -12, 2, -10, 5, -11, 5, -9, 8, -9, 6, -7,
    9, -6, 7, -5, 8, -3, 6, -3, 6, 0, 4, -3, 3, -1, 2, -3, 0, 0, 0, -3, -2, 0, -3, -1);
  face(p.hair, -7, 0, -6, -2, -8, -4, -6, -4, -8, -7, -4, -6, -6, -9, -2, -8, -3, -11,
    0, -9, 1, -11, 2, -9, 4, -10, 4, -8, 7, -8, 5, -7, 8, -6, 6, -5, 7, -4, 5, -4, 5.5, -1,
    4, -4, 3, -2, 2, -4, 0, -1, 0, -4, -3, -1, -3, -3, -5, 2, -5, -1);
  face(p.hairHighlight, -8, -7, -4, -6, -6, -9, -2, -8, -3, -11, 0, -9, 3, -9, 0, -8, 4, -7, -2, -6, -5, -4);
  face('#ffdb8a', -5, -8, -1, -7, -4, -6);
  expression(face, pose, '#71371c');
  if (pose.hurt) return;
  if (pose.finisher === 'horn') {
    face('#ebe7d9', -8, -5, -4, -8, -6, -11, 0, -9, 1, -11, 2, -6, -1, -1, -3, -4, -5, 2, -6, -5);
    face(black, -0.3, -2, 2, -2, 2, 1, 3, 4, 0.6, 3, -1, 1, -3, 0, -1, 0.1, -1.3, -1);
    face(black, 0.3, -5, 4, -7, 8, -12, 13, -18, 17, -25, 16, -16, 12, -10, 5, -3);
    face('#ffeecf', 1, -5, 6, -9, 12, -16, 16.5, -23, 15, -16, 12, -11, 5, -4);
    face(steel, 2, -4, 10, -12, 15, -19, 12, -11, 5, -4);
    face('#ffbd34', 2, 0, 4, 0.3, 3, 1.6);
  }
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean) {
  const { base, elbow, hand } = armJoints(g, p, pose, near);
  const [x, y] = base;
  const w = between(elbow, hand, 0.27);
  const cloth = near ? p.outfitPrimary : p.outfitShadow;
  g.limb(near ? p.skin : p.skinShadow, elbow, hand, 2.5, 1.75);
  g.limb(black, between(elbow, hand, 0.7), hand, 2.2, 1.8);
  g.limb(cloth, base, elbow, 3.7, 4.4);
  const drop = Math.min(-2, elbow[1] + 6);
  g.polygon(cloth, x - 4, y - 1, x + 3, y - 2, w[0] + 3, w[1] - 3, w[0] + 2, w[1] + 3,
    elbow[0] - 2, drop, elbow[0] - 6, drop - 2);
  g.polygon(p.outfitSecondary, x - 3, y - 2, x, y - 2, w[0] + 1, w[1] - 1, elbow[0] - 2, elbow[1] - 1);
  g.polygon(near ? white : steel, w[0] + 3, w[1] - 3, w[0] + 3, w[1] + 2, elbow[0] - 2, drop,
    w[0] + 1.5, w[1] + 1);
  if (near) {
    if (pose.shortEdge) {
      g.polygon(white, x - 5, y, x - 4, y - 5, x + 1, y - 5, x + 4, y - 1, x, y + 2);
      g.polygon(p.accent, x - 4, y - 1, x - 3, y - 4, x + 1, y - 4, x + 3, y - 1, x, y + 1);
      g.box(white, x - 2, y - 4, 0.7, 4);
    } else {
      g.limb(p.accent, [x - 1, y - 3], [x + 2, y + 4], 1.2, 1.1);
    }
  }
}

function chain(g: FighterInk, [x, y]: Joint, wind: number) {
  for (let i = 0; i < 5; i++) {
    const dx = x - wind * i * 0.11, dy = y + i * 1.5;
    ring(g, dx, dy, 0.9, black, 0.48);
    g.box(steel, dx - 0.7, dy - 0.6, 0.55, 0.95);
  }
}

function wrappedBlade(g: FighterInk, pose: FighterPose) {
  const [x, y] = pose.shoulder;
  const grip: Joint = [x - 13, y - 18], guard: Joint = [x - 6, y + 1];
  g.limb(black, grip, guard, 1.35, 1.6);
  g.limb(steel, grip, [grip[0] + 0.6, grip[1] + 1], 1.4, 1.3);
  chain(g, [grip[0] - 1.6, grip[1]], pose.wind);
  const cloth = at(g, ...guard, -0.54);
  cloth('#9e9998', -2, 0, 3, 0, 7, 32, 4, 40, 0, 35, -2, 12);
  cloth('#f6efe1', -1, 1, 3, 0, 6.6, 31, 4, 39, 2, 29);
  for (let i = 8; i < 34; i += 4) cloth('#8e8987', 0, i, 6, i - 3, 6, i - 2, 0, i + 1);
}

function zangetsu(g: FighterInk, pose: FighterPose, hand: Joint, tip: Joint, short = false) {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1];
  const length = Math.hypot(dx, dy);
  const paint = at(g, ...hand, Math.atan2(dy, dx));
  const base = short ? -5 : pose.shortEdge ? -8 : -12;
  paint(black, base, -1.4, 5, -1.4, 5, 1.4, base, 1.4);
  if (pose.finisher === 'tensa' || pose.finisher === 'innerBlade') {
    paint(white, base, -0.8, 4, -0.8, 4, 0.8, base, 0.8);
    paint('#070718', 1, -6, length, -4, length - 10, 4, 3, 5, 0, 2);
    paint(steel, 1, 4, length - 9, 1, length, -4, length - 9, 4, 3, 5);
    if (pose.finisher === 'tensa') {
      paint(white, 1, -7, length, -4, length - 7, -2, 4, -3, 7, 2, length - 8, 1, length, -4,
        length - 7, 5, 3, 7, -1, 3);
      paint('#a4d9ff', 3, 6, length - 8, 3, length - 7, 5, 3, 7);
      for (let i = 1; i < 10; i++) {
        const x = base + (length + 4) * i / 10;
        paint(black, x - 3, -7, x + 3, -7, x + 3, -5, x - 3, -5);
        paint(steel, x - 1, -6.6, x + 1, -6.6, x + 1, -5.4, x - 1, -5.4);
      }
    }
    return;
  }
  if (!pose.shortEdge) {
    paint('#363643', base, -0.9, 4, -0.9, 4, 0.7, base, 0.7);
    paint(steel, base, -1.4, base + 1, -1.4, base + 1, 1.4, base, 1.4);
    for (let i = base + 2; i < 4; i += 2) paint(black, i, -1, i + 1, -1, i + 2, 1, i + 1, 1);
    paint(black, 2, -4, 5, -5, 4, -2, 5, 4, 2, 5);
    if (pose.sweep) {
      paint('#080912', 3, -3.2, length - 8, -2, length, -2.8, length - 4, 0.6, 3, 3);
      paint('#515465', 5, -2.6, length - 6, -1.8, 13, -1.5);
      paint(white, 4, 1, length - 7, -0.6, length, -2.8, length - 4, 0.6, 4, 3);
    } else {
      paint('#080912', 4, -1.6, length - 8, -1.6, length, -3, length - 3, 0, 4, 2);
      paint('#515465', 5, -1, length - 4, -1.6, 15, 0);
      paint('#ccd7e9', 5, 1, length - 5, -0.7, length, -3, length - 3, 0, 4, 2);
    }
    chain(g, [hand[0] + dx * base / length, hand[1] + dy * base / length], pose.wind);
    return;
  }
  paint(white, base, -1.1, 4, -1.3, 4, 1.3, base, 1.1);
  for (let i = base; i < 3; i += 2) paint('#89898e', i, -1, i + 0.6, -1, i + 2, 1, i + 1.4, 1);
  const w = short ? 2.9 : 4.4;
  paint('#080914', 2, -w, length - 8, -w, length, -2, length - 7, w - 1, 4, w, 1, 2);
  paint('#222c40', 3, -w + 0.4, length - 9, -w + 0.5, length - 1, -2, length - 10, 0, 4, 0);
  paint('#586177', 3, 1, length - 8, 0, length, -2, length - 8, w - 1, 3, w);
  paint('#eff6ff', 3, w - 0.7, length - 8, 1.5, length, -2, length - 7, w - 1, 3, w);
  paint(black, 4, -2, length * 0.61, -2, length * 0.5, -0.3, 4, -0.3);
  paint('#657085', 4, -2, length * 0.61, -2, 5, -1.6);
}

export function paint(pose: FighterPose, p: FighterPalette): HTMLCanvasElement {
  const g = poseInk([pose.edge, pose.shortEdge], pose.finisher === 'horn' ? -74 : -65);
  if (pose.sheathed) wrappedBlade(g, pose);
  leg(g, p, pose, false);
  const rearHidden = pose.offHand[0] < pose.shoulder[0] - 4;
  if (rearHidden) {
    arm(g, p, pose, false);
    if (pose.shortEdge) zangetsu(g, pose, pose.offHand, pose.shortEdge, true);
    grip(g, p, pose.offHand, pose);
  }
  leg(g, p, pose, true);
  shihakusho(g, p, pose);
  head(g, p, pose);
  if (!rearHidden) {
    arm(g, p, pose, false);
  }
  if (pose.edge && !pose.sheathed) zangetsu(g, pose, pose.hand, pose.edge);
  if (!rearHidden) {
    if (pose.shortEdge) zangetsu(g, pose, pose.offHand, pose.shortEdge, true);
    grip(g, p, pose.offHand, pose);
  }
  arm(g, p, pose, true);
  grip(g, p, pose.hand, pose);
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
