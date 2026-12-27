import type { VfxEntity } from '../engine/types';
import { polygon } from './finisherArt';

type Ink = CanvasRenderingContext2D;
export const turn = 2 * Math.PI;
export const white = '#fff9e9', dark = '#0b0615', ice = '#86faff';
export const unit = (value: number) => Math.max(0, Math.min(1, value));
export const ease = (value: number) => 1 - (1 - unit(value)) ** 3;

export function disc(c: Ink, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fill();
}

export function halo(c: Ink, r: number, color: string) {
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, `${color}00`);
  disc(c, 0, 0, r, gradient);
}

export function glow(c: Ink, x: number, y: number, radius: number, color: string, alpha: number) {
  c.save();
  c.translate(x, y);
  c.globalAlpha *= alpha;
  halo(c, radius, color);
  c.restore();
}

export function arc(c: Ink, color: string, radius: number, height: number, angle: number, width: number) {
  c.beginPath();
  c.ellipse(0, 0, radius, height, 0, angle, angle + 2.4);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function fragments(c: Ink, color: string, t: number, reach: number) {
  for (let i = 0; i < 23; i++) {
    const x = Math.sin(i * 2.41) * reach * (0.18 + t) * (0.5 + i % 5 * 0.14);
    const y = -Math.abs(Math.cos(i * 1.6)) * Math.sin(Math.PI * t) * reach * 0.79;
    polygon(c, i % 4 ? color : white, x - 3, y + 2, x + 1, y - 5, x + 3, y);
    polygon(c, dark, x - 3, y + 2, x + 3, y, x + 2, y + 3);
  }
}

export function impactOrigin(c: Ink, v: VfxEntity, t: number, still: boolean) {
  c.translate(v.x, v.y);
  c.scale(v.facing, 1);
  c.globalAlpha = (still ? 0.52 : 1) * Math.min(1, (1 - t) * 1.54);
}
