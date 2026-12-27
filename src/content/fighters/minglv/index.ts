import type { FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';

const paletteP1: FighterPalette = {
  skin: '#f9bd8d', skinShadow: '#b7574a', hair: '#431c48', hairHighlight: '#ba4871',
  outfitPrimary: '#dd4660', outfitShadow: '#781e48', outfitSecondary: '#4e2953',
  accent: '#f9b949', accentGlow: '#ffeea7', boot: '#442241', outline: '#1b1024',
  auraPrimary: '#ff739c', auraSecondary: '#ffdf87',
};
const burstPalette: FighterPalette = {
  ...paletteP1, hairHighlight: '#ff7798', outfitPrimary: '#ffb447', outfitShadow: '#c53b57',
  outfitSecondary: '#832961', accent: '#ffeb99', accentGlow: '#fffdea', auraPrimary: '#ff6681',
};

const rose = paletteP1.auraPrimary;
const brass = burstPalette.accent;
const steady = form('normal', {
  name: '铜铃', tip: '顺拍进刀，最后一斩送远', reach: 50, stride: 0.1, startup: 4, power: 33,
  lights: ['叩铃', '转足', '切音', '鼓槌', '收拍'], projectile: 'pulse', color: rose, speed: 8,
}, {
  specialNeutral: skill('弦月音', '弧刀送出一道声波', 25, {
    projectiles: [shot('pulse', rose, 8, 8.5, 47, { width: 30, height: 29 })],
  }),
  specialForward: skill('踏板切', '滑步接平斩，可续挑空', 25, {
    velocityEvents: [step(2, 10)], launcherCancelFrame: 7, cancelEnd: 17,
    hitboxes: [hit(6, 55, 51, { knockbackX: 2.8 })],
  }),
  specialBack: skill('回身拨弦', '向后滑步，留下一道横斩', 26, {
    velocityEvents: [step(2, -6)], hitboxes: [hit(6, 64, 52, { knockbackX: 7 })],
  }),
  specialUp: skill('挑弦', '上挑后跟着对手升空', 27, {
    velocityEvents: [step(4, 3, -6)], hitboxes: [hit(5, 50, 57, { height: 54, offsetY: -34, knockbackY: -7 })],
  }),
  specialDown: skill('落拍', '贴地横扫后击倒', 30, {
    hitboxes: [hit(8, 63, 54, { offsetY: -12, height: 22, knockdown: true })],
  }),
  specialMotion: skill('平沙三叠', '等间隔三斩，末击挑起', 34, {
    velocityEvents: [step(3, 5), step(12, 3)],
    hitboxes: [6, 12, 18].map((f) => hit(f, 56, 25, { knockbackY: f === 18 ? -6 : 0 })),
  }),
  airSpecial: skill('飞弦斩', '斜下斩出宽刃', 23, {
    projectiles: [shot('crescent', rose, 5, 7, 49, { vy: 4, height: 30 })],
  }),
  super1: skill('长歌破浪', '宽声浪推进，可命中三次', 39, {
    projectiles: [shot('pulse', rose, 9, 4, 44, { width: 60, height: 42, hitsRemaining: 3, hitIntervalFrames: 4 })],
  }),
  superUp: skill('弦月行空', '连续挑斩，将对手带到空中', 53, {
    aiRange: 102, velocityEvents: [step(3, 8), step(9, 3, -7)],
    hitboxes: [7, 12, 17, 22].map((f) => hit(f, 68, f === 22 ? 108 : 57, {
      height: 61, knockbackX: 3, knockbackY: f === 22 ? -9 : -5, knockdown: f === 22,
    })),
  }),
  superDown: skill('九鼓催阵', '九拍近身连斩，末段击倒', 64, {
    aiRange: 102, velocityEvents: [step(3, 7)],
    hitboxes: Array.from({ length: 9 }, (_, i) => hit(8 + i * 4, 71, i === 8 ? 108 : 28, {
      offsetY: i % 2 ? -31 : -18, knockbackX: i === 8 ? 10 : 0.5, hitstop: i === 8 ? 7 : 1, knockdown: i === 8,
    })),
  }),
});

const echo = form('awakened', {
  name: '回响', tip: '近身抢拍，音叉刃重斩收尾', reach: 46, stride: 1.2, startup: 3, power: 31,
  lights: ['急拍', '跳弦', '拨雨', '错响', '断奏'], projectile: 'pulse', color: brass, speed: 10,
}, {
  specialNeutral: skill('余音', '慢声波后跟一道更快的回响', 27, {
    projectiles: [shot('pulse', brass, 4, 5, 22), shot('pulse', rose, 13, 11, 31, { height: 28 })],
  }),
  specialForward: skill('切分步', '踏步快斩，隔一拍追加长斩', 30, {
    velocityEvents: [step(1, 10), step(11, 3)], launcherCancelFrame: 13, cancelEnd: 22,
    hitboxes: [hit(4, 49, 20), hit(13, 68, 39, { knockbackX: 2 })],
  }),
  specialBack: skill('留声', '退开后回响在原处补刀', 29, {
    velocityEvents: [step(3, -7)], hitboxes: [hit(3, 46, 19), hit(15, 81, 35, { offsetX: 58, width: 45, knockbackX: 7 })],
  }),
  specialUp: skill('跳音', '先拦跳，回声向上追击', 29, {
    hitboxes: [hit(5, 53, 26, { height: 57, knockbackY: -6 })],
    projectiles: [shot('pulse', brass, 12, 6, 33, { offsetY: -43, vy: -3, height: 42 })],
  }),
  specialDown: skill('切音锤', '两次低斩，后段破防', 32, {
    hitboxes: [hit(5, 49, 18, { offsetY: -15 }), hit(17, 64, 42, { offsetY: -16, guardBreak: true, knockdown: true })],
  }),
  specialMotion: skill('连珠乱点', '抢两拍后蓄势重斩', 38, {
    velocityEvents: [step(2, 6)], hitboxes: [hit(4, 51, 16), hit(7, 55, 16), hit(21, 73, 47, { knockbackY: -6 })],
  }),
  airSpecial: skill('空谷', '空中劈斩，回声向下扩散', 23, {
    hitboxes: [hit(3, 48, 24, { offsetY: -14 })],
    projectiles: [shot('pulse', brass, 9, 6, 30, { vy: 4, width: 29, height: 25 })],
  }),
  super1: skill('钟鸣', '第一道声波掩护延迟重音', 42, {
    projectiles: [shot('pulse', brass, 5, 5, 41, { height: 40 }), shot('pulse', rose, 19, 12, 74, { width: 41, height: 42 })],
  }),
  superUp: skill('旋升三拍', '连斩两拍，第三拍拔地而起', 38, {
    aiRange: 96, velocityEvents: [step(2, 7), step(14, 2, -7)],
    hitboxes: [hit(5, 54, 28), hit(8, 56, 29), hit(15, 63, 68, { height: 55, knockbackY: -9 })],
  }),
  superDown: skill('顿步叠斩', '近斩两次，再以回响破防', 44, {
    aiRange: 110, groundOnly: true, velocityEvents: [step(2, 7)],
    hitboxes: [hit(5, 61, 24), hit(9, 67, 24), hit(23, 93, 76, { guardBreak: true, knockdown: true })],
  }),
});

export const MINGLV_CONFIG = fighter({
  id: 'minglv', name: '鸣律', title: '鼓刃舞者', theme: 'chime',
  burstEffect: 'dashRing',
  archetype: '滑步连斩 · 错拍回响', description: '用铜环弧刀稳步进攻。刀背张开后，回响会迟一拍追上。',
  maxHp: 990, walkSpeed: 3.35, jumpVelocity: -11.1, doubleJumpVelocity: -9.5,
  dashSpeed: 10, dashFrames: 10, hurtboxWidth: 25, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#7cd9f1', outfitShadow: '#146580', outfitSecondary: '#1d3351', accent: '#beffca' },
}, steady, echo, '破拍', '刀环张开，回响延时补击');

export const MINGLV = { config: MINGLV_CONFIG, art };
