import type { FighterPose, Joint } from '../../../engine/types';
import { body, handLaunch, recoil, trialStances, type Choreography, type Staging } from '../choreography';
import { step } from '../kit';

export const FALL_CUT = 32;
export const DRAGON_CUTS = [20, 27, 34, 41, 52] as const;
const [first, second, third, fourth, last] = DRAGON_CUTS;

export interface SwordPose extends FighterPose {
  flip?: { source: FighterPose; angle: number };
}

function blade(hip: Joint, shoulder: Joint, front: Joint, back: Joint, hand: Joint, degrees: number, wind: number) {
  const a = degrees * Math.PI / 180;
  const along = (distance: number): Joint => [hand[0] + distance * Math.cos(a), hand[1] + distance * Math.sin(a)];
  return { ...body(hip, shoulder, front, back, hand, along(-7), wind), edge: along(35) };
}

const ready = blade([-2, -19], [1, -33], [12, -1], [-13, -1], [10, -23], -65, 0);
const ember = blade([-4, -16], [3, -28], [16, -1], [-17, -1], [-6, -24], -146, 8);
const guard = blade([-4, -17], [-4, -31], [11, -1], [-17, -1], [9, -31], -86, 2);
const gather = blade([-7, -13], [-10, -26], [10, -4], [-18, -1], [-12, -22], -166, 0);
const draw = blade([-4, -14], [-2, -28], [14, -1], [-16, -1], [4, -15], 17, 3);
const slide = blade([1, -11], [11, -20], [21, -1], [-18, -2], [-3, -17], -178, 17);
const lift = blade([-5, -19], [-8, -33], [9, -6], [-14, -1], [-3, -46], -141, -3);
const turn = blade([-4, -14], [-5, -28], [6, -10], [-16, -1], [-16, -35], -106, 13);
const crest = blade([1, -19], [5, -33], [15, -5], [-15, -1], [9, -48], -94, 11);
const circle = blade([3, -16], [11, -28], [18, -1], [-18, -1], [17, -37], -55, 18);
const cut = blade([5, -14], [12, -26], [22, -1], [-17, -2], [23, -24], -2, 19);
const thrust = blade([6, -16], [14, -28], [21, -1], [-15, -1], [28, -28], 0, 16);
const sweep = blade([4, -10], [10, -21], [19, -1], [-19, -1], [19, -12], 7, 17);
const rise = blade([1, -18], [5, -32], [13, -6], [-14, -1], [18, -23], -37, 8);
const cleave = blade([7, -12], [16, -22], [22, -1], [-15, -3], [26, -20], 17, 21);
const sink = blade([4, -11], [9, -21], [18, -1], [-16, -1], [17, -12], 16, 8);
const reverse = blade([-1, -18], [-4, -32], [11, -1], [-15, -1], [8, -34], -7, -2);
const pivot = blade([-2, -16], [-6, -30], [-12, -3], [12, -1], [-12, -27], -171, -6);
const point = blade([-6, -14], [-3, -28], [14, -1], [-16, -1], [7, -27], 2, 2);
const brace = blade([-6, -12], [-1, -26], [14, -1], [-16, -1], [-7, -13], 166, 4);
const pass = blade([4, -16], [12, -27], [20, -1], [-15, -2], [12, -27], -10, 18);
const swing = blade([1, -19], [4, -34], [11, -5], [-16, -1], [-8, -46], -126, 5);
const follow = blade([7, -11], [18, -20], [22, -1], [-15, -2], [23, -9], 9, 14);
const vault = blade([0, -18], [2, -32], [11, -9], [-14, -7], [8, -40], -139, 10);
const roll = blade([0, -19], [11, -26], [12, -11], [-15, -13], [15, -36], -96, 19);
const dive = blade([1, -20], [9, -31], [15, -8], [-14, -14], [13, -46], -82, 21);
const sky = blade([1, -17], [9, -29], [13, -7], [-13, -12], [19, -21], 12, 11);
const plunge = blade([1, -22], [12, -26], [15, -10], [-17, -19], [22, -15], 54, 22);
const stop = blade([-2, -17], [2, -30], [14, -1], [-13, -1], [2, -18], 21, 3);
const hurt = recoil(blade([-2, -16], [-11, -27], [13, -2], [-14, -1], [3, -19], 17, -4));

// Only the airborne transitions turn. The two contact poses keep their original blade endpoints.
const tuck = blade([0, -21], [6, -32], [8, -14], [-11, -12], [14, -22], -43, 10);
function flip(degrees: number): SwordPose {
  const angle = degrees * Math.PI / 180;
  const rotate = ([x, y]: Joint): Joint => [
    x * Math.cos(angle) - (y + 24) * Math.sin(angle), x * Math.sin(angle) + (y + 24) * Math.cos(angle) - 24,
  ];
  return { ...tuck, flip: { source: tuck, angle }, hand: rotate(tuck.hand), offHand: rotate(tuck.offHand),
    edge: rotate(tuck.edge), hip: rotate(tuck.hip), shoulder: rotate(tuck.shoulder),
    frontFoot: rotate(tuck.frontFoot), backFoot: rotate(tuck.backFoot) };
}
const tuckIn = flip(72), invert = flip(150), unwind = flip(226), unfold = flip(295);

const drift = blade([0, -13], [7, -26], [17, -1], [-13, -4], [10, -15], 9, 12);
const curl = blade([-3, -12], [1, -25], [16, -1], [-16, -1], [6, -13], -20, -3);
const skim = blade([5, -10], [15, -18], [21, -1], [-17, -6], [-1, -15], -172, 21);
const returnStep = blade([2, -17], [7, -30], [-12, -7], [13, -1], [12, -29], -49, 12);
const ripple = blade([1, -17], [7, -30], [14, -1], [-13, -1], [20, -24], -12, 6);
const fallThrough = blade([5, -13], [16, -23], [18, -1], [-17, -6], [26, -23], 26, 23);
const sunWheel = blade([-2, -19], [-1, -33], [-9, -8], [11, -1], [18, -33], -23, -11);
const flare = blade([3, -15], [8, -28], [19, -1], [-16, -1], [21, -26], 13, 14);
const flareUp = blade([3, -20], [10, -32], [17, -6], [-12, -1], [23, -29], -51, 17);
const breakStep = blade([-5, -10], [-1, -24], [20, -1], [-12, -1], [-6, -17], -159, -9);

export function choreography(sun: boolean): Choreography {
  const stance = sun ? ember : ready;
  const stride = sun ? slide : blade([0, -17], [8, -29], [16, -1], [-15, -7], [0, -21], -155, 10);
  return {
    comboStops: sun ? [3, 4, 4, 3, 11] : [3, 3, 4, 3, 9],
    beats: sun ? [
      { steps: [step(1, 6.5), step(3, 0.6)], push: 1.8, link: 1 },
      { steps: [step(1, 1.6), step(2, 5.2), step(4, 6.8), step(5, 0.8)], push: 2.2 },
      { steps: [step(2, 1.9), step(4, 6.2), step(6, 0.6)], push: 2.6 },
      { steps: [step(1, 4.2), step(3, 3.9), step(4, 0)], push: 1.6, link: 1 },
      { steps: [step(1, 0), step(4, 3.8), step(7, 6.8), step(9, 0.4)], push: 8.2, lift: -6.9 },
    ] : [
      { steps: [step(1, 4.1), step(4, 1.2)], push: 1.7, link: 1 },
      { steps: [step(1, 3.8), step(4, 1.3)], push: 2, link: 1 },
      { steps: [step(2, 3.5), step(4, 3.1), step(5, 0.7)], push: 2 },
      { steps: [step(2, 2.9), step(5, 4.6), step(6, 0.7)], push: 2.4 },
      { steps: [step(2, 2.4), step(5, 5.2), step(8, 0.9)], push: 6.9, lift: -6.5 },
    ],
    footwork: {
      runTicks: sun ? 2 : 3, plant: sun ? breakStep : curl,
      dash: sun ? [0.45, 0.6, 1.4, 1.85, 1.5, 1.15, 1.05, 0.7, 0.3] : [0.65, 0.95, 1.2, 1.3, 1.35, 1.2, 1.05, 0.85, 0.5],
    },
    strikeSounds: { swing: sun ? 'sunCut' : 'waterCut', hit: 'nichirinHit', finish: 'bladeCrest' },
    stances: {
      idle: [stance, { ...stance, wind: stance.wind + 2 }, { ...stance, shoulder: [stance.shoulder[0], stance.shoulder[1] + 1], wind: stance.wind + 4 }, stance],
      run: sun ? [brace, stride, { ...skim, frontFoot: [7, -1], backFoot: [-12, -9] },
        { ...slide, frontFoot: [-16, -7], backFoot: [17, -1] }, pivot, gather]
        : [drift, { ...drift, frontFoot: [6, -1], backFoot: [-7, -6] }, { ...stride, frontFoot: [-16, -7], backFoot: [16, -1] },
          { ...stride, frontFoot: [-8, -8], backFoot: [7, -1] }, { ...drift, frontFoot: [13, -6], backFoot: [-6, -1] }],
      jump: [sun ? swing : returnStep, vault, roll], fall: [sky, { ...draw, frontFoot: [14, -6] }],
      dash: sun ? [gather, pivot, skim, slide, breakStep] : [curl, drift, skim, pass, stop], block: [guard, ready],
      hurt: [hurt, recoil(stop)], knockdown: [recoil(blade([-2, -18], [-15, -27], [17, -11], [-3, -4], [0, -30], 34, -12)),
        recoil(guard, true)], victory: [rise, ready, stop],
    },
    actions: {
      light1: sun ? [[1, ember], [2, slide], [3, cut, 'edge'], [7, sink], [11, breakStep], [14, ember]]
        : [[1, ready], [2, guard], [3, circle], [4, ripple, 'edge'], [7, pass], [10, draw], [14, ready]],
      light2: sun ? [[1, sink], [2, pivot], [4, turn], [5, sunWheel, 'edge'], [9, swing], [13, gather], [16, ember]]
        : [[1, pass], [2, drift], [3, curl], [4, sweep, 'edge'], [8, follow], [11, sink], [15, draw]],
      light3: sun ? [[1, swing], [3, crest], [5, circle], [6, flare, 'edge'], [10, follow], [14, pivot], [19, ember]]
        : [[1, follow], [2, sink], [4, draw], [5, rise, 'edge'], [9, returnStep], [12, circle], [15, guard], [18, ready]],
      light4: sun ? [[1, follow], [2, brace], [3, draw], [4, flareUp, 'edge'], [9, crest], [13, turn], [16, ember]]
        : [[1, returnStep], [3, guard], [5, point], [6, thrust, 'edge'], [10, pass], [15, stance]],
      light5: sun ? [[1, crest], [3, turn], [5, pivot], [6, gather], [7, swing], [8, circle], [9, cleave, 'edge'],
          [14, follow], [18, breakStep], [22, pivot], [27, ember]]
        : [[1, pass], [2, returnStep], [4, lift], [6, crest], [7, circle], [8, fallThrough, 'edge'], [13, follow],
          [17, sink], [21, curl], [26, ready]],
      drive: [[1, sun ? pivot : gather], [3, slide], [4, sweep, 'edge'], [6, draw], [8, circle], [9, cut, 'edge'], [14, reverse], [20, stance]],
      cross: [[1, slide], [3, turn], [4, swing], [5, circle], [6, cut, 'edge'], [10, sink], [14, sun ? pivot : curl], [18, stance]],
      upAttack: [[1, stance], [2, curl], [3, sink], [5, rise, 'edge'], [11, crest], [17, vault], [22, sky]],
      downAttack: [[1, guard], [3, sun ? turn : gather], [5, lift], [7, circle], [9, sink, 'edge'], [14, follow], [18, draw], [23, stance]],
      airAttack: [[1, vault], [2, roll], [3, circle], [4, sky, 'edge'], [10, roll], [15, vault]],
      airFollow: [[1, sky], [3, draw], [4, rise, 'edge'], [9, crest], [12, dive], [16, vault]],
      airSpike: [[1, dive], [2, sky], [3, plunge, 'edge'], [10, sink], [13, curl], [18, stance]],
      waveRise: [[1, draw], [3, sink], [5, rise, 'edge'], [11, crest], [17, stance]],
      waveSkim: [[1, stance], [3, slide], [sun ? 5 : 6, sun ? sink : sweep, 'edge'], [12, draw], [19, stance]],
      waveRush: [[1, gather], [3, skim], [4, sun ? slide : point], [5, sun ? cut : thrust, 'edge'], [15, reverse], [19, curl], [23, stance]],
      waveRetreat: [[1, sun ? turn : draw], [3, sun ? swing : pass], [4, sun ? reverse : cut, 'edge'], [10, guard], [15, returnStep], [20, stance]],
      specialNeutral: sun ? [[1, ember], [2, turn], [3, circle], [4, cut, 'edge'], [8, sink], [9, pass], [10, reverse, 'edge'],
        [15, turn], [18, pivot], [20, breakStep], [23, ember]]
        : [[1, ready], [3, brace], [4, slide], [6, draw], [7, sweep, 'edge'], [11, follow], [13, draw], [14, rise, 'edge'],
          [19, circle], [21, returnStep], [23, guard], [26, ready]],
      specialForward: sun ? [[1, ember], [3, gather], [5, pivot], [7, turn], [8, swing], [9, crest], [10, circle], [11, cleave, 'edge'],
        [16, follow], [20, breakStep], [24, pivot], [28, ember]]
        : [[1, ready], [2, point], [3, gather], [4, skim], [5, slide], [6, pass], [7, cut, 'edge'],
          [12, pass], [15, ripple], [18, curl], [22, ready]],
      specialBack: sun ? [[1, ember], [3, slide], [6, turn], [10, crest], [12, cut, 'edge'], [18, reverse], [23, ember]]
        : [[1, ready], [3, draw], [6, reverse, 'edge'], [12, guard], [20, ready]],
      specialUp: sun ? [[1, sweep], [4, turn], [6, rise, 'edge'], [10, roll], [17, vault], [23, ember]]
        : [[1, ready], [3, draw], [5, rise, 'edge'], [10, crest], [17, vault], [22, ready]],
      specialDown: sun ? [[1, ember], [3, slide], [5, sweep, 'edge'], [11, lift], [16, circle], [17, sink, 'edge'], [25, draw], [30, ember]]
        : [[1, ready], [3, gather], [6, slide], [8, sweep, 'edge'], [14, sink], [21, ready]],
      specialMotion: sun ? [[1, ember], [3, slide], [4, cut, 'edge'], [6, draw], [8, rise, 'edge'], [13, lift], [15, pivot],
        [17, turn], [20, crest], [21, cleave, 'edge'], [26, follow], [30, breakStep], [35, ember]]
        : [[1, ready], [3, drift], [4, slide], [6, cut, 'edge'], [10, guard], [12, sweep, 'edge'], [15, draw], [18, rise, 'edge'],
          [24, crest], [27, returnStep], [31, ready]],
      airSpecial: [[1, vault], [3, sun ? roll : sky], [sun ? 5 : 4, plunge, 'edge'], [16, sink], [19, sun ? pivot : curl], [21, stance]],
      super1: sun ? [[1, ember], [4, gather], [6, brace], [8, slide], [10, sweep, 'edge'], [13, pivot], [14, turn], [15, swing],
        [16, crest], [18, circle], [19, cleave, 'edge'], [24, fallThrough], [27, follow], [30, breakStep], [34, pivot], [39, ember]]
        : [[1, ready], [3, brace], [5, draw], [6, rise, 'edge'], [9, tuckIn], [10, invert], [12, unwind], [13, unfold],
          [14, dive], [15, sky], [16, plunge, 'edge'], [21, follow], [25, sink], [28, curl], [32, returnStep], [38, ready]],
      superUp: sun ? [[1, ember], [3, slide], [5, draw], [6, rise, 'edge'], [10, tuckIn], [11, invert], [13, unwind], [14, unfold],
        [15, dive], [16, sky], [17, plunge, 'edge'], [22, follow], [27, sink], [32, draw], [39, ember]]
        : [[1, ready], [4, gather], [6, brace], [8, lift], [11, vault], [16, roll], [20, vault], [24, swing],
          [27, dive], [30, crest], [31, circle], [FALL_CUT, plunge, 'edge'], [FALL_CUT + 4, sky], [FALL_CUT + 5, sink, 'edge'],
          [43, follow], [47, draw], [53, guard], [61, ready]],
      superDown: sun ? [[1, ember], [4, gather], [7, brace], [10, slide], [14, pivot], [16, turn], [18, swing], [19, circle],
        [20, cleave, 'edge'], [25, follow], [30, sink], [35, draw], [39, ember]]
        : [[1, ready], [4, draw], [6, gather], [9, slide], [12, pivot], [15, turn], [17, swing], [18, crest], [19, circle],
          [first, cut, 'edge'], [24, follow], [25, brace], [26, draw], [second, rise, 'edge'], [30, swing], [31, lift], [33, slide],
          [third, sweep, 'edge'], [38, sink], [39, pivot], [40, guard], [fourth, reverse, 'edge'],
          [45, gather], [47, turn], [49, swing], [50, crest], [51, circle], [last, cleave, 'edge'],
          [57, follow], [61, sink], [66, draw], [71, ready]],
    },
  };
}

export function trialCurrent(sun: boolean): Choreography {
  const base = choreography(sun);
  const trail = (pose: FighterPose): FighterPose => ({ ...pose, sweep: 'edge' });
  const bank = blade([-3, -17], [-8, -29], [13, -5], [-14, -1], [-12, -41], -121, -7);
  const part = blade([2, -16], [9, -29], [17, -1], [-16, -2], [16, -41], -32, 15);
  const curlUp = blade([6, -15], [13, -28], [21, -1], [-16, -4], [23, -20], -16, 16);
  const crestUp = blade([0, -20], [3, -35], [15, -8], [-14, -1], [12, -41], -68, 11);
  const scoop = blade([5, -10], [16, -18], [22, -1], [-17, -2], [15, -8], 8, 18);
  return {
    ...base,
    comboStops: sun ? [4, 4, 6, 3, 15] : [4, 5, 6, 3, 13],
    stances: trialStances(base.stances, curl,
      blade([-1, -14], [-13, -24], [12, -26], [15, -9], [-4, -16], -65, -13)),
    beats: [
      { steps: [step(1, sun ? 9 : 5.2), step(4, 1)], push: 1.7, link: 1 },
      { steps: [step(1, 6.5), step(4, 4.4), step(6, 0.3)], push: 2.1 },
      { steps: [step(1, 4.5), step(4, 6), step(6, 0.6)], push: 2.4 }, base.beats[3],
      { steps: [step(2, 3.2), step(5, 6.4), step(8, 1.6)], push: sun ? 10 : 7, lift: sun ? -5.5 : -8 },
    ],
    actions: {
      ...base.actions,
      light1: sun ? [[1, bank], [2, trail(part)], [3, trail(cut), 'edge'], [5, trail(cleave)], [7, sink], [12, ember]]
        : [[1, guard], [2, trail(crestUp)], [4, trail(circle)], [5, trail(ripple), 'edge'], [7, trail(cut)], [9, pass], [14, ready]],
      light2: sun ? [[1, sink], [2, trail(scoop)], [4, trail(curlUp), 'edge'], [6, trail(flareUp)], [8, swing], [13, ember]]
        : [[1, pass], [2, drift], [3, brace], [4, trail(curl)], [5, trail(sweep), 'edge'], [7, trail(scoop)], [11, sink], [16, draw]],
      light3: sun ? [[1, crestUp], [2, turn], [4, trail(part)], [5, trail(flare), 'edge'], [7, trail(follow)], [11, pivot], [17, ember]]
        : [[1, scoop], [3, trail(sink)], [4, trail(curlUp)], [6, trail(rise), 'edge'], [8, trail(crestUp)], [12, returnStep], [17, guard]],
      light5: sun ? [[1, follow], [2, pivot], [4, bank], [5, trail(crest)], [6, trail(circle)], [7, trail(cut), 'edge'],
        [9, trail(cleave)], [11, trail(follow)], [14, sink], [18, breakStep], [25, ember]]
        : [[1, crestUp], [3, turn], [5, bank], [7, trail(crest)], [8, trail(part)], [9, trail(cleave), 'edge'],
          [11, trail(follow)], [15, sink], [21, curl], [27, ready]],
      specialNeutral: sun ? [[1, turn], [2, trail(crest)], [3, trail(part)], [4, trail(flare), 'edge'],
        [6, trail(follow)], [7, curl], [8, trail(scoop)], [10, trail(sunWheel), 'edge'], [12, trail(crestUp)], [16, pivot], [22, ember]]
        : [[1, sink], [2, gather], [4, slide], [5, trail(drift)], [7, trail(sweep), 'edge'], [9, trail(scoop)],
          [11, curl], [12, trail(sink)], [13, trail(curlUp)], [14, trail(rise), 'edge'], [16, trail(crestUp)], [20, guard], [24, ready]],
      waveRush: sun ? [[1, crestUp], [2, pivot], [3, bank], [4, trail(crest)], [5, trail(part)], [6, trail(cut), 'edge'],
        [8, trail(fallThrough)], [10, trail(follow)], [13, sink], [17, breakStep], [23, ember]]
        : [[1, crestUp], [3, turn], [4, slide], [5, brace], [6, trail(scoop)], [7, trail(curlUp)],
          [8, trail(rise), 'edge'], [10, trail(crestUp)], [13, lift], [18, returnStep], [24, ready]],
    },
  };
}

export const staging: Staging = {
  burst: [[1, ready], [4, draw], [7, curl], [9, gather], [12, pivot], [14, turn], [18, crest], [21, cleave], [26, breakStep], [31, ember]],
  burstSound: 'breath',
  launch: handLaunch,
};
