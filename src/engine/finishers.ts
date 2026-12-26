import { GROUND_Y, type FighterRuntime } from './types';

// The same timeline drives the artwork, active hitboxes and F1 overlay.
export const BLINK_FRAME = 12;
export const CORE_RELEASE = 27;
export const CORE_IMPACT = 49;
export const METEOR_START = 8;
export const METEOR_FINISH = 42;
export const GRAB_END = 10;
export const THROW_IMPACT = 42;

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
