import { body, handLaunch, recoil, trialStances, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

export const SPACIUM_FRAME = 24;
const wrestle = body([-3, -18], [3, -32], [16, -1], [-16, -1], [9, -23], [21, -31], 0, 'palm');
const tall = body([0, -23], [0, -39], [10, -1], [-9, -1], [-8, -22], [9, -22]);
const proud = body([0, -21], [1, -36], [13, -1], [-12, -1], [-7, -23], [8, -23]);
const cock = body([-6, -17], [-8, -31], [13, -1], [-17, -1], [-18, -24], [11, -29]);
const ready = body([-3, -19], [1, -34], [14, -1], [-15, -1], [8, -37], [18, -25], 0, 'palm');
const chop = body([4, -17], [9, -30], [17, -1], [-17, -1], [29, -26], [4, -23], 0, 'palm');
const slash = body([4, -15], [12, -26], [19, -1], [-14, -1], [28, -15], [9, -22], 0, 'palm');
const jab = body([3, -17], [10, -30], [17, -1], [-15, -1], [31, -30], [3, -23]);
const backhand = body([0, -16], [7, -31], [16, -1], [-13, -1], [5, -25], [32, -31], 0, 'palm');
const sweep = body([1, -10], [-4, -23], [37, -7], [-12, -1], [-13, -9], [7, -31]);
const kick = body([2, -20], [-5, -34], [34, -18], [-8, -1], [-17, -28], [11, -31]);
const rush = body([6, -15], [16, -25], [18, -1], [-19, -1], [28, -23], [18, -19]);
const push = body([5, -16], [8, -29], [16, -1], [-15, -1], [30, -24], [28, -31], 0, 'palm');
const rise = body([5, -16], [11, -29], [16, -4], [-15, -1], [30, -34], [3, -22]);
const flight = body([2, -20], [13, -30], [8, -4], [-14, -9], [29, -45], [5, -25]);
const rocket = body([3, -20], [20, -24], [-13, -13], [-17, -26], [42, -26], [22, -20]);
const jump = body([-1, -20], [4, -35], [9, -10], [-14, -5], [17, -44], [-5, -29]);
const drop = body([4, -17], [1, -31], [32, -10], [-8, -5], [-14, -26], [9, -34]);
const dive = body([3, -21], [17, -21], [-12, -8], [-16, -19], [37, -12], [21, -26]);
const cross = body([-1, -17], [4, -31], [17, -1], [-17, -1], [18, -31], [23, -26], 0, 'spacium');
const kneel = body([1, -11], [10, -22], [19, -1], [-18, -1], [23, -15], [28, -11], 0, 'spacium');
const open = body([0, -19], [0, -35], [17, -1], [-16, -1], [-22, -36], [21, -36], 0, 'palm');
const high = body([-1, -19], [-2, -35], [13, -1], [-14, -1], [-3, -51], [12, -25], 0, 'palm');
const windup = body([-5, -16], [-9, -31], [13, -1], [-17, -1], [-20, -42], [12, -26], 0, 'palm');
const launch = body([4, -17], [10, -31], [18, -1], [-14, -1], [31, -28], [-2, -22], 0, 'palm');
const aimUp = body([1, -17], [3, -32], [17, -1], [-15, -1], [22, -39], [11, -24], 0, 'palm');
const waist = body([4, -15], [10, -29], [16, -1], [-14, -1], [26, -19], [3, -20], 0, 'palm');
const ground = body([4, -12], [12, -23], [17, -1], [-16, -1], [25, -10], [5, -17], 0, 'palm');
const block = body([-4, -15], [-5, -30], [12, -1], [-12, -1], [7, -39], [11, -34], 0, 'palm');
const hurt = recoil(body([-2, -16], [-12, -29], [13, -4], [-12, -1], [-12, -14], [3, -23]));

const heelPlant = body([-1, -13], [4, -28], [19, -1], [-19, -1], [3, -20], [24, -27], 0, 'palm');
const reach = body([4, -20], [8, -36], [17, -1], [-16, -1], [31, -35], [-6, -23], 0, 'palm');
const stamp = { ...body([-3, -21], [-5, -36], [8, -9], [-8, -1], [7, -37], [17, -26], 0, 'palm'), frontKnee: [13, -25] as const };
const boot = body([5, -18], [-1, -34], [33, -10], [-9, -1], [-17, -30], [9, -38]);
const hammer = body([7, -11], [15, -22], [21, -1], [-16, -1], [30, -12], [-7, -35], 0, 'palm');
const windDown = body([6, -10], [19, -17], [22, -1], [-16, -1], [23, -5], [-3, -27], 0, 'palm');
const extend = body([2, -22], [7, -37], [15, -1], [-13, -1], [36, -31], [2, -22]);
const hover = body([3, -22], [16, -32], [-7, -7], [-16, -15], [35, -38], [1, -29]);
const bank = body([3, -21], [17, -28], [-13, -14], [-9, -27], [-4, -38], [37, -25]);
const checkFlight = body([2, -19], [-6, -33], [17, -1], [-9, -7], [-14, -25], [15, -26], 0, 'palm');
const scythe = body([4, -19], [-7, -30], [35, -30], [-12, -7], [-20, -20], [9, -31]);
const braceRay = { ...cross, hip: [-2, -16] as const, shoulder: [0, -29] as const, backFoot: [-18, -1] as const };
const lowRay = { ...kneel, hip: [-3, -10] as const, shoulder: [6, -22] as const, backFoot: [-22, -1] as const };

export function choreography(shin: boolean): Choreography {
  const guard = shin ? tall : wrestle;
  const run = body([0, -18], [7, -32], [17, -1], [-15, -5], [-5, -21], [18, -34]);
  const sprint = body([0, -18], [8, -31], [-16, -5], [17, -1], [21, -35], [-4, -20]);
  return {
    comboStops: shin ? [3, 3, 4, 3, 10] : [4, 4, 6, 4, 12],
    beats: shin ? [
      { steps: [step(1, 2.4), step(4, 0.6)], push: 2, sound: 'bodyBlow' },
      { steps: [step(1, 5.3), step(3, 0.8)], push: 1.6, link: 1, sound: 'chopHit' },
      { steps: [step(3, 5.5), step(6, 1.1)], push: 2.7 },
      { steps: [step(1, 5), step(4, 0.5)], push: 2, link: 1 },
      { steps: [step(2, 2), step(5, 8.2), step(8, 1.2)], push: 10.3, lift: -5.4, sound: 'chopFinish' },
    ] : [
      { steps: [step(3, 3.5), step(5, 0)], push: 2, sound: 'chopHit' },
      { steps: [step(3, 2.8), step(6, 2.2), step(7, 0)], push: 2.2 },
      { steps: [step(2, 3.5), step(4, 4.2), step(5, 0.5)], push: 2.8, sound: 'bodyBlow' },
      { steps: [step(3, 5.1), step(6, 0)], push: 2.1 },
      { steps: [step(3, 1.7), step(7, 6.2), step(10, 0)], push: 7.3, lift: -5.3, sound: 'chopFinish', recovery: 22 },
    ],
    footwork: {
      runTicks: shin ? 4 : 5, plant: shin ? checkFlight : heelPlant,
      dash: shin ? [0.8, 1.1, 1.3, 1.4, 1.4, 1.35, 1.1, 0.8, 0.5, 0.25] : [0.35, 0.55, 0.8, 1.2, 1.5, 1.5, 1.4, 1.2, 0.9, 0.6],
    },
    stances: {
      idle: [guard, { ...guard, shoulder: [guard.shoulder[0], guard.shoulder[1] + 1] }, guard, { ...guard, hand: [guard.hand[0] + 1, guard.hand[1] - 1] }],
      run: shin ? [hover, { ...hover, hand: [36, -39], frontFoot: [-11, -8] }, bank, { ...bank, backFoot: [-12, -24] }]
        : [heelPlant, { ...run, frontFoot: [3, -1], backFoot: [-3, -9], hand: [1, -29] }, sprint, stamp],
      jump: shin ? [flight, hover, bank] : [stamp, jump, flight], fall: shin ? [bank, checkFlight] : [open, jump],
      dash: shin ? [flight, hover, rocket, checkFlight] : [heelPlant, cock, rush, { ...rush, frontFoot: [22, -1] }, heelPlant],
      block: [block, ready], hurt: [hurt, recoil(cock)],
      knockdown: [recoil(body([-1, -21], [-14, -30], [17, -6], [-2, -2], [-17, -43], [5, -15])), recoil(tall, true)],
      victory: shin ? [flight, high, tall] : [open, proud],
    },
    actions: {
      light1: shin ? [[1, tall], [2, cock], [4, extend, 'hand'], [8, checkFlight], [13, tall]]
        : [[1, wrestle], [2, open], [4, ready], [5, reach, 'hand'], [9, chop], [12, heelPlant], [15, wrestle]],
      light2: shin ? [[1, checkFlight], [2, open], [3, backhand, 'offHand'], [7, flight], [12, proud], [15, tall]]
        : [[1, chop], [3, ready], [4, stamp], [7, boot, 'frontFoot'], [11, stamp], [14, heelPlant], [18, wrestle]],
      light3: shin ? [[1, flight], [3, bank], [5, jump], [6, scythe, 'frontFoot'], [11, checkFlight], [17, tall]]
        : [[1, stamp], [2, heelPlant], [4, cock], [5, jab, 'hand'], [10, rush], [14, ready], [19, wrestle]],
      light4: shin ? [[1, checkFlight], [2, high], [4, slash, 'hand'], [8, ground], [12, ready], [15, tall]]
        : [[1, cock], [3, wrestle], [5, heelPlant], [6, push, 'hand'], [11, ready], [16, wrestle]],
      light5: shin ? [[1, ground], [3, flight], [5, hover], [7, bank], [8, rocket, 'hand'], [14, dive], [18, checkFlight], [24, tall]]
        : [[1, heelPlant], [3, open], [5, high], [7, windup], [9, reach], [10, hammer, 'hand'], [15, windDown],
          [19, ground], [23, heelPlant], [28, wrestle]],
      drive: [[1, shin ? hover : heelPlant], [3, cock], [4, rush, 'hand'], [7, ready], [9, backhand, 'offHand'], [14, open], [19, guard]],
      cross: [[1, open], [3, shin ? bank : cock], [5, high], [6, chop, 'hand'], [11, slash], [14, heelPlant], [19, guard]],
      upAttack: [[1, guard], [2, heelPlant], [3, ground], [5, rise, 'hand'], [10, flight], [17, shin ? hover : jump]],
      downAttack: [[1, guard], [3, open], [5, high], [8, reach], [9, slash, 'hand'], [15, windDown], [20, heelPlant], [24, guard]],
      airAttack: [[1, shin ? bank : jump], [3, stamp], [4, drop, 'frontFoot'], [10, kick], [14, jump]],
      airFollow: [[1, checkFlight], [3, hover], [4, dive, 'hand'], [9, rocket], [14, open]],
      airSpike: [[1, flight], [2, stamp], [3, drop, 'frontFoot'], [10, slash], [14, ground], [18, guard]],
      waveRise: [[1, wrestle], [4, waist], [8, aimUp], [15, ready], [19, guard]],
      waveSkim: [[1, cock], [5, ground], [11, waist], [19, guard]],
      waveRush: [[1, wrestle], [4, rush], [5, shin ? rocket : jab, 'hand'], [15, rush], [20, ready], [26, guard]],
      waveRetreat: [[1, ready], [4, aimUp], [7, cock], [10, waist], [15, ready], [22, guard]],
      specialNeutral: shin ? [[1, tall], [2, open], [4, windup], [6, launch], [9, waist], [13, checkFlight], [20, tall]]
        : [[1, wrestle], [3, heelPlant], [5, ready], [7, windup], [9, launch], [12, chop], [16, ready], [21, wrestle]],
      specialForward: shin ? [[1, flight], [3, hover], [5, rocket, 'hand'], [8, bank], [10, jab, 'hand'], [15, rush], [18, checkFlight], [24, tall]]
        : [[1, wrestle], [2, heelPlant], [4, cock], [6, run], [7, rush, 'hand'], [15, chop], [19, heelPlant], [25, wrestle]],
      specialBack: shin ? [[1, tall], [3, high], [6, waist], [12, jump], [20, tall]]
        : [[1, wrestle], [3, block], [7, push, 'hand'], [13, ready], [21, wrestle]],
      specialUp: shin ? [[1, cock], [4, wrestle], [5, rise, 'hand'], [9, flight], [17, jump], [26, tall]]
        : [[1, ready], [3, ground], [7, rise, 'hand'], [11, flight], [19, ready], [25, wrestle]],
      specialDown: shin ? [[1, open], [4, cock], [7, waist], [9, ground], [17, ready], [24, tall]]
        : [[1, ready], [4, wrestle], [8, sweep, 'frontFoot'], [16, ground], [24, wrestle]],
      specialMotion: shin ? [[1, tall], [4, open], [8, ready], [10, cross], [14, braceRay], [22, cross], [27, ready], [32, tall]]
        : [[1, wrestle], [3, heelPlant], [5, open], [8, high], [11, windup], [12, reach], [13, slash, 'hand'], [19, windDown], [25, ready], [33, wrestle]],
      airSpecial: shin ? [[1, bank], [3, windup], [4, waist], [6, jump], [8, ground], [12, dive], [16, checkFlight], [20, tall]]
        : [[1, jump], [2, stamp], [4, drop, 'frontFoot'], [14, slash], [17, heelPlant], [21, wrestle]],
      super1: shin ? [[1, open], [4, high], [7, windup], [9, aimUp], [12, ready], [13, launch], [16, chop], [17, waist],
        [21, ground], [26, checkFlight], [33, tall]]
        : [[1, heelPlant], [2, open], [4, windup], [7, launch], [10, chop], [12, ready], [15, waist], [17, open], [18, windup],
          [21, launch], [25, reach], [28, chop], [32, heelPlant], [37, wrestle]],
      superUp: shin ? [[1, tall], [3, windup], [6, waist], [9, launch], [12, rise], [15, aimUp], [22, open], [31, tall]]
        : [[1, ready], [5, high], [9, windup], [12, waist], [16, jump], [18, windup], [21, launch], [26, open], [30, high], [34, windup],
          [35, launch], [43, chop], [52, ready], [59, wrestle]],
      superDown: shin ? [[1, tall], [4, open], [7, wrestle], [9, heelPlant], [10, kneel], [14, lowRay], [23, kneel], [31, waist], [37, tall]]
        : [[1, wrestle], [5, heelPlant], [9, open], [16, high], [21, ready], [SPACIUM_FRAME, cross], [28, braceRay],
          [37, cross], [44, braceRay], [51, cross], [56, ready], [62, heelPlant], [67, wrestle]],
    },
  };
}

export function trialChops(shin: boolean): Choreography {
  const base = choreography(shin);
  const shoulder = body([6, -14], [20, -23], [21, -1], [-20, -3], [27, -21], [15, -31], 12);
  const over = body([-3, -22], [-7, -37], [11, -8], [-12, -1], [-16, -55], [14, -34], 5, 'palm');
  const split = body([2, -20], [6, -33], [20, -2], [-16, -1], [23, -49], [-7, -29], 8, 'palm');
  const fold = body([1, -18], [8, -32], [-8, -12], [14, -12], [8, -48], [23, -24], 10, 'palm');
  const breakPalm = body([6, -20], [18, -26], [-3, -7], [-13, -25], [34, -13], [5, -41], 14, 'palm');
  return {
    ...base,
    comboStops: shin ? [4, 5, 4, 3, 13] : [6, 6, 6, 4, 16],
    stances: trialStances(base.stances, heelPlant,
      body([0, -17], [-17, -20], [10, -28], [19, -14], [-20, -7], [-2, -37], -8)),
    beats: [
      { steps: [step(1, shin ? 7 : 4.4), step(4, 0.8)], push: 1.7, sound: shin ? 'bodyBlow' : 'chopHit' },
      { steps: [step(1, 5), step(4, 3.8), step(6, 0)], push: 1.8, sound: shin ? 'chopHit' : 'kickHit' },
      base.beats[2], base.beats[3],
      { steps: [step(1, 3), step(5, shin ? 10 : 5), step(9, 0.7)],
        push: shin ? 11.6 : 7.4, lift: shin ? -5.4 : -7, sound: 'chopFinish', recovery: 23 },
    ],
    actions: {
      ...base.actions,
      light1: shin ? [[1, checkFlight], [2, hover], [4, extend, 'hand'], [8, flight], [12, tall]]
        : [[1, heelPlant], [3, windup], [4, open], [5, reach, 'hand'], [8, chop], [11, slash], [15, wrestle]],
      light2: shin ? [[1, flight], [2, open], [4, backhand, 'offHand'], [7, bank], [12, tall]]
        : [[1, chop], [2, slash], [4, stamp], [6, boot, 'frontFoot'], [10, stamp], [15, heelPlant]],
      light5: shin ? [[1, bank], [3, checkFlight], [4, hover], [5, rush], [7, rocket, 'hand'], [12, dive], [17, checkFlight], [23, tall]]
        : [[1, stamp], [3, heelPlant], [5, over], [8, split], [10, reach], [11, hammer, 'hand'],
          [15, windDown], [21, ground], [26, heelPlant], [30, wrestle]],
      downAttack: shin ? [[1, bank], [2, checkFlight], [4, rocket, 'hand'], [7, hover], [9, fold],
        [11, split], [12, breakPalm, 'hand'], [16, dive], [19, windDown], [23, heelPlant], [28, tall]]
        : [[1, stamp], [2, heelPlant], [4, cock], [6, shoulder, 'hand'], [10, ready], [11, open],
          [12, over], [16, split], [17, reach], [18, hammer, 'hand'], [22, windDown], [27, ground], [32, wrestle]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, heelPlant], [4, open], [9, flight], [13, hover], [18, checkFlight], [23, proud], [29, tall]],
  burstSound: 'ultraRise',
  launch(move, shot, key) {
    const start = handLaunch(move, shot, key);
    if (shot.kind === 'beam') {
      if (key[1].gesture !== 'spacium') throw new Error(`${move.displayName}：光线未对齐交叉手臂`);
      return start;
    }
    return { ...start, sfx: shot.kind === 'ultraRay' ? 'ultraRay' : 'slashRing', impact: 'lightBurst', impactSfx: 'specHit' };
  },
};
