export const LOGIC_WIDTH = 480;
export const LOGIC_HEIGHT = 270;
export const WORLD_WIDTH = 920;
export const STAGE_LEFT = 52;
export const STAGE_RIGHT = WORLD_WIDTH - 52;
export const GROUND_Y = 230;
export const GRAVITY = 0.56;
export const FIXED_DT = 1 / 60;

export const MAX_ENERGY = 300;
export const ENERGY_PER_BAR = 100;
export const MAX_STAMINA = 100;
export const MAX_ASSIST_GAUGE = 100;
export const ROUND_SECONDS = 99;
export const WINS_REQUIRED = 2;

export type Facing = 1 | -1;
export type PlayerSlot = 0 | 1;

export type GameMode = 'ai' | 'pvp' | 'training';
export type AiDifficulty = 'easy' | 'normal' | 'hard';
export type ControlLayoutId = 'classic' | 'compact';

export type FighterAnimKey =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'block'
  | 'hurt'
  | 'knockdown'
  | 'dash'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'upAttack'
  | 'downAttack'
  | 'airAttack'
  | 'special'
  | 'barrage'
  | 'charge'
  | 'beam'
  | 'burst'
  | 'victory';

export type FighterStateKind =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'block'
  | 'dash'
  | 'attack'
  | 'hurt'
  | 'knockdown'
  | 'wakeup'
  | 'victory'
  | 'defeat';

export type MoveId =
  | 'light1'
  | 'light2'
  | 'light3'
  | 'upAttack'
  | 'downAttack'
  | 'airAttack'
  | 'specialNeutral'
  | 'specialUp'
  | 'specialDown'
  | 'airSpecial'
  | 'super1'
  | 'super3'
  | 'burst';

export type SfxId =
  | 'swingLight'
  | 'swingHeavy'
  | 'hitLight'
  | 'hitHeavy'
  | 'hitSuper'
  | 'block'
  | 'guardBreak'
  | 'jump'
  | 'dash'
  | 'kiBlast'
  | 'charge'
  | 'beamFire'
  | 'barrageTick'
  | 'cometImpact'
  | 'burstAura'
  | 'assistCall'
  | 'roundBell'
  | 'ko';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  attack: boolean;
  jump: boolean;
  dash: boolean;
  special: boolean;
  superBtn: boolean;
  assist: boolean;
  attackPressed: boolean;
  jumpPressed: boolean;
  dashPressed: boolean;
  specialPressed: boolean;
  superPressed: boolean;
  assistPressed: boolean;
}

export interface HitboxSpec {
  id: string;
  startFrame: number;
  endFrame: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  damage: number;
  chipDamage?: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  energyGainAttacker: number;
  energyGainDefender: number;
  launches?: boolean;
  knockdown?: boolean;
  guardBreak?: boolean;
  sfx: SfxId;
  sparkColor?: string;
}

export type ProjectileKind = 'orb' | 'starOrb' | 'beam' | 'comet' | 'windBlade' | 'shockwave';

export interface ProjectileSpawnSpec {
  frame: number;
  kind: ProjectileKind;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  lifeFrames: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitsRemaining: number;
  hitIntervalFrames: number;
  colorPrimary: string;
  colorSecondary: string;
  launches?: boolean;
  knockdown?: boolean;
  guardBreak?: boolean;
  piercing?: boolean;
  anchoredToOwner?: boolean;
  sfx?: SfxId;
}

export type VfxKind =
  | 'hitSpark'
  | 'blockSpark'
  | 'dashAfterimage'
  | 'dashRing'
  | 'chargeVortex'
  | 'punchFlurry'
  | 'starBurst'
  | 'flamePillar'
  | 'groundCrack'
  | 'dust'
  | 'explosion'
  | 'assistFlash';

export interface VfxSpawnSpec {
  frame: number;
  kind: VfxKind;
  offsetX: number;
  offsetY: number;
  color: string;
  secondaryColor?: string;
  duration: number;
  scale?: number;
}

export interface VelocityEvent {
  frame: number;
  vx?: number;
  vy?: number;
  relativeFacing?: boolean;
}

export interface MoveDef {
  id: MoveId;
  displayName: string;
  animation: FighterAnimKey;
  totalFrames: number;
  airOnly?: boolean;
  groundOnly?: boolean;
  energyCost: number;
  requiresFullEnergy?: boolean;
  superFreezeFrames?: number;
  superTheme?: 'flame' | 'star';
  superBannerText?: string;
  showSkillBanner?: boolean;
  invulnStart?: number;
  invulnEnd?: number;
  superArmor?: boolean;
  cancelStart?: number;
  cancelEnd?: number;
  nextComboMove?: MoveId;
  velocityEvents?: VelocityEvent[];
  hitboxes: HitboxSpec[];
  projectiles?: ProjectileSpawnSpec[];
  vfxEvents?: VfxSpawnSpec[];
  sfxEvents?: Array<{ frame: number; sfx: SfxId }>;
  activatesBurstFrames?: number;
}

export interface FighterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  hairHighlight: string;
  outfitPrimary: string;
  outfitShadow: string;
  outfitSecondary: string;
  accent: string;
  accentGlow: string;
  boot: string;
  outline: string;
  auraPrimary: string;
  auraSecondary: string;
}

export interface FighterConfig {
  id: string;
  name: string;
  title: string;
  archetype: string;
  description: string;
  theme: 'flame' | 'star';
  maxHp: number;
  walkSpeed: number;
  jumpVelocity: number;
  doubleJumpVelocity: number;
  dashSpeed: number;
  dashFrames: number;
  hurtboxWidth: number;
  hurtboxHeight: number;
  paletteP1: FighterPalette;
  paletteP2: FighterPalette;
  burstPalette: FighterPalette;
  moves: Record<MoveId, MoveDef>;
  moveListSummary: Array<{ input: string; name: string; note: string }>;
  externalSpriteUrl?: string;
}

export interface AssistConfig {
  id: string;
  name: string;
  title: string;
  description: string;
  theme: 'wind' | 'earth';
  colorPrimary: string;
  colorSecondary: string;
  totalFrames: number;
  actionFrame: number;
  spawnOffsetX: number;
  skillLabel: string;
  projectiles: ProjectileSpawnSpec[];
  vfxKind: VfxKind;
}

export interface FighterRuntime {
  slot: PlayerSlot;
  config: FighterConfig;
  assistConfig: AssistConfig;
  useAltPalette: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Facing;
  grounded: boolean;
  jumpsUsed: number;
  hp: number;
  displayHp: number;
  energy: number;
  stamina: number;
  assistGauge: number;
  state: FighterStateKind;
  stateFrame: number;
  anim: FighterAnimKey;
  currentMove: MoveDef | null;
  moveHitIds: Set<string>;
  moveConnected: boolean;
  stunFrames: number;
  invulnFrames: number;
  dashCooldown: number;
  burstFrames: number;
  comboCount: number;
  comboTimer: number;
  comboDamage: number;
  aiBrainCooldown: number;
}

export interface ProjectileEntity {
  id: number;
  ownerSlot: PlayerSlot;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Facing;
  width: number;
  height: number;
  life: number;
  maxLife: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitsRemaining: number;
  hitIntervalFrames: number;
  hitCooldown: number;
  colorPrimary: string;
  colorSecondary: string;
  launches?: boolean;
  knockdown?: boolean;
  guardBreak?: boolean;
  piercing?: boolean;
  anchoredToOwner?: boolean;
  anchorOffsetX: number;
  anchorOffsetY: number;
}

export interface AssistEntity {
  id: number;
  ownerSlot: PlayerSlot;
  config: AssistConfig;
  x: number;
  y: number;
  facing: Facing;
  frame: number;
  triggered: boolean;
}

export interface VfxEntity {
  id: number;
  kind: VfxKind;
  x: number;
  y: number;
  facing: Facing;
  color: string;
  secondaryColor: string;
  frame: number;
  duration: number;
  scale: number;
  fighterId?: string;
  anim?: FighterAnimKey;
  animFrame?: number;
  useAltPalette?: boolean;
  burstActive?: boolean;
}

export interface FloatingBanner {
  slot: PlayerSlot;
  text: string;
  subText?: string;
  color: string;
  framesLeft: number;
  maxFrames: number;
}

export interface SuperCutInState {
  active: boolean;
  slot: PlayerSlot;
  fighterId: string;
  fighterName: string;
  moveName: string;
  theme: 'flame' | 'star';
  framesLeft: number;
  maxFrames: number;
}

export type RoundPhase = 'intro' | 'fighting' | 'ko_slowmo' | 'round_end' | 'match_over';

export interface CombatEvent {
  type: 'sfx' | 'round_start' | 'fight' | 'ko' | 'match_end';
  sfx?: SfxId;
  slot?: PlayerSlot;
  fighterId?: string;
  roundNumber?: number;
  winnerSlot?: PlayerSlot | null;
}

export interface MatchState {
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  roundNumber: number;
  roundTimerFrames: number;
  phase: RoundPhase;
  phaseTimer: number;
  wins: [number, number];
  winnerSlot: PlayerSlot | null;
  hitstopFrames: number;
  shakeFrames: number;
  shakeIntensity: number;
  slowMoTick: number;
  superCutIn: SuperCutInState;
  fighters: [FighterRuntime, FighterRuntime];
  projectiles: ProjectileEntity[];
  assists: AssistEntity[];
  vfx: VfxEntity[];
  banners: FloatingBanner[];
  nextEntityId: number;
  frameCount: number;
  showHitboxes: boolean;
}
