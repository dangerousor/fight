import type { FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { choreography, SPACIUM_FRAME, staging, trialChops } from './frames';
import { sounds } from './sounds';

const ray = '#a4eeff';
const wheel = '#fff290';
const paletteP1: FighterPalette = {
  skin: '#e7edf6', skinShadow: '#778da9', hair: '#becde1', hairHighlight: '#fff4bd',
  outfitPrimary: '#d82738', outfitShadow: '#8c132b', outfitSecondary: '#d4dded',
  accent: '#00c4ff', accentGlow: '#ffffca', boot: '#7488a9', outline: '#151832',
  auraPrimary: ray, auraSecondary: '#ffffff',
};

function spacium(frame: number, width: number, height: number, hits: number, damage: number) {
  return shot('beam', ray, frame, 0, damage, {
    width, height, anchoredToOwner: true, piercing: true, hitsRemaining: hits, hitIntervalFrames: 5,
    lifeFrames: hits * 5 + 1, sfx: 'spacium', impact: 'lightBurst', impactSfx: 'specHit',
    knockbackX: 4.7, knockdown: true, knockbackY: -5, hitstop: 4,
  });
}

function breaker(shin: boolean) {
  const last = shin ? 12 : 18;
  return skill(shin ? '折翼压掌' : '镇地重手刀', shin ? '横飞急停，翻掌压落破防' : '沉肩撞入，举臂后重劈破防', shin ? 32 : 37, {
    velocityEvents: [step(1, shin ? 9.2 : 4), step(shin ? 4 : 6, 1), step(last - 3, shin ? 4 : 3), step(last, 0)],
    hitboxes: [
      hit(shin ? 4 : 6, 40, 24, { knockbackX: 1.4, hitstun: 16, blockstun: 4,
        hitstop: 5, impact: 'lightBurst', sfx: 'bodyBlow', sparkColor: ray }),
      hit(last, 48, 77, { guardBreak: true, knockdown: true, hitstop: shin ? 12 : 16,
        knockbackX: shin ? 7.3 : 4.8, knockbackY: shin ? 12 : -7.5,
        impact: 'lightBurst', sfx: 'chopFinish', sparkColor: shin ? '#b6ffff' : '#ffe76c' }),
    ],
  });
}

const classic = (trial: boolean) => form('normal', trial ? trialChops(false) : choreography(false), {
  name: '奥特', tip: trial ? '横手刀、抬膝低踢，举臂踏地劈落' : '横手刀开路，抬膝踩踢、直拳、双掌，跨步沉肩劈落', reach: 47, stride: -0.45, power: 37,
  lights: ['横手刀', '低踢', '直拳', '掌击', '奥特劈斩'], projectile: 'ultraRay', color: ray, speed: 10.2,
  ...(trial && { impact: 'lightBurst' }),
}, {
  ...(trial && { downAttack: breaker(false) }),
  specialNeutral: skill('手里剑光线', '扬手甩出短促光束，出手后可派生', 26, {
    projectiles: [shot('ultraRay', ray, 9, 11, 53, { width: 25, height: 11, knockbackX: 4.6 })],
  }),
  specialForward: skill('奥特冲撞', '弓身沉肩冲入，扛住轻击后可接挑空', 31, {
    velocityEvents: [step(3, 8.6)], superArmor: true, launcherCancelFrame: 9, cancelEnd: 19,
    hitboxes: [hit(7, 48, 56, { endFrame: 13, knockbackX: 3.3 })],
  }),
  specialBack: skill('退步推掌', '小退后双掌推出，挡开追兵', 28, {
    velocityEvents: [step(1, -4.5), step(6, 3)], invulnStart: 2, invulnEnd: 5,
    hitboxes: [hit(7, 49, 45, { knockbackX: 9 })],
  }),
  specialUp: skill('奥特上勾拳', '拳从下往上挑飞对手', 30, {
    velocityEvents: [step(5, 4)], hitboxes: [hit(7, 45, 57, { knockbackY: -9 })],
  }),
  specialDown: skill('奥特扫腿', '伏身扫倒近身对手', 29, {
    velocityEvents: [step(5, 5)], hitboxes: [hit(8, 43, 56, { knockdown: true })],
  }),
  specialMotion: skill('奥特重手刀', '高举手刀，踏步劈开格挡', 39, {
    velocityEvents: [step(10, 11)],     hitboxes: [hit(13, 48, 76, { guardBreak: true, knockbackX: 10, knockdown: true, sfx: 'chopFinish' })],
  }),
  airSpecial: skill('奥特飞踢', '斜向俯冲，脚跟把对手压向地面', 23, {
    velocityEvents: [step(3, 7, 4)], hitboxes: [hit(4, 51, 52, { endFrame: 13, knockdown: true, knockbackY: 12 })],
  }),
  super1: skill('手里剑光线·连射', '交替挥臂，三道白色光矢越打越快', 42, {
    aiRange: 430, projectiles: [7, 15, 21].map((frame, i) => shot('ultraRay', ray, frame, 10 + i * 2, 44, {
      width: 32, height: 16, hitstop: 5, knockdown: i === 2,
    })),
  }),
  superUp: skill('八分光轮', '跃起掷出两轮截空，落地后再投出巨轮', 65, {
    groundOnly: true, aiRange: 435, superFreezeFrames: 24, showSkillBanner: false,
    velocityEvents: [step(6, 0.8, -5), step(23, 0)],
    sfxEvents: [{ frame: 2, sfx: 'ultraRise', charge: true }],
    projectiles: [12, 21, 35].map((frame, i) => shot('ultraSlash', wheel, frame, 11 + i, i === 2 ? 142 : 62, {
      width: i === 2 ? 62 : 42, height: i === 2 ? 41 : 30, vy: [0.6, -0.5, 0][i], hitstun: 28,
      hitstop: i === 2 ? 11 : 5, knockbackX: i === 2 ? 10 : 2, knockdown: i === 2, knockbackY: i === 2 ? -7 : 0,
    })),
  }),
  superDown: skill('斯派修姆光线', '右手竖、左手横，交叉后沿胸高持续照射', 72, {
    groundOnly: true, aiRange: 340, superFreezeFrames: 27, showSkillBanner: false,
    sfxEvents: [{ frame: 2, sfx: 'ultraRise', charge: true }], projectiles: [spacium(SPACIUM_FRAME, 410, 23, 6, 47)],
  }),
});

const shin = (trial: boolean) => form('awakened', trial ? trialChops(true) : choreography(true), {
  name: '飞行', tip: trial ? '长拳、返手刀，横飞贯拳' : '长臂截击，贴近转踢，最后俯身贯拳', reach: 46, stride: 0.7, power: 32,
  lights: ['长拳', '返手刀', '侧踢', '压掌', '飞行冲拳'], projectile: 'ultraSlash', color: ray, speed: 12,
  ...(trial && { impact: 'lightBurst' }),
}, {
  ...(trial && { downAttack: breaker(true) }),
  specialNeutral: skill('八分光轮·速投', '手掌向前平掷，出手后可再变换高度', 24, {
    projectiles: [shot('ultraSlash', wheel, 6, 12, 51, { width: 34, height: 17 })],
  }),
  specialForward: skill('飞行突击', '身体横飞，连续两拳贯出', 28, {
    velocityEvents: [step(2, 13), step(6, 6)], launcherCancelFrame: 10, cancelEnd: 20,
    hitboxes: [hit(5, 49, 25), hit(10, 52, 32)],
  }),
  specialBack: skill('反冲光轮', '倒跃并甩出飞轮，留出着陆空间', 27, {
    velocityEvents: [step(3, -6, -3)], projectiles: [shot('ultraSlash', wheel, 6, 9, 48, { width: 35, vy: 0.6, knockbackX: 6 })],
  }),
  specialUp: skill('升空飞拳', '竖臂腾空，打落跳入的对手', 31, {
    velocityEvents: [step(4, 5, -7)], hitboxes: [hit(5, 50, 58, { knockbackY: -10 })],
  }),
  specialDown: skill('低抛光轮', '压低手臂从贴地位置放出光轮', 29, {
    projectiles: [shot('ultraSlash', wheel, 9, 7, 51, { height: 14, width: 31, knockdown: true })],
  }),
  specialMotion: skill('斯派修姆·短射', '交叉组臂，短距离持续放电', 35, {
    projectiles: [spacium(10, 110, 17, 3, 24)],
  }),
  airSpecial: skill('空中光轮', '腾空后斜向地面连掷两轮', 22, {
    projectiles: [shot('ultraSlash', wheel, 4, 9, 26, { vy: 3 }), shot('ultraSlash', wheel, 8, 6, 28, { vy: 5 })],
  }),
  super1: skill('八分光轮·分裂', '从高到低分出三道旋刃，封住不同高度', 41, {
    aiRange: 295, projectiles: [0, 1, 2].map(i => shot('ultraSlash', wheel, 9 + i * 4, 10 + i, 38, {
      width: 39, height: 21, vy: (i - 1) * 0.35, knockdown: i === 2,
    })),
  }),
  superUp: skill('八分光轮·扇射', '连续抬臂，以扇形光轮截空，近身可多中', 40, {
    aiRange: 160, projectiles: [0, -1.6, -3.2, -4.8].map((vy, i) => shot('ultraSlash', wheel, 6 + i * 3, 10, 32, {
      vy, width: 32, height: 25, knockbackX: 1.5, knockbackY: -2.7,
    })),
  }),
  superDown: skill('斯派修姆·低射', '俯身持续照射对方下盘，跳跃可避开', 43, {
    aiRange: 265, groundOnly: true, projectiles: [spacium(10, 295, 16, 4, 31)],
  }),
});

const createYaolei = (trial: boolean) => fighter({
  ...(trial && { trial: { combo: ['light1', 'light2', 'light5'], signature: ['light1', 'light2', 'downAttack'] } }),
  id: 'yaolei', name: '曜垒', title: '奥特曼', theme: 'ultra',
  archetype: '手刀 · 光轮 · 光线', description: '初代交叉双臂放出光线。爆气切换为新·奥特曼，擅长飞行突击和光轮截空。',
  maxHp: 1070, walkSpeed: 2.8, jumpVelocity: -10.4, doubleJumpVelocity: -9,
  dashSpeed: 8.7, dashFrames: 11, hurtboxWidth: 28, hurtboxHeight: 48,
  paletteP1, paletteP2: { ...paletteP1, outfitPrimary: '#486bed', outfitShadow: '#252d77', accent: '#c1fffb' },
  burstPalette: {
    ...paletteP1, outfitPrimary: '#b80f28', outfitShadow: '#740e28', outfitSecondary: '#aec5d4',
    boot: '#53677f', auraPrimary: '#f8f2bd', auraSecondary: '#d8faff'
  },
}, classic(trial), shin(trial), '新·奥特曼', '游戏内版本切换，改用飞行冲击和多方向光轮', staging);

export const YAOLEI_CONFIG = createYaolei(true);
export const YAOLEI = { config: YAOLEI_CONFIG, createLegacy: () => createYaolei(false), art, sounds };
