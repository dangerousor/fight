import { LIGHT_CHAIN, MAX_ENERGY, type FighterConfig, type FighterForm, type FighterRuntime, type LightId, type MoveDef, type MoveId } from './types';

export function lightChain(config: FighterConfig): readonly LightId[] {
  return config.trial?.combo ?? LIGHT_CHAIN;
}

export function fighterForm(config: FighterConfig, awakened: boolean): FighterForm {
  return awakened ? config.awakened : config;
}

export function nextMove(fighter: FighterRuntime, id: MoveId): MoveDef {
  if (id === 'burst') return fighter.config.moves.burst;
  return fighterForm(fighter.config, fighter.burstFrames > 0).moves[id];
}

// A committed attack or dash keeps its starting form through expiry.
export function awakenedPose(fighter: FighterRuntime): boolean {
  return fighter.currentMove || fighter.state === 'dash' ? fighter.moveAwakened : fighter.burstFrames > 0;
}

export function requiredEnergy(move: MoveDef): number {
  return move.requiresFullEnergy ? MAX_ENERGY : move.energyCost;
}

export function followFrame(move: MoveDef): number | undefined {
  if (move.id !== 'specialNeutral') return undefined;
  if (move.followFrame !== undefined) return move.followFrame;
  if (move.projectiles?.length) return Math.max(...move.projectiles.map((shot) => shot.frame));
}

export function fighterPalette(config: FighterConfig, alternate: boolean, awakened: boolean) {
  if (!awakened) return alternate ? config.paletteP2 : config.paletteP1;
  if (!alternate) return config.burstPalette;
  const { outfitPrimary, outfitShadow, accent } = config.paletteP2;
  return { ...config.burstPalette, outfitPrimary, outfitShadow, accent };
}
