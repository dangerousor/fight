import type { FighterPalette } from '../../engine/types';
import { fighter, form, hit, shot, skill, step } from './kit';

const paletteP1: FighterPalette = {
  skin: '#ffdbb0', skinShadow: '#cb8167', hair: '#182137', hairHighlight: '#3b556a',
  outfitPrimary: '#28ab83', outfitShadow: '#134945', outfitSecondary: '#294560',
  accent: '#ff947c', accentGlow: '#fff1c8', boot: '#273454', outline: '#0b1522',
  auraPrimary: '#70edc7', auraSecondary: '#faffcf',
};
const burstPalette: FighterPalette = {
  ...paletteP1, hairHighlight: '#6aa59d', outfitPrimary: '#eaffc3', outfitShadow: '#20887d',
  outfitSecondary: '#16715c', accent: '#50efb1', accentGlow: '#ffda9e', auraPrimary: '#43ec94',
};

const mint = paletteP1.auraPrimary;
const coral = '#ff997c';
const spool = form('normal', {
  name: '纸燕', tip: '快掌穿插扫腿，线匣拍飞', reach: 42, stride: 0.6, startup: 3, power: 30,
  lights: ['引丝', '踏梭', '折扇', '拢袖', '掷匣'], projectile: 'bird', color: coral, speed: 7.1,
}, {
  specialNeutral: skill('放纸燕', '放出慢飞纸燕掩护进攻', 24, {
    projectiles: [shot('bird', coral, 7, 4.8, 41, { lifeFrames: 86, hitstun: 27 })],
  }),
  specialForward: skill('引线步', '跟着纸燕前冲打两下', 24, {
    velocityEvents: [step(1, 9), step(6, 4)], launcherCancelFrame: 9, cancelEnd: 20,
    hitboxes: [hit(4, 42, 21), hit(9, 47, 29)],
  }),
  specialBack: skill('断线', '退开，原地留下纸偶', 27, {
    velocityEvents: [step(2, -8)], projectiles: [shot('bird', coral, 2, 0, 44, { lifeFrames: 44, knockbackY: -5 })],
  }),
  specialUp: skill('穿云梭', '斜上发射，命中挑空', 24, {
    projectiles: [shot('bird', mint, 5, 6, 46, { offsetY: -21, vy: -4, knockbackY: -8, launches: true })],
  }),
  specialDown: skill('低飞', '向前贴地滑行并扫倒', 27, {
    velocityEvents: [step(2, 10)], hitboxes: [hit(5, 50, 53, { offsetY: -10, height: 18, knockdown: true })],
  }),
  specialMotion: skill('拆线回收', '纸燕到中距后折返', 32, {
    projectiles: [shot('bird', coral, 9, 6, 34, { returnFrame: 22, lifeFrames: 47 })],
  }),
  airSpecial: skill('落纸', '从空中缓慢落下', 20, {
    projectiles: [shot('bird', mint, 5, 3, 48, { vy: 4.5, height: 24, knockbackY: 7 })],
  }),
  super1: skill('檐下三燕', '召三只纸燕，依次穿过', 42, {
    projectiles: [0, 1, 2].map((i) => shot('bird', coral, 6 + i * 7, 8, 43, { offsetY: -13 - 12 * i })),
  }),
  superUp: skill('千纸登云', '扇掌挑空，纸燕顺势追击', 54, {
    aiRange: 85, velocityEvents: [step(3, 6)], hitboxes: [hit(7, 61, 77, { knockbackY: -6.8, knockbackX: 3 })],
    projectiles: [0, 1, 2, 3].map((i) => shot('bird', i % 2 ? coral : mint, 10 + i * 4, 7, 48, {
      offsetY: -35 - i * 6, width: 29, height: 46, vy: -2.4, knockbackY: -2, knockdown: i === 3,
    })),
  }),
  superDown: skill('伏翎阵', '纸偶先慢行，再由后队追上', 55, {
    groundOnly: true, aiRange: 250,
    projectiles: [0, 1, 2, 3, 4].map((i) => shot('bird', i % 2 ? mint : coral, 8 + 6 * i, 4 + i * 1.2, 54, {
      offsetY: i % 2 ? -32 : -13, height: 24, knockbackX: 2.2, knockdown: i === 4,
    })),
  }),
});

const wings = form('awakened', {
  name: '并翼', tip: '展开折翼，以翅尖连拍', reach: 49, stride: 1, startup: 4, power: 29,
  lights: ['展翼', '掠步', '双羽切', '风眼', '归巢'], projectile: 'bird', color: mint, speed: 9.6,
}, {
  specialNeutral: skill('两翼齐飞', '前翼先出，后翼从背后追上', 25, {
    projectiles: [shot('bird', coral, 5, 5, 23), shot('bird', mint, 9, 10, 26, { offsetX: -14, offsetY: -35 })],
  }),
  specialForward: skill('牵鸢入阵', '本体冲掌后纸偶补击', 26, {
    velocityEvents: [step(2, 11)], hitboxes: [hit(5, 47, 26)], launcherCancelFrame: 9, cancelEnd: 20,
    projectiles: [shot('bird', mint, 8, 10, 26, { offsetX: -9 })],
  }),
  specialBack: skill('风筝扣', '后撤，两只纸偶错时回旋', 30, {
    velocityEvents: [step(2, -9)],
    projectiles: [shot('bird', mint, 3, 5, 16, { returnFrame: 13, lifeFrames: 32 }),
      shot('bird', coral, 9, 7, 17, { returnFrame: 16, lifeFrames: 38 })],
  }),
  specialUp: skill('分岔枝', '平飞与斜飞同时封路', 25, {
    projectiles: [shot('bird', coral, 6, 7, 26), shot('bird', mint, 6, 6, 31, { vy: -4, knockbackY: -7 })],
  }),
  specialDown: skill('纸剪', '高位掠过后低位扫倒', 29, {
    projectiles: [shot('bird', mint, 5, 8, 21, { offsetY: -40 }), shot('bird', coral, 12, 9, 34, { offsetY: -9, knockdown: true })],
  }),
  specialMotion: skill('折返合缝', '前后两只纸偶在中段交汇', 35, {
    projectiles: [shot('bird', mint, 7, 6, 32), shot('bird', coral, 11, -6, 35, { offsetX: 132, lifeFrames: 25 })],
  }),
  airSpecial: skill('雨燕', '两只纸偶以不同角度下扑', 22, {
    velocityEvents: [step(3, -2, -1.5)], projectiles: [
      shot('bird', mint, 4, 6, 26, { vy: 5 }), shot('bird', coral, 8, 8, 26, { vy: 2 }),
    ],
  }),
  super1: skill('彩翎回巢', '两翼一远一近往返', 39, {
    projectiles: [shot('bird', coral, 5, 9, 27, { returnFrame: 17, lifeFrames: 40 }),
      shot('bird', mint, 10, 8, 30, { offsetY: -37, returnFrame: 23, lifeFrames: 52 })],
  }),
  superUp: skill('双鸢交剪', '斜飞交叉，拦截跳跃', 40, {
    aiRange: 176, projectiles: [0, 1].flatMap((i) => [
      shot('bird', mint, 5 + i * 8, 7, 32, { vy: -2, offsetY: -16, height: 27 }),
      shot('bird', coral, 7 + i * 8, -7, 32, { vy: 2, offsetX: 165, offsetY: -61, height: 27, lifeFrames: 27 }),
    ]),
  }),
  superDown: skill('伏地合围', '两路纸偶从两端夹击地面', 43, {
    aiRange: 182, groundOnly: true, projectiles: [0, 1].flatMap((i) => [
      shot('bird', mint, 7 + i * 9, 8, 31, { offsetY: -11, lifeFrames: 26 }),
      shot('bird', coral, 9 + i * 9, -8, 32, { offsetX: 182, offsetY: -22, lifeFrames: 26 }),
    ]),
  }),
});

export const ZHIYUAN_CONFIG = fighter({
  id: 'zhiyuan', name: '纸鸢', title: '折纸偶师', theme: 'kite',
  archetype: '纸燕掩护 · 错时夹攻', description: '跟着纸燕抢近身。展开折翼后，纸偶可以从另一侧包夹。',
  maxHp: 950, walkSpeed: 3.5, jumpVelocity: -11.3, doubleJumpVelocity: -10,
  dashSpeed: 10.6, dashFrames: 10, hurtboxWidth: 24, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#e773b5', outfitShadow: '#742c6e', accent: '#c69aff', hairHighlight: '#a86583' },
}, spool, wings, '并翼', '纸偶前后合击，不占援护');
