import type { SoundBank } from '../../engine/sound';
import type { FighterConfig, ImpactKind, ProjectileKind, SfxId } from '../../engine/types';
import { commonSounds } from '../sounds';
import type { FighterArt, FighterModule } from './module';
import { MINGLV } from './minglv';
import { SIHENG } from './siheng';
import { XINGKAI } from './xingkai';
import { YANWU } from './yanwu';
import { YAOLEI } from './yaolei';
import { ZHEFENG } from './zhefeng';
import { ZHIYUAN } from './zhiyuan';

const fighters: FighterModule[] = [YANWU, XINGKAI, YAOLEI, ZHEFENG, ZHIYUAN, MINGLV, SIHENG];
const byId = new Map<string, FighterModule>();
export const sounds: SoundBank = { ...commonSounds };
const sharedShots: readonly ProjectileKind[] = ['orb', 'starOrb', 'beam', 'groundWave', 'windBlade', 'shockwave'];

function validate({ config, art, sounds: cues }: FighterModule): void {
  for (const form of [config, config.awakened]) {
    const label = `${config.name} · ${form === config ? '常态' : '觉醒'}`;
    const tracked = art.model.kind === 'poses';
    if (tracked !== !!form.stances || (form.stances && Object.values(form.stances).some((seq) => !seq.length))) {
      throw new Error(`${label}：站姿表与造型不匹配`);
    }
    if (config.trial && !form.stances?.knockdown[2]) throw new Error(`${label}：需有击飞、下落、着地姿势`);
    for (const [id, move] of Object.entries(form.moves)) {
      const name = `${label} · ${move.displayName}`;
      if (id !== move.id || !Number.isInteger(move.totalFrames) || move.totalFrames <= 0) throw new Error(`${name}：招式 ID 或总帧数无效`);
      if (tracked !== !!move.track || (move.track && move.track[0]?.[0] !== 1)) throw new Error(`${name}：动作表不完整`);
      if (art.model.kind === 'clips' && move.ultimate && move.ultimate !== 'technique' && !art.model.superFrames?.[move.ultimate]) {
        throw new Error(`${name}：缺少必杀动画`);
      }
      const checkCue = (sfx?: SfxId, impact?: ImpactKind) => {
        if (sfx && !commonSounds[sfx] && !cues?.[sfx]) throw new Error(`${name}：缺少音效 ${sfx}`);
        if (impact && impact !== 'edgeSpark' && impact !== 'palmSpark' && !art.impacts?.[impact]) {
          throw new Error(`${name}：缺少命中特效 ${impact}`);
        }
      };
      const valid = (frame: number) => Number.isInteger(frame) && frame >= 1 && frame < move.totalFrames;
      for (const events of [move.sfxEvents, move.vfxEvents, move.velocityEvents, move.projectiles]) {
        for (const { frame } of events ?? []) {
          if (!valid(frame)) throw new Error(`${name}：事件帧 ${frame} 越界`);
        }
      }
      for (const event of move.sfxEvents ?? []) checkCue(event.sfx);
      const ids = new Set<string>();
      for (const hit of move.hitboxes) {
        if (ids.has(hit.id) || !valid(hit.startFrame) || !valid(hit.endFrame) || hit.endFrame < hit.startFrame) {
          throw new Error(`${name}：判定 ${hit.id} 重复或越界`);
        }
        ids.add(hit.id);
        checkCue(hit.sfx, hit.impact);
      }
      for (const shot of move.projectiles ?? []) {
        if (!sharedShots.includes(shot.kind) && !art.shots?.[shot.kind]) throw new Error(`${name}：缺少弹体画法 ${shot.kind}`);
        checkCue(shot.sfx);
        checkCue(shot.impactSfx, shot.impact);
        if (shot.hold) checkCue(shot.hold.sfx, shot.hold.impact);
      }
    }
  }
}

for (const fighter of fighters) {
  const { config, sounds: cues } = fighter;
  if (byId.has(config.id)) throw new Error(`重复主战：${config.id}`);
  if (!config.trial) throw new Error(`${config.name}：缺少基础和招牌连段`);
  validate(fighter);
  byId.set(config.id, fighter);
  if (!cues) continue;
  for (const key of Object.keys(cues) as SfxId[]) {
    if (sounds[key]) throw new Error(`${config.name}：重复音效 ${key}`);
    sounds[key] = cues[key];
  }
}

export const FIGHTER_ROSTER = fighters.map(({ config }) => config);

export function createDuelRosters() {
  const legacy = fighters.map((fighter) => {
    const config = fighter.createLegacy();
    if (config.trial || config.id !== fighter.config.id) throw new Error(`${fighter.config.name}：旧版名册配置不符`);
    validate({ ...fighter, config });
    return config;
  });
  return { current: FIGHTER_ROSTER, legacy };
}

function lookup(id: string): FighterModule {
  const fighter = byId.get(id);
  if (!fighter) throw new Error(`未注册主战：${id}`);
  return fighter;
}

export function getFighterById(id: string, roster: readonly FighterConfig[] = FIGHTER_ROSTER): FighterConfig {
  if (roster === FIGHTER_ROSTER) return lookup(id).config;
  const config = roster.find(f => f.id === id);
  if (!config) throw new Error(`当前名册没有主战：${id}`);
  return config;
}

export function fighterArt(config: FighterConfig): FighterArt {
  return lookup(config.id).art;
}
