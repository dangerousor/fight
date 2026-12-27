import { VOLLEY_CLONES } from '../../engine/finishers';
import { contactLine, poseIndex } from '../../engine/poses';
import type {
  FighterConfig, FighterForm, FighterPose, HitboxSpec, MoveDef, MoveId, PoseTrack, ProjectileSpawnSpec, SfxId, Stances, StrikePart,
} from '../../engine/types';

export interface Choreography {
  stances: Stances;
  actions: Record<Exclude<MoveId, 'burst'>, PoseTrack>;
  comboStops: readonly [number, number, number, number, number];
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
  const impact = hit.echo?.drop ? hit.sfx : hit.echo && part !== 'chakra' ? 'echoHit' : impacts[part];
  return {
    ...hit, endFrame,
    offsetX: (a[0] + b[0]) / 2, offsetY: (a[1] + b[1]) / 2,
    width: Math.abs(b[0] - a[0]) + 2 * radius, height: Math.abs(b[1] - a[1]) + 2 * radius,
    sfx: move.id === 'light5' ? (blade ? 'bladeFinish' : 'palmFinish') : impact,
    sparkColor: part === 'chakra' ? '#49caff' : hit.sparkColor,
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
  const charge = track.find(([, pose]) => pose.chakra);
  if (charge) sfxEvents.push({ frame: charge[0], sfx: 'spiralCharge' });
  for (const [frame, , part] of track) {
    if (part) sfxEvents.push({ frame: Math.max(1, frame - (part === 'edge' ? 2 : 1)), sfx: swings[part] });
  }
  const projectiles = move.projectiles?.map((shot): ProjectileSpawnSpec => {
    const [frame, pose, part] = track[poseIndex(track, shot.frame)];
    const energyGainAttacker = move.energyCost ? 0 : shot.energyGainAttacker;
    if (shot.volleyIndex !== undefined) {
      if (shot.lifeFrames <= 2 || shot.volleyIndex < 0 || shot.volleyIndex > VOLLEY_CLONES || !move.targetRange) {
        throw new Error(`${move.displayName}: invalid volley arc`);
      }
      if (shot.volleyIndex < VOLLEY_CLONES) return { ...shot, energyGainAttacker };
      if (!pose.chakra || part !== 'chakra' || frame !== shot.frame) throw new Error(`${move.displayName}: missing final throw`);
      const [offsetX, offsetY] = pose.chakra.center;
      return { ...shot, energyGainAttacker, offsetX, offsetY };
    }
    // Free projectiles are advanced once on the release tick.
    if (part === 'chakra' && pose.chakra?.kind === shot.kind && frame === shot.frame) {
      const [x, y] = pose.chakra.center;
      sfxEvents.push({ frame: shot.frame - 12, sfx: 'windRise' });
      return {
        ...shot, energyGainAttacker, offsetX: x - shot.vx, offsetY: y - shot.vy,
        sfx: 'shurikenThrow', impactSfx: shot.impactSfx ?? 'vortexHit',
      };
    }
    if (frame !== shot.frame || (part !== 'edge' && part !== 'shortEdge')) {
      throw new Error(`${move.displayName}: missing release at ${shot.frame}`);
    }
    const [a, b] = contactLine(pose, part);
    if (shot.kind === 'royalGetsuga') {
      return {
        ...shot, energyGainAttacker, offsetX: (a[0] + b[0]) / 2 - shot.vx, offsetY: -shot.height / 2,
        sfx: 'royalLaunch',
      };
    }
    const cross = shot.kind === 'getsugaCross';
    return {
      ...shot, energyGainAttacker, offsetX: (a[0] + b[0]) / 2 - shot.vx, offsetY: (a[1] + b[1]) / 2 - shot.vy,
      sfx: cross ? 'crossWave' : 'bladeWave', impactSfx: shot.impactSfx ?? (cross ? 'crossHit' : 'moonHit'),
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
    const normals = ['light1', 'light2', 'light3', 'light4', 'light5'] as const;
    normals.forEach((id, i) => { form.moves[id].hitboxes[0].hitstop = art.comboStops[i]; });
  }
  apply(config, normal);
  apply(config.awakened, awake);
  config.moves.burst = { ...config.moves.burst, track: burst, vfxEvents: [], sfxEvents: [{ frame: 4, sfx: release }] };
  return config;
}

export function recoil(pose: FighterPose, prone = false): FighterPose {
  return { ...pose, hurt: true, prone };
}
