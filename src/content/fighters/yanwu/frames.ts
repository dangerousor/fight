import { BLINK_FRAME, CORE_IMPACT, CORE_RELEASE } from '../../../engine/finishers';
import { body, handLaunch, recoil, trialStances, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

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
const plant = body([-2, -11], [6, -24], [17, -1], [-15, -1], [-6, -19], [18, -24], 9);
const bounce = body([-1, -21], [3, -35], [12, -5], [-10, -2], [10, -36], [18, -28], 6);
const spring = body([1, -20], [8, -33], [16, -5], [-12, -12], [-4, -30], [18, -34], 10);
const dart = body([1, -14], [15, -20], [-9, -3], [-21, -9], [-5, -18], [21, -26], 18);
const skid = body([2, -14], [-4, -27], [20, -1], [-11, -2], [8, -31], [-12, -19], 14);
const chamber = { ...body([1, -20], [-4, -33], [9, -13], [-5, -1], [4, -35], [12, -26], 5), frontKnee: [15, -26] as const };
const snap = body([2, -20], [-2, -34], [30, -17], [-5, -1], [7, -31], [-13, -24], 7);
const twist = body([-2, -16], [0, -30], [11, -2], [-12, -1], [-14, -27], [17, -33], 9);
const cross = body([6, -16], [15, -27], [20, -1], [-15, -3], [38, -27], [9, -35], 14);
const liver = { ...body([4, -13], [12, -24], [19, -1], [-14, -1], [29, -18], [16, -34], 8), elbow: [16, -12] as const };
const turn = body([0, -17], [8, -28], [-10, -12], [5, -1], [19, -20], [-11, -33], 15);
const coil = { ...body([1, -22], [-8, -32], [5, -23], [-3, -1], [-19, -26], [11, -36], 18), frontKnee: [14, -33] as const };
const roundhouse = body([4, -22], [-10, -30], [33, -39], [-4, -1], [-23, -17], [1, -36], 17);
const follow = body([3, -20], [-9, -27], [33, -25], [-6, -1], [-20, -14], [4, -32], -8);
const thrust = body([6, -18], [-7, -28], [39, -28], [-13, -8], [-18, -23], [8, -31], 16);
const climb = body([5, -23], [10, -38], [12, -17], [-8, -2], [24, -51], [-4, -25], 17);
const castBack = body([-3, -12], [-12, -25], [17, -1], [-17, -1], [-23, -19], [-15, -14], 14, 'palm');
const braceWave = { ...push, hip: [2, -13] as const, shoulder: [9, -26] as const, backFoot: [-21, -1] as const, wind: 21 };

export function choreography(golden: boolean): Choreography {
  const ready = golden ? stand : guard;
  const exhale = { ...ready, shoulder: [ready.shoulder[0], ready.shoulder[1] + 1] as const, wind: 3 };
  return {
    comboStops: golden ? [3, 3, 5, 2, 11] : [3, 3, 5, 4, 11],
    beats: golden ? [
      { steps: [step(1, 5.9), step(3, 0.8)], push: 2, link: 1 },
      { steps: [step(1, 3.6), step(2, 6.5), step(4, 0)], push: 1.6, sound: 'bodyBlow' },
      { steps: [step(2, 2), step(4, 6.5), step(6, 0.8)], push: 3 },
      { steps: [step(1, 6.8), step(3, 1)], push: 1.5, link: 1 },
      { steps: [step(2, 2.8), step(6, 6), step(8, 0.6)], push: 4.5, lift: -9.1, sound: 'risingBlow' },
    ] : [
      { steps: [step(2, 4.8), step(4, 0.6)], push: 1.6, link: 1 },
      { steps: [step(2, 4.5), step(5, 0)], push: 2.4 },
      { steps: [step(1, 2.2), step(3, 6), step(4, 0.6)], push: 2.2, sound: 'bodyBlow', recovery: 17 },
      { steps: [step(2, 3.6), step(5, 4.4), step(6, 0)], push: 1.7, sound: 'bodyBlow' },
      { steps: [step(3, 2.9), step(6, 6.6), step(9, 0)], push: 6.2, lift: -7.7 },
    ],
    footwork: {
      runTicks: golden ? 2 : 3, plant,
      dash: golden ? [1, 1.8, 1.9, 1.5, 1.1, 0.9, 0.7, 0.5, 0.4, 0.3] : [0.45, 0.75, 1.25, 1.5, 1.5, 1.45, 1.2, 0.95, 0.6, 0.35],
    },
    stances: {
      idle: [ready, exhale, { ...exhale, wind: 5 }, ready],
      run: golden ? [low, dart, { ...dart, frontFoot: [-15, -8], backFoot: [-7, -2], wind: 21 },
        body([2, -14], [14, -21], [-13, -10], [13, -1], [19, -27], [-5, -18], 16), spring, plant]
        : [low, { ...bounce, frontFoot: [4, -1], backFoot: [-6, -10] }, spring,
          { ...guard, frontFoot: [-15, -5], backFoot: [13, -1], hand: [17, -27], offHand: [8, -34] },
          { ...bounce, frontFoot: [-9, -11], backFoot: [4, -1] }, { ...spring, frontFoot: [10, -6], backFoot: [-12, -4] }],
      jump: [spring, jump, { ...chamber, backFoot: [-13, -9] }], fall: [jump, { ...low, frontFoot: [14, -7] }],
      block: [brace, { ...brace, hip: [-5, -15] }], dash: golden ? [low, dart, fly, dart, skid] : [load, spring, dart, fly, skid],
      hurt: [hurt, recoil(load)], knockdown: [recoil(body([-2, -20], [-15, -28], [17, -10], [1, -3], [-24, -11], [4, -36], -13)),
        recoil(guard, true)], victory: [repel, gather, guard],
    },
    actions: {
      light1: golden ? [[1, low], [2, twist], [3, lunge, 'hand'], [6, low], [11, stand]]
        : [[1, guard], [2, load], [3, twist], [4, jab, 'offHand'], [7, guard], [11, bounce], [14, guard]],
      light2: golden ? [[1, low], [2, load], [4, liver, 'hand'], [7, plant], [11, low], [16, stand]]
        : [[1, guard], [2, spin], [3, chamber], [5, snap, 'frontFoot'], [8, chamber], [10, low], [15, guard]],
      light3: golden ? [[1, plant], [3, turn], [4, coil], [6, thrust, 'frontFoot'], [10, spin], [14, plant], [19, stand]]
        : [[1, chamber], [2, twist], [3, low], [4, cross, 'hand'], [8, lunge], [11, plant], [15, guard]],
      light4: golden ? [[1, spin], [2, twist], [3, jab, 'offHand'], [7, low], [13, stand]]
        : [[1, lunge], [2, plant], [4, load], [5, twist], [6, liver, 'hand'], [10, hook], [13, low], [17, guard]],
      light5: golden ? [[1, twist], [2, low], [4, plant], [6, scoop], [7, upper], [8, climb, 'hand'], [13, spring], [18, plant], [25, stand]]
        : [[1, plant], [3, twist], [5, turn], [7, coil], [9, roundhouse, 'frontFoot'], [13, follow], [16, turn], [20, plant], [25, guard]],
      drive: [[1, golden ? dart : load], [3, plant], [4, hook, 'hand'], [7, twist], [9, jab, 'offHand'], [14, low], [19, ready]],
      cross: [[1, plant], [3, turn], [5, coil], [6, kick, 'frontFoot'], [12, follow], [15, chamber], [18, ready]],
      upAttack: [[1, guard], [2, plant], [4, low], [5, scoop, 'hand'], [9, upper], [12, climb], [16, jump], [21, spin]],
      downAttack: [[1, ready], [2, chamber], [4, high], [7, kick], [9, heel, 'frontFoot'], [14, sweep], [18, plant], [23, ready]],
      airAttack: [[1, jump], [2, chamber], [4, dive, 'frontFoot'], [10, spin], [15, spring]],
      airFollow: [[1, spin], [3, dart], [4, fly, 'hand'], [11, jump], [15, brace]],
      airSpike: [[1, brace], [2, gather], [3, hammer, 'hand'], [11, dive], [16, plant]],
      waveRise: [[1, load], [2, aim], [4, { ...orb, hand: [22, -18] }], [7, scoop], [10, upper], [15, guard], [19, ready]],
      waveSkim: [[1, guard], [2, aim], [3, plant], [5, down], [11, sweep], [17, low], [22, ready]],
      waveRush: [[1, low], [2, dart], [3, fly], [5, lunge, 'hand'], [16, cross], [18, skid], [23, ready]],
      waveRetreat: [[1, brace], [4, { ...orb, hand: [23, -36] }], [7, low], [10, { ...other, offHand: [21, -14] }, 'offHand'], [16, load], [23, ready]],
      specialNeutral: golden ? [[1, low], [3, aim], [5, orb], [7, twist], [9, load], [11, other, 'offHand'], [14, brace], [19, low], [23, stand]]
        : [[1, guard], [3, twist], [6, aim], [9, low], [10, orb], [13, { ...orb, shoulder: [3, -31], hand: [24, -33] }], [17, brace], [21, guard]],
      specialForward: golden ? [[1, plant], [3, twist], [4, jab, 'offHand'], [7, castBack], [9, aim], [10, push, 'hand'], [15, braceWave], [18, low], [23, stand]]
        : [[1, load], [2, plant], [3, dart], [4, twist], [5, lunge, 'hand'], [12, cross], [14, hook], [18, skid], [21, guard]],
      specialBack: golden ? [[1, brace], [3, skid], [5, aim], [7, orb], [11, brace], [16, low], [23, stand]]
        : [[1, guard], [3, brace], [6, turn], [8, spin], [10, sweep, 'frontFoot'], [17, heel], [20, plant], [26, guard]],
      specialUp: golden ? [[1, plant], [3, scoop], [4, upper, 'hand'], [8, coil], [10, high, 'frontFoot'], [15, kick], [19, chamber], [23, jump]]
        : [[1, load], [3, low], [5, twist], [6, lunge, 'hand'], [10, hook], [12, upper, 'hand'], [17, climb], [20, spin], [24, guard]],
      specialDown: golden ? [[1, spin], [3, coil], [5, high], [9, kick], [11, heel, 'frontFoot'], [17, sweep], [22, plant], [27, low]]
        : [[1, low], [3, plant], [4, brace], [7, repel], [12, skid], [16, low], [22, guard]],
      specialMotion: golden ? [[1, low], [4, load], [6, jab, 'offHand'], [8, twist], [10, hook, 'hand'], [14, castBack],
        [16, aim], [17, push, 'hand'], [22, braceWave], [25, low], [29, guard]]
        : [[1, low], [4, aim], [8, castBack], [10, charge], [11, low], [12, push, 'hand'], [18, braceWave], [22, lunge], [28, low], [33, guard]],
      airSpecial: golden ? [[1, spring], [3, aim], [4, cast], [6, spin], [8, cast], [12, brace], [16, jump]]
        : [[1, jump], [4, aim], [6, spin], [7, cast], [11, brace], [14, spin], [17, jump]],
      super1: golden ? [[1, low], [3, aim], [5, charge], [8, castBack], [11, aim], [12, push], [15, braceWave], [21, push],
        [27, braceWave], [35, push], [38, orb], [42, low], [45, stand]]
        : [[1, guard], [3, aim], [6, charge], [10, castBack], [13, charge], [14, aim], [15, push], [18, braceWave],
          [25, push], [30, braceWave], [38, push], [44, orb], [47, plant], [52, guard]],
      superUp: golden ? [[1, plant], [3, load], [6, scoop, 'hand'], [9, climb], [11, spin], [12, brace], [14, chamber],
        [16, dive, 'frontFoot'], [24, heel], [29, plant], [36, low]]
        : [[1, low], [3, aim], [7, charge], [10, castBack], [BLINK_FRAME, aim], [16, push], [20, braceWave], [24, push],
          [28, braceWave], [35, orb], [41, low], [46, guard]],
      superDown: golden ? [[1, plant], [3, spring], [6, aim], [10, charge], [14, aim], [16, cast], [19, brace],
        [20, cast], [23, spin], [24, cast], [29, brace], [34, jump], [40, low]]
        : [[1, plant], [3, repel], [6, gather], [18, { ...gather, wind: 10 }], [24, raise], [CORE_RELEASE, push],
          [31, braceWave], [34, down], [40, low], [CORE_IMPACT, brace], [CORE_IMPACT + 7, repel], [65, plant], [74, guard]],
    },
  };
}

export function trialFists(golden: boolean): Choreography {
  const base = choreography(golden);
  const unwind = body([4, -16], [12, -27], [18, -1], [-15, -5], [-2, -24], [27, -31], 14);
  const knee = { ...body([6, -20], [9, -33], [23, -25], [-13, -2], [-8, -30], [21, -38], 16),
    frontKnee: [29, -34] as const };
  const arch = body([1, -22], [-11, -31], [7, -54], [-10, -11], [-24, -24], [4, -34], 22);
  const axe = body([4, -20], [4, -34], [35, -7], [-17, -23], [-12, -38], [13, -32], 18);
  const scuff = body([6, -16], [12, -27], [23, -2], [-16, -19], [-5, -40], [21, -31], 19);
  return {
    ...base,
    comboStops: golden ? [3, 4, 5, 2, 12] : [4, 5, 6, 4, 14],
    stances: trialStances(base.stances, plant,
      body([-1, -17], [-16, -22], [17, -31], [12, -10], [-23, -9], [-4, -37], -17)),
    beats: [
      { steps: [step(1, golden ? 8.4 : 5.5), step(golden ? 3 : 4, 0.4)], push: 1.6, link: 2 },
      { steps: [step(1, golden ? 7 : 5), step(4, 2), step(6, 0)], push: 1.8, sound: golden ? 'bodyBlow' : 'kickHit' },
      { ...base.beats[2], steps: [step(1, 5.5), step(4, 5.8), step(6, 0.6)] }, base.beats[3],
      { steps: [step(1, 3.4), step(4, 7.5), step(7, 1)], push: golden ? 5.5 : 8, lift: golden ? -9.5 : -6.5,
        sound: golden ? 'risingBlow' : 'kickFinish' },
    ],
    actions: {
      ...base.actions,
      light1: golden ? [[1, dart], [2, twist], [3, cross, 'hand'], [6, lunge], [8, skid], [12, stand]]
        : [[1, load], [3, twist], [4, jab, 'offHand'], [7, unwind], [10, low], [14, guard]],
      light2: golden ? [[1, lunge], [2, plant], [3, twist], [4, liver, 'hand'], [7, hook], [10, low], [14, stand]]
        : [[1, unwind], [2, spin], [4, chamber], [6, snap, 'frontFoot'], [9, follow], [11, chamber], [16, guard]],
      light3: golden ? [[1, hook], [2, turn], [3, coil], [5, thrust, 'frontFoot'], [9, follow], [13, skid], [18, stand]]
        : [[1, follow], [3, chamber], [4, plant], [5, twist], [6, cross, 'hand'], [10, lunge], [13, skid], [19, guard]],
      light5: golden ? [[1, follow], [3, plant], [4, twist], [5, scoop], [7, upper, 'hand'], [10, climb], [15, spring], [22, stand]]
        : [[1, lunge], [2, twist], [4, turn], [6, coil], [8, high], [10, roundhouse, 'frontFoot'],
          [13, kick], [15, follow], [19, turn], [23, plant], [28, guard]],
      upAttack: golden ? [[1, low], [2, dart], [3, liver, 'hand'], [5, plant], [6, chamber], [7, knee, 'frontFoot'],
        [10, high], [14, coil], [18, spin], [22, jump]]
        : [[1, chamber], [2, plant], [3, load], [4, liver, 'hand'], [7, low], [8, twist], [9, scoop],
          [10, upper, 'hand'], [13, climb], [17, spring], [23, jump]],
      airAttack: golden ? [[1, spin], [2, dart], [3, fly, 'hand'], [7, turn], [10, coil], [16, jump]]
        : [[1, jump], [2, turn], [3, chamber], [4, dive, 'frontFoot'], [8, thrust], [12, spin], [16, jump]],
      airSpike: golden ? [[1, fly], [2, turn], [3, coil], [4, dive, 'frontFoot'], [8, axe], [12, hammer], [18, plant]]
        : [[1, thrust], [2, coil], [3, arch], [5, high], [6, axe, 'frontFoot'], [11, scuff], [15, dive], [19, plant]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, load], [3, plant], [4, repel], [10, { ...repel, wind: 18 }], [16, brace], [21, skid], [26, low], [31, stand]],
  burstSound: 'superSaiyan',
  launch(move, shot, key) {
    const start = handLaunch(move, shot, key);
    if (shot.kind === 'beam') return start;
    return { ...start, impact: 'kiBurst', impactSfx: shot.knockdown ? 'hitSuper' : 'palmHit' };
  },
};
