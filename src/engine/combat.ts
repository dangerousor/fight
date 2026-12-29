import { BLINK_FRAME, CORE_IMPACT, GRAB_END, THROW_IMPACT, skyCore, spiralPose, volleyArc, volleyPoint } from './finishers';
import { awakenedPose, fighterForm, followFrame, nextMove, requiredEnergy } from './forms';
import { getInputDirection, trackMotion } from './input';
import { contactLine, echoActor, poseIndex } from './poses';
import {
  ASSIST_PER_BAR,
  ENERGY_PER_BAR,
  GRAVITY,
  GROUND_Y,
  MAX_ASSIST_GAUGE,
  MAX_ENERGY,
  MAX_STAMINA,
  ROUND_SECONDS,
  STAGE_LEFT,
  STAGE_RIGHT,
  WINS_REQUIRED,
  WORLD_WIDTH,
  type AiDifficulty,
  type AssistConfig,
  type CombatEvent,
  type CommandDirection,
  type Facing,
  type FighterConfig,
  type FighterRuntime,
  type GameMode,
  type HitboxSpec,
  type ImpactKind,
  type InputSnapshot,
  type Joint,
  type MatchState,
  type MoveDef,
  type MoveId,
  type PlayerSlot,
  type ProjectileEntity,
  type ProjectileKind,
  type ProjectileSpawnSpec,
  type Rect,
  type SfxId,
  type StrikeStroke,
  type VfxEntity,
  type VfxKind,
  type WaveFollow,
} from './types';

export type ConsumeActionCallback = (
  slot: PlayerSlot,
  key: 'attack' | 'jump' | 'dash' | 'special' | 'superBtn' | 'assist'
) => void;

const DASH_STAMINA_COST = 26;
const SUBSTITUTION_STAMINA_COST = 55;
const BODY_DISTANCE = 26;
const ROUND_INTRO_FRAMES = 92;
const KO_SLOWMO_FRAMES = 78;
const ROUND_END_FRAMES = 105;

export function createFighterRuntime(
  slot: PlayerSlot,
  config: FighterConfig,
  assistConfig: AssistConfig,
  useAltPalette: boolean
): FighterRuntime {
  const startX = slot === 0 ? WORLD_WIDTH * 0.5 - 125 : WORLD_WIDTH * 0.5 + 125;
  const facing: Facing = slot === 0 ? 1 : -1;
  return {
    slot,
    config,
    assistConfig,
    useAltPalette,
    x: startX,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    grounded: true,
    jumpsUsed: 0,
    hp: config.maxHp,
    displayHp: config.maxHp,
    energy: 100,
    stamina: MAX_STAMINA,
    assistGauge: MAX_ASSIST_GAUGE,
    assistDelay: 0,
    state: 'idle',
    stateFrame: 0,
    anim: 'idle',
    currentMove: null,
    moveAwakened: false,
    moveSerial: 0,
    moveHitIds: new Set<string>(),
    moveConnected: false,
    assistLinkFrames: 0,
    motion: { facing, downHeld: false, downFrames: 0, readyFrames: 0 },
    stunFrames: 0,
    invulnFrames: 0,
    dashCooldown: 0,
    burstFrames: 0,
    comboCount: 0,
    comboTimer: 0,
    comboDamage: 0,
    comboMoves: null,
    aiBrainCooldown: 0,
  };
}

export function createMatchState(params: {
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  p1Config: FighterConfig;
  p2Config: FighterConfig;
  p1Assist: AssistConfig;
  p2Assist: AssistConfig;
}): MatchState {
  const mirrorMatch = params.p1Config.id === params.p2Config.id;
  const p1 = createFighterRuntime(0, params.p1Config, params.p1Assist, false);
  const p2 = createFighterRuntime(1, params.p2Config, params.p2Assist, mirrorMatch);

  if (params.mode === 'training') {
    p1.energy = MAX_ENERGY;
    p2.energy = MAX_ENERGY;
  }

  return {
    mode: params.mode,
    aiDifficulty: params.aiDifficulty,
    roundNumber: 1,
    roundTimerFrames: ROUND_SECONDS * 60,
    phase: params.mode === 'training' ? 'fighting' : 'intro',
    phaseTimer: params.mode === 'training' ? 0 : ROUND_INTRO_FRAMES,
    wins: [0, 0],
    winnerSlot: null,
    hitstopFrames: 0,
    shakeFrames: 0,
    shakeIntensity: 0,
    slowMoTick: 0,
    superCutIn: {
      active: false,
      slot: 0,
      fighterId: p1.config.id,
      fighterName: p1.config.name,
      moveName: '',
      theme: p1.config.theme,
      framesLeft: 0,
      maxFrames: 1,
    },
    fighters: [p1, p2],
    projectiles: [],
    assists: [],
    vfx: [],
    banners: [],
    nextEntityId: 1,
    frameCount: 0,
    showHitboxes: false,
  };
}

export function resetForNextRound(state: MatchState): void {
  state.roundNumber += 1;
  state.roundTimerFrames = ROUND_SECONDS * 60;
  state.phase = 'intro';
  state.phaseTimer = ROUND_INTRO_FRAMES;
  state.hitstopFrames = 0;
  state.shakeFrames = 0;
  state.shakeIntensity = 0;
  state.superCutIn.active = false;
  state.projectiles = [];
  state.assists = [];
  state.vfx = [];
  state.banners = [];

  for (const slot of [0, 1] as const) {
    const f = state.fighters[slot];
    const carryEnergy = Math.min(MAX_ENERGY, Math.max(100, Math.round(f.energy * 0.6 + 60)));
    const fresh = createFighterRuntime(slot, f.config, f.assistConfig, f.useAltPalette);
    fresh.energy = carryEnergy;
    state.fighters[slot] = fresh;
  }
}

export function getFighterHurtbox(f: FighterRuntime): Rect {
  const w = f.config.hurtboxWidth;
  const h = f.state === 'knockdown' ? Math.round(f.config.hurtboxHeight * 0.45) : f.config.hurtboxHeight;
  return {
    x: f.x - w / 2,
    y: f.y - h,
    w,
    h,
  };
}

export function getHitboxWorldRect(f: FighterRuntime, hb: HitboxSpec): Rect & { stroke?: StrikeStroke } {
  const echo = echoActor(f, hb);
  const origin = echo ?? (hb.anchor === 'skyCore' ? skyCore(f) : hb.anchor === 'target' ? f.target : f);
  if (!origin) throw new Error(`${f.currentMove?.displayName}: missing target for ${hb.id}`);
  const facing = echo?.facing ?? f.facing;
  if (hb.stroke) {
    const { radius } = hb.stroke;
    let { from, to } = hb.stroke;
    let { swingAngle } = hb.stroke;
    const track = f.currentMove?.track;
    if (track && !hb.echo && f.stateFrame >= hb.startFrame && f.stateFrame <= hb.endFrame) {
      const index = poseIndex(track, f.stateFrame);
      const pose = track[index][1];
      if (pose.sweep) {
        [from, to] = contactLine(pose, pose.sweep);
        const [, previous] = contactLine(track[index - 1][1], pose.sweep);
        swingAngle = Math.atan2(to[1] - previous[1], to[0] - previous[0]);
      }
    }
    const world = ([x, y]: Joint): Joint => [origin.x + facing * x, origin.y + y];
    const a = world(from), b = world(to);
    return {
      x: Math.min(a[0], b[0]) - radius, y: Math.min(a[1], b[1]) - radius,
      w: Math.abs(a[0] - b[0]) + 2 * radius, h: Math.abs(a[1] - b[1]) + 2 * radius,
      stroke: { from: a, to: b, radius, swingAngle },
    };
  }
  const cx = origin.x + facing * hb.offsetX;
  const cy = origin.y + hb.offsetY;
  return {
    x: cx - hb.width / 2,
    y: cy - hb.height / 2,
    w: hb.width,
    h: hb.height,
  };
}

// A diagonal weapon can miss even when the corner of its bounds overlaps.
// The closest pair lies at a tip, an edge crossing, or a projected corner.
function strokeContact({ from: [x, y], to: [endX, endY], radius }: StrikeStroke, box: Rect): Joint | undefined {
  const dx = endX - x, dy = endY - y;
  const length2 = dx * dx + dy * dy;
  let best = radius * radius;
  let contact: Joint | undefined;
  function check(t: number) {
    const px = x + t * dx, py = y + t * dy;
    const cx = clamp(px, box.x, box.x + box.w), cy = clamp(py, box.y, box.y + box.h);
    const distance = (px - cx) ** 2 + (py - cy) ** 2;
    if (distance < best) {
      best = distance;
      contact = [cx, cy];
    }
  }
  if (length2 === 0) {
    check(0);
    return contact;
  }
  const project = (cx: number, cy: number) => check(clamp(((cx - x) * dx + (cy - y) * dy) / length2, 0, 1));
  project(box.x + box.w / 2, box.y + box.h / 2);
  if (best === 0) return contact;
  check(0);
  check(1);
  for (const cx of [box.x, box.x + box.w]) {
    if (dx) check(clamp((cx - x) / dx, 0, 1));
    for (const cy of [box.y, box.y + box.h]) project(cx, cy);
  }
  if (dy) {
    check(clamp((box.y - y) / dy, 0, 1));
    check(clamp((box.y + box.h - y) / dy, 0, 1));
  }
  return contact;
}

export function getProjectileRect(p: ProjectileEntity): Rect {
  if (p.kind === 'beam') {
    const x = p.facing === 1 ? p.x : p.x - p.width;
    return {
      x,
      y: p.y - p.height / 2,
      w: p.width,
      h: p.height,
    };
  }
  // After contact the crescent's leading edge, not its centre, rests on the cut.
  const pinned = p.kind === 'royalGetsuga' && p.holding;
  const cx = pinned ? p.x - p.facing * p.width / 2 : p.x;
  const cy = pinned ? Math.min(p.y, GROUND_Y - p.height / 2) : p.y;
  return {
    x: cx - p.width / 2,
    y: cy - p.height / 2,
    w: p.width,
    h: p.height,
  };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function soundAt(state: MatchState, x: number, sfx: SfxId, slot?: PlayerSlot, charge?: boolean): CombatEvent {
  const [a, b] = state.fighters;
  const pan = clamp((x - (a.x + b.x) / 2) / 135, -0.8, 0.8);
  return { type: 'sfx', sfx, slot, pan, charge };
}

function spawnVfx(
  state: MatchState,
  kind: VfxKind,
  x: number,
  y: number,
  facing: Facing,
  color: string,
  secondaryColor: string,
  duration: number,
  scale = 1,
  extra?: Pick<VfxEntity, 'fighterSlot' | 'anim' | 'animFrame' | 'move' | 'useAltPalette' | 'burstActive' | 'impact'>
): void {
  state.vfx.push({
    id: state.nextEntityId++,
    kind,
    x,
    y,
    facing,
    color,
    secondaryColor,
    frame: 0,
    duration,
    scale,
    ...extra,
  });
}

function pushBanner(
  state: MatchState,
  slot: PlayerSlot,
  text: string,
  subText: string | undefined,
  color: string,
  frames = 68
): void {
  // Replace previous banner for the same player so shouts stay crisp
  state.banners = state.banners.filter((b) => b.slot !== slot);
  state.banners.push({
    slot,
    text,
    subText,
    color,
    framesLeft: frames,
    maxFrames: frames,
  });
}

function spawnAfterimage(state: MatchState, fighter: FighterRuntime, duration: number): void {
  spawnVfx(state, 'dashAfterimage', fighter.x, fighter.y, fighter.facing,
    fighter.config.paletteP1.accentGlow, '#ffffff', duration, 1, {
      fighterSlot: fighter.slot,
      anim: fighter.anim,
      animFrame: fighter.stateFrame,
      move: fighter.currentMove ?? undefined,
      useAltPalette: fighter.useAltPalette,
      burstActive: awakenedPose(fighter),
    });
}

function addShake(state: MatchState, frames: number, intensity: number): void {
  state.shakeFrames = Math.max(state.shakeFrames, frames);
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
}

function spawnProjectileFromSpec(
  state: MatchState,
  ownerSlot: PlayerSlot,
  sourceMove: number | null,
  originX: number,
  originY: number,
  facing: Facing,
  spec: ProjectileSpawnSpec,
  events: CombatEvent[]
): void {
  const volley = spec.volleyIndex === undefined ? undefined : volleyArc(state.fighters[ownerSlot], spec);
  const x = volley ? volley.from[0] : originX + facing * spec.offsetX;
  const y = volley ? volley.from[1] : originY + spec.offsetY;
  state.projectiles.push({
    id: state.nextEntityId++,
    ownerSlot,
    sourceMove,
    burstActive: sourceMove === null ? state.fighters[ownerSlot].burstFrames > 0 : state.fighters[ownerSlot].moveAwakened,
    returnFrame: spec.returnFrame,
    kind: spec.kind,
    volley,
    impactSfx: spec.impactSfx,
    impact: spec.impact,
    x,
    y,
    vx: volley ? (volley.to[0] - x) / volley.frames : facing * spec.vx,
    vy: spec.vy,
    facing: spec.vx < 0 ? (facing === 1 ? -1 : 1) : facing,
    width: spec.width,
    height: spec.height,
    life: spec.lifeFrames,
    maxLife: spec.lifeFrames,
    damage: spec.damage,
    energyGainAttacker: spec.energyGainAttacker ?? (spec.kind === 'beam' ? 3 : 8),
    chipDamage: spec.chipDamage,
    hitstun: spec.hitstun,
    blockstun: spec.blockstun,
    knockbackX: spec.knockbackX,
    knockbackY: spec.knockbackY,
    hitstop: spec.hitstop,
    hitsRemaining: spec.hitsRemaining,
    hitIntervalFrames: spec.hitIntervalFrames,
    hitCooldown: 0,
    hold: spec.hold,
    colorPrimary: spec.colorPrimary,
    colorSecondary: spec.colorSecondary,
    launches: spec.launches,
    knockdown: spec.knockdown,
    guardBreak: spec.guardBreak,
    piercing: spec.piercing,
    anchoredToOwner: spec.anchoredToOwner,
    anchorOffsetX: spec.offsetX,
    anchorOffsetY: spec.offsetY,
  });

  if (state.mode === 'training') events.push({ type: 'release', slot: ownerSlot, kind: spec.kind });
  if (spec.sfx) {
    events.push(soundAt(state, x, spec.sfx, ownerSlot));
  }
}

function startMove(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  move: MoveDef
): boolean {
  if (fighter.energy < requiredEnergy(move)) return false;
  if (move.airOnly && fighter.grounded) return false;
  if (move.groundOnly && !fighter.grounded) return false;

  const rushLauncher = fighter.moveConnected && move.id === 'upAttack' && (fighter.currentMove?.id === 'waveRush' ||
    (fighter.currentMove?.track && fighter.currentMove.launcherCancelFrame !== undefined));
  fighter.energy = Math.max(0, fighter.energy - move.energyCost);
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.anim = move.animation;
  fighter.comboResume = move.id === 'drive' || move.id === 'cross'
    ? fighter.currentMove?.nextComboMove ?? fighter.comboResume
    : undefined;
  fighter.currentMove = move;
  fighter.moveAwakened = fighter.burstFrames > 0 || move.id === 'burst';
  fighter.target = move.ultimate === 'blinkBlast' || move.ultimate === 'skyCore'
    ? { x: opponent.x, y: opponent.y }
    : undefined;
  const range = move.targetRange ?? move.echoRange;
  if (range !== undefined) {
    const distance = Math.min(Math.abs(opponent.x - fighter.x), range);
    fighter.target = {
      x: fighter.x + fighter.facing * distance,
      y: move.targetRange !== undefined ? GROUND_Y : move.airOnly ? Math.min(GROUND_Y, fighter.y + 36) : fighter.y,
    };
  }
  fighter.waveFollow = undefined;
  fighter.moveSerial++;
  fighter.moveHitIds.clear();
  fighter.moveConnected = false;
  fighter.assistLinkFrames = 0;
  fighter.motion.downFrames = 0;
  fighter.motion.readyFrames = 0;

  if (move.superFreezeFrames) {
    // A suspended attack must not keep integrating the jump's launch velocity.
    fighter.vx = 0;
    fighter.vy = 0;
  } else if (rushLauncher) {
    // Keep closing during startup even after a long cut or a partner's kick.
    fighter.vx = fighter.facing * clamp((Math.abs(opponent.x - fighter.x) - BODY_DISTANCE) * 0.5, 0, 14);
  } else if (fighter.grounded) {
    fighter.vx *= 0.2;
  }

  if (move.activatesBurstFrames) {
    fighter.burstFrames = move.activatesBurstFrames;
    addShake(state, 18, 5);
    if (fighter.config.burstEffect) {
      spawnVfx(
        state,
        fighter.config.burstEffect,
        fighter.x,
        fighter.y - 22,
        fighter.facing,
        fighter.config.burstPalette.auraPrimary,
        fighter.config.burstPalette.auraSecondary,
        36,
        1.35
      );
    }
  }

  if (move.superFreezeFrames && move.superFreezeFrames > 0) {
    state.superCutIn = {
      active: true,
      slot: fighter.slot,
      fighterId: fighter.config.id,
      fighterName: fighter.config.name,
      moveName: move.superBannerText ?? move.displayName,
      theme: move.superTheme ?? fighter.config.theme,
      framesLeft: move.superFreezeFrames,
      maxFrames: move.superFreezeFrames,
    };
    addShake(state, 12, 4);
  }

  if (move.showSkillBanner) {
    const bannerColor = (fighter.moveAwakened ? fighter.config.burstPalette : fighter.config.paletteP1).auraPrimary;
    pushBanner(state, fighter.slot, move.displayName, undefined, bannerColor, 62);
  }

  return true;
}

function triggerDash(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  input: InputSnapshot,
  events: CombatEvent[],
  isSubstitution: boolean
): boolean {
  const cost = isSubstitution ? SUBSTITUTION_STAMINA_COST : DASH_STAMINA_COST;
  if (fighter.stamina < cost) return false;
  if (!isSubstitution && fighter.dashCooldown > 0) return false;

  fighter.stamina = Math.max(0, fighter.stamina - cost);
  fighter.dashCooldown = 10;
  fighter.stunFrames = 0;

  // Leave pixel silhouette & air-ring at departure point
  spawnVfx(
    state,
    'dashRing',
    fighter.x,
    fighter.y - 24,
    fighter.facing,
    fighter.config.paletteP1.accentGlow,
    '#ffffff',
    14,
    isSubstitution ? 1.35 : 1.0
  );
  spawnAfterimage(state, fighter, 14);
  fighter.currentMove = null;
  fighter.moveAwakened = fighter.burstFrames > 0;

  if (isSubstitution) {
    opponent.assistLinkFrames = 0;
    opponent.moveConnected = false;
    // Classic BVN instant substitution behind opponent
    const behindX = clamp(opponent.x - opponent.facing * 58, STAGE_LEFT + 12, STAGE_RIGHT - 12);
    fighter.x = behindX;
    fighter.y = Math.min(fighter.y, GROUND_Y);
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
    fighter.state = 'dash';
    fighter.stateFrame = 0;
    fighter.anim = 'dash';
    fighter.invulnFrames = 18;
    spawnVfx(state, 'dust', fighter.x, fighter.y - 18, fighter.facing, '#e2e8f0', '#94a3b8', 16, 1.15);
    pushBanner(state, fighter.slot, '瞬步替身！', undefined, '#a5f3fc', 38);
    events.push({ type: 'sfx', sfx: 'dash' });
    return true;
  }

  let dir: Facing = fighter.facing;
  if (input.left && !input.right) dir = -1;
  else if (input.right && !input.left) dir = 1;

  fighter.facing = dir;
  fighter.state = 'dash';
  fighter.stateFrame = 0;
  fighter.anim = 'dash';
  const speedMult = fighter.burstFrames > 0 ? 1.18 : 1;
  fighter.vx = dir * fighter.config.dashSpeed * speedMult;
  fighter.vy = 0;
  fighter.invulnFrames = Math.max(fighter.invulnFrames, 8);
  events.push({ type: 'sfx', sfx: 'dash' });
  return true;
}

export function assistCost(fighter: FighterRuntime): number {
  const rescue = fighter.state === 'hurt' || (fighter.state === 'block' && fighter.stunFrames > 0);
  return rescue ? MAX_ASSIST_GAUGE : 2 * ASSIST_PER_BAR;
}

function triggerAssist(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  events: CombatEvent[]
): void {
  const cost = assistCost(fighter);
  if (fighter.assistGauge < cost) {
    pushBanner(state, fighter.slot, `援护不足 · 需要 ${cost / ASSIST_PER_BAR} 格`, undefined, '#fcd34d', 38);
    return;
  }
  fighter.assistGauge -= cost;
  fighter.assistDelay = 120;

  const facing: Facing = opponent.x >= fighter.x ? 1 : -1;
  const spawnX = clamp(
    fighter.x + facing * fighter.assistConfig.spawnOffsetX,
    STAGE_LEFT + 16,
    STAGE_RIGHT - 16
  );

  state.assists.push({
    id: state.nextEntityId++,
    ownerSlot: fighter.slot,
    config: fighter.assistConfig,
    x: spawnX,
    y: GROUND_Y,
    facing,
    frame: 0,
    triggered: false,
  });

  spawnVfx(
    state,
    'assistFlash',
    spawnX,
    GROUND_Y - 24,
    facing,
    fighter.assistConfig.colorPrimary,
    fighter.assistConfig.colorSecondary,
    18,
    1.2
  );

  pushBanner(
    state,
    fighter.slot,
    `${cost === MAX_ASSIST_GAUGE ? '解围' : '援护'} · ${fighter.assistConfig.name} −${cost / ASSIST_PER_BAR} 格`,
    fighter.assistConfig.skillLabel,
    fighter.assistConfig.colorPrimary,
    56
  );
  events.push({ type: 'sfx', sfx: 'assistCall' });
}

function isForward(direction: CommandDirection, facing: Facing): boolean {
  return direction === (facing === 1 ? 'right' : 'left');
}

function waveRoute(direction: CommandDirection, facing: Facing): WaveFollow | undefined {
  if (direction === 'neutral') return undefined;
  if (direction === 'up') return 'waveRise';
  if (direction === 'down') return 'waveSkim';
  return isForward(direction, facing) ? 'waveRush' : 'waveRetreat';
}

function tryPickAttackMove(fighter: FighterRuntime, input: InputSnapshot): { moveId: MoveId; consumedKey: 'attack' | 'special' | 'superBtn' } | null {
  // 1) Burst liberation: J + K when full 300 energy
  if (
    fighter.energy >= MAX_ENERGY &&
    fighter.burstFrames <= 0 &&
    fighter.grounded &&
    !fighter.currentMove &&
    input.attack &&
    input.jump &&
    (input.attackPressed || input.jumpPressed)
  ) {
    return { moveId: 'burst', consumedKey: 'attack' };
  }

  // 2) Super (I / 5)
  if (input.superPressed) {
    const direction = input.superDirection ?? getInputDirection(input);
    if (direction === 'up' || direction === 'down') {
      return { moveId: direction === 'up' ? 'superUp' : 'superDown', consumedKey: 'superBtn' };
    }
    return { moveId: 'super1', consumedKey: 'superBtn' };
  }

  // 3) Special (U / 4)
  if (input.specialPressed) {
    if (!fighter.grounded) return { moveId: 'airSpecial', consumedKey: 'special' };
    const direction = input.specialDirection ?? getInputDirection(input);
    if (direction === 'up') return { moveId: 'specialUp', consumedKey: 'special' };
    if (fighter.motion.readyFrames > 0) return { moveId: 'specialMotion', consumedKey: 'special' };
    if (direction === 'down') return { moveId: 'specialDown', consumedKey: 'special' };
    if (direction === 'left' || direction === 'right') {
      const forward = isForward(direction, fighter.motion.facing);
      return { moveId: forward ? 'specialForward' : 'specialBack', consumedKey: 'special' };
    }
    return { moveId: 'specialNeutral', consumedKey: 'special' };
  }

  // 4) Normal attack (J / 1)
  if (input.attackPressed) {
    if (!fighter.grounded) return { moveId: 'airAttack', consumedKey: 'attack' };
    const direction = input.attackDirection ?? getInputDirection(input);
    if (direction === 'up') return { moveId: 'upAttack', consumedKey: 'attack' };
    if (direction === 'down') return { moveId: 'downAttack', consumedKey: 'attack' };
    return { moveId: 'light1', consumedKey: 'attack' };
  }

  return null;
}

function chaseLauncher(fighter: FighterRuntime, opponent: FighterRuntime, events: CombatEvent[]): void {
  fighter.currentMove = null;
  fighter.jumpsUsed++;
  fighter.state = 'jump';
  fighter.anim = 'jump';
  fighter.stateFrame = 0;
  const gap = opponent.x - fighter.x - fighter.facing * 24;
  fighter.vx = clamp(opponent.vx + gap * 0.13, -7, 7);
  fighter.vy = clamp(opponent.vy - 1.6, -10, -2);
  events.push({ type: 'sfx', sfx: 'jump' });
}

function handleFighterControl(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  input: InputSnapshot,
  events: CombatEvent[],
  consumeInput?: ConsumeActionCallback
): void {
  // Assist (O / 6) can be called even while moving or attacking (as long as not knocked down/defeated)
  if (
    input.assistPressed &&
    fighter.state !== 'knockdown' &&
    fighter.state !== 'defeat' &&
    fighter.state !== 'victory'
  ) {
    triggerAssist(state, fighter, opponent, events);
    consumeInput?.(fighter.slot, 'assist');
  }

  // Substitution escape out of hurt / block stun!
  if ((fighter.state === 'hurt' || fighter.state === 'block') && input.dashPressed) {
    if (triggerDash(state, fighter, opponent, input, events, true)) {
      consumeInput?.(fighter.slot, 'dash');
      return;
    }
  }

  let picked = tryPickAttackMove(fighter, input);
  if (picked?.consumedKey === 'superBtn') {
    const cost = requiredEnergy(nextMove(fighter, picked.moveId));
    if (fighter.energy < cost) {
      pushBanner(state, fighter.slot, `气不足 · 需要 ${cost / ENERGY_PER_BAR} 格`, undefined, '#fcd34d', 38);
      consumeInput?.(fighter.slot, 'superBtn');
      picked = null;
    }
  }

  if (fighter.state === 'attack' && fighter.currentMove) {
    const move = fighter.currentMove;
    if (move.superFreezeFrames) return;
    // Keep the queued direction through the opener, including a missed strike.
    const branchAt = followFrame(move);
    if (branchAt !== undefined) {
      if (input.specialPressed && !fighter.waveFollow) {
        fighter.waveFollow = waveRoute(input.specialDirection ?? getInputDirection(input), fighter.motion.facing);
        if (fighter.waveFollow) consumeInput?.(fighter.slot, 'special');
      }
      if (fighter.waveFollow) {
        if (fighter.stateFrame >= branchAt) {
          startMove(state, fighter, opponent, nextMove(fighter, fighter.waveFollow));
        }
        return;
      }
    }
    const inTimedCancel =
      move.cancelStart !== undefined &&
      move.cancelEnd !== undefined &&
      fighter.stateFrame >= move.cancelStart &&
      fighter.stateFrame <= move.cancelEnd;
    const hit = fighter.moveConnected && fighter.stateFrame <= (move.cancelEnd ?? move.totalFrames);
    const relay = fighter.assistLinkFrames > 0 && opponent.state === 'hurt';
    if (!inTimedCancel && !hit && !relay) return;
    if (fighter.comboResume && (!hit || !inTimedCancel) && !relay) return;
    if (input.dashPressed && (hit || relay) && triggerDash(state, fighter, opponent, input, events, false)) {
      consumeInput?.(fighter.slot, 'dash');
      return;
    }
    if (hit && move.id === 'upAttack' && !fighter.grounded && fighter.jumpsUsed < 2 &&
        (!fighter.config.trial || !opponent.grounded) &&
        opponent.state === 'hurt' && input.jumpPressed) {
      chaseLauncher(fighter, opponent, events);
      consumeInput?.(fighter.slot, 'jump');
      return;
    }
    const follow = move.nextComboMove ?? fighter.comboResume;
    if (!picked) {
      // Holding only advances an existing ground string. Starting another one requires a new press.
      if (fighter.config.trial && follow && inTimedCancel && input.attack &&
          !input.jump && !input.specialPressed && !input.superPressed && !input.dashPressed &&
          (fighter.moveHitIds.size || move.hitboxes.every(h => fighter.stateFrame >= h.endFrame))) {
        startMove(state, fighter, opponent, nextMove(fighter, follow));
      }
      return;
    }
    const air = move.id === 'airAttack' || move.id === 'airFollow';
    const direction = input.attackDirection ?? getInputDirection(input);
    let next: MoveId | undefined;
    if (picked.consumedKey === 'superBtn') {
      next = picked.moveId;
    } else if (picked.consumedKey === 'special' && hit && (follow || move.id === 'light5' || air)) {
      next = picked.moveId;
    } else if (picked.moveId === 'light1' && follow) {
      next = follow;
      if (hit && (direction === 'left' || direction === 'right')) {
        const branch = isForward(direction, fighter.motion.facing) ? 'drive' : 'cross';
        if (!fighter.comboMoves?.has(branch)) next = branch;
      }
    } else if (picked.moveId === 'airAttack' && hit && air) {
      if (direction === 'down') next = 'airSpike';
      else if (move.id === 'airAttack') next = 'airFollow';
    } else if (picked.moveId === 'upAttack' && hit &&
        (follow || (move.launcherCancelFrame !== undefined && fighter.stateFrame >= move.launcherCancelFrame))) {
      next = 'upAttack';
    } else if (follow && picked.moveId === 'downAttack') {
      next = picked.moveId;
    }
    if (!next && relay) next = picked.moveId;
    if (next && startMove(state, fighter, opponent, nextMove(fighter, next))) {
      consumeInput?.(fighter.slot, picked.consumedKey);
    }
    return;
  }

  // Non-actionable states
  if (
    fighter.state === 'hurt' ||
    fighter.state === 'knockdown' ||
    fighter.state === 'wakeup' ||
    fighter.state === 'dash' ||
    fighter.state === 'victory' ||
    fighter.state === 'defeat'
  ) {
    return;
  }

  // Blockstun locks release briefly
  if (fighter.state === 'block' && fighter.stunFrames > 0) {
    return;
  }

  // Dash (L / 3)
  if (input.dashPressed) {
    if (triggerDash(state, fighter, opponent, input, events, false)) {
      consumeInput?.(fighter.slot, 'dash');
      return;
    }
  }

  // Attacks / Specials / Supers / Burst
  if (picked) {
    const move = nextMove(fighter, picked.moveId);
    if (startMove(state, fighter, opponent, move)) {
      consumeInput?.(fighter.slot, picked.consumedKey);
      if (picked.moveId === 'burst') {
        consumeInput?.(fighter.slot, 'jump');
      }
      return;
    }
  }

  // Dedicated Jump (K / 2) — supports ground jump & double jump! W never jumps.
  if (input.jumpPressed && fighter.jumpsUsed < 2) {
    const isDouble = !fighter.grounded;
    fighter.grounded = false;
    fighter.jumpsUsed += 1;
    fighter.vy = isDouble ? fighter.config.doubleJumpVelocity : fighter.config.jumpVelocity;
    fighter.state = 'jump';
    fighter.stateFrame = 0;
    fighter.anim = 'jump';
    spawnVfx(
      state,
      isDouble ? 'dashRing' : 'dust',
      fighter.x,
      fighter.y,
      fighter.facing,
      '#e2e8f0',
      '#94a3b8',
      12,
      isDouble ? 0.75 : 0.85
    );
    events.push({ type: 'sfx', sfx: 'jump' });
    consumeInput?.(fighter.slot, 'jump');
    return;
  }

  // Blocking on ground (hold S / Down)
  if (fighter.grounded && input.down && !input.left && !input.right) {
    fighter.state = 'block';
    fighter.anim = 'block';
    fighter.vx *= 0.45;
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
    return;
  }

  // Horizontal movement
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const speedMult = fighter.burstFrames > 0 ? 1.18 : 1;
  if (moveDir !== 0) {
    const targetSpeed = fighter.config.walkSpeed * speedMult * (fighter.grounded ? 1 : 0.88);
    if (fighter.grounded && (fighter.state !== 'run' || fighter.facing !== moveDir)) fighter.stateFrame = 0;
    fighter.vx = moveDir * targetSpeed;
    fighter.facing = moveDir > 0 ? 1 : -1;
    if (fighter.grounded) {
      fighter.state = 'run';
      fighter.anim = 'run';
    }
  } else {
    fighter.vx *= fighter.grounded ? 0.55 : 0.94;
    if (Math.abs(fighter.vx) < 0.08) fighter.vx = 0;
    if (fighter.grounded) {
      if (fighter.state === 'run') plantFeet(fighter);
      else if (fighter.anim !== 'plant' || fighter.stateFrame >= 4) {
        fighter.state = 'idle';
        fighter.anim = 'idle';
      }
      fighter.facing = opponent.x >= fighter.x ? 1 : -1;
    }
  }
}

// A planted foot is a drawing of an actionable idle, never landing lag.
function plantFeet(fighter: FighterRuntime): void {
  fighter.state = 'idle';
  fighter.stateFrame = 0;
  fighter.anim = fighterForm(fighter.config, fighter.burstFrames > 0).footwork ? 'plant' : 'idle';
}

function blinkAcross(state: MatchState, fighter: FighterRuntime, x: number, distance: number): void {
  spawnAfterimage(state, fighter, 13);
  const behind = x + fighter.facing * distance;
  if (behind >= STAGE_LEFT && behind <= STAGE_RIGHT) {
    fighter.x = behind;
    fighter.facing = fighter.facing === 1 ? -1 : 1;
  } else {
    fighter.x = x - fighter.facing * distance;
  }
  fighter.vx = 0;
  spawnVfx(state, 'dashRing', fighter.x, fighter.y - 24, fighter.facing, '#f0fbff', '#ffffff', 11);
}

function updateFighterStateAndPhysics(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  events: CombatEvent[]
): void {
  fighter.stateFrame += 1;
  if (fighter.invulnFrames > 0) fighter.invulnFrames -= 1;
  if (fighter.dashCooldown > 0) fighter.dashCooldown -= 1;
  if (fighter.assistLinkFrames > 0) fighter.assistLinkFrames -= 1;
  if (fighter.burstFrames > 0) {
    fighter.burstFrames -= 1;
    if (fighter.config.burstEffect && state.frameCount % 6 === 0) {
      spawnVfx(
        state,
        fighter.config.burstEffect,
        fighter.x + (Math.sin(state.frameCount * 0.7) * 10),
        fighter.y - 18,
        fighter.facing,
        fighter.config.burstPalette.auraPrimary,
        fighter.config.burstPalette.auraSecondary,
        14,
        0.55
      );
    }
  }

  // Passive stamina & assist gauge regen during fighting
  if (state.phase === 'fighting') {
    const staminaRegen = state.mode === 'training' ? 1.6 : fighter.state === 'block' ? 0.16 : 0.42;
    fighter.stamina = Math.min(MAX_STAMINA, fighter.stamina + staminaRegen);

    if (fighter.assistDelay > 0) {
      fighter.assistDelay--;
    } else if (fighter.assistGauge < MAX_ASSIST_GAUGE) {
      // Integer points avoid a nearly-full segment failing an exact spend.
      fighter.assistGauge++;
      fighter.assistDelay = state.mode === 'training' ? 1 : 4;
    }

    if (state.mode === 'training') {
      fighter.energy = Math.min(MAX_ENERGY, fighter.energy + 1.2);
    }
  }

  // Smooth red delayed HP drain bar
  if (fighter.displayHp > fighter.hp) {
    fighter.displayHp = Math.max(fighter.hp, fighter.displayHp - Math.max(0.7, (fighter.displayHp - fighter.hp) * 0.08));
  } else {
    fighter.displayHp = fighter.hp;
  }

  // Combo counter decay
  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= 1;
    if (fighter.comboTimer === 0) {
      fighter.comboCount = 0;
      fighter.comboDamage = 0;
      fighter.comboMoves = null;
    }
  }

  // Training mode auto-heal once opponent leaves hitstun
  if (
    state.mode === 'training' &&
    fighter.slot === 1 &&
    fighter.hp < fighter.config.maxHp &&
    fighter.state !== 'hurt' &&
    fighter.state !== 'knockdown' &&
    opponent.comboTimer === 0
  ) {
    fighter.hp = Math.min(fighter.config.maxHp, fighter.hp + 3.5);
  }

  // State-specific timelines
  let stride = 1;
  if (fighter.state === 'dash') {
    if (fighter.stateFrame % 2 === 0) {
      spawnAfterimage(state, fighter, 10);
    }
    if (fighter.stateFrame >= fighter.config.dashFrames) {
      fighter.vx *= 0.35;
      if (fighter.grounded) plantFeet(fighter);
      else {
        fighter.state = 'fall';
        fighter.anim = 'fall';
        fighter.stateFrame = 0;
      }
    } else {
      const form = fighterForm(fighter.config, fighter.moveAwakened);
      if (form.footwork) stride = form.footwork.dash[fighter.stateFrame - 1];
    }
  } else if (fighter.state === 'attack' && fighter.currentMove) {
    const move = fighter.currentMove;
    const recoil = move.guardRecoil;
    if (recoil && fighter.stateFrame < recoil.frame && fighter.moveHitIds.size && !fighter.moveConnected && opponent.state === 'block') {
      fighter.stateFrame = recoil.frame;
      fighter.vx = -fighter.facing * recoil.speed;
    }
    if (opponent.state === 'hurt' && ((move.id === 'cross' && fighter.stateFrame === 3) ||
        (move.crossOnHitFrame === fighter.stateFrame && fighter.moveConnected))) {
      blinkAcross(state, fighter, opponent.x, 32);
    }
    if (move.ultimate === 'blinkBlast' && fighter.stateFrame === BLINK_FRAME && fighter.target) {
      blinkAcross(state, fighter, fighter.target.x, 46);
      fighter.y = fighter.target.y;
      fighter.grounded = fighter.y >= GROUND_Y;
    }
    if (move.ultimate === 'spiralThrow' && fighter.stateFrame > GRAB_END && fighter.stateFrame <= THROW_IMPACT &&
        (!fighter.moveConnected || opponent.state !== 'hurt')) {
      fighter.stateFrame = THROW_IMPACT + 1;
      fighter.target = undefined;
      fighter.vx = 0;
      if (!fighter.grounded) fighter.vy = 6;
    }
    const f = fighter.stateFrame;

    if (move.invulnStart !== undefined && move.invulnEnd !== undefined) {
      if (f >= move.invulnStart && f <= move.invulnEnd) {
        fighter.invulnFrames = Math.max(fighter.invulnFrames, 2);
      }
    }

    if (move.velocityEvents) {
      for (const ve of move.velocityEvents) {
        if (ve.frame === f) {
          if (ve.vx !== undefined) {
            const direction = ve.relativeFacing !== false ? fighter.facing : 1;
            // A launcher's opening step must not brake the approach set by a confirmed rush.
            const openingStep = move.id === 'upAttack' && f === 1 && ve.relativeFacing !== false && ve.vx > 0;
            fighter.vx = direction * (openingStep ? Math.max(ve.vx, fighter.vx * direction) : ve.vx);
          }
          if (ve.vy !== undefined) {
            fighter.vy = ve.vy;
            if (ve.vy < 0) fighter.grounded = false;
          }
        }
      }
    }

    const rush = move.id === 'waveRush' || (move.track && move.id === 'specialForward');
    if ((move.ultimate || rush) && f % 2 === 0 && Math.abs(fighter.vx) + Math.abs(fighter.vy) > 5) {
      spawnAfterimage(state, fighter, fighter.config.trial && rush ? 5 : 9);
    }
    if (move.ultimate === 'skyCore' && f === CORE_IMPACT && fighter.target) {
      spawnVfx(state, 'groundCrack', fighter.target.x, GROUND_Y, fighter.facing, '#94ecff', '#ffffff', 23, 2.2);
      addShake(state, 10, 5);
    }

    if (move.sfxEvents) {
      for (const se of move.sfxEvents) {
        if (se.frame === f) {
          events.push(soundAt(state, fighter.x, se.sfx, fighter.slot, se.charge));
        }
      }
    }

    for (const hit of move.hitboxes) {
      if (!hit.echo) continue;
      const echo = echoActor(fighter, hit);
      if (!echo) continue;
      if (echo.age === 0) events.push(soundAt(state, echo.x, 'echoIn'));
      if (f === hit.startFrame - 3) events.push(soundAt(state, echo.x, 'echoStep'));
      if (echo.remaining === 4) events.push(soundAt(state, echo.x, 'echoOut'));
    }

    if (move.vfxEvents) {
      for (const ve of move.vfxEvents) {
        if (ve.frame === f) {
          if (ve.kind === 'dashAfterimage') {
            spawnAfterimage(state, fighter, ve.duration);
            continue;
          }
          spawnVfx(
            state,
            ve.kind,
            fighter.x + fighter.facing * ve.offsetX,
            fighter.y + ve.offsetY,
            fighter.facing,
            ve.color,
            ve.secondaryColor ?? '#ffffff',
            ve.duration,
            ve.scale ?? 1,
            { fighterSlot: fighter.slot }
          );
        }
      }
    }

    if (move.projectiles) {
      for (const ps of move.projectiles) {
        if (ps.frame === f) {
          spawnProjectileFromSpec(state, fighter.slot, fighter.moveSerial, fighter.x, fighter.y, fighter.facing, ps, events);
        }
      }
    }

    if (fighter.grounded && (!move.ultimate || move.ultimate === 'technique') && !move.velocityEvents?.some((v) => v.frame === f)) {
      fighter.vx *= 0.8;
    }
    // Stop at the original mark even if the defender has moved away.
    const gap = move.approachGap ?? (move.echoRange && fighter.grounded ? BODY_DISTANCE : undefined);
    if (gap !== undefined && fighter.target && fighter.vx * fighter.facing > 0) {
      const room = (fighter.target.x - fighter.x) * fighter.facing - gap;
      fighter.vx = fighter.facing * clamp(room, 0, Math.abs(fighter.vx));
    }

    if (f >= move.totalFrames) {
      fighter.currentMove = null;
      fighter.state = fighter.grounded ? 'idle' : 'fall';
      fighter.anim = fighter.grounded ? 'idle' : 'fall';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'block') {
    if (fighter.stunFrames > 0) fighter.stunFrames -= 1;
    fighter.vx *= 0.78;
  } else if (fighter.state === 'hurt') {
    if (fighter.stunFrames > 0) fighter.stunFrames -= 1;
    fighter.vx *= fighter.grounded ? 0.84 : 0.985;
    if (fighter.stunFrames <= 0 && fighter.grounded) {
      fighter.state = 'idle';
      fighter.anim = 'idle';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'knockdown') {
    fighter.vx *= fighter.grounded ? 0.8 : 0.985;
    if (fighter.grounded && fighter.stateFrame >= 28) {
      if (fighter.hp <= 0) {
        fighter.state = 'defeat';
        fighter.anim = 'knockdown';
      } else {
        fighter.state = 'wakeup';
        fighter.stateFrame = 0;
        fighter.anim = 'idle';
        fighter.invulnFrames = 18;
      }
    }
  } else if (fighter.state === 'wakeup') {
    fighter.vx *= 0.7;
    if (fighter.stateFrame >= 12) {
      fighter.state = 'idle';
      fighter.anim = 'idle';
      fighter.stateFrame = 0;
    }
  }

  // Gravity & integration
  if (!fighter.grounded) {
    const suspendGravity =
      fighter.state === 'dash' ||
      (fighter.state === 'attack' &&
        (fighter.currentMove?.id === 'super1' ||
          (fighter.currentMove?.ultimate && fighter.currentMove.ultimate !== 'technique')));
    if (!suspendGravity) {
      fighter.vy += GRAVITY;
    }
  }

  fighter.x += fighter.vx * stride;
  fighter.y += fighter.vy;

  // Stage bounds
  fighter.x = clamp(fighter.x, STAGE_LEFT, STAGE_RIGHT);

  // Ground collision
  if (fighter.y >= GROUND_Y) {
    const wasAir = !fighter.grounded;
    fighter.y = GROUND_Y;
    const bounce = fighter.state === 'knockdown' && wasAir && fighter.vy > 4.2;
    const hardLanding = fighter.config.trial && fighter.state === 'hurt' && wasAir && fighter.vy > 4.2;
    if (bounce || hardLanding) {
      addShake(state, 6, 3);
      spawnVfx(state, 'groundCrack', fighter.x, GROUND_Y, fighter.facing, '#fde68a', '#fb923c', 18, 0.9,
        fighter.config.trial ? { fighterSlot: fighter.slot } : undefined);
      events.push(soundAt(state, fighter.x, 'groundImpact'));
    }
    if (bounce) {
      fighter.vy = -fighter.vy * 0.34;
      fighter.grounded = false;
    } else {
      fighter.vy = 0;
      fighter.grounded = true;
      fighter.jumpsUsed = 0;
      if (wasAir) {
        spawnVfx(state, 'dust', fighter.x, GROUND_Y, fighter.facing, '#cbd5e1', '#64748b', 10, 0.8);
        if (fighter.state === 'jump' || fighter.state === 'fall' ||
            (fighter.state === 'attack' && fighter.currentMove?.airOnly)) {
          fighter.currentMove = null;
          plantFeet(fighter);
        } else if (fighter.state === 'hurt' && fighter.stunFrames <= 0) {
          fighter.state = 'idle';
          fighter.anim = 'idle';
          fighter.stateFrame = 0;
        }
      }
    }
  } else {
    fighter.grounded = false;
    if (fighter.state === 'jump' && fighter.vy > 0.5) {
      fighter.state = 'fall';
      fighter.anim = 'fall';
      fighter.stateFrame = 0;
    }
  }
}

function applyHitToDefender(
  state: MatchState,
  attacker: FighterRuntime,
  defender: FighterRuntime,
  params: {
    meleeMove?: MoveId;
    projectileKind?: ProjectileKind;
    projectileBox?: Rect;
    burstActive: boolean;
    damage: number;
    chipDamage: number;
    hitstun: number;
    blockstun: number;
    knockbackX: number;
    knockbackY: number;
    hitstop: number;
    energyGainAttacker: number;
    energyGainDefender: number;
    attackDir: Facing;
    swingAngle?: number;
    impactX: number;
    impactY: number;
    launches?: boolean;
    knockdown?: boolean;
    guardBreak?: boolean;
    sfx: SfxId;
    impact?: ImpactKind;
    sparkColor: string;
  },
  events: CombatEvent[]
): boolean {
  if (defender.invulnFrames > 0 || defender.state === 'defeat') return false;

  const isBlocking = defender.state === 'block' && defender.facing !== params.attackDir;
  const burstDamageMult = params.burstActive ? 1.24 : 1;
  const hpBefore = defender.hp;

  if (isBlocking && !params.guardBreak) {
    const chip = Math.round(params.chipDamage * burstDamageMult);
    defender.hp = Math.max(1, defender.hp - chip);
    defender.stunFrames = Math.max(defender.stunFrames, params.blockstun);
    defender.vx = params.attackDir * params.knockbackX * 0.55;
    attacker.energy = Math.min(MAX_ENERGY, attacker.energy + Math.round(params.energyGainAttacker * 0.5));
    defender.energy = Math.min(MAX_ENERGY, defender.energy + Math.round(params.energyGainDefender * 0.7));
    const hitstop = Math.max(2, Math.floor(params.hitstop * 0.65));
    state.hitstopFrames = Math.max(state.hitstopFrames, hitstop);
    if (state.mode === 'training') {
      events.push({ type: 'contact', slot: attacker.slot, outcome: 'block', damage: hpBefore - defender.hp, hitstop });
    }
    const guard = attacker.config.trial && {
      impact: { ownerSlot: attacker.slot, stop: hitstop, rising: false, projectileBox: params.projectileBox },
    };
    spawnVfx(state, 'blockSpark', params.impactX, params.impactY, params.attackDir, '#93c5fd', '#ffffff',
      guard ? hitstop + 7 : 12, 1, guard);
    events.push(soundAt(state, params.impactX, 'block'));
    return false;
  }

  // Guard broken!
  if (isBlocking && params.guardBreak) {
    pushBanner(state, defender.slot, '破防！', 'GUARD BREAK', '#fb7185', 45);
    events.push(soundAt(state, params.impactX, 'guardBreak'));
  }

  defender.assistLinkFrames = 0;
  // The old hit count may still be on screen after the opponent could act.
  if (!attacker.comboMoves) {
    attacker.comboCount = 0;
    attacker.comboDamage = 0;
    attacker.comboMoves = new Set();
  }
  // Repeating a starter in the same uninterrupted string ends the juggle.
  // Later hitboxes of a single multihit move are not new starters.
  const repeat = params.meleeMove && !attacker.moveConnected && attacker.comboMoves.has(params.meleeMove);
  if (params.meleeMove) attacker.comboMoves.add(params.meleeMove);
  const knockdown = params.knockdown || repeat;
  const comboStep = attacker.comboCount;
  const scale = comboStep <= 2 ? 1 : Math.max(0.45, 1 - (comboStep - 2) * 0.08);
  const rawDamage = Math.max(4, Math.round(params.damage * burstDamageMult * scale));

  defender.hp = Math.max(0, defender.hp - rawDamage);
  if (state.mode === 'training') {
    events.push({ type: 'contact', slot: attacker.slot, outcome: isBlocking ? 'break' : 'hit',
      damage: hpBefore - defender.hp, hitstop: params.hitstop });
  }
  attacker.energy = Math.min(MAX_ENERGY, attacker.energy + params.energyGainAttacker);
  defender.energy = Math.min(MAX_ENERGY, defender.energy + params.energyGainDefender);

  attacker.comboCount += 1;
  attacker.comboDamage += rawDamage;
  attacker.comboTimer = 85;

  const hasArmor =
    defender.state === 'attack' &&
    defender.currentMove?.superArmor === true &&
    !knockdown &&
    defender.hp > 0;

  if (!hasArmor) {
    if (defender.currentMove?.sfxEvents?.some((cue) => cue.charge)) {
      events.push({ type: 'cancelCharge', slot: defender.slot });
    }
    defender.currentMove = null;
    defender.facing = -params.attackDir as Facing;
    defender.vx = params.attackDir * params.knockbackX;

    if (defender.hp <= 0 || knockdown) {
      defender.state = 'knockdown';
      defender.anim = 'knockdown';
      defender.stateFrame = 0;
      defender.vy = !defender.grounded && params.knockbackY > 0 ? params.knockbackY : Math.min(-5.2, params.knockbackY);
      defender.grounded = false;
      defender.stunFrames = params.hitstun + 10;
    } else if (params.launches || !defender.grounded || params.knockbackY < -1.5) {
      defender.state = 'hurt';
      defender.anim = 'hurt';
      defender.stateFrame = 0;
      defender.vy = params.knockbackY < -1 ? params.knockbackY : -4.2;
      defender.grounded = false;
      defender.stunFrames = params.hitstun;
    } else {
      defender.state = 'hurt';
      defender.anim = 'hurt';
      defender.stateFrame = 0;
      defender.stunFrames = params.hitstun;
    }
  }

  state.hitstopFrames = Math.max(state.hitstopFrames, params.hitstop);
  const impact = params.impact;
  const physical = params.swingAngle !== undefined || impact === 'palmSpark' || impact === 'edgeSpark' || impact === 'bladeCut';
  const strength = physical ? Math.min(6, (params.hitstop - 3) * 0.75)
    : impact ? Math.min(6, params.hitstop * 0.57) : params.damage >= 40 ? 6 : params.damage >= 24 ? 3.5 : 2;
  if (strength > 0) addShake(state, physical ? 6 : Math.max(4, params.hitstop + 2), strength);
  const large = impact === 'skyRift' || impact === 'tailStorm' || impact === 'sageCrash';
  const tail = large ? 41 : impact === 'moonBurst' || impact === 'windVortex' || impact === 'crossRift' ? 23 : 11;
  spawnVfx(
    state,
    impact ?? (params.damage >= 45 ? 'explosion' : 'hitSpark'),
    params.impactX,
    params.impactY,
    params.attackDir,
    params.sparkColor,
    '#ffffff',
    impact ? params.hitstop + tail : params.damage >= 45 ? 18 : 11,
    params.damage >= 45 ? 1.25 : 1.0,
    impact ? {
      fighterSlot: defender.slot,
      ...(attacker.config.trial && { burstActive: params.burstActive }),
      impact: {
        ownerSlot: attacker.slot, stop: params.hitstop, projectile: params.projectileKind,
        projectileBox: params.projectileBox,
        ...(attacker.config.trial && isBlocking && { guardBroken: true }),
        rising: params.knockbackY < 0 && !knockdown,
        ...(physical && {
          strikeAngle: params.swingAngle ?? Math.atan2(params.knockbackY, Math.abs(params.knockbackX)),
          high: defender.y - params.impactY > 21,
        }),
      },
    } : undefined
  );
  events.push(soundAt(state, params.impactX, params.sfx));
  return true;
}

export function activeStrike(attacker: FighterRuntime, defender: FighterRuntime, hit: HitboxSpec, showContact = false): boolean {
  if (attacker.stateFrame < hit.startFrame || attacker.stateFrame > hit.endFrame) return false;
  if (attacker.moveHitIds.has(hit.id)) return showContact;
  return !hit.requiresHit || (attacker.moveConnected && defender.state === 'hurt');
}

function resolveMeleeCollisions(state: MatchState, events: CombatEvent[]): void {
  const [p1, p2] = state.fighters;
  const pairs: Array<[FighterRuntime, FighterRuntime]> = [
    [p1, p2],
    [p2, p1],
  ];

  for (const [attacker, defender] of pairs) {
    if (attacker.state !== 'attack' || !attacker.currentMove) continue;
    const move = attacker.currentMove;
    if (defender.state === 'knockdown' && !move.ultimate) continue;
    const hurtRect = getFighterHurtbox(defender);

    for (const hb of move.hitboxes) {
      if (!activeStrike(attacker, defender, hb)) continue;

      const hitRect = getHitboxWorldRect(attacker, hb);
      if (defender.invulnFrames === 0 && rectsOverlap(hitRect, hurtRect)) {
        const contact = hitRect.stroke && strokeContact(hitRect.stroke, hurtRect);
        if (hitRect.stroke && !contact) continue;
        // A vertical plunge is guarded from the caster's side, even when the clone faces inward.
        const dir = hb.echo?.drop ? attacker.facing : echoActor(attacker, hb)?.facing ?? attacker.facing;
        attacker.moveHitIds.add(hb.id);
        const connected = applyHitToDefender(
          state,
          attacker,
          defender,
          {
            meleeMove: move.id,
            burstActive: attacker.moveAwakened,
            damage: hb.damage,
            chipDamage: hb.chipDamage ?? Math.max(2, Math.round(hb.damage * 0.14)),
            hitstun: hb.hitstun,
            blockstun: hb.blockstun,
            knockbackX: hb.knockbackX,
            knockbackY: hb.knockbackY,
            hitstop: hb.hitstop,
            energyGainAttacker: hb.energyGainAttacker,
            energyGainDefender: hb.energyGainDefender,
            attackDir: dir,
            swingAngle: hitRect.stroke?.swingAngle,
            impactX: contact?.[0] ?? clamp(defender.x - dir * 8, hitRect.x, hitRect.x + hitRect.w),
            impactY: contact?.[1] ?? clamp(hitRect.y + hitRect.h / 2, hurtRect.y, hurtRect.y + hurtRect.h),
            launches: hb.launches,
            knockdown: hb.knockdown,
            guardBreak: hb.guardBreak,
            sfx: hb.sfx,
            impact: hb.impact,
            sparkColor: hb.sparkColor ?? attacker.config.paletteP1.auraPrimary,
          },
          events
        );
        if (connected) {
          attacker.moveConnected = true;
          if (hb.echo?.drop && !defender.grounded && defender.state === 'hurt') {
            defender.vy = hb.knockbackY;
          } else if (move.ultimate === 'spiralThrow' && hb.endFrame === GRAB_END) {
            attacker.stateFrame = GRAB_END;
            attacker.vx = 0;
            attacker.target = {
              x: clamp((attacker.x + defender.x) / 2, STAGE_LEFT + 15, STAGE_RIGHT - 15),
              y: Math.min(attacker.y, defender.y),
            };
          } else if (move.ultimate === 'spiralThrow') {
            spawnVfx(state, 'groundCrack', defender.x, GROUND_Y, attacker.facing, '#9edfff', '#fff4c7', 20, 1.8);
          }
        }
      }
    }
  }
}

function updateAssists(state: MatchState, events: CombatEvent[]): void {
  for (let i = state.assists.length - 1; i >= 0; i--) {
    const a = state.assists[i];
    a.frame += 1;

    if (!a.triggered && a.frame >= a.config.actionFrame) {
      a.triggered = true;
      spawnVfx(
        state,
        a.config.vfxKind,
        a.x + a.facing * 18,
        a.y - 24,
        a.facing,
        a.config.colorPrimary,
        a.config.colorSecondary,
        20,
        1.15
      );
      for (const ps of a.config.projectiles) {
        spawnProjectileFromSpec(state, a.ownerSlot, null, a.x, a.y, a.facing, ps, events);
      }
    }

    if (a.frame >= a.config.totalFrames) {
      spawnVfx(state, 'dust', a.x, a.y - 16, a.facing, a.config.colorPrimary, '#ffffff', 12, 0.9);
      state.assists.splice(i, 1);
    }
  }
}

function updateProjectiles(state: MatchState, events: CombatEvent[]): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    const owner = state.fighters[p.ownerSlot];
    const defender = state.fighters[p.ownerSlot === 0 ? 1 : 0];

    if (p.volley) {
      // On release the projectile is still in its thrower's palm. The last live tick is the marked landing.
      [p.x, p.y] = volleyPoint(p.volley, p.maxLife - p.life);
    } else if (p.anchoredToOwner) {
      p.x = owner.x + owner.facing * p.anchorOffsetX;
      p.y = owner.y + p.anchorOffsetY;
      p.facing = owner.facing;
      if (owner.state !== 'attack' || p.sourceMove !== owner.moveSerial) {
        state.projectiles.splice(i, 1);
        continue;
      }
    } else {
      // Returning attacks can hit once on each leg, even if the first was blocked.
      if (p.returnFrame !== undefined && p.maxLife - p.life === p.returnFrame) {
        p.vx = -p.vx;
        p.vy = -p.vy;
        p.facing = p.facing === 1 ? -1 : 1;
        p.hitsRemaining = 1;
        p.hitCooldown = 0;
        p.returnFrame = undefined;
      }
      p.x += p.vx;
      p.y += p.vy;
    }

    p.life -= 1;
    if (p.hitCooldown > 0) p.hitCooldown -= 1;

    const expiredCombo = state.phase !== 'fighting' && (p.hold !== undefined || p.volley !== undefined || p.kind === 'blackGetsuga');
    if (expiredCombo || p.life <= 0 || p.x < -120 || p.x > WORLD_WIDTH + 120 || p.y < -120 || p.y > GROUND_Y + 60) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const pRect = getProjectileRect(p);
    const hurtRect = getFighterHurtbox(defender);
    const overlaps = rectsOverlap(pRect, hurtRect);
    if (p.holding && (defender.state !== 'hurt' || defender.invulnFrames > 0 ||
        owner.state === 'hurt' || owner.state === 'knockdown' || !overlaps)) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const canFollowKnockdown = p.sourceMove === owner.moveSerial && owner.currentMove?.id === 'super1';
    if (defender.state === 'knockdown' && !canFollowKnockdown) continue;
    if (defender.invulnFrames === 0 && p.hitCooldown <= 0 && p.hitsRemaining > 0 && overlaps) {
      p.hitsRemaining -= 1;
      p.hitCooldown = p.hitIntervalFrames;
      const isFinalHit = p.hitsRemaining === 0;
      const hold = isFinalHit ? undefined : p.hold;
      const assistLaunch = p.sourceMove === null && p.kind === 'shockwave' && defender.state === 'hurt';
      const showContact = p.impact === 'moonFracture' || p.impact === 'refraction';
      const impactX = showContact ? (Math.max(pRect.x, hurtRect.x) + Math.min(pRect.x + pRect.w, hurtRect.x + hurtRect.w)) / 2
        : p.holding ? p.x : defender.x - p.facing * 8;
      const impactY = showContact ? (Math.max(pRect.y, hurtRect.y) + Math.min(pRect.y + pRect.h, hurtRect.y + hurtRect.h)) / 2
        : p.holding ? p.y : clamp(p.y, hurtRect.y + 8, defender.y - 10);
      const connected = applyHitToDefender(
        state,
        owner,
        defender,
        {
          projectileKind: p.kind,
          projectileBox: showContact ? pRect : undefined,
          burstActive: p.burstActive,
          damage: hold?.damage ?? p.damage,
          chipDamage: p.chipDamage,
          hitstun: hold ? p.hitIntervalFrames + 3 : p.hitstun,
          blockstun: p.blockstun,
          knockbackX: assistLaunch ? 2 : isFinalHit ? p.knockbackX : p.knockbackX * 0.42,
          // Gravity is applied before movement. Return to contact height on the next pulse.
          knockbackY: hold ? -GRAVITY * (p.hitIntervalFrames + 1) / 2 : isFinalHit ? p.knockbackY : Math.min(0, p.knockbackY * 0.35),
          hitstop: hold?.hitstop ?? p.hitstop,
          energyGainAttacker: p.holding ? 0 : p.energyGainAttacker,
          energyGainDefender: p.holding ? 0 : 8,
          attackDir: p.facing,
          impactX,
          impactY,
          launches: p.launches && isFinalHit,
          knockdown: !assistLaunch && p.knockdown && isFinalHit,
          guardBreak: p.guardBreak,
          sfx: hold?.sfx ?? p.impactSfx ?? (p.kind === 'beam' ? 'hitSuper' : 'hitLight'),
          impact: hold?.impact ?? p.impact,
          sparkColor: p.colorPrimary,
        },
        events
      );
      if (connected && p.sourceMove === null) {
        owner.assistLinkFrames = 12;
      } else if (connected && owner.state === 'attack' && owner.moveSerial === p.sourceMove) {
        owner.moveConnected = true;
      }

      if (hold) {
        if (!connected || defender.state !== 'hurt') {
          state.projectiles.splice(i, 1);
          continue;
        }
        defender.vx = 0;
        if (!p.holding) {
          // Pin once, never home in. A late hit still gets the entire detonation window.
          p.holding = true;
          p.x = impactX;
          p.y = impactY;
          p.vx = p.vy = 0;
          p.life = p.maxLife = p.hitsRemaining * p.hitIntervalFrames + 1;
        }
      } else if (!p.piercing && p.returnFrame === undefined && p.hitsRemaining <= 0) {
        if (!p.impact) spawnVfx(state, 'explosion', p.x, p.y, p.facing, p.colorPrimary, p.colorSecondary, 14, 0.9);
        state.projectiles.splice(i, 1);
      }
    }
  }
}

function separateFighters(state: MatchState): void {
  const [p1, p2] = state.fighters;
  if (p1.state === 'dash' || p2.state === 'dash') return;
  // Apply the paired trajectory after both physics steps so 1P and 2P
  // share the same pivot. A substitution or interrupted grab releases it.
  for (const actor of state.fighters) {
    if (actor.currentMove?.ultimate !== 'spiralThrow' || !actor.moveConnected || !actor.target) continue;
    const victim = actor === p1 ? p2 : p1;
    if (victim.state !== 'hurt') continue;
    const pose = spiralPose(actor);
    if (pose) {
      actor.x = pose.x - pose.dx;
      actor.y = pose.y - pose.dy;
      victim.x = pose.x + pose.dx;
      victim.y = pose.y + pose.dy;
      actor.grounded = victim.grounded = false;
      actor.vx = actor.vy = victim.vx = victim.vy = 0;
      return;
    }
    if (actor.stateFrame === THROW_IMPACT) {
      actor.x = actor.target.x - actor.facing * 13;
      victim.x = actor.target.x + actor.facing * 13;
      actor.y = GROUND_Y;
      actor.grounded = true;
      victim.y = GROUND_Y - 4;
      return;
    }
  }
  const verticalOverlap = Math.abs(p1.y - p2.y) < 34;
  if (!verticalOverlap) return;

  const dx = p2.x - p1.x;
  const absDx = Math.abs(dx);
  if (absDx < BODY_DISTANCE) {
    const push = (BODY_DISTANCE - absDx) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    p1.x = clamp(p1.x - dir * push, STAGE_LEFT, STAGE_RIGHT);
    p2.x = clamp(p2.x + dir * push, STAGE_LEFT, STAGE_RIGHT);
  }
}

function updateVfxAndBanners(state: MatchState, hitstop = false): void {
  for (let i = state.vfx.length - 1; i >= 0; i--) {
    const v = state.vfx[i];
    if (hitstop && !v.impact) continue;
    v.frame += 1;
    if (v.frame >= v.duration) {
      state.vfx.splice(i, 1);
    }
  }

  if (hitstop) return;
  for (let i = state.banners.length - 1; i >= 0; i--) {
    state.banners[i].framesLeft -= 1;
    if (state.banners[i].framesLeft <= 0) {
      state.banners.splice(i, 1);
    }
  }
}

function checkRoundCompletion(state: MatchState, events: CombatEvent[]): void {
  if (state.mode === 'training') return;

  const [p1, p2] = state.fighters;
  const someoneKo = p1.hp <= 0 || p2.hp <= 0;
  const timeUp = state.roundTimerFrames <= 0;

  if (someoneKo || timeUp) {
    state.phase = 'ko_slowmo';
    state.phaseTimer = KO_SLOWMO_FRAMES;
    state.slowMoTick = 0;
    addShake(state, 20, 6);
    events.push({ type: 'ko' });
    events.push({ type: 'sfx', sfx: 'ko' });

    if (p1.hp > p2.hp) {
      state.wins[0] += 1;
    } else if (p2.hp > p1.hp) {
      state.wins[1] += 1;
    }
  }
}

export function stepMatch(
  state: MatchState,
  inputs: [InputSnapshot, InputSnapshot],
  consumeInput?: ConsumeActionCallback
): CombatEvent[] {
  const events: CombatEvent[] = [];
  state.frameCount += 1;

  if (state.phase === 'fighting' && !state.superCutIn.active) {
    for (const f of state.fighters) {
      const opponent = state.fighters[f.slot === 0 ? 1 : 0];
      trackMotion(f, opponent.x >= f.x ? 1 : -1, inputs[f.slot]);
    }
  }

  if (state.shakeFrames > 0) {
    state.shakeFrames -= 1;
    if (state.shakeFrames === 0) state.shakeIntensity = 0;
  }

  // Super Freeze Cut-In pauses world simulation dramatically
  if (state.superCutIn.active) {
    state.superCutIn.framesLeft -= 1;
    if (state.superCutIn.framesLeft <= 0) {
      state.superCutIn.active = false;
    }
    return events;
  }

  // Only contact flashes dissipate while the actors and their attacks are frozen.
  if (state.hitstopFrames > 0) {
    state.hitstopFrames -= 1;
    updateVfxAndBanners(state, true);
    return events;
  }

  // Phase handling
  if (state.phase === 'intro') {
    if (state.phaseTimer === ROUND_INTRO_FRAMES) {
      events.push({ type: 'round_start', roundNumber: state.roundNumber });
      events.push({ type: 'sfx', sfx: 'roundBell' });
    }
    state.phaseTimer -= 1;
    updateVfxAndBanners(state);
    if (state.phaseTimer <= 0) {
      state.phase = 'fighting';
      events.push({ type: 'fight' });
    }
    return events;
  }

  if (state.phase === 'ko_slowmo') {
    state.phaseTimer -= 1;
    state.slowMoTick += 1;
    updateVfxAndBanners(state);
    // Run physics at 1/3 speed during dramatic KO slow-mo
    if (state.slowMoTick % 3 === 0) {
      updateFighterStateAndPhysics(state, state.fighters[0], state.fighters[1], events);
      updateFighterStateAndPhysics(state, state.fighters[1], state.fighters[0], events);
      updateProjectiles(state, events);
    }
    if (state.phaseTimer <= 0) {
      const [p1, p2] = state.fighters;
      const roundWinner: PlayerSlot | null = p1.hp > p2.hp ? 0 : p2.hp > p1.hp ? 1 : null;
      if (roundWinner !== null) {
        const winner = state.fighters[roundWinner];
        winner.currentMove = null;
        winner.state = 'victory';
        winner.anim = 'victory';
        winner.vx = 0;
      }

      if (state.wins[0] >= WINS_REQUIRED || state.wins[1] >= WINS_REQUIRED) {
        state.phase = 'match_over';
        state.winnerSlot = state.wins[0] >= WINS_REQUIRED ? 0 : 1;
        events.push({ type: 'match_end', winnerSlot: state.winnerSlot });
      } else {
        state.phase = 'round_end';
        state.phaseTimer = ROUND_END_FRAMES;
      }
    }
    return events;
  }

  if (state.phase === 'round_end') {
    state.phaseTimer -= 1;
    updateVfxAndBanners(state);
    if (state.phaseTimer <= 0) {
      resetForNextRound(state);
    }
    return events;
  }

  if (state.phase === 'match_over') {
    updateVfxAndBanners(state);
    return events;
  }

  // Fighting phase!
  if (state.mode !== 'training' && state.roundTimerFrames > 0) {
    state.roundTimerFrames -= 1;
  }

  const [p1, p2] = state.fighters;
  handleFighterControl(state, p1, p2, inputs[0], events, consumeInput);
  handleFighterControl(state, p2, p1, inputs[1], events, consumeInput);

  // Test for an actual input opportunity, not the last frame of stun expiring
  // during physics just before another hit arrives.
  if (p2.state !== 'hurt' && p2.state !== 'knockdown') p1.comboMoves = null;
  if (p1.state !== 'hurt' && p1.state !== 'knockdown') p2.comboMoves = null;

  updateFighterStateAndPhysics(state, p1, p2, events);
  updateFighterStateAndPhysics(state, p2, p1, events);
  separateFighters(state);

  resolveMeleeCollisions(state, events);
  updateAssists(state, events);
  updateProjectiles(state, events);
  updateVfxAndBanners(state);
  checkRoundCompletion(state, events);

  return events;
}
