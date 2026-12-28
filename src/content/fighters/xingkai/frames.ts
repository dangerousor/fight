import { GRAB_END, METEOR_FINISH, METEOR_START, THROW_IMPACT } from '../../../engine/finishers';
import type { PoseTrack } from '../../../engine/types';
import { body, launchAt, recoil, type Choreography, type Staging } from '../choreography';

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
  const running = body([0, -17], [9, -29], [16, -1], [-15, -7], [-8, -24], [18, -34], 10);
  return {
    comboStops: gold ? [3, 3, 4, 4, 9] : [3, 4, 4, 4, 9],
    stances: {
      idle: [ready, { ...ready, wind: 4 }, { ...ready, shoulder: [0, ready.shoulder[1] + 1], wind: 6 }, ready],
      run: [running, { ...running, frontFoot: [1, -1], backFoot: [-8, -12] }, {
        ...running, frontFoot: [-15, -8], backFoot: [16, -1],
        hand: [18, -33], offHand: [-9, -25]
      }, vault],
      jump: [vault, rise], fall: [vault, air], dash: [prowl, air], block: [block, guard],
      hurt: [stumble, recoil(load)], knockdown: [stumble, recoil(rest, true)], victory: [rise, open, rest],
    },
    actions: {
      light1: [[1, gold ? prowl : guard], [2, gold ? chamber : wind], [3, gold ? straight : jab, gold ? 'hand' : 'offHand'], [7, guard], [12, ready]],
      light2: [[1, load], [3, gold ? spring : vault], [4, gold ? gut : heel, gold ? 'hand' : 'frontFoot'], [8, prowl], [13, guard]],
      light3: [[1, prowl], [3, gold ? wind : chamber], [5, gold ? jab : cut, gold ? 'offHand' : 'hand'], [10, guard], [15, prowl]],
      light4: [[1, guard], [3, prowl], [5, gold ? heel : straight, gold ? 'frontFoot' : 'hand'], [10, guard], [15, ready]],
      light5: [[1, guard], [3, open], [4, chamber], [6, spring], [7, gold ? comet : straight, 'hand'], [14, cut], [20, guard], [25, ready]],
      drive: [[1, prowl], [4, gut, 'hand'], [7, load], [9, straight, 'hand'], [14, guard], [19, ready]],
      cross: [[1, guard], [3, vault], [6, heel, 'frontFoot'], [11, prowl], [18, ready]],
      upAttack: [[1, guard], [3, low], [5, scoop, 'hand'], [10, rise], [17, vault]],
      downAttack: [[1, guard], [4, rise], [7, prowl], [9, low, 'hand'], [14, slam], [20, guard]],
      airAttack: [[1, vault], [4, air, 'hand'], [10, wheel], [15, vault]],
      airFollow: [[1, vault], [4, heel, 'frontFoot'], [10, wheel], [15, vault]],
      airSpike: [[1, rise], [3, drop, 'frontFoot'], [11, air], [18, vault]],
      waveRise: [[1, low], [4, gut], [7, scoop], [12, rise], [19, ready]],
      waveSkim: [[1, guard], [3, prowl], [5, low], [11, sweep], [19, guard]],
      waveRush: [[1, prowl], [4, load], [5, comet, 'hand'], [16, straight], [20, guard], [25, ready]],
      waveRetreat: [[1, guard], [4, scoop], [7, load], [10, gut], [15, prowl], [22, ready]],
      specialNeutral: gold ? [[1, prowl], [3, chamber], [5, straight], [8, wind], [10, rearBody], [16, prowl], [20, ready]]
        : [[1, guard], [4, chamber], [7, spring], [8, straight], [13, cut], [18, guard]],
      specialForward: gold ? [[1, prowl], [4, jab, 'offHand'], [8, vault], [11, straight, 'hand'], [17, guard], [21, ready]]
        : [[1, prowl], [4, sweep, 'frontFoot'], [8, low], [10, straight, 'hand'], [15, prowl], [20, guard]],
      specialBack: gold ? [[1, open], [4, straight], [10, vault], [17, prowl], [22, ready]]
        : [[1, load], [2, cut], [6, vault], [13, open], [20, guard]],
      specialUp: gold ? [[1, prowl], [4, scoop, 'hand'], [7, vault], [9, wheel, 'frontFoot'], [15, heel], [21, vault]]
        : [[1, load], [4, prowl], [5, scoop, 'hand'], [14, rise], [19, vault], [23, guard]],
      specialDown: gold ? [[1, prowl], [5, sweep, 'frontFoot'], [9, load], [11, low], [16, prowl], [22, ready]]
        : [[1, load], [5, jab, 'offHand'], [9, gut, 'hand'], [13, jab, 'offHand'], [17, straight, 'hand'], [21, jab, 'offHand'],
          [25, gut, 'hand'], [28, load], [29, comet, 'hand'], [34, guard]],
      specialMotion: gold ? [[1, prowl], [5, straight, 'hand'], [9, jab, 'offHand'], [12, load], [14, comet, 'hand'], [21, guard], [26, ready]]
        : [[1, load], [5, gut, 'hand'], [10, jab, 'offHand'], [13, load], [15, straight, 'hand'], [23, guard]],
      airSpecial: gold ? [[1, open], [3, vault], [4, air, 'hand'], [13, drop], [18, vault]]
        : [[1, vault], [4, load], [6, air], [10, vault], [12, air], [18, open]],
      super1: gold ? [[1, rest], [3, open], [5, aim], [10, pull], [17, taut], [22, tension], [ARROW_RELEASE, loose],
        [28, recoilBow], [34, open], [41, guard], [49, rest]]
        : [[1, open], [4, chamber], [6, prowl], [7, straight], [10, wind], [12, rearBody], [15, chamber], [17, scoop],
          [20, wind], [22, rearCross], [25, chamber], [27, spring], [28, comet], [32, finish], [35, cut], [43, guard]],
      superUp: gold ? [[1, open], [4, spring], [6, scoop, 'hand'], [10, rise], [13, vault], [16, drop, 'frontFoot'],
        [23, air], [28, crouch], [33, rest]]
        : [[1, open], [3, prowl], [6, chamber], ...meteor, [39, load], [41, spring], [METEOR_FINISH, comet, 'hand'],
          [47, finish], [52, cut], [57, guard]],
      superDown: [[1, crouch], [3, prowl], [gold ? 4 : 5, catchPose, 'hand'], [GRAB_END + 1, lift], [17, lock],
        [24, lift], [31, lock], [38, hurl], [THROW_IMPACT, slam], [46, crouch], [51, ready]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, guard], [4, open], [12, rest], [16, rise], [22, open], [29, rest]],
  burstSound: 'cosmos',
  launch(move, shot, [frame, pose]) {
    const rear = pose === rearBody || pose === rearCross;
    const start = launchAt(move, shot, frame, rear ? pose.offHand : pose.hand);
    if (shot.kind === 'goldArrow') return start;
    return { ...start, sfx: 'palmSwing', impact: 'comet', impactSfx: 'barrageTick' };
  },
};
