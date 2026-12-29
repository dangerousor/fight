import { lightChain } from '../../engine/forms';
import { contactLine, poseIndex } from '../../engine/poses';
import type {
  FighterConfig, FighterForm, FighterPose, Footwork, HitboxSpec, Joint, MoveDef, MoveId, PoseTrack, ProjectileSpawnSpec, SfxId,
  SoundCue, Stances, StrikePart, VelocityEvent,
} from '../../engine/types';

interface Beat {
  steps: VelocityEvent[];
  push: number;
  /** Delay to the timed link window. A confirmed hit can still chain immediately. */
  link?: number;
  recovery?: number;
  sound?: SfxId;
}

export interface Choreography {
  stances: Stances;
  footwork: Footwork;
  actions: Record<Exclude<MoveId, 'burst'>, PoseTrack>;
  comboStops: readonly [number, number, number, number, number];
  beats: readonly [Beat, Beat, Beat, Beat, Beat & { lift: number }];
  strikeSounds?: { swing: SfxId; hit: SfxId; finish: SfxId };
}

export interface Staging {
  burst: PoseTrack;
  burstSound: SfxId;
  prepare?(track: PoseTrack): SoundCue | undefined;
  launch(move: MoveDef, shot: ProjectileSpawnSpec, pose: PoseTrack[number], cues: SoundCue[]): ProjectileSpawnSpec;
}

export function body(hip: Joint, shoulder: Joint, frontFoot: Joint, backFoot: Joint, hand: Joint, offHand: Joint,
  wind = 0, gesture?: FighterPose['gesture']): FighterPose {
  return { hip, shoulder, frontFoot, backFoot, hand, offHand, wind, gesture };
}

export function launchAt(move: MoveDef, shot: ProjectileSpawnSpec, frame: number, [x, y]: Joint): ProjectileSpawnSpec {
  if (frame !== shot.frame) throw new Error(`${move.displayName}: missing release at ${shot.frame}`);
  // Free projectiles advance once on the release tick; beams stay anchored.
  return { ...shot, offsetX: shot.anchoredToOwner ? x : x - shot.vx, offsetY: shot.anchoredToOwner ? y : y - shot.vy };
}

export function handLaunch(move: MoveDef, shot: ProjectileSpawnSpec, [frame, pose, part]: PoseTrack[number]): ProjectileSpawnSpec {
  return launchAt(move, shot, frame, part === 'offHand' ? pose.offHand : pose.hand);
}

const swings: Record<StrikePart, SfxId> = {
  edge: 'bladeSwing', shortEdge: 'shortSwing', hand: 'palmSwing', offHand: 'palmSwing', frontFoot: 'swingHeavy',
  weapon: 'shortSwing', chakra: 'palmSwing',
};
const impacts: Record<StrikePart, SfxId> = {
  edge: 'bladeHit', shortEdge: 'shortHit', weapon: 'shortHit', chakra: 'spiralHit',
  hand: 'palmHit', offHand: 'palmHit', frontFoot: 'kickHit',
};

function strikeSound(hit: HitboxSpec, part: StrikePart, finish: boolean, sounds: Choreography['strikeSounds']): SfxId {
  if (hit.sfx !== 'hitLight' && hit.sfx !== 'hitHeavy') return hit.sfx;
  if (hit.echo && part !== 'chakra') return 'echoHit';
  if (part === 'frontFoot') return finish || hit.knockdown ? 'kickFinish' : 'kickHit';
  if (sounds) return finish || hit.knockdown ? sounds.finish : sounds.hit;
  if (!finish) return impacts[part];
  return part === 'hand' || part === 'offHand' ? 'palmFinish' : 'bladeFinish';
}

function locateStrike(move: MoveDef, hit: HitboxSpec, actor: PoseTrack, sounds: Choreography['strikeSounds'], trace: boolean): HitboxSpec {
  const track = hit.echo?.track ?? actor;
  if (hit.echo && (!(move.echoRange ?? move.targetRange) || track[0][0] >= hit.startFrame)) {
    throw new Error(`${move.displayName}: echo requires a target range and an approach`);
  }
  const index = poseIndex(track, hit.startFrame);
  const [frame, pose, part] = track[index];
  if (frame !== hit.startFrame) throw new Error(`${move.displayName}: missing contact at ${hit.startFrame}`);
  if (hit.anchor) {
    if (hit.anchor === 'target' && !move.targetRange) throw new Error(`${move.displayName}: missing target range`);
    return hit;
  }
  if (!part) throw new Error(`${move.displayName}: missing strike part at ${hit.startFrame}`);
  const [a, b] = contactLine(pose, part);
  const blade = part === 'edge' || part === 'shortEdge' || part === 'weapon';
  const radius = pose.chakra?.radius ?? (blade ? 3 : 5);
  // Running feet can change while the same orb stays in the same hand.
  let next = index + 1;
  while (part === 'chakra' && next < track.length && track[next][1].chakra === pose.chakra) next++;
  if (pose.sweep) {
    if (!trace || pose.sweep !== part || hit.echo || !index) throw new Error(`${move.displayName}：挥砍发力点与刀刃不符`);
    while (track[next]?.[1].sweep === part) next++;
    for (let i = index - 1; i < next; i++) contactLine(track[i][1], part);
  }
  const endFrame = Math.min(hit.endFrame, (track[next]?.[0] ?? move.totalFrames) - 1);
  const short = (part === 'shortEdge' || part === 'weapon') && !hit.echo && move.id !== 'light5';
  const spark = part === 'chakra' ? 'spiralBurst' : blade && !hit.echo ? 'edgeSpark' : 'palmSpark';
  // A fist can travel up even when the hit sends the opponent horizontally.
  const previous = track[index - 1]?.[1];
  const start = part === 'chakra' ? undefined : part === 'weapon' ? previous?.weapon?.tip : previous?.[part];
  const swingAngle = start && Math.atan2(b[1] - start[1], b[0] - start[0]);
  return {
    ...hit, endFrame,
    ...(trace && { stroke: { from: a, to: b, radius, swingAngle } }),
    offsetX: (a[0] + b[0]) / 2, offsetY: (a[1] + b[1]) / 2,
    width: Math.abs(b[0] - a[0]) + 2 * radius, height: Math.abs(b[1] - a[1]) + 2 * radius,
    sfx: strikeSound(hit, part, move.id === 'light5', sounds),
    impact: hit.impact ?? (pose.sweep ? 'bladeCut' : spark),
    sparkColor: part === 'chakra' ? '#49caff' : short ? '#d4edff' : hit.sparkColor,
  };
}

// Compile the contact poses once. The runtime, debug overlay and renderer
// consequently use the same active frames, including a held impact drawing.
function score(move: MoveDef, track: PoseTrack, staging: Staging, sounds: Choreography['strikeSounds'], trace: boolean): MoveDef {
  const range = move.targetRange ?? move.echoRange;
  if (move.approachGap !== undefined && (!range || move.approachGap < 0 || move.approachGap >= range)) {
    throw new Error(`${move.displayName}: invalid approach gap`);
  }
  if (!track?.length || track[0][0] !== 1 ||
      track.some(([frame], i) => frame >= move.totalFrames || (i > 0 && frame <= track[i - 1][0]))) {
    throw new Error(`${move.displayName}: invalid pose timeline`);
  }
  const sfxEvents = (move.sfxEvents ?? []).filter(({ sfx }) => sfx !== 'swingLight' && sfx !== 'swingHeavy');
  const charge = staging.prepare?.(track);
  if (charge) sfxEvents.push(charge);
  for (const [frame, , part] of track) {
    if (!part) continue;
    const sfx = part === 'frontFoot' ? swings.frontFoot : sounds?.swing ?? swings[part];
    sfxEvents.push({ frame: Math.max(1, frame - (part === 'edge' ? 2 : 1)), sfx });
  }
  const projectiles = move.projectiles?.map((shot) => {
    const launch = staging.launch(move, shot, track[poseIndex(track, shot.frame)], sfxEvents);
    return move.energyCost ? { ...launch, energyGainAttacker: 0 } : launch;
  });
  return {
    ...move, track, projectiles, sfxEvents,
    hitboxes: move.hitboxes.map((hit) => locateStrike(move, hit, track, sounds, trace)),
    vfxEvents: move.vfxEvents?.filter((effect) => effect.kind !== 'hitSpark'),
  };
}

export function choreograph(config: FighterConfig, normal: Choreography, awake: Choreography, staging: Staging): FighterConfig {
  function apply(form: FighterForm, art: Choreography) {
    form.stances = art.stances;
    const { runTicks, dash } = art.footwork;
    if (!Number.isInteger(runTicks) || runTicks < 1 || !dash.length || dash.length !== config.dashFrames - 1 ||
        dash.some(weight => !Number.isFinite(weight) || weight <= 0)) {
      throw new Error(`${config.name}：步频或瞬步帧数无效`);
    }
    // Redistribute the original travel over the active ticks, excluding the exit brake.
    const average = dash.reduce((sum, weight) => sum + weight, 0) / dash.length;
    form.footwork = { ...art.footwork, dash: dash.map(weight => weight / average) };
    const chain = lightChain(config);
    for (const id of Object.keys(art.actions) as Array<keyof Choreography['actions']>) {
      const trace = !!config.trial && (chain.some(light => id === light) || id === 'specialForward' ||
        config.trial.signature.some(step => step === id));
      form.moves[id] = score(form.moves[id], art.actions[id], staging, art.strikeSounds, trace);
    }
    chain.forEach((id, i) => { form.moves[id].nextComboMove = chain[i + 1]; });
  }
  apply(config, normal);
  apply(config.awakened, awake);
  config.moves.burst = { ...config.moves.burst, track: staging.burst, vfxEvents: [], sfxEvents: [{ frame: 4, sfx: staging.burstSound }] };
  return config;
}

export function recoil(pose: FighterPose, prone = false): FighterPose {
  return { ...pose, hurt: true, prone };
}

export function trialStances(base: Stances, folded: FighterPose, falling: FighterPose): Stances {
  const [rising, prone] = base.knockdown;
  return {
    ...base,
    hurt: [base.hurt[0], recoil(folded), base.hurt[1]],
    knockdown: [rising, recoil(falling), prone],
  };
}
