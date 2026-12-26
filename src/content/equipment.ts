import type { FighterAnimKey, FighterPalette, FighterTheme } from '../engine/types';
import type { FighterInk, Point, Pose } from './pixelPainter';

// Local coordinates let the same facets follow a wrist, hinge or shoulder.
function at(g: FighterInk, x: number, y: number, angle = 0) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return (color: string, ...vertices: number[]) => {
    for (let i = 0; i < vertices.length; i += 2) {
      const dx = vertices[i];
      const dy = vertices[i + 1];
      vertices[i] = x + dx * cos - dy * sin;
      vertices[i + 1] = y + dx * sin + dy * cos;
    }
    g.polygon(color, ...vertices);
  };
}

function ring(g: FighterInk, x: number, y: number, r: number, color: string, thickness = 0.8): void {
  let last: Point = [x + r, y];
  for (let i = 1; i <= 16; i++) {
    const t = i * Math.PI / 8;
    const next: Point = [x + Math.cos(t) * r, y + Math.sin(t) * r];
    g.limb(color, last, next, thickness, thickness);
    last = next;
  }
}

export function poseWithGear(p: Pose, style: FighterTheme, anim: FighterAnimKey, frame: number, awake: boolean): void {
  const idle = anim === 'idle';
  if (idle) {
    const bob = p.hipY - 42;
    switch (style) {
      case 'flame':
        p.frontHand = [49, 32 + bob]; p.backHand = [21, 31 + bob]; p.backFoot = [15, 57];
        break;
      case 'star':
        p.leanX = 6; p.frontHand = [51, 31 + bob]; p.backHand = [16, 38 + bob];
        break;
      case 'prism':
        p.leanX = -1; p.frontHand = [44, 34 + bob]; p.backHand = [21, 39 + bob]; p.backFoot = [16, 57];
        break;
      case 'blade':
        p.leanX = awake ? 6 : 2; p.headOffX = p.leanX;
        p.frontHand = [42, 36 + bob]; p.backHand = [awake ? 19 : 34, 40 + bob]; p.backFoot = [14, 57];
        break;
      case 'kite':
        p.frontHand = [47, 29 + bob]; p.backHand = [19, 35 + bob]; p.frontFoot = [39, 57];
        break;
      case 'chime':
        p.leanX = -2; p.headOffX = -1; p.frontHand = [42, 32 + bob]; p.backHand = [21, 34 + bob];
        break;
      case 'magnet':
        p.leanX = 0; p.headOffX = 0; p.frontHand = [45, 28 + bob]; p.backHand = [25, 37 + bob]; p.frontFoot = [37, 57];
        break;
    }
  }
  if (style === 'blade' || style === 'chime') {
    if (anim === 'light2' || anim === 'light5' || anim === 'airAttack') {
      p.frontHand = frame === 1 ? [52, anim === 'light2' ? 40 : 29] : [38, 32];
      p.frontFoot = [43, anim === 'airAttack' ? 46 : 57];
      p.leanX = frame === 1 ? 5 : 1;
    }
    if (anim === 'light4' && frame === 1) p.frontHand = [46, 27];
    p.chargeOrb = undefined;
    p.slashArc = undefined;
  }
  if (anim === 'superUp' || (anim === 'superDown' && style !== 'star')) {
    if (frame >= 2) {
      const up = anim === 'superUp';
      p.frontHand = [49 + (frame % 3) * 3, up ? 19 + (frame % 3) * 4 : 46 - (frame % 3) * 3];
      p.leanX = 6 - frame % 3;
      p.scarfWave = 9;
    }
  }
}

export function dressHead(g: FighterInk, style: FighterTheme, x: number, y: number, p: FighterPalette, awake: boolean): void {
  const paint = at(g, x, y);
  if (style === 'prism') {
    paint(p.outline, -9, -8, -2, -12, 6, -9, 9, -2, 7, 5, 3, 7, -7, 4);
    paint(p.outfitShadow, -8, -7, -2, -11, 6, -8, 7, 2, 3, 6, -6, 3);
    paint(p.outfitPrimary, -7, -7, -1, -10, 5, -8, 8, -3, 2, -2, -6, 0);
    paint(p.accent, -6, -6, -2, -12, 2, -12, 5, -3, 2, -2, 0, -8);
    paint(p.outline, -3, -2, 8, -3, 7, 1, 4, 5, 2, 3, 1, 1);
    paint(p.accentGlow, -2, -1, 8, -2, 7, 0, 3, 1);
    paint('#fff', 2, -1, 7, -2, 4, 0);
    paint(p.accent, -7, -3, -4, -5, -3, 0, 1, 4, -6, 1);
    if (awake) paint(p.auraPrimary, -6, -4, -14, -13, -5, -9, 0, -3);
    return;
  }
  paint(p.hair, -7, 3, -9, -5, -5, -10, 2, -10, 8, -6, 6, -1, 3, -4, -1, -2, -4, 3);
  if (style === 'blade') {
    paint(p.hairHighlight, -10, 0, -12, -5, -7, -4, -10, -9, -4, -8, -4, -13, 4, -9, 9, -8, 5, -4, -3, -3);
    paint(p.hair, -10, -7, -1, -5, -5, -1);
    paint(p.outline, -8, -5, 7, -7, 6, -3, -7, -1);
    for (const u of [-3.5, 2.5]) {
      ring(g, x + u, y - 5, 2.6, p.accent);
      g.box(p.accentGlow, x + u - 1, y - 6.5, 2, 2);
    }
    paint(p.outfitShadow, -3, 3, 6, 2, 5, 6, -3, 7);
  } else if (style === 'kite') {
    paint(p.hair, -5, -6, -12, -9, -15, -1, -20, 4, -12, 3, -8, -3, -4, -2);
    paint(p.hairHighlight, -13, -6, -17, 1, -12, 0, -10, -5);
    paint(p.hairHighlight, -6, -7, 0, -9, 6, -6, 0, -5, -3, -2);
    paint(p.accent, -6, -4, -15, -13, -6, -9, -3, -14, -1, -8);
    paint(p.accentGlow, -6, -4, -15, -13, -7, -8);
    paint(p.outfitPrimary, -5, 2, -3, 3, -5, 9, -6, 4);
  } else if (style === 'chime') {
    paint(p.hair, -8, -6, -12, -11, -9, -15, -3, -14, -2, -8, -5, -5);
    paint(p.hairHighlight, -11, -11, -9, -14, -5, -13, -7, -12);
    paint(p.accent, -12, -7, 0, -11, 5, -8, -4, -8, -9, -4);
    paint(p.hairHighlight, -6, -4, 0, -7, 6, -4, 1, -4, -1, 1, -2, -3);
    ring(g, x - 5, y + 3, 2, p.accent);
    g.box(p.accentGlow, x - 5.5, y + 5, 1, 2.5);
  } else if (style === 'magnet') {
    paint(p.hairHighlight, -7, -6, -3, -10, 4, -9, 7, -6, 1, -4, -2, -1, -3, -4, -6, 2);
    paint(p.outfitShadow, -10, -6, -6, -13, 3, -13, 6, -7, 11, -5, -1, -4);
    paint(p.outfitPrimary, -6, -12, 1, -12, 5, -7, -8, -7);
    paint(p.accent, -10, -6, 5, -8, 11, -5, -2, -5);
    g.box(p.accentGlow, x - 3, y - 11, 1.5, 5);
    paint(p.outfitSecondary, -6, 1, -10, -3, -8, 6, 2, 8, 3, 5);
  }
}

export function drawBackGear(g: FighterInk, style: FighterTheme, pose: Pose, p: FighterPalette, awake: boolean, wave: number): void {
  const x = pose.hipX + pose.leanX;
  const y = pose.hipY - 14;
  const paint = at(g, x, y);
  if (style === 'star') {
    ring(g, x - 7, y - 6, 18, p.outfitShadow, 1.6);
    ring(g, x - 7, y - 6, 18, p.auraSecondary);
    for (const [u, v] of [[-25, -6], [-7, -24], [11, -6], [-7, 12]]) {
      paint(p.accent, u, v - 4, u + 2, v, u, v + 4, u - 2, v);
    }
  } else if (style === 'prism') {
    for (const i of [-1, 1]) {
      const panel = at(g, x - 5, y + 1, awake ? i * 0.66 : i * 0.22);
      panel(p.outfitShadow, 1, -6, -17, -7, -20, 0, -15, 5, 0, 5);
      panel(p.outfitPrimary, -2, -4, -16, -5, -18, -2, 0, 2);
      panel(p.accent, -8, -5, -12, -5, -14, 4, -10, 4);
      if (awake) {
        panel(p.auraPrimary, -14, -3, -30, 0, -14, 2);
        panel('#fff', -15, -2, -25, 0, -15, 0);
      }
    }
  } else if (style === 'blade') {
    paint(p.outfitShadow, 0, -3, -7, -2, -17, 4 + wave, -28, 1 + wave, -22, 7 + wave, -11, 9, -2, 5);
    paint(p.accent, -2, -2, -18, 5 + wave, -26, 3 + wave, -18, 7 + wave);
    if (awake) {
      const [hx, hy] = pose.backHand;
      blade(g, hx, hy, p, Math.PI + 0.51 + wave * 0.03, true);
    }
  } else if (style === 'kite') {
    const wing = awake ? 32 : 18;
    paint(p.outfitSecondary, -1, -4, -10, -10, -17, 7, -8, 17, -2, 10);
    for (const s of [-1, 1]) {
      const dy = s * (awake ? 20 : 8) + wave;
      paint(p.accent, -6, 5, -wing, dy, -wing + 7, dy + s * 10, -7, 8);
      paint(p.accentGlow, -6, 5, -wing, dy, -18, dy + s * 3);
      paint(p.outfitPrimary, -10, 4, -wing + 6, dy, -15, dy - s * 5);
    }
    ring(g, x - 10, y + 4, 5, p.outfitShadow, 2);
    ring(g, x - 10, y + 4, 4, p.accentGlow);
  } else if (style === 'chime') {
    paint(p.outfitShadow, -1, -1, -12, 5, -24, wave, -17, 9, -6, 11, -15, 27 + wave, 2, 15);
    paint(p.outfitPrimary, -6, 2, -15, 6, -25, wave, -17, 3, -13, 1);
    paint(p.accent, -5, 4, -10, 12, -19, 19 + wave, -14, 18 + wave);
    if (awake) {
      for (let i = 0; i < 3; i++) {
        const end = -22 - i * 4;
        paint(p.auraPrimary, -5, 0, end, -20 + i * 11 + wave, end + 6, -10 + i * 10 + wave);
      }
    }
  } else if (style === 'magnet') {
    paint(p.outfitShadow, -4, -5, -10, -1, -13, 9, -24, 19 + wave, -5, 23, 6, 17, 5, 0);
    paint(p.outfitPrimary, -5, -3, -10, 9, -18, 18 + wave, -7, 19, 0, 14);
    paint(p.accent, -6, 1, -9, 12, -18, 18 + wave, -11, 16, -7, 11);
    if (awake) {
      for (const i of [-1, 1]) {
        const rail = at(g, x - 13, y + i * 12, i * 0.37);
        rail(p.outfitShadow, -17, -2, 16, -2, 20, 0, 16, 2, -17, 2, -20, 0);
        rail(p.auraPrimary, -19, 0, 17, -1, 13, 1);
        for (let tick = -15; tick < 0; tick += 5) rail(p.accentGlow, tick, -3, tick + 1, -3, tick + 1, 3, tick, 3);
      }
    }
  }
}

function blade(g: FighterInk, x: number, y: number, p: FighterPalette, angle: number, hook: boolean): void {
  const paint = at(g, x, y, angle);
  paint(p.outline, -10, -1.5, 12, -1.5, 12, 1.5, -10, 1.5);
  paint(p.accent, -10, -1, -8, -1, -8, 1, -10, 1);
  if (hook) {
    paint(p.outfitShadow, 3, -2, 14, -4, 20, 0, 12, 7, 14, 1, 3, 2);
    paint(p.auraPrimary, 4, -2, 15, -3, 19, 0, 12, 7, 16, 0);
    paint('#fff', 4, -2, 14, -4, 19, 0, 14, -2);
  } else {
    paint(p.outfitShadow, 3, -3, 20, -4, 28, 3, 18, 6, 6, 5);
    paint('#b9b3bf', 4, -2, 19, -3, 27, 3, 9, 3);
    paint('#fff8de', 9, 3, 27, 2, 20, 5, 8, 4);
    paint(p.accent, 5, -4, 8, -4, 10, 5, 7, 5);
    paint(p.outfitSecondary, 12, -1, 20, 0, 13, 1);
  }
  paint(p.accentGlow, 2, -4, 4, -4, 4, 4, 2, 4);
}

export function drawEquipment(g: FighterInk, style: FighterTheme, pose: Pose, p: FighterPalette, awake: boolean,
  anim: FighterAnimKey, frame: number): void {
  const [x, y] = pose.frontHand;
  const [bx, by] = pose.backHand;
  const paint = at(g, x, y);
  const waist = at(g, pose.hipX, pose.hipY - 5);
  const resting = anim === 'idle' || anim === 'block' || anim === 'run';
  const angle = resting ? (style === 'blade' ? -0.84 : -1.05) : anim === 'upAttack' ? -0.92 :
    pose.knockedFlat ? -1.8 : frame === 0 ? -1.27 : frame === 1 ? -0.13 : 0.34;
  if (style === 'flame') {
    for (const [hx, hy] of [pose.frontHand, pose.backHand]) {
      const fist = at(g, hx, hy);
      fist(p.outfitShadow, -9, -7, -3, -4, -2, -7, 4, -3, 4, 2, -4, 5, -10, 3, -6, 1);
      fist(p.auraPrimary, -9, -6, 0, -2, -1, -5, 3, -2, 2, 1, -4, 4, -8, 3, -4, 1);
      fist('#fff8d0', -5, -3, 2, -1, 3, 2, -1, 1);
      fist(p.outfitShadow, -3, -2, -2, -2, -1, 3, -2, 3);
    }
  } else if (style === 'star') {
    const sx = pose.hipX + pose.leanX;
    const shoulder = at(g, sx - 5, pose.hipY - 14);
    shoulder(p.outfitShadow, -12, -9, 4, -1, 2, 5, -8, 3);
    shoulder(p.outfitPrimary, -12, -9, 4, -1, -5, 0);
    shoulder(p.accent, -9, -4, 2, 1, -5, 2);
    ring(g, x, y, 5.6, p.auraPrimary, 1.2);
    ring(g, x, y, 4.6, '#fff');
  } else if (style === 'prism') {
    const shield = at(g, x, y, anim === 'block' ? 0 : 0.13);
    if (awake) {
      const cannon = at(g, pose.hipX + pose.leanX, pose.hipY - 17, anim === 'superUp' ? -0.24 : 0);
      cannon(p.outfitShadow, -13, -4, 17, -4, 22, -2, 22, 3, -9, 3);
      cannon(p.outfitPrimary, -12, -4, 17, -4, 14, 0, -6, 0);
      cannon(p.auraPrimary, -8, 1, 23, -2, 22, 1);
      cannon(p.accent, 14, -5, 17, -5, 17, 4, 14, 4);
    }
    const h = awake ? 8 : 15;
    shield(p.outline, -5, -h, 3, -h - 3, 10, -h + 2, 9, h - 2, 1, h + 3, -6, h - 4);
    shield(p.outfitPrimary, -4, -h + 1, 3, -h - 2, 9, -h + 3, 8, h - 3, 1, h + 2, -5, h - 4);
    shield(p.outfitShadow, 3, -h, 8, -h + 4, 7, h - 4, 1, h + 1);
    shield(p.accent, -4, -h + 2, 3, -h - 2, 9, -h + 3, 2, -h + 1, 1, h + 2, 0, -h + 1);
    shield(p.accentGlow, 2, -6, 6, 0, 2, 7, -2, 0);
    shield('#fff', 2, -5, 3, 0, 2, 3, 0, 0);
  } else if (style === 'blade') {
    waist(p.outfitShadow, -6, 0, 5, -2, 10, 12, -2, 15, -8, 10);
    waist(p.outfitPrimary, -5, 1, 4, 0, 8, 10, -2, 13, -6, 10);
    waist(p.accent, -5, 4, 6, 2, 6, 4, -5, 6);
    blade(g, x, y, p, angle, awake);
  } else if (style === 'kite') {
    waist(p.outfitPrimary, -6, 0, 4, -1, 9, 7, 3, 6, 0, 10, -4, 6, -12, 9);
    const dy = resting ? -12 + frame % 3 : -5;
    g.limb(p.accentGlow, [x, y], [x + 6, y + dy], 0.45, 0.45);
    paint(p.accent, 1, dy - 5, 8, dy, 13, dy - 3, 11, dy + 1, 3, dy + 3);
    paint('#fff9de', 1, dy - 5, 8, dy, 5, dy + 1);
    paint(p.outfitShadow, 3, dy + 3, 9, dy - 1, 11, dy + 1);
    if (awake) {
      const bird = at(g, bx - 6, by - 7);
      bird(p.accentGlow, -8, -6, 0, 0, 7, -3, 3, 3, -2, 3);
      bird(p.accent, -7, -5, 0, 0, -1, 2);
    }
  } else if (style === 'chime') {
    const dx = pose.hipX - 7;
    const dy = pose.hipY - 3;
    waist(p.outfitShadow, -14, -3, -6, -10, 1, -4, -6, 5);
    ring(g, dx, dy, 5, p.accent, 1.4);
    ring(g, dx, dy, 2, p.accentGlow, 1);
    const edge = at(g, x, y, angle);
    edge(p.outfitShadow, -5, -1, 22, -2, 27, -6, 23, 1, 5, 2, -5, 1);
    edge(awake ? p.auraPrimary : '#ffecd3', 3, 0, 21, -1, 27, -6, 23, 1, 5, 2);
    edge(p.accent, 2, -4, 4, -4, 4, 4, 2, 4);
    if (awake) edge('#fff', 4, -1, 13, -6, 26, -8, 22, -5, 13, -4);
    for (const d of [8, 13, 18]) ring(g, x + d * Math.cos(angle), y + d * Math.sin(angle) - 2, 1.7, p.accent);
  } else if (style === 'magnet') {
    const bar = at(g, x, y, resting ? -1.34 : angle);
    bar(p.outfitShadow, -12, -2, 17, -2, 20, 0, 17, 2, -12, 2);
    bar(p.accent, -11, -1.5, 17, -1.5, 20, 0, -11, 0);
    for (let i = -10; i < 18; i += 4) bar(p.accentGlow, i, -2, i + 1, -2, i + 1, 1, i, 1);
    const pendulum = at(g, bx, by, resting ? Math.sin(frame * 1.1) * 0.25 : 0.6);
    pendulum(p.accentGlow, -0.5, 0, 0.5, 0, 0.5, 11, -0.5, 11);
    pendulum(p.accent, -4, 11, 0, 8, 4, 11, 0, 17);
    pendulum(p.auraPrimary, 0, 9, 3, 11, 0, 15);
  }
}
