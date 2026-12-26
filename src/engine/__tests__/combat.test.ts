import { describe, expect, it } from 'vitest';
import { PANYAN_ASSIST, XUANFENG_ASSIST } from '../../content/assists';
import { XINGKAI_CONFIG } from '../../content/fighters/xingkai';
import { YANWU_CONFIG } from '../../content/fighters/yanwu';
import { createMatchState, stepMatch } from '../combat';
import { CONTROL_LAYOUTS, createEmptyInput } from '../input';
import { GROUND_Y, MAX_ASSIST_GAUGE, MAX_ENERGY, type InputSnapshot, type MatchState } from '../types';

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

describe('BVN 6-button fighting engine', () => {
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

  it('executes 3-hit light combo cancel chain and increments combo counter', () => {
    const state = makeFightingState();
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
    expect(p1.assistGauge).toBeLessThan(10);
    expect(state.assists.length).toBe(1);
    expect(events.some((e) => e.type === 'sfx' && e.sfx === 'assistCall')).toBe(true);

    // Advance past actionFrame so wind blades spawn and hit P2
    const hpBefore = p2.hp;
    advance(state, 40);
    expect(p2.hp).toBeLessThan(hpBefore);
  });

  it('triggers 3-bar super3 with cut-in freeze and J+K burst liberation at full energy', () => {
    // Test Yanwu 3-bar beam super (W + I)
    const state = makeFightingState(YANWU_CONFIG, XINGKAI_CONFIG);
    const [p1, p2] = state.fighters;
    p1.x = 340;
    p2.x = 480;
    p1.energy = MAX_ENERGY;

    advance(state, 1, { up: true, superBtn: true, superPressed: true });
    expect(state.superCutIn.active).toBe(true);
    expect(p1.currentMove?.id).toBe('super3');
    expect(p1.energy).toBe(0);
    expect(state.banners.some((b) => b.slot === 0 && b.text === '赤炎贯天波')).toBe(true);

    // Advance past super freeze + beam duration to confirm multi-hit beam lands
    const hpBefore = p2.hp;
    advance(state, 95);
    expect(p2.hp).toBeLessThan(hpBefore - 120);

    // Test Xingkai J + K Burst liberation
    const stateBurst = makeFightingState(XINGKAI_CONFIG, YANWU_CONFIG);
    const x1 = stateBurst.fighters[0];
    x1.energy = MAX_ENERGY;
    advance(stateBurst, 1, { attack: true, jump: true, attackPressed: true, jumpPressed: true });
    expect(x1.currentMove?.id).toBe('burst');
    expect(x1.burstFrames).toBeGreaterThan(500);
    expect(x1.energy).toBe(0);
  });

  it('completes best-of-3 match properly after two round KOs', () => {
    const state = makeFightingState();
    const [p1, p2] = state.fighters;
    p1.x = 400;
    p2.x = 432;
    p2.hp = 20;

    // KO Round 1
    advance(state, 15, { attack: true, attackPressed: true });
    expect(state.phase).toBe('ko_slowmo');
    expect(state.wins[0]).toBe(1);

    // Let slow-mo + round_end + round 2 intro finish
    advance(state, 300);
    expect(state.roundNumber).toBe(2);
    expect(state.phase).toBe('fighting');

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
