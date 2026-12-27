import type { EchoStrike, FighterPose, Joint, PoseTrack, StrikePart } from '../../engine/types';
import { recoil, type Choreography } from './choreography';

function palm(hip: Joint, shoulder: Joint, frontFoot: Joint, backFoot: Joint,
  hand: Joint, offHand: Joint, wind: number): FighterPose {
  return { hip, shoulder, frontFoot, backFoot, hand, offHand, wind };
}

const wait = palm([-2, -21], [0, -35], [11, -1], [-10, -1], [16, -33], [-8, -22], 0);
const bounce = palm([-2, -20], [0, -34], [11, -1], [-10, -1], [17, -31], [-9, -23], 4);
const ready = palm([-3, -17], [3, -30], [14, -1], [-14, -1], [18, -26], [-11, -28], 6);
const fold = palm([-5, -17], [-4, -30], [13, -1], [-14, -1], [6, -29], [9, -36], -3);
const seal = palm([-1, -20], [1, -34], [12, -1], [-12, -1], [10, -35], [12, -32], 0);
const lean = palm([-2, -14], [8, -23], [15, -1], [-16, -1], [11, -15], [-10, -30], 9);
const windup = palm([-4, -16], [1, -29], [11, -3], [-15, -1], [-8, -19], [17, -30], -4);
const step = palm([0, -16], [10, -26], [17, -2], [-16, -1], [5, -22], [20, -31], 10);
const push = palm([5, -15], [13, -27], [18, -1], [-16, -1], [31, -26], [-2, -20], 14);
const reach = palm([7, -14], [16, -25], [18, -1], [-17, -1], [34, -22], [3, -18], 12);
const turn = palm([-1, -17], [5, -30], [14, -1], [-13, -1], [12, -33], [-11, -26], 3);
const backhand = palm([4, -18], [12, -30], [16, -1], [-13, -1], [-4, -27], [30, -32], 10);
const lowPalm = palm([5, -12], [14, -22], [16, -1], [-19, -1], [30, -14], [3, -33], 11);
const crouch = palm([-3, -10], [4, -21], [12, -1], [-13, -1], [13, -7], [-9, -24], 7);
const plant = palm([1, -10], [12, -18], [16, -1], [-15, -1], [18, -3], [-4, -23], 12);
const sweep = palm([0, -10], [-4, -21], [31, -5], [-10, -1], [8, -25], [-16, -4], 2);
const chamber = palm([-2, -21], [-4, -34], [10, -15], [-6, -1], [13, -28], [-12, -26], 8);
const heel = palm([2, -21], [-4, -34], [30, -31], [-6, -1], [5, -27], [-18, -36], 12);
const kick = palm([3, -22], [-6, -32], [29, -42], [-4, -1], [4, -26], [-18, -31], 10);
const rise = palm([3, -19], [9, -32], [13, -6], [-13, -1], [26, -33], [-6, -24], 5);
const sky = palm([2, -22], [6, -36], [8, -13], [-10, -1], [19, -48], [-9, -29], 4);
const lift = palm([0, -18], [1, -31], [11, -10], [-11, -5], [15, -41], [-13, -26], 2);
const sail = palm([0, -17], [6, -30], [14, -8], [-13, -12], [21, -34], [-10, -25], 10);
const glide = palm([1, -15], [10, -26], [11, -6], [-14, -11], [27, -17], [-5, -31], 13);
const wheel = palm([-1, -17], [-6, -29], [27, -15], [-10, -11], [7, -33], [-18, -22], 8);
const dive = palm([1, -17], [11, -25], [9, -8], [-11, -18], [25, -8], [-1, -36], 14);
const scissor = palm([1, -15], [-7, -24], [24, -3], [-11, -8], [4, -37], [-16, -16], 12);
const wall = palm([-4, -16], [-4, -29], [13, -1], [-13, -1], [11, -33], [13, -22], -1);
const flinch = recoil(palm([-3, -16], [-12, -25], [12, -4], [-12, -1], [3, -32], [-19, -17], -8));
const down = recoil(palm([-2, -16], [-7, -29], [9, -3], [-12, -1], [7, -24], [-10, -21], 1), true);

const run = [
  palm([1, -17], [10, -27], [17, -1], [-17, -3], [20, -34], [-6, -20], 12),
  palm([1, -15], [10, -25], [4, -1], [-10, -10], [12, -15], [0, -28], 9),
  palm([0, -17], [10, -27], [-17, -3], [16, -1], [-6, -21], [21, -35], 13),
  palm([0, -16], [10, -26], [-11, -11], [5, -1], [2, -31], [12, -15], 10),
];

const echoes: Record<'push' | 'heel' | 'rise' | 'dive' | 'sweep', [FighterPose, FighterPose, StrikePart, FighterPose]> = {
  push: [windup, push, 'hand', reach],
  heel: [chamber, heel, 'frontFoot', kick],
  rise: [crouch, rise, 'hand', sky],
  dive: [sail, dive, 'hand', plant],
  sweep: [turn, sweep, 'frontFoot', crouch],
};

export function echoStrike(frame: number, kind: keyof typeof echoes, reverse: boolean, elevation: number): EchoStrike {
  const [before, contact, part, after] = echoes[kind];
  const enter = Math.max(1, frame - 8);
  return {
    reverse, travel: reverse ? 58 : 45, elevation,
    arc: kind === 'dive' ? 36 : kind === 'heel' ? 16 : 0,
    track: [[enter, run[0]], [enter + 2, run[2]], [frame - 2, before], [frame, contact, part], [frame + 3, after], [frame + 6, fold]],
  };
}

const stances = {
  idle: [wait, bounce, { ...bounce, wind: 6 }, bounce, wait, { ...wait, wind: -2 }],
  run, jump: [chamber, lift], fall: [sail, glide], dash: [lean, step], block: [wall, fold],
  hurt: [flinch, recoil(fold)], knockdown: [flinch, down], victory: [turn, seal, wait],
};

export const swiftPalm: Choreography = {
  stances,
  actions: {
    light1: [[1, windup], [2, step], [3, push, 'hand'], [6, reach], [9, turn], [13, wait]],
    light2: [[1, turn], [3, fold], [4, backhand, 'offHand'], [7, turn], [12, ready], [16, bounce]],
    light3: [[1, lean], [3, chamber], [5, heel, 'frontFoot'], [9, kick], [12, chamber], [17, ready]],
    light4: [[1, fold], [3, crouch], [5, lowPalm, 'hand'], [8, plant], [12, lean], [16, ready]],
    light5: [[1, lean], [3, turn], [5, chamber], [7, kick, 'frontFoot'], [11, heel], [16, chamber], [20, seal], [26, wait]],
    drive: [[1, lean], [3, step], [4, push, 'hand'], [7, turn], [9, backhand, 'offHand'], [13, fold], [18, ready]],
    cross: [[1, fold], [3, sail], [5, chamber], [6, heel, 'frontFoot'], [10, kick], [14, chamber], [19, wait]],
    upAttack: [[1, ready], [3, crouch], [4, windup], [5, rise, 'hand'], [9, sky], [14, lift], [20, sail]],
    downAttack: [[1, fold], [4, chamber], [7, turn], [9, sweep, 'frontFoot'], [13, plant], [18, crouch], [25, wait]],
    airAttack: [[1, lift], [3, sail], [4, glide, 'hand'], [9, dive], [13, lift], [17, sail]],
    airFollow: [[1, glide], [3, chamber], [4, wheel, 'frontFoot'], [9, scissor], [14, sail]],
    airSpike: [[1, lift], [2, sail], [3, dive, 'hand'], [10, glide], [16, sail]],
    specialNeutral: [[1, turn], [3, seal], [8, fold], [10, ready], [15, turn], [20, bounce], [25, wait]],
    specialForward: [[1, lean], [3, windup], [4, step], [5, push, 'hand'], [8, reach], [10, plant], [13, crouch], [17, fold], [22, ready], [28, wait]],
    specialBack: [[1, seal], [3, fold], [6, sail], [10, wall], [16, turn], [22, bounce], [27, wait]],
    specialUp: [[1, lean], [3, windup], [5, rise], [6, sky, 'hand'], [11, lift], [16, chamber], [22, ready]],
    specialDown: [[1, step], [3, crouch], [6, sweep, 'frontFoot'], [11, plant], [16, lean], [23, bounce]],
    specialMotion: [[1, fold], [4, seal], [9, crouch], [12, step], [15, reach, 'hand'], [19, turn], [24, wall], [29, wait]],
    airSpecial: [[1, lift], [3, sail], [4, dive, 'hand'], [12, glide], [17, sail]],
    waveRise: [[1, crouch], [3, seal], [7, lift], [12, sky], [17, turn], [22, bounce]],
    waveSkim: [[1, turn], [4, lean], [7, plant], [12, crouch], [18, fold], [24, wait]],
    waveRush: [[1, lean], [3, windup], [5, push, 'hand'], [15, reach], [19, turn], [25, wait]],
    waveRetreat: [[1, seal], [4, sail], [9, fold], [14, wall], [21, ready], [26, wait]],
    super1: [[1, seal], [4, turn], [8, ready], [12, lean], [16, plant], [20, crouch], [24, seal], [28, sky], [34, chamber], [39, wait]],
    superUp: [[1, crouch], [3, windup], [6, rise, 'hand'], [10, sky], [14, lift], [19, seal], [26, fold], [32, plant], [39, lean], [48, wait]],
    superDown: [[1, seal], [5, fold], [9, plant], [14, crouch], [19, turn], [24, seal], [29, lean], [35, plant], [42, fold], [50, wait]],
  },
};

export const twinPalm: Choreography = {
  stances: {
    ...stances, idle: [ready, { ...ready, wind: 9 }, lean, { ...lean, wind: 5 }, ready, { ...ready, wind: 2 }],
    run: [run[2], step, run[0], lean], dash: [sail, glide], block: [fold, wall], victory: [sky, lift, seal],
  },
  actions: {
    light1: [[1, fold], [3, turn], [4, backhand, 'offHand'], [7, step], [11, lean], [14, ready]],
    light2: [[1, step], [3, crouch], [5, lowPalm, 'hand'], [8, lean], [13, fold], [17, ready]],
    light3: [[1, ready], [3, turn], [5, chamber], [6, kick, 'frontFoot'], [10, heel], [14, chamber], [18, ready]],
    light4: [[1, wall], [3, windup], [5, reach, 'hand'], [9, plant], [13, lean], [16, ready]],
    light5: [[1, plant], [3, crouch], [5, windup], [7, rise, 'hand'], [11, sky], [15, lift], [20, seal], [25, ready]],
    drive: [[1, lean], [3, turn], [4, backhand, 'offHand'], [6, step], [8, chamber], [9, heel, 'frontFoot'], [14, kick], [19, ready]],
    cross: [[1, seal], [3, sail], [5, step], [6, reach, 'hand'], [10, lowPalm], [14, lean], [19, ready]],
    upAttack: [[1, lean], [3, plant], [4, step], [5, backhand, 'offHand'], [9, sky], [16, chamber], [21, lift]],
    downAttack: [[1, turn], [4, fold], [7, lean], [9, lowPalm, 'hand'], [13, plant], [19, crouch], [25, ready]],
    airAttack: [[1, lift], [3, chamber], [4, wheel, 'frontFoot'], [9, scissor], [14, sail]],
    airFollow: [[1, wheel], [3, sail], [4, glide, 'hand'], [9, dive], [15, lift]],
    airSpike: [[1, turn], [2, wheel], [3, scissor, 'frontFoot'], [10, dive], [15, glide]],
    specialNeutral: [[1, fold], [3, seal], [7, turn], [10, lean], [14, crouch], [16, seal], [21, wall], [26, ready]],
    specialForward: [[1, fold], [2, lean], [4, step], [5, reach, 'hand'], [8, turn], [10, seal], [14, plant], [19, crouch], [24, fold], [28, ready]],
    specialBack: [[1, ready], [3, seal], [6, lift], [10, sail], [14, wall], [21, turn], [28, ready]],
    specialUp: [[1, plant], [3, windup], [5, rise, 'hand'], [8, sky], [13, lift], [19, seal], [24, ready]],
    specialDown: [[1, lean], [3, crouch], [5, sweep, 'frontFoot'], [10, plant], [14, seal], [19, turn], [25, ready]],
    specialMotion: [[1, turn], [4, seal], [9, ready], [12, fold], [16, chamber], [19, heel, 'frontFoot'], [24, kick], [30, ready]],
    airSpecial: [[1, glide], [3, lift], [4, wheel, 'frontFoot'], [9, scissor], [13, sail], [19, lift]],
    waveRise: [[1, fold], [4, turn], [8, sky], [13, seal], [18, wall], [22, ready]],
    waveSkim: [[1, seal], [4, plant], [8, crouch], [14, turn], [19, lean], [25, ready]],
    waveRush: [[1, crouch], [3, step], [5, reach, 'hand'], [15, lowPalm], [20, turn], [25, ready]],
    waveRetreat: [[1, lean], [4, lift], [9, seal], [15, fold], [22, turn], [27, ready]],
    super1: [[1, turn], [3, seal], [7, fold], [12, lean], [16, windup], [21, step], [24, reach, 'hand'], [29, plant], [35, ready]],
    superUp: [[1, fold], [3, lean], [5, windup], [6, rise, 'hand'], [10, sky], [14, lift], [19, seal], [24, turn], [28, plant], [34, crouch], [40, ready]],
    superDown: [[1, seal], [5, turn], [8, plant], [13, crouch], [17, fold], [21, lean], [25, sweep, 'frontFoot'], [31, plant], [38, ready]],
  },
};

export const unfold: PoseTrack = [[1, fold], [3, seal], [4, sky], [8, lift], [13, sail], [18, plant], [24, crouch], [30, ready]];
