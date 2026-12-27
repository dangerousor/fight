import type { FighterInk, Point } from './pixelPainter';

// Local coordinates let the same facets follow a wrist, hinge or shoulder.
export function at(g: FighterInk, x: number, y: number, angle = 0) {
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

export function ring(g: FighterInk, x: number, y: number, r: number, color: string, thickness = 0.8): void {
  let last: Point = [x + r, y];
  for (let i = 1; i <= 16; i++) {
    const t = i * Math.PI / 8;
    const next: Point = [x + Math.cos(t) * r, y + Math.sin(t) * r];
    g.limb(color, last, next, thickness, thickness);
    last = next;
  }
}
