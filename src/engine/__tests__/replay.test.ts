import { describe, expect, it } from 'vitest';
import { PANYAN_ASSIST, XUANFENG_ASSIST } from '../../content/assists';
import { createDuelRosters, FIGHTER_ROSTER, getFighterById } from '../../content/fighters';
import { createMatchState, stepMatch } from '../combat';
import { demonstrate, DemonstrationError } from '../demonstration';
import { fighterForm, lightChain } from '../forms';
import { createEmptyInput } from '../input';
import { HISTORY_FRAMES, PracticeTape } from '../replay';
import type { InputSnapshot, MatchState } from '../types';

function practice(p1Config = getFighterById('zhiyuan'), p2Config = getFighterById('zhefeng')) {
  return createMatchState({
    mode: 'training', aiDifficulty: 'normal',
    p1Config, p2Config,
    p1Assist: XUANFENG_ASSIST, p2Assist: PANYAN_ASSIST,
  });
}

function serialize(state: MatchState) {
  return JSON.stringify(state, (key, v) =>
    key === 'config' || key === 'currentMove' ? v?.id : v instanceof Set ? [...v] : v);
}

describe('practice recordings', () => {
  const { trial } = createDuelRosters();
  const blade = getFighterById('zhefeng', trial), palm = getFighterById('zhiyuan', trial);

  it('replays the crossing cut after awakening expires mid-swing without creating a second impact', () => {
    const state = practice(blade, palm);
    const [actor, target] = state.fighters;
    target.x = actor.x + 34;
    const tape = new PracticeTape();
    actor.burstFrames = 16;
    const cuts: number[] = [];
    for (let i = 0; i < 60; i++) {
      const pair: [InputSnapshot, InputSnapshot] = [{ ...createEmptyInput(), attack: true, attackPressed: !i }, createEmptyInput()];
      const events = stepMatch(state, pair);
      tape.record(state, pair, events);
      if (events.some(e => e.sfx === 'twinCleave')) cuts.push(tape.last);
    }
    expect(cuts).toHaveLength(1);
    const hit = tape.restore(cuts[0]);
    expect(hit.fighters[0].burstFrames).toBe(0);
    expect(hit.fighters[0].currentMove).toBe(blade.awakened.moves.light5);
    expect(hit.vfx.filter(v => v.kind === 'bladeCut' && v.frame === 1)).toHaveLength(1);
    expect(tape.restore(cuts[0] + 3).fighters[1].hp).toBe(hit.fighters[1].hp);
    expect(serialize(tape.restore(tape.last))).toEqual(serialize(state));
  });

  it('keeps the trial kit and held attack when rewinding across the finisher and replaying a different clip', () => {
    const state = practice(palm, blade);
    state.fighters[1].x = state.fighters[0].x + 34;
    const tape = new PracticeTape();
    for (let i = 0; i < 45; i++) {
      const pair: [InputSnapshot, InputSnapshot] = [{ ...createEmptyInput(), attack: true, attackPressed: i === 0 }, createEmptyInput()];
      tape.record(state, pair, stepMatch(state, pair));
    }
    const live = serialize(state);
    const demo = demonstrate(state, blade, true, 'light5');
    expect(demo.tape.restore(demo.cue - 1).fighters[0].currentMove).toBe(blade.awakened.moves.light2);
    expect(demo.tape.restore(demo.cue).fighters[0].currentMove).toBe(blade.awakened.moves.light5);
    const restored = tape.restore(tape.last);
    expect(restored.fighters[0].currentMove).toBe(palm.moves.light5);
    expect(restored.fighters[0].comboCount).toBe(4);
    expect(serialize(restored)).toBe(live);
    expect(serialize(state)).toBe(live);
  });

  it('keeps the speed curve and afterimages of a dash started on the last awakened frame', () => {
    const config = getFighterById('yanwu');
    const state = createMatchState({
      mode: 'training', aiDifficulty: 'normal', p1Config: config, p2Config: getFighterById('xingkai'),
      p1Assist: XUANFENG_ASSIST, p2Assist: PANYAN_ASSIST,
    });
    const tape = new PracticeTape();
    const [actor] = state.fighters;
    actor.burstFrames = 1;
    const start = actor.x;
    for (let i = 0; i < config.dashFrames; i++) {
      const pair: [InputSnapshot, InputSnapshot] = [{ ...createEmptyInput(), dashPressed: i === 0 }, createEmptyInput()];
      tape.record(state, pair, stepMatch(state, pair));
    }
    const middle = tape.restore(6);
    expect(middle.fighters[0].burstFrames).toBe(0);
    expect(middle.vfx.find(v => v.anim === 'dash')?.burstActive).toBe(true);
    expect(tape.restore(tape.last).fighters[0].x - start).toBeCloseTo(117.245);
    expect(serialize(tape.restore(tape.last))).toBe(serialize(state));
    expect(actor.state).toBe('idle');
  });

  it('restores a partial oldest block, cut-in, volley, hitstop and assist without touching the live match', () => {
    const state = practice();
    const tape = new PracticeTape();
    const expected = new Map<number, string>();
    const count = HISTORY_FRAMES * 2 + 29;
    const opening = count - HISTORY_FRAMES + 1;
    const input = createEmptyInput();
    for (let frame = 1; frame <= count; frame++) {
      input.superPressed = input.down = frame === opening - 3;
      input.assistPressed = frame === opening + 216;
      const pair: [InputSnapshot, InputSnapshot] = [input, createEmptyInput()];
      tape.record(state, pair, stepMatch(state, pair));
      if (frame >= opening && (frame <= opening + 244 || frame === count)) expected.set(frame, serialize(state));
    }
    const final = serialize(state);
    expect(tape.first).toBe(opening);
    expect(() => tape.restore(opening - 1)).toThrow(RangeError);
    expect(() => tape.restore(count + 1)).toThrow(RangeError);
    expect(tape.restore(opening).superCutIn.active).toBe(true);
    expect(tape.restore(opening + 106).projectiles).toHaveLength(9);
    expect(tape.restore(opening + 222).assists).toHaveLength(1);
    for (const [frame, value] of [...expected].reverse()) {
      const restored = tape.restore(frame);
      expect(restored.fighters[0].config).toBe(state.fighters[0].config);
      expect(serialize(restored)).toEqual(value);
      restored.fighters[0].moveHitIds.add('scrub');
      restored.fighters[1].motion.downHeld = true;
    }
    expect(serialize(state)).toEqual(final);
    expect(tape.restore(opening).fighters[0].moveHitIds.has('scrub')).toBe(false);
  });

  it('records every contact at settlement, including simultaneous projectiles, not just HP changes', () => {
    const live = practice();
    const { tape } = demonstrate(live, live.fighters[0].config, false, 'superDown');
    const events = Array.from({ length: tape.last }, (_, i) => tape.at(i + 1).events).flat();
    expect(events.filter((e) => e.type === 'release')).toHaveLength(9);
    const hits = events.filter((e) => e.type === 'contact');
    expect(hits).toHaveLength(9);
    expect(hits.reduce((sum, hit) => sum + hit.damage, 0)).toBe(262);
    expect(tape.restore(tape.last).projectiles).toHaveLength(0);
    expect(live).toEqual(practice());
  });

  it('distinguishes guarding, breaking guard and a missed blow', () => {
    const strike = (gap: number, heavy: boolean) => {
      const state = practice();
      state.fighters[1].x = state.fighters[0].x + gap;
      const events = [];
      for (let i = 0; i < 19; i++) {
        events.push(...stepMatch(state, [
          { ...createEmptyInput(), attackPressed: i === 0, down: heavy }, { ...createEmptyInput(), down: true },
        ]));
      }
      return events.filter((e) => e.type === 'contact');
    };
    expect(strike(34, false)).toMatchObject([{ outcome: 'block' }]);
    expect(strike(34, true)).toMatchObject([{ outcome: 'break' }]);
    expect(strike(250, false)).toEqual([]);
  });

  it('rewinds the sun step across expiry without turning a retreating afterimage into another slash', () => {
    const config = getFighterById('minglv');
    const state = createMatchState({
      mode: 'training', aiDifficulty: 'normal', p1Config: config, p2Config: getFighterById('zhiyuan'),
      p1Assist: XUANFENG_ASSIST, p2Assist: PANYAN_ASSIST,
    });
    const tape = new PracticeTape();
    state.fighters[0].burstFrames = 1;
    state.fighters[1].x = state.fighters[0].x + 34;
    const contacts: number[] = [];
    for (let frame = 1; frame <= 50; frame++) {
      const input = { ...createEmptyInput(), left: frame === 1, specialPressed: frame === 1 };
      const pair: [InputSnapshot, InputSnapshot] = [input, createEmptyInput()];
      const events = stepMatch(state, pair);
      tape.record(state, pair, events);
      if (events.some(e => e.type === 'contact')) contacts.push(frame);
    }
    const retreat = tape.restore(8);
    expect(retreat.fighters[0].burstFrames).toBe(0);
    const ghost = retreat.vfx.find(v => v.kind === 'dashAfterimage');
    expect(ghost?.move).toBe(config.awakened.moves.specialBack);
    expect(ghost?.burstActive).toBe(true);
    expect(contacts).toEqual([12]);
    expect(tape.restore(contacts[0]).fighters[1].hp).toBe(state.fighters[1].hp);
    expect(tape.restore(tape.last).vfx.some(v => v.kind === 'dashAfterimage')).toBe(false);
  });
});

describe('on-demand playback', () => {
  const { trial } = createDuelRosters();

  it.each([
    ['yanwu', 6, 6], ['xingkai', 11, 7], ['yaolei', 4, 4], ['zhefeng', 4, 4],
    ['zhiyuan', 5, 5], ['minglv', 5, 5], ['siheng', 4, 6],
  ] as const)('plays the entire %s signature as one connected string and rewinds the finish', (id, normal, awakened) => {
    const config = getFighterById(id, trial);
    const live = practice(config, getFighterById('zhiyuan', trial));
    const before = serialize(live);
    for (const awake of [false, true]) {
      const { tape, cue } = demonstrate(live, config, awake, 'signature');
      const contacts: number[] = [];
      const moves = [];
      for (let i = cue; i <= tape.last; i++) {
        const { attackStarted, events, inputs } = tape.at(i);
        if (attackStarted) moves.push(tape.restore(i).fighters[0].currentMove?.id);
        if (inputs[0].jumpPressed) moves.push('jump');
        for (const event of events) if (event.type === 'contact') contacts.push(i);
      }
      expect(moves).toEqual(config.trial!.signature);
      expect(contacts).toHaveLength(awake ? awakened : normal);
      const last = contacts.at(-1)!;
      const finish = tape.restore(last);
      expect(finish.fighters[0].comboCount).toBe(contacts.length);
      expect(finish.fighters[0].comboDamage).toBeGreaterThan(tape.restore(contacts[1]).fighters[0].comboDamage);
      expect(finish.vfx.some(v => v.impact && v.frame === 1)).toBe(true);
      const replay = tape.restore(last - 1);
      stepMatch(replay, tape.at(last).inputs);
      expect(serialize(replay)).toEqual(serialize(finish));
    }
    expect(serialize(live)).toBe(before);
  });

  it.each([...FIGHTER_ROSTER, ...trial])('starts every $name move in the selected form through combat input', (config) => {
    const live = practice();
    for (const awake of [false, true]) {
      for (const move of Object.values(fighterForm(config, awake).moves)) {
        if (move.id.startsWith('light') && !lightChain(config).some(light => light === move.id)) continue;
        const { tape, cue } = demonstrate(live, config, awake, move.id);
        const f = tape.restore(cue).fighters[0];
        expect(f.currentMove).toBe(move);
        expect(f.moveAwakened).toBe(awake || move.id === 'burst');
        expect(tape.at(cue).attackStarted).toBe(true);
        expect(tape.restore(tape.last).fighters[0].currentMove).toBeNull();
      }
    }
    expect(() => demonstrate(live, config, true, 'burst')).toThrow(DemonstrationError);
    expect(live).toEqual(practice());
  });

  it('keeps the lead-in to the fifth normal available before the requested move', () => {
    const state = practice();
    const { tape, cue } = demonstrate(state, state.fighters[0].config, false, 'light5');
    expect(tape.restore(cue - 1).fighters[0].currentMove?.id).toBe('light4');
    expect(tape.restore(cue).fighters[0].comboCount).toBe(4);
    expect(tape.restore(tape.last).fighters[0].comboCount).toBe(5);
  });

  it('keeps diagonal air shots in reach of a short target without bypassing the jump', () => {
    const state = createMatchState({
      mode: 'training', aiDifficulty: 'normal',
      p1Config: getFighterById('siheng'), p2Config: getFighterById('zhiyuan'),
      p1Assist: XUANFENG_ASSIST, p2Assist: PANYAN_ASSIST,
    });
    const { tape, cue } = demonstrate(state, state.fighters[0].config, true, 'airSpecial');
    expect(tape.restore(cue - 1).fighters[0].state).toBe('jump');
    expect(tape.restore(tape.last).fighters[1].hp).toBeLessThan(state.fighters[1].hp);
  });
});
