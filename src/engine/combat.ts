import {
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
  type Facing,
  type FighterConfig,
  type FighterRuntime,
  type GameMode,
  type HitboxSpec,
  type InputSnapshot,
  type MatchState,
  type MoveDef,
  type MoveId,
  type PlayerSlot,
  type ProjectileEntity,
  type ProjectileSpawnSpec,
  type Rect,
  type SfxId,
  type VfxKind,
} from './types';

export type ConsumeActionCallback = (
  slot: PlayerSlot,
  key: 'attack' | 'jump' | 'dash' | 'special' | 'superBtn' | 'assist'
) => void;

const DASH_STAMINA_COST = 26;
const SUBSTITUTION_STAMINA_COST = 55;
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
    state: 'idle',
    stateFrame: 0,
    anim: 'idle',
    currentMove: null,
    moveHitIds: new Set<string>(),
    moveConnected: false,
    stunFrames: 0,
    invulnFrames: 0,
    dashCooldown: 0,
    burstFrames: 0,
    comboCount: 0,
    comboTimer: 0,
    comboDamage: 0,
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

export function getHitboxWorldRect(f: FighterRuntime, hb: HitboxSpec): Rect {
  const cx = f.x + f.facing * hb.offsetX;
  const cy = f.y + hb.offsetY;
  return {
    x: cx - hb.width / 2,
    y: cy - hb.height / 2,
    w: hb.width,
    h: hb.height,
  };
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
  return {
    x: p.x - p.width / 2,
    y: p.y - p.height / 2,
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
  extra?: {
    fighterId?: string;
    anim?: FighterRuntime['anim'];
    animFrame?: number;
    useAltPalette?: boolean;
    burstActive?: boolean;
  }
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

function addShake(state: MatchState, frames: number, intensity: number): void {
  state.shakeFrames = Math.max(state.shakeFrames, frames);
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
}

function spawnProjectileFromSpec(
  state: MatchState,
  ownerSlot: PlayerSlot,
  originX: number,
  originY: number,
  facing: Facing,
  spec: ProjectileSpawnSpec,
  events: CombatEvent[]
): void {
  const x = originX + facing * spec.offsetX;
  const y = originY + spec.offsetY;
  state.projectiles.push({
    id: state.nextEntityId++,
    ownerSlot,
    kind: spec.kind,
    x,
    y,
    vx: facing * spec.vx,
    vy: spec.vy,
    facing,
    width: spec.width,
    height: spec.height,
    life: spec.lifeFrames,
    maxLife: spec.lifeFrames,
    damage: spec.damage,
    chipDamage: spec.chipDamage,
    hitstun: spec.hitstun,
    blockstun: spec.blockstun,
    knockbackX: spec.knockbackX,
    knockbackY: spec.knockbackY,
    hitstop: spec.hitstop,
    hitsRemaining: spec.hitsRemaining,
    hitIntervalFrames: spec.hitIntervalFrames,
    hitCooldown: 0,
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

  if (spec.sfx) {
    events.push({ type: 'sfx', sfx: spec.sfx });
  }
}

function startMove(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  move: MoveDef
): boolean {
  if (move.energyCost > 0 && fighter.energy < move.energyCost) return false;
  if (move.requiresFullEnergy && fighter.energy < MAX_ENERGY) return false;
  if (move.airOnly && fighter.grounded) return false;
  if (move.groundOnly && !fighter.grounded) return false;

  fighter.energy = Math.max(0, fighter.energy - move.energyCost);
  fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.anim = move.animation;
  fighter.currentMove = move;
  fighter.moveHitIds.clear();
  fighter.moveConnected = false;

  if (fighter.grounded) {
    fighter.vx *= 0.2;
  }

  if (move.activatesBurstFrames) {
    fighter.burstFrames = move.activatesBurstFrames;
    addShake(state, 18, 5);
    spawnVfx(
      state,
      fighter.config.theme === 'flame' ? 'flamePillar' : 'starBurst',
      fighter.x,
      fighter.y - 22,
      fighter.facing,
      fighter.config.burstPalette.auraPrimary,
      fighter.config.burstPalette.auraSecondary,
      36,
      1.35
    );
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
    const bannerColor =
      fighter.config.theme === 'flame'
        ? fighter.burstFrames > 0
          ? '#fde047'
          : '#ff8a3d'
        : '#67e8f9';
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
  fighter.currentMove = null;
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
  spawnVfx(
    state,
    'dashAfterimage',
    fighter.x,
    fighter.y,
    fighter.facing,
    fighter.config.paletteP1.accentGlow,
    '#ffffff',
    14,
    1,
    {
      fighterId: fighter.config.id,
      anim: fighter.anim,
      animFrame: fighter.stateFrame,
      useAltPalette: fighter.useAltPalette,
      burstActive: fighter.burstFrames > 0,
    }
  );

  if (isSubstitution) {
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

function triggerAssist(
  state: MatchState,
  fighter: FighterRuntime,
  opponent: FighterRuntime,
  events: CombatEvent[]
): boolean {
  if (fighter.assistGauge < MAX_ASSIST_GAUGE) return false;
  fighter.assistGauge = 0;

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
    `援护 · ${fighter.assistConfig.name}`,
    fighter.assistConfig.skillLabel,
    fighter.assistConfig.colorPrimary,
    56
  );
  events.push({ type: 'sfx', sfx: 'assistCall' });
  return true;
}

function tryPickAttackMove(fighter: FighterRuntime, input: InputSnapshot): { moveId: MoveId; consumedKey: 'attack' | 'special' | 'superBtn' } | null {
  // 1) Burst liberation: J + K when full 300 energy
  if (
    fighter.energy >= MAX_ENERGY &&
    fighter.burstFrames <= 0 &&
    fighter.grounded &&
    input.attack &&
    input.jump &&
    (input.attackPressed || input.jumpPressed)
  ) {
    return { moveId: 'burst', consumedKey: 'attack' };
  }

  // 2) Super (I / 5)
  if (input.superPressed) {
    if ((input.up || input.down) && fighter.energy >= MAX_ENERGY) {
      return { moveId: 'super3', consumedKey: 'superBtn' };
    }
    if (fighter.energy >= ENERGY_PER_BAR) {
      return { moveId: 'super1', consumedKey: 'superBtn' };
    }
  }

  // 3) Special (U / 4)
  if (input.specialPressed) {
    if (!fighter.grounded) return { moveId: 'airSpecial', consumedKey: 'special' };
    if (input.up) return { moveId: 'specialUp', consumedKey: 'special' };
    if (input.down) return { moveId: 'specialDown', consumedKey: 'special' };
    return { moveId: 'specialNeutral', consumedKey: 'special' };
  }

  // 4) Normal attack (J / 1)
  if (input.attackPressed) {
    if (!fighter.grounded) return { moveId: 'airAttack', consumedKey: 'attack' };
    if (input.up) return { moveId: 'upAttack', consumedKey: 'attack' };
    if (input.down) return { moveId: 'downAttack', consumedKey: 'attack' };
    return { moveId: 'light1', consumedKey: 'attack' };
  }

  return null;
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
    if (triggerAssist(state, fighter, opponent, events)) {
      consumeInput?.(fighter.slot, 'assist');
    }
  }

  // Substitution escape out of hurt / block stun!
  if ((fighter.state === 'hurt' || fighter.state === 'block') && input.dashPressed) {
    if (triggerDash(state, fighter, opponent, input, events, true)) {
      consumeInput?.(fighter.slot, 'dash');
      return;
    }
  }

  // Attack state handling + cancel windows
  if (fighter.state === 'attack' && fighter.currentMove) {
    const move = fighter.currentMove;
    const inTimedCancel =
      move.cancelStart !== undefined &&
      move.cancelEnd !== undefined &&
      fighter.stateFrame >= move.cancelStart &&
      fighter.stateFrame <= move.cancelEnd;
    const inCancelWindow = inTimedCancel || (fighter.moveConnected && fighter.stateFrame >= 4);

    if (inCancelWindow) {
      // Cancel into super / special / next combo / dash
      if (input.dashPressed && fighter.moveConnected) {
        if (triggerDash(state, fighter, opponent, input, events, false)) {
          consumeInput?.(fighter.slot, 'dash');
          return;
        }
      }
      if (input.superPressed) {
        const superId: MoveId | null =
          (input.up || input.down) && fighter.energy >= MAX_ENERGY
            ? 'super3'
            : fighter.energy >= ENERGY_PER_BAR
              ? 'super1'
              : null;
        if (superId && startMove(state, fighter, opponent, fighter.config.moves[superId])) {
          consumeInput?.(fighter.slot, 'superBtn');
          return;
        }
      }
      if (input.specialPressed && fighter.moveConnected && move.id.startsWith('light')) {
        const specialId: MoveId = !fighter.grounded
          ? 'airSpecial'
          : input.up
            ? 'specialUp'
            : input.down
              ? 'specialDown'
              : 'specialNeutral';
        if (startMove(state, fighter, opponent, fighter.config.moves[specialId])) {
          consumeInput?.(fighter.slot, 'special');
          return;
        }
      }
      if (input.attackPressed && move.nextComboMove) {
        const nextMove = fighter.config.moves[move.nextComboMove];
        if (startMove(state, fighter, opponent, nextMove)) {
          consumeInput?.(fighter.slot, 'attack');
          return;
        }
      }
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
  const picked = tryPickAttackMove(fighter, input);
  if (picked) {
    const move = fighter.config.moves[picked.moveId];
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
      fighter.state = 'idle';
      fighter.anim = 'idle';
      fighter.facing = opponent.x >= fighter.x ? 1 : -1;
    }
  }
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
  if (fighter.burstFrames > 0) {
    fighter.burstFrames -= 1;
    if (state.frameCount % 6 === 0) {
      spawnVfx(
        state,
        fighter.config.theme === 'flame' ? 'flamePillar' : 'starBurst',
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

    const assistRegen = state.mode === 'training' ? 1.4 : 0.2;
    fighter.assistGauge = Math.min(MAX_ASSIST_GAUGE, fighter.assistGauge + assistRegen);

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
  if (fighter.state === 'dash') {
    if (fighter.stateFrame % 2 === 0) {
      spawnVfx(
        state,
        'dashAfterimage',
        fighter.x,
        fighter.y,
        fighter.facing,
        fighter.config.paletteP1.accentGlow,
        '#ffffff',
        10,
        1,
        {
          fighterId: fighter.config.id,
          anim: 'dash',
          animFrame: fighter.stateFrame,
          useAltPalette: fighter.useAltPalette,
          burstActive: fighter.burstFrames > 0,
        }
      );
    }
    if (fighter.stateFrame >= fighter.config.dashFrames) {
      fighter.vx *= 0.35;
      fighter.state = fighter.grounded ? 'idle' : 'fall';
      fighter.anim = fighter.grounded ? 'idle' : 'fall';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'attack' && fighter.currentMove) {
    const move = fighter.currentMove;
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
            fighter.vx = (ve.relativeFacing !== false ? fighter.facing : 1) * ve.vx;
          }
          if (ve.vy !== undefined) {
            fighter.vy = ve.vy;
            if (ve.vy < 0) fighter.grounded = false;
          }
        }
      }
    }

    if (move.sfxEvents) {
      for (const se of move.sfxEvents) {
        if (se.frame === f) {
          events.push({ type: 'sfx', sfx: se.sfx });
        }
      }
    }

    if (move.vfxEvents) {
      for (const ve of move.vfxEvents) {
        if (ve.frame === f) {
          spawnVfx(
            state,
            ve.kind,
            fighter.x + fighter.facing * ve.offsetX,
            fighter.y + ve.offsetY,
            fighter.facing,
            ve.color,
            ve.secondaryColor ?? '#ffffff',
            ve.duration,
            ve.scale ?? 1
          );
        }
      }
    }

    if (move.projectiles) {
      for (const ps of move.projectiles) {
        if (ps.frame === f) {
          spawnProjectileFromSpec(state, fighter.slot, fighter.x, fighter.y, fighter.facing, ps, events);
        }
      }
    }

    if (fighter.grounded && !move.velocityEvents?.some((v) => v.frame === f)) {
      fighter.vx *= 0.8;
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
    // Beams & dash briefly suspend gravity
    const suspendGravity =
      fighter.state === 'dash' ||
      (fighter.state === 'attack' &&
        (fighter.currentMove?.id === 'super1' || fighter.currentMove?.id === 'super3'));
    if (!suspendGravity) {
      fighter.vy += GRAVITY;
    }
  }

  fighter.x += fighter.vx;
  fighter.y += fighter.vy;

  // Stage bounds
  fighter.x = clamp(fighter.x, STAGE_LEFT, STAGE_RIGHT);

  // Ground collision
  if (fighter.y >= GROUND_Y) {
    const wasAir = !fighter.grounded;
    fighter.y = GROUND_Y;
    if (fighter.state === 'knockdown' && wasAir && fighter.vy > 4.2) {
      // Dramatic ground bounce on hard knockdown
      fighter.vy = -fighter.vy * 0.34;
      fighter.grounded = false;
      addShake(state, 6, 3);
      spawnVfx(state, 'groundCrack', fighter.x, GROUND_Y, fighter.facing, '#fde68a', '#fb923c', 18, 0.9);
      events.push({ type: 'sfx', sfx: 'hitHeavy' });
    } else {
      fighter.vy = 0;
      fighter.grounded = true;
      fighter.jumpsUsed = 0;
      if (wasAir) {
        spawnVfx(state, 'dust', fighter.x, GROUND_Y, fighter.facing, '#cbd5e1', '#64748b', 10, 0.8);
        if (fighter.state === 'jump' || fighter.state === 'fall') {
          fighter.state = 'idle';
          fighter.anim = 'idle';
          fighter.stateFrame = 0;
        } else if (fighter.state === 'attack' && fighter.currentMove?.airOnly) {
          fighter.currentMove = null;
          fighter.state = 'idle';
          fighter.anim = 'idle';
          fighter.stateFrame = 0;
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
    }
  }
}

function applyHitToDefender(
  state: MatchState,
  attacker: FighterRuntime,
  defender: FighterRuntime,
  params: {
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
    impactX: number;
    impactY: number;
    launches?: boolean;
    knockdown?: boolean;
    guardBreak?: boolean;
    sfx: SfxId;
    sparkColor: string;
  },
  events: CombatEvent[]
): void {
  if (defender.invulnFrames > 0 || defender.state === 'defeat') return;

  const isBlocking = defender.state === 'block' && defender.facing !== params.attackDir;
  const burstDamageMult = attacker.burstFrames > 0 ? 1.24 : 1;

  if (isBlocking && !params.guardBreak) {
    const chip = Math.round(params.chipDamage * burstDamageMult);
    defender.hp = Math.max(1, defender.hp - chip);
    defender.stunFrames = Math.max(defender.stunFrames, params.blockstun);
    defender.vx = params.attackDir * params.knockbackX * 0.55;
    attacker.energy = Math.min(MAX_ENERGY, attacker.energy + Math.round(params.energyGainAttacker * 0.5));
    defender.energy = Math.min(MAX_ENERGY, defender.energy + Math.round(params.energyGainDefender * 0.7));
    defender.assistGauge = Math.min(MAX_ASSIST_GAUGE, defender.assistGauge + 3);
    state.hitstopFrames = Math.max(state.hitstopFrames, Math.max(2, Math.floor(params.hitstop * 0.65)));
    spawnVfx(state, 'blockSpark', params.impactX, params.impactY, params.attackDir, '#93c5fd', '#ffffff', 12, 1);
    events.push({ type: 'sfx', sfx: 'block' });
    return;
  }

  // Guard broken!
  if (isBlocking && params.guardBreak) {
    pushBanner(state, defender.slot, '破防！', 'GUARD BREAK', '#fb7185', 45);
    events.push({ type: 'sfx', sfx: 'guardBreak' });
  }

  // Combo scaling prevents infinite 100-0 touch-of-death while keeping combos juicy
  const comboStep = attacker.comboCount;
  const scale = comboStep <= 2 ? 1 : Math.max(0.45, 1 - (comboStep - 2) * 0.08);
  const rawDamage = Math.max(4, Math.round(params.damage * burstDamageMult * scale));

  defender.hp = Math.max(0, defender.hp - rawDamage);
  attacker.energy = Math.min(MAX_ENERGY, attacker.energy + params.energyGainAttacker);
  defender.energy = Math.min(MAX_ENERGY, defender.energy + params.energyGainDefender);
  defender.assistGauge = Math.min(MAX_ASSIST_GAUGE, defender.assistGauge + 5);

  attacker.comboCount += 1;
  attacker.comboDamage += rawDamage;
  attacker.comboTimer = 85;

  const hasArmor =
    defender.state === 'attack' &&
    defender.currentMove?.superArmor === true &&
    !params.knockdown &&
    defender.hp > 0;

  if (!hasArmor) {
    defender.currentMove = null;
    defender.facing = -params.attackDir as Facing;
    defender.vx = params.attackDir * params.knockbackX;

    if (defender.hp <= 0 || params.knockdown) {
      defender.state = 'knockdown';
      defender.anim = 'knockdown';
      defender.stateFrame = 0;
      defender.vy = Math.min(-5.2, params.knockbackY);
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
  addShake(state, Math.max(4, params.hitstop + 2), params.damage >= 40 ? 6 : params.damage >= 24 ? 3.5 : 2);
  spawnVfx(
    state,
    params.damage >= 45 ? 'explosion' : 'hitSpark',
    params.impactX,
    params.impactY,
    params.attackDir,
    params.sparkColor,
    '#ffffff',
    params.damage >= 45 ? 18 : 11,
    params.damage >= 45 ? 1.25 : 1.0
  );
  events.push({ type: 'sfx', sfx: params.sfx });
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
    const hurtRect = getFighterHurtbox(defender);

    for (const hb of move.hitboxes) {
      if (attacker.stateFrame < hb.startFrame || attacker.stateFrame > hb.endFrame) continue;
      if (attacker.moveHitIds.has(hb.id)) continue;

      const hitRect = getHitboxWorldRect(attacker, hb);
      if (rectsOverlap(hitRect, hurtRect)) {
        attacker.moveHitIds.add(hb.id);
        attacker.moveConnected = true;
        applyHitToDefender(
          state,
          attacker,
          defender,
          {
            damage: hb.damage,
            chipDamage: hb.chipDamage ?? Math.max(2, Math.round(hb.damage * 0.14)),
            hitstun: hb.hitstun,
            blockstun: hb.blockstun,
            knockbackX: hb.knockbackX,
            knockbackY: hb.knockbackY,
            hitstop: hb.hitstop,
            energyGainAttacker: hb.energyGainAttacker,
            energyGainDefender: hb.energyGainDefender,
            attackDir: attacker.facing,
            impactX: (hitRect.x + hitRect.w / 2 + defender.x) / 2,
            impactY: hitRect.y + hitRect.h / 2,
            launches: hb.launches,
            knockdown: hb.knockdown,
            guardBreak: hb.guardBreak,
            sfx: hb.sfx,
            sparkColor: hb.sparkColor ?? (attacker.config.theme === 'flame' ? '#fb923c' : '#38bdf8'),
          },
          events
        );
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
        spawnProjectileFromSpec(state, a.ownerSlot, a.x, a.y, a.facing, ps, events);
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

    if (p.anchoredToOwner) {
      p.x = owner.x + owner.facing * p.anchorOffsetX;
      p.y = owner.y + p.anchorOffsetY;
      p.facing = owner.facing;
      if (owner.state !== 'attack') {
        state.projectiles.splice(i, 1);
        continue;
      }
    } else {
      p.x += p.vx;
      p.y += p.vy;
    }

    p.life -= 1;
    if (p.hitCooldown > 0) p.hitCooldown -= 1;

    if (p.life <= 0 || p.x < -120 || p.x > WORLD_WIDTH + 120 || p.y < -120 || p.y > GROUND_Y + 60) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const pRect = getProjectileRect(p);
    const hurtRect = getFighterHurtbox(defender);

    if (p.hitCooldown <= 0 && p.hitsRemaining > 0 && rectsOverlap(pRect, hurtRect)) {
      p.hitsRemaining -= 1;
      p.hitCooldown = p.hitIntervalFrames;
      owner.moveConnected = true;

      const isFinalHit = p.hitsRemaining === 0;
      applyHitToDefender(
        state,
        owner,
        defender,
        {
          damage: p.damage,
          chipDamage: p.chipDamage,
          hitstun: p.hitstun,
          blockstun: p.blockstun,
          knockbackX: isFinalHit ? p.knockbackX : p.knockbackX * 0.42,
          knockbackY: isFinalHit ? p.knockbackY : Math.min(0, p.knockbackY * 0.35),
          hitstop: p.hitstop,
          energyGainAttacker: p.kind === 'beam' || p.kind === 'comet' ? 3 : 8,
          energyGainDefender: 8,
          attackDir: p.facing,
          impactX: defender.x - p.facing * 8,
          impactY: Math.max(defender.y - defender.config.hurtboxHeight + 8, Math.min(defender.y - 10, p.y)),
          launches: p.launches && isFinalHit,
          knockdown: p.knockdown && isFinalHit,
          guardBreak: p.guardBreak,
          sfx: p.kind === 'comet' ? 'cometImpact' : p.kind === 'beam' ? 'hitSuper' : 'hitLight',
          sparkColor: p.colorPrimary,
        },
        events
      );

      if (!p.piercing && p.hitsRemaining <= 0) {
        spawnVfx(state, 'explosion', p.x, p.y, p.facing, p.colorPrimary, p.colorSecondary, 14, 0.9);
        state.projectiles.splice(i, 1);
      }
    }
  }
}

function separateFighters(state: MatchState): void {
  const [p1, p2] = state.fighters;
  if (p1.state === 'dash' || p2.state === 'dash') return;
  const verticalOverlap = Math.abs(p1.y - p2.y) < 34;
  if (!verticalOverlap) return;

  const minDist = 26;
  const dx = p2.x - p1.x;
  const absDx = Math.abs(dx);
  if (absDx < minDist) {
    const push = (minDist - absDx) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    p1.x = clamp(p1.x - dir * push, STAGE_LEFT, STAGE_RIGHT);
    p2.x = clamp(p2.x + dir * push, STAGE_LEFT, STAGE_RIGHT);
  }
}

function updateVfxAndBanners(state: MatchState): void {
  for (let i = state.vfx.length - 1; i >= 0; i--) {
    state.vfx[i].frame += 1;
    if (state.vfx[i].frame >= state.vfx[i].duration) {
      state.vfx.splice(i, 1);
    }
  }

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

  // Hitstop freezes motion momentarily for punchy impact feel
  if (state.hitstopFrames > 0) {
    state.hitstopFrames -= 1;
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
