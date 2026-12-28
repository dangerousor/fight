import {
  renderAssistFrameCanvas,
  renderFighterFrameCanvas,
  type AssistVisualStyle,
} from '../content/pixelPainter';
import { fighterArt } from '../content/fighters';
import duelPortraits from '../content/duelPortraits.png';
import type { AssistConfig, FighterAnimKey, FighterConfig, FighterPose, MoveDef, Stances } from './types';
import { fighterForm, fighterPalette } from './forms';
import { poseIndex } from './poses';

export interface SpriteAnimation {
  frames: HTMLCanvasElement[];
  frameTicks: number;
  loop: boolean;
}

export type FighterSpriteSet = Record<FighterAnimKey, SpriteAnimation>;

const ANIM_SPECS: Record<FighterAnimKey, { count: number; ticks: number; loop: boolean }> = {
  idle: { count: 6, ticks: 8, loop: true },
  run: { count: 4, ticks: 5, loop: true },
  plant: { count: 1, ticks: 4, loop: false },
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

function superFrame(config: FighterConfig, move: MoveDef, frame: number, count: number): number {
  const { model } = fighterArt(config);
  if (model.kind === 'clips' && move.ultimate) {
    const custom = model.superFrames?.[move.ultimate];
    if (custom) return custom(frame);
  }
  if (move.ultimate !== 'technique') throw new Error(`${config.name}：缺少必杀动画 ${move.displayName}`);
  const release = Math.min(move.hitboxes[0]?.startFrame ?? move.totalFrames, move.projectiles?.[0]?.frame ?? move.totalFrames);
  if (frame < release) return frame < release / 2 ? 0 : 1;
  return Math.min(count - 1, 2 + Math.floor((frame - release) * (count - 2) / (move.totalFrames - release)));
}

export class SpriteBank {
  readonly duelPortraits = typeof Image === 'undefined' ? undefined : new Image();
  private fighterCache = new Map<string, FighterSpriteSet>();
  private poseCache = new WeakMap<FighterPose, Map<string, HTMLCanvasElement>>();
  private assistCache = new Map<string, { idle: HTMLCanvasElement; action: HTMLCanvasElement }>();

  constructor() {
    if (this.duelPortraits) {
      this.duelPortraits.onerror = () => console.error('角色特写图集加载失败');
      this.duelPortraits.src = duelPortraits;
    }
  }

  private getStyleForAssist(config: AssistConfig): AssistVisualStyle {
    return config.theme === 'wind' ? 'ninja' : 'guardian';
  }

  private getFighterSet(config: FighterConfig, useAltPalette: boolean, isBurst: boolean): FighterSpriteSet {
    const key = `${config.id}:${useAltPalette ? 'alt' : 'base'}:${isBurst ? 'burst' : 'norm'}`;
    const existing = this.fighterCache.get(key);
    if (existing) return existing;

    const { model } = fighterArt(config);
    if (model.kind !== 'clips') throw new Error(`${config.name}：缺少站姿表`);
    const pal = fighterPalette(config, useAltPalette, isBurst);
    const set = {} as FighterSpriteSet;

    for (const animKey of Object.keys(ANIM_SPECS) as FighterAnimKey[]) {
      const spec = ANIM_SPECS[animKey];
      let frames: HTMLCanvasElement[] | undefined;
      set[animKey] = {
        // Opening selection or triggering burst shouldn't rasterize every attack.
        get frames() {
          return frames ??= Array.from({ length: spec.count }, (_, i) =>
            renderFighterFrameCanvas(model, pal, animKey, i, isBurst));
        },
        frameTicks: spec.ticks,
        loop: spec.loop,
      };
    }

    this.fighterCache.set(key, set);
    return set;
  }

  getPoseFrame(config: FighterConfig, pose: FighterPose, alternate: boolean, awake: boolean, echo = false): HTMLCanvasElement {
    // A finisher borrows the outfit, never the awakened moves or damage multiplier.
    const { model } = fighterArt(config);
    if (model.kind !== 'poses') throw new Error(`${config.name}：未定义姿势画法`);
    awake = awake || model.borrowsOutfit(pose);
    const key = `${config.id}:${alternate}:${awake}:${echo}`;
    let variants = this.poseCache.get(pose);
    if (!variants) {
      variants = new Map();
      this.poseCache.set(pose, variants);
    }
    const cached = variants.get(key);
    if (cached) return cached;
    const p = fighterPalette(config, alternate, awake);
    const sprite = model.paint(pose, p, awake, echo);
    variants.set(key, sprite);
    return sprite;
  }

  getFighterFrame(
    config: FighterConfig,
    anim: FighterAnimKey,
    stateFrame: number,
    useAltPalette: boolean,
    isBurst: boolean,
    move?: MoveDef | null
  ): HTMLCanvasElement {
    const form = fighterForm(config, isBurst);
    if (form.stances) {
      if (move) {
        if (!move.track) throw new Error(`${config.name}: missing action ${move.id}`);
        const pose = move.track[poseIndex(move.track, stateFrame)][1];
        return this.getPoseFrame(config, pose, useAltPalette, isBurst && (move.id !== 'burst' || stateFrame >= 4));
      }
      const footwork = form.footwork;
      if (anim === 'plant' && footwork) return this.getPoseFrame(config, footwork.plant, useAltPalette, isBurst);
      if (!(anim in form.stances)) throw new Error(`${config.name}: missing stance ${anim}`);
      const frames = form.stances[anim as keyof Stances];
      const { ticks, loop } = ANIM_SPECS[anim];
      const stride = footwork && (anim === 'dash' || anim === 'run');
      const elapsed = stride ? Math.max(0, stateFrame - 1) : stateFrame;
      const duration = anim === 'hurt' && config.trial ? 3 : anim === 'run' && footwork ? footwork.runTicks :
        anim === 'dash' && footwork ? footwork.dash.length / frames.length : ticks;
      const index = Math.floor(elapsed / duration);
      const repeat = loop && !(footwork && (anim === 'dash' || anim === 'fall'));
      const pose = frames[repeat ? index % frames.length : Math.min(index, frames.length - 1)];
      return this.getPoseFrame(config, pose, useAltPalette, isBurst);
    }
    const set = this.getFighterSet(config, useAltPalette, isBurst);
    const clip = set[anim];
    const moves = form.moves;
    if (anim === 'superUp' || anim === 'superDown') {
      return clip.frames[superFrame(config, move ?? moves[anim], stateFrame, clip.frames.length)];
    }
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
