import { ROYAL_RELEASE, SHELL_BREAK, TENSA_LIFT, TENSA_SPLIT } from '../../../engine/finishers';
import { contactLine } from '../../../engine/poses';
import type { FighterPose, Joint } from '../../../engine/types';
import { recoil, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

function along([x, y]: Joint, degrees: number, length: number): Joint {
  const angle = degrees * Math.PI / 180;
  return [x + Math.cos(angle) * length, y + Math.sin(angle) * length];
}

// A waist-level cut uses a projected tip as the blade turns towards the viewer.
// Keep the second grip seven units down the hilt in either projection.
function sword(hip: Joint, shoulder: Joint, frontFoot: Joint, backFoot: Joint, hand: Joint,
  direction: number | Joint, wind: number, short?: readonly [Joint, number]): FighterPose {
  const angle = typeof direction === 'number' ? direction : Math.atan2(direction[1] - hand[1], direction[0] - hand[0]) * 180 / Math.PI;
  return {
    hip, shoulder, frontFoot, backFoot, hand, wind,
    offHand: short?.[0] ?? along(hand, angle, -7),
    edge: typeof direction === 'number' ? along(hand, angle, short ? 37 : 47) : direction,
    shortEdge: short && along(short[0], short[1], 21),
  };
}

const guard = sword([-2, -19], [0, -33], [13, -1], [-15, -1], [11, -23], -42, 1);
const breathe = sword([-2, -18], [0, -32], [13, -1], [-15, -1], [11, -22], -39, 3);
const settle = sword([-3, -18], [-2, -32], [13, -1], [-15, -1], [9, -21], -33, 5);
const rest: FighterPose = {
  ...guard, sheathed: true, hip: [-1, -22], shoulder: [0, -37], frontFoot: [9, -1], backFoot: [-10, -1],
  hand: [-9, -20], offHand: [10, -21],
};
const exhale: FighterPose = { ...rest, shoulder: [0, -36], hand: [-9, -19], wind: 3 };
const unsheathe = sword([-3, -19], [0, -33], [12, -1], [-14, -1], [-6, -42], -151, 5);
const load = sword([-6, -16], [-8, -30], [15, -1], [-16, -1], [4, -28], -62, 0);
const lift = sword([-5, -18], [-7, -32], [13, -3], [-16, -1], [1, -41], -101, -3);
const cock = sword([-6, -17], [-10, -31], [10, -6], [-16, -1], [-8, -42], -148, -5);
const stepIn = sword([0, -17], [5, -30], [17, -2], [-17, -1], [4, -44], -118, 10);
const crest = sword([3, -18], [9, -31], [19, -1], [-19, -1], [16, -38], -66, 14);
const chop = sword([6, -15], [14, -26], [19, -1], [-19, -1], [28, -24], -3, 16);
const sink = sword([7, -12], [16, -22], [20, -1], [-19, -1], [24, -14], 15, 13);
const grounded = sword([6, -12], [13, -23], [20, -1], [-18, -1], [20, -13], 14, -2);
const drag = sword([0, -16], [5, -29], [15, -1], [-14, -1], [12, -16], 11, -4);
const draw = sword([-5, -17], [-2, -31], [12, -1], [-16, -1], [6, -17], 15, 6);
const parry = sword([0, -18], [1, -32], [14, -1], [-14, -1], [16, -24], -77, 2);
const thrust = sword([4, -17], [9, -29], [18, -1], [-15, -1], [24, -30], -2, 10);
const sweep = sword([1, -13], [8, -24], [16, -1], [-21, -1], [19, -14], 5, 12);
const across = sword([-1, -18], [-4, -32], [16, -1], [-14, -1], [6, -32], -161, 6);
const rise = sword([1, -19], [4, -33], [11, -3], [-15, -1], [18, -25], -42, 9);
const finish = sword([0, -21], [-3, -35], [9, -8], [-12, -1], [10, -39], -86, 5);
const vault = sword([0, -18], [3, -31], [12, -9], [-14, -6], [12, -20], 12, 9);
const flying = sword([0, -17], [7, -29], [10, -7], [-16, -12], [19, -22], 16, 11);
const plummet = sword([3, -16], [12, -26], [10, -9], [-14, -15], [21, -15], 45, 14);
const stumble = recoil(sword([-3, -17], [-11, -27], [12, -3], [-12, -1], [4, -18], 15, -7));
const fall = recoil(sword([-4, -16], [-8, -29], [13, -1], [-13, -1], [4, -21], -79, 1), true);

export const blackMoonFrames = [13, 51, 107] as const;
const [downstroke, upswing, cleaver] = blackMoonFrames;
const coilLow = sword([-6, -13], [-2, -26], [18, -1], [-16, -1], [8, -14], 12, -2);
const highGuard = sword([-2, -20], [-4, -34], [14, -1], [-16, -1], [6, -42], -79, 5);
const drawBack = sword([-8, -14], [-10, -28], [17, -1], [-18, -1], [-13, -33], -163, 11);
const fullReach = sword([9, -14], [17, -25], [22, -1], [-19, -1], [31, -24], -6, 18);
const horizontal = sword([1, -17], [6, -31], [15, -1], [-14, -1], [-7, -27], -128, 6, [[21, -27], 0]);
const overhead = sword([0, -18], [3, -32], [15, -1], [-14, -1], [6, -43], -119, -2, [[18, -26], 0]);
const cleave = sword([4, -14], [12, -26], [18, -1], [-17, -1], [25, -26], 0, 15, [[-1, -18], 152]);
const press = sword([1, -17], [8, -29], [14, -1], [-15, -1], [10, -38], -119, 4, [[17, -19], 18]);
const rake = sword([5, -12], [14, -23], [17, -1], [-20, -1], [23, -15], 17, 10, [[0, -28], -128]);

function horn(pose: FighterPose): FighterPose {
  return { ...pose, finisher: 'horn' };
}

const haul = sword([-4, -16], [4, -28], [16, -1], [-16, -1], [-9, -20], -166, 12);
const skid = sword([-3, -12], [5, -24], [18, -1], [-13, -1], [7, -14], -18, -8);
const glide = sword([2, -12], [16, -20], [14, -5], [-19, -8], [-4, -16], -178, 19);
const intercept = sword([1, -13], [8, -25], [17, -1], [-16, -1], [18, -19], 1, -5);
const arcUp = sword([1, -18], [6, -30], [15, -3], [-16, -1], [22, -25], -35, 12);
const cleaveDown = sword([7, -13], [16, -23], [23, -1], [-18, -2], [27, -31], 37, 21);
const heave = sword([-7, -16], [-10, -31], [11, -8], [-13, -1], [-9, -48], -132, -5);

export const heavyBlade: Choreography = {
  comboStops: [3, 5, 6, 3, 12],
  beats: [
    { steps: [step(3, 3.6), step(5, 0.3)], push: 1.8, link: 1 },
    { steps: [step(2, 3.2), step(4, 5.2), step(6, 0.6)], push: 2.1 },
    { steps: [step(3, 2.5), step(6, 6.2), step(8, 0.3)], push: 2.3 },
    { steps: [step(2, 4.7), step(4, 0)], push: 1.7, link: 1 },
    { steps: [step(1, 0), step(6, 4.8), step(9, 6), step(10, 0)], push: 8.7, lift: -5.6, recovery: 23 },
  ],
  footwork: { runTicks: 4, plant: skid, dash: [0.42, 0.58, 1.8, 2, 1.85, 1.25, 0.85, 0.6, 0.4, 0.25] },
  stances: {
    idle: [rest, { ...rest, wind: 2 }, exhale, { ...exhale, wind: 4 }, exhale, { ...rest, wind: -1 }],
    run: [
      haul,
      sword([0, -16], [10, -28], [7, -1], [-10, -11], [-2, -21], -169, 9),
      sword([0, -18], [8, -31], [-17, -2], [16, -1], [-3, -21], -174, 13),
      sword([0, -17], [8, -30], [-10, -13], [6, -1], [-2, -23], -169, 11),
    ],
    jump: [glide, vault, { ...finish, backFoot: [-14, -10] }], fall: [flying, { ...plummet, frontFoot: [13, -3] }],
    block: [parry, { ...parry, wind: -2 }], dash: [haul, glide, { ...glide, wind: 23 }, stepIn, skid],
    hurt: [stumble, recoil(settle)], knockdown: [recoil(sword([-2, -17], [-15, -24], [15, -9], [-1, -3], [4, -31], 26, -11)), fall],
    victory: [finish, guard, settle],
  },
  actions: {
    light1: [[1, unsheathe], [2, lift], [3, parry], [4, settle], [5, thrust, 'edge'], [8, intercept], [11, drag], [15, guard]],
    light2: [[1, intercept], [2, drag], [4, haul], [5, draw], [6, sweep, 'edge'], [10, sink], [14, skid], [18, breathe]],
    light3: [[1, sink], [3, grounded], [5, coilLow], [7, drag], [8, arcUp, 'edge'], [12, finish], [16, lift], [21, guard]],
    light4: [[1, finish], [2, across], [3, skid], [4, intercept, 'edge'], [8, parry], [12, load], [15, guard]],
    light5: [[1, drag], [3, load], [4, cock], [6, heave], [8, stepIn], [9, crest], [10, cleaveDown, 'edge'],
      [14, sink], [18, grounded], [23, skid], [29, guard]],
    drive: [[1, haul], [3, draw], [4, sweep, 'edge'], [6, drag], [8, coilLow], [9, rise, 'edge'], [12, finish], [16, parry], [20, guard]],
    cross: [[1, haul], [3, glide], [4, stepIn], [5, crest], [6, chop, 'edge'], [10, sink], [15, skid], [20, guard]],
    upAttack: [[1, load], [2, coilLow], [3, draw], [4, drag], [5, rise, 'edge'], [10, finish], [16, vault], [21, flying]],
    downAttack: [[1, parry], [3, heave], [5, lift], [7, crest], [9, sink, 'edge'], [13, grounded], [19, skid], [26, guard]],
    airAttack: [[1, vault], [2, lift], [3, crest], [4, flying, 'edge'], [9, plummet], [14, vault]],
    airFollow: [[1, flying], [3, plummet], [4, vault, 'edge'], [8, rise], [13, finish], [17, glide]],
    airSpike: [[1, finish], [2, crest], [3, plummet, 'edge'], [10, flying], [15, skid]],
    specialNeutral: [[1, unsheathe], [3, across], [5, drawBack], [6, cock], [8, stepIn], [9, crest],
      [10, chop, 'edge'], [13, cleaveDown], [16, sweep], [19, drag], [24, guard]],
    specialForward: [[1, load], [3, lift], [5, cock], [6, glide], [7, stepIn], [9, crest], [10, chop, 'edge'],
      [13, sink], [18, grounded], [23, skid], [28, guard]],
    specialBack: [[1, parry], [3, grounded], [6, draw], [8, rise, 'edge'], [11, finish], [17, lift], [23, load], [27, guard]],
    specialUp: [[1, settle], [4, grounded], [7, sweep], [9, rise, 'edge'], [13, finish], [20, lift], [27, guard]],
    specialDown: [[1, guard], [3, lift], [6, cock], [9, stepIn], [11, chop], [12, sink, 'edge'], [16, grounded], [24, drag], [31, guard]],
    specialMotion: [[1, parry], [5, load], [7, drawBack], [10, cock], [12, heave], [13, stepIn], [15, crest],
      [16, chop, 'edge'], [20, cleaveDown], [24, sink], [29, grounded], [35, draw], [40, guard]],
    airSpecial: [[1, vault], [2, crest], [3, plummet, 'edge'], [13, flying], [17, glide], [20, vault]],
    waveRise: [[1, grounded], [3, draw], [4, rise, 'edge'], [8, finish], [14, parry], [20, guard]],
    waveSkim: [[1, load], [3, parry], [5, sweep, 'edge'], [10, sink], [18, drag], [24, guard]],
    waveRush: [[1, draw], [3, load], [5, thrust, 'edge'], [15, chop], [19, drag], [25, guard]],
    waveRetreat: [[1, load], [3, crest], [4, chop, 'edge'], [7, drag], [10, rise, 'edge'], [15, finish], [21, parry], [27, guard]],
    super1: [
      [1, unsheathe], [4, across], [6, cock], [8, heave], [9, stepIn], [12, crest], [downstroke, chop, 'edge'],
      [17, sink], [24, grounded], [31, drag], [38, coilLow], [46, draw], [49, sweep], [upswing, rise, 'edge'],
      [54, crest], [60, highGuard], [67, parry], [74, load], [80, across], [86, drawBack],
      [94, { ...drawBack, wind: 17 }], [99, cock], [101, heave], [103, stepIn], [106, crest], [cleaver, fullReach, 'edge'],
      [112, cleaveDown], [116, sink], [119, grounded], [125, drag], [131, guard],
    ],
    superUp: [
      [1, unsheathe], [4, { ...parry, finisher: 'tensa' }], [8, { ...coilLow, finisher: 'tensa' }],
      [12, { ...sweep, finisher: 'tensa' }], [TENSA_LIFT, { ...rise, finisher: 'tensa' }, 'edge'],
      [18, { ...highGuard, finisher: 'tensa' }], [23, { ...lift, finisher: 'tensa' }],
      [SHELL_BREAK, { ...lift, finisher: 'innerBlade' }], [32, { ...cock, finisher: 'innerBlade' }],
      [35, { ...crest, finisher: 'innerBlade' }], [TENSA_SPLIT, { ...fullReach, finisher: 'innerBlade' }, 'edge'],
      [42, { ...sink, finisher: 'innerBlade' }], [49, { ...grounded, finisher: 'innerBlade' }], [56, drag], [63, guard],
    ],
    superDown: [
      [1, unsheathe], [6, across], [10, horn(horizontal)], [21, horn({ ...horizontal, wind: 13 })],
      [33, horn(overhead)], [42, horn({ ...overhead, wind: 17 })], [49, horn(press)],
      [ROYAL_RELEASE, horn(cleave), 'edge'], [62, horn(rake)], [74, horn(horizontal)], [82, drag], [90, guard],
    ],
  },
};

const open = sword([-1, -17], [5, -30], [14, -1], [-16, -1], [13, -20], -55, 2, [[-12, -23], -143]);
const prowl = sword([-2, -16], [5, -28], [14, -1], [-16, -1], [14, -18], -51, 5, [[-13, -21], -154]);
const twinGuard = sword([0, -21], [1, -36], [11, -1], [-12, -1], [10, -20], 25, 1, [[-12, -21], 137]);
const twinRest = sword([-1, -20], [1, -35], [11, -1], [-12, -1], [11, -19], 23, 3, [[-12, -20], 141]);
const close = sword([-4, -15], [-2, -29], [13, -1], [-15, -1], [8, -21], -79, -2, [[13, -31], 26]);
const catchStep = sword([3, -15], [11, -26], [17, -1], [-17, -1], [-2, -24], -149, 12, [[24, -26], -14]);
const hookUp = sword([2, -18], [6, -31], [12, -5], [-15, -1], [1, -16], 14, 7, [[20, -33], -53]);
const scissor = sword([2, -16], [9, -27], [17, -1], [-15, -1], [11, -17], -27, 10, [[17, -35], 29]);
const coil = sword([-5, -14], [1, -26], [16, -1], [-14, -1], [4, -14], 16, -4, [[10, -21], -78]);
const returnCut = sword([5, -16], [11, -28], [18, -1], [-19, -1], [24, -20], -20, 15, [[-5, -20], 155]);
const high = sword([0, -20], [3, -34], [11, -5], [-13, -1], [17, -29], -52, 9, [[-8, -17], 167]);
const split = sword([1, -21], [0, -36], [15, -1], [-14, -1], [13, -40], -69, 7, [[-12, -32], -158]);
const low = sword([2, -10], [12, -20], [18, -1], [-16, -1], [0, -26], -165, 7, [[22, -10], 17]);
const flight = sword([0, -18], [7, -29], [12, -8], [-14, -9], [21, -24], 15, 9, [[-6, -26], -146]);
const turn = sword([0, -17], [8, -30], [7, -7], [-14, -14], [1, -34], -128, 14, [[21, -19], 21]);
const dive = sword([1, -17], [10, -26], [11, -8], [-12, -16], [21, -13], 38, 13, [[7, -36], -69]);
const stagger = recoil(sword([-3, -17], [-12, -28], [10, -4], [-14, -1], [2, -15], 16, -8, [[-20, -23], -164]));
const down = recoil(sword([-1, -17], [-6, -29], [11, -2], [-12, -1], [5, -23], -80, 0, [[-6, -19], -86]), true);

const stream = sword([1, -14], [14, -21], [8, -8], [-18, -10], [-3, -15], -170, 19, [[-6, -28], -165]);
const switchHands = sword([-1, -17], [4, -29], [-11, -5], [13, -1], [-5, -34], -153, -10, [[17, -23], 20]);
const twinFinish = sword([7, -15], [16, -25], [22, -1], [-16, -4], [29, -27], -6, 20, [[19, -17], -75]);

export const splitBlade: Choreography = {
  comboStops: [2, 4, 2, 5, 10],
  beats: [
    { steps: [step(1, 6.9), step(3, 0)], push: 1.6, link: 1 },
    { steps: [step(2, 5), step(5, 0.5)], push: 2.1 },
    { steps: [step(1, 6.5), step(3, 0)], push: 1.4, link: 1 },
    { steps: [step(3, 6.7), step(6, 0.4)], push: 2.1 },
    { steps: [step(1, 1.5), step(4, 8.5), step(7, 0.8)], push: 9.3, lift: -6.1 },
  ],
  footwork: { runTicks: 3, plant: coil, dash: [1.15, 1.55, 1.65, 1.3, 0.65, 0.7, 1.35, 1.1, 0.6, 0.3] },
  stances: {
    idle: [twinGuard, { ...twinGuard, wind: 2 }, twinRest, { ...twinRest, wind: 5 }, twinRest, { ...twinGuard, wind: -1 }],
    run: [
      sword([1, -16], [12, -26], [17, -1], [-18, -2], [1, -16], -174, 12, [[-6, -23], -151]),
      sword([1, -14], [12, -24], [7, -1], [-10, -11], [3, -15], 177, 9, [[-5, -21], -160]),
      sword([0, -16], [11, -27], [-16, -2], [17, -1], [0, -18], -164, 14, [[-8, -23], -175]),
      sword([0, -15], [11, -26], [-9, -10], [7, -1], [2, -15], -168, 11, [[-6, -22], -161]),
    ],
    jump: [turn, stream, high], fall: [flight, dive], block: [close, scissor], dash: [prowl, stream, turn, catchStep, coil],
    hurt: [stagger, recoil(coil)], knockdown: [recoil({ ...split, shoulder: [-12, -31], frontFoot: [18, -11] }), down],
    victory: [split, scissor, open],
  },
  actions: {
    light1: [[1, close], [2, scissor], [3, catchStep, 'shortEdge'], [6, hookUp], [9, scissor], [13, open]],
    light2: [[1, hookUp], [2, switchHands], [4, coil], [5, rake, 'edge'], [9, low], [12, coil], [16, prowl]],
    light3: [[1, low], [2, press], [3, scissor, 'shortEdge'], [7, catchStep], [12, hookUp], [17, open]],
    light4: [[1, scissor], [3, switchHands], [5, coil], [6, returnCut, 'edge'], [10, high], [13, split], [17, open]],
    light5: [[1, high], [2, split], [4, stream], [6, scissor], [7, twinFinish, 'edge'], [12, cleave], [16, coil], [21, close], [25, open]],
    drive: [[1, coil], [3, close], [4, catchStep, 'shortEdge'], [7, scissor], [9, returnCut, 'edge'], [13, high], [18, open]],
    cross: [[1, low], [3, turn], [4, press], [6, scissor, 'shortEdge'], [10, hookUp], [15, close], [20, prowl]],
    upAttack: [[1, prowl], [3, low], [4, coil], [5, high, 'edge'], [10, split], [16, turn], [22, flight]],
    downAttack: [[1, close], [4, split], [7, press], [9, rake, 'edge'], [14, low], [21, coil], [26, open]],
    airAttack: [[1, flight], [3, press], [4, turn, 'shortEdge'], [9, dive], [14, flight]],
    airFollow: [[1, turn], [3, dive], [4, flight, 'edge'], [9, high], [14, turn]],
    airSpike: [[1, split], [2, press], [3, dive, 'edge'], [10, flight], [16, turn]],
    specialNeutral: [[1, scissor], [3, close], [5, horizontal, 'shortEdge'], [8, overhead], [10, split], [11, press],
      [12, cleave, 'edge'], [15, rake], [18, coil], [21, open], [23, twinGuard]],
    specialForward: [[1, coil], [2, close], [3, scissor], [4, catchStep, 'shortEdge'], [7, hookUp], [9, coil], [11, returnCut, 'edge'], [14, high], [17, split], [21, close], [24, open]],
    specialBack: [[1, scissor], [3, low], [5, coil], [6, returnCut, 'edge'], [10, high], [15, close], [22, open]],
    specialUp: [[1, close], [3, low], [4, hookUp, 'shortEdge'], [7, coil], [9, high, 'edge'], [13, split], [20, flight]],
    specialDown: [[1, prowl], [3, close], [4, low, 'shortEdge'], [8, press], [10, rake, 'edge'], [16, coil], [22, open]],
    specialMotion: [[1, coil], [4, scissor], [6, catchStep, 'shortEdge'], [9, turn], [10, stream], [11, press],
      [13, rake, 'edge'], [16, low], [18, coil], [19, returnCut, 'edge'], [24, high], [28, open]],
    airSpecial: [[1, flight], [2, press], [3, turn, 'shortEdge'], [6, coil], [8, flight, 'edge'], [13, high], [17, turn]],
    waveRise: [[1, low], [3, coil], [4, high, 'edge'], [9, split], [15, close], [21, open]],
    waveSkim: [[1, scissor], [3, press], [5, rake, 'edge'], [10, low], [18, coil], [24, prowl]],
    waveRush: [[1, close], [3, catchStep], [5, returnCut, 'edge'], [15, high], [20, split], [26, open]],
    waveRetreat: [[1, low], [3, scissor], [4, hookUp, 'shortEdge'], [7, press], [10, rake, 'edge'], [15, coil], [22, prowl]],
    super1: [
      [1, close], [4, scissor], [7, horizontal, 'shortEdge'], [12, overhead], [18, { ...overhead, wind: 14 }],
      [21, split], [22, press], [24, cleave, 'edge'], [29, rake], [35, low], [40, switchHands], [43, coil], [48, open], [54, twinGuard],
    ],
    superUp: [[1, scissor], [3, close], [5, catchStep, 'shortEdge'], [8, hookUp], [10, low], [12, coil], [14, high, 'edge'], [19, split], [25, scissor], [31, open]],
    superDown: [[1, coil], [3, scissor], [5, catchStep, 'shortEdge'], [8, turn], [11, split], [13, press], [14, rake, 'edge'], [18, low], [25, coil], [32, prowl]],
  },
};

// Shorter turns leave room for the impact holds without stretching the three cuts.
export const trialMoonFrames = [13, 37, 80] as const;

function swing(pose: FighterPose, elbow: Joint, sweep: FighterPose['sweep'] = 'edge'): FighterPose {
  return { ...pose, elbow, sweep };
}

type ThreeCuts = Pick<Choreography['actions'], 'light1' | 'light2' | 'light5'>;

// A buffered attack can replace the contact pose as soon as hitstop ends.
// Carry the previous cut through the opening keys of the next one.
const lowExit = swing(sword([8, -12], [17, -22], [22, -1], [-19, -3], [24, -27], 32, 20), [15, -17]);
const beltTurn: FighterPose = { ...sword([3, -17], [1, -31], [18, -1], [-13, -3], [7, -24], [24, -21], 12), elbow: [-5, -19] };
const reverseGrip: FighterPose = { ...sword([0, -18], [-4, -32], [16, -1], [-14, -1], [-1, -26], [-21, -26], -5), elbow: [8, -20] };
const backSwing = sword([-2, -18], [-6, -32], [16, -1], [-14, -1], [-10, -28], -173, -12);
const singleCuts: ThreeCuts = {
  light1: [
    [1, sword([-6, -16], [-8, -30], [10, -6], [-16, -1], [-13, -37], -144, -4)],
    [3, swing(sword([-2, -18], [-4, -33], [14, -7], [-16, -1], [-1, -42], -103, 3), [-13, -37])],
    [4, swing(sword([1, -19], [5, -33], [18, -4], [-18, -1], [16, -44], -59, 9), [2, -44])],
    [5, swing(sword([5, -17], [11, -30], [21, -1], [-19, -1], [24, -38], -21, 14), [11, -39])],
    [6, swing(sword([7, -15], [13, -28], [22, -1], [-19, -2], [26, -31], 17, 18), [18, -21]), 'edge'],
    [8, lowExit], [9, sink], [12, drag], [15, guard],
  ],
  light2: [
    [1, lowExit],
    [2, sword([5, -12], [10, -23], [19, -1], [-17, -2], [9, -15], [26, -7], 7)],
    [3, sword([-2, -13], [-3, -26], [15, -4], [-14, -1], [-7, -16], [-32, -9], -3)],
    [4, sword([-6, -14], [-11, -26], [15, -5], [-14, -1], [-12, -22], -178, -9)],
    [5, swing(sword([-4, -14], [-7, -27], [17, -4], [-16, -1], [-3, -22], [-32, -13], -5), [-14, -19])],
    [6, swing(sword([1, -15], [5, -28], [20, -1], [-17, -1], [6, -23], [21, -13], 6), [-5, -17])],
    [7, swing(sword([6, -16], [12, -30], [21, -1], [-16, -3], [17, -26], [58, -27], 15), [7, -18]), 'edge'],
    [8, swing(sword([5, -17], [7, -31], [20, -1], [-15, -4], [15, -25], [48, -23], 17), [3, -18])],
    [9, beltTurn], [10, reverseGrip], [11, backSwing], [14, unsheathe], [17, parry], [20, guard],
  ],
  light5: [
    [1, beltTurn], [2, reverseGrip], [3, backSwing], [4, heave],
    [6, swing(sword([-3, -20], [-5, -35], [14, -8], [-14, -1], [-7, -51], -110, -3), [-15, -42])],
    [7, swing(sword([0, -21], [1, -37], [17, -5], [-16, -1], [5, -53], -82, 5), [-8, -46])],
    [8, swing(sword([3, -19], [8, -34], [21, -2], [-18, -1], [17, -49], -47, 12), [5, -43])],
    [9, swing(sword([5, -17], [13, -30], [23, -1], [-18, -1], [25, -42], -6, 18), [13, -36])],
    [10, swing(cleaveDown, [22, -23]), 'edge'],
    [12, swing(sword([9, -11], [15, -20], [24, -1], [-18, -4], [21, -20], 23, 22), [16, -11])],
    [14, swing(sword([8, -9], [13, -16], [24, -1], [-18, -4], [18, -10], 9, 17), [12, -10])],
    [16, grounded], [21, skid], [26, guard],
  ],
};

const twinLow = swing(sword([7, -12], [16, -21], [22, -1], [-19, -4], [22, -20], 17, 18, [[1, -32], -156]), [17, -13]);
const shortExit = swing(sword([4, -13], [7, -25], [18, -1], [-16, -3], [-10, -22], -164, 15, [[21, -19], 39]), [-4, -17], 'shortEdge');
const twinCuts: ThreeCuts = {
  light1: [
    [1, sword([-5, -16], [-8, -30], [12, -7], [-14, -1], [-11, -42], -139, -6, [[9, -28], -28])],
    [2, swing(sword([0, -17], [5, -29], [19, -4], [-17, -1], [12, -44], -78, 8, [[13, -17], 17]), [1, -39])],
    [3, swing(returnCut, [19, -15]), 'edge'], [4, twinLow], [6, rake], [10, coil], [13, prowl],
  ],
  light2: [
    [1, twinLow],
    [2, swing(sword([1, -14], [6, -26], [16, -6], [-13, -1], [10, -14], 12, 4, [[1, -39], -123]), [2, -19], 'shortEdge')],
    [3, swing(sword([-2, -16], [-3, -29], [15, -4], [-15, -1], [-4, -17], -175, -5, [[11, -42], -76]), [-11, -23], 'shortEdge')],
    [4, swing(sword([1, -17], [6, -30], [18, -2], [-16, -1], [-9, -21], -159, 5, [[21, -36], -32]), [-4, -25], 'shortEdge')],
    [5, swing(sword([5, -15], [12, -27], [20, -1], [-17, -2], [-8, -25], -151, 14, [[24, -27], 14]), [0, -19], 'shortEdge'), 'shortEdge'],
    [6, shortExit], [8, low], [12, turn], [15, close],
  ],
  light5: [
    [1, shortExit],
    [2, sword([-4, -14], [-6, -27], [14, -6], [-13, -1], [-12, -35], -149, -5, [[11, -15], 24])],
    [3, swing(sword([-3, -17], [-5, -31], [15, -6], [-14, -1], [-9, -45], -111, -4, [[13, -12], 12]), [-16, -36])],
    [4, swing(sword([1, -19], [3, -34], [18, -3], [-17, -1], [6, -49], -77, 5, [[17, -13], -8]), [-2, -41])],
    [5, swing(sword([4, -18], [9, -32], [21, -1], [-17, -1], [18, -45], -43, 12, [[20, -12], -23]), [9, -40])],
    [6, swing(sword([6, -16], [14, -29], [22, -1], [-18, -1], [24, -39], -12, 16, [[23, -14], -41]), [15, -33])],
    [7, swing(sword([8, -14], [16, -24], [22, -1], [-18, -3], [33, -33], 28, 20, [[27, -16], -49]), [22, -31]), 'edge'],
    [9, swing(sword([7, -13], [15, -23], [22, -1], [-18, -4], [24, -22], 33, 21, [[21, -33], -65]), [18, -16])],
    [11, rake], [15, scissor], [20, coil], [24, open],
  ],
};

export function trialBlade(awake: boolean): Choreography {
  const base = awake ? splitBlade : heavyBlade;
  const [first, second, last] = trialMoonFrames;
  const brace = awake ? close : parry;
  const thrown = recoil(sword([-4, -20], [-18, -25], [16, -14], [4, -5], [-2, -29], 7, -14,
    awake ? [[-22, -16], 28] : undefined));
  const crumple = recoil(sword([-5, -14], [-1, -25], [14, -1], [-14, -3], [7, -15], 18, -8,
    awake ? [[8, -24], 12] : undefined));
  return {
    ...base,
    comboStops: awake ? [3, 5, 2, 5, 15] : [5, 6, 6, 3, 18],
    beats: [
      awake
        ? { steps: [step(1, 11), step(3, 7), step(4, 0)], push: 1.7 }
        : { steps: [step(3, 3.6), step(5, 0.3)], push: 2.3 },
      awake
        ? { steps: [step(1, 9), step(3, 10), step(5, 0)], push: 2, link: 1 }
        : { steps: [step(1, 6), step(4, 8), step(7, 0.4)], push: 2.8, sound: 'returnSlice' },
      base.beats[2], base.beats[3],
      awake
        ? { steps: [step(1, 2), step(4, 8), step(7, 0)], push: 10.2, lift: -6.5, sound: 'twinCleave' }
        : { steps: [step(1, 0), step(5, 6), step(8, 5), step(10, 0)], push: 9.1, lift: -6.2 },
    ],
    stances: {
      ...base.stances,
      hurt: [awake ? stagger : stumble, crumple, recoil(brace)],
      knockdown: [thrown, recoil({ ...thrown, frontFoot: [14, -25], backFoot: [9, -11] }), awake ? down : fall],
    },
    actions: {
      ...base.actions,
      ...(awake ? twinCuts : singleCuts),
      cross: awake ? [
        [1, shortExit], [2, stream], [3, switchHands],
        [4, swing(sword([3, -16], [8, -30], [17, -3], [-16, -1], [10, -40], -62, 17, [[19, -20], 18]), [0, -37])],
        [5, swing(returnCut, [17, -16]), 'edge'], [6, twinLow], [8, scissor], [12, coil], [17, open],
      ] : [
        [1, beltTurn], [2, reverseGrip], [3, backSwing], [4, cock],
        [5, swing(sword([0, -18], [2, -31], [19, -6], [-17, -1], [4, -41], -89, 11), [-7, -38])],
        [6, swing(sword([4, -17], [10, -31], [19, -1], [-15, -3], [19, -34], -29, 14), [6, -34])],
        [7, swing(sword([6, -14], [13, -27], [22, -1], [-18, -2], [23, -23], 7, 21), [15, -16]), 'edge'],
        [9, lowExit], [10, beltTurn], [13, reverseGrip], [17, parry], [21, guard],
      ],
      specialNeutral: awake ? base.actions.specialNeutral : [
        [1, load], [4, cock], [7, stepIn], [9, crest], [10, chop, 'edge'], [15, sink], [22, drag], [26, guard],
      ],
      super1: awake ? base.actions.super1 : [
        [1, unsheathe], [4, cock], [8, heave], [11, crest], [first, chop, 'edge'], [18, sink],
        [21, grounded], [30, coilLow], [34, draw], [second, rise, 'edge'], [41, highGuard],
        [52, load], [58, drawBack], [68, { ...drawBack, wind: 20 }], [72, heave], [76, stepIn], [78, crest],
        [last, fullReach, 'edge'], [85, cleaveDown], [91, grounded], [98, drag], [103, guard],
      ],
    },
  };
}

export const staging: Staging = {
  burst: [[1, parry], [3, lift], [4, close], [7, scissor], [10, split], [16, switchHands], [19, high], [25, prowl], [31, twinGuard]],
  burstSound: 'bladeSplit',
  launch(move, shot, [frame, pose, part]) {
    if (frame !== shot.frame || (part !== 'edge' && part !== 'shortEdge')) {
      throw new Error(`${move.displayName}: missing release at ${shot.frame}`);
    }
    const [a, b] = contactLine(pose, part);
    // Free projectiles already travel once on the release tick.
    const offsetX = (a[0] + b[0]) / 2 - shot.vx;
    if (shot.kind === 'royalGetsuga') return { ...shot, offsetX, offsetY: -shot.height / 2, sfx: 'royalLaunch' };
    const cross = shot.kind === 'getsugaCross';
    return {
      ...shot, offsetX, offsetY: (a[1] + b[1]) / 2 - shot.vy,
      sfx: cross ? 'crossWave' : 'bladeWave', impactSfx: shot.impactSfx ?? (cross ? 'crossHit' : 'moonHit'),
      impact: shot.impact ?? (cross ? 'crossRift' : 'moonBurst'),
    };
  },
};
