import type { FighterPalette, HitboxSpec } from '../../../engine/types';
import { fighter, form, hit, skill, step } from '../kit';
import { art } from './art';
import { choreography, DRAGON_CUTS, FALL_CUT, staging, trialCurrent } from './frames';
import { sounds } from './sounds';

const water = '#4acbff', fire = '#ff6828';
const paletteP1: FighterPalette = {
  skin: '#ffd4b0', skinShadow: '#c97863', hair: '#681d32', hairHighlight: '#b13c4a',
  outfitPrimary: '#30cf96', outfitShadow: '#137368', outfitSecondary: '#402433',
  accent: '#80404d', accentGlow: '#fffce2', boot: '#351e25', outline: '#0d1019',
  auraPrimary: water, auraSecondary: '#e6fdff',
};

function cut(frame: number, damage: number, details: Partial<HitboxSpec> = {}) {
  return hit(frame, 55, damage, { impact: 'tide', sparkColor: water, ...details });
}

function flame(frame: number, damage: number, details: Partial<HitboxSpec> = {}) {
  return hit(frame, 55, damage, { impact: 'ember', sparkColor: fire, ...details });
}

const stream = (trial: boolean) => form('normal', trial ? trialCurrent(false) : choreography(false), {
  name: '水呼', tip: trial ? '贴地扫过后借势卷起，转身劈落' : '压低滑步，短切顺势扫膝，返撩接平刺后转身斩落', reach: 51, stride: 0.1, power: 33,
  ...(trial && { impact: 'tide' }),
  lights: ['起刀', '低切', '返撩', '突刺', '斩落'], color: water,
  routes: {
    waveRise: skill('流流舞·翻浪', '逆手上挑，衔接空中追打', 24, {
      velocityEvents: [step(2, 6)], hitboxes: [cut(5, 48, { knockbackY: -8 })],
    }),
    waveSkim: skill('流流舞·平流', '压低刀锋，贴地横扫', 26, {
      velocityEvents: [step(2, 5)], hitboxes: [cut(6, 51, { knockdown: true })],
    }),
    waveRush: trial ? skill('逐浪·回潮', '滑步卷刃，借前刀余势将对手斜送上空', 28, {
      velocityEvents: [step(1, 8), step(4, 11), step(7, 7), step(9, 1)],
      hitboxes: [cut(8, 76, { launches: true, knockbackY: -8.5, knockbackX: 5.2, hitstop: 11, sfx: 'bladeCrest' })],
    }) : skill('流流舞·逐浪', '随前一刀滑入，突刺命中后可接挑空', 27, {
      velocityEvents: [step(1, 14), step(5, 12), step(10, 7)], launcherCancelFrame: 6, cancelEnd: 20,
      hitboxes: [cut(5, 52, { endFrame: 13, knockbackX: 1.4 })],
    }),
    waveRetreat: skill('流流舞·回流', '回切后抽身拉开', 27, {
      velocityEvents: [step(5, -8)], hitboxes: [cut(4, 46, { knockbackX: 6 })],
    }),
  },
}, {
  specialNeutral: skill('水之呼吸·流流舞', '两步连斩，再按方向技能改变刀路', 28, {
    followFrame: 14, aiRange: 125, velocityEvents: [step(2, 8), step(9, 9)],
    hitboxes: [cut(7, 23), cut(14, 28, { knockbackX: 1.5 })],
  }),
  specialForward: skill('壹之型·水面斩', '滑步双手平斩，命中接挑空', 26, {
    velocityEvents: [step(2, 10)], launcherCancelFrame: 8, cancelEnd: 18, hitboxes: [cut(7, 54, { knockbackX: 2 })],
  }),
  specialBack: skill('退步回斩', '收刀后撤，抹过身前', 26, {
    velocityEvents: [step(2, -5)], hitboxes: [cut(6, 52, { knockbackX: 7 })],
  }),
  specialUp: skill('逆卷', '刀由下向上挑起，随身腾空', 27, {
    velocityEvents: [step(4, 3, -6)], hitboxes: [cut(5, 57, { knockbackY: -7 })],
  }),
  specialDown: skill('陆之型·扭转漩涡', '半蹲旋腰，横扫下盘', 30, {
    hitboxes: [cut(8, 54, { knockdown: true })],
  }),
  specialMotion: skill('肆之型·打击之潮', '顺步三斩，最后一刀挑起', 34, {
    velocityEvents: [step(3, 5), step(12, 3)],
    hitboxes: [6, 12, 18].map(n => cut(n, 25, { knockbackY: n === 18 ? -6 : 0 })),
  }),
  airSpecial: skill('水之呼吸·落瀑', '刀尖随人斜冲向下', 24, {
    velocityEvents: [step(3, 6, 4)], hitboxes: [cut(4, 54, { endFrame: 14, knockdown: true, knockbackY: 12 })],
  }),
  super1: skill('贰之型·水车', '前翻，先挑斩再以纵向水轮压落', 44, {
    aiRange: 88, velocityEvents: [step(2, 8), step(6, 3.2, -4), step(12, 2.5, 4), step(20, 0)],
    hitboxes: [cut(6, 52, { knockbackX: 2.4, knockbackY: -4 }), cut(16, 84, { knockdown: true, knockbackY: 12 })],
  }),
  superUp: skill('捌之型·泷壶', '跃向标记，俯冲斩落后刀锋压地，落点不会跟随', 65, {
    groundOnly: true, aiRange: 255, targetRange: 255, approachGap: 28, superFreezeFrames: 24, showSkillBanner: false,
    velocityEvents: [step(8, 9.2, -9.4), step(30, 9, 9), step(36, 0)],
    sfxEvents: [{ frame: 1, sfx: 'breath', charge: true }, { frame: 8, sfx: 'jump' }],
    hitboxes: [cut(FALL_CUT, 78, { knockbackX: 0, hitstop: 6 }),
      cut(FALL_CUT + 5, 191, { knockbackX: 8, knockdown: true, hitstop: 12 })],
  }),
  superDown: skill('拾之型·生生流转', '沿起手方向旋步连斩，水龙随刀势收拢，最后一刀击飞', 76, {
    aiRange: 258, groundOnly: true, targetRange: 258, approachGap: 30, superFreezeFrames: 28, showSkillBanner: false,
    velocityEvents: [step(4, 21), step(8, 19), step(12, 19), step(16, 19), step(21, 0)],
    sfxEvents: [{ frame: 1, sfx: 'breath', charge: true }],
    hitboxes: DRAGON_CUTS.map((n, i) => cut(n, i === 4 ? 121 : 44, {
      hitstop: [3, 3, 4, 5, 12][i], hitstun: 26, knockbackX: i === 4 ? 11 : 0.6, knockbackY: i === 4 ? -8 : 0, knockdown: i === 4,
    })),
  }),
});

const kagura = (trial: boolean) => form('awakened', trial ? trialCurrent(true) : choreography(true), {
  name: '神乐', tip: trial ? '回锋挑起刀尖，转身斜切，反拧重劈' : '蹬步快切，转腰回锋，斜切上撩后反拧重劈', reach: 50, stride: 1.1, power: 31,
  ...(trial && { impact: 'ember' }),
  lights: ['踏火', '回锋', '斜切', '撩刀', '断火'], color: fire,
  routes: {
    waveRise: skill('红镜·挑灯', '长弧上斩，击向空中', 23, {
      velocityEvents: [step(2, 5)], hitboxes: [flame(5, 49, { knockbackY: -8.5 })],
    }),
    waveSkim: skill('红镜·伏地', '翻腕下切，击倒近处对手', 26, {
      hitboxes: [flame(5, 48, { knockdown: true })],
    }),
    waveRush: trial ? skill('红镜·断焰', '反向拧腰，整道火弧压下，一刀击倒', 27, {
      velocityEvents: [step(1, 12), step(4, 9), step(6, 2)],
      hitboxes: [flame(6, 76, { knockdown: true, knockbackX: 9, knockbackY: -5, hitstop: 14, sfx: 'searCut' })],
    }) : skill('红镜·蹬步', '借势冲刺，长斩后可挑空', 27, {
      velocityEvents: [step(1, 14), step(5, 13), step(10, 8)], launcherCancelFrame: 6, cancelEnd: 21,
      hitboxes: [flame(5, 52, { endFrame: 14, knockbackX: 1.7 })],
    }),
    waveRetreat: skill('红镜·退刃', '倒步反手切开追击', 26, {
      velocityEvents: [step(3, -6)], hitboxes: [flame(4, 49, { knockbackX: 7 })],
    }),
  },
}, {
  specialNeutral: skill('火之神神乐·烈日红镜', '左右两刀交错，第二刀后可继续派生', 26, {
    followFrame: 10, aiRange: 96, velocityEvents: [step(1, 6), step(7, 4)], hitboxes: [flame(4, 21), flame(10, 31)],
  }),
  specialForward: skill('圆舞', '沉脚拧腰，画过整道火弧后回斩，可挑空', 30, {
    velocityEvents: [step(1, 10), step(8, 5)], launcherCancelFrame: 12, cancelEnd: 22,
    hitboxes: [flame(11, 64, { knockbackX: 2, hitstop: 7 })],
  }),
  specialBack: skill('幻日虹·返斩', '侧身虚晃后撤，只有回刀可以命中', 29, {
    vfxEvents: [2, 5, 8].map(frame => ({ frame, kind: 'dashAfterimage', duration: 11 })),
    invulnStart: 2, invulnEnd: 8, velocityEvents: [step(2, -8), step(9, 7)], hitboxes: [flame(12, 51, { knockbackX: 7 })],
  }),
  specialUp: skill('斜阳转身', '回身翻起，斜斩截空', 29, {
    velocityEvents: [step(5, 3, -6)], hitboxes: [flame(6, 57, { knockbackY: -8 })],
  }),
  specialDown: skill('灼骨炎阳', '低切后举刀，迟一拍劈开格挡', 35, {
    hitboxes: [flame(5, 18), flame(17, 42, { guardBreak: true, knockdown: true })],
  }),
  specialMotion: skill('日晕之龙·头舞', '前两刀快，旋身后重斩挑起', 38, {
    velocityEvents: [step(2, 6), step(15, 6)], hitboxes: [flame(4, 16), flame(8, 16), flame(21, 47, { knockbackY: -6 })],
  }),
  airSpecial: skill('火之神神乐·落日', '空中转腕，翻身落刀', 23, {
    velocityEvents: [step(4, 6, 4)], hitboxes: [flame(5, 57, { endFrame: 15, knockbackY: 13, knockdown: true })],
  }),
  super1: skill('碧罗之天', '转身一周，以大圆斩截住身前对手', 43, {
    aiRange: 116, superTheme: 'flame', velocityEvents: [step(4, 9), step(9, 7)],
    hitboxes: [flame(10, 43, { knockbackX: 1.5 }), flame(19, 74, { knockdown: true, hitstop: 9 })],
  }),
  superUp: skill('火车', '上挑命中后越过对手，从背后挥刀砸下', 44, {
    aiRange: 100, superTheme: 'flame', crossOnHitFrame: 13, velocityEvents: [step(2, 8), step(6, 2, -6.9), step(16, 0, 6)],
    hitboxes: [flame(6, 42, { knockbackY: -6 }), flame(17, 80, { knockdown: true, knockbackY: 12 })],
  }),
  superDown: skill('圆舞一闪', '蹬地疾冲，一刀定胜负，打空收招长', 46, {
    aiRange: 224, superTheme: 'flame', groundOnly: true, targetRange: 224, approachGap: 29,
    velocityEvents: [step(10, 26), step(14, 26), step(18, 24), step(21, 0)],
    sfxEvents: [{ frame: 1, sfx: 'breath', charge: true }, { frame: 10, sfx: 'dash' }],
    hitboxes: [flame(20, 119, { knockdown: true, knockbackX: 11, hitstop: 11 })],
  }),
});

const createMinglv = (trial: boolean) => fighter({
  ...(trial && { trial: { combo: ['light1', 'light2', 'light3', 'light5'],
    signature: ['light1', 'light2', 'specialNeutral', 'waveRush'] } }),
  id: 'minglv', name: '鸣律', title: '灶门炭治郎', theme: 'water',
  archetype: '水之呼吸 · 火之神神乐', description: '日轮刀顺步连斩，蓄势跃起后落刀。换用火之神神乐后沉腰回身、疾冲一闪。',
  maxHp: 990, walkSpeed: 3.35, jumpVelocity: -11.1, doubleJumpVelocity: -9.5,
  dashSpeed: 10, dashFrames: 10, hurtboxWidth: 25, hurtboxHeight: 48,
  paletteP1, paletteP2: { ...paletteP1, outfitPrimary: '#52bafa', outfitShadow: '#274c9a', accent: '#9275d3' },
  burstPalette: { ...paletteP1, hairHighlight: '#df5239', auraPrimary: fire, auraSecondary: '#fff670' },
}, stream(trial), kagura(trial), '火之神神乐', '改用日轮刀的旋身斩与爆发步法', staging);

export const MINGLV_CONFIG = createMinglv(true);
export const MINGLV = { config: MINGLV_CONFIG, createLegacy: () => createMinglv(false), art, sounds };
