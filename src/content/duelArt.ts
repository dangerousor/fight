import type { FighterPalette, FighterPose, Joint } from '../engine/types';
import { at } from './equipment';
import { FighterInk } from './pixelPainter';

function between(a: Joint, b: Joint, t: number): Joint {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function leg(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean) {
  const foot = near ? pose.frontFoot : pose.backFoot;
  const hip: Joint = [pose.hip[0] + (near ? 2 : -2), pose.hip[1]];
  const [x, y] = foot;
  const lunge = Math.abs(x - hip[0]) > 21;
  const shin: Joint = [x, y - 2];
  const knee: Joint = [(hip[0] + x) / 2 + (lunge ? 1 : near ? 5 : 1),
    (hip[1] + y) / 2 - (lunge ? 1 : near ? 4.5 : 2)];
  const [kx, ky] = knee;
  const loose = !!pose.edge;
  const cloth = near ? p.outfitSecondary : p.boot;
  const light = near ? loose ? '#505475' : p.outfitShadow : p.outfitSecondary;
  g.limb(p.outline, hip, knee, loose ? 5.5 : 4.6, 3.9);
  g.limb(p.outline, knee, shin, 3.9, 2.6);
  g.limb(cloth, hip, knee, loose ? 5 : 4, 3.3);
  g.limb(cloth, knee, shin, 3.3, 2.1);
  g.polygon(light, hip[0] - 2, hip[1] - 2, hip[0] + 3, hip[1] - 3, kx + 3.5, ky - 1, kx, ky + 2, kx + 1, ky - 1);
  if (loose) {
    g.polygon(cloth, hip[0] - 4, hip[1] - 1, kx + 3, ky - 2, kx + 4, ky + 2, kx - 3, ky + 4, kx - 5, ky + 1);
    g.polygon(light, hip[0] - 2, hip[1], kx + 3.5, ky + 1, kx, ky + 1);
    g.polygon(p.outline, kx - 4, ky, kx + 3, ky + 2, kx - 2, ky + 3);
  } else {
    g.limb(near ? p.outfitPrimary : p.outfitShadow, hip, between(hip, knee, 0.65), 4.3, 3.7);
    g.limb(p.accent, between(hip, knee, 0.56), between(hip, knee, 0.66), 3.75, 3.7);
    g.polygon(p.outline, kx - 3, ky, kx + 1, ky - 3, kx + 4, ky, kx + 1, ky + 3);
    g.polygon(near ? p.accentGlow : p.outfitPrimary, kx - 2, ky, kx + 1, ky - 2, kx + 3, ky, kx + 1, ky + 1);
  }
  const cuff = between(knee, shin, 0.39);
  g.limb(p.boot, cuff, shin, 3.1, 2.3);
  g.limb(near ? p.accent : p.outfitShadow, cuff, between(knee, shin, 0.49), 3.15, 2.9);
  g.limb(light, [cuff[0] + 1, cuff[1] + 1], [x + 1, y - 2], 0.85, 0.4);
  if (!loose) {
    for (const t of [0.58, 0.76]) {
      const [bx, by] = between(knee, shin, t);
      g.polygon(near ? '#ffeacc' : light, bx - 2, by, bx + 2, by - 1.3, bx + 2, by, bx - 2, by + 1);
    }
  }
  const shoe = at(g, x, y, y < -3 && near ? -0.45 : 0);
  shoe(p.outline, -3, -4, 1, -4, 3, -2, 6, -1.5, 6, 1, -3, 1);
  shoe(p.boot, -2.5, -3.5, 1, -3, 3, -1.5, 5, -1, 5, 0, -2.5, 0);
  shoe(near ? p.accentGlow : p.hairHighlight, -0.5, -2, 2, -2.5, 4, -1, 1, -1);
  shoe(p.outfitShadow, -2.5, -0.5, 5, -0.5, 5, 0.3, -2.5, 0.3);
}

function fabric(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const [x, y] = pose.shoulder;
  const w = pose.wind;
  const cape = at(g, x, y);
  if (pose.edge) {
    const tail = -30 - w * 0.8;
    const hem = Math.min(-y - 11, 17 - w);
    cape(p.outline, -3, -3, -12, 1, -20, hem * 0.6 - 3, tail, hem - 5, tail + 6, hem + 2, tail - 2, hem + 6,
      -20, hem + 5, -23, hem + 10, -7, 15, 3, 6);
    cape(p.outfitShadow, -4, -2, -14, 3, -21, hem * 0.6 - 1, tail + 2, hem - 4,
      tail + 7, hem + 2, tail + 1, hem + 5, -17, hem + 4, -21, hem + 8, -6, 14, 2, 6);
    cape(p.outfitPrimary, -5, -2, -15, 4, -21, hem * 0.6 - 1, tail + 2, hem - 4, tail + 8, hem + 1, -17, hem * 0.6 + 3, -7, 7);
    cape(p.accent, -6, 0, -19, hem * 0.6, tail + 2, hem - 4, -21, hem * 0.6 + 1);
    cape(p.outfitPrimary, -7, 6, -20, hem + 2, -12, hem * 0.6 + 6);
    if (awake) {
      cape(p.auraPrimary, -6, -3, -18, -5, tail - 1, -2 - w, -23, 3 - w, -13, 2, -4, 1);
      cape(p.accentGlow, -6, -2, -19, -4, tail - 1, -2 - w, -18, -2);
      cape(p.accent, -9, 5, tail + 2, hem + 5, -16, hem + 1);
    }
  } else {
    const tail = -24 - w;
    const knot = at(g, x - 6, y - 14);
    knot(p.hair, 3, 2, -3, -5, -10, -4, -17, 3 - w * 0.45, tail, 8 - w, tail + 6, 10 - w, tail + 1, 14 - w, -12, 10 - w * 0.4, -5, 3);
    knot(p.hairHighlight, -2, -3, -9, -3, -17, 4 - w * 0.55, -9, 0, -5, 2);
    knot(p.outline, -6, 1, -11, 7 - w * 0.4, tail + 1, 12 - w, -13, 12 - w * 0.4);
    knot(p.hairHighlight, -9, 5, -14, 8 - w * 0.4, tail + 2, 9 - w, -13, 7 - w * 0.3);
    knot(p.accent, 1, 0, -7, -6, -5, 0, -12, 2, -4, 4, 0, 2);
    knot(p.accentGlow, 1, 1, -7, -6, -3, 1, -12, 2);
    const sash = at(g, pose.hip[0], pose.hip[1]);
    sash(p.outfitShadow, -4, -4, -15, -2, tail + 3, 8 - w, -21, 9 - w, -24, 13 - w, -12, 10, 0, 5);
    sash(p.outfitPrimary, -4, -3, -15, 0, tail + 4, 8 - w, -14, 6, -8, 6);
    sash(p.accent, -4, -3, -17, 0, tail, 4 - w, -18, 3, -8, 1);
    if (awake) {
      cape(p.outfitPrimary, -3, -1, -15, 2, tail - 4, -7 - w * 0.6, -25, 4 - w * 0.3, -14, 8, -5, 5);
      cape(p.accent, -4, 2, -17, 4, tail - 4, -7 - w * 0.6, -14, 6);
      sash(p.accentGlow, -5, -1, -14, 6, tail + 2, 12 - w, -11, 9, -2, 4);
    }
  }
}

function jacket(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const [x, y] = pose.hip;
  const [sx, sy] = pose.shoulder;
  const turn = Math.atan2(sx - x, y - sy);
  const paint = at(g, x, y, turn);
  const h = -Math.hypot(sx - x, sy - y);
  paint(p.outline, -6, 1, -8, h + 1, -4, h - 3, 5, h - 3, 7, h + 2, 5, -1, 7, 4, -7, 3);
  paint(p.outfitShadow, -5, 0, -7, h + 1, -3, h - 2, 4, h - 2, 6, h + 2, 4, 0, 6, 3, -6, 2);
  paint(p.outfitPrimary, -4, h + 2, 5, h, 6, h + 3, 3, -3, -2, -2, -4, -6);
  paint(p.outfitShadow, -4, -7, 5, h + 5, 1, -6, 4, -6, -3, -2);
  if (pose.edge) {
    paint(p.boot, -6, h - 1, 4, h - 2, 5, h + 4, 0, -4, -6, -2, -8, -6);
    paint(p.outfitSecondary, -5, h + 1, 4, h, 3, h + 4, -4, -5);
    paint(p.outfitPrimary, -6, h - 3, -3, h, 4, -3, 2, -2, -7, h + 2);
    paint(p.accent, -5, h - 1, -3, h, 3, -4, -1, -7);
    paint(p.outline, -5, -2, 3, -1, 4, 6, -5, 10, -10, 8);
    paint(p.outfitPrimary, -4, -2, 2, 0, 3, 5, -5, 9, -9, 8);
    paint(p.outfitShadow, -5, 3, 2, 0, 2, 5, -6, 8);
    paint(p.accent, -8, 7, 2, 3, -6, 8);
  } else {
    paint(p.accentGlow, -6, h + 1, -2, h - 3, 4, h - 1, 5, h + 3, 2, h + 6);
    paint(p.outfitSecondary, -2, h - 2, 3, h - 1, 3, h + 3);
    paint(p.accent, 5, h + 1, 6, h + 4, -4, -3, -4, -5);
    paint(p.outfitPrimary, -5, -2, 4, -1, 8, 5, 4, 4, 1, 8, -1, 5, -8, 7);
    paint(p.outfitShadow, -4, 1, 1, 1, -7, 6);
    paint(p.accentGlow, 4, 2, 8, 5, 3, 4, 1, 8, 1, 4);
  }
  paint(p.outline, -6, -4, 5, -5, 6, -1, -6, 0);
  paint(p.accent, -6, -3.5, 5, -4.5, 5, -2, -6, -1);
  paint(p.outfitShadow, -6, -2, 0, -4, 5, -3, -6, -1);
  paint(p.accentGlow, 1, -3, 3, -5, 5, -3, 3, -1);
  const collar = at(g, sx, sy);
  collar(p.outfitShadow, -8, -5, 5, -3, 6, 0, 0, 3, -7, 0);
  collar(awake ? p.accent : p.outfitPrimary, -8, -5, 5, -2, 0, 1, -6, -1);
  collar(p.accentGlow, -7, -5, 1, -3, -4, -3);
}

function head(g: FighterInk, p: FighterPalette, pose: FighterPose, awake: boolean) {
  const [sx, sy] = pose.shoulder;
  const face = at(g, sx + (pose.hurt ? -1 : 2), sy - 7.2, pose.hurt ? -0.42 : (sx - pose.hip[0]) * 0.018);
  face(p.outline, -6, -4, 5, -5, 5.7, -1, 7.1, 1.2, 5.7, 1.5, 5, 4.6, 2.8, 5.8, -5, 3.3);
  face(p.skinShadow, -5, -4, 4.5, -4, 5, 0, 6.3, 0.8, 5.3, 1.3, 4.5, 4, 2.7, 5.2, -4, 3);
  face(p.skin, -2, -2.6, 4.5, -3, 5, 0, 6.3, 0.8, 5, 1, 4.5, 4, 2.8, 4.8, 0, 3.5);
  face('#fff1ce', 0, 2.1, 4, 1.4, 2, 2.9);
  if (pose.edge) {
    face(p.hair, -5, 5, -9, 2, -7, 0, -13, -2, -10, -3, -15, -8, -8, -7, -10, -11, -3, -9,
      0, -11, 9, -8, 5, -6, 8, -5, 4, -2, 2, -4, -1, 0, -2, -2);
    face(p.hairHighlight, -14, -7, -7, -6, -9, -10, -3, -8, 0, -10, 7, -8, 0, -7, -5, -4);
    face(p.hairHighlight, -12, -2, -4, -4, -7, -1);
    face(p.outfitPrimary, -7, 2, -2, -4, 1, -5, -2, -1);
    face(p.skinShadow, 1, 2, 3, 1.2, 2, 3.1);
    if (awake) face(p.accentGlow, -10, -10, 0, -8, 7, -8, -2, -6, -5, -3);
  } else {
    face(p.hair, -5, 7, -9, 1, -8, -6, -4, -9, 3, -9, 8, -4, 8, 0, 4, -3, 2, -1, 1, -4, -1, 1, -3, -2, -3, 5);
    face(p.hairHighlight, -8, -5, -4, -8, 3, -8, 6, -5, 2, -6, -1, -5, 0, -7, -4, -5);
    face(p.accentGlow, -9, -5, -7, -7, -3, -6, -7, -4, -6, -2);
    face(p.accent, -7, -5, -6, -4, -7, -3, -8, -4);
    face(p.accent, 0, 2.6, 2.5, 2.1, 1.5, 3.1);
    if (awake) face(p.outfitPrimary, -7, -6, -6, -11, -3, -8, 3, -9, -2, -7);
  }
  face(p.skinShadow, -4, 0, -2.2, 0.5, -1, 3, -3.5, 2.4);
  face(p.skin, -3.7, 0.5, -2.6, 0.7, -2, 1.8);
  face(p.accent, -3, 2, -2, 2, -2.5, pose.edge ? 4 : 6, -3.4, 3.4);
  face(p.outline, -0.8, -2, 4.7, -0.8, 4.3, 0, 0, -0.8);
  if (pose.hurt) {
    face(p.outline, 0.1, 1.3, 4.1, 0, 4, 1.1, 1, 2);
    face(p.outline, 1.5, 3.3, 4.5, 3, 4.3, 4.2, 2, 4);
  } else {
    face(p.outline, 0, -0.5, 4.4, 0, 4, 1.7, 1.5, 1.3);
    face('#fffdf3', 0.6, 0, 4, 0.3, 3.9, 1.3, 1.5, 1.1);
    face(awake ? p.auraPrimary : p.outline, 2.7, 0, 4, 0.3, 3.7, 1.5, 2.5, 1.1);
    face(p.outline, 1.9, 3.8, 4.6, 3.1, 4.5, 3.8, 2.5, 4.1);
  }
}

function sword(g: FighterInk, p: FighterPalette, hand: Joint, tip: Joint, paired: boolean, short: boolean) {
  const dx = tip[0] - hand[0], dy = tip[1] - hand[1];
  const length = Math.hypot(dx, dy);
  const steel = at(g, hand[0], hand[1], Math.atan2(dy, dx));
  const hilt = paired ? -5 : -12;
  const w = short ? 2.4 : paired ? 2.8 : 3.6;
  const bevel = length - (short ? 6 : 11);
  const temper = short ? '#8fe8f3' : paired ? p.auraPrimary : '#bbcadd';
  steel(p.outline, hilt, -1.3, 6, -1.3, 6, 1.3, hilt, 1.3);
  steel(p.accent, hilt, -1.6, hilt + 2, -1.6, hilt + 2, 1.6, hilt, 1.6);
  for (let t = hilt + 3; t < 3; t += 2) steel(p.outfitPrimary, t, -1, t + 1, -1, t + 2, 1, t + 1, 1);
  steel(p.outline, 2, -w + 1, 8, -w - 1, bevel, -w - 1, length, 0, bevel + 4, w - 0.5, 7, w, 3, w - 1);
  steel(temper, 4, -w + 1, 9, -w, bevel, -w, length, 0, bevel + 3, w - 1, 6, w - 0.5);
  steel('#28263d', 5, -w + 1, bevel, -w + 0.5, length - 2, 0, 10, 0.6, 6, 1.5);
  steel('#56536b', 6, -1.6, bevel - 2, -w + 0.7, bevel + 3, -1, 13, -0.4);
  steel('#ffffeb', 5, w - 1.5, bevel + 3, 0.4, length, 0, bevel + 4, w - 1, 7, w - 0.4);
  steel(short ? '#fff' : p.accent, 6, -1.6, 10, -1, bevel, -2, 11, 0);
  steel(p.outline, 2, -5.5, 5, -4, 6, 4.5, 3, 5.5);
  steel(p.accent, 2.5, -5, 4.5, -3, 5.3, 4, 3.4, 4.8);
  steel(p.accentGlow, 3, -4, 4, -3, 4.6, 1, 3.7, 0);
  steel(p.outfitShadow, 6, -2, 8, -1, 6, 1.4, 4.4, -0.2);
  steel(p.accentGlow, 6, -1, 7, -0.4, 6, 0.7, 5, -0.2);
}

function arm(g: FighterInk, p: FighterPalette, pose: FighterPose, near: boolean) {
  const hand = near ? pose.hand : pose.offHand;
  const base: Joint = [pose.shoulder[0] + (near ? -3 : 3), pose.shoulder[1] + 1];
  const [x, y] = between(base, hand, 0.48);
  const bend = Math.max(1, 10 - Math.hypot(hand[0] - base[0], hand[1] - base[1]) * 0.45);
  const elbow: Joint = [x + (near ? -2 : 1.5), y + bend];
  const cuff = between(elbow, hand, 0.44);
  const color = near ? p.outfitPrimary : p.outfitShadow;
  g.limb(p.outline, base, elbow, 3.8, 2.8);
  g.limb(p.outline, elbow, hand, 2.9, 2);
  g.limb(near ? p.skin : p.skinShadow, elbow, hand, 2.4, 1.7);
  g.limb(color, base, elbow, 3.3, 2.3);
  g.limb(p.outfitShadow, [base[0] - 1, base[1] + 1], [elbow[0] - 1, elbow[1]], 2, 1.6);
  g.limb(near ? p.accentGlow : p.outfitPrimary, [base[0] - 1, base[1] - 2], between(base, elbow, 0.65), 0.8, 0.35);
  g.limb(p.boot, cuff, hand, 2.7, 1.9);
  g.limb(pose.edge ? p.accent : p.accentGlow, cuff, between(elbow, hand, 0.59), 2.6, 2.4);
  g.limb(near ? p.outfitPrimary : p.outfitSecondary, [cuff[0], cuff[1] - 1], [hand[0], hand[1] - 1], 0.95, 0.45);
}

function grip(g: FighterInk, p: FighterPalette, [x, y]: Joint, holding: boolean) {
  const fist = at(g, x, y);
  if (holding) {
    fist(p.outline, -2, -2, 0, -3, 2.3, -2, 2.5, 1.5, 0.5, 2.7, -2, 2);
    fist(p.skinShadow, -1.6, -1.7, 1, -2, 2, 0.6, 1, 2, -1.6, 1.4);
    fist(p.skin, -1.7, -1.5, 0, -2.4, 1.8, -1.5, 1.6, 0, -1.4, 0.6);
    g.box(p.accentGlow, x - 1, y - 1.8, 2, 0.6);
    g.box(p.outline, x + 0.6, y + 0.1, 1.7, 0.5);
  } else {
    fist(p.outline, -2, -1, -0.5, -4.5, 1, -5, 2, -2, 3, -1, 2, 2, -1, 2.6);
    fist(p.skinShadow, -1.5, 0, 0, -4, 1, -3, 2.4, -0.5, 1.3, 1.6, -0.7, 2);
    fist(p.skin, -1.5, -0.7, 0, -4.2, 1, -3, 1, 0, -0.7, 1);
    g.box(p.accentGlow, x - 0.4, y - 3, 0.7, 2);
  }
}

export function renderPose(pose: FighterPose, p: FighterPalette, awake: boolean): HTMLCanvasElement {
  // Tight bounds keep the 3x raster affordable even for overhead sword arcs.
  const tips = [pose.edge, pose.shortEdge].filter((v): v is Joint => !!v);
  const left = Math.min(-50, ...tips.map(([x]) => Math.floor(x) - 6));
  const top = Math.min(-65, ...tips.map(([, y]) => Math.floor(y) - 6));
  const right = Math.max(42, ...tips.map(([x]) => Math.ceil(x) + 6));
  const bottom = Math.max(8, ...tips.map(([, y]) => Math.ceil(y) + 6));
  const g = new FighterInk(-left, -top, right - left, bottom - top, 3);
  const rearHidden = pose.offHand[0] < pose.shoulder[0] - 4;
  fabric(g, p, pose, awake);
  leg(g, p, pose, false);
  if (rearHidden) {
    arm(g, p, pose, false);
    if (pose.shortEdge) sword(g, p, pose.offHand, pose.shortEdge, true, true);
    grip(g, p, pose.offHand, !!pose.edge);
  }
  leg(g, p, pose, true);
  jacket(g, p, pose, awake);
  head(g, p, pose, awake);
  if (!rearHidden) arm(g, p, pose, false);
  if (pose.edge) sword(g, p, pose.hand, pose.edge, !!pose.shortEdge, false);
  if (!rearHidden) {
    if (pose.shortEdge) sword(g, p, pose.offHand, pose.shortEdge, true, true);
    grip(g, p, pose.offHand, !!pose.edge);
  }
  arm(g, p, pose, true);
  grip(g, p, pose.hand, !!pose.edge);
  g.applyOutline(p.outline);
  return g.toPoseCanvas(pose.prone);
}
