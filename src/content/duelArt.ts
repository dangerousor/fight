import type { FighterPalette, FighterPose, Joint } from '../engine/types';
import { at, ring } from './equipment';
import { FighterInk } from './pixelPainter';

const white = '#fffdf4';
const black = '#10111a';
const steel = '#b1b4c2';

function between(a: Joint, b: Joint, t: number): Joint {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, front: boolean, awake: boolean) {
  const [x, y] = front ? pose.frontFoot : pose.backFoot;
  const hip: Joint = [pose.hip[0] + (front ? 2 : -2), pose.hip[1]];
  const ankle: Joint = [x, y - 2];
  const reach = Math.abs(x - hip[0]) > 21;
  const knee: Joint = [(hip[0] + x) / 2 + (reach ? 1 : front ? 4 : 0),
    (hip[1] + y) / 2 - (reach ? 1 : front ? 4 : 2)];
  const [kx, ky] = knee;
  const shoe = at(g, x, y, y < -3 && front ? -0.36 : 0);
  if (pose.edge) {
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
    return;
  }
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
  if (pose.edge) {
    face('#b44d17', -5, 4, -6, 1, -8, 2, -7, -1, -9, -1, -7, -3, -10, -4, -7, -5, -9, -8,
      -5, -7, -7, -10, -3, -9, -4, -12, -1, -10, 1, -12, 2, -10, 5, -11, 5, -9, 8, -9, 6, -7,
      9, -6, 7, -5, 8, -3, 6, -3, 6, 0, 4, -3, 3, -1, 2, -3, 0, 0, 0, -3, -2, 0, -3, -1);
    face(p.hair, -7, 0, -6, -2, -8, -4, -6, -4, -8, -7, -4, -6, -6, -9, -2, -8, -3, -11,
      0, -9, 1, -11, 2, -9, 4, -10, 4, -8, 7, -8, 5, -7, 8, -6, 6, -5, 7, -4, 5, -4, 5.5, -1,
      4, -4, 3, -2, 2, -4, 0, -1, 0, -4, -3, -1, -3, -3, -5, 2, -5, -1);
    face(p.hairHighlight, -8, -7, -4, -6, -6, -9, -2, -8, -3, -11, 0, -9, 3, -9, 0, -8, 4, -7, -2, -6, -5, -4);
    face('#ffdb8a', -5, -8, -1, -7, -4, -6);
  } else {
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
  }
  face(black, 0, -1.4, 4.9, -0.3, 4.4, 0.4, 0.4, -0.5);
  if (pose.hurt) {
    face(black, 0.6, 1.4, 4.5, 0, 4.3, 1, 1.8, 2);
    face(black, 1.6, 3.3, 4.6, 3, 4.3, 4.6, 2, 4.2);
  } else {
    face(black, 0.7, -0.5, 4.6, 0, 4.4, 2, 1.9, 1.7);
    face(white, 1.2, 0.1, 4.2, 0.4, 4, 1.65, 2, 1.3);
    face(pose.edge ? '#71371c' : awake ? '#ca5212' : '#1788d2', 2.7, 0, 4, 0.3, 4, 1.7, 2.8, 1.4);
    face(black, 3.2, 0.1, 3.8, 0.2, 3.7, 1.6, 3.2, 1.5);
    face(black, 2, 4, 4.8, 3.4, 4.6, 4.1, 3, 4.4);
    if (pose.finisher === 'horn') {
      face('#ebe7d9', -8, -5, -4, -8, -6, -11, 0, -9, 1, -11, 2, -6, -1, -1, -3, -4, -5, 2, -6, -5);
      face(black, -0.3, -2, 2, -2, 2, 1, 3, 4, 0.6, 3, -1, 1, -3, 0, -1, 0.1, -1.3, -1);
      face(black, 0.3, -5, 4, -7, 8, -12, 13, -18, 17, -25, 16, -16, 12, -10, 5, -3);
      face('#ffeecf', 1, -5, 6, -9, 12, -16, 16.5, -23, 15, -16, 12, -11, 5, -4);
      face(steel, 2, -4, 10, -12, 15, -19, 12, -11, 5, -4);
      face('#ffbd34', 2, 0, 4, 0.3, 3, 1.6);
    } else if (pose.finisher === 'sage') {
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
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean, awake: boolean) {
  const hand = near ? pose.hand : pose.offHand;
  // Turn the shoulders towards the viewer for the open two-weapon stance.
  const open = !!pose.weapon?.offTip || (!!pose.shortEdge &&
    pose.hand[0] > pose.shoulder[0] + 5 && pose.offHand[0] < pose.shoulder[0] - 5);
  const side = near === open ? 1 : -1;
  const base: Joint = [pose.shoulder[0] + side * (open ? 5.5 : 4), pose.shoulder[1] + 1];
  const bend = Math.max(0, 9 - Math.hypot(hand[0] - base[0], hand[1] - base[1]) * 0.42);
  const elbow: Joint = [(base[0] + hand[0]) / 2 + (side === -1 ? -2 : 1), (base[1] + hand[1]) / 2 + bend];
  const cuff = between(elbow, hand, 0.42);
  const [x, y] = base;
  g.limb(p.outline, base, elbow, 3.7, 2.9);
  g.limb(p.outline, elbow, hand, 2.9, 2.1);
  if (pose.edge) {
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
    return;
  }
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

function grip(g: FighterInk, p: FighterPalette, [x, y]: Joint, pose: FighterPose) {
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
    paint('#080912', 4, -1.6, length - 8, -1.6, length, -3, length - 3, 0, 4, 2);
    paint('#515465', 5, -1, length - 4, -1.6, 15, 0);
    paint('#ccd7e9', 5, 1, length - 5, -0.7, length, -3, length - 3, 0, 4, 2);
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

export function renderPose(pose: FighterPose, p: FighterPalette, awake: boolean, echo: boolean): HTMLCanvasElement {
  const tips = [pose.edge, pose.shortEdge, pose.weapon?.tip, pose.weapon?.offTip].filter((v): v is Joint => !!v);
  const left = Math.min(-46, ...tips.map(([x]) => Math.floor(x) - 6));
  const top = Math.min(pose.finisher === 'horn' ? -74 : -65, ...tips.map(([, y]) => Math.floor(y) - 6));
  const right = Math.max(42, ...tips.map(([x]) => Math.ceil(x) + 6));
  const bottom = Math.max(8, ...tips.map(([, y]) => Math.ceil(y) + 6));
  const g = new FighterInk(-left, -top, right - left, bottom - top, 3);
  if (awake && !pose.edge && !pose.kurama && !pose.prone && !echo) truthOrbs(g, pose, p);
  if (pose.sheathed) wrappedBlade(g, pose);
  if (!pose.edge && awake) cloak(g, p, pose);
  leg(g, p, pose, false, awake);
  const rearHidden = pose.offHand[0] < pose.shoulder[0] - 4;
  if (rearHidden) {
    arm(g, p, pose, false, awake);
    if (pose.shortEdge) zangetsu(g, pose, pose.offHand, pose.shortEdge, true);
    if (pose.weapon?.offTip) tool(g, pose.offHand, pose.weapon.offTip, true);
    grip(g, p, pose.offHand, pose);
  }
  leg(g, p, pose, true, awake);
  if (pose.edge) shihakusho(g, p, pose);
  else shinobi(g, p, pose, awake);
  head(g, p, pose, awake);
  if (!rearHidden) arm(g, p, pose, false, awake);
  if (pose.edge && !pose.sheathed) zangetsu(g, pose, pose.hand, pose.edge);
  if (!rearHidden) {
    if (pose.shortEdge) zangetsu(g, pose, pose.offHand, pose.shortEdge, true);
    grip(g, p, pose.offHand, pose);
  }
  arm(g, p, pose, true, awake);
  if (pose.weapon) tool(g, pose.hand, pose.weapon.tip, pose.weapon.kind === 'staff');
  grip(g, p, pose.hand, pose);
  g.applyOutline(awake && !pose.edge ? p.outfitShadow : p.outline);
  return g.toPoseCanvas(pose.prone);
}
