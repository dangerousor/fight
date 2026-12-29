import type { CommandDirection, ControlLayoutId, Facing, FighterRuntime, InputSnapshot, MoveId, PlayerSlot } from './types';

export interface KeyBindingSet {
  left: string[];
  right: string[];
  up: string[];
  down: string[];
  attack: string[];
  jump: string[];
  dash: string[];
  special: string[];
  superBtn: string[];
  assist: string[];
}

export interface ControlLayoutMeta {
  id: ControlLayoutId;
  label: string;
  shortDesc: string;
  p1Labels: { move: string; actionsTop: string; actionsBottom: string };
  p2Labels: { move: string; actionsTop: string; actionsBottom: string };
  bindings: [KeyBindingSet, KeyBindingSet];
}

export const CONTROL_LAYOUTS: Record<ControlLayoutId, ControlLayoutMeta> = {
  classic: {
    id: 'classic',
    label: '经典 BVN 6 键（含小键盘）',
    shortDesc: '1P 用 WASD + JKL/UIO；2P 用方向键 + 小键盘 123/456',
    p1Labels: {
      move: 'W A S D',
      actionsBottom: 'J 攻 · K 跳 · L 瞬',
      actionsTop: 'U 技 · I 必杀 · O 援护',
    },
    p2Labels: {
      move: '↑ ← ↓ →',
      actionsBottom: '小键盘 1 攻 · 2 跳 · 3 瞬',
      actionsTop: '小键盘 4 技 · 5 必杀 · 6 援护',
    },
    bindings: [
      {
        left: ['KeyA'],
        right: ['KeyD'],
        up: ['KeyW'],
        down: ['KeyS'],
        attack: ['KeyJ'],
        jump: ['KeyK'],
        dash: ['KeyL'],
        special: ['KeyU'],
        superBtn: ['KeyI'],
        assist: ['KeyO'],
      },
      {
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
        up: ['ArrowUp'],
        down: ['ArrowDown'],
        attack: ['Numpad1'],
        jump: ['Numpad2'],
        dash: ['Numpad3'],
        special: ['Numpad4'],
        superBtn: ['Numpad5'],
        assist: ['Numpad6'],
      },
    ],
  },
  compact: {
    id: 'compact',
    label: '无小键盘双人 6 键（笔记本推荐）',
    shortDesc: '1P 占左半区 WASD + FGH/RTY；2P 占右半区 方向键 + JKL/UIO',
    p1Labels: {
      move: 'W A S D',
      actionsBottom: 'F 攻 · G 跳 · H 瞬',
      actionsTop: 'R 技 · T 必杀 · Y 援护',
    },
    p2Labels: {
      move: '↑ ← ↓ →',
      actionsBottom: 'J 攻 · K 跳 · L 瞬',
      actionsTop: 'U 技 · I 必杀 · O 援护',
    },
    bindings: [
      {
        left: ['KeyA'],
        right: ['KeyD'],
        up: ['KeyW'],
        down: ['KeyS'],
        attack: ['KeyF'],
        jump: ['KeyG'],
        dash: ['KeyH'],
        special: ['KeyR'],
        superBtn: ['KeyT'],
        assist: ['KeyY'],
      },
      {
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
        up: ['ArrowUp'],
        down: ['ArrowDown'],
        attack: ['KeyJ'],
        jump: ['KeyK'],
        dash: ['KeyL'],
        special: ['KeyU'],
        superBtn: ['KeyI'],
        assist: ['KeyO'],
      },
    ],
  },
};

const ARROW_NAMES: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };

export function controlKeys(layout: ControlLayoutId, slot: PlayerSlot) {
  const bindings = CONTROL_LAYOUTS[layout].bindings[slot];
  const key = (action: keyof KeyBindingSet) => {
    const code = bindings[action][0];
    return ARROW_NAMES[code] ?? code.replace(/^Key/, '').replace(/^Numpad/, 'N');
  };
  return {
    left: key('left'), right: key('right'), up: key('up'), down: key('down'),
    attack: key('attack'), jump: key('jump'), dash: key('dash'),
    special: key('special'), superBtn: key('superBtn'), assist: key('assist'),
  };
}

export function createEmptyInput(): InputSnapshot {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    attack: false,
    jump: false,
    dash: false,
    special: false,
    superBtn: false,
    assist: false,
    attackPressed: false,
    jumpPressed: false,
    dashPressed: false,
    specialPressed: false,
    superPressed: false,
    assistPressed: false,
  };
}

// Demos and the computer request moves with the same buttons a player uses.
export function moveInput(id: MoveId | 'jump', forward: 'left' | 'right'): Partial<InputSnapshot> {
  const back = forward === 'left' ? 'right' : 'left';
  const attack = { attack: true, attackPressed: true };
  const special = { special: true, specialPressed: true };
  const jump = { jump: true, jumpPressed: true };
  const superButton = { superBtn: true, superPressed: true };
  switch (id) {
    case 'jump': return jump;
    case 'drive': return { ...attack, [forward]: true };
    case 'cross': return { ...attack, [back]: true };
    case 'upAttack': return { ...attack, up: true };
    case 'downAttack': case 'airSpike': return { ...attack, down: true };
    case 'waveRise': case 'specialUp': return { ...special, up: true };
    case 'waveSkim': case 'specialDown': return { ...special, down: true };
    case 'waveRush': case 'specialForward': case 'specialMotion': return { ...special, [forward]: true };
    case 'waveRetreat': case 'specialBack': return { ...special, [back]: true };
    case 'specialNeutral': case 'airSpecial': return special;
    case 'super1': return superButton;
    case 'superUp': return { ...superButton, up: true };
    case 'superDown': return { ...superButton, down: true };
    case 'burst': return { ...attack, ...jump };
    case 'light1': case 'light2': case 'light3': case 'light4': case 'light5':
    case 'airAttack': case 'airFollow': return attack;
  }
}

type ActionKey = 'attack' | 'jump' | 'dash' | 'special' | 'superBtn' | 'assist';

const ACTION_KEYS: ActionKey[] = ['attack', 'jump', 'dash', 'special', 'superBtn', 'assist'];
const BUFFER_FRAMES = 6;

export function getInputDirection(input: InputSnapshot): CommandDirection {
  if (input.up) return 'up';
  if (input.down) return 'down';
  if (input.left !== input.right) return input.left ? 'left' : 'right';
  return 'neutral';
}

export function trackMotion(fighter: FighterRuntime, facing: Facing, input: InputSnapshot): void {
  const motion = fighter.motion;
  const forward = facing === 1 ? input.right : input.left;
  const back = facing === 1 ? input.left : input.right;
  if (input.resetMotion || motion.facing !== facing || back || input.up) {
    motion.facing = facing;
    motion.downFrames = 0;
    motion.readyFrames = 0;
    motion.downHeld = false;
  }
  if (motion.downFrames > 0) motion.downFrames--;
  if (motion.readyFrames > 0 && !input.specialPressed) motion.readyFrames--;
  // Require a fresh down edge, not a long-held guard or a single diagonal.
  if (input.down && !motion.downHeld && !forward && !back && !input.up) {
    motion.downFrames = 15;
    motion.readyFrames = 0;
  } else if (motion.downFrames > 0 && forward && (!input.down || input.specialPressed)) {
    motion.downFrames = 0;
    motion.readyFrames = BUFFER_FRAMES;
  }
  motion.downHeld = input.down;
}

export class InputManager {
  private layout: ControlLayoutId = 'classic';
  private heldCodes = new Set<string>();
  private prevActionState: [Record<ActionKey, boolean>, Record<ActionKey, boolean>] = [
    { attack: false, jump: false, dash: false, special: false, superBtn: false, assist: false },
    { attack: false, jump: false, dash: false, special: false, superBtn: false, assist: false },
  ];
  private actionBuffers: [Record<ActionKey, number>, Record<ActionKey, number>] = [
    { attack: 0, jump: 0, dash: 0, special: 0, superBtn: 0, assist: 0 },
    { attack: 0, jump: 0, dash: 0, special: 0, superBtn: 0, assist: 0 },
  ];
  private pressDirections: [Partial<Record<ActionKey, CommandDirection>>, Partial<Record<ActionKey, CommandDirection>>] = [{}, {}];
  private resetMotion = [false, false];
  private listenersAttached = false;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;

  constructor(initialLayout: ControlLayoutId = 'classic') {
    this.layout = initialLayout;
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onBlurBound = () => this.clearAll();
  }

  attach(): void {
    if (this.listenersAttached || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDownBound, { passive: false });
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    this.listenersAttached = true;
  }

  detach(): void {
    if (!this.listenersAttached || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    this.listenersAttached = false;
  }

  setLayout(layout: ControlLayoutId): void {
    this.layout = layout;
    this.clearAll();
  }

  getLayout(): ControlLayoutId {
    return this.layout;
  }

  clearAll(): void {
    this.heldCodes.clear();
    for (const slot of [0, 1] as const) {
      this.resetMotion[slot] = true;
      this.pressDirections[slot] = {};
      for (const k of ACTION_KEYS) {
        this.prevActionState[slot][k] = false;
        this.actionBuffers[slot][k] = 0;
      }
    }
  }

  private isBoundCode(code: string): boolean {
    const bindings = CONTROL_LAYOUTS[this.layout].bindings;
    for (const set of bindings) {
      for (const list of Object.values(set)) {
        if (list.includes(code)) return true;
      }
    }
    return false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.isBoundCode(e.code)) {
      e.preventDefault();
    }
    // A repeat from a key held across a restart isn't a new press.
    if (!e.repeat) this.heldCodes.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.heldCodes.delete(e.code);
  }

  private isPressed(codes: string[]): boolean {
    for (const code of codes) {
      if (this.heldCodes.has(code)) return true;
    }
    return false;
  }

  pollSlot(slot: PlayerSlot, hitstop = false): InputSnapshot {
    const set = CONTROL_LAYOUTS[this.layout].bindings[slot];
    const snap = createEmptyInput();
    snap.left = this.isPressed(set.left);
    snap.right = this.isPressed(set.right);
    snap.up = this.isPressed(set.up);
    snap.down = this.isPressed(set.down);
    snap.resetMotion = this.resetMotion[slot];
    this.resetMotion[slot] = false;

    for (const key of ACTION_KEYS) {
      const nowHeld = this.isPressed(set[key]);
      const wasHeld = this.prevActionState[slot][key];
      snap[key] = nowHeld;
      if (nowHeld && !wasHeld) {
        this.actionBuffers[slot][key] = BUFFER_FRAMES;
        this.pressDirections[slot][key] = getInputDirection(snap);
      } else if (!hitstop && this.actionBuffers[slot][key] > 0) {
        this.actionBuffers[slot][key] -= 1;
      }
      this.prevActionState[slot][key] = nowHeld;
    }

    snap.attackPressed = this.actionBuffers[slot].attack > 0;
    snap.jumpPressed = this.actionBuffers[slot].jump > 0;
    snap.dashPressed = this.actionBuffers[slot].dash > 0;
    snap.specialPressed = this.actionBuffers[slot].special > 0;
    snap.superPressed = this.actionBuffers[slot].superBtn > 0;
    snap.assistPressed = this.actionBuffers[slot].assist > 0;
    // Releasing a direction during hitstop must not change a buffered command.
    if (snap.attackPressed) snap.attackDirection = this.pressDirections[slot].attack;
    if (snap.specialPressed) snap.specialDirection = this.pressDirections[slot].special;
    if (snap.superPressed) snap.superDirection = this.pressDirections[slot].superBtn;
    return snap;
  }

  consumeBuffer(slot: PlayerSlot, key: ActionKey): void {
    this.actionBuffers[slot][key] = 0;
  }
}
