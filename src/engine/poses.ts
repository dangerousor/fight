import {
  STAGE_LEFT, STAGE_RIGHT, type Facing, type FighterPose, type FighterRuntime,
  type HitboxSpec, type Joint, type PoseTrack, type StrikePart,
} from './types';

export function poseIndex(track: PoseTrack, frame: number): number {
  let i = track.length - 1;
  while (i > 0 && track[i][0] > frame) i--;
  return i;
}

export function contactLine(pose: FighterPose, part: StrikePart): [Joint, Joint] {
  if (part === 'weapon') {
    if (!pose.weapon) throw new Error('Missing weapon at contact');
    return [pose.hand, pose.weapon.tip];
  }
  if (part === 'chakra') {
    if (!pose.chakra) throw new Error('Missing chakra at contact');
    return [pose.chakra.center, pose.chakra.center];
  }
  const tip = pose[part];
  if (!tip) throw new Error(`Missing ${part} in attack pose`);
  if (part === 'edge' || part === 'shortEdge') {
    return [part === 'edge' ? pose.hand : pose.offHand, tip];
  }
  const foot = part === 'frontFoot';
  const base = foot ? pose.hip : pose.shoulder;
  return [[(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2], [tip[0] + (foot ? 4 : 2), tip[1] - 1]];
}

// Echoes use their owner's action clock, but run to a point fixed on entry.
// No independent timer can tick through hitstop or survive a cancelled move.
export function echoActor(f: FighterRuntime, hit: HitboxSpec) {
  const echo = hit.echo;
  if (!echo || !f.target || !f.currentMove?.hitboxes.includes(hit) || (hit.requiresHit && !f.moveConnected)) return null;
  const age = f.stateFrame - echo.track[0][0];
  const remaining = hit.endFrame + 7 - f.stateFrame;
  if (age < 0 || remaining < 0) return null;
  const run = Math.min(1, age / (hit.startFrame - echo.track[0][0]));
  const rearSpace = f.facing > 0 ? STAGE_RIGHT - f.target.x : f.target.x - STAGE_LEFT;
  const facing: Facing = echo.reverse && rearSpace >= 24 ? (f.facing === 1 ? -1 : 1) : f.facing;
  const fall = Math.min(1, Math.max(0, (f.stateFrame - hit.startFrame) / Math.max(1, hit.endFrame - hit.startFrame)));
  const gap = echo.drop ? hit.offsetX + (1 - fall) * echo.travel : 24 + (1 - run) * echo.travel;
  const height = echo.drop ? echo.drop * (1 - fall ** 2) - (1 - run) ** 2 * 37 : Math.sin(run * Math.PI) * echo.arc;
  return {
    x: Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.target.x - facing * gap)),
    y: f.target.y - echo.elevation - height,
    facing,
    age,
    remaining,
    track: echo.track,
  };
}
