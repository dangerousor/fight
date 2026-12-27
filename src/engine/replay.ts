import type { StageCamera } from '../content/stages/martialArena';
import { stepMatch } from './combat';
import type { CombatEvent, FighterRuntime, InputSnapshot, MatchState } from './types';

export const HISTORY_FRAMES = 600;
const CHECKPOINT = 30;
// A partial first block still needs its preceding checkpoint and inputs.
const CAPACITY = HISTORY_FRAMES + CHECKPOINT - 1;

type Inputs = [InputSnapshot, InputSnapshot];

interface RecordedFrame {
  inputs: Inputs;
  events: CombatEvent[];
  attackStarted: boolean;
  camera?: StageCamera;
  checkpoint?: MatchState;
}

function copyFighter(f: FighterRuntime): FighterRuntime {
  return {
    ...f,
    target: f.target && { ...f.target },
    motion: { ...f.motion },
    moveHitIds: new Set(f.moveHitIds),
    comboMoves: f.comboMoves && new Set(f.comboMoves),
  };
}

// Keep the compiled moves, poses and assist definitions by identity. Only runtime data changes.
function snapshot(state: MatchState): MatchState {
  return {
    ...state,
    wins: [...state.wins],
    superCutIn: { ...state.superCutIn },
    fighters: [copyFighter(state.fighters[0]), copyFighter(state.fighters[1])],
    projectiles: state.projectiles.map((p) => ({ ...p })),
    assists: state.assists.map((a) => ({ ...a })),
    vfx: state.vfx.map((v) => ({ ...v })),
    banners: state.banners.map((b) => ({ ...b })),
  };
}

export class PracticeTape {
  private readonly frames: RecordedFrame[] = [];
  private count = 0;
  private serial = 0;

  get first(): number { return Math.max(1, this.count - HISTORY_FRAMES + 1); }
  get last(): number { return this.count; }

  record(state: MatchState, inputs: Inputs, events: CombatEvent[], camera?: StageCamera): void {
    const index = this.count++;
    const actor = state.fighters[0];
    this.frames[index % CAPACITY] = {
      inputs: [{ ...inputs[0] }, { ...inputs[1] }], events, camera,
      attackStarted: actor.moveSerial !== this.serial,
      checkpoint: index % CHECKPOINT === 0 ? snapshot(state) : undefined,
    };
    this.serial = actor.moveSerial;
  }

  setCamera(camera: StageCamera): void {
    if (this.count) this.frames[(this.count - 1) % CAPACITY].camera = camera;
  }

  at(frame: number): Readonly<RecordedFrame> {
    if (!Number.isInteger(frame) || frame < this.first || frame > this.last) {
      throw new RangeError(`回看帧 ${frame} 不在记录范围内`);
    }
    return this.frames[(frame - 1) % CAPACITY];
  }

  restore(frame: number): MatchState {
    this.at(frame);
    const index = frame - 1;
    const start = index - index % CHECKPOINT;
    const key = this.frames[start % CAPACITY].checkpoint;
    if (!key) throw new Error(`缺少回看起点 ${start + 1}`);
    const state = snapshot(key);
    for (let i = start + 1; i <= index; i++) stepMatch(state, this.frames[i % CAPACITY].inputs);
    return state;
  }
}
