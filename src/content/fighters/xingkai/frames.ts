import { GRAB_END, METEOR_FINISH, METEOR_START, THROW_IMPACT } from '../../../engine/finishers';
import type { PoseTrack } from '../../../engine/types';
import { body, launchAt, recoil, trialStances, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

export const ARROW_RELEASE = 25;

const guard = body([-1, -19], [1, -33], [12, -1], [-13, -1], [12, -36], [17, -32]);
const prowl = body([-3, -16], [6, -29], [16, -1], [-16, -1], [-7, -24], [16, -35], 7);
const rest = body([-1, -21], [0, -35], [10, -1], [-10, -1], [8, -22], [-8, -18], 2);
const load = body([-4, -16], [-3, -31], [13, -1], [-15, -1], [-13, -26], [14, -32]);
const open = body([0, -18], [0, -32], [16, -1], [-15, -1], [-20, -38], [21, -41], 6);
const aim = body([0, -19], [2, -34], [14, -1], [-14, -1], [17, -34], [9, -34], 5, 'bow');
const pull = body([-2, -18], [-1, -33], [16, -1], [-15, -1], [21, -35], [2, -35], 14, 'bow');
const taut = body([-3, -18], [-2, -33], [17, -1], [-16, -1], [23, -36], [-8, -36], 20, 'bow');
const loose = body([-4, -18], [-3, -33], [17, -1], [-16, -1], [23, -36], [-19, -37], 9, 'loose');
const straight = body([3, -17], [9, -30], [16, -1], [-16, -1], [33, -30], [7, -24], 6);
const jab = body([1, -18], [6, -31], [15, -1], [-12, -1], [10, -37], [31, -27], 5);
const gut = body([4, -13], [12, -24], [19, -1], [-17, -1], [32, -19], [19, -29], 8);
const cut = body([3, -15], [9, -28], [19, -1], [-17, -1], [28, -25], [0, -21], 13);
const comet = body([8, -14], [17, -25], [21, -1], [-16, -1], [39, -27], [5, -19], 19);
const low = body([5, -11], [8, -24], [18, -1], [-14, -1], [28, -10], [11, -30], 8);
const sweep = body([3, -10], [0, -22], [36, -7], [-12, -1], [-12, -9], [13, -23], 15);
const heel = body([4, -18], [-2, -31], [34, -21], [-8, -1], [-18, -27], [8, -31], 10);
const scoop = body([4, -16], [11, -29], [14, -6], [-11, -1], [31, -33], [12, -23], 7);
const rise = body([3, -19], [7, -33], [14, -11], [-8, -1], [22, -49], [-6, -27], 7);
const vault = body([0, -17], [3, -31], [12, -11], [-12, -6], [11, -38], [-7, -23], 3);
const air = body([3, -16], [11, -27], [14, -5], [-15, -10], [30, -16], [16, -32], 12);
const wheel = body([0, -17], [-4, -30], [28, -32], [-11, -5], [-16, -22], [12, -30], 8);
const drop = body([4, -18], [9, -29], [31, -8], [-16, -14], [4, -40], [17, -30], 14);
const catchPose = body([4, -16], [10, -27], [14, -1], [-13, -1], [26, -21], [25, -33], 7);
const lift = body([0, -19], [-2, -33], [10, -4], [-11, -1], [15, -25], [15, -30], 6);
const lock = body([-2, -15], [-5, -28], [8, -12], [-9, -7], [12, -21], [12, -27], 12);
const slam = body([1, -10], [8, -22], [13, -1], [-12, -1], [17, -5], [20, -8], 4);
const block = body([-4, -17], [-5, -31], [11, -1], [-15, -1], [4, -41], [10, -35]);
const stumble = recoil(body([-3, -16], [-12, -29], [13, -4], [-14, -1], [-14, -16], [6, -24], -6));

const chamber = body([-6, -14], [-6, -30], [10, -5], [-16, -1], [-17, -28], [10, -34], 4);
const wind = body([-4, -14], [1, -27], [16, -1], [-17, -1], [10, -33], [-11, -26], 5);
const spring = body([4, -12], [14, -22], [20, -1], [-20, -2], [14, -29], [-4, -20], 18);
const rearBody = body([5, -14], [12, -25], [19, -1], [-15, -3], [3, -30], gut.hand, 11);
const rearCross = body([3, -17], [10, -31], [18, -1], [-13, -1], [-2, -22], cut.hand, 9);
const finish = body([10, -13], [21, -24], [23, -1], [-17, -5], [44, -27], [3, -17], 20);
const recoilBow = body([-5, -18], [-7, -32], [18, -1], [-16, -1], [22, -36], [-23, -39], 17, 'loose');
const tension = body([-4, -17], [-3, -32], [17, -1], [-16, -1], [23, -36], [-11, -36], 21, 'bow');
const hurl = body([-3, -15], [-9, -27], [14, -12], [-12, -6], [12, -11], [15, -16], 17);
const crouch = body([2, -10], [5, -21], [18, -1], [-14, -1], [9, -10], [17, -18], 8);

const slide = body([2, -12], [14, -22], [20, -1], [-16, -4], [19, -29], [2, -20], 16);
const glide = body([2, -16], [15, -25], [13, -9], [-19, -7], [19, -32], [-3, -25], 20);
const flare = body([-4, -17], [-6, -31], [18, -1], [-13, -1], [-15, -31], [16, -28], -5, 'wings');
const plant = body([1, -11], [10, -22], [19, -1], [-15, -1], [5, -12], [18, -29], 9);
const slip = body([-1, -14], [10, -23], [16, -1], [-12, -3], [15, -29], [-4, -23], 9);
const tight = body([1, -17], [4, -31], [14, -1], [-12, -1], [11, -37], [16, -32], 6);
const check = body([2, -12], [10, -24], [32, -7], [-11, -1], [14, -32], [21, -27], 8);
const swing = { ...body([2, -15], [10, -28], [17, -1], [-14, -1], [29, -33], [12, -25], 12), elbow: [15, -36] as const };
const feint = body([4, -14], [13, -24], [19, -1], [-14, -3], [-3, -22], [29, -25], 9);
const loadRear = body([-6, -13], [1, -26], [19, -1], [-16, -1], [-17, -23], [12, -31], 8);
const pierce = body([9, -13], [19, -23], [22, -1], [-16, -5], [40, -24], [-1, -21], 21);
const wingFist = body([7, -17], [18, -28], [19, -2], [-19, -10], [40, -34], [0, -25], 19, 'wings');
const risingGuard = body([3, -17], [8, -30], [13, -16], [-7, -5], [12, -35], [20, -29], 8, 'wings');
const returnGuard = body([-1, -16], [6, -30], [17, -1], [-13, -2], [18, -28], [8, -34], -3);

// Alternate shoulders, taking the fist back on the free frame between two impacts.
const meteor: PoseTrack = Array.from({ length: 10 }, (_, i): PoseTrack => {
  const frame = METEOR_START + i * 3;
  const rear = i % 2 === 1;
  const fist = rear ? rearCross : straight;
  const hand = rear ? 'offHand' : 'hand';
  const y = -28 + (i % 3 - 1) * 5;
  return [[frame, { ...fist, [hand]: [fist[hand][0], y] }, hand], [frame + 2, rear ? chamber : wind]];
}).flat();

export function choreography(gold: boolean): Choreography {
  const ready = gold ? rest : guard;
  return {
    comboStops: gold ? [2, 3, 3, 4, 9] : [2, 3, 4, 3, 10],
    beats: gold ? [
      { steps: [step(1, 6.8), step(3, 0.4)], push: 1.6, link: 1 },
      { steps: [step(2, 6.1), step(4, 0.6)], push: 1.9, sound: 'bodyBlow' },
      { steps: [step(1, 5.6), step(3, 1)], push: 1.7, link: 1 },
      { steps: [step(2, 4.2), step(4, 4.8), step(6, 0)], push: 2.5 },
      { steps: [step(2, 3.2), step(4, 7.8), step(7, 1)], push: 8.6, lift: -6.2 },
    ] : [
      { steps: [step(1, 4.15), step(3, 0.4)], push: 1.5, link: 1 },
      { steps: [step(1, 3.6), step(4, 0.5)], push: 1.8 },
      { steps: [step(2, 4.2), step(5, 3.3), step(6, 0)], push: 2, link: 1 },
      { steps: [step(1, 5.5), step(3, 0.7)], push: 1.8, link: 1 },
      { steps: [step(1, 0), step(4, 3.2), step(6, 7.8), step(8, 1.2)], push: 9.6, lift: -5.2 },
    ],
    strikeSounds: { swing: 'gauntletSwing', hit: 'gauntletHit', finish: 'gauntletFinish' },
    footwork: {
      runTicks: gold ? 3 : 2, plant: gold ? flare : plant,
      dash: gold ? [1.35, 1.85, 1.6, 1.2, 1, 0.85, 0.65, 0.5, 0.3] : [0.9, 1.2, 1.4, 1.4, 1.3, 1.1, 0.85, 0.55, 0.3],
    },
    stances: {
      idle: gold ? [rest, { ...rest, wind: 5 }, { ...rest, shoulder: [0, -36], wind: 7 }, rest]
        : [guard, tight, { ...tight, shoulder: [5, -32] }, guard],
      run: gold ? [slip, glide, { ...glide, frontFoot: [-4, -7], backFoot: [-17, -12] }, risingGuard, returnGuard]
        : [slip, slide, { ...slide, frontFoot: [12, -1], backFoot: [-8, -7] },
          { ...tight, frontFoot: [6, -1], backFoot: [-6, -6] }, { ...returnGuard, frontFoot: [4, -6], backFoot: [-8, -1] },
          { ...prowl, frontFoot: [13, -4], backFoot: [-15, -1], hand: [13, -32] }],
      jump: [slip, risingGuard, vault], fall: [gold ? risingGuard : vault, { ...slide, frontFoot: [15, -3] }],
      dash: gold ? [slip, glide, { ...glide, wind: 25 }, flare] : [prowl, slide, { ...slide, shoulder: [17, -20] }, plant],
      block: [block, tight], hurt: [stumble, recoil(load)],
      knockdown: [recoil(body([-2, -18], [-16, -25], [14, -13], [3, -3], [-22, -9], [-2, -41], -10)), recoil(rest, true)],
      victory: [rise, open, rest],
    },
    actions: {
      light1: [[1, gold ? prowl : tight], [2, gold ? chamber : wind], [3, gold ? straight : jab, gold ? 'hand' : 'offHand'],
        [6, gold ? slide : tight], [9, returnGuard], [13, ready]],
      light2: gold ? [[1, slip], [2, plant], [3, spring], [4, gut, 'hand'], [8, slip], [11, returnGuard], [16, rest]]
        : [[1, tight], [2, slip], [4, check, 'frontFoot'], [7, slip], [10, prowl], [14, guard]],
      light3: gold ? [[1, slip], [2, wind], [3, feint, 'offHand'], [6, prowl], [10, flare], [16, rest]]
        : [[1, slip], [3, loadRear], [5, chamber], [6, swing, 'hand'], [9, cut], [13, tight], [18, guard]],
      light4: gold ? [[1, prowl], [3, risingGuard], [5, wheel], [6, heel, 'frontFoot'], [9, slide], [14, flare], [17, rest]]
        : [[1, cut], [2, wind], [3, feint, 'offHand'], [6, loadRear], [10, returnGuard], [14, guard]],
      light5: gold ? [[1, slide], [2, loadRear], [4, glide], [6, spring], [7, wingFist, 'hand'], [12, finish],
        [16, plant], [19, flare], [25, rest]]
        : [[1, slip], [2, loadRear], [4, chamber], [6, spring], [7, tight], [8, pierce, 'hand'], [12, finish],
          [15, slide], [19, returnGuard], [24, guard]],
      drive: [[1, gold ? glide : slide], [3, loadRear], [4, gut, 'hand'], [7, tight], [8, chamber], [9, straight, 'hand'],
        [14, returnGuard], [19, ready]],
      cross: [[1, slip], [3, gold ? glide : vault], [5, wheel], [6, heel, 'frontFoot'], [11, slide], [14, tight], [18, ready]],
      upAttack: [[1, tight], [2, plant], [3, low], [5, scoop, 'hand'], [10, rise], [14, risingGuard], [19, vault]],
      downAttack: [[1, guard], [3, loadRear], [5, rise], [7, prowl], [9, low, 'hand'], [14, slam], [18, plant], [22, ready]],
      airAttack: [[1, risingGuard], [3, chamber], [4, air, 'hand'], [10, wheel], [15, vault]],
      airFollow: [[1, vault], [3, wheel], [4, heel, 'frontFoot'], [10, risingGuard], [15, glide]],
      airSpike: [[1, gold ? risingGuard : rise], [2, wheel], [3, drop, 'frontFoot'], [11, air], [16, vault]],
      waveRise: [[1, plant], [3, chamber], [4, gut], [7, scoop], [12, rise], [16, tight], [20, ready]],
      waveSkim: [[1, tight], [3, slide], [5, low], [11, sweep], [14, plant], [19, ready]],
      waveRush: [[1, gold ? glide : prowl], [3, slide], [4, loadRear], [5, comet, 'hand'], [16, finish], [20, returnGuard], [25, ready]],
      waveRetreat: [[1, gold ? flare : guard], [4, scoop], [7, load], [10, gut], [14, slip], [18, returnGuard], [23, ready]],
      specialNeutral: gold ? [[1, slip], [3, chamber], [5, straight], [7, returnGuard], [8, wind], [10, rearBody], [14, glide], [17, flare], [21, ready]]
        : [[1, tight], [3, loadRear], [6, slide], [7, spring], [8, straight], [11, finish], [14, returnGuard], [18, guard]],
      specialForward: gold ? [[1, slip], [2, glide], [4, jab, 'offHand'], [8, risingGuard], [10, chamber],
        [11, straight, 'hand'], [16, returnGuard], [19, flare], [22, ready]]
        : [[1, tight], [2, slide], [4, sweep, 'frontFoot'], [8, plant], [9, chamber], [10, straight, 'hand'], [15, returnGuard], [17, tight], [21, guard]],
      specialBack: gold ? [[1, flare], [3, wind], [4, straight], [8, risingGuard], [13, vault], [17, plant], [22, ready]]
        : [[1, load], [2, cut], [5, slip], [7, vault], [12, open], [16, plant], [21, guard]],
      specialUp: gold ? [[1, slip], [3, spring], [4, scoop, 'hand'], [7, risingGuard], [9, wheel, 'frontFoot'], [15, heel], [19, glide], [23, vault]]
        : [[1, loadRear], [3, slide], [4, prowl], [5, scoop, 'hand'], [14, rise], [18, vault], [21, plant], [25, guard]],
      specialDown: gold ? [[1, prowl], [3, slide], [5, sweep, 'frontFoot'], [9, load], [11, low], [16, slam], [19, flare], [23, ready]]
        : [[1, tight], [3, wind], [5, jab, 'offHand'], [9, gut, 'hand'], [13, { ...jab, hand: [2, -21], frontFoot: [18, -1] }, 'offHand'],
          [17, straight, 'hand'], [21, { ...jab, hand: [7, -34], backFoot: [-15, -3] }, 'offHand'], [25, { ...gut, offHand: [12, -35] }, 'hand'],
          [28, loadRear], [29, comet, 'hand'], [34, finish], [36, guard]],
      specialMotion: gold ? [[1, glide], [3, chamber], [5, straight, 'hand'], [9, jab, 'offHand'], [12, loadRear],
        [14, comet, 'hand'], [20, finish], [24, flare], [28, ready]]
        : [[1, load], [3, slide], [5, gut, 'hand'], [10, jab, 'offHand'], [13, chamber], [15, straight, 'hand'],
          [21, finish], [25, returnGuard], [28, guard]],
      airSpecial: gold ? [[1, risingGuard], [3, glide], [4, air, 'hand'], [13, drop], [18, vault], [21, flare]]
        : [[1, vault], [4, load], [6, air], [9, returnGuard], [11, wind], [12, air], [16, vault], [20, open]],
      super1: gold ? [[1, plant], [3, flare], [5, aim], [10, pull], [15, taut], [20, tension],
        [23, { ...tension, offHand: [-13, -36] }], [ARROW_RELEASE, loose], [27, recoilBow], [33, flare], [41, tight], [49, rest]]
        : [[1, open], [3, loadRear], [5, chamber], [7, straight], [9, tight], [10, wind], [12, rearBody], [14, slip],
          [15, chamber], [17, scoop], [19, returnGuard], [20, wind], [22, rearCross], [24, loadRear],
          [26, chamber], [27, spring], [28, comet], [32, finish], [36, plant], [40, tight], [45, guard]],
      superUp: gold ? [[1, flare], [4, spring], [6, scoop, 'hand'], [10, rise], [13, risingGuard], [15, wheel], [16, drop, 'frontFoot'],
        [23, air], [28, crouch], [31, flare], [35, rest]]
        : [[1, open], [3, slide], [6, chamber], ...meteor, [39, loadRear], [41, spring], [METEOR_FINISH, comet, 'hand'],
          [47, finish], [51, slide], [54, returnGuard], [58, guard]],
      superDown: [[1, crouch], [3, prowl], [gold ? 4 : 5, catchPose, 'hand'], [GRAB_END + 1, lift], [17, lock],
        [24, lift], [31, lock], [38, hurl], [THROW_IMPACT, slam], [46, crouch], [49, gold ? flare : plant], [53, ready]],
    },
  };
}

export const flurryFrames = [4, 7, 11, 14, 19, 22, 31] as const;

export function trialGauntlets(gold: boolean): Choreography {
  const base = choreography(gold);
  const [a, b, c, d, e, f, end] = flurryFrames;
  const cork = body([-4, -14], [0, -29], [17, -1], [-18, -1], [-20, -19], [14, -37], 17);
  const split = body([2, -15], [12, -28], [18, -1], [-14, -9], [30, -19], [29, -35], 23, 'wings');
  const drive = body([9, -18], [19, -29], [22, -3], [-18, -8], [41, -38], [8, -21], 26, 'wings');
  return {
    ...base,
    comboStops: gold ? [3, 3, 4, 4, 12] : [3, 4, 5, 3, 13],
    stances: trialStances(base.stances, crouch,
      body([-2, -16], [-14, -19], [8, -34], [17, -11], [-20, -6], [-22, -32], -9)),
    beats: [
      { steps: [step(1, gold ? 8 : 5.6), step(3, 0)], push: 1.6, link: 1 },
      { steps: [step(1, 6.2), step(3, 1.5), step(5, 0)], push: 1.5, link: 1 },
      { ...base.beats[2], steps: [step(1, 5.8), step(3, 4), step(5, 0)] },
      base.beats[3], base.beats[4],
    ],
    actions: {
      ...base.actions,
      light1: gold ? [[1, glide], [2, loadRear], [3, straight, 'hand'], [6, slip], [10, rest]]
        : [[1, tight], [2, wind], [3, jab, 'offHand'], [6, feint], [9, tight], [13, guard]],
      light2: gold ? [[1, straight], [2, slip], [3, rearBody, 'offHand'], [6, slide], [11, rest]]
        : [[1, feint], [2, slip], [3, plant], [5, check, 'frontFoot'], [9, slide], [13, guard]],
      light3: gold ? [[1, slide], [2, chamber], [3, swing, 'hand'], [7, scoop], [12, flare]]
        : [[1, check], [2, plant], [3, cork], [5, cut], [6, swing, 'hand'], [10, scoop], [15, guard]],
      light4: gold ? [[1, scoop], [2, risingGuard], [4, wheel], [5, heel, 'frontFoot'], [8, glide], [13, rest]]
        : [[1, scoop], [2, wind], [3, feint, 'offHand'], [6, tight], [11, returnGuard]],
      light5: gold ? [[1, glide], [2, loadRear], [4, slide], [5, spring], [6, drive, 'hand'], [11, wingFist],
        [15, risingGuard], [20, flare], [25, rest]]
        : [[1, feint], [2, loadRear], [4, cork], [7, spring], [9, pierce, 'hand'], [12, finish], [16, slide], [22, guard]],
      drive: gold ? [[1, slide], [2, wind], [3, rearCross, 'offHand'], [6, glide], [7, wingFist, 'hand'],
        [11, risingGuard], [15, flare], [18, rest]]
        : [[1, slip], [2, slide], [4, chamber], [5, gut, 'hand'], [8, wind], [9, feint, 'offHand'], [13, tight], [19, guard]],
      specialDown: gold ? [[1, risingGuard], [2, glide], [3, rearBody, 'offHand'], [5, slip], [7, swing, 'hand'],
        [10, open], [12, flare], [14, split], [15, drive, 'hand'], [20, wingFist], [24, glide], [27, rest]]
        : [[1, feint], [2, wind], [a, jab, 'offHand'], [6, chamber], [b, gut, 'hand'], [9, slip],
          [c, rearCross, 'offHand'], [13, loadRear], [d, swing, 'hand'], [16, cut], [18, wind], [e, rearBody, 'offHand'],
          [21, tight], [f, straight, 'hand'], [25, loadRear], [27, cork], [30, spring], [end, pierce, 'hand'],
          [35, finish], [38, plant], [42, guard]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, tight], [3, crouch], [4, open], [10, flare], [15, rise], [19, risingGuard], [24, flare], [30, rest]],
  burstSound: 'cosmos',
  launch(move, shot, [frame, pose]) {
    const rear = pose === rearBody || pose === rearCross;
    const start = launchAt(move, shot, frame, rear ? pose.offHand : pose.hand);
    if (shot.kind === 'goldArrow') return start;
    return { ...start, sfx: 'gauntletSwing', impact: 'comet', impactSfx: 'barrageTick' };
  },
};
