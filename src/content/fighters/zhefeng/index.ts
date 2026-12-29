import { ROYAL_RELEASE, SHELL_BREAK, TENSA_LIFT, TENSA_SPLIT } from '../../../engine/finishers';
import type { FighterPalette } from '../../../engine/types';
import { blackMoonFrames, heavyBlade, splitBlade, staging, trialBlade, trialMoonFrames } from './frames';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { sounds } from './sounds';

const steel = '#ffd54b';
const ember = '#ffb71b';
const paletteP1: FighterPalette = {
  skin: '#ffdbba', skinShadow: '#bf7960', hair: '#f68320', hairHighlight: '#ffbd55',
  outfitPrimary: '#2a2b38', outfitShadow: '#11121f', outfitSecondary: '#4c5061',
  accent: '#b93332', accentGlow: '#fffaf2', boot: '#171724', outline: '#080815',
  auraPrimary: steel, auraSecondary: '#fff8d2',
};

function turnCut(awake: boolean) {
  const frame = awake ? 5 : 7;
  return skill(awake ? '错锋换位' : '回身截月', '绕至背面斜切，贴墙留在正面，再按攻击接回原连段', 23, {
    cancelStart: frame + 1, cancelEnd: 19, sfxEvents: [{ frame: 2, sfx: 'dash' }],
    hitboxes: [hit(frame, 55, awake ? 38 : 43, {
      hitstop: awake ? 7 : 9, knockbackX: 2.1, hitstun: 24, sfx: 'returnSlice', sparkColor: awake ? '#7defff' : steel,
    })],
  });
}

const longBlade = (trial: boolean, moons = trial ? trialMoonFrames : blackMoonFrames) => form('normal', trial ? trialBlade(false) : heavyBlade, {
  name: '斩月', tip: trial ? '踏步斜斩，转腰回扫，举刀重劈' : '拔刀探刺、横扫、反挑，低位截腰后举刀重劈', reach: 56, stride: -0.5, power: 36,
  lights: [trial ? '踏步斜斩' : '探锋', trial ? '转身回扫' : '截膝', '背刃挑', '拦腰刺', trial ? '落刃重劈' : '断脊'], color: steel,
  routes: {
    waveRise: skill('月牙·上弦', '反挑，月牙斜上飞出', 23, {
      projectiles: [shot('bladeWave', steel, 4, 7, 46, { vy: -3, height: 29, knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('月牙·地走', '低斩送出贴地月牙', 27, {
      projectiles: [shot('bladeWave', steel, 5, 9, 47, { width: 29, height: 17, knockdown: true })],
    }),
    waveRush: skill('瞬步追斩', '紧随月牙突刺，命中可接挑空', 29, {
      velocityEvents: [step(1, 13), step(5, 12), step(9, 11), step(14, 1)], launcherCancelFrame: 6, cancelEnd: 22,
      hitboxes: [hit(5, 70, 52, { endFrame: 14, knockbackX: 1.5 })],
    }),
    waveRetreat: skill('月牙·连发', '后撤时劈下再回挑', 30, {
      velocityEvents: [step(2, -7)], projectiles: [shot('bladeWave', steel, 4, 8, 23), shot('bladeWave', steel, 10, 9, 24)],
    }),
  },
}, {
  ...(trial && { cross: turnCut(false) }),
  specialNeutral: skill('月牙天冲', trial ? '月牙击飞，提前按前＋技能追斩' : '拔刀快斩，月牙出手后可接方向技', 29, {
    projectiles: [shot('bladeWave', trial ? '#69dfff' : steel, 10, 10.4, 53, {
      width: 33, height: 47, lifeFrames: 33, hitstop: trial ? 15 : 5,
      ...(trial && { launches: true, knockbackY: -5.8, knockbackX: 5.6, hitstun: 27,
        impact: 'moonFracture', impactSfx: 'moonCrash' }),
    })],
  }),
  specialForward: skill('瞬步斩', '踏入劈落，命中可接挑空', 31, {
    velocityEvents: [step(5, 7.5), step(9, 2), step(11, 0)], launcherCancelFrame: 11, cancelEnd: 20,
    hitboxes: [hit(10, 75, 56, { knockbackX: 2, hitstop: 7 })],
  }),
  specialBack: skill('退步斩', '抽身时向前挑起刀尖', 30, {
    velocityEvents: [step(2, -6)],
    hitboxes: [hit(8, 73, 51, { height: 43, knockbackY: -5.5, launches: true })],
  }),
  specialUp: skill('逆袈裟斩', '由下至上挑斩，起手抗击', 32, {
    superArmor: true, hitboxes: [hit(9, 60, 61, { offsetY: -46, height: 65, knockbackY: -9 })],
  }),
  specialDown: skill('斩月·断地', '斜向下砸，近身破防', 34, {
    hitboxes: [hit(12, 57, 63, { offsetY: -17, guardBreak: true, knockdown: true })],
    vfxEvents: [{ frame: 12, kind: 'groundCrack', offsetX: 34, offsetY: 0, color: steel, duration: 17 }],
  }),
  specialMotion: skill('月牙·蓄斩', '蓄力后远距破防，打空有破绽', 42, {
    velocityEvents: [step(13, 5)], hitboxes: [hit(16, 79, 88, { guardBreak: true, knockdown: true })],
  }),
  airSpecial: skill('斩月·落斩', '随刀俯冲，把对手打落', 23, {
    animation: 'advance', velocityEvents: [step(2, 5, 5)],
    hitboxes: [hit(3, 60, 58, { endFrame: 14, offsetY: -8, height: 49, knockdown: true, knockbackY: 12 })],
  }),
  super1: skill('黑月牙天冲', '下劈、反挑，蓄力后以第三道月牙击飞', trial ? 107 : 135, {
    superFreezeFrames: 32,
    sfxEvents: [{ frame: 1, sfx: 'bladeGather', charge: true }, { frame: moons[2] - 29, sfx: 'bladeGather', charge: true }],
    projectiles: [
      shot('blackGetsuga', '#ff324b', moons[0], 12, 28, {
        width: 42, height: 59, lifeFrames: 51, hitstop: trial ? 20 : 6, hitstun: trial ? 32 : 43, knockbackX: 2.2,
        ...(trial && { impact: 'moonFracture', impactSfx: 'moonCut' }),
      }),
      shot('blackGetsuga', '#ff324b', moons[1], 14, 28, {
        width: 42, height: 68, lifeFrames: 44, hitstop: trial ? 21 : 7, hitstun: trial ? 52 : 60, knockbackX: 1.15, knockbackY: trial ? -1 : -5.6,
        ...(trial && { impact: 'moonFracture', impactSfx: 'moonCut' }),
      }),
      shot('blackGetsuga', '#ff324b', moons[2], 15, 82, {
        width: 42, height: 72, lifeFrames: 41, hitstop: trial ? 23 : 11, knockdown: true, knockbackX: 9.5, knockbackY: -7.2,
        impactSfx: trial ? 'moonCrash' : 'moonBreak', ...(trial && { impact: 'moonFracture' }),
      }),
    ],
  }),
  superUp: skill('天锁斩月·破壳', '锁定脚下挑空，白色刀壳碎裂后纵斩贯空', 67, {
    ultimate: 'tensa', targetRange: 260, superFreezeFrames: 26, showSkillBanner: false,
    sfxEvents: [{ frame: 1, sfx: 'bladeSplit' }, { frame: SHELL_BREAK, sfx: 'shellShatter' }],
    hitboxes: [
      hit(TENSA_LIFT, 68, 82, {
        anchor: 'target', offsetX: 0, offsetY: -58, width: 68, height: 116, launches: true, knockbackY: -8.2, knockbackX: 0.6,
        hitstun: 30, hitstop: 6, sfx: 'bladeHit', impact: 'edgeSpark', sparkColor: '#99efff',
      }),
      hit(TENSA_SPLIT, 86, 192, {
        anchor: 'target', offsetX: 0, offsetY: -99, width: 86, height: 198, knockdown: true, knockbackY: -10.8, knockbackX: 5.4,
        hitstop: 12, sfx: 'skyCut', impact: 'edgeSpark', sparkColor: '#76dfff',
      }),
    ],
  }),
  superDown: skill('王虚的闪光 × 月牙天冲', '独角显现，虚闪融入巨型月牙，命中后裂开', 95, {
    ultimate: 'royalGetsuga', groundOnly: true, aiRange: 620, superFreezeFrames: 32, showSkillBanner: false,
    sfxEvents: [{ frame: 1, sfx: 'bladeSplit' }, { frame: 10, sfx: 'royalCharge', charge: true }],
    projectiles: [shot('royalGetsuga', '#ff2148', ROYAL_RELEASE, 12, 206, {
      width: 88, height: 136, lifeFrames: 65, hitsRemaining: 2, hitIntervalFrames: 8,
      hold: { damage: 68, hitstop: 8, sfx: 'royalCut', impact: 'royalCut' }, impactSfx: 'royalBreak', impact: 'skyRift',
      hitstop: 13, knockdown: true, knockbackX: 10, knockbackY: -9.2,
    })],
  }),
});

const paired = (trial: boolean) => form('awakened', trial ? trialBlade(true) : splitBlade, {
  name: '双斩月', tip: trial ? '长刀掠斩，短刀回切，双刃交剪击飞' : '短刃截击、长刃削腿，错手回切后双刃合势', reach: 41, stride: 1.6, power: 30,
  lights: [trial ? '长刀掠斩' : '探短', trial ? '短刀回切' : '削胫', '折腕', '回锋', trial ? '双刃交剪' : '断流'], color: ember,
  routes: {
    waveRise: skill('双刀·升月', '长刃向上切出月牙', 23, {
      projectiles: [shot('bladeWave', ember, 4, 10, 47, { vy: -3, height: 31, knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('双刀·伏月', '刀尖擦地，贴地扫倒', 27, {
      projectiles: [shot('bladeWave', ember, 5, 11, 48, { width: 32, height: 16, knockdown: true })],
    }),
    waveRush: skill('错身切', '侧身突进回切，命中接挑空', 29, {
      velocityEvents: [step(1, 14), step(5, 13), step(9, 12), step(14, 2)], launcherCancelFrame: 6, cancelEnd: 22,
      hitboxes: [hit(5, 58, 50, { endFrame: 14, knockbackX: 1.5 })],
    }),
    waveRetreat: skill('双月回斩', '退步，高低两刃交替出手', 28, {
      velocityEvents: [step(1, -8)], projectiles: [shot('bladeWave', ember, 4, 9, 22), shot('bladeWave', ember, 10, 11, 26)],
    }),
  },
}, {
  ...(trial && { cross: turnCut(true) }),
  specialNeutral: skill('月牙十字冲', '短刀横划，长刀纵劈，合成十字放出', 24, {
    projectiles: [shot('getsugaCross', ember, 12, 10, 51, { width: 50, height: 50, hitstop: 5 })],
  }),
  specialForward: skill('错刃', '短刃截停，长刃回切后接挑空', 26, {
    velocityEvents: [step(1, 10), step(5, 0), step(10, 3)], launcherCancelFrame: 11, cancelEnd: 20,
    hitboxes: [hit(4, 45, 20, { knockbackX: 2 }), hit(11, 59, 33, { knockbackX: 1.5, hitstop: 5 })],
  }),
  specialBack: skill('回身削', '抽步反削，截住追兵', 26, {
    velocityEvents: [step(2, -6)], hitboxes: [hit(6, 59, 49, { knockbackX: 5 })],
  }),
  specialUp: skill('双燕升', '起跳迎击，短刃接长刃', 25, {
    velocityEvents: [step(3, 3, -7)],
    hitboxes: [hit(4, 41, 28, { knockbackY: -6 }), hit(9, 48, 31, { knockbackY: -7 })],
  }),
  specialDown: skill('断步', '贴地两扫，第二下击倒', 27, {
    hitboxes: [hit(4, 42, 21), hit(10, 58, 35, { knockdown: true })],
  }),
  specialMotion: skill('穿梭裂', '命中绕后，拉回再斩', 30, {
    velocityEvents: [step(1, 9)], crossOnHitFrame: 10,
    hitboxes: [hit(6, 43, 22), hit(13, 48, 22, { knockbackX: -3 }), hit(19, 48, 33, { knockbackY: -5 })],
  }),
  airSpecial: skill('游隼剪', '空中平移交错斩击', 20, {
    velocityEvents: [step(2, 8, -1), step(8, 2)], hitboxes: [
      hit(3, 44, 23, { height: 50 }), hit(8, 48, 32, { height: 50, knockbackY: 5 }),
    ],
  }),
  super1: skill('月牙十字冲·全力', '横纵合击，命中后十字停驻再爆开', 58, {
    superFreezeFrames: trial ? 18 : 25, sfxEvents: [{ frame: 1, sfx: 'bladeGather', charge: true }],
    projectiles: [shot('getsugaCross', ember, 24, 12, 76, {
      width: 72, height: 72, hitsRemaining: 2, hitIntervalFrames: 18, hold: { damage: 26, hitstop: 5, sfx: 'crossLock', impact: 'edgeSpark' },
      hitstop: 10, knockdown: true, knockbackX: 9, knockbackY: -6,
    })],
  }),
  superUp: skill('两极挑空', '短刃截击，转腰上撩抛飞', 35, {
    aiRange: 69, velocityEvents: [step(3, 7)],
    hitboxes: [hit(5, 45, 43, { knockbackX: 2 }), hit(14, 42, 80, { knockbackY: -11, launches: true })],
  }),
  superDown: skill('穿身回割', '第一刀命中后换侧收割', 37, {
    aiRange: 84, velocityEvents: [step(2, 12)], crossOnHitFrame: 10,
    hitboxes: [hit(5, 49, 41), hit(14, 62, 82, { knockdown: true, knockbackX: 8 })],
  }),
});

export const createZhefeng = (trial: boolean) => fighter({
  id: 'zhefeng', name: '折锋', title: '黑崎一护 · 千年血战篇', theme: 'blade',
  ...(trial && { trial: { combo: ['light1', 'light2', 'light5'], signature: ['light1', 'light2', 'cross', 'light5'] } }),
  archetype: '斩月 · 月牙天冲', description: '拔刀挥出月牙。觉醒后短刀横划、长刀纵劈，合为十字冲。',
  maxHp: 1010, walkSpeed: 3.05, jumpVelocity: -10.6, doubleJumpVelocity: -9.3,
  dashSpeed: 9.6, dashFrames: 11, hurtboxWidth: 26, hurtboxHeight: 48,
  paletteP1,
  paletteP2: { ...paletteP1, outfitPrimary: '#354b85', outfitShadow: '#172550', outfitSecondary: '#668bc2', accent: '#68e2fb' },
  burstPalette: { ...paletteP1, outfitPrimary: '#182136', outfitShadow: '#0a0e1a', outfitSecondary: '#39455d',
    accent: '#ae2725', auraPrimary: ember, auraSecondary: '#fff6ca' },
}, longBlade(trial), paired(trial), '真·斩月', '换上交叉白带与双刀，解锁月牙十字冲', staging);

export const ZHEFENG_CONFIG = createZhefeng(true);
export const ZHEFENG = { config: ZHEFENG_CONFIG, createLegacy: () => createZhefeng(false), art, sounds };
