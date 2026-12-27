import { GROUND_Y, STAGE_LEFT, STAGE_RIGHT, type FighterRuntime, type Joint, type ProjectileSpawnSpec, type VolleyArc } from './types';

// The same timeline drives the artwork, active hitboxes and F1 overlay.
export const BLINK_FRAME = 12;
export const CORE_RELEASE = 27;
export const CORE_IMPACT = 49;
export const METEOR_START = 8;
export const METEOR_FINISH = 42;
export const GRAB_END = 10;
export const THROW_IMPACT = 42;
export const TENSA_LIFT = 14;
export const SHELL_BREAK = 27;
export const TENSA_SPLIT = 37;
export const ROYAL_RELEASE = 54;
export const VOLLEY_CAST = 69;
export const VOLLEY_RELEASE = VOLLEY_CAST + 9;
export const VOLLEY_CLONES = 8;
export const VOLLEY_SCALE = 0.92;

export function volleyClone(f: FighterRuntime, index: number, frame = f.stateFrame) {
  if (!f.target) throw new Error('Missing volley target');
  const spread = 211;
  const center = Math.max(STAGE_LEFT + spread, Math.min(STAGE_RIGHT - spread, (f.x + f.target.x) / 2));
  const side = index * 2 / (VOLLEY_CLONES - 1) - 1;
  const x = center + f.facing * side * spread;
  const start = 12 + Math.round(Math.abs(side) * 6);
  const t = Math.min(1, Math.max(0, (frame - start) / 15));
  return {
    x: f.x + (x - f.x) * t,
    y: GROUND_Y - (105 - side * side * 27) * t - Math.sin(t * Math.PI) * 20,
    facing: x > f.target.x ? -1 : 1,
    age: frame - start,
  };
}

export function volleyArc(f: FighterRuntime, shot: ProjectileSpawnSpec): VolleyArc {
  const index = shot.volleyIndex;
  if (!f.target || index === undefined) throw new Error('Missing volley launch data');
  const main = index === VOLLEY_CLONES;
  const source = main ? f : volleyClone(f, index, shot.frame);
  const scale = main ? 1 : VOLLEY_SCALE;
  return {
    index,
    // Lifetime includes the release tick and the tick that removes the projectile.
    frames: shot.lifeFrames - 2,
    from: [source.x + source.facing * shot.offsetX * scale, source.y + shot.offsetY * scale],
    to: [f.target.x + (main ? 0 : f.facing * Math.cos(index * 2.4) * 16), GROUND_Y - 28],
    loft: main ? 42 : 14 + (index % 3) * 5,
  };
}

export function volleyPoint(arc: VolleyArc, age: number): Joint {
  const t = Math.min(1, age / arc.frames);
  return [
    arc.from[0] + (arc.to[0] - arc.from[0]) * t,
    arc.from[1] + (arc.to[1] - arc.from[1]) * t - 4 * arc.loft * t * (1 - t),
  ];
}

export function skyCore(f: FighterRuntime) {
  const charge = Math.min(1, f.stateFrame / CORE_RELEASE);
  const flight = Math.max(0, Math.min(1, (f.stateFrame - CORE_RELEASE) / (CORE_IMPACT - CORE_RELEASE)));
  const fromY = f.y - 59 - 23 * charge;
  return {
    x: f.x + ((f.target?.x ?? f.x) - f.x) * flight,
    y: fromY + (GROUND_Y - 24 - fromY) * flight ** 2 - 10 * Math.sin(Math.PI * flight),
    radius: 4 + 28 * charge,
  };
}

export function spiralPose(f: FighterRuntime) {
  if (f.currentMove?.ultimate !== 'spiralThrow' || !f.moveConnected || !f.target ||
      f.stateFrame <= GRAB_END || f.stateFrame >= THROW_IMPACT) return null;
  const t = (f.stateFrame - GRAB_END) / (THROW_IMPACT - GRAB_END);
  const angle = f.facing * (f.moveAwakened ? 2 : 3) * Math.PI * t;
  const base = f.target.y + (GROUND_Y - f.target.y) * t ** 3;
  return {
    x: f.target.x,
    y: base - (f.moveAwakened ? 72 : 102) * Math.sin(t * Math.PI) - 5,
    dx: f.facing * 11 * Math.cos(angle),
    dy: f.facing * 11 * Math.sin(angle),
    angle,
  };
}
