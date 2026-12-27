import type { FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';

const paletteP1: FighterPalette = {
  skin: '#bd8060', skinShadow: '#754235', hair: '#2a214a', hairHighlight: '#836d9c',
  outfitPrimary: '#8a72c9', outfitShadow: '#372966', outfitSecondary: '#242438',
  accent: '#ffcd78', accentGlow: '#fff5da', boot: '#37264c', outline: '#100c20',
  auraPrimary: '#c397ff', auraSecondary: '#ffe7ac',
};
const burstPalette: FighterPalette = {
  ...paletteP1, outfitPrimary: '#c0a4ff', outfitShadow: '#513295', hairHighlight: '#cec2ff',
  outfitSecondary: '#282663', accent: '#ffe184', auraPrimary: '#bc79ff', auraSecondary: '#fff3cd',
};

const violet = paletteP1.auraPrimary;
const amber = paletteP1.accent;
const magnet = form('normal', {
  name: '磁尺', tip: '短尺点打，末段弹开对手', reach: 49, stride: -0.2, startup: 4, power: 31,
  lights: ['探针', '摆锤', '方寸', '偏转', '绝斥'], projectile: 'pole', color: violet, speed: 7.4,
}, {
  specialNeutral: skill('磁针', '发射磁针，命中拉近', 26, {
    projectiles: [shot('pole', violet, 8, 7, 42, { knockbackX: -6 })],
  }),
  specialForward: skill('校准', '靠近后短尺牵引，可接挑空', 27, {
    velocityEvents: [step(3, 6)], launcherCancelFrame: 8, cancelEnd: 20,
    hitboxes: [hit(7, 64, 48, { knockbackX: -4 })],
  }),
  specialBack: skill('退磁', '向后撤步并推开追兵', 28, {
    velocityEvents: [step(2, -7)], projectiles: [shot('pole', amber, 4, 9, 40, { knockbackX: 11 })],
  }),
  specialUp: skill('悬摆', '抛起近处对手', 29, {
    hitboxes: [hit(8, 65, 52, { offsetY: -40, height: 66, knockbackX: 1, knockbackY: -10 })],
  }),
  specialDown: skill('落锚', '在身前留下短时磁场', 31, {
    projectiles: [shot('pole', violet, 10, 0, 53, { offsetX: 56, width: 45, height: 47, lifeFrames: 40, knockbackX: -7 })],
  }),
  specialMotion: skill('反极', '先吸近，再用重击弹开', 38, {
    hitboxes: [hit(9, 99, 27, { knockbackX: -9, hitstun: 24 }), hit(20, 62, 55, { knockbackX: 11, knockdown: true })],
  }),
  airSpecial: skill('垂锤', '近乎垂直落下，压制脚下', 24, {
    projectiles: [shot('pole', amber, 5, 1.8, 52, { vy: 8, width: 34, knockdown: true, knockbackY: 10 })],
  }),
  super1: skill('刻度锁', '多段磁力牵引，最后弹出', 41, {
    aiRange: 145, hitboxes: [hit(9, 139, 39, { knockbackX: -8 }), hit(15, 110, 39, { knockbackX: -8 }),
      hit(22, 88, 60, { knockbackX: 10, knockdown: true })],
  }),
  superUp: skill('天平倾覆', '将目标卷高，随后重压落地', 57, {
    aiRange: 147, hitboxes: [
      hit(10, 138, 78, { knockbackX: -3, knockbackY: -8, height: 67 }),
      hit(20, 134, 74, { offsetY: -79, height: 71, knockbackX: -2 }),
      hit(30, 129, 116, { offsetY: -61, height: 89, knockdown: true, knockbackY: 14 }),
    ],
  }),
  superDown: skill('极点坍缩', '大范围吸近，集中向外爆发', 59, {
    aiRange: 188, groundOnly: true,
    hitboxes: [hit(14, 181, 80, { knockbackX: -12 }), hit(23, 134, 70, { knockbackX: -11 }),
      hit(33, 105, 119, { knockdown: true, knockbackX: 13 })],
  }),
});

const rails = form('awakened', {
  name: '双轨', tip: '浮轨交替敲击，末击推出', reach: 55, stride: 0.45, startup: 3, power: 28,
  lights: ['上轨', '下轨', '追针', '偏航', '交轨'], projectile: 'pole', color: amber, speed: 9.4,
}, {
  specialNeutral: skill('逆向双极', '先拉后推，保持中距离', 27, {
    projectiles: [shot('pole', violet, 5, 8, 21, { knockbackX: -5 }), shot('pole', amber, 12, 9, 29, { knockbackX: 8 })],
  }),
  specialForward: skill('磁轨牵引', '二段吸近，可接上攻', 27, {
    velocityEvents: [step(3, 5)], launcherCancelFrame: 10, cancelEnd: 20,
    hitboxes: [hit(5, 84, 22, { knockbackX: -6 }), hit(10, 62, 32, { knockbackX: -3 })],
  }),
  specialBack: skill('脱轨', '后撤先推再拉，扰乱进攻', 30, {
    velocityEvents: [step(2, -6)],
    projectiles: [shot('pole', amber, 3, 6, 21, { knockbackX: 6 }), shot('pole', violet, 11, 11, 25, { knockbackX: -7 })],
  }),
  specialUp: skill('上行轨', '斜挑后第二道轨迹向上追击', 29, {
    hitboxes: [hit(5, 70, 23, { knockbackY: -6, knockbackX: 0 }), hit(12, 74, 34, { offsetY: -55, height: 61, knockbackY: -7 })],
  }),
  specialDown: skill('地磁门', '近、远两处短暂封路，可跳过', 32, {
    projectiles: [42, 109].map((offsetX, i) => shot('pole', i ? violet : amber, 6 + i * 6, 0, 28, {
      offsetX, offsetY: -14, width: 38, height: 28, lifeFrames: 34, knockbackX: i ? -7 : 8,
    })),
  }),
  specialMotion: skill('极性轮换', '推、拉、推三次逆转身位', 39, {
    hitboxes: [hit(6, 81, 20, { knockbackX: 6 }), hit(14, 122, 21, { knockbackX: -8 }),
      hit(23, 89, 32, { knockbackX: 10, knockdown: true })],
  }),
  airSpecial: skill('引力摆', '空中回退，双弹拉向落点', 24, {
    velocityEvents: [step(2, -3, -1.7)],
    projectiles: [4, 9].map((f) => shot('pole', violet, f, 6, 25, { knockbackX: -5, vy: f === 4 ? 5 : 3 })),
  }),
  super1: skill('贯轨钉', '连续推出三枚排斥弹', 36, {
    projectiles: [5, 10, 15].map((f) => shot('pole', amber, f, 12, 37, { height: 33, knockbackX: f === 15 ? 12 : 4 })),
  }),
  superUp: skill('引力抛升', '先吸住，再沿上轨抛飞', 39, {
    aiRange: 143, hitboxes: [hit(7, 137, 38, { knockbackX: -9 }), hit(14, 103, 80, { height: 70, knockbackY: -11 })],
  }),
  superDown: skill('双轨夹压', '两侧收拢后向外弹开', 44, {
    aiRange: 170, groundOnly: true,
    hitboxes: [hit(8, 162, 32, { knockbackX: -9 }), hit(15, 121, 32, { knockbackX: -8 }),
      hit(23, 82, 60, { knockdown: true, knockbackX: 12 })],
  }),
});

export const SIHENG_CONFIG = fighter({
  id: 'siheng', name: '司衡', title: '磁轨测绘师', theme: 'magnet',
  burstEffect: 'dashRing',
  archetype: '定点牵引 · 双轨推拉', description: '用磁尺控制对手的落点。双轨展开后，吸引和排斥交替生效。',
  maxHp: 965, walkSpeed: 3.1, jumpVelocity: -10.7, doubleJumpVelocity: -9.6,
  dashSpeed: 9.4, dashFrames: 10, hurtboxWidth: 25, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#f3a342', outfitShadow: '#874927', outfitSecondary: '#552539', accent: '#aeffff' },
}, magnet, rails, '双轨', '浮轨展开，吸引和排斥交替');

export const SIHENG = { config: SIHENG_CONFIG, art };
