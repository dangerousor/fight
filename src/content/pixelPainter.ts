import { RENDER_SCALE, type FighterAnimKey, type FighterPalette, type FighterTheme, type Joint } from '../engine/types';
import { dressHead, drawBackGear, drawEquipment, poseWithGear } from './equipment';

export const SPRITE_W = 64;
export const SPRITE_H = 64;
export const SPRITE_FOOT_Y = 58;
export const SPRITE_CENTER_X = 32;
const PAD = 24;
interface SpriteCanvas extends HTMLCanvasElement {
  readonly poseOrigin?: { x: number; y: number; scale: number; prone: boolean };
}

export function drawFighterSprite(ctx: CanvasRenderingContext2D, sprite: SpriteCanvas): void {
  const frame = sprite.poseOrigin;
  if (frame) {
    if (frame.prone) {
      ctx.save();
      ctx.translate(23, -8);
      ctx.scale(1, 0.55);
      ctx.rotate(-Math.PI / 2);
    }
    ctx.drawImage(sprite, -frame.x, -frame.y, sprite.width / frame.scale, sprite.height / frame.scale);
    if (frame.prone) ctx.restore();
    return;
  }
  ctx.drawImage(sprite, -SPRITE_CENTER_X - PAD, -SPRITE_FOOT_Y - PAD, SPRITE_W + 2 * PAD, SPRITE_H + 2 * PAD);
}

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
        if (!c) continue;
        const start = x;
        while (x + 1 < this.width && this.pixels[y * this.width + x + 1] === c) x++;
        ctx.fillStyle = c;
        ctx.fillRect(start, y, x - start + 1, 1);
      }
    }

    if (glowOverlays?.length) {
      ctx.scale(RENDER_SCALE, RENDER_SCALE);
      ctx.translate(PAD, PAD);
      for (const overlay of glowOverlays) {
        overlay.draw(ctx);
      }
    }
    return canvas;
  }
}

export type Point = [number, number];

// Poses stay in arena units. Rasterize the costume on a finer grid, including
// padding for hair, scarves and the follow-through of kicks.
export class FighterInk extends PixelGrid {
  constructor(private readonly x0 = PAD, private readonly y0 = PAD,
    width = SPRITE_W + 2 * PAD, height = SPRITE_H + 2 * PAD, private readonly scale = RENDER_SCALE) {
    super(width * scale, height * scale);
  }

  toPoseCanvas(prone = false): SpriteCanvas {
    return Object.assign(this.toCanvas(), {
      poseOrigin: { x: this.x0, y: this.y0, scale: this.scale, prone },
    });
  }

  box(color: string, x: number, y: number, w: number, h: number): void {
    this.rect((x + this.x0) * this.scale, (y + this.y0) * this.scale, w * this.scale, h * this.scale, color);
  }

  dot(color: string, x: number, y: number, radius: number): void {
    this.disc((x + this.x0) * this.scale, (y + this.y0) * this.scale, radius * this.scale, color);
  }

  polygon(color: string, ...points: number[]): void {
    let top = this.height;
    let bottom = 0;
    for (let i = 0; i < points.length; i++) {
      points[i] = (points[i] + (i % 2 ? this.y0 : this.x0)) * this.scale;
      if (i % 2 === 1) {
        top = Math.min(top, points[i]);
        bottom = Math.max(bottom, points[i]);
      }
    }
    const cuts: number[] = [];
    for (let y = Math.round(top); y < bottom; y++) {
      cuts.length = 0;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1];
        const b = points[j + 1];
        if ((a > y + 0.5) !== (b > y + 0.5)) {
          cuts.push(Math.round(points[i] + ((y + 0.5 - a) * (points[j] - points[i])) / (b - a)));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k < cuts.length; k += 2) {
        this.rect(cuts[k], y, cuts[k + 1] - cuts[k], 1, color);
      }
    }
  }

  limb(color: string, a: Joint, b: Joint, start: number, end: number): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const x = dy / len;
    const y = -dx / len;
    this.polygon(color,
      a[0] + x * start, a[1] + y * start, b[0] + x * end, b[1] + y * end,
      b[0] - x * end, b[1] - y * end, a[0] - x * start, a[1] - y * start);
    this.disc((a[0] + this.x0) * this.scale, (a[1] + this.y0) * this.scale, (start - 0.25) * this.scale, color);
    this.disc((b[0] + this.x0) * this.scale, (b[1] + this.y0) * this.scale, (end - 0.25) * this.scale, color);
  }
}

export interface Pose {
  hipX: number;
  hipY: number;
  leanX: number;
  headOffX: number;
  headOffY: number;
  frontFoot: [number, number];
  frontKnee?: Point;
  backFoot: [number, number];
  frontHand: [number, number];
  frontElbow?: Point;
  backHand: [number, number];
  scarfWave: number;
  slashArc?: { x: number; y: number; r: number; startAngle: number; endAngle: number; color: string };
  chargeOrb?: { x: number; y: number; r: number; color: string; core: string };
  flurryHands?: Array<[number, number]>;
  knockedFlat?: boolean;
  roll?: number;
}

function getPose(style: FighterTheme, anim: FighterAnimKey, frameIdx: number, pal: FighterPalette): Pose {
  const bob = frameIdx % 2 === 0 ? 0 : 1;
  const armor = style === 'star';
  switch (anim) {
    case 'idle': {
      const b = [0, 0.5, 1, 1, 0.5, 0][frameIdx % 6];
      return {
        hipX: 31,
        hipY: (armor ? 43 : 42) + b,
        leanX: armor ? 4 : 1.5,
        headOffX: armor ? 5 : 2,
        headOffY: -17,
        backFoot: [armor ? 17 : 20, 57],
        frontFoot: [armor ? 42 : 43, 57],
        backHand: armor ? [20, 33 + b] : [27, 27 + b * 2],
        frontHand: armor ? [47, 28 + b] : [43, 24 + b * 2],
        scarfWave: frameIdx * 0.2,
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
        hipX: 31,
        hipY: 42,
        leanX: 0,
        headOffX: -1,
        headOffY: -17,
        backFoot: [29, 58],
        frontFoot: [35, 56],
        backHand: [25, 40],
        frontHand: [38, 37],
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
        frontFoot: armor ? [36, frameIdx === 1 ? 38 : 46] : [kickExt, frameIdx === 1 ? 33 : 42],
        frontKnee: armor && frameIdx === 1 ? [48, 29] : undefined,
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
        leanX: armor ? -7 : 7,
        headOffX: armor ? -5 : 6,
        headOffY: -16,
        backFoot: [19, 57],
        frontFoot: armor ? [ext, frameIdx === 1 ? 27 : 44] : [43, 57],
        backHand: [24, 38],
        frontHand: armor ? [34, 31] : [ext, 31],
        scarfWave: 8,
        slashArc:
          frameIdx === 1
            ? { x: 47, y: 31, r: 14, startAngle: -1.2, endAngle: 1.2, color: pal.auraPrimary }
            : undefined,
      };
    }
    case 'light4':
      if (frameIdx !== 1) return getPose(style, 'idle', frameIdx, pal);
      return armor ? {
        ...getPose(style, 'light1', 1, pal), hipY: 44, leanX: 7, frontHand: [52, 23], frontElbow: [49, 38],
        slashArc: { x: 40, y: 31, r: 15, startAngle: -0.9, endAngle: 0.7, color: pal.accentGlow },
      } : {
        ...getPose(style, 'light2', 1, pal), frontFoot: [37, 42], frontKnee: [50, 28], frontHand: [39, 24],
      };
    case 'light5':
      if (frameIdx !== 1) return getPose(style, frameIdx ? 'block' : 'dash', 0, pal);
      return armor ? {
        ...getPose(style, 'light1', 1, pal), hipX: 35, leanX: 8, headOffX: 7,
        frontHand: [61, 29], backHand: [20, 38], backFoot: [12, 57], frontFoot: [45, 57], scarfWave: 9,
      } : {
        ...getPose(style, 'light2', 1, pal), leanX: -7, headOffX: -5, frontFoot: [60, 22], backHand: [12, 36],
        slashArc: { x: 35, y: 34, r: 27, startAngle: -0.9, endAngle: 0.74, color: pal.accent },
      };
    case 'drive':
      if (frameIdx === 1) return { ...getPose(style, 'light1', 1, pal), hipY: 46, frontHand: [53, 39] };
      if (frameIdx === 2) return { ...getPose(style, 'light4', 1, pal), backFoot: [15, 56] };
      return getPose(style, 'dash', 0, pal);
    case 'cross':
      if (frameIdx !== 1) return getPose(style, 'dash', 0, pal);
      return armor ? getPose(style, 'light3', 1, pal) : getPose(style, 'advance', 1, pal);
    case 'airFollow':
      if (frameIdx !== 1) return getPose(style, 'jump', 0, pal);
      return armor ? {
        ...getPose(style, 'light3', 1, pal), hipY: 38, frontFoot: [58, 39], backFoot: [19, 46],
      } : {
        ...getPose(style, 'light1', 1, pal), hipY: 38, leanX: 7, backFoot: [14, 42],
        frontFoot: [35, 52], frontHand: [57, 40],
      };
    case 'airSpike':
      if (frameIdx !== 1) return getPose(style, frameIdx ? 'fall' : 'jump', 0, pal);
      return {
        ...getPose(style, 'downAttack', 1, pal), hipY: 36, leanX: 8, headOffX: 9,
        backFoot: [14, 40], frontFoot: armor ? [54, 55] : [33, 49],
        frontHand: armor ? [43, 28] : [54, 52], backHand: armor ? [17, 24] : [49, 51],
      };
    case 'waveRise':
      return {
        ...getPose(style, 'special', frameIdx, pal), hipY: 45, leanX: 1,
        frontHand: [50, frameIdx ? 17 : 37], backHand: [46, 25], chargeOrb: undefined,
      };
    case 'waveSkim':
      return {
        ...getPose(style, 'downAttack', 1, pal), hipY: 48, backFoot: [13, 57], frontFoot: [40, 57],
        frontHand: [frameIdx ? 54 : 36, 51], frontKnee: [44, 44], slashArc: undefined,
      };
    case 'upAttack': {
      const lift = frameIdx === 0 ? 3 : frameIdx === 1 ? -3 : -1;
      if (armor) {
        return {
          hipX: 33, hipY: 40 + lift, leanX: frameIdx ? -9 : 4, headOffX: frameIdx ? -10 : 5, headOffY: -15,
          backFoot: [frameIdx ? 29 : 21, 54 + lift],
          frontFoot: frameIdx === 0 ? [42, 56] : frameIdx === 1 ? [46, 6] : [53, 20],
          frontKnee: frameIdx === 1 ? [43, 21] : undefined,
          backHand: [12, 35 + lift], frontHand: [34, 26 + lift], scarfWave: 8,
          slashArc: frameIdx === 1 ? { x: 31, y: 27, r: 24, startAngle: -1.08, endAngle: 0.55, color: pal.auraPrimary } : undefined,
        };
      }
      return {
        hipX: 33,
        hipY: 41 + lift,
        leanX: 4,
        headOffX: 3,
        headOffY: -17,
        backFoot: [25, 55 + lift],
        frontFoot: [41, 49 + lift],
        backHand: [27, 36 + lift],
        frontHand: frameIdx === 0 ? [36, 39] : frameIdx === 1 ? [45, 5] : [43, 17],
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
        frontFoot: armor ? [39, frameIdx ? 51 : 37] : [42, 57],
        frontKnee: armor ? [49, frameIdx ? 39 : 25] : undefined,
        backHand: [28, 37],
        frontHand: armor ? [45, 26] : [smash, smashY],
        scarfWave: 6,
        slashArc:
          frameIdx === 1
            ? { x: 46, y: 44, r: 13, startAngle: -0.5, endAngle: 1.4, color: pal.auraPrimary }
            : undefined,
      };
    }
    case 'airAttack':
      if (frameIdx === 2) return getPose(style, 'fall', 0, pal);
      return {
        hipX: 32,
        hipY: 36,
        leanX: 3,
        headOffX: 2,
        headOffY: -16,
        backFoot: [23, 45],
        frontFoot: frameIdx ? [55, armor ? 47 : 43] : [40, 41],
        backHand: [21, 30],
        frontHand: [41, 29],
        scarfWave: 7,
        slashArc: frameIdx ? { x: 44, y: 41, r: 12, startAngle: -0.5, endAngle: 1.3, color: pal.accentGlow } : undefined,
      };
    case 'advance': {
      if (frameIdx === 0 || frameIdx === 3) return getPose(style, 'dash', frameIdx, pal);
      if (armor && frameIdx === 2) return getPose(style, 'light2', 1, pal);
      return armor ? {
        hipX: 32, hipY: 51, leanX: -7, headOffX: -5, headOffY: -16,
        backFoot: [19, 56], frontFoot: [59, 54], frontKnee: [47, 49],
        backHand: [13, 53], frontHand: [39, 35], scarfWave: 9,
        slashArc: { x: 44, y: 47, r: 15, startAngle: 0, endAngle: 1.3, color: pal.auraPrimary },
      } : {
        hipX: 34, hipY: 44, leanX: 6, headOffX: 6, headOffY: -17,
        backFoot: [13, 56], frontFoot: [44, 57],
        backHand: [29, 40], frontHand: [43, 30], frontElbow: [frameIdx === 1 ? 55 : 50, 32], scarfWave: 8,
        slashArc: { x: 45, y: 32, r: 12, startAngle: -0.95, endAngle: 0.4, color: pal.auraPrimary },
      };
    }
    case 'retreat': {
      if (armor) {
        return {
          ...getPose(style, 'jump', 0, pal), roll: -frameIdx * Math.PI / 2,
          backFoot: [22, 45], frontFoot: [38, 44], backHand: [21, 26], frontHand: [45, 26],
        };
      }
      if (frameIdx < 2) return { ...getPose(style, 'block', 0, pal), leanX: -6, hipY: 46 };
      if (frameIdx === 4) return getPose(style, 'idle', 0, pal);
      return {
        hipX: 32, hipY: 49, leanX: -7, headOffX: -5, headOffY: -16,
        backFoot: [21, 57], frontFoot: [frameIdx === 2 ? 60 : 51, 52], frontKnee: [45, 47],
        backHand: [16, 54], frontHand: [36, 30], scarfWave: 7,
        slashArc: { x: 41, y: 38, r: 20, startAngle: 0.1, endAngle: 1.5, color: pal.auraPrimary },
      };
    }
    case 'command': {
      if (!armor) {
        if (frameIdx < 3) return getPose(style, 'charge', frameIdx, pal);
        if (frameIdx === 5) return getPose(style, 'block', 0, pal);
        return {
          ...getPose(style, 'beam', frameIdx, pal), leanX: 8, backFoot: [12, 57],
          backHand: [48, 26], frontHand: [57, 35], scarfWave: 10,
        };
      }
      if (!frameIdx || frameIdx === 5) return getPose(style, 'idle', 2, pal);
      const height = [0, 44, 31, 19, 33][frameIdx];
      return {
        ...getPose(style, 'light3', 1, pal), frontFoot: [58, height], backFoot: [31, 57],
        backHand: [13, 23 + height * 0.3], frontHand: [35, 33],
        slashArc: { x: 37, y: 33, r: 22, startAngle: -0.9 + (height - 30) / 25, endAngle: 0.9, color: pal.accentGlow },
      };
    }
    case 'superUp': {
      if (frameIdx === 8) return getPose(style, 'block', 0, pal);
      if (!armor) {
        if (frameIdx < 4) return {
          ...getPose(style, 'charge', frameIdx, pal), backFoot: [16, 57], frontFoot: [44, 57],
          leanX: frameIdx === 3 ? 3 : -3, frontHand: [30, 40], backHand: [24, 35],
          chargeOrb: { x: 27, y: 38, r: 3 + frameIdx * 1.4, color: '#29d8ff', core: '#f6ffff' },
        };
        return {
          ...getPose(style, 'beam', frameIdx, pal), chargeOrb: undefined,
          hipY: 45 + bob, leanX: 8, headOffX: 6, backFoot: [10, 57], frontFoot: [44, 57],
          frontHand: [frameIdx === 7 ? 45 : 55, 33], backHand: [53, 25],
        };
      }
      if (frameIdx < 2 || frameIdx === 6) return {
        ...getPose(style, 'idle', 1, pal), leanX: -3, frontHand: [24, 34], backHand: [43, 25], backFoot: [15, 57],
      };
      if (frameIdx === 7) return {
        ...getPose(style, 'light5', 1, pal), frontHand: [63, 30], backHand: [20, 41], slashArc: undefined,
      };
      return {
        ...getPose(style, 'light1', 1, pal), backFoot: [16, 57], frontFoot: [43, 57],
        hipY: 43 + bob, leanX: 6 + bob, scarfWave: 8, slashArc: undefined,
        frontHand: bob ? [35, 36] : [58, frameIdx < 4 ? 25 : 34],
        backHand: bob ? [57, frameIdx < 4 ? 30 : 22] : [28, 36],
      };
    }
    case 'superDown': {
      if (frameIdx === 6) return getPose(style, 'idle', 0, pal);
      if (armor) {
        if (!frameIdx) return getPose(style, 'dash', 0, pal);
        if (frameIdx >= 4) return {
          ...getPose(style, 'block', 0, pal), hipY: 48, leanX: 7, backFoot: [15, 57],
          frontHand: [47, 54], backHand: [25, 37],
        };
        return {
          ...getPose(style, 'jump', 0, pal), hipY: 40, leanX: 6, headOffX: 4, scarfWave: 9,
          backFoot: frameIdx === 1 ? [13, 57] : [22, 44], frontFoot: frameIdx === 1 ? [43, 57] : [38, 50],
          backHand: [51, 25], frontHand: [52, 36], frontElbow: [47, 42],
        };
      }
      if (frameIdx <= 2) return {
        ...getPose(style, 'victory', 0, pal), hipY: 40, leanX: 0, backFoot: [21, 57], frontFoot: [42, 57],
        frontHand: [45, 13 - frameIdx * 5], backHand: [18, 13 - frameIdx * 5], frontElbow: [43, 15],
      };
      return {
        ...getPose(style, 'special', 0, pal), leanX: 7, hipY: 44, headOffX: 7, backFoot: [13, 57],
        frontHand: [56, frameIdx === 3 ? 14 : 39], backHand: [52, frameIdx === 3 ? 8 : 32],
      };
    }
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

function drawHead(g: FighterInk, x: number, y: number, p: FighterPalette, style: FighterTheme, burst: boolean, hurt: boolean): void {
  const paint = (color: string, ...coords: number[]) =>
    g.polygon(color, ...coords.map((v, i) => v + (i % 2 ? y : x)));
  const shine = '#fff4dc';
  paint(p.outline, -6, -5, 5, -5, 6, 0, 7.5, 2, 6, 2.5, 5, 5.5, 2, 6.5, -4.5, 4, -7, 1);
  paint(p.skinShadow, -5.5, -5, 4, -5, 5.5, 0, 7, 1.5, 5, 2, 5, 5, 2, 6, -4, 3.5);
  paint(p.skin, -2, -4, 4.5, -4, 5.5, 0, 6.5, 1.5, 5, 2, 4.5, 5, 2, 5.5, -1.5, 2.5);
  paint(shine, 0, 2, 4, 1.5, 2.5, 3);
  if (style === 'star') {
    paint(p.hair, -5, 5, -11, 4, -7, 1, -13, 0, -7, -3, -13, -7, -6, -6, -8, -10,
      -1, -8.5, 3, -11, 2, -8, 7.5, -7, 5, -5, 7, -2, 2, -4, -2, 0, -3, 3, -5, 1);
    paint(p.hairHighlight, -11, -6, -4, -5.5, -6, -8.5, 3, -7.5, -5, -4);
    paint(p.hairHighlight, -10, 0, -3.5, -3.5, -5.5, -0.5);
    paint(p.outfitShadow, -7, -1, -10, -7, -4, -4, 6, -5, 5.5, -2, -2, -1, -4, 2);
    paint(p.outfitPrimary, -8.5, -5.5, -4, -3.5, 6, -4.5, 5.5, -3, -3, -2, -4, 0);
    paint('#ffffff', -6, -4, -1, -3.5, -3, -3);
    paint(p.outfitSecondary, 1, -4.5, 3.5, -6.5, 5, -4, 3.5, -2);
    paint(p.accentGlow, 2, -4, 3.5, -6, 4.5, -4, 3.5, -2.5);
    g.box('#ffffff', x + 3, y - 5, 1, 1);
  } else if (style === 'flame') {
    const lift = burst ? 2 : 0;
    paint(p.hair, -4, 5, -8, 2, -6, 1, -11, 0, -7, -3, -13, -7, -6.5, -6,
      -10, -11 - lift, -3, -8, -3.5, -13 - lift, 1, -9, 5.5, -12 - lift, 5, -8, 9, -8,
      5, -4, 6, -1, 2, -3.5, -1, 0.5, -2, -3, -3.5, 2);
    paint(p.hairHighlight, -9, -9, -2, -6.5, -6, -6, -3, -4.5, -8, -6);
    paint(p.hairHighlight, -2.5, -11 - lift, 1, -7.5, 5, -11 - lift, 2.5, -6, -1, -6);
    paint(p.accent, 5, -8, 8, -8, 4.5, -6.5);
    paint(p.outfitShadow, -8, -2.5, 4.5, -4, 5.5, -2.5, -7, -0.5);
    paint(p.outfitPrimary, -8, -3, 4, -4, 5, -3, -7, -1.5);
    paint(p.hair, -3, -6, 1, -5, -1, 0.5);
  } else {
    dressHead(g, style, x, y, p, burst);
    if (style === 'prism') return;
  }
  // Ink the expression after the fringe and headband.
  paint(p.skinShadow, -4, 0, -2, 0, -1, 3, -3, 2);
  g.box(p.skin, x - 3.5, y + 0.5, 1.5, 1);
  paint(p.outline, -0.5, -1.5, 5, -0.5, 4.5, 0.5, 1, -0.5);
  if (hurt) {
    paint(p.outline, 0, 1.5, 4.5, 0, 4, 1, 1, 2);
    g.box(p.outline, x + 2, y + 3.5, 2.5, 1);
  } else {
    paint(p.outline, 0, -0.5, 4.5, 0, 4, 2, 1, 1.5);
    paint('#ffffff', 0.5, 0, 4, 0.5, 4, 1.5, 1.5, 1.5);
    g.box(burst ? p.auraPrimary : p.outline, x + 3, y, 1.5, 1.5);
    g.box('#ffffff', x + 3, y, 0.5, 0.5);
    paint(p.outline, 2, 4, 4.5, 3, 5, 3.5, 2, 4.5);
  }
}

function drawLeg(g: FighterInk, pose: Pose, pal: FighterPalette, armor: boolean, front: boolean): void {
  const [x, y] = front ? pose.frontFoot : pose.backFoot;
  const hip: Point = [pose.hipX + (front ? 2 : -2), pose.hipY - 3];
  const knee: Point = (front && pose.frontKnee) || [
    (hip[0] + x) / 2 + (front ? 3 : 1), (hip[1] + y) / 2 - (front ? 2 : 1),
  ];
  const [kx, ky] = knee;
  const ankle: Point = [x, y - 2];
  const main = front ? pal.outfitPrimary : pal.outfitShadow;
  const dark = armor ? pal.outfitSecondary : pal.outfitShadow;
  const rim = armor ? '#ffffff' : pal.accent;
  g.limb(pal.outline, hip, knee, 4.7, 3.7);
  g.limb(pal.outline, knee, ankle, 3.6, 2.9);
  g.limb(armor ? dark : main, hip, knee, 4, 3.1);
  g.limb(main, knee, ankle, 3, 2.3);
  if (armor) {
    g.limb(main, [hip[0] + 1, hip[1] + 1], [kx + 1, ky - 1], 2.6, 1.4);
    g.polygon(pal.outline, kx - 3, ky - 1, kx + 3, ky - 4, kx + 4, ky, kx, ky + 4);
    g.polygon(main, kx - 2, ky - 1, kx + 2.5, ky - 3, kx + 3, ky, kx + 0.5, ky + 3);
    g.box(pal.accentGlow, kx + 1, ky - 1.5, 1.5, 2);
  } else {
    g.polygon(dark, hip[0] - 3, hip[1], kx, ky - 0.5, kx - 3, ky + 1, kx - 1.5, ky + 3);
    g.polygon(dark, kx - 2, ky - 2, kx + 3, ky, kx - 1, ky);
  }
  if (front) {
    g.limb(rim, [hip[0] + 2, hip[1] + 0.5], [kx + 2, ky - 2], 0.65, 0.35);
  }
  const cuff: Point = [x * 0.62 + kx * 0.38, (y - 2) * 0.62 + ky * 0.38];
  g.limb(pal.boot, cuff, ankle, 2.8, 2.5);
  g.box(armor ? pal.accent : pal.outfitSecondary, cuff[0] - 2.5, cuff[1] - 1, 5, 1.5);
  g.polygon(pal.outline, x - 3, y - 3, x + 1, y - 4, x + 5, y - 1.5, x + 5.5, y + 1, x - 3, y + 1);
  g.polygon(pal.boot, x - 2.5, y - 3, x + 1, y - 3.5, x + 5, y - 1.5, x + 5, y, x - 2.5, y);
  g.box(rim, x + 1, y - 2, 3, 0.75);
}

function drawArm(g: FighterInk, pose: Pose, pal: FighterPalette, armor: boolean, front: boolean): void {
  const [x, y] = front ? pose.frontHand : pose.backHand;
  const shoulder: Point = [pose.hipX + pose.leanX + (front ? 1 : -4), pose.hipY - 14];
  const bend = Math.max(0, 8 - Math.hypot(x - shoulder[0], y - shoulder[1]) * 0.35);
  const elbow: Point = (front && pose.frontElbow) || [(shoulder[0] + x) / 2 - (front ? 0 : 3), (shoulder[1] + y) / 2 + bend];
  const wrist: Point = [x * 0.65 + elbow[0] * 0.35, y * 0.65 + elbow[1] * 0.35];
  const hand: Point = [x, y];
  const mid = armor ? pal.outfitShadow : pal.skinShadow;
  const light = armor ? pal.outfitPrimary : pal.skin;
  g.limb(pal.outline, shoulder, elbow, 3.6, 2.7);
  g.limb(mid, shoulder, elbow, 3, 2.2);
  if (front) g.limb(light, [shoulder[0] + 0.5, shoulder[1] - 1], elbow, 2.2, 1.4);
  g.limb(pal.outline, elbow, hand, 2.9, 2.4);
  g.limb(front ? light : mid, elbow, hand, 2.3, 1.9);
  g.limb(pal.outfitSecondary, wrist, hand, armor ? 3.1 : 2.6, 2.1);
  g.limb(armor ? light : pal.accent, [wrist[0], wrist[1] - 1], [x, y - 1], 1.1, 0.55);
  g.polygon(pal.outline, x - 2.5, y - 1, x - 1, y - 3.5, x + 2.5, y - 3, x + 3, y + 1.5, x, y + 3, x - 2.5, y + 2);
  g.polygon(mid, x - 2, y - 1, x - 0.5, y - 3, x + 2, y - 2.5, x + 2.5, y + 1, x, y + 2.5, x - 2, y + 1);
  g.box(light, x - 1, y - 2.5, 3, 2);
  g.box(armor ? pal.accentGlow : '#fff3d6', x - 0.5, y - 2.5, 2, 0.75);
  g.box(pal.outline, x + 1, y, 1.5, 0.5);
}

export function renderFighterFrameCanvas(
  style: FighterTheme,
  pal: FighterPalette,
  anim: FighterAnimKey,
  frameIdx: number,
  isBurst: boolean
): HTMLCanvasElement {
  const g = new FighterInk();
  const signature = isBurst || (style !== 'flame' && style !== 'star');
  const technique = signature && (anim === 'superUp' || (anim === 'superDown' && style !== 'star'));
  const pose = technique
    ? getPose(style, frameIdx < 2 ? 'charge' : anim === 'superUp' ? 'waveRise' : 'waveSkim', frameIdx < 2 ? frameIdx : 1, pal)
    : getPose(style, anim, frameIdx, pal);
  if (signature) poseWithGear(pose, style, anim, frameIdx);
  const armor = style === 'star' || style === 'prism';
  const x = pose.hipX;
  const y = pose.hipY - 4;
  const sx = x + pose.leanX;
  const sy = y - 12;
  const wave = Math.sin((pose.scarfWave + frameIdx) * 0.9) * 3;
  if (signature) drawBackGear(g, style, pose, pal, isBurst, wave);
  if (style === 'star') {
    const tail = Math.max(-PAD + 2, sx - 26 - pose.scarfWave * 0.6);
    g.polygon(pal.accent, sx, sy, sx - 9, sy - 1, sx - 16, sy + 2 + wave, tail, sy - 2 + wave,
      tail + 6, sy + 3 + wave, tail + 2, sy + 6 + wave, sx - 14, sy + 6 + wave, sx, sy + 3);
    g.polygon('#ffcd9c', sx - 2, sy, sx - 16, sy + 3 + wave, tail, sy - 2 + wave, sx - 16, sy + 1.5 + wave);
    g.polygon(pal.accent, sx - 4, sy + 1, sx - 14, sy + 9, tail + 3, sy + 10 - wave, sx - 14, sy + 6);
  } else if (style === 'flame') {
    g.polygon(pal.outfitSecondary, x, y - 2, x - 10, y, x - 22, y + 4 + wave, x - 17, y + 5 + wave,
      x - 20, y + 7 + wave, x - 9, y + 3, x, y + 1);
    g.polygon(pal.accent, x, y, x - 11, y + 2, x - 15, y + 10 - wave, x - 9, y + 4);
  }
  drawLeg(g, pose, pal, armor, false);
  drawArm(g, pose, pal, armor, false);
  drawLeg(g, pose, pal, armor, true);

  g.polygon(pal.outline, sx - 7, sy - 2, sx + 5, sy - 3, sx + 7, sy + 3, x + 5, y + 2, x - 6, y + 2);
  g.polygon(pal.outfitShadow, sx - 6, sy - 1, sx + 5, sy - 2, sx + 6, sy + 3, x + 4, y, x - 5, y);
  g.polygon(pal.outfitPrimary, sx - 3, sy, sx + 5, sy - 1, sx + 6, sy + 4, x + 3, y - 1, x - 2, y - 2);
  if (armor) {
    g.polygon(pal.outfitSecondary, sx - 6, sy + 4, sx + 2, sy + 7, sx + 6, sy + 5, x + 4, y, x - 4, y);
    g.polygon(pal.outfitPrimary, sx - 9, sy + 1, sx - 7, sy - 4, sx - 2, sy - 3, sx, sy + 1, sx - 7, sy + 4);
    g.polygon('#ffffff', sx - 9, sy + 1, sx - 7, sy - 4, sx - 2, sy - 3, sx - 6, sy - 2);
    g.polygon(pal.outfitShadow, sx - 8, sy + 2, sx, sy, sx - 1, sy + 2, sx - 7, sy + 4);
    g.polygon(pal.accent, sx - 6, sy - 3, sx + 5, sy - 2, sx + 3, sy + 2, sx - 5, sy);
    g.polygon(pal.accentGlow, sx - 3, sy + 3, sx, sy + 2, sx + 1, sy, sx + 2, sy + 3, sx + 5, sy + 4, sx + 1, sy + 7);
    g.box('#ffffff', sx, sy + 2.5, 1.5, 2);
  } else {
    g.polygon(pal.outfitSecondary, sx - 4, sy - 2, sx + 5, sy - 2, sx + 2, sy + 6);
    g.polygon(pal.skinShadow, sx - 2, sy - 4, sx + 4, sy - 3, sx + 2, sy + 2);
    g.polygon(pal.accent, sx - 6, sy - 2, sx - 4, sy - 2, sx + 2, sy + 6, sx - 2, sy + 3);
    g.polygon(pal.outfitShadow, x - 4, y - 5, x + 5, y - 9, x + 4, y - 6);
    g.polygon(pal.accent, x - 5, y - 2, x + 4, y - 6, x, y - 3);
  }
  g.polygon(pal.outline, x - 6, y - 3, x + 5, y - 2, x + 5, y + 2, x - 6, y + 1);
  g.box(armor ? pal.accent : pal.outfitSecondary, x - 5.5, y - 2, 10, 2);
  g.box(armor ? pal.accentGlow : pal.accent, x + 1, y - 2, 2, 2.5);
  drawHead(g, x + pose.headOffX, pose.hipY + pose.headOffY - 5, pal, style, isBurst, anim === 'hurt' || !!pose.knockedFlat);
  drawArm(g, pose, pal, armor, true);
  if (signature) drawEquipment(g, style, pose, pal, isBurst, anim, frameIdx);

  // Automatic 1px dark outline makes everything pop cleanly against any background!
  g.applyOutline(pal.outline);

  if (pose.knockedFlat || pose.roll) {
    const flat = document.createElement('canvas');
    flat.width = g.width;
    flat.height = g.height;
    const ctx = flat.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(flat.width / 2, pose.knockedFlat ? (PAD + 51) * RENDER_SCALE : flat.height / 2);
    if (pose.knockedFlat) ctx.scale(1, 0.78);
    ctx.rotate(pose.roll ?? -Math.PI / 2);
    ctx.drawImage(g.toCanvas(), -flat.width / 2, -flat.height / 2);
    return flat;
  }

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
