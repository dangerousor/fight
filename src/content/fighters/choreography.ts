import { contactLine, poseIndex } from '../../engine/poses';
import { LIGHT_CHAIN } from '../../engine/types';
import type {
  FighterConfig, FighterForm, FighterPose, HitboxSpec, MoveDef, MoveId, PoseTrack, ProjectileSpawnSpec, SfxId,
  SoundCue, Stances, StrikePart,
} from '../../engine/types';

export interface Choreography {
  stances: Stances;
  actions: Record<Exclude<MoveId, 'burst'>, PoseTrack>;
  comboStops: readonly [number, number, number, number, number];
}

export interface Staging {
  burst: PoseTrack;
  burstSound: SfxId;
  prepare?(track: PoseTrack): SoundCue | undefined;
  launch(move: MoveDef, shot: ProjectileSpawnSpec, pose: PoseTrack[number], cues: SoundCue[]): ProjectileSpawnSpec;
}

const swings: Record<StrikePart, SfxId> = {
  edge: 'bladeSwing', shortEdge: 'shortSwing', hand: 'palmSwing', offHand: 'palmSwing', frontFoot: 'swingHeavy',
  weapon: 'shortSwing', chakra: 'palmSwing',
};
const impacts: Record<StrikePart, SfxId> = {
  edge: 'bladeHit', shortEdge: 'shortHit', weapon: 'shortHit', chakra: 'spiralHit',
  hand: 'palmHit', offHand: 'palmHit', frontFoot: 'palmHit',
};

function locateStrike(move: MoveDef, hit: HitboxSpec, actor: PoseTrack): HitboxSpec {
  const track = hit.echo?.track ?? actor;
  if (hit.echo && (!(move.echoRange ?? move.targetRange) || track[0][0] >= hit.startFrame)) {
    throw new Error(`${move.displayName}: echo requires a target range and an approach`);
  }
  const index = poseIndex(track, hit.startFrame);
  const [frame, pose, part] = track[index];
  if (!part || frame !== hit.startFrame) throw new Error(`${move.displayName}: missing contact at ${hit.startFrame}`);
  // These cuts erupt from a marked spot on the floor rather than the blade itself.
  if (move.ultimate === 'tensa') return hit;
  const [a, b] = contactLine(pose, part);
  const blade = part === 'edge' || part === 'shortEdge' || part === 'weapon';
  const radius = pose.chakra?.radius ?? (blade ? 3 : 5);
  // Running feet can change while the same orb stays in the same hand.
  let next = index + 1;
  while (part === 'chakra' && next < track.length && track[next][1].chakra === pose.chakra) next++;
  const endFrame = Math.min(hit.endFrame, (track[next]?.[0] ?? move.totalFrames) - 1);
  const sound = hit.echo?.drop ? hit.sfx : hit.echo && part !== 'chakra' ? 'echoHit' : impacts[part];
  const short = (part === 'shortEdge' || part === 'weapon') && !hit.echo && move.id !== 'light5';
  return {
    ...hit, endFrame,
    offsetX: (a[0] + b[0]) / 2, offsetY: (a[1] + b[1]) / 2,
    width: Math.abs(b[0] - a[0]) + 2 * radius, height: Math.abs(b[1] - a[1]) + 2 * radius,
    sfx: move.id === 'light5' ? (blade ? 'bladeFinish' : 'palmFinish') : sound,
    impact: hit.impact ?? (part === 'chakra' ? 'spiralBurst' : blade && !hit.echo ? 'edgeSpark' : 'palmSpark'),
    sparkColor: part === 'chakra' ? '#49caff' : short ? '#d4edff' : hit.sparkColor,
  };
}

// Compile the contact poses once. The runtime, debug overlay and renderer
// consequently use the same active frames, including a held impact drawing.
function score(move: MoveDef, track: PoseTrack, staging: Staging): MoveDef {
  if (!track?.length || track[0][0] !== 1 ||
      track.some(([frame], i) => frame >= move.totalFrames || (i > 0 && frame <= track[i - 1][0]))) {
    throw new Error(`${move.displayName}: invalid pose timeline`);
  }
  const sfxEvents = (move.sfxEvents ?? []).filter(({ sfx }) => sfx !== 'swingLight' && sfx !== 'swingHeavy');
  const charge = staging.prepare?.(track);
  if (charge) sfxEvents.push(charge);
  for (const [frame, , part] of track) {
    if (part) sfxEvents.push({ frame: Math.max(1, frame - (part === 'edge' ? 2 : 1)), sfx: swings[part] });
  }
  const projectiles = move.projectiles?.map((shot) => {
    const launch = staging.launch(move, shot, track[poseIndex(track, shot.frame)], sfxEvents);
    return move.energyCost ? { ...launch, energyGainAttacker: 0 } : launch;
  });
  return {
    ...move, track, projectiles, sfxEvents,
    hitboxes: move.hitboxes.map((hit) => locateStrike(move, hit, track)),
    vfxEvents: move.vfxEvents?.filter((effect) => effect.kind !== 'hitSpark'),
  };
}

export function choreograph(config: FighterConfig, normal: Choreography, awake: Choreography, staging: Staging): FighterConfig {
  function apply(form: FighterForm, art: Choreography) {
    form.stances = art.stances;
    for (const id of Object.keys(art.actions) as Array<keyof Choreography['actions']>) {
      form.moves[id] = score(form.moves[id], art.actions[id], staging);
    }
    LIGHT_CHAIN.forEach((id, i) => { form.moves[id].hitboxes[0].hitstop = art.comboStops[i]; });
  }
  apply(config, normal);
  apply(config.awakened, awake);
  config.moves.burst = { ...config.moves.burst, track: staging.burst, vfxEvents: [], sfxEvents: [{ frame: 4, sfx: staging.burstSound }] };
  return config;
}

export function recoil(pose: FighterPose, prone = false): FighterPose {
  return { ...pose, hurt: true, prone };
}
