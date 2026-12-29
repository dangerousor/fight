import { createMatchState, stepMatch } from './combat';
import { fighterForm, followFrame, lightChain, signatureFollow } from './forms';
import { createEmptyInput, moveInput } from './input';
import { frameFighters } from './renderer';
import { HISTORY_FRAMES, PracticeTape } from './replay';
import {
  BURST_FRAMES, type FighterConfig, type InputSnapshot, type MatchState, type MoveDef, type MoveId,
} from './types';

export class DemonstrationError extends Error {}

const attack = moveInput('light1', 'right');
const special = moveInput('specialNeutral', 'right');
const jump = moveInput('jump', 'right');

function spacing(move: MoveDef): number {
  if (move.targetRange) return Math.min(250, move.targetRange);
  if (move.echoRange) return Math.min(130, move.echoRange);
  if (move.aiRange) return Math.min(250, Math.round(move.aiRange * 0.6));
  const shot = move.projectiles?.[0];
  if (!shot || move.hitboxes.length) return 34;
  if (shot.kind === 'beam') return Math.min(120, shot.offsetX + shot.width / 2);
  if (!shot.vx || Math.abs(shot.vy) > Math.abs(shot.vx) || move.id === 'specialBack') return Math.max(34, shot.offsetX);
  if (move.airOnly && shot.vy > 0) return 72;
  return 120;
}

export function demonstrate(live: MatchState, config: FighterConfig, awake: boolean, id: MoveId | 'signature') {
  if (id === 'burst' && awake) throw new DemonstrationError('觉醒中不能重复爆气，请切换到常态。');
  const opening = id === 'signature' ? 'light1' : id;
  const move = opening === 'burst' ? config.moves.burst : fighterForm(config, awake).moves[opening];
  const state = createMatchState({
    mode: 'training', aiDifficulty: live.aiDifficulty,
    p1Config: config, p2Config: live.fighters[1].config,
    p1Assist: live.fighters[0].assistConfig, p2Assist: live.fighters[1].assistConfig,
  });
  const [actor, target] = state.fighters;
  actor.burstFrames = awake ? BURST_FRAMES : 0;
  if (id === 'signature') actor.energy = 0;
  target.x = actor.x + spacing(move);
  const tape = new PracticeTape();
  let camera = frameFighters(state.fighters);
  const failed = (reason: string) => new DemonstrationError(`${config.name} · ${move.displayName}：${reason}`);

  function tick(input: Partial<InputSnapshot> = {}) {
    if (tape.last >= HISTORY_FRAMES) throw failed('演示超出可回看范围。');
    const inputs: [InputSnapshot, InputSnapshot] = [{ ...createEmptyInput(), ...input }, createEmptyInput()];
    const events = stepMatch(state, inputs);
    camera = frameFighters(state.fighters, camera);
    tape.record(state, inputs, events, camera);
  }

  function confirm(input: Partial<InputSnapshot>) {
    tick(input);
    while (actor.currentMove && (state.hitstopFrames || !actor.moveConnected ||
      actor.stateFrame < (actor.currentMove.cancelStart ?? 1))) tick();
    if (!actor.currentMove) throw failed('前置攻击未命中或错过接招窗口。');
  }

  const priorLights = id === 'drive' || id === 'cross' ? 2 : lightChain(config).findIndex((light) => light === id);
  for (let i = 0; i < priorLights; i++) confirm(attack);
  if (id === 'airAttack' || id === 'airFollow' || id === 'airSpike') {
    confirm({ ...attack, up: true });
    tick(jump);
    if (id !== 'airAttack') confirm(attack);
    if (id === 'airSpike') confirm(attack);
  } else if (id === 'airSpecial') {
    tick(jump);
  } else if (id === 'specialMotion') {
    tick({ down: true });
  } else if (id === 'waveRise' || id === 'waveSkim' || id === 'waveRush' || id === 'waveRetreat') {
    tick(special);
    const branch = actor.currentMove && followFrame(actor.currentMove);
    if (branch == null) throw failed('前置技能没有派生窗口。');
    while (actor.currentMove && (state.hitstopFrames || actor.stateFrame < branch)) tick();
  }

  const cue = tape.last + 1;
  tick(moveInput(opening, target.x >= actor.x ? 'right' : 'left'));
  if (actor.currentMove !== move || actor.moveAwakened !== (awake || id === 'burst')) {
    throw failed('未能通过实际输入打出这一招。');
  }
  if (id === 'signature') {
    if (!config.trial) throw failed('旧版没有招牌连段，请切换到新版。');
    for (const next of config.trial.signature.slice(1)) {
      while (state.hitstopFrames || (actor.currentMove && signatureFollow(actor) !== next)) tick();
      if (!actor.currentMove && actor.state !== 'jump') throw failed('前段未命中或错过接招窗口。');
      tick(moveInput(next, target.x >= actor.x ? 'right' : 'left'));
      if (next === 'jump' ? actor.state !== 'jump' : actor.currentMove?.id !== next) {
        throw failed(`招牌连段未能接上${next === 'jump' ? '跳追' : fighterForm(config, awake).moves[next].displayName}。`);
      }
    }
  }
  // A projectile or a held hit can resolve after the actor is free to move again.
  while (actor.currentMove || state.projectiles.length || state.hitstopFrames || state.vfx.some((v) => v.impact) ||
      (config.trial && (!target.grounded || !actor.grounded || state.vfx.some(v => v.kind === 'groundCrack')))) tick();
  return { tape, cue };
}
