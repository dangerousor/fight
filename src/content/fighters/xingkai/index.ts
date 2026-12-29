import { GRAB_END, METEOR_FINISH, METEOR_START, THROW_IMPACT } from '../../../engine/finishers';
import type { FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { ARROW_RELEASE, choreography, flurryFrames, staging, trialGauntlets } from './frames';
import { sounds } from './sounds';

const ice = '#79dcff';
const sun = '#ffda52';
const paletteP1: FighterPalette = {
  skin: '#ffd6a6', skinShadow: '#cb7352', hair: '#883717', hairHighlight: '#df7835',
  outfitPrimary: '#c5e5ff', outfitShadow: '#3b6698', outfitSecondary: '#acbfd4',
  accent: '#ce3938', accentGlow: '#ffffff', boot: '#7cabdc', outline: '#0e1833',
  auraPrimary: ice, auraSecondary: '#f6fbff',
};

function rollingCrush(gold: boolean) {
  return skill(gold ? '黄金回旋投' : '天马回旋碎击拳', gold ? '短冲抓住对手，回转一周倒摔' : '贴身抱住对手，回旋升空后倒摔破防', gold ? 55 : 60, {
    ultimate: 'spiralThrow', aiRange: gold ? 69 : 72, groundOnly: true,
    velocityEvents: [step(gold ? 2 : 3, gold ? 7 : 6), step(GRAB_END, 0)],
    sfxEvents: [{ frame: 3, sfx: 'dash' }, { frame: GRAB_END + 1, sfx: 'jump' }],
    hitboxes: [
      hit(gold ? 4 : 5, 33, gold ? 21 : 38, {
        endFrame: GRAB_END, guardBreak: true, hitstun: 47,
        hitstop: 5, knockbackX: 0, knockbackY: -2, launches: true
      }),
      hit(THROW_IMPACT, 62, gold ? 108 : 223, {
        anchor: 'fighter', requiresHit: true, endFrame: THROW_IMPACT, offsetX: 0,
        offsetY: -24, width: 62, height: 64, knockdown: true, knockbackY: 15, hitstop: gold ? 7 : 11,
        sfx: 'cometImpact', impact: 'comet', sparkColor: gold ? sun : ice
      }),
    ],
  });
}

function weave(gold: boolean) {
  const second = gold ? 7 : 9;
  const sparkColor = gold ? sun : ice;
  return skill(gold ? '掠翼双穿' : '滑步破肋', '贴身两拳，第二拳后接下＋技能或继续普攻', 22, {
    cancelStart: second, cancelEnd: 19, velocityEvents: [step(1, gold ? 9 : 7), step(4, 1.5), step(second - 1, 4)],
    sfxEvents: [{ frame: 1, sfx: 'dash' }],
    hitboxes: [
      hit(gold ? 3 : 5, 40, 18, { hitstop: 3, knockbackX: 1.4, impact: 'comet', sparkColor }),
      hit(second, 42, 27, { hitstop: gold ? 4 : 6, knockbackX: 1.2, impact: 'comet', sparkColor }),
    ],
  });
}

const pegasus = (trial: boolean) => form('normal', trial ? trialGauntlets(false) : choreography(false), {
  name: '天马', tip: '滑步刺拳接截腿，摆拳、短直拳抢位，蹬地贯拳送远', reach: 42, stride: 0, power: 31,
  lights: ['试探刺拳', '截腿', '摆拳', '进步直拳', '天马重拳'], projectile: 'starOrb', color: ice, speed: 8.3,
  ...(trial && { impact: 'comet' }),
}, {
  ...(trial && { drive: weave(false) }),
  specialNeutral: skill('天马·拳压', '踏步出拳，拳劲离手后可以追击', 22, {
    projectiles: [shot('starOrb', ice, 8, 8.3, 48, { hitstop: 4, knockbackX: 4.2 })],
  }),
  specialForward: skill('滑步二连击', '扫腿后立刻起身冲拳，可接挑空', 23, {
    velocityEvents: [step(2, 11.6), step(6, 6), step(10, 1.2)], launcherCancelFrame: 10, cancelEnd: 19,
    hitboxes: [hit(4, 44, 23, { hitstun: 16 }), hit(10, 42, 32, { hitstop: 4, hitstun: 22, knockbackX: 2.5 })],
  }),
  specialBack: skill('退步截击', '后跃前留下短距离拳压', 26, {
    velocityEvents: [step(2, -3.5, -5.8), step(12, -1.6)],
    projectiles: [shot('starOrb', ice, 2, 2, 46, { knockbackY: -5.4, lifeFrames: 18 })],
  }),
  specialUp: skill('天马斜冲', '低身冲入，向斜上方送出重拳', 26, {
    superArmor: true, velocityEvents: [step(4, 10.2, -2.4), step(14, 3)],
    hitboxes: [hit(5, 42, 62, { endFrame: 14, knockbackX: 6.8, knockbackY: -8 })],
  }),
  specialDown: trial ? skill('星轨七连拳', '高低交替三组短拳，沉肩蓄势后贯拳送远', 45, {
    velocityEvents: [step(2, 3.6), step(10, 2.4), step(18, 2.6), step(25, 0), step(29, 5.2), step(31, 0.5)],
    hitboxes: flurryFrames.map((frame, i) => hit(frame, 42, i === 6 ? 88 : 15, {
      hitstop: [2, 3, 2, 4, 2, 4, 13][i], hitstun: 15, blockstun: 5,
      knockbackX: i === 6 ? 10.5 : 0.65, knockbackY: i === 6 ? -5 : 0, knockdown: i === 6,
      energyGainAttacker: i === 6 ? 9 : 2, energyGainDefender: i === 6 ? 8 : 2, sfx: i === 6 ? 'cometImpact' : 'barrageTick',
      impact: 'comet', sparkColor: ice,
    })),
  }) : skill('天马七连拳', '贴身交替打出七拳，末击震飞', 38, {
    velocityEvents: [step(4, 2.2)],
    hitboxes: Array.from({ length: 7 }, (_, i) => hit(5 + i * 4, 46, i === 6 ? 28 : 14, {
      hitstop: i === 6 ? 7 : 2, hitstun: 16, knockbackX: i === 6 ? 7.5 : 0.75,
      knockdown: i === 6, sparkColor: ice, impact: 'comet',
    })),
  }),
  specialMotion: skill('天马三连打', '勾拳拉回，直拳打中后可接上攻', 30, {
    velocityEvents: [step(2, 4.4)], launcherCancelFrame: 15, cancelEnd: 22,
    hitboxes: [5, 10, 15].map((frame, i) => hit(frame, 46, i === 2 ? 32 : 22, {
      hitstun: i === 2 ? 21 : 14, knockbackX: i === 2 ? 1.2 : -2.4,
    })),
  }),
  airSpecial: skill('天马·空中连打', '在空中左右开弓，拳压斜向下落', 22, {
    velocityEvents: [step(4, -1.6, -2.8)],
    projectiles: [shot('starOrb', ice, 6, 7.4, 28, { vy: 2.8, height: 21 }), shot('starOrb', ice, 12, 9, 32, { vy: 4 })],
  }),
  super1: skill('天马流星拳', '描出星座，连续五道拳劲追向前方', 49, {
    aiRange: 450, superFreezeFrames: 16, sfxEvents: [{ frame: 1, sfx: 'cosmos', charge: true }],
    projectiles: [7, 12, 17, 22, 28].map((frame, i) => shot('starOrb', ice, frame, 10 + i * 0.35, i === 4 ? 42 : 27, {
      knockbackX: i === 4 ? 7 : 2.2, knockdown: i === 4, hitstop: i === 4 ? 7 : 3, width: 24,
    })),
  }),
  superUp: skill('天马彗星拳', '十道流星拳路汇于一点，再跨步贯穿', 62, {
    ultimate: 'meteorRush', aiRange: 265, superFreezeFrames: 20, showSkillBanner: false,
    velocityEvents: [step(3, 10), step(METEOR_START, 0), step(METEOR_FINISH - 4, 8), step(METEOR_FINISH, 0)],
    sfxEvents: [{ frame: 2, sfx: 'dash' }, { frame: 33, sfx: 'cosmos', charge: true }],
    hitboxes: [
      ...Array.from({ length: 10 }, (_, i) => {
        const frame = METEOR_START + i * 3;
        return hit(frame, 216, 21, {
          anchor: 'fighter', endFrame: frame + 1, offsetX: 115, offsetY: -28 + (i % 3 - 1) * 5,
          width: 202, height: 36, chipDamage: 2, hitstun: 17, blockstun: 9, knockbackX: 0.65, hitstop: 1,
          energyGainDefender: 3, sfx: 'barrageTick', sparkColor: ice, impact: 'comet'
        });
      }),
      hit(METEOR_FINISH, 236, 138, {
        anchor: 'fighter', offsetX: 124, offsetY: -27, width: 224, height: 46,
        knockbackX: 12, knockbackY: -7.5, knockdown: true, hitstop: 10, chipDamage: 9, sfx: 'cometImpact',
        sparkColor: sun, impact: 'comet'
      }),
    ],
  }),
  superDown: rollingCrush(false),
});

const sagittarius = (trial: boolean) => form('awakened', trial ? trialGauntlets(true) : choreography(true), {
  name: '射手座', tip: '压低身位冲入，勾拳逼近，重击送远', reach: 43, stride: 1.5, power: 29,
  lights: ['破风拳', '下段直拳', '闪身拳', '旋踢', '黄金重拳'], projectile: 'starOrb', color: sun, speed: 10,
  ...(trial && { impact: 'comet' }),
}, {
  ...(trial && { drive: weave(true) }),
  specialNeutral: skill('黄金连拳', '高低两道拳劲相继前冲，不折返', 24, {
    projectiles: [shot('starOrb', sun, 5, 10, 24), shot('starOrb', sun, 10, 11, 29)],
  }),
  specialForward: skill('闪身追拳', '命中后从另一侧补拳，可接挑空', 24, {
    velocityEvents: [step(1, 10)], crossOnHitFrame: 8, launcherCancelFrame: 11, cancelEnd: 19,
    hitboxes: [hit(4, 43, 21, { endFrame: 7 }), hit(11, 51, 35)],
  }),
  specialBack: skill('展翼·退击', '振翼后撤，向前打一发重拳', 27, {
    velocityEvents: [step(2, -5, -4)], projectiles: [shot('starOrb', sun, 4, 9, 47, { knockbackX: 6 })],
  }),
  specialUp: skill('双翼升击', '跃起直击，再补一记斜踢', 27, {
    velocityEvents: [step(3, 4, -6)], hitboxes: [hit(4, 47, 26, { knockbackY: -5 }), hit(9, 53, 37, { knockbackY: -7 })],
  }),
  specialDown: trial ? skill('双翼贯星', '切入腰侧，交错两拳后展翼斜贯，打空不会追人', 30, {
    velocityEvents: [step(1, 7.2), step(4, 1.5), step(11, 0), step(13, 6.5), step(16, 0)],
    hitboxes: [
      hit(3, 41, 23, { hitstop: 3, impact: 'comet', sparkColor: sun }),
      hit(7, 41, 26, { hitstop: 4, impact: 'comet', sparkColor: sun }),
      hit(15, 50, 76, { hitstop: 12, knockdown: true, knockbackX: 7, knockbackY: -9,
        sfx: 'cometImpact', impact: 'comet', sparkColor: sun }),
    ],
  }) : skill('俯身双击', '扫腿接贴地拳压', 28, {
    hitboxes: [hit(5, 42, 27)], projectiles: [shot('groundWave', sun, 11, 10, 29, { knockdown: true })],
  }),
  specialMotion: skill('射手座·连打', '勾拳连打，末击后可接挑空', 30, {
    launcherCancelFrame: 14, cancelEnd: 23, velocityEvents: [step(2, 6)],
    hitboxes: [5, 9, 14].map(f => hit(f, 50, 23, { knockbackX: f === 14 ? 2 : -2 })),
  }),
  airSpecial: skill('金翼俯冲', '展翼后向斜下方冲拳', 24, {
    velocityEvents: [step(3, 7, 3)], hitboxes: [hit(4, 47, 55, { endFrame: 12, knockdown: true, knockbackY: 11 })],
  }),
  super1: skill('射手座黄金箭', '展开双翼，满弦后放出一支高速金箭', 55, {
    aiRange: 640, superFreezeFrames: 18, sfxEvents: [{ frame: 4, sfx: 'bowDraw', charge: true }],
    projectiles: [shot('goldArrow', sun, ARROW_RELEASE, 18, 117, {
      width: 44, height: 13, lifeFrames: 43,
      hitstop: 10, knockdown: true, knockbackX: 12, knockbackY: -7, sfx: 'goldArrow', impactSfx: 'arrowStrike', impact: 'comet'
    })],
  }),
  superUp: skill('金翼折跃', '挑空命中，移至另一侧踢下', 39, {
    aiRange: 83, velocityEvents: [step(2, 9), step(7, 2.5, -6.5)], crossOnHitFrame: 13,
    hitboxes: [hit(6, 55, 44, { knockbackY: -7 }), hit(16, 64, 76, { knockbackY: 11, knockdown: true })],
  }),
  superDown: rollingCrush(true),
});

const createXingkai = (trial: boolean) => fighter({
  ...(trial && { trial: { combo: ['light1', 'light2', 'light3', 'light4', 'light5'],
    signature: ['light1', 'light2', 'drive', 'specialDown'] } }),
  id: 'xingkai', name: '星铠', title: '天马座星矢', theme: 'star',
  archetype: '流星连拳 · 回旋投', description: '连拳汇成一记彗星拳，贴身抓投。披上射手座黄金圣衣后可开弓远射。',
  maxHp: 980, walkSpeed: 3.45, jumpVelocity: -11.2, doubleJumpVelocity: -9.8,
  dashSpeed: 10.4, dashFrames: 10, hurtboxWidth: 25, hurtboxHeight: 48,
  paletteP1, paletteP2: { ...paletteP1, outfitPrimary: '#cf9cff', outfitShadow: '#6749a3', boot: '#a590cb', accent: '#603882' },
  burstPalette: {
    ...paletteP1, outfitPrimary: '#ffce4b', outfitShadow: '#ad5119', outfitSecondary: '#f5ab23',
    boot: '#ee911c', accentGlow: '#fffca1', auraPrimary: sun, auraSecondary: '#fff9cd', outline: '#451823'
  },
}, pegasus(trial), sagittarius(trial), '射手座黄金圣衣', '展翼换步，满弦发射黄金箭', staging);

export const XINGKAI_CONFIG = createXingkai(true);
export const XINGKAI = { config: XINGKAI_CONFIG, createLegacy: () => createXingkai(false), art, sounds };
