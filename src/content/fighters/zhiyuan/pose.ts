import type { FighterPalette, FighterPose, Joint } from '../../../engine/types';
import { armJoints, between, black, expression, faceBase, grip, legJoints, poseInk, steel, white } from '../../duelArt';
import { at, ring } from '../../equipment';
import type { FighterInk } from '../../pixelPainter';

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean, awake: boolean) {
  const { hip, ankle, knee, kx, ky, shoe } = legJoints(g, pose, front);
  const cloth = awake && !pose.kurama ? p.outfitSecondary : p.outfitPrimary;
  const shade = awake && !pose.kurama ? '#100f1b' : p.outfitShadow;
  const boot = awake ? p.outfitShadow : p.boot;
  const calf = between(knee, ankle, 0.47);
  g.limb(p.outline, hip, knee, 4.7, 3.8);
  g.limb(p.outline, knee, ankle, 3.7, 2.9);
  g.limb(front ? cloth : shade, hip, knee, 4.3, 3.4);
  g.limb(front ? cloth : shade, knee, calf, 3.45, 3.15);
  g.polygon(front ? shade : cloth, hip[0] - 3, hip[1], kx + 1, ky - 1, kx - 2, ky + 2, kx - 4, ky);
  g.limb(boot, calf, ankle, 3, 2.4);
  if (awake) {
    g.limb(p.outfitPrimary, [calf[0] + 0.6, calf[1]], ankle, 2.4, 2);
    if (pose.kurama) g.limb(black, hip, ankle, 0.65, 0.65);
    for (const t of [0.25, 0.5]) {
      const [u, v] = between(calf, ankle, t);
      g.box(p.outfitShadow, u - 2, v, 4, 0.4);
    }
  } else if (front) {
    const wrap = at(g, ...between(hip, knee, 0.62), Math.atan2(ky - hip[1], kx - hip[0]));
    wrap('#eef1ea', -1.8, -3.9, 1.8, -3.6, 1.8, 3.6, -1.8, 3.9);
    wrap(black, -0.55, -3.8, 0.55, -3.8, 0.55, 3.8, -0.55, 3.8);
    wrap(p.boot, -3, 1.7, 2, 1.5, 2.5, 3.9, -3, 4);
    wrap('#595565', -3, 1.7, -2, 1.7, -2, 3.8, -3, 4);
  }
  shoe(boot, -3, -4, 2, -4, 4, -1, 6, 0, 5, 1, -3, 1);
  shoe(awake ? p.outfitPrimary : '#424254', -2, -4, 2, -4, 3, -1, -2, 0);
  shoe(awake ? p.accentGlow : p.skin, 3, -2, 5, -1, 5.5, 0, 2, 0);
}

function cloak(g: FighterInk, p: FighterPalette, pose: FighterPose) {
  const [x, y] = pose.shoulder;
  const tail = -23 - pose.wind * 0.65;
  const hem = Math.min(-y - 2, 25 - pose.wind);
  const fabric = at(g, x, y);
  fabric(p.outfitShadow, -4, -4, -10, 6, -19, hem - 5, tail - 5, hem - 2, tail, hem + 1,
    -14, hem - 1, -17, hem + 2, -6, 17, 0, 8);
  fabric(p.outfitPrimary, -4, -4, -10, 6, -17, hem - 6, tail - 3, hem - 2, -12, hem - 3, -4, 13);
  fabric(p.accentGlow, -4, 0, -10, 11, tail + 4, hem - 4, -13, hem - 7);
  fabric(black, -5, 3, -10, 12, tail, hem, -13, hem - 5);
  fabric(p.outfitPrimary, 2, -4, 8, -3, 7, 10, 12, hem, 5, 16, 1, 15);
  if (pose.kurama) {
    fabric(black, -8, 5, -12, 2, -18, 0, -15, 5, tail - 1, 4, -19, 11, -9, 10);
    fabric(p.accentGlow, -9, 11, tail - 7, 19, -18, 12, -25, 13, -16, 8);
  }
}

function shinobi(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const [x, y] = pose.hip;
  const [sx, sy] = pose.shoulder;
  const c = at(g, x, y, Math.atan2(sx - x, y - sy));
  const h = -Math.hypot(sx - x, sy - y);
  c(p.outline, -8, h - 1, 5, h - 2, 7, h + 3, 6, -1, 7, 1, -7, 1);
  c(p.outfitPrimary, -7, h, 5, h - 1, 6, h + 4, 5, 0, -6, 0);
  if (awake) {
    c(p.outfitPrimary, -9, h - 6, -4, h - 5, 1, h, 7, h - 5, 8, h - 1, 5, h + 5, -6, h + 4);
    c(p.accentGlow, -8, h - 5, -4, h - 4, -3, h + 5, -5, h + 8);
    c(black, -4, h - 3, 5, h - 4, 4, h + 4, 5, 2, -3, 2, -2, h + 3);
    c(p.outfitPrimary, 2, h, 2.6, h, 2.6, -2, 2, -2);
    for (const u of [-2, 0, 2, 4]) {
      c(p.accentGlow, u - 0.5, h + 2, u + 0.6, h + 2, u + 0.5, h + 3, u - 0.5, h + 4);
    }
    g.dot(black, x + 1.5, y - 2, 3.6);
    ring(g, x + 1.5, y - 2, 2.6, p.outfitPrimary, 0.45);
    if (pose.kurama) ring(g, x + 1.5, y - 2, 1.5, p.outfitPrimary, 0.35);
  } else {
    c(p.outfitShadow, -7, h + 2, 3, -5, -3, -6, 4, -2, -6, -3);
    c(p.outfitSecondary, -7, h, -6, h - 4, 5, h - 4, 6.5, h + 5, 2, h + 6, -7, h + 4);
    c('#535363', -5, h - 4, 4, h - 4, 0, h - 2, -5, h - 1);
    c(black, 3, h - 2, 4, h - 2, 4, -1, 3, -1);
    c(steel, 3, h - 1, 3.5, h - 1, 3.5, h + 4, 3, h + 4);
    c(black, -7, -3, 6, -2, 6, 0, -6, -1);
    c('#8f7772', -6, -4, -10, -4, -11, 2, -6, 3, -5, 1);
    c('#d9b9a0', -10, -3, -6, -3, -7, 1, -10, 0);
    c('#967970', -10, -2, -6, -2, -7, -1, -10, -1);
  }
}

function head(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const { face, x, y } = faceBase(g, p, pose);
  const band = awake ? p.outfitShadow : black;
  const tail = -23 - pose.wind * 0.6;
  face(band, -7, -3, -14, -4, tail, 2 - pose.wind, -14, -2);
  face(awake ? p.outfitPrimary : '#363743', -6, -3, -13, 2, tail - 3, 9 - pose.wind, -15, 2, -10, -3);
  face(awake ? p.outfitShadow : '#bc7814', -6, 2, -10, 0, -8, -3, -12, -4, -8, -6, -11, -9,
    -6, -9, -7, awake ? -15 : -12, -3, -10, -2, -14, 1, -11, 5, -14, 5, -10, 9, awake ? -15 : -11,
    7, -7, 10, -7, 7, -4, 9, -2, 5, -1, -3, -2);
  face(p.hair, -6, 1, -9, 0, -7, -4, -10, -4, -7, -6, -10, -8, -5, -8, -6, awake ? -13 : -11,
    -3, -9, -2, -13, 1, -10, 4, -13, 4, -9, 8, awake ? -13 : -10, 6, -6, 9, -6, 6, -4, 7, -3, -4, -3);
  face(p.hairHighlight, -6, -8, -3, -8, -2, -12, 0, -9, 4, -12, 2, -8, 6, -8, 1, -6, -3, -7);
  face(band, -8, -5, 6, -6, 6, -1.4, -7, -0.5);
  face(awake ? p.accentGlow : steel, -1.5, -5, 5.5, -5.4, 5.5, -2, -1.5, -1.8);
  face(white, -1, -5, 1.1, -5, 0, -2, -1.5, -2);
  face(band, 0.4, -2.4, 1.1, -4, 2.5, -4.5, 4, -4.1, 4.6, -5, 4.6, -4, 3.5, -3.5, 3, -2.4);
  face(awake ? p.accentGlow : steel, 1.5, -2.8, 2, -4, 3.1, -3.8, 3, -2.9);
  face(p.hair, -6, -7, -3.5, -6.4, -2.8, 0, -5, -3);
  for (let i = 0; i < 3; i++) {
    const v = 0.7 + i * 1.26;
    face(awake ? black : '#75422d', -2.1, v, 1.2, v + 0.55, -1.9, v + (awake ? 1.1 : 0.6));
  }
  expression(face, pose, awake ? '#ca5212' : '#1788d2');
  if (pose.hurt) return;
  if (pose.finisher === 'sage') {
    face('#e95019', -0.7, -1.6, 4.8, -1, 5, 2.4, 0.5, 2.1);
    face('#fff082', 0.6, -0.5, 4.4, 0, 4, 1.8, 1.7, 1.7);
    face(black, 1.8, 0.2, 4.4, 0.3, 4.1, 1.1, 2, 1);
  }
  if (pose.weapon?.offTip) {
    face(black, 0, 3, 10, 3, 9, 1.4, 16, 4, 9, 6.6, 10, 4.7, 0, 4.4);
    face(steel, 1, 3.5, 8, 3.5, 7, 4.3, 1, 4.2);
    ring(g, x, y + 3.8, 1.3, black, 0.5);
  }
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, awake: boolean) {
  const { base, elbow, hand } = armJoints(g, p, pose, near);
  const [x, y] = base;
  const cuff = between(elbow, hand, 0.42);
  const cloth = awake ? p.outfitPrimary : near ? '#373747' : p.outfitSecondary;
  g.limb(cloth, base, elbow, 3.4, 2.55);
  g.limb(cloth, elbow, hand, 2.55, 1.85);
  g.limb(awake ? p.accentGlow : '#575565', [x, y - 2], [elbow[0], elbow[1] - 1], 1, 0.45);
  if (awake) {
    g.limb(pose.kurama ? p.accentGlow : black, cuff, hand, 2.55, 2);
    if (pose.kurama) g.limb(black, elbow, hand, 0.65, 0.6);
  }
  if (near) {
    g.dot(awake ? black : p.accent, x, y, 2.7);
    ring(g, x, y, 1.65, awake ? p.outfitPrimary : '#f08a76', 0.42);
    if (!awake) g.box('#ffb8a0', x - 0.5, y - 1.6, 0.6, 2);
  }
}

function tool(g: FighterInk, hand: Joint, tip: Joint, staff: boolean) {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1];
  const blade = at(g, ...hand, Math.atan2(dy, dx));
  const length = Math.hypot(dx, dy);
  if (staff) {
    blade('#ffb51b', -9, -1.45, length, -1.45, length, 1.45, -9, 1.45);
    blade('#0b0a12', -9, -1.1, length, -1.1, length, 1.1, -9, 1.1);
    blade('#716357', -9, -1, length, -1, length, -0.65, -9, -0.65);
  } else {
    blade(black, -4, -1, 4, -1, 4, 1, -4, 1);
    ring(g, hand[0] - 5 * dx / length, hand[1] - 5 * dy / length, 1.55, black, 0.6);
    blade('#151620', 2, 0, 5, -3, length, 0, 5, 3);
    blade('#697187', 2, 0, 5, -3, length, 0, 5, -0.5);
    blade(steel, 4, -2.4, length, 0, 6, -1);
  }
}

function truthOrbs(g: FighterInk, pose: FighterPose, p: FighterPalette) {
  const arc = [[-5, -55], [-16, -51], [-24, -43], [-28, -33], [-27, -22], [-22, -12], [13, -51]];
  for (const [i, [x, y]] of arc.entries()) {
    if (i === 0 && pose.chakra?.kind === 'beastShuriken') continue;
    g.dot(p.accentGlow, x, y, 3.6);
    g.dot('#090910', x, y, 3.1);
    g.dot('#353039', x - 0.7, y + 1, 1.7);
    g.dot('#15141d', x, y, 1.6);
  }
}

export function paint(pose: FighterPose, p: FighterPalette, awake: boolean, echo: boolean): HTMLCanvasElement {
  const g = poseInk([pose.weapon?.tip, pose.weapon?.offTip]);
  if (awake && !pose.kurama && !pose.prone && !echo) truthOrbs(g, pose, p);
  if (awake) cloak(g, p, pose);
  leg(g, p, pose, false, awake);
  const rearHidden = pose.offHand[0] < pose.shoulder[0] - 4;
  if (rearHidden) {
    arm(g, p, pose, false, awake);
    if (pose.weapon?.offTip) tool(g, pose.offHand, pose.weapon.offTip, true);
    grip(g, p, pose.offHand, pose);
  }
  leg(g, p, pose, true, awake);
  shinobi(g, p, pose, awake);
  head(g, p, pose, awake);
  if (!rearHidden) {
    arm(g, p, pose, false, awake);
    grip(g, p, pose.offHand, pose);
  }
  arm(g, p, pose, true, awake);
  if (pose.weapon) tool(g, pose.hand, pose.weapon.tip, pose.weapon.kind === 'staff');
  grip(g, p, pose.hand, pose);
  g.applyOutline(awake ? p.outfitShadow : p.outline);
  return g.toPoseCanvas(pose.prone);
}
