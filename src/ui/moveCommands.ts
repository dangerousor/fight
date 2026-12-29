import { moveInput, type controlKeys } from '../engine/input';
import type { FighterConfig, GuideMoveId } from '../engine/types';

export function signatureCommand(k: ReturnType<typeof controlKeys>, trial: NonNullable<FighterConfig['trial']>): string {
  return trial.signature.map((id) => {
    const input = moveInput(id, 'right');
    const direction = input.up ? k.up : input.down ? k.down : input.left ? '后' : input.right ? '前' : '';
    const key = input.jump ? k.jump : input.special ? k.special : k.attack;
    return direction ? `${direction}+${key}` : key;
  }).join(' › ');
}

export function moveCommands(k: ReturnType<typeof controlKeys>, count: number): [GuideMoveId, string][] {
  return [
    ['light1', `${k.attack} × ${count}`],
    ['drive', `连段 前+${k.attack}`],
    ['cross', `连段 后+${k.attack}`],
    ['upAttack', `${k.up}+${k.attack}`],
    ['downAttack', `${k.down}+${k.attack}`],
    ['airAttack', `空中 ${k.attack}`],
    ['airFollow', `空中 ${k.attack} × 2`],
    ['airSpike', `空连 ${k.down}+${k.attack}`],
    ['specialNeutral', k.special],
    ['waveRise', `${k.special} › ${k.up}+${k.special}`],
    ['waveSkim', `${k.special} › ${k.down}+${k.special}`],
    ['waveRush', `${k.special} › 前+${k.special}`],
    ['waveRetreat', `${k.special} › 后+${k.special}`],
    ['specialForward', `前+${k.special}`],
    ['specialBack', `后+${k.special}`],
    ['specialUp', `${k.up}+${k.special}`],
    ['specialDown', `${k.down}+${k.special}`],
    ['specialMotion', `${k.down} › 前+${k.special}`],
    ['airSpecial', `空中 ${k.special}`],
    ['super1', k.superBtn],
    ['superUp', `${k.up}+${k.superBtn}`],
    ['superDown', `${k.down}+${k.superBtn}`],
    ['burst', `${k.attack}+${k.jump}`],
  ];
}
