import { VOLLEY_CLONES, VOLLEY_RELEASE } from '../../../engine/finishers';
import type { EchoStrike, FighterPose, Joint, PoseTrack, ShurikenKind, StrikePart } from '../../../engine/types';
import { recoil, type Choreography, type Staging } from '../choreography';
import { step as stride } from '../kit';

function palm(hip: Joint, shoulder: Joint, frontFoot: Joint, backFoot: Joint,
  hand: Joint, offHand: Joint, wind: number): FighterPose {
  return { hip, shoulder, frontFoot, backFoot, hand, offHand, wind };
}

const wait = palm([-2, -21], [0, -35], [11, -1], [-10, -1], [16, -33], [-8, -22], 0);
const bounce = palm([-2, -20], [0, -34], [11, -1], [-10, -1], [17, -31], [-9, -23], 4);
const ready = palm([-3, -17], [3, -30], [14, -1], [-14, -1], [18, -26], [-11, -28], 6);
const fold = palm([-5, -17], [-4, -30], [13, -1], [-14, -1], [6, -29], [9, -36], -3);
const seal = { ...palm([-1, -20], [1, -34], [12, -1], [-12, -1], [10, -35], [12, -32], 0), seal: true };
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

function kunai(pose: FighterPose, tip: Joint): FighterPose {
  return { ...pose, weapon: { kind: 'kunai', tip } };
}

function rod(pose: FighterPose, tip: Joint, offTip?: Joint): FighterPose {
  return { ...pose, weapon: { kind: 'staff', tip, offTip } };
}

function rasengan(pose: FighterPose, radius: number): FighterPose {
  return { ...pose, chakra: { kind: 'rasengan', radius, center: [pose.hand[0] + radius * 0.5, pose.hand[1] - 1] } };
}

const armed = kunai(palm([-2, -20], [2, -34], [12, -1], [-12, -1], [15, -25], [-9, -22], 2), [27, -18]);
const lower = kunai(palm([-3, -19], [2, -33], [12, -1], [-12, -1], [14, -24], [-10, -22], 4), [26, -16]);
const sage = rod(palm([0, -22], [1, -36], [11, -1], [-11, -1], [13, -23], [-10, -25], 2), [30, -49], [-22, -54]);
const sageLow = rod(palm([-1, -21], [1, -35], [11, -1], [-11, -1], [12, -22], [-11, -24], 6), [30, -47], [-23, -53]);
const cut = kunai(push, [43, -30]);
const stab = rod(push, [52, -27]);
const kneel = rod(lowPalm, [49, -10]);
const gather = palm([-3, -16], [-1, -30], [13, -1], [-14, -1], [10, -23], [17, -25], 7);
const overhead = palm([0, -21], [1, -36], [12, -1], [-12, -1], [7, -53], [-10, -23], 10);
const cast = palm([5, -15], [13, -28], [17, -1], [-17, -1], [29, -31], [-2, -22], 15);
const sprint = palm([2, -13], [17, -21], [16, -1], [-18, -5], [-6, -16], [-2, -30], 17);
const skid = palm([-2, -9], [8, -19], [20, -1], [-10, -1], [16, -4], [-8, -30], -7);
const spring = { ...palm([1, -19], [8, -30], [7, -14], [-15, -7], [17, -36], [-10, -24], 11), frontKnee: [14, -25] as const };
const spin = palm([1, -15], [9, -26], [-12, -8], [7, -1], [-9, -30], [23, -19], 15);
const backFist = palm([5, -16], [14, -29], [17, -1], [-16, -3], [-7, -23], [34, -30], 12);
const turnKick = palm([3, -16], [-6, -26], [32, -23], [-7, -1], [-21, -19], [8, -33], 15);
const handPlant = palm([0, -14], [-9, -16], [10, -26], [13, -3], [-16, -2], [8, -13], 10);
const flipKick = palm([3, -20], [-11, -13], [30, -41], [19, -6], [-19, -2], [2, -8], -4);
const halfTurn = palm([1, -15], [6, -24], [-18, -12], [9, -4], [18, -11], [-1, -35], 13);
const pushOff = palm([1, -21], [5, -36], [13, -12], [-10, -2], [26, -43], [-6, -19], 14);
const doublePalm = palm([5, -14], [13, -25], [18, -1], [-14, -2], [33, -22], [31, -28], 17);
const windThrow = palm([-7, -17], [-13, -29], [18, -3], [-16, -1], [-19, -51], [10, -25], -4);
const sailBack = rod(palm([1, -21], [10, -31], [-4, -4], [-18, -11], [18, -17], [-6, -28], 17), [-6, -7], [-32, -32]);
const braceRod = rod(palm([0, -12], [5, -25], [18, -1], [-14, -1], [16, -23], [-10, -22], 6), [20, -1], [-30, -8]);
const carry = rasengan(push, 9);
const sageCarry = rasengan(reach, 11);
const drivingStep: Pick<FighterPose, 'frontFoot' | 'backFoot' | 'offHand' | 'wind'> = {
  frontFoot: [-12, -8], backFoot: [15, -1], offHand: [-6, -29], wind: 17,
};
export const shurikenRelease = { windShuriken: 26, lavaShuriken: 23, beastShuriken: 31 };
export const windAssist = [
  palm([0, -18], [5, -31], [12, -1], [-13, -1], [23, -24], [21, -28], 4),
  palm([1, -16], [9, -29], [14, -1], [-13, -1], [27, -26], [25, -21], 9),
];

const paths = (pose: FighterPose): FighterPose => ({ ...pose, finisher: 'sixPaths' });
const sageMode = (pose: FighterPose): FighterPose => ({ ...pose, finisher: 'sage' });
export const volleyPoses = { rise: lift, hold: overhead, windup: sail, cast, exit: reach };
// One through eight tails: core colour, rim, release offset and flight time.
export const tailBlades = [
  ['#dfab63', '#fff1b0', 1, 24], ['#388afa', '#c9feff', 4, 26],
  ['#2de3e8', '#ddfdff', 0, 23], ['#ff5716', '#fff28e', 3, 25],
  ['#f5dab2', '#fffcef', 5, 19], ['#83f6c5', '#fbffe6', 2, 27],
  ['#bded60', '#f5ffc1', 6, 21], ['#b07bff', '#fcd0fe', 1, 21],
] as const;
const raisedStar: FighterPose = paths({
  ...overhead, chakra: { kind: 'windShuriken', radius: 35, center: [7, -73] },
});

export function sageDive(frame: number, reverse: boolean, radius: number): EchoStrike {
  const plunge: FighterPose = { ...dive, hand: [32, -6] };
  return {
    reverse, elevation: 12, travel: radius * 0.8, arc: 0, drop: 112,
    track: [
      [frame - 10, sageMode(lift)], [frame - 7, sageMode(rasengan(sail, 7))],
      [frame - 3, sageMode(rasengan(glide, radius * 0.65))],
      [frame, sageMode(rasengan(plunge, radius)), 'chakra'], [frame + 9, sageMode(plant)], [frame + 12, fold],
    ],
  };
}

function throwTrack(kind: ShurikenKind, radius: number): PoseTrack {
  const frame = shurikenRelease[kind];
  function ball(pose: FighterPose, size: number, dx: number, dy: number): FighterPose {
    return { ...pose, chakra: { kind, radius: size, center: [pose.hand[0] + dx, pose.hand[1] + dy] } };
  }
  return [
    [1, seal], [3, ball(gather, 5, 4, -1)], [6, ball(gather, 10, 4, -2)],
    [10, ball(lift, radius * 0.52, 0, -8)], [13, ball(overhead, radius * 0.76, 0, -10)],
    [frame - 7, ball({ ...overhead, wind: 15 }, radius, 0, -12)],
    [frame - 4, ball(windThrow, radius, -2, -11)], [frame - 2, ball(lift, radius, 6, -10)],
    [frame - 1, ball(sail, radius, 6, -10)], [frame, ball(cast, radius, 8, 2), 'chakra'],
    [frame + 1, cast], [frame + 4, reach], [frame + 7, skid], [frame + 11, crouch], [frame + 16, kind === 'windShuriken' ? armed : sage],
  ];
}

const run = [
  palm([1, -17], [13, -26], [17, -1], [-17, -3], [-8, -21], [-3, -31], 12),
  palm([1, -15], [13, -24], [4, -1], [-10, -10], [-7, -19], [-4, -30], 9),
  palm([0, -17], [13, -26], [-17, -3], [16, -1], [-6, -29], [-7, -21], 13),
  palm([0, -16], [13, -25], [-11, -11], [5, -1], [-6, -24], [-6, -25], 10),
];

const echoes: Record<'push' | 'heel' | 'rise' | 'dive' | 'sweep' | 'giant', [FighterPose, FighterPose, StrikePart, FighterPose]> = {
  push: [windup, push, 'hand', reach],
  heel: [chamber, heel, 'frontFoot', kick],
  rise: [crouch, rise, 'hand', sky],
  dive: [sail, dive, 'hand', plant],
  sweep: [turn, sweep, 'frontFoot', crouch],
  giant: [rasengan(sail, 8), rasengan(dive, 15), 'chakra', plant],
};

export function echoStrike(frame: number, kind: keyof typeof echoes, reverse: boolean, elevation: number): EchoStrike {
  const [before, contact, part, after] = echoes[kind];
  const enter = Math.max(1, frame - 8);
  return {
    reverse, travel: reverse ? 58 : 45, elevation,
    arc: kind === 'dive' || kind === 'giant' ? 36 : kind === 'heel' ? 16 : 0,
    track: [[enter, run[0]], [enter + 2, run[2]], [frame - 2, before], [frame, contact, part], [frame + 3, after], [frame + 6, fold]],
  };
}

const stances: Choreography['stances'] = {
  idle: [armed, { ...armed, wind: 1 }, lower, { ...lower, wind: 6 }, lower, { ...armed, wind: 3 }],
  run: [sprint, run[1], { ...sprint, frontFoot: [-12, -8], backFoot: [14, -1] }, run[3]],
  jump: [spring, lift, sail], fall: [glide, halfTurn], dash: [crouch, sprint, run[2], glide, skid], block: [wall, fold],
  hurt: [flinch, recoil(fold)], knockdown: [recoil(palm([-3, -18], [-16, -25], [13, -7], [1, -3], [2, -39], [-24, -11], -9)), down],
  victory: [turn, seal, wait],
};

export const swiftPalm: Choreography = {
  comboStops: [2, 3, 4, 2, 9],
  beats: [
    { steps: [stride(1, 5.4), stride(3, 0.5)], push: 1.7, link: 1 },
    { steps: [stride(1, 6.2), stride(3, 1.35)], push: 1.5, link: 1 },
    { steps: [stride(2, 3.3), stride(5, 4.5), stride(6, 0)], push: 2.7 },
    { steps: [stride(1, 6.2), stride(4, 0.3)], push: 1.6, link: 1 },
    { steps: [stride(2, 5.6), stride(5, 2.5), stride(7, 0)], push: 6, lift: -8.1 },
  ],
  footwork: { runTicks: 3, plant: skid, dash: [1.3, 1.55, 1.4, 1.15, 1, 0.95, 0.85, 0.55, 0.25] },
  stances,
  actions: {
    light1: [[1, kunai(sprint, [-17, -20])], [2, kunai(step, [12, -34])], [3, cut, 'weapon'], [6, kunai(reach, [46, -16])], [9, turn], [13, armed]],
    light2: [[1, turn], [2, fold], [3, backFist, 'offHand'], [6, spin], [10, ready], [14, bounce]],
    light3: [[1, spin], [3, chamber], [5, spring], [6, turnKick, 'frontFoot'], [9, chamber], [13, skid], [18, ready]],
    light4: [[1, chamber], [2, lean], [3, crouch], [4, lowPalm, 'hand'], [7, plant], [10, skid], [14, ready]],
    light5: [[1, plant], [3, halfTurn], [5, handPlant], [7, flipKick, 'frontFoot'], [11, handPlant], [14, halfTurn],
      [17, skid], [21, fold], [25, armed]],
    drive: [[1, sprint], [3, step], [4, push, 'hand'], [7, turn], [8, fold], [9, backhand, 'offHand'], [13, spin], [18, ready]],
    cross: [[1, fold], [3, sail], [4, spin], [5, chamber], [6, heel, 'frontFoot'], [10, kick], [14, spring], [19, wait]],
    upAttack: [[1, ready], [2, skid], [3, crouch], [4, windup], [5, rise, 'hand'], [9, sky], [14, lift], [20, sail]],
    downAttack: [[1, fold], [4, chamber], [7, turn], [9, sweep, 'frontFoot'], [13, plant], [18, crouch], [25, wait]],
    airAttack: [[1, spring], [3, sail], [4, glide, 'hand'], [9, dive], [13, halfTurn], [17, sail]],
    airFollow: [[1, glide], [2, spin], [3, chamber], [4, wheel, 'frontFoot'], [9, scissor], [14, sail]],
    airSpike: [[1, lift], [2, sail], [3, dive, 'hand'], [10, halfTurn], [15, spring], [19, sail]],
    specialNeutral: [[1, turn], [3, seal], [6, { ...seal, wind: 10 }], [8, fold], [10, skid], [13, crouch], [15, turn], [20, bounce], [25, armed]],
    specialForward: [
      [1, rasengan(gather, 3)], [3, rasengan(windup, 5)], [5, rasengan(lean, 7)], [7, rasengan(step, 8)],
      [8, carry, 'chakra'], [11, { ...carry, ...drivingStep }], [14, carry], [17, { ...carry, ...drivingStep }],
      [20, reach], [22, plant], [24, skid], [28, fold], [33, ready], [38, armed],
    ],
    specialBack: [[1, seal], [3, fold], [6, sail], [10, wall], [16, turn], [22, bounce], [27, wait]],
    specialUp: [[1, armed], [3, kunai(lean, [20, -10])], [5, kunai(rise, [39, -35])], [6, kunai(sky, [29, -58]), 'weapon'], [11, lift], [16, chamber], [22, armed]],
    specialDown: [[1, step], [3, crouch], [6, sweep, 'frontFoot'], [11, plant], [16, lean], [23, bounce]],
    specialMotion: [[1, seal], [4, rasengan(gather, 4)], [8, rasengan(gather, 9)], [10, rasengan(windup, 12)],
      [12, rasengan(step, 13)], [14, rasengan(lean, 15)], [15, rasengan(push, 15), 'chakra'], [19, skid], [24, wall], [29, armed]],
    airSpecial: [[1, rasengan(lift, 4)], [3, rasengan(sail, 7)], [4, rasengan(dive, 9), 'chakra'], [12, halfTurn], [17, sail]],
    waveRise: [[1, crouch], [3, seal], [7, lift], [12, sky], [17, turn], [22, bounce]],
    waveSkim: [[1, turn], [4, lean], [7, plant], [12, crouch], [18, fold], [24, wait]],
    waveRush: [[1, sprint], [3, kunai(windup, [-16, -29])], [5, cut, 'weapon'], [15, reach], [18, skid], [21, turn], [25, armed]],
    waveRetreat: [[1, seal], [4, sail], [9, fold], [14, wall], [21, ready], [26, wait]],
    super1: throwTrack('windShuriken', 25),
    superUp: [
      [1, seal], [4, sageMode(fold)], [8, sageMode(seal)], [15, sageMode(sky)], [20, sageMode(turn)],
      [26, sageMode(seal)], [34, sageMode(rise)], [40, sageMode(lift)], [46, sageMode(sail)],
      [53, sageMode(plant)], [60, sageMode(crouch)], [66, turn], [72, armed],
    ],
    superDown: [
      [1, seal], [5, fold], [9, paths({ ...seal, kurama: true })], [13, paths({ ...wait, kurama: true })],
      [19, paths(seal)], [24, paths(rasengan(gather, 5))], [30, paths(rasengan(gather, 10))],
      [36, paths({ ...lift, chakra: { kind: 'windShuriken', center: [15, -55], radius: 16 } })],
      [42, paths({ ...overhead, chakra: { kind: 'windShuriken', center: [7, -68], radius: 25 } })],
      [50, raisedStar], [VOLLEY_RELEASE - 16, { ...raisedStar, wind: 17 }], [VOLLEY_RELEASE, raisedStar, 'chakra'],
      [VOLLEY_RELEASE + 1, paths(cast)], [VOLLEY_RELEASE + 7, paths(reach)], [VOLLEY_RELEASE + 15, paths(plant)],
      [VOLLEY_RELEASE + 26, paths(crouch)], [VOLLEY_RELEASE + 34, paths(sageLow)],
      [VOLLEY_RELEASE + 42, turn], [VOLLEY_RELEASE + 49, armed],
    ],
  },
};

export const twinPalm: Choreography = {
  comboStops: [3, 4, 3, 3, 10],
  beats: [
    { steps: [stride(2, 5.95), stride(4, 0.6)], push: 2, sound: 'staffHit' },
    { steps: [stride(2, 3.8), stride(4, 6.6), stride(6, 1)], push: 2.3, sound: 'staffHit' },
    { steps: [stride(1, 6.3), stride(4, 1.4)], push: 2, link: 1 },
    { steps: [stride(1, 6.6), stride(3, 0.6)], push: 1.6, link: 1 },
    { steps: [stride(2, 2.2), stride(5, 6.5), stride(8, 0.3)], push: 4.8, lift: -8.7 },
  ],
  footwork: { runTicks: 3, plant: braceRod, dash: [0.7, 1.4, 1.65, 1.6, 1.3, 1.15, 0.9, 0.45, 0.25] },
  stances: {
    ...stances, idle: [sage, { ...sage, wind: 4 }, sageLow, { ...sageLow, wind: 8 }, sageLow, { ...sage, wind: 1 }],
    run: [braceRod, sailBack, { ...sailBack, frontFoot: [-16, -7], backFoot: [14, -1] }, rod(spring, [-4, -25]), run[0]],
    jump: [spring, sailBack, lift], fall: [sailBack, glide], dash: [braceRod, sailBack, glide, spring, braceRod],
    block: [fold, wall], victory: [sky, lift, seal],
  },
  actions: {
    light1: [[1, sageLow], [2, braceRod], [3, rod(step, [19, -37])], [4, stab, 'weapon'], [7, rod(reach, [53, -16])], [11, lean], [14, sage]],
    light2: [[1, rod(step, [22, -11])], [3, braceRod], [5, rod(crouch, [33, -3])], [6, kneel, 'weapon'], [10, skid], [14, fold], [18, sage]],
    light3: [[1, skid], [2, spin], [3, chamber], [4, kick, 'frontFoot'], [8, heel], [11, spring], [16, sageLow]],
    light4: [[1, chamber], [2, windup], [3, doublePalm, 'hand'], [7, plant], [11, fold], [14, ready]],
    light5: [[1, plant], [3, crouch], [5, windup], [7, rise], [8, pushOff, 'hand'], [12, sky], [16, lift], [20, braceRod], [26, sage]],
    drive: [[1, lean], [3, turn], [4, backhand, 'offHand'], [6, step], [8, chamber], [9, heel, 'frontFoot'], [14, kick], [19, ready]],
    cross: [[1, seal], [3, sail], [5, step], [6, reach, 'hand'], [10, lowPalm], [14, lean], [19, ready]],
    upAttack: [[1, lean], [3, plant], [4, step], [5, backhand, 'offHand'], [9, sky], [16, chamber], [21, lift]],
    downAttack: [[1, turn], [4, fold], [7, lean], [9, lowPalm, 'hand'], [13, plant], [19, crouch], [25, ready]],
    airAttack: [[1, lift], [3, chamber], [4, wheel, 'frontFoot'], [9, scissor], [14, sail]],
    airFollow: [[1, wheel], [3, sail], [4, glide, 'hand'], [9, dive], [15, lift]],
    airSpike: [[1, turn], [2, wheel], [3, scissor, 'frontFoot'], [10, dive], [15, glide]],
    specialNeutral: [[1, braceRod], [3, seal], [6, fold], [8, turn], [11, spin], [14, crouch], [16, seal], [20, wall], [25, sageLow]],
    specialForward: [
      [1, rasengan(gather, 4)], [3, rasengan(lean, 7)], [5, rasengan(step, 9)], [7, sageCarry, 'chakra'],
      [9, { ...sageCarry, ...drivingStep }], [12, sageCarry], [15, { ...sageCarry, ...drivingStep }],
      [17, spin], [19, seal], [21, plant], [25, skid], [29, braceRod], [34, sage],
    ],
    specialBack: [[1, ready], [3, seal], [6, lift], [10, sail], [14, wall], [21, turn], [28, ready]],
    specialUp: [[1, rod(plant, [37, -6])], [3, rod(windup, [-25, -10])], [5, rod(rise, [41, -49]), 'weapon'], [8, rod(sky, [27, -68])], [13, lift], [19, seal], [24, sage]],
    specialDown: [[1, lean], [3, crouch], [5, sweep, 'frontFoot'], [10, plant], [14, seal], [19, turn], [25, ready]],
    specialMotion: [[1, turn], [4, seal], [7, fold], [10, skid], [12, sprint], [15, spin], [17, chamber],
      [19, heel, 'frontFoot'], [24, kick], [27, spring], [31, braceRod]],
    airSpecial: [[1, sailBack], [3, lift], [4, wheel, 'frontFoot'], [9, scissor], [13, halfTurn], [19, spring]],
    waveRise: [[1, fold], [4, turn], [8, sky], [13, seal], [18, wall], [22, ready]],
    waveSkim: [[1, seal], [4, plant], [8, crouch], [14, turn], [19, lean], [25, ready]],
    waveRush: [[1, crouch], [3, rod(step, [25, -12])], [5, stab, 'weapon'], [15, kneel], [20, turn], [25, sage]],
    waveRetreat: [[1, lean], [4, lift], [9, seal], [15, fold], [22, turn], [27, ready]],
    super1: throwTrack('lavaShuriken', 28),
    superUp: [[1, fold], [3, lean], [5, windup], [6, rise, 'hand'], [10, sky], [14, lift], [19, seal], [24, turn], [28, plant], [34, crouch], [40, ready]],
    superDown: throwTrack('beastShuriken', 33),
  },
};

export function trialPalm(awake: boolean): Choreography {
  const base = awake ? twinPalm : swiftPalm;
  const drive = rasengan(palm([3, -11], [18, -19], [21, -2], [-17, -8], [30, -17], [-9, -30], 20), awake ? 12 : 10);
  const runStep = { ...drive, ...drivingStep, offHand: [-8, -14] as const };
  const brace = palm([-5, -11], [-4, -23], [17, -1], [-13, -1], [9, -22], [6, -28], -6);
  const thrown = recoil(palm([-3, -16], [-18, -24], [15, -12], [6, -4], [0, -34], [-23, -10], -12));
  return {
    ...base,
    comboStops: awake ? [3, 4, 5, 3, 13] : [3, 4, 5, 2, 12],
    beats: [
      awake ? { steps: [stride(1, 8), stride(3, 1)], push: 1.7, link: 1, sound: 'staffHit' } : base.beats[0],
      { ...base.beats[1], steps: [stride(1, 6.5), stride(4, 3), stride(6, 0)] },
      { ...base.beats[2], steps: [stride(1, 6.8), stride(4, 4), stride(6, 0)] },
      base.beats[3], base.beats[4],
    ],
    stances: {
      ...base.stances,
      hurt: [flinch, recoil(palm([0, -12], [6, -23], [16, -1], [-12, -1], [10, -18], [6, -27], -7)), recoil(fold)],
      knockdown: [thrown, recoil({ ...thrown, frontFoot: [12, -26], backFoot: [17, -12] }), down],
    },
    actions: {
      ...base.actions,
      light1: awake
        ? [[1, braceRod], [3, stab, 'weapon'], [7, rod(reach, [53, -16])], [11, sageLow]]
        : [[1, kunai(sprint, [-17, -20])], [4, cut, 'weapon'], [7, kunai(reach, [46, -16])], [11, armed]],
      light2: awake
        ? [[1, rod(step, [22, -11])], [3, braceRod], [5, kneel, 'weapon'], [9, skid], [14, sage]]
        : [[1, turn], [4, backFist, 'offHand'], [8, spin], [13, ready]],
      light3: awake
        ? [[1, spin], [3, chamber], [5, kick, 'frontFoot'], [9, heel], [13, sageLow]]
        : [[1, spin], [4, chamber], [6, turnKick, 'frontFoot'], [10, halfTurn], [15, ready]],
      light5: awake
        ? [[1, plant], [4, windup], [6, rise], [7, pushOff, 'hand'], [12, sky], [17, lift], [23, sage]]
        : [[1, halfTurn], [4, handPlant], [8, flipKick, 'frontFoot'], [13, handPlant], [17, skid], [23, armed]],
      upAttack: awake
        ? [[1, braceRod], [2, rod(step, [-18, -8])], [3, rod(lean, [38, -13])],
          [4, rod(palm([4, -16], [10, -29], [17, -9], [-12, -5], [22, -23], [-6, -33], 20), [48, -43]), 'weapon'],
          [8, rod(sky, [14, -65])], [11, rod(lift, [-15, -53])], [17, sail], [21, sageLow]]
        : [[1, skid], [2, plant], [3, handPlant], [4, { ...handPlant, frontFoot: [27, -16], backFoot: [3, -22] }],
          [6, flipKick, 'frontFoot'], [10, kick], [13, halfTurn], [17, scissor], [21, sail]],
      specialForward: [
        [1, rasengan(gather, 3)], [3, rasengan(windup, 6)], [awake ? 5 : 6, rasengan(lean, 8)],
        [awake ? 6 : 8, drive, 'chakra'], [awake ? 9 : 11, runStep], [awake ? 12 : 14, drive], [awake ? 15 : 17, runStep],
        [awake ? 17 : 20, plant], [awake ? 21 : 24, skid], [awake ? 25 : 28, brace],
        [awake ? 30 : 33, ready], [awake ? 35 : 38, awake ? sage : armed],
      ],
    },
  };
}

export const staging: Staging = {
  burst: [
    [1, fold], [3, seal], [4, { ...seal, kurama: true }], [8, { ...sky, kurama: true }],
    [13, { ...wait, kurama: true }], [18, { ...ready, kurama: true }], [22, crouch], [24, braceRod], [27, sageLow], [31, sage],
  ],
  burstSound: 'echoBurst',
  prepare(track) {
    const charge = track.find(([, pose]) => pose.chakra);
    if (charge) return { frame: charge[0], sfx: 'spiralCharge', charge: true };
  },
  launch(move, shot, [frame, pose, part], cues) {
    if (shot.volleyIndex !== undefined) {
      if (shot.lifeFrames <= 2 || shot.volleyIndex < 0 || shot.volleyIndex > VOLLEY_CLONES || !move.targetRange) {
        throw new Error(`${move.displayName}: invalid volley arc`);
      }
      if (shot.volleyIndex < VOLLEY_CLONES) return shot;
      if (!pose.chakra || part !== 'chakra' || frame !== shot.frame) throw new Error(`${move.displayName}: missing final throw`);
      const [offsetX, offsetY] = pose.chakra.center;
      return { ...shot, offsetX, offsetY };
    }
    if (part !== 'chakra' || pose.chakra?.kind !== shot.kind || frame !== shot.frame) {
      throw new Error(`${move.displayName}: missing release at ${shot.frame}`);
    }
    const [x, y] = pose.chakra.center;
    cues.push({ frame: shot.frame - 12, sfx: 'windRise', charge: true });
    return {
      ...shot, offsetX: x - shot.vx, offsetY: y - shot.vy,
      sfx: 'shurikenThrow', impactSfx: shot.impactSfx ?? 'vortexHit', impact: shot.impact ?? 'windVortex',
    };
  },
};
