import { body, handLaunch, recoil, type Choreography, type Staging } from '../choreography';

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

export function choreography(shin: boolean): Choreography {
  const guard = shin ? tall : wrestle;
  const run = body([0, -18], [7, -32], [17, -1], [-15, -5], [-5, -21], [18, -34]);
  const sprint = body([0, -18], [8, -31], [-16, -5], [17, -1], [21, -35], [-4, -20]);
  return {
    comboStops: shin ? [3, 4, 4, 4, 9] : [5, 4, 6, 5, 11],
    stances: {
      idle: [guard, { ...guard, shoulder: [guard.shoulder[0], guard.shoulder[1] + 1] }, guard, { ...guard, hand: [guard.hand[0] + 1, guard.hand[1] - 1] }],
      run: shin ? [flight, rocket, { ...rocket, shoulder: [20, -25] }] : [run, { ...run, frontFoot: [1, -1], backFoot: [-7, -10] }, sprint, { ...sprint, frontFoot: [-7, -10], backFoot: [2, -1] }],
      jump: [jump, flight], fall: [open, jump], dash: shin ? [flight, rocket] : [cock, rush],
      block: [block, ready], hurt: [hurt, recoil(cock)], knockdown: [hurt, recoil(tall, true)], victory: shin ? [flight, high, tall] : [open, proud],
    },
    actions: {
      light1: shin ? [[1, tall], [3, jab, 'hand'], [8, ready], [12, tall]] : [[1, wrestle], [3, ready], [5, chop, 'hand'], [11, wrestle]],
      light2: shin ? [[1, cock], [4, backhand, 'offHand'], [9, wrestle], [14, tall]] : [[1, ready], [4, jump], [6, kick, 'frontFoot'], [12, wrestle], [17, ready]],
      light3: shin ? [[1, jump], [5, kick, 'frontFoot'], [10, ready], [16, tall]] : [[1, ready], [4, cock], [7, jab, 'hand'], [13, ready], [19, wrestle]],
      light4: [[1, ready], [3, open], [5, shin ? slash : push, 'hand'], [10, chop], [15, guard]],
      light5: [[1, ready], [4, shin ? flight : high], [7, shin ? rocket : slash, 'hand'], [14, rush], [21, guard]],
      drive: [[1, cock], [4, rush, 'hand'], [7, ready], [9, backhand, 'offHand'], [14, ready], [19, guard]],
      cross: [[1, open], [3, cock], [6, chop, 'hand'], [13, push], [18, guard]],
      upAttack: [[1, wrestle], [3, ground], [5, rise, 'hand'], [10, flight], [17, jump]],
      downAttack: [[1, guard], [4, high], [8, ready], [9, slash, 'hand'], [15, ground], [24, guard]],
      airAttack: [[1, jump], [4, drop, 'frontFoot'], [10, kick], [14, jump]],
      airFollow: [[1, jump], [4, dive, 'hand'], [9, rocket], [14, open]],
      airSpike: [[1, flight], [3, drop, 'frontFoot'], [10, slash], [17, wrestle]],
      waveRise: [[1, wrestle], [4, waist], [8, aimUp], [15, ready], [19, guard]],
      waveSkim: [[1, cock], [5, ground], [11, waist], [19, guard]],
      waveRush: [[1, wrestle], [4, rush], [5, shin ? rocket : jab, 'hand'], [15, rush], [20, ready], [26, guard]],
      waveRetreat: [[1, ready], [4, aimUp], [7, cock], [10, waist], [15, ready], [22, guard]],
      specialNeutral: shin ? [[1, open], [4, windup], [6, launch], [12, chop], [20, tall]]
        : [[1, wrestle], [4, ready], [7, windup], [9, launch], [14, chop], [20, wrestle]],
      specialForward: shin ? [[1, flight], [5, rocket, 'hand'], [8, rush], [10, jab, 'hand'], [17, ready], [23, tall]]
        : [[1, cock], [4, wrestle], [7, rush, 'hand'], [15, chop], [23, wrestle]],
      specialBack: shin ? [[1, tall], [3, high], [6, waist], [12, jump], [20, tall]]
        : [[1, wrestle], [3, block], [7, push, 'hand'], [13, ready], [21, wrestle]],
      specialUp: shin ? [[1, cock], [4, wrestle], [5, rise, 'hand'], [9, flight], [17, jump], [26, tall]]
        : [[1, ready], [3, ground], [7, rise, 'hand'], [11, flight], [19, ready], [25, wrestle]],
      specialDown: shin ? [[1, open], [4, cock], [7, waist], [9, ground], [17, ready], [24, tall]]
        : [[1, ready], [4, wrestle], [8, sweep, 'frontFoot'], [16, ground], [24, wrestle]],
      specialMotion: shin ? [[1, tall], [5, open], [9, ready], [10, cross], [27, ready], [32, tall]]
        : [[1, wrestle], [4, open], [8, high], [11, ready], [13, slash, 'hand'], [19, ground], [25, ready], [33, wrestle]],
      airSpecial: shin ? [[1, flight], [4, waist], [6, jump], [8, ground], [14, open], [19, jump]]
        : [[1, jump], [4, drop, 'frontFoot'], [14, slash], [20, wrestle]],
      super1: shin ? [[1, open], [4, high], [7, windup], [9, aimUp], [13, launch], [17, waist], [22, ground], [31, tall]]
        : [[1, open], [4, windup], [7, launch], [11, ready], [15, waist], [18, windup], [21, launch], [27, chop], [35, wrestle]],
      superUp: shin ? [[1, tall], [3, windup], [6, waist], [9, launch], [12, rise], [15, aimUp], [22, open], [31, tall]]
        : [[1, ready], [5, high], [9, windup], [12, waist], [16, jump], [18, windup], [21, launch], [26, open], [30, high], [34, windup],
          [35, launch], [43, chop], [52, ready], [59, wrestle]],
      superDown: shin ? [[1, tall], [4, open], [8, wrestle], [10, kneel], [31, waist], [37, tall]]
        : [[1, wrestle], [5, ready], [9, open], [16, high], [21, ready], [SPACIUM_FRAME, cross], [55, ready], [62, wrestle]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, wrestle], [4, open], [9, flight], [16, high], [23, tall], [29, ready]],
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
