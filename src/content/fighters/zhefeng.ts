import type { FighterPalette } from '../../engine/types';
import { fighter, form, hit, shot, skill, step } from './kit';

const steel = '#ff9568';
const ember = '#ff4961';
const paletteP1: FighterPalette = {
  skin: '#d8906a', skinShadow: '#8d4332', hair: '#241829', hairHighlight: '#be4534',
  outfitPrimary: '#a04332', outfitShadow: '#421d2a', outfitSecondary: '#24354a',
  accent: '#ffad42', accentGlow: '#ffe5ac', boot: '#282234', outline: '#130e21',
  auraPrimary: steel, auraSecondary: '#fff1b9',
};

const longBlade = form('normal', {
  name: '重刃', tip: '长柄拦截，沉刃横扫收尾', reach: 56, stride: -0.5, startup: 5, power: 36,
  lights: ['探柄', '截膝', '背刃横斩', '扣铰', '铁扇断'], projectile: 'crescent', color: steel, speed: 7,
}, {
  specialNeutral: skill('开刃风', '慢速宽刃，跟在风刃后近身', 29, {
    projectiles: [shot('crescent', steel, 10, 5.6, 53, { width: 25, height: 34 })],
  }),
  specialForward: skill('架桥斩', '伸长刀柄拦截，可接挑空', 28, {
    velocityEvents: [step(4, 5.5)], launcherCancelFrame: 9, cancelEnd: 19,
    hitboxes: [hit(8, 73, 56, { knockbackX: 2 })],
  }),
  specialBack: skill('倒拖锋', '抽身时向前挑起刀尖', 30, {
    velocityEvents: [step(2, -6)],
    hitboxes: [hit(8, 73, 51, { height: 43, knockbackY: -5.5, launches: true })],
  }),
  specialUp: skill('挑梁', '大范围对空，起手抗击', 32, {
    superArmor: true, hitboxes: [hit(9, 60, 61, { offsetY: -46, height: 65, knockbackY: -9 })],
  }),
  specialDown: skill('铆钉落', '斜向下砸，近身破防', 34, {
    hitboxes: [hit(12, 57, 63, { offsetY: -17, guardBreak: true, knockdown: true })],
    vfxEvents: [{ frame: 12, kind: 'groundCrack', offsetX: 34, offsetY: 0, color: steel, duration: 17 }],
  }),
  specialMotion: skill('合铰重铡', '蓄力后远距破防，打空有破绽', 42, {
    velocityEvents: [step(13, 5)], hitboxes: [hit(16, 79, 88, { guardBreak: true, knockdown: true })],
  }),
  airSpecial: skill('落砧', '随刀俯冲，把对手打落', 23, {
    animation: 'advance', velocityEvents: [step(2, 5, 5)],
    hitboxes: [hit(3, 60, 58, { endFrame: 14, offsetY: -8, height: 49, knockdown: true, knockbackY: 12 })],
  }),
  super1: skill('劈岭', '推出两道宽刃', 40, {
    projectiles: [9, 17].map((f) => shot('crescent', steel, f, 10, 69, { height: 51, width: 27, knockdown: f === 17 })),
  }),
  superUp: skill('锻天三折', '上挑卷近，第二刀将对手斩落', 51, {
    aiRange: 114, velocityEvents: [step(3, 8), step(12, 4)],
    hitboxes: [
      hit(8, 84, 78, { height: 50, launches: true, knockbackY: -5 }),
      hit(16, 86, 76, { offsetY: -45, height: 65, knockbackX: -1 }),
      hit(24, 94, 120, { offsetY: -40, height: 75, knockdown: true, knockbackY: 15 }),
    ],
  }),
  superDown: skill('千钧断桥', '重劈破防，再沿地面震开', 61, {
    aiRange: 143, groundOnly: true, superArmor: true,
    hitboxes: [
      hit(17, 87, 130, { guardBreak: true, hitstun: 32, knockbackX: 3 }),
      hit(28, 134, 144, { offsetY: -18, height: 46, knockdown: true, knockbackX: 10 }),
    ],
    vfxEvents: [{ frame: 28, kind: 'groundCrack', offsetX: 64, offsetY: 0, color: steel, duration: 20, scale: 2 }],
  }),
});

const hooks = form('awakened', {
  name: '赤钩', tip: '双手交替，贴身回钩收尾', reach: 41, stride: 1.6, startup: 3, power: 30,
  lights: ['探钩', '绊足', '回锋', '折腕', '绞轮'], projectile: 'crescent', color: ember, speed: 10.5,
}, {
  specialNeutral: skill('钩月双飞', '高低两把短钩先后飞出', 23, {
    projectiles: [shot('crescent', ember, 4, 9, 25, { offsetY: -36 }), shot('crescent', ember, 8, 10, 26, { offsetY: -14 })],
  }),
  specialForward: skill('牵锋', '突进钩回，接挑空或必杀', 24, {
    velocityEvents: [step(1, 12), step(6, 1)], launcherCancelFrame: 9, cancelEnd: 19,
    hitboxes: [hit(4, 46, 20, { knockbackX: -3 }), hit(9, 50, 33, { knockbackX: -4 })],
  }),
  specialBack: skill('反手索', '后撤钩中追兵再拉近', 26, {
    velocityEvents: [step(2, -7)], hitboxes: [hit(6, 80, 49, { knockbackX: -8 })],
  }),
  specialUp: skill('飞锚', '起跳用双钩迎击', 25, {
    velocityEvents: [step(3, 3, -7)],
    hitboxes: [hit(4, 41, 28, { knockbackY: -6 }), hit(8, 48, 31, { height: 45, knockbackY: -7 })],
  }),
  specialDown: skill('绞足', '贴地两扫，第二下击倒', 27, {
    hitboxes: [hit(4, 42, 21, { offsetY: -12 }), hit(9, 51, 35, { offsetY: -13, knockdown: true })],
  }),
  specialMotion: skill('穿梭裂', '命中绕后，拉回再斩', 30, {
    velocityEvents: [step(1, 9)], crossOnHitFrame: 10,
    hitboxes: [hit(6, 43, 22), hit(12, 48, 22, { knockbackX: -3 }), hit(17, 48, 33, { knockbackY: -5 })],
  }),
  airSpecial: skill('游隼剪', '空中平移交错斩击', 20, {
    velocityEvents: [step(2, 8, -1), step(8, 2)], hitboxes: [
      hit(3, 44, 23, { height: 50 }), hit(8, 48, 32, { height: 50, knockbackY: 5 }),
    ],
  }),
  super1: skill('串刃轮', '三道钩刃拉向自己', 32, {
    projectiles: [4, 9, 14].map((f) => shot('crescent', ember, f, 11, 34, { height: 29, knockbackX: -5 })),
  }),
  superUp: skill('双钩上挑', '反钩拉近再高抛', 35, {
    aiRange: 98, velocityEvents: [step(3, 7)],
    hitboxes: [hit(5, 73, 43, { knockbackX: -7 }), hit(14, 55, 80, { height: 56, knockbackY: -11, launches: true })],
  }),
  superDown: skill('穿身回割', '第一刀命中后换侧收割', 37, {
    aiRange: 98, velocityEvents: [step(2, 12)], crossOnHitFrame: 10,
    hitboxes: [hit(5, 49, 41), hit(14, 62, 82, { knockdown: true, knockbackX: 8 })],
  }),
});

export const ZHEFENG_CONFIG = fighter({
  id: 'zhefeng', name: '折锋', title: '折刃锻师', theme: 'blade',
  archetype: '长刃拦截 · 拆刃突袭', description: '长柄守住中距离；卸锁后改用双钩贴身换边。',
  maxHp: 1010, walkSpeed: 3.05, jumpVelocity: -10.6, doubleJumpVelocity: -9.3,
  dashSpeed: 9.6, dashFrames: 11, hurtboxWidth: 26, hurtboxHeight: 48,
  paletteP1,
  paletteP2: { ...paletteP1, outfitPrimary: '#448eb2', outfitShadow: '#143a65', hairHighlight: '#77cada', accent: '#8aebdf' },
  burstPalette: { ...paletteP1, outfitPrimary: '#e04d38', hairHighlight: '#ffac54', accent: '#fff4bd',
    outfitSecondary: '#641c32', auraPrimary: ember, auraSecondary: '#ffe6aa' },
}, longBlade, hooks, '卸锁', '长柄拆成双钩，突进钩回');
