import type { FighterConfig } from '../../engine/types';
import { XINGKAI_CONFIG } from './xingkai';
import { YANWU_CONFIG } from './yanwu';

/**
 * Character registry — add any new original fighter config here to automatically
 * expose them in Character Select and Match simulation.
 */
export const FIGHTER_ROSTER: FighterConfig[] = [YANWU_CONFIG, XINGKAI_CONFIG];

export function getFighterById(id: string): FighterConfig {
  return FIGHTER_ROSTER.find((f) => f.id === id) ?? YANWU_CONFIG;
}
