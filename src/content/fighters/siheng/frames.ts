import type { FighterPose, Joint } from '../../../engine/types';
import { body, launchAt, recoil, trialStances, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

export const DOMAIN_CLOSE = 32, DOMAIN_END = 57;
export const PURPLE_CAST = 35, QUICK_CAST = 20;

export function fingertip(pose: FighterPose): Joint {
  const [x, y] = pose.hand;
  return pose.gesture === 'flick' ? [x + 6, y - 1] : [x + 1, y - 6];
}

const pocket = body([0, -22], [-1, -35], [9, -1], [-9, -1], [12, -33], [4, -19], 0, 'point');
const open = body([0, -21], [3, -36], [13, -1], [-10, -1], [-10, -19], [17, -30], 2);
const lean = body([-5, -18], [-8, -33], [13, -1], [-16, -1], [3, -31], [6, -22], 3);
const fold = body([-2, -19], [1, -34], [11, -1], [-11, -1], [7, -38], [4, -20], 1, 'domain');
const uncover = body([0, -22], [0, -36], [10, -1], [-9, -1], [4, -46], [4, -20], 3, 'uncover');
const draw = body([-3, -19], [-1, -33], [14, -1], [-12, -1], [10, -29], [2, -19], 3, 'point');
const cast = body([1, -19], [5, -33], [14, -1], [-12, -1], [22, -30], [2, -19], 2, 'point');
const snap = body([2, -18], [6, -32], [14, -1], [-12, -1], [25, -28], [1, -21], 3, 'flick');
const lift = body([2, -19], [4, -33], [11, -1], [-12, -1], [16, -40], [4, -21], 3, 'point');
const press = body([3, -15], [9, -28], [15, -1], [-14, -1], [21, -13], [1, -21], 4, 'flick');
const spread = body([-1, -20], [-2, -35], [14, -1], [-13, -1], [11, -19], [16, -43], 7, 'point');
const join = body([0, -19], [2, -34], [15, -1], [-15, -1], [14, -23], [15, -37], 7, 'point');
const focus = body([-2, -18], [1, -33], [15, -1], [-15, -1], [20, -30], [17, -29], 10, 'point');
const release = body([4, -17], [9, -30], [17, -1], [-16, -1], [28, -30], [-7, -23], 12, 'flick');
const shift = body([2, -16], [11, -27], [15, -1], [-15, -2], [-4, -22], [8, -20], 13);
const jab = body([2, -19], [7, -32], [14, -1], [-15, -1], [29, -30], [5, -21], 5);
const punch = body([5, -15], [13, -26], [18, -1], [-15, -1], [34, -23], [-1, -19], 10);
const palm = body([4, -17], [9, -30], [16, -1], [-16, -1], [8, -26], [31, -29], 6);
const knee = body([-2, -19], [-3, -33], [31, -13], [-9, -1], [-11, -23], [11, -33], 5);
const kick = body([4, -18], [-2, -32], [36, -27], [-8, -1], [-15, -26], [9, -32], 8);
const sweep = body([3, -12], [7, -25], [33, -6], [-13, -1], [0, -26], [17, -24], 7);
const rise = body([3, -17], [9, -30], [15, -5], [-13, -1], [29, -33], [11, -21], 10);
const jump = body([0, -18], [2, -32], [12, -8], [-10, -4], [11, -29], [-7, -21], 3);
const air = body([2, -18], [9, -29], [11, -9], [-12, -7], [29, -18], [-4, -23], 9);
const down = body([1, -18], [4, -32], [22, -10], [-10, -14], [14, -20], [-6, -22], 6, 'point');
const drop = body([3, -17], [5, -30], [30, -9], [-13, -12], [-9, -33], [14, -26], 9);
const guard = body([-3, -19], [-4, -33], [13, -1], [-14, -1], [7, -37], [14, -29], 0, 'point');
const hurt = recoil(body([-4, -18], [-11, -30], [14, -2], [-11, -1], [-13, -17], [6, -24], -5));

const settle = body([-2, -19], [-3, -33], [15, -1], [-10, -1], [9, -29], [1, -18], -5, 'point');
const pass = body([0, -21], [3, -35], [2, -1], [-4, -9], [10, -31], [2, -20], 4, 'point');
const coast = body([-1, -20], [0, -34], [16, -4], [-8, -10], [11, -32], [3, -18], 12, 'point');
const drawIn = body([-3, -21], [-4, -35], [12, -1], [-10, -1], [9, -35], [3, -19], 4, 'point');
const touch = { ...body([0, -21], [3, -35], [11, -1], [-10, -1], [26, -36], [3, -18], 1, 'palm'), elbow: [14, -25] as const };
const tuck = { ...body([-3, -20], [-6, -34], [9, -11], [-7, -1], [8, -32], [1, -19], 6), frontKnee: [12, -23] as const };
const brush = body([-2, -20], [-7, -33], [29, -9], [-8, -1], [8, -34], [1, -20], 7, 'point');
const check = body([0, -17], [5, -31], [-9, -3], [13, -1], [12, -33], [-8, -18], -3);
const piston = { ...body([3, -17], [8, -31], [17, -1], [-14, -1], [27, -24], [15, -35], 3), elbow: [12, -20] as const };
const slap = body([1, -19], [4, -33], [12, -1], [-15, -1], [30, -35], [-12, -31], 10, 'palm');
const send = body([3, -17], [10, -30], [19, -1], [-16, -1], [36, -26], [1, -18], 12, 'palm');
const spin = body([1, -18], [8, -29], [-13, -7], [5, -1], [16, -19], [-7, -33], -14);
const wheel = body([3, -20], [-10, -28], [35, -34], [-5, -1], [-17, -13], [6, -32], 16);
const recoilHand = body([-6, -18], [-11, -31], [19, -1], [-13, -1], [16, -36], [-8, -24], -9, 'flick');

export function choreography(awake: boolean): Choreography {
  const ready = awake ? open : pocket;
  return {
    comboStops: awake ? [2, 4, 2, 4, 10] : [2, 3, 4, 3, 10],
    beats: awake ? [
      { steps: [step(1, 6.4), step(3, 0)], push: 1.5, link: 1 },
      { steps: [step(3, 6), step(5, 0)], push: 1.7, sound: 'bodyBlow' },
      { steps: [step(1, 1.8), step(3, 3), step(4, 0)], push: 1.6, link: 1 },
      { steps: [step(2, 7), step(4, 0)], push: 2.4, sound: 'bodyBlow' },
      { steps: [step(2, 2), step(5, 5.9), step(8, 0)], push: 7.4, lift: -7.3 },
    ] : [
      { steps: [step(2, 2), step(3, 7.1), step(4, 1.8)], push: 1.3, link: 1 },
      { steps: [step(2, 2.7), step(5, 0)], push: 1.8 },
      { steps: [step(1, 6.9), step(3, 0.5)], push: 2.2, sound: 'bodyBlow', recovery: 17 },
      { steps: [step(2, 3.1), step(5, 0.6)], push: 1.8 },
      { steps: [step(1, 0), step(5, 5.1), step(7, 0)], push: 10.8, lift: -5.2, sound: 'pressFinish' },
    ],
    footwork: {
      runTicks: awake ? 3 : 4, plant: awake ? check : settle,
      dash: awake ? [0.55, 2.25, 2.1, 1.6, 0.95, 0.6, 0.4, 0.3, 0.25] : [0.45, 0.6, 1.1, 2.1, 2.1, 1.25, 0.8, 0.4, 0.2],
    },
    stances: {
      idle: [ready, { ...ready, wind: 3 }, { ...ready, shoulder: [ready.shoulder[0], ready.shoulder[1] + 1] }, ready],
      run: awake ? [check, shift, { ...shift, frontFoot: [5, -1], backFoot: [-9, -9] }, { ...open, frontFoot: [-14, -7], backFoot: [13, -1] }, jump]
        : [{ ...pocket, frontFoot: [14, -1], backFoot: [-12, -3] }, pass,
          { ...pocket, frontFoot: [-12, -3], backFoot: [14, -1], hand: [9, -34] }, { ...pass, frontFoot: [-5, -8], backFoot: [2, -1] }],
      jump: awake ? [shift, jump, open] : [pass, coast, jump], fall: [awake ? down : coast, { ...settle, frontFoot: [8, -6] }],
      dash: awake ? [lean, shift, check, open] : [drawIn, coast, { ...coast, wind: 18 }, settle], block: [guard, fold],
      hurt: [hurt, recoil(lean)], knockdown: [recoil(body([-4, -19], [-16, -27], [12, -11], [0, -3], [-6, -41], [4, -15], -12)),
        recoil(open, true)], victory: [draw, fold, ready],
    },
    actions: {
      light1: awake ? [[1, shift], [2, check], [3, palm, 'offHand'], [6, guard], [10, open]]
        : [[1, pocket], [3, drawIn], [4, touch, 'hand'], [7, cast], [9, drawIn], [13, pocket]],
      light2: awake ? [[1, check], [3, shift], [4, lean], [5, piston, 'hand'], [9, guard], [14, open]]
        : [[1, drawIn], [3, pass], [4, tuck], [6, brush, 'frontFoot'], [10, tuck], [14, settle], [18, pocket]],
      light3: awake ? [[1, guard], [2, check], [4, slap, 'hand'], [8, draw], [13, open]]
        : [[1, tuck], [2, shift], [3, punch, 'hand'], [7, check], [11, draw], [16, pocket]],
      light4: awake ? [[1, check], [2, shift], [4, punch, 'hand'], [9, lean], [14, open]]
        : [[1, check], [3, tuck], [5, kick, 'frontFoot'], [9, knee], [13, settle], [16, pocket]],
      light5: awake ? [[1, shift], [3, check], [5, spin], [7, tuck], [8, wheel, 'frontFoot'], [13, spin], [17, check], [24, open]]
        : [[1, tuck], [3, settle], [5, drawIn], [6, touch], [7, send, 'hand'], [13, cast], [17, drawIn], [22, pocket]],
      drive: [[1, shift], [3, lean], [4, jab, 'hand'], [7, check], [9, palm, 'offHand'], [14, draw], [19, ready]],
      cross: [[1, draw], [3, shift], [4, spin], [6, kick, 'frontFoot'], [11, tuck], [15, settle], [19, ready]],
      upAttack: [[1, ready], [3, shift], [4, check], [5, rise, 'hand'], [11, lift], [14, coast], [19, jump]],
      downAttack: [[1, guard], [4, tuck], [6, kick], [8, spin], [9, sweep, 'frontFoot'], [15, knee], [19, settle], [24, ready]],
      airAttack: [[1, coast], [3, shift], [4, air, 'hand'], [10, down], [15, jump]],
      airFollow: [[1, jump], [3, tuck], [4, knee, 'frontFoot'], [10, kick], [15, coast]],
      airSpike: [[1, spin], [2, kick], [3, drop, 'frontFoot'], [11, down], [17, coast]],
      waveRise: [[1, draw], [4, { ...cast, hand: [22, -18] }], [8, lift], [16, ready]],
      waveSkim: [[1, guard], [5, press], [12, draw], [21, ready]],
      waveRush: [[1, shift], [5, punch, 'hand'], [15, draw], [21, ready]],
      waveRetreat: [[1, lean], [4, { ...snap, hand: [22, -36] }], [7, guard], [10, press], [16, draw], [23, ready]],
      specialNeutral: awake ? [[1, open], [3, draw], [5, cast], [7, drawIn], [9, focus], [11, cast], [13, drawIn], [18, fold], [23, open]]
        : [[1, pocket], [4, lift], [6, draw], [8, cast], [10, drawIn], [14, fold], [19, settle], [23, pocket]],
      specialForward: awake ? [[1, draw], [3, drawIn], [5, cast], [7, check], [8, shift], [9, lean], [11, open],
        [12, palm, 'offHand'], [17, check], [21, draw], [24, open]]
        : [[1, pocket], [3, lean], [4, shift], [6, check], [7, punch, 'hand'], [12, cast], [15, drawIn], [21, pocket]],
      specialBack: [[1, guard], [2, drawIn], [4, lean], [awake ? 5 : 6, snap], [9, recoilHand], [14, settle], [21, ready]],
      specialUp: awake ? [[1, open], [5, cast], [9, draw], [12, lift], [20, fold], [26, open]]
        : [[1, pocket], [4, draw], [8, lift], [15, cast], [22, pocket]],
      specialDown: awake ? [[1, open], [4, lift], [7, press], [13, draw], [17, press], [23, cast], [29, open]]
        : [[1, pocket], [4, lift], [9, cast], [13, press], [20, draw], [27, pocket]],
      specialMotion: awake ? [[1, draw], [4, drawIn], [6, snap], [8, recoilHand], [10, focus], [14, cast], [17, drawIn],
        [19, shift], [22, check], [23, punch, 'hand'], [28, lean], [32, draw], [36, open]]
        : [[1, pocket], [5, cast], [9, drawIn], [14, focus], [18, lean], [20, snap], [23, recoilHand], [27, guard], [33, pocket]],
      airSpecial: awake ? [[1, coast], [3, drawIn], [4, down], [7, guard], [9, down], [13, fold], [19, coast]]
        : [[1, jump], [3, guard], [5, down], [9, recoilHand], [12, open], [19, coast]],
      super1: awake ? [[1, open], [5, draw], [8, join], [10, focus], [14, drawIn], [15, release], [19, recoilHand], [24, snap], [33, open]]
        : [[1, pocket], [5, lift], [10, cast], [13, drawIn], [15, fold], [19, draw], [22, lean], [24, shift], [27, check],
          [29, punch, 'hand'], [34, send], [38, drawIn], [44, pocket]],
      superUp: awake ? [[1, open], [3, spread], [8, join], [13, focus], [QUICK_CAST, release], [30, snap], [41, draw], [49, open]]
        : [[1, pocket], [4, draw], [8, spread], [15, join], [22, focus], [30, { ...focus, wind: 14 }], [PURPLE_CAST, release], [47, snap], [56, draw], [63, pocket]],
      superDown: awake ? [[1, open], [4, cast], [8, draw], [13, shift], [14, lean], [17, jab, 'hand'], [21, shift], [24, punch, 'hand'], [31, snap], [38, open]]
        : [[1, pocket], [5, draw], [10, fold], [20, { ...fold, wind: 6 }], [DOMAIN_CLOSE, fold], [44, { ...fold, wind: 10 }],
          [DOMAIN_END, snap], [66, draw], [74, pocket]],
    },
  };
}

export function trialPressure(awake: boolean): Choreography {
  const base = choreography(awake);
  const pinch = body([-5, -19], [-9, -33], [16, -1], [-13, -1], [3, -36], [-3, -21], -11, 'point');
  const flickUp = body([1, -22], [4, -36], [16, -1], [-15, -1], [24, -40], [-7, -22], 10, 'flick');
  const slip = body([-4, -15], [-14, -28], [20, -1], [-9, -4], [11, -26], [-20, -20], 18, 'point');
  const slideIn = body([1, -16], [8, -27], [15, -1], [-16, -6], [-8, -26], [11, -31], 17);
  const sweepOut = body([4, -19], [-5, -32], [39, -25], [-4, -1], [-19, -15], [11, -29], 19);
  return {
    ...base,
    comboStops: awake ? [3, 4, 2, 4, 12] : [4, 5, 4, 3, 14],
    stances: trialStances(base.stances, shift,
      body([-1, -15], [-16, -19], [14, -31], [14, -12], [-20, -7], [-15, -35], -10)),
    beats: [
      { steps: [step(1, awake ? 8 : 4.8), step(3, 1.5)], push: 1.4, link: 1 },
      { steps: [step(1, 5.5), step(4, 1)], push: awake ? 1.6 : 2.4, sound: awake ? 'bodyBlow' : 'kickHit' },
      base.beats[2], base.beats[3],
      { steps: [step(1, 4), step(4, 6.5), step(7, 0)], push: awake ? 8.7 : 11.4, lift: awake ? -8 : -5.4,
        sound: awake ? 'kickFinish' : 'pressFinish' },
    ],
    actions: {
      ...base.actions,
      light1: awake ? [[1, shift], [2, check], [3, palm, 'offHand'], [6, lean], [10, open]]
        : [[1, pocket], [2, drawIn], [4, touch, 'hand'], [7, cast], [9, pinch], [13, pocket]],
      light2: awake ? [[1, palm], [2, slideIn], [3, shift], [4, piston, 'hand'], [8, punch], [12, open]]
        : [[1, cast], [3, pass], [4, tuck], [6, brush, 'frontFoot'], [10, tuck], [14, settle], [18, pocket]],
      light5: awake ? [[1, punch], [2, check], [3, spin], [5, tuck], [6, wheel, 'frontFoot'],
        [9, sweepOut], [12, spin], [16, check], [22, open]]
        : [[1, tuck], [3, settle], [4, pinch], [7, touch], [8, send, 'hand'], [13, release], [18, drawIn], [24, pocket]],
      specialNeutral: awake ? [[1, guard], [2, drawIn], [4, cast], [6, pinch], [8, focus], [9, lift], [12, drawIn], [18, open]]
        : [[1, tuck], [3, pass], [5, lift], [7, cast], [9, pinch], [14, fold], [20, pocket]],
      waveRetreat: awake ? [[1, pinch], [2, shift], [4, snap], [7, slip], [9, flickUp], [12, recoilHand], [17, coast], [23, open]]
        : [[1, pinch], [3, slip], [6, focus], [8, drawIn], [9, release], [13, recoilHand], [19, settle], [26, pocket]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, pocket], [3, drawIn], [4, uncover], [9, { ...uncover, hand: [2, -48] }], [13, spread], [20, cast], [24, settle], [29, open]],
  burstSound: 'sixEyes',
  launch(move, shot, [frame, pose]) {
    const start = launchAt(move, shot, frame, fingertip(pose));
    const outward = shot.kind === 'red';
    return {
      ...start, sfx: shot.kind === 'purple' ? 'purple' : outward ? 'repel' : 'attract',
      impactSfx: shot.impactSfx ?? 'hitHeavy', impact: shot.impact ?? 'infinity'
    };
  },
};
