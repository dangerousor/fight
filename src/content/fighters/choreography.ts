import { contactLine, poseIndex } from '../../engine/poses';
import type {
  FighterConfig, FighterForm, FighterPose, HitboxSpec, MoveDef, MoveId, PoseTrack, ProjectileSpawnSpec, SfxId, Stances, StrikePart,
} from '../../engine/types';

export interface Choreography {
  stances: Stances;
  actions: Record<Exclude<MoveId, 'burst'>, PoseTrack>;
}

const swings: Record<StrikePart, SfxId> = {
  edge: 'bladeSwing', shortEdge: 'shortSwing', hand: 'palmSwing', offHand: 'palmSwing', frontFoot: 'swingHeavy',
};

function locateStrike(move: MoveDef, hit: HitboxSpec, actor: PoseTrack): HitboxSpec {
  const track = hit.echo?.track ?? actor;
  if (hit.echo && (!move.echoRange || track[0][0] >= hit.startFrame)) {
    throw new Error(`${move.displayName}: echo requires a target range and an approach`);
  }
  const index = poseIndex(track, hit.startFrame);
  const [frame, pose, part] = track[index];
  if (!part || frame !== hit.startFrame) throw new Error(`${move.displayName}: missing contact at ${hit.startFrame}`);
  const [a, b] = contactLine(pose, part);
  const blade = part === 'edge' || part === 'shortEdge';
  const radius = blade ? 3 : 5;
  const endFrame = Math.min(hit.endFrame, (track[index + 1]?.[0] ?? move.totalFrames) - 1);
  return {
    ...hit, endFrame,
    offsetX: (a[0] + b[0]) / 2, offsetY: (a[1] + b[1]) / 2,
    width: Math.abs(b[0] - a[0]) + 2 * radius, height: Math.abs(b[1] - a[1]) + 2 * radius,
    sfx: hit.echo ? 'echoHit' : part === 'edge' ? 'bladeHit' : part === 'shortEdge' ? 'shortHit' : 'palmHit',
  };
}

// Compile the contact poses once. The runtime, debug overlay and renderer
// consequently use the same active frames, including a held impact drawing.
function score(move: MoveDef, track: PoseTrack): MoveDef {
  if (!track?.length || track[0][0] !== 1 ||
      track.some(([frame], i) => frame >= move.totalFrames || (i > 0 && frame <= track[i - 1][0]))) {
    throw new Error(`${move.displayName}: invalid pose timeline`);
  }
  const sfxEvents = (move.sfxEvents ?? []).filter(({ sfx }) => sfx !== 'swingLight' && sfx !== 'swingHeavy');
  for (const [frame, , part] of track) {
    if (part) sfxEvents.push({ frame: Math.max(1, frame - (part === 'edge' ? 2 : 1)), sfx: swings[part] });
  }
  const projectiles = move.projectiles?.map((shot): ProjectileSpawnSpec => {
    const [frame, pose, part] = track[poseIndex(track, shot.frame)];
    if (frame !== shot.frame || (part !== 'edge' && part !== 'shortEdge')) {
      throw new Error(`${move.displayName}: missing blade release at ${shot.frame}`);
    }
    const [a, b] = contactLine(pose, part);
    return {
      ...shot, offsetX: a[0] + (b[0] - a[0]) * 0.42 - shot.vx, offsetY: (a[1] + b[1]) / 2 - shot.vy,
      sfx: 'bladeWave', impactSfx: part === 'edge' ? 'bladeHit' : 'shortHit',
    };
  });
  return {
    ...move, track, projectiles, sfxEvents,
    hitboxes: move.hitboxes.map((hit) => locateStrike(move, hit, track)),
    vfxEvents: move.vfxEvents?.filter((effect) => effect.kind !== 'hitSpark'),
  };
}

export function choreograph(config: FighterConfig, normal: Choreography, awake: Choreography,
  burst: PoseTrack, release: SfxId): FighterConfig {
  function apply(form: FighterForm, art: Choreography) {
    form.stances = art.stances;
    for (const id of Object.keys(art.actions) as Array<keyof Choreography['actions']>) {
      form.moves[id] = score(form.moves[id], art.actions[id]);
    }
  }
  apply(config, normal);
  apply(config.awakened, awake);
  config.moves.burst = { ...config.moves.burst, track: burst, vfxEvents: [], sfxEvents: [{ frame: 4, sfx: release }] };
  return config;
}

export function recoil(pose: FighterPose, prone = false): FighterPose {
  return { ...pose, hurt: true, prone };
}
