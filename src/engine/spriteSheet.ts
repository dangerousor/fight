import {
  renderAssistFrameCanvas,
  renderFighterFrameCanvas,
  type AssistVisualStyle,
  type FighterVisualStyle,
} from '../content/pixelPainter';
import type { AssistConfig, FighterAnimKey, FighterConfig, FighterPalette } from './types';

export interface SpriteAnimation {
  frames: HTMLCanvasElement[];
  frameTicks: number;
  loop: boolean;
}

export type FighterSpriteSet = Record<FighterAnimKey, SpriteAnimation>;

const ANIM_SPECS: Record<FighterAnimKey, { count: number; ticks: number; loop: boolean }> = {
  idle: { count: 4, ticks: 9, loop: true },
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
  upAttack: { count: 3, ticks: 5, loop: false },
  downAttack: { count: 3, ticks: 5, loop: false },
  airAttack: { count: 2, ticks: 5, loop: false },
  special: { count: 3, ticks: 5, loop: false },
  barrage: { count: 4, ticks: 2, loop: true },
  charge: { count: 3, ticks: 4, loop: true },
  beam: { count: 3, ticks: 4, loop: true },
  burst: { count: 3, ticks: 4, loop: true },
  victory: { count: 3, ticks: 10, loop: true },
};

/**
 * Manages procedural sprite-sheet caching and optional external PNG overrides.
 * Swapping in custom PNG sprite sheets later only requires setting `externalSpriteUrl`
 * on a FighterConfig — no combat or renderer code changes needed.
 */
export class SpriteBank {
  private fighterCache = new Map<string, FighterSpriteSet>();
  private assistCache = new Map<string, { idle: HTMLCanvasElement; action: HTMLCanvasElement }>();
  private externalImages = new Map<string, HTMLImageElement>();

  private getStyleForFighter(config: FighterConfig): FighterVisualStyle {
    return config.theme === 'flame' ? 'martial' : 'armor';
  }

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

    const pal: FighterPalette = isBurst
      ? config.burstPalette
      : useAltPalette
        ? config.paletteP2
        : config.paletteP1;
    const style = this.getStyleForFighter(config);
    const set = {} as FighterSpriteSet;

    for (const animKey of Object.keys(ANIM_SPECS) as FighterAnimKey[]) {
      const spec = ANIM_SPECS[animKey];
      const frames: HTMLCanvasElement[] = [];
      for (let i = 0; i < spec.count; i++) {
        frames.push(renderFighterFrameCanvas(style, pal, animKey, i, isBurst));
      }
      set[animKey] = {
        frames,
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
