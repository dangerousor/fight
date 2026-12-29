import type { SoundBank } from '../../engine/sound';
import type { SpriteBank } from '../../engine/spriteSheet';
import type {
  FighterAnimKey, FighterConfig, FighterPalette, FighterPose, FighterRuntime, MoveDef, ProjectileEntity,
  ProjectileKind, VfxEntity, VfxKind,
} from '../../engine/types';
import type { FighterInk, Pose } from '../pixelPainter';

type Ink = CanvasRenderingContext2D;
export type ShotPainter = (c: Ink, shot: ProjectileEntity, frame: number, still: boolean) => void;

export interface PixelStyle {
  kind: 'clips';
  armor?: boolean;
  acrobatic?: boolean;
  coveredFace?: boolean;
  gearOnBurstOnly?: boolean;
  superFrames?: Partial<Record<NonNullable<MoveDef['ultimate']>, (frame: number) => number>>;
  pose(p: Pose, anim: FighterAnimKey, frame: number, awake: boolean): void;
  head(g: FighterInk, x: number, y: number, p: FighterPalette, awake: boolean): void;
  back?(g: FighterInk, pose: Pose, p: FighterPalette, awake: boolean, wave: number): void;
  scarf?(g: FighterInk, pose: Pose, p: FighterPalette, wave: number): void;
  equipment(g: FighterInk, pose: Pose, p: FighterPalette, awake: boolean, anim: FighterAnimKey, frame: number): void;
}

interface PoseStyle {
  kind: 'poses';
  paint(pose: FighterPose, p: FighterPalette, awake: boolean, echo: boolean): HTMLCanvasElement;
  borrowsOutfit(pose: FighterPose): boolean;
}

export type Portrait = 'sprite' | {
  tile: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
  motif: 'slash' | 'flare';
  borrowsOutfit: boolean;
};

export interface FighterArt {
  model: PixelStyle | PoseStyle;
  awakenedPreview?: { x: number; scale: number };
  portrait?(f: FighterRuntime): Portrait;
  bounds?(f: FighterRuntime): { left: number; right: number; top: number };
  aura(c: Ink, f: FighterRuntime, clock: number, still: boolean): void;
  action(c: Ink, f: FighterRuntime, opponent: FighterRuntime, still: boolean, sprites: SpriteBank, bare?: boolean): void;
  overlay?(c: Ink, f: FighterRuntime, still: boolean): void;
  shots?: Partial<Record<ProjectileKind, ShotPainter>>;
  impacts?: Partial<Record<VfxKind, (c: Ink, effect: VfxEntity, t: number, still: boolean) => void>>;
  stageShots?: readonly ProjectileKind[];
  stageImpacts?: readonly VfxKind[];
}

export interface FighterModule {
  config: FighterConfig;
  createLegacy(): FighterConfig;
  art: FighterArt;
  sounds?: SoundBank;
}

export function bodyBounds(f: FighterRuntime, margin = 36, headroom = 62) {
  return { left: f.x - margin, right: f.x + margin, top: f.y - headroom };
}
