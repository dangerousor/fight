import { describe, expect, it, vi } from 'vitest';
import { createDuelRosters, FIGHTER_ROSTER, getFighterById } from '../../content/fighters';
import { PANYAN_ASSIST, XUANFENG_ASSIST } from '../../content/assists';
import { MINGLV_CONFIG } from '../../content/fighters/minglv';
import { SIHENG_CONFIG } from '../../content/fighters/siheng';
import { XINGKAI_CONFIG } from '../../content/fighters/xingkai';
import { YANWU_CONFIG } from '../../content/fighters/yanwu';
import { YAOLEI_CONFIG } from '../../content/fighters/yaolei';
import { ZHEFENG_CONFIG } from '../../content/fighters/zhefeng';
import { ZHIYUAN_CONFIG } from '../../content/fighters/zhiyuan';
import { createMatchState, getFighterHurtbox, getHitboxWorldRect, getProjectileRect, rectsOverlap, resetForNextRound, stepMatch } from '../combat';
import { GRAB_END, THROW_IMPACT, VOLLEY_CAST, VOLLEY_RELEASE } from '../finishers';
import { lightChain } from '../forms';
import { CONTROL_LAYOUTS, createEmptyInput, InputManager } from '../input';
import { echoActor, poseIndex } from '../poses';
import { frameFighters } from '../renderer';
import {
  ASSIST_PER_BAR, BURST_FRAMES, ENERGY_PER_BAR, GROUND_Y, LOGIC_HEIGHT, LOGIC_WIDTH, MAX_ASSIST_GAUGE, MAX_ENERGY, STAGE_LEFT, STAGE_RIGHT,
  type InputSnapshot, type MatchState,
} from '../types';

const { legacy } = createDuelRosters();
const forms = FIGHTER_ROSTER.flatMap((config) => [
  { name: config.name, config, burstFrames: 0 },
  { name: `${config.name} (awakened)`, config, burstFrames: BURST_FRAMES },
]);

function makeFightingState(p1Cfg = YANWU_CONFIG, p2Cfg = XINGKAI_CONFIG): MatchState {
  const state = createMatchState({
    mode: 'pvp',
    aiDifficulty: 'normal',
    p1Config: p1Cfg,
    p2Config: p2Cfg,
    p1Assist: XUANFENG_ASSIST,
    p2Assist: PANYAN_ASSIST,
  });
  state.phase = 'fighting';
  state.phaseTimer = 0;
  return state;
}

function advance(
  state: MatchState,
  frames: number,
  p1: Partial<InputSnapshot> = {},
  p2: Partial<InputSnapshot> = {}
) {
  const allEvents = [];
  for (let i = 0; i < frames; i++) {
    const i1: InputSnapshot = { ...createEmptyInput(), ...p1 };
    const i2: InputSnapshot = { ...createEmptyInput(), ...p2 };
    // Pressed flags only fire on first frame of a helper call
    if (i > 0) {
      i1.attackPressed = false;
      i1.jumpPressed = false;
      i1.dashPressed = false;
      i1.specialPressed = false;
      i1.superPressed = false;
      i1.assistPressed = false;
      i2.attackPressed = false;
      i2.jumpPressed = false;
      i2.dashPressed = false;
      i2.specialPressed = false;
      i2.superPressed = false;
      i2.assistPressed = false;
    }
    allEvents.push(...stepMatch(state, [i1, i2]));
  }
  return allEvents;
}

describe('default signature strings', () => {
  it.each(FIGHTER_ROSTER)('$name can hold one complete string in either stance without spending meter or auto-branching', (config) => {
    for (const burstFrames of [0, BURST_FRAMES]) {
      const state = makeFightingState(config, getFighterById('zhiyuan'));
      const [actor, target] = state.fighters;
      target.x = actor.x - 34;
      actor.energy = 0;
      actor.burstFrames = burstFrames;
      const moves = [];
      for (let i = 0; i < 115; i++) {
        const serial = actor.moveSerial;
        advance(state, 1, { attack: true, attackPressed: i === 0 });
        if (actor.moveSerial !== serial) moves.push(actor.currentMove?.id);
      }
      expect(moves).toEqual(config.trial!.combo);
      expect(actor.comboCount).toBe(moves.length);
      expect(actor.currentMove).toBeNull();
      expect(actor.x).toBeGreaterThan(target.x);
      expect(state.assists).toHaveLength(0);
    }
  });

  it('cannot jump-cancel the body blow before the uppercut has actually launched the target', () => {
    const state = makeFightingState(getFighterById('yanwu'));
    const [actor, target] = state.fighters;
    target.x = actor.x + 34;
    advance(state, 1, { up: true, attackPressed: true });
    for (let i = 0; i < 24 && actor.grounded; i++) advance(state, 1);
    expect(target.grounded).toBe(true);
    expect(actor.comboCount).toBe(1);
    advance(state, 1, { jumpPressed: true });
    expect(actor.currentMove?.id).toBe('upAttack');
    expect(actor.comboCount).toBe(2);
    expect(target.grounded).toBe(false);
    advance(state, state.hitstopFrames);
    advance(state, 1, { jumpPressed: true });
    expect(actor.state).toBe('jump');
  });

  it('carries the kick momentum into a slightly late flip at the edge of the opener', () => {
    const state = makeFightingState(ZHIYUAN_CONFIG, ZHIYUAN_CONFIG);
    const [actor, target] = state.fighters;
    target.x = actor.x + 69;
    for (const [count, input] of [
      [1, { attackPressed: true }], [2, { attackPressed: true }], [4, { specialPressed: true, right: true }],
    ] as const) {
      advance(state, 1, input);
      for (let i = 0; i < 65 && (actor.comboCount < count || state.hitstopFrames); i++) advance(state, 1);
      expect(actor.comboCount).toBe(count);
      advance(state, 5);
    }
    advance(state, 12, { attackPressed: true, up: true });
    expect(actor.currentMove?.id).toBe('upAttack');
    expect(actor.comboCount).toBe(5);
    expect(target.grounded).toBe(false);
  });

  it('breaks a guard with the falling hand, not the shoulder check or light trail', () => {
    const state = makeFightingState(getFighterById('yaolei'));
    const [actor, target] = state.fighters;
    target.x = actor.x + 34;
    const cues = advance(state, 42, { attackPressed: true, down: true }, { down: true }).map(e => e.sfx);
    expect(cues.filter(s => s === 'block' || s === 'guardBreak' || s === 'chopFinish')).toEqual(['block', 'guardBreak', 'chopFinish']);
    expect(actor.comboCount).toBe(1);
    expect(target.state).toBe('knockdown');
  });
});

describe('local blade and palm comparison', () => {
  const current = [ZHEFENG_CONFIG, ZHIYUAN_CONFIG];
  const previous = current.map(({ id }) => getFighterById(id, legacy));
  const [blade, palm] = current;
  const held = { attack: true, attackPressed: true };

  it.each([
    { name: '折锋', slot: 0, length: 3, edge: [93, 100] },
    { name: '纸鸢', slot: 1, length: 4, edge: [70, 85] },
  ])('$name finishes one held string at tip range and waits for a fresh press', ({ slot, length, edge }) => {
    for (const awake of [false, true]) {
      const old = makeFightingState(previous[slot], previous[1 - slot]);
      old.fighters[0].burstFrames = awake ? BURST_FRAMES : 0;
      advance(old, 110, held);
      expect(old.fighters[0].moveSerial).toBe(1);
      for (const side of [-1, 1]) {
        const state = makeFightingState(current[slot], current[1 - slot]);
        const [actor, target] = state.fighters;
        actor.burstFrames = awake ? BURST_FRAMES : 0;
        target.x = actor.x + side * edge[awake ? 1 : 0];
        const sounds = advance(state, 110, held).map(e => e.sfx);
        expect(actor.moveSerial).toBe(length);
        expect(actor.comboCount).toBe(length);
        expect(actor.currentMove).toBeNull();
        expect(sounds.filter(sfx => sfx === 'groundImpact')).toHaveLength(1);
        advance(state, 1);
        advance(state, 1, held);
        expect(actor.currentMove?.id).toBe('light1');
      }
    }
  });

  it('stops on release in hitstop and prioritizes a buffered direction over automatic continuation', () => {
    const keyboard = new EventTarget();
    vi.stubGlobal('window', keyboard);
    const input = new InputManager('compact');
    const key = (code: string, down: boolean, repeat = false) =>
      keyboard.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, repeat }));
    input.attach();
    try {
      for (const insert of [false, true]) {
        const state = makeFightingState(blade, palm);
        const [actor, target] = state.fighters;
        target.x = actor.x + 34;
        const tick = () => stepMatch(state, [input.pollSlot(0, !!state.hitstopFrames), createEmptyInput()],
          (slot, action) => input.consumeBuffer(slot, action));
        key('KeyF', true);
        for (let i = 0; i < 12 && !state.hitstopFrames; i++) tick();
        expect(state.hitstopFrames).toBeGreaterThan(1);
        key('KeyF', false);
        tick();
        if (insert) {
          key('KeyD', true);
          key('KeyF', true);
          tick();
          key('KeyD', false);
        }
        const moves = new Set<string>();
        for (let i = 0; i < 90; i++) {
          tick();
          if (actor.currentMove) moves.add(actor.currentMove.id);
        }
        expect([...moves]).toEqual(insert ? ['light1', 'drive', 'light2', 'light5'] : ['light1']);
        input.clearAll();
        key('KeyF', true, true);
        tick();
        expect(actor.currentMove).toBeNull();
      }
    } finally {
      input.detach();
      vi.unstubAllGlobals();
    }
  });

  it('rejects a jumping target in an empty corner of the diagonal cut, but hits along the tip', () => {
    for (const gap of [58, 64]) {
      const state = makeFightingState(blade, palm);
      const [actor, target] = state.fighters;
      actor.burstFrames = BURST_FRAMES;
      target.x = actor.x + gap;
      advance(state, 3, held, { jumpPressed: true });
      const box = getHitboxWorldRect(actor, actor.currentMove!.hitboxes[0]);
      expect(rectsOverlap(box, getFighterHurtbox(target))).toBe(true);
      expect(actor.moveConnected).toBe(gap === 64);
    }
  });

  it('only hits where the blade is now when invulnerability ends during the follow-through', () => {
    for (const side of [-1, 1]) for (const gap of [84, 90]) {
      const state = makeFightingState(blade, palm);
      const [actor, target] = state.fighters;
      const cut = blade.moves.light1.hitboxes[0];
      target.x = actor.x + side * gap;
      target.invulnFrames = cut.endFrame;
      advance(state, cut.endFrame - 1, { attackPressed: true });
      const first = getHitboxWorldRect(actor, cut).stroke!;
      expect(actor.moveConnected).toBe(false);
      const events = advance(state, 1);
      const last = getHitboxWorldRect(actor, cut).stroke!;
      expect(last.to[1]).toBeGreaterThan(first.to[1]);
      expect((last.to[0] - first.to[0]) * side).toBeLessThan(0);
      expect(actor.moveConnected).toBe(gap === 84);
      expect(events.some(e => e.sfx === 'bladeHit')).toBe(gap === 84);
      if (actor.moveConnected) {
        const cutIn = state.vfx.find(v => v.kind === 'bladeCut');
        expect(cutIn?.impact?.strikeAngle).toBe(last.swingAngle);
        expect(cutIn?.impact?.strikeAngle).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the return and crossing cuts to one hit each, with no hit accents on guard or whiff', () => {
    for (const burst of [0, BURST_FRAMES]) for (const outcome of ['hit', 'block', 'miss']) {
      const state = makeFightingState(blade, palm);
      const [actor, target] = state.fighters;
      actor.burstFrames = burst;
      if (outcome !== 'miss') target.x = actor.x + 34;
      const events = advance(state, 96, held, { down: outcome === 'block' });
      const impacts = events.filter(e => e.sfx === 'returnSlice' || e.sfx === 'twinCleave' || e.sfx === 'block');
      if (outcome === 'hit') {
        expect(impacts.map(e => e.sfx)).toEqual([burst ? 'twinCleave' : 'returnSlice']);
        expect(actor.comboCount).toBe(3);
        expect(target.config.maxHp - target.hp).toBe(burst ? 156 : 144);
      } else {
        expect(impacts.map(e => e.sfx)).toEqual(outcome === 'block' ? ['block', 'block', 'block'] : []);
        expect(actor.comboCount).toBe(0);
      }
    }
  });

  it('launches on the single wave, sounds the landing once, and still permits a queued chase', () => {
    const state = makeFightingState(blade, palm);
    const [actor, target] = state.fighters;
    target.x = actor.x + 195;
    const opening = advance(state, 22, { specialPressed: true });
    expect(opening.filter(e => e.sfx === 'moonCrash')).toHaveLength(1);
    expect(target.grounded).toBe(false);
    expect(target.state).toBe('hurt');
    const hp = target.hp;
    const flash = state.vfx.find(v => v.kind === 'moonFracture')!;
    advance(state, state.hitstopFrames);
    expect(flash.frame).toBeGreaterThan(1);
    expect(target.stateFrame).toBe(0);
    const tail = advance(state, 40);
    expect(tail.filter(e => e.sfx === 'groundImpact')).toHaveLength(1);
    expect(target.hp).toBe(hp);
    expect(target.x - actor.x).toBeGreaterThan(260);

    const chase = makeFightingState(blade, palm);
    chase.fighters[1].x = chase.fighters[0].x + 120;
    advance(chase, 3, { specialPressed: true });
    advance(chase, 40, { right: true, specialPressed: true });
    expect(chase.fighters[0].comboCount).toBe(2);
  });

  it('holds the first two cuts and launches on the third without stretching the three beats', () => {
    const trace = (roster: typeof current) => {
      const state = makeFightingState(roster[0], roster[1]);
      const [actor, target] = state.fighters;
      target.x = actor.x + 231;
      const contacts = [];
      for (let i = 0; i < 180; i++) {
        advance(state, 1, { superPressed: i === 0 });
        if (actor.comboCount > contacts.length) {
          contacts.push({ frame: state.frameCount, grounded: target.grounded, stop: state.hitstopFrames });
        }
      }
      return contacts;
    };
    const before = trace(previous), after = trace(current);
    expect(after.map(c => c.grounded)).toEqual([true, true, false]);
    expect(after.map(c => c.frame)).toEqual(before.map(c => c.frame));
    expect(after[0].stop).toBeGreaterThan(before[0].stop);
    expect(after[2].stop).toBeGreaterThan(after[0].stop);
  });

  it.each([0, BURST_FRAMES])('requires a clean palm hit for the echo, including after a late contact (burst %i)', (burst) => {
    const rush = { specialPressed: true, right: true };
    for (const gap of [130, 168]) {
      const state = makeFightingState(palm, blade);
      const [actor, target] = state.fighters;
      actor.burstFrames = burst;
      target.x = actor.x + gap;
      const sounds = advance(state, 36, rush).map(e => e.sfx);
      expect(sounds.filter(s => s === 'spiralHit' || s === 'spiralFinish')).toEqual(['spiralHit', 'spiralFinish']);
      expect(target.vx * (burst ? -1 : 1)).toBeGreaterThan(0);
    }
    for (const block of [true, false]) {
      const state = makeFightingState(palm, blade);
      const [actor, target] = state.fighters;
      actor.burstFrames = burst;
      if (block) target.x = actor.x + 130;
      const sounds = advance(state, 35, rush, { down: block }).map(e => e.sfx);
      expect(sounds.includes('block')).toBe(block);
      expect(sounds).not.toContain('echoIn');
      expect(sounds).not.toContain('spiralFinish');
      expect(actor.currentMove === null).toBe(block);
      expect(actor.comboCount).toBe(0);
    }
  });

  it('drops the follow-up on substitution or interruption and never kicks through the stage wall', () => {
    const rush = { right: true, specialPressed: true };
    for (const rescue of [{ dashPressed: true }, { assistPressed: true }]) {
      const state = makeFightingState(palm, blade);
      const [actor, target] = state.fighters;
      target.x = actor.x + 34;
      for (let i = 0; i < 16 && !actor.moveConnected; i++) advance(state, 1, i === 0 ? rush : {});
      expect(actor.moveConnected).toBe(true);
      advance(state, state.hitstopFrames);
      const hp = target.hp;
      const events = advance(state, 72, {}, rescue);
      expect(events.some(e => e.sfx === 'spiralFinish')).toBe(false);
      expect(target.hp).toBe(hp);
    }
    const wall = makeFightingState(palm, blade);
    const [actor, target] = wall.fighters;
    actor.burstFrames = BURST_FRAMES;
    target.x = STAGE_RIGHT;
    actor.x = target.x - 130;
    advance(wall, 36, rush);
    expect(actor.comboCount).toBe(2);
    expect(target.vx).toBeGreaterThan(0);
  });
});

describe('BVN 6-button fighting engine', () => {
  it('frames both fighters at every step of a retreat, side switch and double jump, clear of the HUD', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    let cam = frameFighters(state.fighters);
    const check = () => {
      cam = frameFighters(state.fighters, cam);
      for (const f of state.fighters) {
        const x = LOGIC_WIDTH / 2 + (f.x - cam.x) * cam.zoom;
        const y = LOGIC_HEIGHT / 2 + (f.y - cam.y) * cam.zoom;
        expect(x - 32 * cam.zoom).toBeGreaterThan(8);
        expect(x + 32 * cam.zoom).toBeLessThan(LOGIC_WIDTH - 8);
        expect(y - 58 * cam.zoom).toBeGreaterThan(55);
        expect(y).toBeLessThan(226);
      }
    };
    for (let i = 0; i < 110; i++) {
      advance(state, 1, { left: true }, { right: true });
      check();
    }
    expect([p1.x, p2.x]).toEqual([STAGE_LEFT, STAGE_RIGHT]);
    const farZoom = cam.zoom;
    p1.x = STAGE_RIGHT;
    p2.x = STAGE_RIGHT - 55;
    for (let i = 0; i < 85; i++) {
      advance(state, 1, {}, { jumpPressed: i === 10 || i === 30 });
      check();
    }
    expect(cam.zoom).toBeGreaterThan(farZoom * 2);
    p1.x = STAGE_LEFT + 50;
    p2.x = STAGE_LEFT;
    check();
  });

  it('does not keep flying upward when a super suspends gravity during a jump', () => {
    const state = makeFightingState();
    advance(state, 3, { jumpPressed: true });
    const height = state.fighters[0].y;
    advance(state, 40, { superPressed: true });
    expect(state.fighters[0].y).toBe(height);
    advance(state, 100);
    expect(state.fighters[0].grounded).toBe(true);
  });

  it.each([YANWU_CONFIG, XINGKAI_CONFIG])('$name branches from the second hit into a launcher and an air chase', (config) => {
    const state = makeFightingState(config);
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 434;
    advance(state, 10, { attackPressed: true });
    advance(state, 12, { attackPressed: true });
    advance(state, 1, { up: true, attackPressed: true });
    for (let i = 0; i < 32 && (p2.grounded || state.hitstopFrames); i++) advance(state, 1);
    expect(p1.currentMove?.id).toBe('upAttack');
    expect(p2.state).toBe('hurt');
    expect(p2.grounded).toBe(false);
    advance(state, 1, { jumpPressed: true });
    expect(p1.state).toBe('jump');
    advance(state, config.moves.airAttack.hitboxes[0].startFrame, { attackPressed: true });
    expect(p1.currentMove?.id).toBe('airAttack');
    const hits = config === YANWU_CONFIG ? 5 : 4;
    expect(p1.comboCount).toBe(hits);
    advance(state, state.hitstopFrames);
    advance(state, 14, { specialPressed: true });
    expect(p1.currentMove?.id).toBe('airSpecial');
    expect(p1.comboCount).toBeGreaterThan(hits);
  });

  it('does not grant hit-only branches on a guard or invulnerability', () => {
    for (const block of [false, true]) {
      const state = makeFightingState();
      const [p1, p2] = state.fighters;
      p2.x = p1.x + 34;
      if (!block) p2.invulnFrames = 15;
      advance(state, 10, { attackPressed: true }, { down: block });
      advance(state, 1, { up: true, attackPressed: true });
      expect(p1.currentMove?.id).toBe('light1');
      expect(p1.comboCount).toBe(0);
    }
  });

  it('keeps W dedicated to directional moves while K handles jump and double jump', () => {
    const state = makeFightingState();
    const p1 = state.fighters[0];

    // Holding W alone never jumps
    advance(state, 10, { up: true });
    expect(p1.grounded).toBe(true);
    expect(p1.y).toBe(GROUND_Y);

    // W + J triggers rising upAttack instead of jumping accidentally
    advance(state, 3, { up: true, attack: true, attackPressed: true });
    expect(p1.state).toBe('attack');
    expect(p1.currentMove?.id).toBe('upAttack');

    // Dedicated K triggers jump & mid-air double jump
    const state2 = makeFightingState();
    const f1 = state2.fighters[0];
    advance(state2, 5, { jump: true, jumpPressed: true });
    expect(f1.grounded).toBe(false);
    expect(f1.jumpsUsed).toBe(1);

    advance(state2, 3, { jump: true, jumpPressed: true });
    expect(f1.jumpsUsed).toBe(2);
    expect(f1.vy).toBeLessThan(0);
  });

  it('executes the legacy five-tap string and knocks down only on the finisher', () => {
    const state = makeFightingState(getFighterById('yanwu', legacy));
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 434;
    const startHp = p2.hp;

    // Hit 1
    advance(state, 10, { attack: true, attackPressed: true });
    expect(p1.moveConnected).toBe(true);
    expect(p1.comboCount).toBe(1);

    // Cancel into Hit 2
    advance(state, 12, { attack: true, attackPressed: true });
    expect(p1.currentMove?.id).toBe('light2');
    expect(p1.comboCount).toBe(2);

    // Cancel into Hit 3
    advance(state, 18, { attack: true, attackPressed: true });
    expect(p1.comboCount).toBe(3);
    expect(p2.hp).toBeLessThan(startHp - 100);
    expect(p2.state).toBe('hurt');
    advance(state, 12, { attackPressed: true });
    expect(p1.currentMove?.id).toBe('light4');
    advance(state, 12, { attackPressed: true });
    expect(p1.comboCount).toBe(5);
    expect(p2.state).toBe('knockdown');
  });

  it.each(forms)('$name inserts a two-hit drive and side switch before an air combo', ({ config, burstFrames }) => {
    const state = makeFightingState(config);
    const [p1, p2] = state.fighters;
    p1.burstFrames = burstFrames;
    p2.x = p1.x + 34;
    const strike = (input: Partial<InputSnapshot> = {}) => {
      advance(state, 1, { attackPressed: true, ...input });
      for (let i = 0; i < 32 && (!p1.moveConnected || state.hitstopFrames ||
          p1.stateFrame < (p1.currentMove?.cancelStart ?? 4)); i++) advance(state, 1);
      return p1.currentMove?.id;
    };
    expect(strike()).toBe('light1');
    expect(strike()).toBe('light2');
    expect(strike({ right: true })).toBe('drive');
    expect(p1.comboCount).toBe(4);
    expect(strike({ left: true })).toBe('cross');
    expect(p1.x).toBeGreaterThan(p2.x);
    expect(strike({ up: true })).toBe('upAttack');
    advance(state, 1, { jumpPressed: true });
    expect(strike()).toBe('airAttack');
    expect(strike()).toBe('airFollow');
    expect(strike({ down: true })).toBe('airSpike');
    expect(p1.comboCount).toBe(config === YANWU_CONFIG ? 10 : 9);
    expect(p2.state).toBe('knockdown');
  });

  it.each([
    { config: YANWU_CONFIG, next: 'light5' },
    { config: getFighterById('yanwu', legacy), next: 'light4' },
  ])('resumes at $next after an insertion into the third normal instead of restarting', ({ config, next }) => {
    const state = makeFightingState(config);
    const [p1, p2] = state.fighters;
    p2.x = p1.x + 34;
    advance(state, 10, { attackPressed: true });
    advance(state, 12, { attackPressed: true });
    advance(state, 14, { attackPressed: true });
    advance(state, 16, { right: true, attackPressed: true });
    expect(p1.currentMove?.id).toBe('drive');
    advance(state, 11, { right: true, attackPressed: true });
    expect(p1.currentMove?.id).toBe(next);
    expect(p1.comboCount).toBe(6);
  });

  it.each(forms)('$name queues a directional follow-up without swallowing the opener', ({ config, burstFrames }) => {
    for (const swapped of [true, false]) {
      for (const [route, direction] of [
        ['waveRise', { up: true }], ['waveSkim', { down: true }],
        ['waveRush', { right: !swapped, left: swapped }], ['waveRetreat', { left: !swapped, right: swapped }],
      ] as const) {
        const state = makeFightingState(config);
        const [p1, p2] = state.fighters;
        p1.burstFrames = burstFrames;
        if (config === MINGLV_CONFIG) p2.x = p1.x + 34;
        if (swapped) [p1.x, p2.x] = [p2.x, p1.x];
        const start = p1.x;
        const opening = advance(state, 3, { specialPressed: true });
        opening.push(...advance(state, 1, { ...direction, specialPressed: true }));
        for (let i = 0; i < 24 && p1.currentMove?.id === 'specialNeutral'; i++) opening.push(...advance(state, 1));
        expect(p1.currentMove?.id).toBe(route);
        if (config === MINGLV_CONFIG) expect(p1.comboCount).toBe(2);
        advance(state, 10);
        if (config === MINGLV_CONFIG) {
          expect(state.projectiles).toHaveLength(0);
          expect(p1.comboCount).toBe(3);
          continue;
        }
        if (config === ZHIYUAN_CONFIG) {
          expect(state.projectiles).toHaveLength(0);
          expect(opening.filter((e) => e.sfx === 'echoStep')).toHaveLength(burstFrames ? 2 : 1);
          expect(opening.some((e) => e.sfx === 'echoHit')).toBe(false);
          if (route === 'waveRush') expect((p1.x - start) * p1.facing).toBeGreaterThan(60);
          else expect(p1.currentMove?.hitboxes.some((hit) => hit.echo)).toBe(true);
          continue;
        }
        expect(state.projectiles.some((p) => p.sourceMove === 1)).toBe(true);
        const second = state.projectiles.filter((p) => p.sourceMove === 2);
        if (route === 'waveRise') expect(second[0].vy).toBeLessThan(0);
        if (route === 'waveSkim') {
          expect(second[0].kind).toBe(config === ZHEFENG_CONFIG ? 'bladeWave' : 'groundWave');
          expect(second[0].y).toBeGreaterThan(GROUND_Y - 16);
        }
        if (route === 'waveRush') expect((p1.x - start) * p1.facing).toBeGreaterThan(60);
        if (route === 'waveRetreat') {
          expect(second).toHaveLength(config === SIHENG_CONFIG && !burstFrames ? 1 : 2);
          expect((p1.x - start) * p1.facing).toBeLessThan(0);
        }
      }
    }
  });

  it('uses the moving sword tip as the range boundary, with no impact sound on a miss', () => {
    const forward = { right: true, specialPressed: true };
    const state = makeFightingState(ZHEFENG_CONFIG);
    const [actor, target] = state.fighters;
    const start = actor.x;
    advance(state, 10, forward);
    const blade = actor.currentMove!.hitboxes[0];
    const box = getHitboxWorldRect(actor, blade);
    const distance = box.x + box.w - start + target.config.hurtboxWidth / 2;
    for (const delta of [-0.25, 0.25]) {
      const duel = makeFightingState(ZHEFENG_CONFIG);
      const [f, other] = duel.fighters;
      other.x = f.x + distance + delta;
      const sounds = advance(duel, 36, forward).map((event) => event.sfx);
      expect(sounds).toEqual(delta < 0 ? ['bladeSwing', 'bladeHit'] : ['bladeSwing']);
      expect(other.hp < other.config.maxHp).toBe(delta < 0);
    }
  });

  it('lets a fighter change the impact voice independently of its contact artwork', () => {
    const moves = ZHEFENG_CONFIG.moves;
    const cut = moves.specialForward;
    const hitboxes = cut.hitboxes.map((hit) => ({ ...hit, sfx: 'hitLight' as const }));
    const state = makeFightingState({
      ...ZHEFENG_CONFIG, moves: { ...moves, specialForward: { ...cut, hitboxes } },
    });
    const [actor, target] = state.fighters;
    target.x = actor.x + 56;
    const events = advance(state, 10, { right: true, specialPressed: true });
    expect(events.some((e) => e.sfx === 'hitLight')).toBe(true);
    expect(state.vfx.find((v) => v.impact)).toMatchObject({
      kind: 'edgeSpark', fighterSlot: target.slot, impact: { ownerSlot: actor.slot },
    });
  });

  it('keeps the short and long contacts through hitstop and expiry; blocking replaces both impacts', () => {
    for (const block of [false, true]) {
      const state = makeFightingState(ZHEFENG_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + 56;
      actor.burstFrames = 2;
      const sounds = advance(state, 42, { right: true, specialPressed: true }, { down: block }).map((e) => e.sfx);
      expect(sounds).toEqual(['shortSwing', block ? 'block' : 'shortHit', 'bladeSwing', block ? 'block' : 'bladeHit']);
      expect(actor.comboCount).toBe(block ? 0 : 2);
      expect(actor.burstFrames).toBe(0);
    }
  });

  it('brings the echo in from the opposite side in either facing, without spending assist', () => {
    for (const side of [-1, 1]) {
      const state = makeFightingState(ZHIYUAN_CONFIG, ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      actor.burstFrames = 2;
      target.x = actor.x + side * 56;
      const opening = advance(state, 1, { specialPressed: true, right: side === 1, left: side === -1 });
      const strike = actor.currentMove!.hitboxes[1];
      for (let i = 0; i < 25 && !echoActor(actor, strike); i++) opening.push(...advance(state, 1));
      const start = echoActor(actor, strike)!;
      expect(start.facing).toBe(-side);
      expect((start.x - target.x) * side).toBeGreaterThan(24);
      const action = opening.concat(advance(state, strike.startFrame - actor.stateFrame));
      const contact = echoActor(actor, strike)!;
      expect((start.x - contact.x) * side).toBeGreaterThan(0);
      expect(action.filter(e => e.sfx === 'spiralHit' || e.sfx === 'spiralFinish').map(e => e.sfx))
        .toEqual(['spiralHit', 'spiralFinish']);
      expect(target.vx * side).toBeLessThan(0);
      expect(actor.comboCount).toBe(2);
      expect(actor.assistGauge).toBe(MAX_ASSIST_GAUGE);
      expect(state.assists).toHaveLength(0);
      expect(state.projectiles).toHaveLength(0);
      resetForNextRound(state);
      expect(echoActor(state.fighters[0], strike)).toBeNull();
    }
  });

  it.each(forms)('$name chains buffered attacks in both directions with the longest stop on the finisher', ({ config, burstFrames }) => {
    const length = lightChain(config).length;
    const keyboard = new EventTarget();
    vi.stubGlobal('window', keyboard);
    const input = new InputManager('classic');
    input.attach();
    try {
      for (const side of [1, -1]) {
        const state = makeFightingState(config);
        state.mode = 'training';
        const [actor, target] = state.fighters;
        actor.burstFrames = burstFrames;
        target.x = actor.x + side * 34;
        const stops: number[] = [];
        let press = true;
        for (let i = 0; i < 100 && stops.length < length; i++) {
          keyboard.dispatchEvent(Object.assign(new Event(press ? 'keydown' : 'keyup'), { code: 'KeyJ' }));
          const events = stepMatch(state, [input.pollSlot(0, state.hitstopFrames > 0), createEmptyInput()],
            (slot, key) => input.consumeBuffer(slot, key));
          press = events.some((e) => e.type === 'contact' && e.outcome === 'hit');
          if (!press) continue;
          stops.push(state.hitstopFrames);
          expect(target.state).toBe(stops.length === length ? 'knockdown' : 'hurt');
          if (stops.length === length) {
            const impact = events.filter(e => e.type === 'sfx').map(e => e.sfx);
            expect(impact).toContain(actor.currentMove!.hitboxes[0].sfx);
            if (config === ZHEFENG_CONFIG) expect(impact).toContain(burstFrames ? 'twinCleave' : 'bladeFinish');
            if (config === ZHIYUAN_CONFIG) expect(impact).toContain(burstFrames ? 'palmFinish' : 'kickFinish');
          }
        }
        expect(actor.comboCount).toBe(length);
        expect(stops[length - 1]).toBeGreaterThan(Math.max(...stops.slice(0, -1)));
        expect(target.vx * side).toBeGreaterThan(0);
        input.clearAll();
      }
    } finally {
      input.detach();
      vi.unstubAllGlobals();
    }
  });

  it('carries the backswing through a tip-range opener but misses just outside the blade', () => {
    for (const gap of [93, 94]) {
      const state = makeFightingState(ZHEFENG_CONFIG, ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + gap;
      for (let i = 0; i < 100 && actor.comboCount < 3; i++) {
        const link = actor.moveConnected && !state.hitstopFrames && !!actor.currentMove?.nextComboMove;
        advance(state, 1, { attackPressed: i === 0 || link });
      }
      expect(actor.comboCount).toBe(gap === 93 ? 3 : 0);
    }
  });

  it('sends the legacy roundhouse higher and the driving punch farther at the same five-tap cadence', () => {
    const finish = (config: typeof YANWU_CONFIG) => {
      const state = makeFightingState(config, ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + 34;
      const sounds = [];
      for (let i = 0; i < 5; i++) {
        const events = advance(state, 11, { attackPressed: true });
        sounds.push(...events.map(e => e.sfx));
      }
      expect(actor.comboCount).toBe(5);
      const x = target.x;
      advance(state, state.hitstopFrames + 9);
      return { distance: target.x - x, height: GROUND_Y - target.y, damage: actor.comboDamage, sounds };
    };
    const kick = finish(getFighterById('yanwu', legacy));
    const punch = finish(getFighterById('xingkai', legacy));
    expect(kick.height).toBeGreaterThan(punch.height);
    expect(punch.distance).toBeGreaterThan(kick.distance);
    expect(kick.sounds).toContain('kickFinish');
    expect(punch.sounds).toContain('gauntletFinish');
    expect([kick.damage, punch.damage]).toEqual([202, 188]);
  });

  it.each([YANWU_CONFIG, XINGKAI_CONFIG])('$name brakes at the original dash range without locking the next input', (config) => {
    const state = makeFightingState(config);
    const [actor] = state.fighters;
    const start = actor.x;
    advance(state, 1, { dashPressed: true, left: true });
    const first = start - actor.x;
    advance(state, config.dashFrames - 3);
    const last = actor.x;
    advance(state, 1);
    expect(last - actor.x).toBeLessThan(first);
    advance(state, 1);
    expect(start - actor.x).toBeCloseTo(config === YANWU_CONFIG ? 99.36 : 97.24);
    expect(actor.anim).toBe('plant');
    advance(state, 1, { attackPressed: true });
    expect(actor.currentMove).toBe(config.moves.light1);
  });

  it('spaces two cuts before a heavier third moon at close and mid range without increasing total damage', () => {
    for (const gap of [51, 231]) {
      const state = makeFightingState(ZHEFENG_CONFIG, ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + gap;
      const contacts: number[] = [];
      const damage: number[] = [];
      for (let i = 0; i < 200; i++) {
        const hp = target.hp;
        const events = advance(state, 1, { superPressed: i === 0 });
        if (hp === target.hp) continue;
        contacts.push(i);
        damage.push(hp - target.hp);
        expect(events.some((e) => e.sfx === (contacts.length === 3 ? 'moonCrash' : 'moonCut'))).toBe(true);
        expect(target.state).toBe(contacts.length === 3 ? 'knockdown' : 'hurt');
      }
      expect(actor.comboCount).toBe(3);
      expect(target.config.maxHp - target.hp).toBe(138);
      expect(damage[2]).toBeGreaterThan(damage[0] + damage[1]);
      expect(contacts[1] - contacts[0]).toBeGreaterThanOrEqual(42);
      expect(contacts[1] - contacts[0]).toBeLessThanOrEqual(47);
      expect(contacts[2] - contacts[1]).toBeGreaterThanOrEqual(60);
      expect(contacts[2] - contacts[1]).toBeLessThanOrEqual(69);
      expect(actor.energy).toBe(0);
    }
  });

  it('stops the remaining sword releases if a substitution interrupts the wind-up', () => {
    const state = makeFightingState(ZHEFENG_CONFIG, ZHIYUAN_CONFIG);
    const [actor, target] = state.fighters;
    target.x = actor.x + 65;
    advance(state, 1, { superPressed: true });
    for (let i = 0; i < 80 && (!actor.moveConnected || state.hitstopFrames); i++) advance(state, 1);
    const hp = target.hp;
    advance(state, target.config.dashFrames, {}, { dashPressed: true });
    expect(target.x).toBeLessThan(actor.x);
    const events = advance(state, 130, {}, { right: true, specialPressed: true });
    expect(actor.hp).toBeLessThan(actor.config.maxHp);
    expect(target.hp).toBe(hp);
    expect(events.some((e) => e.sfx === 'bladeWave' || e.sfx === 'moonCrash')).toBe(false);
  });

  it('keeps the orb live across running steps and confirms the follow-up at the edge of its reach', () => {
    for (const [gap, hits] of [[130, 2], [171, 2], [172, 0]]) {
      const state = makeFightingState(ZHIYUAN_CONFIG, ZHEFENG_CONFIG);
      const [actor, target] = state.fighters;
      const origin = actor.x;
      target.x = origin + gap;
      const events = advance(state, 4, { specialPressed: true, right: true });
      expect(actor.x).toBe(origin);
      expect(events.map((e) => e.sfx)).toEqual(['spiralCharge']);
      const end = actor.currentMove!.hitboxes[0].endFrame;
      for (let i = 0; i < 25 && actor.stateFrame < end; i++) events.push(...advance(state, 1));
      expect(actor.x - origin).toBeCloseTo(gap === 130 ? 86 : 113.472);
      expect(events.filter((e) => e.sfx === 'spiralHit')).toHaveLength(hits ? 1 : 0);
      expect(state.projectiles).toHaveLength(0);
      advance(state, 35);
      expect(actor.comboCount).toBe(hits);
    }
  });

  it('holds the horizontal cut until the long blade releases a single moving cross', () => {
    for (const facing of [1, -1]) {
      const state = makeFightingState(ZHEFENG_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + facing * 155;
      actor.burstFrames = 3;
      const windup = advance(state, 11, { specialPressed: true });
      expect(windup.some((e) => e.sfx === 'shortSwing')).toBe(true);
      expect(state.projectiles).toHaveLength(0);
      expect(target.hp).toBe(target.config.maxHp);
      advance(state, 1);
      expect(state.projectiles).toHaveLength(1);
      expect(state.projectiles[0]).toMatchObject({ kind: 'getsugaCross', burstActive: true, facing });
      const strike = advance(state, 22);
      expect(strike.filter((e) => e.sfx === 'crossHit')).toHaveLength(1);
      expect(actor.comboCount).toBe(1);
      expect(state.projectiles).toHaveLength(0);
    }
  });

  it.each([
    [0, false, 'windShuriken'], [BURST_FRAMES, false, 'lavaShuriken'], [BURST_FRAMES, true, 'beastShuriken'],
  ] as const)('throws a single charged projectile from the hand (burst %i, down %s)', (burst, down, kind) => {
    const state = makeFightingState(ZHIYUAN_CONFIG);
    const [actor, target] = state.fighters;
    actor.energy = ENERGY_PER_BAR;
    actor.burstFrames = burst;
    target.x = actor.x + 180;
    const charge = advance(state, 1, { superPressed: true, down });
    const move = actor.currentMove!;
    const release = move.projectiles![0].frame;
    charge.push(...advance(state, state.superCutIn.framesLeft + release - 2));
    expect(state.projectiles).toHaveLength(0);
    expect(charge.filter((e) => e.sfx === 'spiralCharge')).toHaveLength(1);
    expect(target.hp).toBe(target.config.maxHp);
    advance(state, 1);
    const center = move.track!.find(([frame]) => frame === release)![1].chakra!.center;
    expect(state.projectiles).toHaveLength(1);
    expect(state.projectiles[0]).toMatchObject({ kind, x: actor.x + center[0], y: actor.y + center[1] });
    const events = advance(state, 16);
    expect(target.state).toBe('hurt');
    expect(state.projectiles[0].holding).toBe(true);
    const x = state.projectiles[0].x;
    for (let i = 0; i < 50 && state.projectiles.length; i++) {
      expect(state.projectiles[0].x).toBe(x);
      events.push(...advance(state, 1));
    }
    expect(events.filter((e) => e.sfx === 'windCut')).toHaveLength(2);
    const finish = down ? 'beastBreak' : burst ? 'lavaBreak' : 'vortexHit';
    expect(events.filter((e) => e.sfx === finish)).toHaveLength(1);
    expect(target.state).toBe('knockdown');
    expect(actor.comboCount).toBe(3);
    expect(target.config.maxHp - target.hp).toBe(down ? 160 : burst ? 131 : 133);
    expect(state.projectiles).toHaveLength(0);
    expect(actor.energy).toBe(0);
    expect(state.assists).toHaveLength(0);
  });

  it('lets a last-moment cross hit resolve after form expiry without confirming a new attack', () => {
    const state = makeFightingState(ZHEFENG_CONFIG, ZHEFENG_CONFIG);
    const [target, actor] = state.fighters;
    actor.x = 846;
    target.x = 66;
    actor.burstFrames = 2;
    const events = advance(state, 1, {}, { superPressed: true });
    for (let i = 0; i < 115 && !state.projectiles[0]?.holding; i++) events.push(...advance(state, 1));
    expect(events.filter((e) => e.sfx === 'crossLock')).toHaveLength(1);
    expect(actor.currentMove).toBeNull();
    const cross = state.projectiles[0];
    expect(cross).toMatchObject({ facing: -1, burstActive: true, holding: true, ownerSlot: 1 });
    const { life, hitCooldown } = cross;
    const spark = state.vfx.find((v) => v.kind === 'edgeSpark')!;
    const stop = state.hitstopFrames;
    expect(advance(state, stop)).toHaveLength(0);
    expect(cross).toMatchObject({ life, hitCooldown });
    expect(spark.frame).toBeGreaterThan(stop);
    expect(actor.comboCount).toBe(1);
    advance(state, hitCooldown - 3);
    const burst = advance(state, 3, {}, { attackPressed: true });
    expect(burst.filter((e) => e.sfx === 'crossHit')).toHaveLength(1);
    expect(actor.moveConnected).toBe(false);
    expect(actor.currentMove?.id).toBe('light1');
    expect(actor.comboCount).toBe(2);
    expect(actor.comboDamage).toBe(126);
    expect(target.hp).toBe(target.config.maxHp - actor.comboDamage);
    expect(target.energy).toBe(108);
    expect(target.vx).toBeLessThan(0);
    expect(target.state).toBe('knockdown');
    expect(state.projectiles).toHaveLength(0);
  });

  it.each([ZHEFENG_CONFIG, ZHIYUAN_CONFIG])('$name cannot trap a guard or detonate on a substituted target', (config) => {
    for (const block of [true, false]) {
      const state = makeFightingState(config);
      const [actor, target] = state.fighters;
      target.x = actor.x + 145;
      actor.burstFrames = 2;
      const events = advance(state, 1, { superPressed: true }, { down: block });
      for (let i = 0; i < 100 && (target.hp === target.config.maxHp || state.hitstopFrames); i++) {
        events.push(...advance(state, 1, {}, { down: block }));
      }
      expect(target.state).toBe(block ? 'block' : 'hurt');
      expect(state.projectiles).toHaveLength(block ? 0 : 1);
      const hp = target.hp;
      events.push(...advance(state, 60, {}, { down: block, dashPressed: !block }));
      expect(state.projectiles).toHaveLength(0);
      expect(target.hp).toBe(hp);
      expect(actor.comboCount).toBe(block ? 0 : 1);
      expect(events.filter((e) => e.sfx === 'block')).toHaveLength(block ? 1 : 0);
      expect(events.some((e) => e.sfx === 'crossHit' || e.sfx === 'lavaBreak')).toBe(false);
    }
  });

  it('ends the wind field on separation, rescue or time up, with no delayed damage', () => {
    for (const exit of ['separation', 'rescue', 'timeout']) {
      const state = makeFightingState(ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      target.x = actor.x + 60;
      advance(state, 1, { superPressed: true });
      for (let i = 0; i < 80 && (!state.projectiles[0]?.holding || state.hitstopFrames); i++) advance(state, 1);
      const projectile = state.projectiles[0];
      expect(projectile.holding).toBe(true);
      const { x, y } = projectile;
      if (exit === 'separation') {
        target.x += 9;
        advance(state, 3);
        expect(state.projectiles[0]).toMatchObject({ x, y });
        target.x += 50;
      }
      if (exit === 'timeout') state.roundTimerFrames = 1;
      const events = advance(state, 70, {}, { assistPressed: exit === 'rescue' });
      expect(events.some((e) => e.sfx === 'vortexHit')).toBe(false);
      expect(state.projectiles).toHaveLength(0);
      expect(actor.comboCount).toBe(exit === 'rescue' ? 2 : 1);
      if (exit === 'rescue') expect(actor.hp).toBeLessThan(actor.config.maxHp);
      if (exit === 'timeout') {
        expect(state.phase).toBe('ko_slowmo');
        advance(state, 220);
        expect(state.roundNumber).toBe(2);
        expect(state.fighters[1].hp).toBe(target.config.maxHp);
        expect(state.vfx).toHaveLength(0);
      }
    }
  });

  it('does not throw or play an impact when a wind-up is interrupted', () => {
    const state = makeFightingState(ZHIYUAN_CONFIG, ZHEFENG_CONFIG);
    const [actor, target] = state.fighters;
    target.x = actor.x + 38;
    advance(state, 1, { superPressed: true });
    advance(state, state.superCutIn.framesLeft + 7);
    const events = advance(state, 40, {}, { attackPressed: true });
    expect(events).toContainEqual({ type: 'cancelCharge', slot: 0 });
    expect(events.some((e) => e.sfx === 'shurikenThrow' || e.sfx === 'vortexHit')).toBe(false);
    expect(target.hp).toBe(target.config.maxHp);
  });

  it.each([
    { config: ZHEFENG_CONFIG, hits: 2, damage: 274, finish: 'skyCut' },
    { config: ZHIYUAN_CONFIG, hits: 4, damage: 272, finish: 'sageCrash' },
  ])('$config.name can catch a jump at opening distance with the three-bar up super', ({ config, hits, damage, finish }) => {
    const state = makeFightingState(config, ZHIYUAN_CONFIG);
    const [caster, target] = state.fighters;
    caster.energy = MAX_ENERGY;
    advance(state, 1, { up: true, superPressed: true });
    advance(state, state.superCutIn.framesLeft);
    const events = advance(state, 1, {}, { jumpPressed: true });
    for (let n = 0; n < 100 && target.state !== 'knockdown'; n++) {
      const hp = target.hp;
      events.push(...advance(state, 1));
      if (target.hp < hp && caster.comboCount === 1) expect(target.y).toBeLessThan(GROUND_Y - 50);
    }
    expect(caster.comboCount).toBe(hits);
    expect(caster.comboDamage).toBe(damage);
    expect(target.state).toBe('knockdown');
    expect(events.filter((e) => e.sfx === finish)).toHaveLength(1);
    expect(caster.energy).toBe(0);
    expect(caster.burstFrames).toBe(0);
    expect(state.assists).toHaveLength(0);
  });

  it.each([ZHEFENG_CONFIG, ZHIYUAN_CONFIG])('$name marks a fixed landing, not the retreating defender', (config) => {
    const state = makeFightingState(config, ZHIYUAN_CONFIG);
    const [caster, target] = state.fighters;
    const mark = target.x;
    caster.energy = MAX_ENERGY;
    const events = advance(state, 135, { superPressed: true, up: true }, { right: true });
    expect(caster.target?.x).toBe(mark);
    expect(target.hp).toBe(target.config.maxHp);
    expect(caster.comboCount).toBe(0);
    expect(events.some((e) => e.sfx === 'skyCut' || e.sfx === 'sageCrash')).toBe(false);
  });

  it('launches the royal crescent from either side and lets a substitution escape the delayed rupture', () => {
    for (const escape of [false, true]) {
      const state = makeFightingState(ZHEFENG_CONFIG, ZHEFENG_CONFIG);
      const [target, caster] = state.fighters;
      caster.energy = MAX_ENERGY;
      advance(state, 1, {}, { superPressed: true, down: true });
      for (let n = 0; n < 120 && (!caster.moveConnected || state.hitstopFrames); n++) advance(state, 1);
      expect(state.projectiles[0]).toMatchObject({ kind: 'royalGetsuga', facing: -1, ownerSlot: 1, holding: true });
      expect(target.state).toBe('hurt');
      const events = advance(state, 28, { dashPressed: escape });
      expect(events.some((e) => e.sfx === 'royalBreak')).toBe(!escape);
      expect(caster.comboCount).toBe(escape ? 1 : 2);
      expect(target.config.maxHp - target.hp).toBe(escape ? 68 : 274);
      expect(state.projectiles).toHaveLength(0);
      expect(caster.energy).toBe(0);
      expect(caster.burstFrames).toBe(0);
    }
  });

  it('throws eight independent clone blades and one finisher at the marked spot without spending assist', () => {
    for (const evade of [false, true]) {
      const state = makeFightingState(ZHIYUAN_CONFIG, ZHEFENG_CONFIG);
      const [caster, target] = state.fighters;
      caster.energy = MAX_ENERGY;
      advance(state, 1, { down: true, superPressed: true });
      advance(state, state.superCutIn.framesLeft + VOLLEY_RELEASE - 1);
      expect(state.projectiles).toHaveLength(9);
      expect(new Set(state.projectiles.map((p) => p.volley?.from[0])).size).toBe(9);
      expect(state.projectiles.every((p) => p.sourceMove === caster.moveSerial && !p.burstActive)).toBe(true);
      expect(target.hp).toBe(target.config.maxHp);
      const events = advance(state, 70, {}, { dashPressed: evade, right: evade });
      expect(events.filter((e) => e.sfx === 'tailHit')).toHaveLength(evade ? 0 : 8);
      expect(events.filter((e) => e.sfx === 'tailStorm')).toHaveLength(evade ? 0 : 1);
      expect(caster.comboCount).toBe(evade ? 0 : 9);
      expect(target.config.maxHp - target.hp).toBe(evade ? 0 : 262);
      expect(caster.assistGauge).toBe(MAX_ASSIST_GAUGE);
      expect(caster.energy).toBe(0);
      expect(caster.burstFrames).toBe(0);
      expect(state.projectiles).toHaveLength(0);
    }
  });

  it('keeps only the blades already in flight when the thrower is interrupted mid-volley', () => {
    const state = makeFightingState(ZHIYUAN_CONFIG, ZHEFENG_CONFIG);
    const [caster, target] = state.fighters;
    target.x = caster.x + 40;
    caster.energy = MAX_ENERGY;
    advance(state, 1, { down: true, superPressed: true });
    advance(state, state.superCutIn.framesLeft + VOLLEY_CAST - 1);
    const first = state.projectiles[0];
    advance(state, target.config.moves.light1.hitboxes[0].startFrame, {}, { attackPressed: true });
    expect(caster.state).toBe('hurt');
    expect(state.projectiles).toContain(first);
    const released = state.projectiles.length;
    expect(released).toBeGreaterThan(0);
    expect(released).toBeLessThan(9);
    const events = advance(state, 85);
    expect(events.filter((e) => e.sfx === 'tailHit')).toHaveLength(released);
    expect(events.some((e) => e.sfx === 'shurikenThrow' || e.sfx === 'tailStorm')).toBe(false);
    expect(state.projectiles).toHaveLength(0);
  });

  it.each([ZHEFENG_CONFIG, ZHIYUAN_CONFIG])('$name cannot force a three-bar detonation through guard or interrupted wind-up', (config) => {
    for (const block of [false, true]) {
      const state = makeFightingState(config, ZHEFENG_CONFIG);
      const [caster, target] = state.fighters;
      caster.energy = MAX_ENERGY;
      if (!block) target.x = caster.x + 40;
      advance(state, 1, { down: true, superPressed: true });
      advance(state, state.superCutIn.framesLeft + 32);
      const events = advance(state, 150, {}, { down: block, attackPressed: !block });
      if (block) {
        expect(events.some((e) => e.sfx === 'block')).toBe(true);
        expect(target.config.maxHp - target.hp).toBe(config === ZHEFENG_CONFIG ? 38 : 36);
      } else {
        expect(events).toContainEqual({ type: 'cancelCharge', slot: 0 });
        expect(target.hp).toBe(target.config.maxHp);
        expect(events.some((e) => e.sfx === 'royalLaunch' || e.sfx === 'volleyThrow')).toBe(false);
      }
      expect(events.some((e) => e.sfx === 'royalBreak' || e.sfx === 'tailStorm')).toBe(false);
      expect(caster.comboCount).toBe(0);
      expect(state.projectiles).toHaveLength(0);
    }
  });

  it('cancels a visible echo on interruption and does not home in on a retreating target', () => {
    const duel = makeFightingState(ZHIYUAN_CONFIG, ZHEFENG_CONFIG);
    const [actor, target] = duel.fighters;
    target.x = actor.x + 38;
    advance(duel, 3, { specialPressed: true }, { attackPressed: true });
    expect(echoActor(actor, actor.currentMove!.hitboxes[0])).not.toBeNull();
    const events = advance(duel, 32);
    expect(target.hp).toBe(target.config.maxHp);
    expect(actor.hp).toBeLessThan(actor.config.maxHp);
    expect(events.some((e) => e.sfx?.startsWith('echo'))).toBe(false);

    const retreat = makeFightingState(ZHIYUAN_CONFIG);
    retreat.fighters[1].x = retreat.fighters[0].x + 68;
    const missed = advance(retreat, 30, { specialPressed: true }, { right: true });
    expect(missed.map((e) => e.sfx)).toEqual(['echoIn', 'echoStep', 'echoOut']);
    expect(retreat.fighters[0].comboCount).toBe(0);
  });

  it('keeps the rear kick in range after two point-blank normals, facing either way', () => {
    for (const left of [false, true]) {
      const state = makeFightingState(ZHIYUAN_CONFIG, ZHIYUAN_CONFIG);
      const [actor, target] = state.fighters;
      actor.burstFrames = BURST_FRAMES;
      target.x = actor.x + (left ? -34 : 34);
      advance(state, 9, { attackPressed: true });
      advance(state, 10, { attackPressed: true });
      const events = advance(state, 32, { specialPressed: true, left, right: !left });
      expect(events.filter((event) => event.sfx === 'spiralFinish')).toHaveLength(1);
      advance(state, state.hitstopFrames);
      advance(state, 12, { attackPressed: true, up: true });
      expect(actor.comboCount).toBe(5);
      expect(target.grounded).toBe(false);
    }
  });

  it.each([ZHEFENG_CONFIG, ZHIYUAN_CONFIG])('$name can launch after the full forward skill in either form', (config) => {
    for (const burst of [0, BURST_FRAMES]) {
      const state = makeFightingState(config);
      const [actor, target] = state.fighters;
      target.x = actor.x + 56;
      actor.burstFrames = burst;
      advance(state, 1, { right: true, specialPressed: true });
      for (let i = 0; i < 60 && (state.hitstopFrames || actor.stateFrame < actor.currentMove!.launcherCancelFrame!); i++) advance(state, 1);
      const count = actor.comboCount;
      expect(count).toBe(config === ZHEFENG_CONFIG && !burst ? 1 : 2);
      advance(state, 12, { attackPressed: true, up: true });
      expect(actor.comboCount).toBe(count + 1);
      expect(target.grounded).toBe(false);
    }
  });

  it.each([YANWU_CONFIG, XINGKAI_CONFIG])('$name carries the rush into a launcher even at midrange', (config) => {
    for (const side of [-1, 1]) {
      const state = makeFightingState(config);
      const [p1, p2] = state.fighters;
      p2.x = p1.x + side * 104;
      advance(state, 11, { specialPressed: true });
      advance(state, 1, { right: side > 0, left: side < 0, specialPressed: true });
      for (let i = 0; i < 30 && (!p1.moveConnected || state.hitstopFrames || p1.stateFrame < 6); i++) advance(state, 1);
      expect(p1.comboCount).toBe(2);
      advance(state, 14, { up: true, attackPressed: true });
      expect(p1.comboCount).toBe(config === YANWU_CONFIG ? 4 : 3);
      expect(p2.grounded).toBe(false);
    }
  });

  it('reduces damage on S-block and breaks guard on S+J heavy guard-break attack', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 436;

    // P2 holds down to block light attack
    advance(state, 2, {}, { down: true });
    expect(p2.state).toBe('block');
    const hpBefore = p2.hp;
    advance(state, 12, { attack: true, attackPressed: true }, { down: true });
    const chipTaken = hpBefore - p2.hp;
    expect(chipTaken).toBeGreaterThan(0);
    expect(chipTaken).toBeLessThan(12);

    // Wait recovery, then P1 uses S+J guard break
    advance(state, 15, {}, { down: true });
    const hpBeforeBreak = p2.hp;
    const events = advance(state, 18, { down: true, attack: true, attackPressed: true }, { down: true });
    expect(events.some((e) => e.sfx === 'guardBreak')).toBe(true);
    expect(hpBeforeBreak - p2.hp).toBeGreaterThan(40);
    expect(p2.state).toBe('hurt');
  });

  it('allows substitution escape behind opponent when pressing dash during hitstun with enough stamina', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 434;

    // P1 hits P2 into hitstun
    advance(state, 10, { attack: true, attackPressed: true });
    expect(p2.state).toBe('hurt');
    expect(p2.x).toBeGreaterThan(p1.x);

    // P2 presses L/3 substitution!
    p2.stamina = 80;
    advance(state, 2, {}, { dash: true, dashPressed: true });
    expect(p2.x).toBeLessThan(p1.x);
    expect(p2.invulnFrames).toBeGreaterThan(10);
    expect(p2.stamina).toBeLessThan(40);
  });

  it('summons assist on O/6, consumes assist gauge, and fires assist projectiles', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p1.x = 360;
    p2.x = 460;
    p1.assistGauge = MAX_ASSIST_GAUGE;

    const events = advance(state, 2, { assist: true, assistPressed: true });
    expect(p1.assistGauge).toBe(ASSIST_PER_BAR);
    expect(p1.energy).toBe(100);
    expect(state.assists.length).toBe(1);
    expect(events.some((e) => e.type === 'sfx' && e.sfx === 'assistCall')).toBe(true);

    // Advance past actionFrame so wind blades spawn and hit P2
    const hpBefore = p2.hp;
    advance(state, 40);
    expect(p2.hp).toBeLessThan(hpBefore);
  });

  it('delays recharge after spending two bars and keeps practice slower than repeated calls', () => {
    for (const mode of ['pvp', 'training'] as const) {
      const state = makeFightingState();
      state.mode = mode;
      const [p1, p2] = state.fighters;
      p1.x = STAGE_LEFT;
      p2.x = STAGE_RIGHT;
      advance(state, 120, { assistPressed: true });
      expect(p1.assistGauge).toBe(ASSIST_PER_BAR);
      advance(state, mode === 'training' ? 180 : 480, { assistPressed: true });
      expect(state.assists).toHaveLength(0);
      expect(p1.assistGauge).toBeLessThan(2 * ASSIST_PER_BAR);
      advance(state, 20);
      expect(p1.assistGauge).toBe(2 * ASSIST_PER_BAR);
      advance(state, 1, { assistPressed: true });
      expect(p1.assistGauge).toBe(0);
      expect(state.assists).toHaveLength(1);
    }
  });

  it.each([false, true])('requires all three assist bars during hit or block stun (blocking=%s)', (blocking) => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p2.x = p1.x + 34;
    p2.assistGauge = 2 * ASSIST_PER_BAR;
    p2.assistDelay = 120;
    advance(state, 9, { attackPressed: true }, { down: blocking });
    expect(p2.assistGauge).toBe(2 * ASSIST_PER_BAR);
    advance(state, 1, {}, { assistPressed: true });
    expect(state.assists).toHaveLength(0);
    expect(p2.assistGauge).toBe(2 * ASSIST_PER_BAR);
    p2.assistGauge = MAX_ASSIST_GAUGE;
    advance(state, 1, {}, { assistPressed: true });
    expect(p2.assistGauge).toBe(0);
    expect(state.assists).toHaveLength(1);
  });

  it.each([YANWU_CONFIG, XINGKAI_CONFIG])('$name resolves forward, back and down-forward on either side', (config) => {
    for (const swapped of [false, true]) {
      const forward = { left: swapped, right: !swapped };
      const back = { left: !swapped, right: swapped };
      const start = () => {
        const state = makeFightingState(config);
        if (swapped) state.fighters[0].x = state.fighters[1].x + 100;
        return state;
      };
      for (const diagonal of [true, false]) {
        const state = start();
        advance(state, 2, { down: true });
        if (diagonal) advance(state, 2, { down: true, ...forward });
        advance(state, 1, { ...forward, specialPressed: true });
        expect(state.fighters[0].currentMove?.id).toBe('specialMotion');
      }
      const rolled = start();
      advance(rolled, 1, { down: true });
      advance(rolled, 1, { down: true, ...forward, specialPressed: true });
      expect(rolled.fighters[0].currentMove?.id).toBe('specialMotion');
      const expired = start();
      advance(expired, 25, { down: true });
      advance(expired, 1, { ...forward, specialPressed: true });
      expect(expired.fighters[0].currentMove?.id).toBe('specialForward');
      const retreat = start();
      advance(retreat, 1, { ...back, specialPressed: true });
      expect(retreat.fighters[0].currentMove?.id).toBe('specialBack');
    }
  });

  it('does not let an old projectile confirm a new melee attack', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p2.x = p1.x + 175;
    advance(state, 24, { specialPressed: true });
    advance(state, 8, { attackPressed: true });
    expect(p2.hp).toBeLessThan(p2.config.maxHp);
    expect(p1.currentMove?.id).toBe('light1');
    expect(p1.moveConnected).toBe(false);
  });

  it.each([YANWU_CONFIG, XINGKAI_CONFIG])('$name can hand a two-hit string to either assist and take it back', (config) => {
    for (const assist of [XUANFENG_ASSIST, PANYAN_ASSIST]) {
      const state = makeFightingState(config);
      const [p1, p2] = state.fighters;
      p1.assistConfig = assist;
      p2.x = p1.x + 34;
      advance(state, 10, { attackPressed: true });
      advance(state, 1, { attackPressed: true, assistPressed: true });
      for (let i = 0; i < 40 && (!p1.assistLinkFrames || state.hitstopFrames); i++) advance(state, 1);
      expect(p1.assistLinkFrames).toBeGreaterThan(0);
      expect(p2.state).toBe('hurt');
      expect(p2.stunFrames).toBeGreaterThan(0);
      advance(state, 19, { right: true, specialPressed: true });
      expect(p1.currentMove?.id).toBe('specialForward');
      expect(p1.moveConnected).toBe(true);
      expect(p1.comboCount).toBeGreaterThanOrEqual(4);
    }
  });

  it('ends repeated starters at the wall without cutting off a single multihit skill', () => {
    const state = makeFightingState(XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.x = STAGE_RIGHT - 34;
    p2.x = STAGE_RIGHT;
    advance(state, 31, { right: true, specialPressed: true });
    expect(p1.comboCount).toBe(2);
    advance(state, 12, { right: true, specialPressed: true });
    expect(p2.state).toBe('knockdown');
    expect(p1.comboCount).toBe(3);
  });

  it('keeps the last frame of hitstun in the same combo until the defender can act', () => {
    const state = makeFightingState(XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.x = STAGE_RIGHT - 34;
    p2.x = STAGE_RIGHT;
    advance(state, 1, { down: true });
    advance(state, 39, { right: true, specialPressed: true });
    advance(state, 1, { down: true });
    advance(state, 5, { right: true, specialPressed: true });
    expect(p1.comboCount).toBe(4);
    expect(p2.state).toBe('knockdown');
  });

  it('reserves meter for directional supers both on startup and during a cancel', () => {
    for (const energy of [0, 100, 200, 299]) {
      for (const direction of [{ up: true }, { down: true }]) {
        const state = makeFightingState();
        const [p1] = state.fighters;
        p1.energy = energy;
        advance(state, 1, { ...direction, superPressed: true });
        expect(p1.currentMove).toBeNull();
        expect(p1.energy).toBe(energy);
        expect(state.banners[0]?.text).toContain('3 格');
        advance(state, 8, { attackPressed: true });
        advance(state, 1, { ...direction, superPressed: true });
        expect(p1.currentMove?.id).toBe('light1');
        expect(p1.energy).toBe(energy);
        if (energy >= 100) {
          advance(state, 1, { superPressed: true });
          expect(p1.currentMove?.id).toBe('super1');
          expect(p1.energy).toBe(energy - 100);
        }
      }
    }
  });

  it('keeps both buffered super directions when players release the keys during hitstop', () => {
    const keyboard = new EventTarget();
    vi.stubGlobal('window', keyboard);
    const input = new InputManager('compact');
    input.attach();
    try {
      const state = makeFightingState();
      state.hitstopFrames = 7;
      const keys = (type: string) => {
        for (const code of ['KeyW', 'KeyT', 'ArrowDown', 'KeyI']) {
          keyboard.dispatchEvent(Object.assign(new Event(type), { code }));
        }
      };
      keys('keydown');
      for (let i = 0; i < 15; i++) {
        if (i === 1) keys('keyup');
        const freeze = state.hitstopFrames > 0;
        stepMatch(state, [input.pollSlot(0, freeze), input.pollSlot(1, freeze)], (slot, key) => input.consumeBuffer(slot, key));
      }
      expect(state.banners).toHaveLength(2);
      for (const f of state.fighters) {
        expect(f.currentMove).toBeNull();
        expect(f.energy).toBe(100);
      }
    } finally {
      input.detach();
      vi.unstubAllGlobals();
    }
  });

  it('charges, blinks behind the target and fires at close range without a guaranteed hit through guard', () => {
    const state = makeFightingState(YANWU_CONFIG, XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.x = 340;
    p2.x = 480;
    p1.energy = MAX_ENERGY;

    advance(state, 1, { up: true, superBtn: true, superPressed: true });
    expect(state.superCutIn.active).toBe(true);
    expect(p1.currentMove?.id).toBe('superUp');
    expect(p1.energy).toBe(0);
    expect(p1.x).toBe(340);
    advance(state, 35);
    expect(p1.x).toBeGreaterThan(p2.x);
    expect(p1.facing).toBe(-1);
    expect(p2.hp).toBe(p2.config.maxHp);
    advance(state, 50);
    expect(p1.comboCount).toBe(4);
    expect(p2.x).toBeLessThan(480);

    const blocked = makeFightingState();
    blocked.fighters[0].energy = MAX_ENERGY;
    blocked.fighters[1].x = blocked.fighters[0].x + 70;
    advance(blocked, 70, { up: true, superPressed: true }, { down: true });
    expect(blocked.fighters[0].comboCount).toBe(0);
    expect(blocked.fighters[1].hp).toBe(blocked.fighters[1].config.maxHp - 24);
  });

  it('aims the falling core at the original location, allowing the defender to escape', () => {
    for (const dodge of [true, false]) {
      const state = makeFightingState();
      const [p1, p2] = state.fighters;
      p1.energy = MAX_ENERGY;
      p2.x = p1.x + 120;
      advance(state, 1, { down: true, superPressed: true });
      expect(p1.currentMove?.id).toBe('superDown');
      expect(p1.energy).toBe(0);
      advance(state, 100, {}, { right: dodge });
      if (dodge) expect(p2.hp).toBe(p2.config.maxHp);
      else expect(p1.comboCount).toBeGreaterThan(1);
    }
  });

  it('combines ten rapid fist hits and a final knockdown, not a stream of projectiles', () => {
    const state = makeFightingState(XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.energy = MAX_ENERGY;
    advance(state, 70, { up: true, superPressed: true });
    expect(p1.energy).toBe(0);
    expect(p1.comboCount).toBe(10);
    expect(state.projectiles).toHaveLength(0);
    advance(state, 10);
    expect(p1.comboCount).toBe(11);
    expect(p2.state).toBe('knockdown');
  });

  it.each([1, -1])('launches the meteor volley from alternating fists when facing %i', (side) => {
    const state = makeFightingState(XINGKAI_CONFIG);
    state.mode = 'training';
    const [actor, target] = state.fighters;
    if (side < 0) [actor.x, target.x] = [target.x, actor.x];
    const hands: string[] = [];
    advance(state, 1, { superPressed: true });
    const track = actor.currentMove!.track!;
    for (let i = 0; i < 130 && actor.currentMove; i++) {
      const events = advance(state, 1);
      if (!events.some(event => event.type === 'release')) continue;
      const pose = track[poseIndex(track, actor.stateFrame)][1];
      const lead = pose.hand[0] > pose.offHand[0] ? 'hand' : 'offHand';
      const [x, y] = pose[lead];
      const shot = state.projectiles.at(-1)!;
      expect(shot.x).toBeCloseTo(actor.x + side * x);
      expect(shot.y).toBeCloseTo(actor.y + y);
      hands.push(lead);
    }
    expect(hands).toEqual(['hand', 'offHand', 'hand', 'offHand', 'hand']);
    expect(actor.comboCount).toBe(5);
  });

  it.each([false, true])('only carries a confirmed grab and releases on substitution (awakened=%s)', (awakened) => {
    for (const route of ['miss', 'escape', 'slam']) {
      const state = makeFightingState(XINGKAI_CONFIG);
      const [p1, p2] = state.fighters;
      if (route !== 'miss') p2.x = p1.x + 42;
      p1.burstFrames = awakened ? BURST_FRAMES : 0;
      p1.energy = awakened ? ENERGY_PER_BAR : MAX_ENERGY;
      advance(state, 1, { down: true, superPressed: true });
      const apex = (GRAB_END + THROW_IMPACT) / 2;
      for (let i = 0; i < 70 && p1.currentMove && p1.stateFrame < apex; i++) advance(state, 1);
      expect(p1.energy).toBe(0);
      if (route !== 'miss') {
        expect(p1.y).toBeLessThan(GROUND_Y - 60);
        expect(p2.y).toBeLessThan(GROUND_Y - 60);
      }
      const hpOnGrab = p2.hp;
      advance(state, 70, {}, { dashPressed: route === 'escape' });
      if (route === 'miss') expect(p2.hp).toBe(p2.config.maxHp);
      if (route === 'escape') expect(p2.hp).toBe(awakened ? hpOnGrab : p2.config.maxHp - 38);
      if (route === 'slam') expect(p2.hp).toBeLessThan(awakened ? hpOnGrab - 100 : p2.config.maxHp - 225);
      expect(p1.grounded && p2.grounded).toBe(true);
    }
  });

  it('cancels a charging core when the caster is interrupted', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p2.x = p1.x + 35;
    p1.energy = MAX_ENERGY;
    advance(state, 23, { down: true, superPressed: true });
    advance(state, 11, {}, { down: true, attackPressed: true });
    expect(p1.state).toBe('hurt');
    expect(p1.currentMove).toBeNull();
    advance(state, 85);
    expect(p2.hp).toBe(p2.config.maxHp);
  });

  it('keeps J+K burst liberation separate from the directional supers', () => {
    const stateBurst = makeFightingState(XINGKAI_CONFIG, YANWU_CONFIG);
    const x1 = stateBurst.fighters[0];
    x1.energy = MAX_ENERGY;
    advance(stateBurst, 1, { attack: true, jump: true, attackPressed: true, jumpPressed: true });
    expect(x1.currentMove?.id).toBe('burst');
    expect(x1.burstFrames).toBeGreaterThan(500);
    expect(x1.energy).toBe(0);
  });

  it.each(FIGHTER_ROSTER)('$name spends one bar per awakened super without ending or extending the form', (config) => {
    const state = makeFightingState(config);
    const [p1, p2] = state.fighters;
    p2.invulnFrames = 1000;
    p1.energy = MAX_ENERGY;
    advance(state, 65, { attack: true, jump: true, jumpPressed: true });
    expect(p1.energy).toBe(0);
    expect(p1.burstFrames).toBeGreaterThan(0);
    p1.energy = 99;
    for (const direction of ['up', 'down'] as const) {
      advance(state, 1, { [direction]: true, superPressed: true });
      expect(p1.currentMove).toBeNull();
      expect(p1.energy).toBe(99);
      expect(state.banners[0].text).toContain('1 格');
    }
    p1.energy = 200;
    for (const direction of ['up', 'down'] as const) {
      const before = p1.burstFrames;
      advance(state, 1, { [direction]: true, superPressed: true });
      expect(p1.currentMove).toBe(config.awakened.moves[direction === 'up' ? 'superUp' : 'superDown']);
      expect(p1.energy).toBe(direction === 'up' ? 100 : 0);
      expect(p1.burstFrames).toBe(before - 1);
      advance(state, state.superCutIn.framesLeft);
      expect(p1.burstFrames).toBe(before - 1);
      advance(state, 90);
      expect(p1.burstFrames).toBe(before - 91);
    }
    advance(state, p1.burstFrames);
    p1.energy = 299;
    advance(state, 1, { up: true, superPressed: true });
    expect(p1.currentMove).toBeNull();
    expect(p1.energy).toBe(299);
    expect(state.banners[0].text).toContain('3 格');
    p1.energy = MAX_ENERGY;
    advance(state, 1, { up: true, superPressed: true });
    expect(p1.currentMove).toBe(config.moves.superUp);
    expect(p1.energy).toBe(0);
  });

  it.each(FIGHTER_ROSTER)('$name uses the active kit on confirms, independently in a mirror match', (config) => {
    const state = makeFightingState(config, config);
    const [p1, p2] = state.fighters;
    p2.x = p1.x + 34;
    p1.burstFrames = 80;
    advance(state, 11, { attackPressed: true });
    expect(p1.currentMove).toBe(config.awakened.moves.light1);
    expect(p1.moveConnected).toBe(true);
    p1.energy = 100;
    advance(state, 1, { down: true, superPressed: true });
    expect(p1.currentMove).toBe(config.awakened.moves.superDown);
    expect(p1.energy).toBe(0);
    expect(p2.burstFrames).toBe(0);
    expect(p2.useAltPalette).toBe(true);
  });

  it('lets an awakened salvo finish across expiry, then uses the normal follow-up', () => {
    const state = makeFightingState();
    const [p1] = state.fighters;
    p1.burstFrames = 2;
    advance(state, 1, { specialPressed: true });
    advance(state, 10, { specialPressed: true, right: true });
    expect(p1.burstFrames).toBe(0);
    expect(p1.currentMove).toBe(YANWU_CONFIG.awakened.moves.specialNeutral);
    expect(state.projectiles.map((p) => p.burstActive)).toEqual([true, true]);
    advance(state, 1);
    expect(p1.currentMove).toBe(YANWU_CONFIG.moves.waveRush);
    expect(p1.moveAwakened).toBe(false);
  });

  it('releases one golden arrow that cannot confirm a later punch', () => {
    const state = makeFightingState(XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.x = 120;
    p2.x = 790;
    p1.burstFrames = 100;
    advance(state, 1, { superPressed: true });
    for (let i = 0; i < 90 && p1.currentMove; i++) advance(state, 1);
    expect(state.projectiles).toMatchObject([{ kind: 'goldArrow', burstActive: true }]);
    expect(p2.hp).toBe(p2.config.maxHp);
    advance(state, 1, { attackPressed: true });
    advance(state, 8);
    expect(p1.comboCount).toBe(1);
    expect(p2.state).toBe('knockdown');
    expect(p1.currentMove?.id).toBe('light1');
    expect(p1.moveConnected).toBe(false);
    expect(state.projectiles).toHaveLength(0);
  });

  it.each([
    { config: XINGKAI_CONFIG, awake: true, input: {} },
    { config: YAOLEI_CONFIG, awake: false, input: { down: true } },
    { config: SIHENG_CONFIG, awake: false, input: { up: true } },
  ])('interrupts the charge of $config.name before the shot fires', ({ config, awake, input }) => {
    const state = makeFightingState(config, YANWU_CONFIG);
    const [actor, other] = state.fighters;
    actor.energy = MAX_ENERGY;
    actor.burstFrames = awake ? BURST_FRAMES : 0;
    other.x = actor.x + 34;
    const opening = advance(state, 1, { ...input, superPressed: true });
    opening.push(...advance(state, state.superCutIn.framesLeft + 8));
    expect(opening.some(e => e.charge && e.slot === actor.slot)).toBe(true);
    const result = advance(state, 85, {}, { attackPressed: true });
    expect(result.some(e => e.type === 'cancelCharge' && e.slot === actor.slot)).toBe(true);
    expect(other.hp).toBe(other.config.maxHp);
    expect(state.projectiles).toHaveLength(0);
  });

  it('fires from the crossed arms in either facing; the same early jump clears only the low ray', () => {
    for (const facing of [-1, 1]) {
      for (const low of [false, true]) {
        const state = makeFightingState(YAOLEI_CONFIG, YANWU_CONFIG);
        const [actor, target] = state.fighters;
        actor.x = 460;
        target.x = actor.x + facing * 130;
        actor.burstFrames = low ? BURST_FRAMES : 0;
        actor.energy = MAX_ENERGY;
        advance(state, 1, { down: true, superPressed: true });
        const move = actor.currentMove!;
        const release = move.projectiles![0].frame;
        advance(state, state.superCutIn.framesLeft + release - actor.stateFrame - 3);
        expect(state.projectiles).toHaveLength(0);
        advance(state, 3, {}, { jumpPressed: true });
        const pose = move.track![poseIndex(move.track!, actor.stateFrame)][1];
        const box = getProjectileRect(state.projectiles[0]);
        expect(facing > 0 ? box.x : box.x + box.w).toBe(actor.x + facing * pose.hand[0]);
        expect(box.y + box.h / 2).toBe(actor.y + pose.hand[1]);
        expect(target.hp < target.config.maxHp).toBe(!low);
      }
    }
  });

  it('stops both water finishers at their starting mark rather than carrying the blade after a retreat', () => {
    for (const direction of ['up', 'down'] as const) {
      for (const retreat of [false, true]) {
        const state = makeFightingState(MINGLV_CONFIG, ZHIYUAN_CONFIG);
        const [actor, target] = state.fighters;
        const mark = target.x;
        actor.energy = MAX_ENERGY;
        advance(state, 1, { [direction]: true, superPressed: true });
        const events = advance(state, 140, {}, { right: retreat });
        expect(actor.x).toBeLessThan(mark);
        expect(actor.x).toBeGreaterThan(mark - 45);
        expect(events.some(e => e.sfx === 'nichirinHit')).toBe(!retreat);
        expect(actor.comboCount).toBe(retreat ? 0 : direction === 'up' ? 2 : 5);
      }
    }
  });

  it('pulls with Blue and repels with Red after a side switch, measuring the target, not the caster', () => {
    for (const facing of [-1, 1]) {
      for (const repel of [false, true]) {
        const state = makeFightingState(SIHENG_CONFIG);
        const [actor, target] = state.fighters;
        const start = actor.x + facing * 120;
        target.x = start;
        advance(state, 32, { specialPressed: true, left: repel && facing > 0, right: repel && facing < 0 });
        expect(actor.comboCount).toBe(1);
        expect(Math.sign((target.x - start) * facing)).toBe(repel ? 1 : -1);
      }
    }
  });

  it('only finishes the domain on a trapped opponent; guard, escape and rescue prevent the second hit', () => {
    for (const route of ['stay', 'guard', 'walk', 'substitute', 'assist']) {
      const state = makeFightingState(SIHENG_CONFIG);
      const [actor, target] = state.fighters;
      actor.energy = MAX_ENERGY;
      if (route === 'assist') target.x = actor.x + 60;
      target.assistGauge = MAX_ASSIST_GAUGE;
      const defense = { right: route === 'walk', down: route === 'guard' };
      advance(state, 1, { down: true, superPressed: true }, defense);
      const close = actor.currentMove!.hitboxes[0].startFrame;
      advance(state, state.superCutIn.framesLeft + close - actor.stateFrame, {}, defense);
      if (route === 'walk') expect(target.hp).toBe(target.config.maxHp);
      else if (route === 'guard') expect(target.state).toBe('block');
      else expect(target.state).toBe('hurt');
      const hp = target.hp;
      advance(state, state.hitstopFrames);
      advance(state, 70, {}, { dashPressed: route === 'substitute', assistPressed: route === 'assist' });
      if (route === 'stay') expect(target.hp).toBeLessThan(hp);
      else expect(target.hp).toBe(hp);
    }
  });

  it('completes best-of-3 match properly after two round KOs', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 432;
    p2.hp = 20;
    p1.burstFrames = BURST_FRAMES;

    // KO Round 1
    advance(state, 15, { attack: true, attackPressed: true });
    expect(state.phase).toBe('ko_slowmo');
    expect(state.wins[0]).toBe(1);

    // Let slow-mo + round_end + round 2 intro finish
    advance(state, 300);
    expect(state.roundNumber).toBe(2);
    expect(state.phase).toBe('fighting');
    expect(state.fighters[0].burstFrames).toBe(0);

    // KO Round 2 -> Match Over!
    state.fighters[0].x = 400;
    state.fighters[1].x = 432;
    state.fighters[1].hp = 20;
    advance(state, 15, { attack: true, attackPressed: true });
    advance(state, 90);
    expect(state.wins[0]).toBe(2);
    expect(state.phase).toBe('match_over');
    expect(state.winnerSlot).toBe(0);
  });

  it('ensures zero key conflicts between P1 and P2 in both 6-button control layouts', () => {
    for (const layout of Object.values(CONTROL_LAYOUTS)) {
      const p1Codes = new Set(Object.values(layout.bindings[0]).flat());
      const p2Codes = new Set(Object.values(layout.bindings[1]).flat());
      expect(p1Codes.size).toBe(10); // 4 directions + 6 action buttons
      expect(p2Codes.size).toBe(10);
      for (const code of p1Codes) {
        expect(p2Codes.has(code)).toBe(false);
      }
    }
  });
});
