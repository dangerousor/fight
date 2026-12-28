import { BLINK_FRAME, CORE_IMPACT, CORE_RELEASE } from '../../../engine/finishers';
import { body, handLaunch, recoil, type Choreography, type Staging } from '../choreography';

const guard = body([-2, -18], [1, -32], [14, -1], [-15, -1], [9, -32], [17, -26]);
const stand = body([0, -19], [-1, -33], [12, -1], [-12, -1], [-10, -18], [10, -19], 4);
const low = body([-3, -15], [4, -29], [17, -1], [-16, -1], [7, -22], [18, -33], 5);
const brace = body([-4, -17], [-5, -32], [12, -1], [-14, -1], [5, -40], [11, -35]);
const load = body([-7, -15], [-8, -29], [12, -1], [-18, -1], [-10, -23], [12, -28], 5);
const lunge = body([5, -16], [13, -27], [18, -1], [-17, -1], [35, -29], [8, -22], 12);
const jab = body([3, -17], [9, -30], [16, -1], [-16, -1], [7, -25], [32, -26], 5);
const hook = body([5, -14], [13, -25], [17, -1], [-15, -1], [30, -18], [18, -32], 8);
const spin = body([0, -20], [-4, -33], [13, -16], [-6, -1], [-12, -26], [12, -29], 7);
const kick = body([5, -19], [0, -32], [36, -28], [-8, -1], [-15, -24], [11, -33], 10);
const sweep = body([4, -10], [-1, -22], [37, -6], [-9, -1], [-13, -9], [12, -23], 12);
const heel = body([4, -14], [7, -27], [32, -14], [-13, -1], [2, -22], [17, -27], 4);
const upper = body([5, -19], [9, -32], [15, -10], [-12, -1], [25, -44], [12, -23], 10);
const scoop = body([5, -16], [12, -27], [18, -7], [-13, -1], [33, -32], [12, -21], 8);
const high = body([2, -20], [-5, -31], [25, -45], [-6, -1], [-16, -22], [9, -30], 5);
const jump = body([0, -17], [4, -31], [9, -10], [-13, -7], [-6, -21], [14, -37], 8);
const dive = body([3, -18], [11, -26], [32, -11], [-14, -17], [5, -37], [19, -30], 13);
const fly = body([6, -18], [15, -25], [11, -5], [-14, -13], [35, -19], [12, -30], 15);
const hammer = body([5, -15], [13, -25], [16, -8], [-14, -14], [27, -8], [24, -11], 14);
const repel = body([-2, -16], [0, -32], [19, -1], [-17, -1], [-16, -22], [21, -24], 11, 'palm');
const orb = body([2, -17], [7, -30], [17, -1], [-15, -1], [31, -28], [-3, -21], 6, 'palm');
const other = body([0, -18], [5, -31], [18, -1], [-16, -1], [0, -22], [25, -21], 8, 'palm');
const down = body([2, -12], [10, -23], [18, -1], [-17, -1], [24, -10], [8, -23], 7, 'palm');
const aim = body([-4, -16], [-6, -30], [17, -1], [-16, -1], [-10, -21], [-1, -25], 3, 'palm');
const charge = body([-6, -15], [-10, -28], [16, -1], [-18, -1], [-22, -17], [-16, -26], 12, 'palm');
const push = body([6, -15], [13, -27], [19, -1], [-17, -1], [26, -28], [25, -33], 16, 'palm');
const cast = body([4, -16], [12, -26], [13, -6], [-14, -9], [23, -13], [18, -18], 11, 'palm');
const gather = body([0, -21], [-2, -36], [12, -1], [-13, -1], [-11, -54], [10, -54], 5, 'palm');
const raise = body([-3, -19], [-7, -34], [15, -1], [-17, -1], [-19, -52], [0, -55], 11, 'palm');
const hurt = recoil(body([-2, -17], [-11, -30], [14, -2], [-10, -1], [-19, -20], [8, -28], -7));

export function choreography(golden: boolean): Choreography {
  const ready = golden ? stand : guard;
  const exhale = { ...ready, shoulder: [ready.shoulder[0], ready.shoulder[1] + 1] as const, wind: 3 };
  const run = body([0, -17], [9, -28], [15, -1], [-15, -7], [-7, -21], [18, -33], 12);
  return {
    comboStops: golden ? [3, 3, 5, 4, 10] : [4, 5, 6, 4, 9],
    stances: {
      idle: [ready, exhale, { ...exhale, wind: 5 }, ready],
      run: [run, { ...run, frontFoot: [4, -1], backFoot: [-6, -11] },
        { ...run, frontFoot: [-17, -7], backFoot: [15, -1], hand: [18, -33], offHand: [-5, -21] }, jump],
      jump: [jump, spin], fall: [jump, low], block: [brace], dash: [load, fly],
      hurt: [hurt, recoil(load)], knockdown: [hurt, recoil(guard, true)], victory: [repel, gather, guard],
    },
    actions: {
      light1: golden ? [[1, low], [3, lunge, 'hand'], [7, guard], [12, low]] : [[1, load], [3, guard], [4, jab, 'offHand'], [9, guard]],
      light2: golden ? [[1, guard], [4, hook, 'hand'], [9, spin], [13, low]] : [[1, guard], [3, spin], [5, kick, 'frontFoot'], [10, spin], [15, low]],
      light3: golden ? [[1, low], [3, spin], [5, kick, 'frontFoot'], [10, spin], [15, low]] : [[1, spin], [4, load], [6, lunge, 'hand'], [11, hook], [18, guard]],
      light4: [[1, low], [3, load], [5, golden ? jab : hook, golden ? 'offHand' : 'hand'], [10, guard], [15, ready]],
      light5: golden ? [[1, load], [4, low], [7, upper, 'hand'], [14, jump], [21, low]] : [[1, low], [4, spin], [7, kick, 'frontFoot'], [14, heel], [20, guard]],
      drive: [[1, load], [4, hook, 'hand'], [7, low], [9, jab, 'offHand'], [14, guard], [20, ready]],
      cross: [[1, low], [3, spin], [6, kick, 'frontFoot'], [12, spin], [17, ready]],
      upAttack: [[1, guard], [3, low], [5, scoop, 'hand'], [9, upper], [14, jump], [19, spin]],
      downAttack: [[1, ready], [4, high], [7, kick], [9, heel, 'frontFoot'], [14, sweep], [21, ready]],
      airAttack: [[1, jump], [4, dive, 'frontFoot'], [10, spin], [15, jump]],
      airFollow: [[1, spin], [4, fly, 'hand'], [11, jump], [15, brace]],
      airSpike: [[1, brace], [3, hammer, 'hand'], [11, dive], [16, low]],
      waveRise: [[1, load], [4, { ...orb, hand: [22, -18] }], [8, upper], [13, guard], [18, ready]],
      waveSkim: [[1, guard], [3, low], [5, down], [11, sweep], [17, low], [22, ready]],
      waveRush: [[1, low], [3, fly], [5, lunge, 'hand'], [16, hook], [21, ready]],
      waveRetreat: [[1, brace], [4, { ...orb, hand: [23, -36] }], [7, low], [10, { ...other, offHand: [21, -14] }, 'offHand'], [16, load], [23, ready]],
      specialNeutral: golden ? [[1, low], [3, aim], [5, orb], [8, load], [11, other, 'offHand'], [16, low], [22, guard]]
        : [[1, guard], [4, load], [7, aim], [10, orb], [15, other], [20, guard]],
      specialForward: golden ? [[1, low], [4, jab, 'offHand'], [7, aim], [10, push, 'hand'], [16, low], [21, guard]]
        : [[1, load], [3, low], [5, lunge, 'hand'], [12, hook], [19, guard]],
      specialBack: golden ? [[1, brace], [3, aim], [7, orb], [12, guard], [20, low]]
        : [[1, guard], [3, brace], [7, spin], [10, sweep, 'frontFoot'], [17, heel], [22, low], [26, guard]],
      specialUp: golden ? [[1, load], [4, upper, 'hand'], [8, spin], [10, high, 'frontFoot'], [15, kick], [22, jump]]
        : [[1, load], [3, low], [6, lunge, 'hand'], [10, hook], [12, upper, 'hand'], [17, spin], [22, guard]],
      specialDown: golden ? [[1, spin], [5, high], [9, kick], [11, heel, 'frontFoot'], [17, sweep], [26, low]]
        : [[1, low], [4, brace], [7, repel], [15, low], [22, guard]],
      specialMotion: golden ? [[1, low], [4, load], [6, jab, 'offHand'], [8, guard], [10, hook, 'hand'], [14, aim], [17, push, 'hand'], [23, low], [29, guard]]
        : [[1, low], [4, aim], [8, charge], [11, low], [12, push, 'hand'], [20, lunge], [28, low], [33, guard]],
      airSpecial: golden ? [[1, jump], [4, cast], [6, spin], [8, cast], [15, jump]] : [[1, jump], [4, aim], [7, cast], [12, spin], [17, jump]],
      super1: golden ? [[1, low], [3, aim], [6, charge], [10, aim], [12, push], [36, orb], [41, low]]
        : [[1, guard], [3, aim], [6, charge], [12, { ...charge, wind: 16 }], [14, aim], [15, push], [44, orb], [50, guard]],
      superUp: golden ? [[1, low], [3, load], [6, scoop, 'hand'], [9, upper], [11, spin], [12, brace], [16, dive, 'frontFoot'], [24, heel], [33, low]]
        : [[1, low], [3, aim], [7, charge], [BLINK_FRAME, aim], [16, push], [20, push], [24, push], [28, push], [35, orb], [41, low], [46, guard]],
      superDown: golden ? [[1, low], [3, jump], [6, aim], [10, charge], [14, aim], [16, cast], [20, cast], [24, cast], [32, spin], [40, low]]
        : [[1, low], [3, repel], [6, gather], [18, { ...gather, wind: 10 }], [24, raise], [CORE_RELEASE, push],
          [33, down], [40, low], [CORE_IMPACT, brace], [CORE_IMPACT + 7, repel], [65, low], [74, guard]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, load], [4, repel], [10, { ...repel, wind: 18 }], [18, brace], [25, low], [31, stand]],
  burstSound: 'superSaiyan',
  launch(move, shot, key) {
    const start = handLaunch(move, shot, key);
    if (shot.kind === 'beam') return start;
    return { ...start, impact: 'kiBurst', impactSfx: shot.knockdown ? 'hitSuper' : 'palmHit' };
  },
};
