import type { FighterPose, Joint } from '../../../engine/types';
import { body, launchAt, recoil, type Choreography, type Staging } from '../choreography';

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

export function choreography(awake: boolean): Choreography {
  const ready = awake ? open : pocket;
  const walk = body([0, -20], [4, -35], [12, -1], [-14, -4], [2, -22], [13, -27], 5);
  return {
    comboStops: awake ? [3, 4, 3, 5, 9] : [4, 4, 5, 4, 9],
    stances: {
      idle: [ready, { ...ready, wind: 3 }, { ...ready, shoulder: [ready.shoulder[0], ready.shoulder[1] + 1] }, ready],
      run: [walk, { ...walk, frontFoot: [3, -1], backFoot: [-5, -6] }, {
        ...walk, frontFoot: [-13, -5], backFoot: [13, -1],
        hand: [12, -29], offHand: [1, -23]
      }, { ...walk, frontFoot: [-6, -6], backFoot: [3, -1] }],
      jump: [jump, open], fall: [jump, down], dash: [lean, shift], block: [guard, fold],
      hurt: [hurt, recoil(lean)], knockdown: [hurt, recoil(open, true)], victory: [draw, fold, ready],
    },
    actions: {
      light1: awake ? [[1, shift], [3, palm, 'offHand'], [8, guard], [12, open]] : [[1, pocket], [4, jab, 'hand'], [9, draw], [13, pocket]],
      light2: awake ? [[1, lean], [4, punch, 'hand'], [10, shift], [15, open]] : [[1, draw], [3, jump], [5, knee, 'frontFoot'], [10, lean], [15, pocket]],
      light3: awake ? [[1, shift], [5, jab, 'hand'], [9, guard], [15, open]] : [[1, lean], [4, shift], [6, punch, 'hand'], [12, draw], [18, pocket]],
      light4: [[1, draw], [3, shift], [5, awake ? punch : kick, awake ? 'hand' : 'frontFoot'], [12, lean], [16, ready]],
      light5: [[1, lean], [4, awake ? jump : focus], [7, awake ? kick : palm, awake ? 'frontFoot' : 'offHand'], [15, draw], [23, ready]],
      drive: [[1, shift], [4, jab, 'hand'], [7, draw], [9, palm, 'offHand'], [14, lean], [19, ready]],
      cross: [[1, draw], [3, shift], [6, kick, 'frontFoot'], [13, jump], [19, ready]],
      upAttack: [[1, ready], [3, shift], [5, rise, 'hand'], [11, lift], [17, jump]],
      downAttack: [[1, guard], [5, kick], [9, sweep, 'frontFoot'], [15, knee], [22, ready]],
      airAttack: [[1, jump], [4, air, 'hand'], [10, down], [15, jump]],
      airFollow: [[1, jump], [4, knee, 'frontFoot'], [10, kick], [15, jump]],
      airSpike: [[1, kick], [3, drop, 'frontFoot'], [11, down], [17, jump]],
      waveRise: [[1, draw], [4, { ...cast, hand: [22, -18] }], [8, lift], [16, ready]],
      waveSkim: [[1, guard], [5, press], [12, draw], [21, ready]],
      waveRush: [[1, shift], [5, punch, 'hand'], [15, draw], [21, ready]],
      waveRetreat: [[1, lean], [4, { ...snap, hand: [22, -36] }], [7, guard], [10, press], [16, draw], [23, ready]],
      specialNeutral: awake ? [[1, open], [3, draw], [5, cast], [8, focus], [11, cast], [15, draw], [23, open]]
        : [[1, pocket], [4, lift], [6, cast], [8, cast], [11, draw], [17, fold], [22, pocket]],
      specialForward: awake ? [[1, draw], [5, cast], [8, shift], [9, lean], [12, palm, 'offHand'], [18, draw], [23, open]]
        : [[1, pocket], [4, shift], [7, punch, 'hand'], [14, draw], [22, pocket]],
      specialBack: [[1, guard], [3, lean], [awake ? 5 : 6, snap], [13, draw], [21, ready]],
      specialUp: awake ? [[1, open], [5, cast], [9, draw], [12, lift], [20, fold], [26, open]]
        : [[1, pocket], [4, draw], [8, lift], [15, cast], [22, pocket]],
      specialDown: awake ? [[1, open], [4, lift], [7, press], [13, draw], [17, press], [23, cast], [29, open]]
        : [[1, pocket], [4, lift], [9, cast], [13, press], [20, draw], [27, pocket]],
      specialMotion: awake ? [[1, draw], [6, snap], [10, focus], [14, cast], [19, shift], [23, punch, 'hand'], [30, draw], [35, open]]
        : [[1, pocket], [5, cast], [9, draw], [14, focus], [20, snap], [27, guard], [33, pocket]],
      airSpecial: awake ? [[1, jump], [4, down], [7, guard], [9, down], [16, jump]]
        : [[1, jump], [3, guard], [5, down], [12, open], [19, jump]],
      super1: awake ? [[1, open], [6, draw], [10, focus], [15, release], [23, snap], [33, open]]
        : [[1, pocket], [5, lift], [10, cast], [15, fold], [19, draw], [24, shift], [29, punch, 'hand'], [37, draw], [44, pocket]],
      superUp: awake ? [[1, open], [3, spread], [8, join], [13, focus], [QUICK_CAST, release], [30, snap], [41, draw], [49, open]]
        : [[1, pocket], [4, draw], [8, spread], [15, join], [22, focus], [30, { ...focus, wind: 14 }], [PURPLE_CAST, release], [47, snap], [56, draw], [63, pocket]],
      superDown: awake ? [[1, open], [4, cast], [8, draw], [13, shift], [14, lean], [17, jab, 'hand'], [21, shift], [24, punch, 'hand'], [31, snap], [38, open]]
        : [[1, pocket], [5, draw], [10, fold], [20, { ...fold, wind: 6 }], [DOMAIN_CLOSE, fold], [44, { ...fold, wind: 10 }],
          [DOMAIN_END, snap], [66, draw], [74, pocket]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, pocket], [4, uncover], [9, { ...uncover, hand: [2, -48] }], [13, spread], [20, cast], [27, open]],
  burstSound: 'sixEyes',
  launch(move, shot, [frame, pose]) {
    const start = launchAt(move, shot, frame, fingertip(pose));
    const outward = shot.kind === 'red';
    return {
      ...start, sfx: shot.kind === 'purple' ? 'purple' : outward ? 'repel' : 'attract',
      impactSfx: shot.impactSfx ?? 'hitHeavy', impact: 'infinity'
    };
  },
};
