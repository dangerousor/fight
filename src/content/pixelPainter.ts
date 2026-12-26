import type { FighterAnimKey, FighterPalette } from '../engine/types';

export const SPRITE_W = 64;
export const SPRITE_H = 64;
export const SPRITE_FOOT_Y = 58;
export const SPRITE_CENTER_X = 32;

export type FighterVisualStyle = 'martial' | 'armor';
export type AssistVisualStyle = 'ninja' | 'guardian';

/**
 * Crisp 1x1 pixel grid with automatic 4-neighbor dark outline pass
 * so procedural fighters look like genuine 16-bit arcade sprites.
 */
class PixelGrid {
  readonly width: number;
  readonly height: number;
  private pixels: (string | null)[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Array<string | null>(width * height).fill(null);
  }

  set(x: number, y: number, color: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    this.pixels[iy * this.width + ix] = color;
  }

  get(x: number, y: number): string | null {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    return this.pixels[y * this.width + x];
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let dy = 0; dy < Math.round(h); dy++) {
      for (let dx = 0; dx < Math.round(w); dx++) {
        this.set(x0 + dx, y0 + dy, color);
      }
    }
  }

  disc(cx: number, cy: number, r: number, color: string): void {
    const ir = Math.ceil(r);
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        if (dx * dx + dy * dy <= r * r + 0.25) {
          this.set(cx + dx, cy + dy, color);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, thickness: number, color: string): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
    const r = Math.max(0.5, thickness * 0.5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      if (thickness <= 1.2) {
        this.set(px, py, color);
      } else {
        this.disc(px, py, r, color);
      }
    }
  }

  applyOutline(outlineColor: string): void {
    const toOutline: Array<[number, number]> = [];
    for (let y = 1; y < this.height - 1; y++) {
      for (let x = 1; x < this.width - 1; x++) {
        if (this.get(x, y) !== null) continue;
        if (
          this.get(x - 1, y) !== null ||
          this.get(x + 1, y) !== null ||
          this.get(x, y - 1) !== null ||
          this.get(x, y + 1) !== null
        ) {
          toOutline.push([x, y]);
        }
      }
    }
    for (const [x, y] of toOutline) {
      this.set(x, y, outlineColor);
    }
  }

  toCanvas(glowOverlays?: Array<{ draw: (ctx: CanvasRenderingContext2D) => void }>): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.pixels[y * this.width + x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    if (glowOverlays) {
      for (const overlay of glowOverlays) {
        overlay.draw(ctx);
      }
    }
    return canvas;
  }
}

interface Pose {
  hipX: number;
  hipY: number;
  leanX: number;
  headOffX: number;
  headOffY: number;
  frontFoot: [number, number];
  backFoot: [number, number];
  frontHand: [number, number];
  backHand: [number, number];
  scarfWave: number;
  slashArc?: { x: number; y: number; r: number; startAngle: number; endAngle: number; color: string };
  chargeOrb?: { x: number; y: number; r: number; color: string; core: string };
  flurryHands?: Array<[number, number]>;
  knockedFlat?: boolean;
}

function getPose(anim: FighterAnimKey, frameIdx: number, pal: FighterPalette): Pose {
  const bob = frameIdx % 2 === 0 ? 0 : 1;
  switch (anim) {
    case 'idle': {
      const b = [0, 1, 1, 0][frameIdx % 4];
      return {
        hipX: 31,
        hipY: 42 + b,
        leanX: 1,
        headOffX: 1,
        headOffY: -17,
        backFoot: [23, 57],
        frontFoot: [38, 57],
        backHand: [25, 35 + b],
        frontHand: [41, 34 + b],
        scarfWave: frameIdx % 4,
      };
    }
    case 'run': {
      const stride = [
        { bf: [20, 56], ff: [43, 55], bh: [21, 34], fh: [43, 35], dy: 0 },
        { bf: [26, 57], ff: [36, 52], bh: [25, 36], fh: [39, 36], dy: -2 },
        { bf: [39, 55], ff: [21, 56], bh: [41, 34], fh: [22, 35], dy: 0 },
        { bf: [35, 52], ff: [26, 57], bh: [37, 36], fh: [26, 36], dy: -2 },
      ][frameIdx % 4];
      return {
        hipX: 32,
        hipY: 42 + stride.dy,
        leanX: 5,
        headOffX: 5,
        headOffY: -16,
        backFoot: stride.bf as [number, number],
        frontFoot: stride.ff as [number, number],
        backHand: stride.bh as [number, number],
        frontHand: stride.fh as [number, number],
        scarfWave: 5 + (frameIdx % 3),
      };
    }
    case 'jump':
      return {
        hipX: 31,
        hipY: 36 + bob,
        leanX: 2,
        headOffX: 2,
        headOffY: -17,
        backFoot: [24, 49],
        frontFoot: [38, 46],
        backHand: [23, 29],
        frontHand: [40, 26],
        scarfWave: 6,
      };
    case 'fall':
      return {
        hipX: 31,
        hipY: 37 + bob,
        leanX: 0,
        headOffX: 1,
        headOffY: -17,
        backFoot: [23, 53],
        frontFoot: [37, 50],
        backHand: [21, 24],
        frontHand: [41, 25],
        scarfWave: 7,
      };
    case 'block':
      return {
        hipX: 30,
        hipY: 44,
        leanX: -2,
        headOffX: -1,
        headOffY: -16,
        backFoot: [22, 57],
        frontFoot: [38, 57],
        backHand: [36, 32],
        frontHand: [39, 35],
        scarfWave: 1,
      };
    case 'hurt':
      return {
        hipX: 29,
        hipY: 43,
        leanX: -5,
        headOffX: -6,
        headOffY: -16,
        backFoot: [23, 57],
        frontFoot: [37, 56],
        backHand: [19, 36],
        frontHand: [34, 40],
        scarfWave: 4,
      };
    case 'knockdown':
      return {
        hipX: 32,
        hipY: 53,
        leanX: -10,
        headOffX: -13,
        headOffY: -3,
        backFoot: [48, 56],
        frontFoot: [52, 53],
        backHand: [22, 55],
        frontHand: [36, 51],
        scarfWave: 0,
        knockedFlat: true,
      };
    case 'dash':
      return {
        hipX: 34,
        hipY: 44,
        leanX: 8,
        headOffX: 9,
        headOffY: -14,
        backFoot: [16, 56],
        frontFoot: [36, 55],
        backHand: [19, 37],
        frontHand: [44, 38],
        scarfWave: 9,
      };
    case 'light1': {
      const punchExt = frameIdx === 1 ? 54 : frameIdx === 2 ? 50 : 41;
      return {
        hipX: 33,
        hipY: 42,
        leanX: 4,
        headOffX: 4,
        headOffY: -17,
        backFoot: [22, 57],
        frontFoot: [41, 57],
        backHand: [26, 36],
        frontHand: [punchExt, 32],
        scarfWave: 5,
        slashArc:
          frameIdx === 1
            ? { x: 46, y: 32, r: 10, startAngle: -0.9, endAngle: 0.9, color: pal.accentGlow }
            : undefined,
      };
    }
    case 'light2': {
      const kickExt = frameIdx === 1 ? 56 : frameIdx === 2 ? 51 : 40;
      return {
        hipX: 31,
        hipY: 41,
        leanX: -2,
        headOffX: -1,
        headOffY: -17,
        backFoot: [26, 57],
        frontFoot: [kickExt, frameIdx === 1 ? 33 : 42],
        backHand: [22, 34],
        frontHand: [36, 37],
        scarfWave: 6,
        slashArc:
          frameIdx === 1
            ? { x: 45, y: 36, r: 12, startAngle: -1.1, endAngle: 0.7, color: pal.accentGlow }
            : undefined,
      };
    }
    case 'light3': {
      const ext = frameIdx === 0 ? 24 : frameIdx === 1 ? 57 : 52;
      return {
        hipX: 35,
        hipY: 43,
        leanX: 7,
        headOffX: 6,
        headOffY: -16,
        backFoot: [19, 57],
        frontFoot: [43, 57],
        backHand: [24, 38],
        frontHand: [ext, 31],
        scarfWave: 8,
        slashArc:
          frameIdx === 1
            ? { x: 47, y: 31, r: 14, startAngle: -1.2, endAngle: 1.2, color: pal.auraPrimary }
            : undefined,
      };
    }
    case 'upAttack': {
      const lift = frameIdx >= 1 ? -6 : 2;
      return {
        hipX: 33,
        hipY: 41 + lift,
        leanX: 4,
        headOffX: 3,
        headOffY: -17,
        backFoot: [25, 55 + lift],
        frontFoot: [41, 49 + lift],
        backHand: [27, 36 + lift],
        frontHand: [45, 13 + lift],
        scarfWave: 7,
        slashArc:
          frameIdx === 1 || frameIdx === 2
            ? { x: 42, y: 24 + lift, r: 15, startAngle: -1.9, endAngle: 0.3, color: pal.auraPrimary }
            : undefined,
      };
    }
    case 'downAttack': {
      const smash = frameIdx === 0 ? 18 : 51;
      const smashY = frameIdx === 0 ? 20 : 48;
      return {
        hipX: 33,
        hipY: 45,
        leanX: 6,
        headOffX: 6,
        headOffY: -15,
        backFoot: [21, 57],
        frontFoot: [42, 57],
        backHand: [28, 37],
        frontHand: [smash, smashY],
        scarfWave: 6,
        slashArc:
          frameIdx === 1
            ? { x: 46, y: 44, r: 13, startAngle: -0.5, endAngle: 1.4, color: pal.auraPrimary }
            : undefined,
      };
    }
    case 'airAttack':
      return {
        hipX: 32,
        hipY: 36,
        leanX: 3,
        headOffX: 2,
        headOffY: -16,
        backFoot: [23, 45],
        frontFoot: [54, 43],
        backHand: [21, 30],
        frontHand: [41, 29],
        scarfWave: 7,
        slashArc: { x: 44, y: 41, r: 12, startAngle: -0.5, endAngle: 1.3, color: pal.accentGlow },
      };
    case 'special':
      return {
        hipX: 31,
        hipY: 43,
        leanX: 4,
        headOffX: 4,
        headOffY: -17,
        backFoot: [21, 57],
        frontFoot: [40, 57],
        backHand: [44, 34],
        frontHand: [52, 31],
        scarfWave: 6,
        chargeOrb:
          frameIdx === 1
            ? { x: 54, y: 31, r: 6, color: pal.auraPrimary, core: '#ffffff' }
            : undefined,
      };
    case 'barrage': {
      // High-speed meteor-punch multi-fist flurry pose!
      const jitter = (frameIdx % 4) * 3;
      return {
        hipX: 33,
        hipY: 43,
        leanX: 6,
        headOffX: 6,
        headOffY: -16,
        backFoot: [20, 57],
        frontFoot: [42, 57],
        backHand: [48 + (jitter % 5), 29 + (frameIdx % 2) * 5],
        frontHand: [56 - (jitter % 4), 34 - (frameIdx % 2) * 4],
        scarfWave: 9,
        flurryHands: [
          [50, 24 + (frameIdx % 3) * 2],
          [57, 30 + ((frameIdx + 1) % 3) * 2],
          [53, 37 - (frameIdx % 2) * 3],
          [60, 27 + (frameIdx % 2) * 5],
          [58, 36 + (frameIdx % 2) * 3],
        ],
      };
    }
    case 'charge': {
      // Classic waist-cupped ki charge pose with pulsing orb
      const pulse = 5 + (frameIdx % 3) * 1.5;
      return {
        hipX: 30,
        hipY: 44,
        leanX: -1,
        headOffX: 1,
        headOffY: -16,
        backFoot: [21, 57],
        frontFoot: [40, 57],
        backHand: [26, 37],
        frontHand: [29, 39],
        scarfWave: 8,
        chargeOrb: { x: 26, y: 38, r: pulse, color: pal.auraPrimary, core: '#ffffff' },
      };
    }
    case 'beam': {
      // Full double-palm forward blast!
      return {
        hipX: 31,
        hipY: 44,
        leanX: 6,
        headOffX: 6,
        headOffY: -16,
        backFoot: [18, 57],
        frontFoot: [43, 57],
        backHand: [51, 31],
        frontHand: [54, 34],
        scarfWave: 10,
        chargeOrb: { x: 56, y: 32, r: 7 + (frameIdx % 2) * 1.5, color: pal.auraPrimary, core: '#ffffff' },
      };
    }
    case 'burst':
      return {
        hipX: 32,
        hipY: 44,
        leanX: -1,
        headOffX: 0,
        headOffY: -18,
        backFoot: [20, 57],
        frontFoot: [44, 57],
        backHand: [21, 36 - bob * 2],
        frontHand: [43, 36 - bob * 2],
        scarfWave: 10,
      };
    case 'victory':
      return {
        hipX: 32,
        hipY: 42,
        leanX: 0,
        headOffX: 0,
        headOffY: -18,
        backFoot: [25, 57],
        frontFoot: [39, 57],
        backHand: [24, 38],
        frontHand: [42, 19 - bob],
        scarfWave: 4 + bob,
      };
  }
}

export function renderFighterFrameCanvas(
  style: FighterVisualStyle,
  pal: FighterPalette,
  anim: FighterAnimKey,
  frameIdx: number,
  isBurst: boolean
): HTMLCanvasElement {
  const g = new PixelGrid(SPRITE_W, SPRITE_H);
  const pose = getPose(anim, frameIdx, pal);

  const shoulderX = pose.hipX + pose.leanX;
  const shoulderY = pose.hipY - 12;
  const headX = pose.hipX + pose.headOffX;
  const headY = pose.hipY + pose.headOffY;

  if (pose.knockedFlat) {
    // Grounded knockdown silhouette
    g.line(20, 54, 48, 55, 6, pal.outfitPrimary);
    g.line(34, 55, 51, 54, 4, pal.outfitShadow);
    g.rect(48, 52, 5, 4, pal.boot);
    g.disc(16, 52, 5, pal.skin);
    g.disc(14, 50, 5, pal.hair);
    g.applyOutline(pal.outline);
    return g.toCanvas();
  }

  // 1) Flowing sash / cape behind body
  const wave = Math.sin((pose.scarfWave + frameIdx) * 0.9) * 3;
  if (style === 'armor') {
    // Red fluttering half-cape / scarf
    g.line(shoulderX - 3, shoulderY + 1, shoulderX - 13, shoulderY + 7 + wave, 4, pal.accent);
    g.line(shoulderX - 11, shoulderY + 6 + wave, shoulderX - 18, shoulderY + 10 - wave * 0.6, 3, pal.outfitShadow);
  } else {
    // Martial sash tails
    g.line(pose.hipX - 2, pose.hipY + 1, pose.hipX - 11, pose.hipY + 6 + wave, 2.5, pal.outfitSecondary);
    g.line(pose.hipX - 3, pose.hipY + 2, pose.hipX - 9, pose.hipY + 9 - wave * 0.5, 2, pal.outfitSecondary);
  }

  // 2) Back leg
  const backKneeX = (pose.hipX + pose.backFoot[0]) * 0.5 + 2;
  const backKneeY = (pose.hipY + pose.backFoot[1]) * 0.5 - 1;
  g.line(pose.hipX - 2, pose.hipY + 1, backKneeX, backKneeY, 5, pal.outfitShadow);
  g.line(backKneeX, backKneeY, pose.backFoot[0], pose.backFoot[1] - 2, 4.5, pal.outfitShadow);
  g.rect(pose.backFoot[0] - 2, pose.backFoot[1] - 3, 6, 4, pal.boot);

  // 3) Back arm
  const backElbowX = (shoulderX - 2 + pose.backHand[0]) * 0.5 - 2;
  const backElbowY = (shoulderY + pose.backHand[1]) * 0.5 + 2;
  g.line(shoulderX - 2, shoulderY + 1, backElbowX, backElbowY, 4, style === 'armor' ? pal.outfitShadow : pal.skinShadow);
  g.line(backElbowX, backElbowY, pose.backHand[0], pose.backHand[1], 3.8, style === 'armor' ? pal.outfitSecondary : pal.skinShadow);
  g.disc(pose.backHand[0], pose.backHand[1], 2.5, style === 'armor' ? pal.outfitPrimary : pal.skin);

  // 4) Front leg
  const frontKneeX = (pose.hipX + pose.frontFoot[0]) * 0.5 + 3;
  const frontKneeY = (pose.hipY + pose.frontFoot[1]) * 0.5 - 1;
  g.line(pose.hipX + 2, pose.hipY + 1, frontKneeX, frontKneeY, 5.2, pal.outfitPrimary);
  g.line(frontKneeX, frontKneeY, pose.frontFoot[0], pose.frontFoot[1] - 2, 4.6, style === 'armor' ? pal.outfitSecondary : pal.outfitPrimary);
  if (style === 'armor') {
    g.disc(frontKneeX, frontKneeY, 2.5, pal.accentGlow);
  }
  g.rect(pose.frontFoot[0] - 2, pose.frontFoot[1] - 3, 7, 4, pal.boot);
  g.rect(pose.frontFoot[0] - 1, pose.frontFoot[1] - 3, 3, 2, pal.accent);

  // 5) Torso & Armor / Gi
  g.line(pose.hipX, pose.hipY, shoulderX, shoulderY, 9.5, pal.outfitPrimary);
  // Shadow side on torso
  g.line(pose.hipX - 3, pose.hipY, shoulderX - 3, shoulderY + 1, 3.5, pal.outfitShadow);

  if (style === 'martial') {
    // Inner blue undershirt collar + belt
    g.rect(shoulderX - 2, shoulderY - 1, 6, 4, pal.outfitSecondary);
    g.rect(pose.hipX - 5, pose.hipY - 2, 11, 3, pal.outfitSecondary);
    g.rect(pose.hipX - 1, pose.hipY - 2, 3, 3, pal.accent);
  } else {
    // Sleek silver-cobalt starlight breastplate + shoulder pauldrons + gem core
    g.rect(shoulderX - 5, shoulderY - 1, 11, 7, pal.outfitPrimary);
    g.rect(shoulderX - 4, shoulderY + 5, 9, 4, pal.outfitSecondary);
    g.rect(shoulderX - 6, shoulderY - 2, 5, 4, pal.outfitPrimary);
    g.rect(shoulderX + 2, shoulderY - 2, 5, 4, pal.outfitPrimary);
    g.rect(shoulderX + 1, shoulderY + 1, 3, 3, pal.accentGlow);
    g.rect(pose.hipX - 5, pose.hipY - 2, 11, 3, pal.accent);
  }

  // 6) Head & distinct original anime pixel hairstyle
  g.disc(headX, headY, 5.2, pal.skin);
  g.rect(headX - 4, headY + 1, 3, 3, pal.skinShadow);
  // Fierce pixel eyes facing right
  g.rect(headX + 1, headY - 1, 2, 2, '#111827');
  g.set(headX + 2, headY - 1, '#ffffff');
  g.rect(headX + 1, headY - 2, 3, 1, pal.hair);

  if (style === 'martial') {
    // Dynamic spiky martial-artist hair (spikes flare up higher in burst mode!)
    const spikeBoost = isBurst ? 3 : 0;
    g.disc(headX - 1, headY - 4, 5, pal.hair);
    // 5 crisp distinct spikes
    g.line(headX - 2, headY - 5, headX - 11, headY - 9 - spikeBoost, 3, pal.hair);
    g.line(headX - 1, headY - 6, headX - 7, headY - 14 - spikeBoost, 3, pal.hair);
    g.line(headX + 1, headY - 6, headX + 1, headY - 15 - spikeBoost, 3, pal.hair);
    g.line(headX + 2, headY - 5, headX + 9, headY - 11 - spikeBoost, 2.8, pal.hair);
    g.line(headX - 4, headY - 2, headX - 11, headY - 2, 2.6, pal.hair);
    // Hair specular highlights
    g.line(headX - 1, headY - 8, headX - 4, headY - 12 - spikeBoost, 1.4, pal.hairHighlight);
    g.line(headX + 1, headY - 8, headX + 5, headY - 10 - spikeBoost, 1.4, pal.hairHighlight);
  } else {
    // Swept knight hair + starlight circlet
    g.disc(headX - 1, headY - 4, 5.2, pal.hair);
    g.line(headX - 3, headY - 5, headX - 10, headY - 6, 3, pal.hair);
    g.line(headX - 4, headY - 2, headX - 10, headY + 1, 2.8, pal.hair);
    g.line(headX + 1, headY - 6, headX + 6, headY - 8, 2.4, pal.hair);
    g.line(headX - 1, headY - 6, headX - 6, headY - 9, 1.5, pal.hairHighlight);
    // Circlet headband with glowing star crest
    g.rect(headX - 4, headY - 5, 10, 2, pal.outfitPrimary);
    g.rect(headX + 2, headY - 6, 3, 3, pal.accentGlow);
  }

  // 7) Front arm (drawn on top for clear attack readability)
  const frontElbowX = (shoulderX + 2 + pose.frontHand[0]) * 0.5;
  const frontElbowY = (shoulderY + 2 + pose.frontHand[1]) * 0.5 + 1;
  g.line(shoulderX + 2, shoulderY + 1, frontElbowX, frontElbowY, 4.4, style === 'armor' ? pal.outfitPrimary : pal.skin);
  g.line(frontElbowX, frontElbowY, pose.frontHand[0], pose.frontHand[1], 4.2, style === 'armor' ? pal.outfitSecondary : pal.skin);
  // Wristband / gauntlet
  const wx = (frontElbowX + pose.frontHand[0] * 2) / 3;
  const wy = (frontElbowY + pose.frontHand[1] * 2) / 3;
  g.disc(wx, wy, 2.6, style === 'armor' ? pal.outfitPrimary : pal.outfitSecondary);
  g.disc(pose.frontHand[0], pose.frontHand[1], 2.8, style === 'armor' ? pal.accentGlow : pal.skin);

  // Automatic 1px dark outline makes everything pop cleanly against any background!
  g.applyOutline(pal.outline);

  // Crisp luminous overlays drawn after outline so energy effects glow brightly
  const overlays: Array<{ draw: (ctx: CanvasRenderingContext2D) => void }> = [];

  if (pose.slashArc) {
    const arc = pose.slashArc;
    overlays.push({
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, arc.r, arc.startAngle, arc.endAngle);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(arc.x, arc.y, arc.r - 1.5, arc.startAngle + 0.15, arc.endAngle - 0.15);
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  if (pose.chargeOrb) {
    const orb = pose.chargeOrb;
    overlays.push({
      draw: (ctx) => {
        ctx.save();
        ctx.fillStyle = orb.color;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = orb.core;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, Math.max(2, orb.r * 0.58), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });
  }

  if (pose.flurryHands) {
    const hands = pose.flurryHands;
    overlays.push({
      draw: (ctx) => {
        ctx.save();
        for (let i = 0; i < hands.length; i++) {
          const [hx, hy] = hands[i];
          ctx.fillStyle = i % 2 === 0 ? pal.auraPrimary : pal.accentGlow;
          ctx.globalAlpha = 0.78;
          ctx.fillRect(Math.round(hx - 9), Math.round(hy - 1), 9, 2);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.95;
          ctx.fillRect(Math.round(hx - 2), Math.round(hy - 2), 4, 4);
        }
        ctx.restore();
      },
    });
  }

  return g.toCanvas(overlays);
}

export function renderAssistFrameCanvas(
  style: AssistVisualStyle,
  primary: string,
  secondary: string,
  active: boolean
): HTMLCanvasElement {
  const g = new PixelGrid(SPRITE_W, SPRITE_H);

  if (style === 'ninja') {
    // Wind shadow striker
    g.line(26, 44, 18, 57, 4.5, '#1e293b');
    g.line(34, 44, 42, 57, 4.5, '#1e293b');
    g.line(30, 44, 34, 32, 8.5, '#0f172a');
    g.line(31, 32, 16, 37, 4, primary);
    g.line(34, 34, active ? 52 : 42, active ? 30 : 37, 4, '#334155');
    g.disc(34, 24, 5, '#fed7aa');
    g.rect(29, 24, 10, 4, primary);
    g.rect(29, 19, 10, 4, '#0f172a');
    g.rect(35, 22, 2, 2, secondary);
    g.applyOutline('#050814');
  } else {
    // Heavy earth bastion guardian with great hammer
    g.line(24, 44, 20, 57, 6, '#78350f');
    g.line(36, 44, 42, 57, 6, '#78350f');
    g.line(30, 44, 32, 29, 13, primary);
    g.rect(24, 28, 16, 7, secondary);
    g.disc(32, 22, 5.5, '#d97706');
    g.rect(29, 21, 7, 2, '#fef08a');
    // Great hammer
    const hx = active ? 50 : 44;
    const hy = active ? 50 : 20;
    g.line(36, 34, hx, hy, 3, '#a8a29e');
    g.rect(hx - 5, hy - 6, 11, 10, secondary);
    g.rect(hx - 4, hy - 5, 9, 3, '#fef9c3');
    g.applyOutline('#0b0908');
  }

  return g.toCanvas();
}
