import type { FighterConfig } from '../../engine/types';
import { MINGLV_CONFIG } from './minglv';
import { SIHENG_CONFIG } from './siheng';
import { XINGKAI_CONFIG } from './xingkai';
import { YANWU_CONFIG } from './yanwu';
import { YAOLEI_CONFIG } from './yaolei';
import { ZHEFENG_CONFIG } from './zhefeng';
import { ZHIYUAN_CONFIG } from './zhiyuan';

/**
 * Character registry — add any new original fighter config here to automatically
 * expose them in Character Select and Match simulation.
 */
export const FIGHTER_ROSTER: FighterConfig[] = [
  YANWU_CONFIG, XINGKAI_CONFIG, YAOLEI_CONFIG, ZHEFENG_CONFIG, ZHIYUAN_CONFIG, MINGLV_CONFIG, SIHENG_CONFIG,
];

export function getFighterById(id: string): FighterConfig {
  return FIGHTER_ROSTER.find((f) => f.id === id) ?? YANWU_CONFIG;
}
