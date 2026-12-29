import type { FighterPalette, HitboxSpec } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { choreography, DOMAIN_CLOSE, DOMAIN_END, PURPLE_CAST, QUICK_CAST, staging, trialPressure } from './frames';
import { sounds } from './sounds';

const blue = '#47ccff', red = '#ff315a', violet = '#b865ff';
const paletteP1: FighterPalette = {
  skin: '#ffdcc5', skinShadow: '#cd8e7b', hair: '#d8dcf5', hairHighlight: '#ffffff',
  outfitPrimary: '#252238', outfitShadow: '#121225', outfitSecondary: '#514575',
  accent: '#866ab2', accentGlow: '#ffffff', boot: '#161326', outline: '#080819',
  auraPrimary: violet, auraSecondary: '#fedaff',
};

function pull(frame: number, reach: number, damage: number, details: Partial<HitboxSpec> = {}) {
  return hit(frame, reach, damage, {
    anchor: 'fighter', height: 46, knockbackX: -10, sfx: 'attract',
    impact: 'infinity', sparkColor: blue, ...details
  });
}

function hollow(quick: boolean) {
  const frame = quick ? QUICK_CAST : PURPLE_CAST;
  const size = quick ? 38 : 66;
  return skill(quick ? '虚式「茈」·速发' : '虚式「茈」', quick ? '双手引出两极，快速合成较小的茈' : '苍与赫交汇后，弹指放出贯穿的虚式', frame + 35, {
    aiRange: 640, superFreezeFrames: quick ? 16 : 28, showSkillBanner: false,
    sfxEvents: [{ frame: 1, sfx: 'voidMerge', charge: true }],
    projectiles: [shot('purple', violet, frame, quick ? 14 : 11.5, quick ? 116 : 269, {
      width: size, height: size, lifeFrames: 65, knockdown: true, knockbackX: quick ? 9 : 13, knockbackY: -8,
      hitstop: quick ? 8 : 13, sfx: 'purple', impactSfx: 'repel', impact: 'infinity',
    })],
  });
}

function routes(awake: boolean, trial: boolean) {
  return {
    waveRise: skill(awake ? '苍·提起' : '苍·上引', '斜上引力将对手拉离地面', 24, {
      projectiles: [shot('blue', blue, 4, 8, 46, { vy: -3, knockbackX: -4, knockbackY: -8 })],
    }),
    waveSkim: skill(awake ? '苍·低伏' : '苍·贴地', '沿地面收束，把对手拖倒', 27, {
      projectiles: [shot('groundWave', blue, 5, awake ? 12 : 9, 47, { height: 17, knockdown: true, knockbackX: -5 })],
    }),
    waveRush: skill(awake ? '苍·瞬身掌' : '苍·缩地', '向前闪身，出掌命中可继续上攻', 28, {
      velocityEvents: [step(1, 14), step(5, 13), step(9, 11), step(14, 1)],
      launcherCancelFrame: 6, cancelEnd: 21, hitboxes: [hit(5, 48, 51, { endFrame: 14, knockbackX: 1.5, impact: 'infinity' })],
    }),
    waveRetreat: trial ? skill(awake ? '折光·逆飞' : '引斥·弹指', awake ? '退开半步，先截住再斜向弹飞' : '抽身收指，压缩斥力一次弹开', 29, {
      velocityEvents: [step(1, awake ? -5.5 : -8), step(5, -1.5)],
      projectiles: [
        ...(awake ? [shot('red', red, 4, 10, 16, { knockbackX: 1.3, knockbackY: -2.5, hitstop: 4,
          impactSfx: 'palmHit', impact: 'refraction' })] : []),
        shot('red', red, 9, awake ? 15 : 12, awake ? 45 : 60, {
          width: 27, height: 23, vy: awake ? -1.4 : 0, knockbackX: awake ? 8 : 12, knockbackY: awake ? -8 : -4.8,
          hitstop: awake ? 10 : 13, knockdown: true, impactSfx: 'pressFinish', impact: 'refraction',
        }),
      ],
    }) : skill(awake ? '赫·双重反击' : '赫·抽身', '后撤时向高低两路弹开对手', 29, {
      velocityEvents: [step(1, -8)], projectiles: [shot('red', red, 4, 9, 22), shot('red', red, 10, 11, 24, { knockbackX: 8 })],
    }),
  };
}

const blindfold = (trial: boolean) => form('normal', trial ? trialPressure(false) : choreography(false), {
  name: '无下限', tip: trial ? '短掌试距、扫腿，收指停一拍再推远' : '直身短掌试距，扫腿后闪进出拳，收腿停一拍再推远', reach: 46, stride: 0, power: 31,
  lights: ['拨手', '扫踢', '直拳', '侧踢', '推掌'], color: blue, routes: routes(false, trial),
  ...(trial && { impact: 'refraction' }),
}, {
  specialNeutral: skill('术式顺转「苍」', '收拢手指，蓝色引力核命中后拉近对手', 26, {
    projectiles: [shot('blue', blue, trial ? 7 : 8, 7.8, 43, { width: 25, height: 25, knockbackX: -10,
      ...(trial && { hitstop: 7, impact: 'refraction', impactSfx: 'palmHit' }) })],
  }),
  specialForward: skill('苍·引身拳', '贴近出拳，将对手带回，可接挑空', 27, {
    velocityEvents: [step(3, 9)], launcherCancelFrame: 8, cancelEnd: 20,
    hitboxes: [hit(7, 45, 48, { knockbackX: -4, sparkColor: blue, impact: 'infinity' })],
  }),
  specialBack: skill('术式反转「赫」', '后撤弹指，红色斥力将对手推远', 28, {
    velocityEvents: [step(2, -7)], projectiles: [shot('red', red, 6, 11, 44, { knockbackX: 12 })],
  }),
  specialUp: skill('苍·浮升', '上托手掌，将身前对手抛高', 29, {
    hitboxes: [pull(8, 68, 52, { offsetY: -40, height: 66, knockbackX: -1, knockbackY: -10 })],
  }),
  specialDown: skill('苍·定点', '标记地面再向内收束，提前移动或跳开可躲', 32, {
    targetRange: 142, hitboxes: [pull(13, 50, 53, { anchor: 'target', offsetX: 0, offsetY: -16, width: 50, height: 32 })],
  }),
  specialMotion: skill('苍引赫退', '先吸近再弹开，两段术式各自生效', 38, {
    hitboxes: [pull(9, 110, 27, { knockbackX: -13, hitstun: 24 }), hit(20, 74, 55, {
      anchor: 'fighter', knockbackX: 11, knockdown: true, sparkColor: red, impact: 'infinity', sfx: 'repel',
    })],
  }),
  airSpecial: skill('赫·落击', '从空中向脚下弹射，压制近处', 24, {
    projectiles: [shot('red', red, 5, 1.8, 52, { vy: 8, width: 34, knockdown: true, knockbackY: 10 })],
  }),
  super1: skill('苍·最大输出', '两次牵引后突进重击，离开吸引范围可以躲开', 49, {
    aiRange: 150, velocityEvents: [step(24, 8)], hitboxes: [
      pull(10, 150, 39, { hitstun: 24 }), pull(19, 112, 39, { hitstun: 23 }),
      hit(29, 45, 60, { knockbackX: 10, knockdown: true, impact: 'infinity', sparkColor: blue }),
    ],
  }),
  superUp: hollow(false),
  superDown: skill('领域展开·无量空处', '结印后在标记处展开，只有第一段命中才能定身追击', 81, {
    aiRange: 254, groundOnly: true, targetRange: 190, superFreezeFrames: 27, showSkillBanner: false,
    sfxEvents: [{ frame: 3, sfx: 'voidMerge', charge: true }, { frame: DOMAIN_CLOSE, sfx: 'domain' }],
    hitboxes: [DOMAIN_CLOSE, DOMAIN_END].map((frame, i) => hit(frame, 144, i ? 198 : 66, {
      anchor: 'target', requiresHit: i === 1, offsetX: 0, offsetY: -44, width: 144, height: 88, endFrame: frame,
      hitstun: 37, hitstop: i ? 11 : 5, knockbackX: i ? 9 : 0, knockbackY: i ? -8 : 0, knockdown: i === 1,
      impact: 'infinity', sfx: i ? 'repel' : 'attract', sparkColor: i ? violet : blue,
    })),
  }),
});

const sixEyes = (trial: boolean) => form('awakened', trial ? trialPressure(true) : choreography(true), {
  name: '六眼', tip: trial ? '截掌、寸拳，拧腰回旋踢飞' : '瞬步压近，掌拳交替，侧踢击飞', reach: 46, stride: 0.6, power: 29,
  lights: ['截步', '寸拳', '横掌', '穿身拳', '回旋踢'], color: violet, routes: routes(true, trial),
  ...(trial && { impact: 'refraction' }),
}, {
  specialNeutral: skill('苍·双引', '前后两道引力先后拉近，接方向技能', 27, {
    projectiles: trial ? [
      shot('blue', blue, 4, 9, 21, { knockbackX: -5, hitstop: 3, impact: 'refraction', impactSfx: 'palmHit' }),
      shot('blue', blue, 9, 11, 26, { knockbackX: -7, knockbackY: -3, hitstop: 5, impact: 'refraction', impactSfx: 'bodyBlow' }),
    ] : [shot('blue', blue, 5, 8, 21, { knockbackX: -5 }), shot('blue', blue, 11, 10, 29, { knockbackX: -7 })],
  }),
  specialForward: skill('苍·瞬身', '吸近后移至背面续掌，可接挑空', 27, {
    crossOnHitFrame: 9, launcherCancelFrame: 12, cancelEnd: 20,
    hitboxes: [pull(5, 90, 22, { knockbackX: -6 }), hit(12, 48, 32, { knockbackX: 2 })],
  }),
  specialBack: skill('赫·反冲', '移开半步，弹指将敌人击退', 27, {
    velocityEvents: [step(2, -6)], projectiles: [shot('red', red, 5, 12, 48, { width: 32, knockbackX: 13 })],
  }),
  specialUp: skill('苍·天引', '沿竖直方向接连提起对手', 30, {
    hitboxes: [pull(5, 79, 23, { knockbackY: -6, knockbackX: 0 }),
      pull(12, 80, 34, { offsetY: -55, height: 61, knockbackX: 0, knockbackY: -8 })],
  }),
  specialDown: skill('苍·地引', '两次收束于起手时的落点，跳起可避开', 34, {
    targetRange: 180, hitboxes: [7, 17].map((n, i) => pull(n, 66, 27, {
      anchor: 'target', offsetX: 0, offsetY: -15, width: 66, height: 30, knockbackX: i ? -8 : -3,
    })),
  }),
  specialMotion: skill('赫·回收', '先推开，再以苍拉回，最后一掌击倒', 39, {
    hitboxes: [hit(6, 80, 20, { anchor: 'fighter', knockbackX: 6, sparkColor: red, impact: 'infinity', sfx: 'repel' }),
      pull(14, 122, 21, { knockbackX: -12 }), hit(23, 47, 36, { knockbackX: 10, knockdown: true })],
  }),
  airSpecial: skill('苍·坠引', '后移并向斜下方连出两道苍', 24, {
    velocityEvents: [step(2, -3, -1.7)],
    projectiles: [4, 9].map(f => shot('blue', blue, f, 6, 26, { knockbackX: -5, vy: f === 4 ? 5 : 3, height: 23 })),
  }),
  super1: skill('赫·最大输出', '指尖压缩斥力，一次释放将对手震远', 40, {
    aiRange: 415, sfxEvents: [{ frame: 1, sfx: 'voidMerge', charge: true }],
    projectiles: [shot('red', red, 15, 14, 112, { width: 43, height: 42, knockbackX: 15, knockdown: true, hitstop: 9 })],
  }),
  superUp: hollow(true),
  superDown: skill('苍·移身连击', '用苍定住身位，命中后瞬移绕背，反手击飞', 43, {
    aiRange: 168, groundOnly: true, crossOnHitFrame: 14,
    hitboxes: [pull(8, 168, 38), hit(17, 46, 34), hit(24, 53, 53, { knockdown: true, knockbackX: 11, impact: 'infinity' })],
  }),
});

const createSiheng = (trial: boolean) => fighter({
  ...(trial && { trial: { combo: ['light1', 'light2', 'light5'],
    signature: ['light1', 'light2', 'specialNeutral', 'waveRetreat'] } }),
  id: 'siheng', name: '司衡', title: '五条悟', theme: 'infinity',
  archetype: '无下限术式 · 控距', description: '苍拉近，赫弹开，红蓝汇合释放茈。摘下眼罩后可在术式间瞬移追击。',
  maxHp: 965, walkSpeed: 3.1, jumpVelocity: -10.7, doubleJumpVelocity: -9.6,
  dashSpeed: 9.4, dashFrames: 10, hurtboxWidth: 25, hurtboxHeight: 48,
  paletteP1, paletteP2: { ...paletteP1, outfitPrimary: '#546797', outfitShadow: '#253364', outfitSecondary: '#8196cb', accent: '#cdf1ff' },
  burstPalette: { ...paletteP1, outfitPrimary: '#1d2542', outfitSecondary: '#374477', auraPrimary: blue, auraSecondary: '#ceffff' },
}, blindfold(trial), sixEyes(trial), '六眼·摘下眼罩', '短距换位，缩短虚式的合成过程', staging);

export const SIHENG_CONFIG = createSiheng(true);
export const SIHENG = { config: SIHENG_CONFIG, createLegacy: () => createSiheng(false), art, sounds };
