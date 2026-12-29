export const LOGIC_WIDTH = 480;
export const LOGIC_HEIGHT = 270;
export const RENDER_SCALE = 2;
export const WORLD_WIDTH = 920;
export const STAGE_LEFT = 52;
export const STAGE_RIGHT = WORLD_WIDTH - 52;
export const GROUND_Y = 230;
export const GRAVITY = 0.56;
export const FIXED_DT = 1 / 60;

export const MAX_ENERGY = 300;
export const ENERGY_PER_BAR = 100;
export const BURST_FRAMES = 600;
export const MAX_STAMINA = 100;
export const ASSIST_PER_BAR = 100;
export const MAX_ASSIST_GAUGE = 3 * ASSIST_PER_BAR;
export const ROUND_SECONDS = 99;
export const WINS_REQUIRED = 2;

export type Facing = 1 | -1;
export type PlayerSlot = 0 | 1;
export type CommandDirection = 'up' | 'down' | 'left' | 'right' | 'neutral';

export type GameMode = 'ai' | 'pvp' | 'training';
export type AiDifficulty = 'easy' | 'normal' | 'hard';
export type ControlLayoutId = 'classic' | 'compact';

export const LIGHT_CHAIN = ['light1', 'light2', 'light3', 'light4', 'light5'] as const;
export type LightId = typeof LIGHT_CHAIN[number];

export type FighterAnimKey =
  | 'idle'
  | 'run'
  | 'plant'
  | 'jump'
  | 'fall'
  | 'block'
  | 'hurt'
  | 'knockdown'
  | 'dash'
  | LightId
  | 'drive'
  | 'cross'
  | 'upAttack'
  | 'downAttack'
  | 'airAttack'
  | 'airFollow'
  | 'airSpike'
  | 'waveRise'
  | 'waveSkim'
  | 'special'
  | 'advance'
  | 'retreat'
  | 'command'
  | 'superUp'
  | 'superDown'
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
  | LightId
  | 'drive'
  | 'cross'
  | 'upAttack'
  | 'downAttack'
  | 'airAttack'
  | 'airFollow'
  | 'airSpike'
  | WaveFollow
  | 'specialNeutral'
  | 'specialUp'
  | 'specialDown'
  | 'specialForward'
  | 'specialBack'
  | 'specialMotion'
  | 'airSpecial'
  | 'super1'
  | 'superUp'
  | 'superDown'
  | 'burst';

export type WaveFollow = 'waveRise' | 'waveSkim' | 'waveRush' | 'waveRetreat';
export type SignatureStep = Exclude<MoveId, 'burst' | 'super1' | 'superUp' | 'superDown' | 'specialMotion'> | 'jump';
export type GuideMoveId = Exclude<MoveId, 'light2' | 'light3' | 'light4' | 'light5'>;
export type FighterTheme = 'flame' | 'star' | 'ultra' | 'blade' | 'kite' | 'water' | 'infinity';

export type SfxId =
  | 'swingLight'
  | 'swingHeavy'
  | 'bladeSwing'
  | 'shortSwing'
  | 'bladeHit'
  | 'bladeFinish'
  | 'returnSlice'
  | 'twinCleave'
  | 'shortHit'
  | 'bladeWave'
  | 'bladeGather'
  | 'moonHit'
  | 'moonBreak'
  | 'moonCrash'
  | 'moonCut'
  | 'bladeSplit'
  | 'crossWave'
  | 'crossLock'
  | 'crossHit'
  | 'shellShatter'
  | 'skyCut'
  | 'royalCharge'
  | 'royalLaunch'
  | 'royalCut'
  | 'royalBreak'
  | 'spiralCharge'
  | 'windRise'
  | 'spiralHit'
  | 'spiralFinish'
  | 'windCut'
  | 'shurikenThrow'
  | 'vortexHit'
  | 'lavaBreak'
  | 'beastBreak'
  | 'sageCrash'
  | 'volleyRise'
  | 'volleyThrow'
  | 'tailHit'
  | 'tailStorm'
  | 'palmSwing'
  | 'palmHit'
  | 'palmFinish'
  | 'kickHit'
  | 'kickFinish'
  | 'bodyBlow'
  | 'risingBlow'
  | 'heelDrop'
  | 'gauntletSwing'
  | 'gauntletHit'
  | 'gauntletFinish'
  | 'chopHit'
  | 'chopFinish'
  | 'staffHit'
  | 'pressFinish'
  | 'echoIn'
  | 'echoStep'
  | 'echoHit'
  | 'echoOut'
  | 'echoBurst'
  | 'groundImpact'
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
  | 'kiFocus'
  | 'kiSurge'
  | 'spiritBurst'
  | 'superSaiyan'
  | 'cosmos'
  | 'bowDraw'
  | 'goldArrow'
  | 'arrowStrike'
  | 'ultraRise'
  | 'slashRing'
  | 'spacium'
  | 'ultraRay'
  | 'specHit'
  | 'breath'
  | 'waterCut'
  | 'sunCut'
  | 'nichirinHit'
  | 'bladeCrest'
  | 'searCut'
  | 'attract'
  | 'repel'
  | 'voidMerge'
  | 'purple'
  | 'domain'
  | 'sixEyes'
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
  attackDirection?: CommandDirection;
  specialDirection?: CommandDirection;
  superDirection?: CommandDirection;
  resetMotion?: boolean;
}

// Authored in arena units about the feet, facing right. A blade ends at
// its tip, not at the edge of the sprite or the centre of an effect.
export type Joint = readonly [x: number, y: number];
export type ShurikenKind = 'windShuriken' | 'lavaShuriken' | 'beastShuriken';
export interface FighterPose {
  hip: Joint;
  shoulder: Joint;
  frontFoot: Joint;
  frontKnee?: Joint;
  backFoot: Joint;
  hand: Joint;
  elbow?: Joint;
  offHand: Joint;
  gesture?: 'palm' | 'spacium' | 'bow' | 'loose' | 'point' | 'flick' | 'uncover' | 'domain' | 'wings';
  edge?: Joint;
  shortEdge?: Joint;
  /** Successive poses of one blade sweep. Only the marked strike starts contact. */
  sweep?: 'edge' | 'shortEdge';
  sheathed?: boolean;
  weapon?: { kind: 'kunai' | 'staff'; tip: Joint; offTip?: Joint };
  chakra?: { kind: 'rasengan' | ShurikenKind; center: Joint; radius: number };
  finisher?: 'tensa' | 'innerBlade' | 'horn' | 'sage' | 'sixPaths';
  kurama?: boolean;
  seal?: boolean;
  wind: number;
  hurt?: boolean;
  prone?: boolean;
}
export type StrikePart = 'edge' | 'shortEdge' | 'hand' | 'offHand' | 'frontFoot' | 'weapon' | 'chakra';
export type PoseTrack = readonly (readonly [frame: number, pose: FighterPose, strike?: StrikePart])[];
export type Stances = Record<'idle' | 'run' | 'jump' | 'fall' | 'block' | 'hurt' | 'knockdown' | 'dash' | 'victory',
  readonly FighterPose[]>;

export interface Footwork {
  runTicks: number;
  plant: FighterPose;
  /** Forward speed per dash tick, before the existing exit brake. */
  dash: readonly number[];
}

export interface EchoStrike {
  track: PoseTrack;
  reverse: boolean;
  travel: number;
  elevation: number;
  arc: number;
  drop?: number;
}

export interface StrikeStroke {
  from: Joint;
  to: Joint;
  radius: number;
  /** Local direction of travel, distinct from the orientation of the blade. */
  swingAngle?: number;
}

export interface HitboxSpec {
  id: string;
  /** An authored area relative to this origin, rather than a limb traced from the contact pose. */
  anchor?: 'fighter' | 'target' | 'skyCore';
  /** When present, the rectangle only bounds this rounded strike path. */
  stroke?: StrikeStroke;
  requiresHit?: boolean;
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
  impact?: ImpactKind;
  sparkColor?: string;
  echo?: EchoStrike;
}

export type ProjectileKind = 'orb' | 'starOrb' | 'beam' | 'windBlade' | 'shockwave' | 'groundWave'
  | 'goldArrow' | 'ultraSlash' | 'ultraRay' | 'blue' | 'red' | 'purple'
  | 'bladeWave' | 'blackGetsuga' | 'getsugaCross' | ShurikenKind
  | 'royalGetsuga' | 'tailedShuriken';

export interface VolleyArc {
  index: number;
  from: Joint;
  to: Joint;
  loft: number;
  frames: number;
}

// Only a confirmed first hit can hold a projectile at the contact point.
// The last hit uses the projectile's regular damage, launch and hitstop.
export interface ContactHold {
  damage: number;
  hitstop: number;
  sfx: SfxId;
  impact: ImpactKind;
}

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
  energyGainAttacker?: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitsRemaining: number;
  hitIntervalFrames: number;
  hold?: ContactHold;
  volleyIndex?: number;
  colorPrimary: string;
  colorSecondary: string;
  launches?: boolean;
  knockdown?: boolean;
  guardBreak?: boolean;
  piercing?: boolean;
  anchoredToOwner?: boolean;
  returnFrame?: number;
  sfx?: SfxId;
  impactSfx?: SfxId;
  impact?: ImpactKind;
}

export type ImpactKind =
  | 'edgeSpark'
  | 'bladeCut'
  | 'palmSpark'
  | 'kiBurst'
  | 'comet'
  | 'lightBurst'
  | 'tide'
  | 'ember'
  | 'infinity'
  | 'refraction'
  | 'moonBurst'
  | 'moonFracture'
  | 'windCut'
  | 'crossRift'
  | 'spiralBurst'
  | 'spiralKick'
  | 'windVortex'
  | 'royalCut'
  | 'skyRift'
  | 'sageCrash'
  | 'tailStorm';

export type VfxKind =
  | ImpactKind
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

export type VfxSpawnSpec = {
  frame: number;
  kind: 'dashAfterimage';
  duration: number;
} | {
  frame: number;
  kind: Exclude<VfxKind, 'dashAfterimage'>;
  offsetX: number;
  offsetY: number;
  color: string;
  secondaryColor?: string;
  duration: number;
  scale?: number;
};

export interface VelocityEvent {
  frame: number;
  vx?: number;
  vy?: number;
  relativeFacing?: boolean;
}

export interface SoundCue {
  frame: number;
  sfx: SfxId;
  charge?: boolean;
}

export interface MoveDef {
  id: MoveId;
  displayName: string;
  animation: FighterAnimKey;
  track?: PoseTrack;
  totalFrames: number;
  airOnly?: boolean;
  groundOnly?: boolean;
  energyCost: number;
  requiresFullEnergy?: boolean;
  ultimate?: 'blinkBlast' | 'skyCore' | 'meteorRush' | 'spiralThrow' | 'technique'
    | 'tensa' | 'royalGetsuga' | 'sageRain' | 'beastVolley';
  aiRange?: number;
  /** Aim at the opponent's original ground position, up to this range. */
  targetRange?: number;
  /** Halt forward travel this far before the marked point, including while airborne. */
  approachGap?: number;
  echoRange?: number;
  superFreezeFrames?: number;
  superTheme?: FighterTheme;
  superBannerText?: string;
  showSkillBanner?: boolean;
  invulnStart?: number;
  invulnEnd?: number;
  superArmor?: boolean;
  cancelStart?: number;
  cancelEnd?: number;
  nextComboMove?: MoveId;
  launcherCancelFrame?: number;
  followFrame?: number;
  crossOnHitFrame?: number;
  guardRecoil?: { frame: number; speed: number };
  velocityEvents?: VelocityEvent[];
  hitboxes: HitboxSpec[];
  projectiles?: ProjectileSpawnSpec[];
  vfxEvents?: VfxSpawnSpec[];
  sfxEvents?: SoundCue[];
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

export interface FighterForm {
  moves: Record<Exclude<MoveId, 'burst'>, MoveDef>;
  moveListSummary: Record<Exclude<GuideMoveId, 'burst'>, string>;
  stances?: Stances;
  footwork?: Footwork;
}

export interface FighterConfig extends FighterForm {
  id: string;
  /** A held string and a manually played route, both using real moves in either form. */
  trial?: {
    combo: readonly ['light1', 'light2', ...LightId[], 'light5'];
    signature: readonly ['light1', 'light2', SignatureStep, ...SignatureStep[]];
  };
  name: string;
  title: string;
  archetype: string;
  description: string;
  theme: FighterTheme;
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
  moveListSummary: Record<GuideMoveId, string>;
  awakened: FighterForm;
  burstEffect?: VfxKind;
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
  assistDelay: number;
  state: FighterStateKind;
  stateFrame: number;
  anim: FighterAnimKey;
  currentMove: MoveDef | null;
  moveAwakened: boolean;
  target?: { x: number; y: number };
  comboResume?: MoveId;
  waveFollow?: WaveFollow;
  moveSerial: number;
  moveHitIds: Set<string>;
  moveConnected: boolean;
  assistLinkFrames: number;
  motion: { facing: Facing; downHeld: boolean; downFrames: number; readyFrames: number };
  stunFrames: number;
  invulnFrames: number;
  dashCooldown: number;
  burstFrames: number;
  comboCount: number;
  comboTimer: number;
  comboDamage: number;
  comboMoves: Set<MoveId> | null;
  aiBrainCooldown: number;
}

export interface ProjectileEntity {
  id: number;
  ownerSlot: PlayerSlot;
  /** Owner's attack serial, or null for an independent assist. */
  sourceMove: number | null;
  burstActive: boolean;
  returnFrame?: number;
  kind: ProjectileKind;
  impactSfx?: SfxId;
  impact?: ImpactKind;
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
  energyGainAttacker: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitsRemaining: number;
  hitIntervalFrames: number;
  hitCooldown: number;
  hold?: ContactHold;
  holding?: boolean;
  volley?: VolleyArc;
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
  impact?: {
    ownerSlot: PlayerSlot;
    stop: number;
    strikeAngle?: number;
    high?: boolean;
    guardBroken?: boolean;
    projectile?: ProjectileKind;
    projectileBox?: Readonly<Rect>;
    rising: boolean;
  };
  fighterSlot?: PlayerSlot;
  anim?: FighterAnimKey;
  animFrame?: number;
  move?: MoveDef;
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
  theme: FighterTheme;
  framesLeft: number;
  maxFrames: number;
}

export type RoundPhase = 'intro' | 'fighting' | 'ko_slowmo' | 'round_end' | 'match_over';

export type CombatEvent = {
  sfx?: SfxId;
  charge?: boolean;
  pan?: number;
  slot?: PlayerSlot;
  fighterId?: string;
  roundNumber?: number;
  winnerSlot?: PlayerSlot | null;
} & (
  | { type: 'sfx' | 'cancelCharge' | 'round_start' | 'fight' | 'ko' | 'match_end' }
  | { type: 'release'; slot: PlayerSlot; kind: ProjectileKind }
  | { type: 'contact'; slot: PlayerSlot; outcome: 'hit' | 'block' | 'break'; damage: number; hitstop: number }
);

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
