import {
  renderAssistFrameCanvas,
  renderFighterFrameCanvas,
  type AssistVisualStyle,
} from '../content/pixelPainter';
import type { AssistConfig, FighterAnimKey, FighterConfig, MoveDef } from './types';
import { fighterForm, fighterPalette } from './forms';
import { BLINK_FRAME, CORE_RELEASE, GRAB_END, METEOR_FINISH, METEOR_START, THROW_IMPACT } from './finishers';

export interface SpriteAnimation {
  frames: HTMLCanvasElement[];
  frameTicks: number;
  loop: boolean;
}

export type FighterSpriteSet = Record<FighterAnimKey, SpriteAnimation>;

const ANIM_SPECS: Record<FighterAnimKey, { count: number; ticks: number; loop: boolean }> = {
  idle: { count: 6, ticks: 8, loop: true },
  run: { count: 4, ticks: 5, loop: true },
  jump: { count: 2, ticks: 8, loop: false },
  fall: { count: 2, ticks: 8, loop: true },
  block: { count: 2, ticks: 8, loop: true },
  hurt: { count: 2, ticks: 7, loop: false },
  knockdown: { count: 2, ticks: 10, loop: false },
  dash: { count: 2, ticks: 4, loop: true },
  light1: { count: 3, ticks: 4, loop: false },
  light2: { count: 3, ticks: 4, loop: false },
  light3: { count: 3, ticks: 5, loop: false },
  light4: { count: 3, ticks: 4, loop: false },
  light5: { count: 3, ticks: 5, loop: false },
  drive: { count: 4, ticks: 4, loop: false },
  cross: { count: 3, ticks: 5, loop: false },
  upAttack: { count: 3, ticks: 5, loop: false },
  downAttack: { count: 3, ticks: 5, loop: false },
  airAttack: { count: 3, ticks: 5, loop: false },
  airFollow: { count: 3, ticks: 4, loop: false },
  airSpike: { count: 3, ticks: 4, loop: false },
  waveRise: { count: 3, ticks: 4, loop: false },
  waveSkim: { count: 3, ticks: 5, loop: false },
  special: { count: 3, ticks: 5, loop: false },
  advance: { count: 4, ticks: 4, loop: false },
  retreat: { count: 5, ticks: 5, loop: false },
  command: { count: 6, ticks: 4, loop: false },
  superUp: { count: 9, ticks: 4, loop: false },
  superDown: { count: 7, ticks: 6, loop: false },
  barrage: { count: 4, ticks: 2, loop: true },
  charge: { count: 3, ticks: 4, loop: true },
  beam: { count: 3, ticks: 4, loop: true },
  burst: { count: 3, ticks: 4, loop: true },
  victory: { count: 3, ticks: 10, loop: true },
};

function superFrame(move: MoveDef, frame: number, count: number): number {
  switch (move.ultimate) {
    case 'technique': {
      const release = Math.min(move.hitboxes[0]?.startFrame ?? move.totalFrames, move.projectiles?.[0]?.frame ?? move.totalFrames);
      if (frame < release) return frame < release / 2 ? 0 : 1;
      return Math.min(count - 1, 2 + Math.floor((frame - release) * (count - 2) / (move.totalFrames - release)));
    }
    case 'blinkBlast':
      if (frame < BLINK_FRAME) return Math.floor(frame / 4);
      if (frame < 16) return 3;
      if (frame < 33) return 4 + Math.floor(frame / 3) % 3;
      return frame < 40 ? 7 : 8;
    case 'skyCore':
      if (frame < CORE_RELEASE) return Math.min(2, Math.floor(frame / 5));
      return Math.min(6, 3 + Math.floor((frame - CORE_RELEASE) / 5));
    case 'meteorRush':
      if (frame < METEOR_START) return frame < 4 ? 0 : 1;
      if (frame < METEOR_FINISH - 6) return 2 + Math.floor(frame / 2) % 4;
      return frame < METEOR_FINISH ? 6 : frame < METEOR_FINISH + 9 ? 7 : 8;
    case 'spiralThrow':
      if (frame <= GRAB_END) return frame < 4 ? 0 : 1;
      if (frame < THROW_IMPACT) return frame < 23 ? 2 : 3;
      return Math.min(6, 4 + Math.floor((frame - THROW_IMPACT) / 6));
    default:
      throw new Error(`Missing ultimate animation for ${move.displayName}`);
  }
}

/**
 * Manages procedural sprite-sheet caching and optional external PNG overrides.
 * Swapping in custom PNG sprite sheets later only requires setting `externalSpriteUrl`
 * on a FighterConfig — no combat or renderer code changes needed.
 */
export class SpriteBank {
  private fighterCache = new Map<string, FighterSpriteSet>();
  private assistCache = new Map<string, { idle: HTMLCanvasElement; action: HTMLCanvasElement }>();
  private externalImages = new Map<string, HTMLImageElement>();

  private getStyleForAssist(config: AssistConfig): AssistVisualStyle {
    return config.theme === 'wind' ? 'ninja' : 'guardian';
  }

  preloadExternal(config: FighterConfig): void {
    if (!config.externalSpriteUrl || typeof Image === 'undefined') return;
    if (this.externalImages.has(config.id)) return;
    const img = new Image();
    img.src = config.externalSpriteUrl;
    img.onload = () => {
      this.externalImages.set(config.id, img);
    };
  }

  getFighterSet(config: FighterConfig, useAltPalette: boolean, isBurst: boolean): FighterSpriteSet {
    const key = `${config.id}:${useAltPalette ? 'alt' : 'base'}:${isBurst ? 'burst' : 'norm'}`;
    const existing = this.fighterCache.get(key);
    if (existing) return existing;

    const pal = fighterPalette(config, useAltPalette, isBurst);
    const set = {} as FighterSpriteSet;

    for (const animKey of Object.keys(ANIM_SPECS) as FighterAnimKey[]) {
      const spec = ANIM_SPECS[animKey];
      let frames: HTMLCanvasElement[] | undefined;
      set[animKey] = {
        // Opening selection or triggering burst shouldn't rasterize every attack.
        get frames() {
          return frames ??= Array.from({ length: spec.count }, (_, i) =>
            renderFighterFrameCanvas(config.theme, pal, animKey, i, isBurst));
        },
        frameTicks: spec.ticks,
        loop: spec.loop,
      };
    }

    this.fighterCache.set(key, set);
    return set;
  }

  getFighterFrame(
    config: FighterConfig,
    anim: FighterAnimKey,
    stateFrame: number,
    useAltPalette: boolean,
    isBurst: boolean
  ): HTMLCanvasElement {
    const set = this.getFighterSet(config, useAltPalette, isBurst);
    const clip = set[anim] ?? set.idle;
    const moves = fighterForm(config, isBurst).moves;
    if (anim === 'superUp' || anim === 'superDown') return clip.frames[superFrame(moves[anim], stateFrame, clip.frames.length)];
    if (anim === 'light1' || anim === 'light2' || anim === 'light3' || anim === 'light4' || anim === 'light5' ||
        anim === 'upAttack' || anim === 'downAttack' || anim === 'airAttack' || anim === 'airFollow' || anim === 'airSpike') {
      const hit = moves[anim].hitboxes[0];
      return clip.frames[stateFrame < hit.startFrame ? 0 : stateFrame <= hit.endFrame ? 1 : 2];
    }
    const rawIdx = Math.floor(stateFrame / clip.frameTicks);
    const idx = clip.loop ? rawIdx % clip.frames.length : Math.min(clip.frames.length - 1, rawIdx);
    return clip.frames[idx];
  }

  getAssistFrame(config: AssistConfig, active: boolean): HTMLCanvasElement {
    let entry = this.assistCache.get(config.id);
    if (!entry) {
      const style = this.getStyleForAssist(config);
      entry = {
        idle: renderAssistFrameCanvas(style, config.colorPrimary, config.colorSecondary, false),
        action: renderAssistFrameCanvas(style, config.colorPrimary, config.colorSecondary, true),
      };
      this.assistCache.set(config.id, entry);
    }
    return active ? entry.action : entry.idle;
  }
}
