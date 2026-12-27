import type { FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';

const paletteP1: FighterPalette = {
  skin: '#d4a279', skinShadow: '#845235', hair: '#192d33', hairHighlight: '#568b85',
  outfitPrimary: '#bc8447', outfitShadow: '#56392c', outfitSecondary: '#164a50',
  accent: '#ffd584', accentGlow: '#89fff0', boot: '#19323c', outline: '#0c171e',
  auraPrimary: '#5be7da', auraSecondary: '#feefb5',
};
const burstPalette: FighterPalette = {
  ...paletteP1, outfitPrimary: '#ffdf83', outfitShadow: '#955638', outfitSecondary: '#117b7c',
  accent: '#43c9be', accentGlow: '#fffde9', auraPrimary: '#48f5ec', auraSecondary: '#fcffec',
};

const jade = paletteP1.auraPrimary;
const sun = '#ffe886';

function cannon(frame: number, width: number, y: number, hits: number, damage: number) {
  return shot('beam', y === -12 ? sun : jade, frame, 0, damage, {
    offsetY: y, width, height: y === -12 ? 19 : 26, anchoredToOwner: true, piercing: true,
    hitsRemaining: hits, hitIntervalFrames: 4, lifeFrames: hits * 4 + 1, sfx: 'beamFire',
    knockbackX: 5.8, knockdown: true, knockbackY: -5,
  });
}

const shield = form('normal', {
  name: '棱盾', tip: '稳步肩撞，末击用塔盾推离', reach: 47, stride: -0.8, startup: 5, power: 37,
  lights: ['扣盾', '震胫', '铁肩', '斜推', '撞城'], projectile: 'shard', color: jade, speed: 7.8,
}, {
  specialNeutral: skill('棱光矢', '短蓄后发射高速光矢', 30, {
    projectiles: [shot('shard', jade, 11, 10.8, 56, { width: 30, knockbackX: 4.5 })],
  }),
  specialForward: skill('重门开', '顶住轻击推进，命中可接挑空', 31, {
    velocityEvents: [step(3, 8.6)], superArmor: true, launcherCancelFrame: 9, cancelEnd: 19,
    hitboxes: [hit(7, 48, 56, { endFrame: 13, knockbackX: 3.3 })],
  }),
  specialBack: skill('闭门拒马', '小退后横盾迎击追兵', 28, {
    velocityEvents: [step(1, -4.5)], invulnStart: 2, invulnEnd: 5,
    hitboxes: [hit(7, 55, 45, { knockbackX: 9 })],
  }),
  specialUp: skill('拱顶', '盾面上翻，击飞近身对手', 30, {
    hitboxes: [hit(7, 45, 57, { offsetY: -42, height: 62, knockbackY: -9 })],
  }),
  specialDown: skill('沉壁', '盾尖砸地，掀出短波', 34, {
    projectiles: [shot('groundWave', jade, 10, 5, 59, { offsetY: -10, lifeFrames: 18, knockdown: true })],
  }),
  specialMotion: skill('压阵冲角', '慢起手冲破格挡', 39, {
    velocityEvents: [step(10, 11)], hitboxes: [hit(13, 55, 76, { guardBreak: true, knockbackX: 10, knockdown: true })],
  }),
  airSpecial: skill('返照', '后退发出斜下光矢', 23, {
    velocityEvents: [step(3, -2.5, -2)], projectiles: [shot('shard', jade, 6, 8, 48, { vy: 4 })],
  }),
  super1: skill('棱镜直击', '盾心射出短程光束', 44, {
    projectiles: [cannon(11, 218, -27, 4, 33)],
  }),
  superUp: skill('擎天壁垒', '重盾托起对手，连发光矢追空', 56, {
    aiRange: 98, velocityEvents: [step(4, 7)],
    hitboxes: [hit(9, 74, 98, { height: 62, offsetY: -35, knockbackX: 3, knockbackY: -6 })],
    projectiles: [12, 16, 20].map((frame) => shot('shard', jade, frame, 9, 57, {
      offsetY: -42, vy: -1.9, height: 44, width: 36, knockbackY: -2, knockdown: frame === 20,
    })),
  }),
  superDown: skill('日冕贯城', '长蓄力后贯穿远处，可跳开', 62, {
    groundOnly: true, aiRange: 390, projectiles: [cannon(19, 370, -28, 6, 47)],
    vfxEvents: [{ frame: 2, kind: 'chargeVortex', offsetX: 22, offsetY: -26, color: jade, duration: 17 }],
  }),
});

const turret = form('awakened', {
  name: '光闸', tip: '卸下重盾，近拳更快、攻击更短', reach: 41, stride: 0.7, startup: 3, power: 32,
  lights: ['闪铆', '棱肘', '肋炮', '回膝', '开闸'], projectile: 'shard', color: sun, speed: 11,
}, {
  specialNeutral: skill('双管校射', '上下两路快速直射', 24, {
    projectiles: [shot('shard', jade, 5, 12, 24, { offsetY: -37 }), shot('shard', sun, 8, 12, 27, { offsetY: -13 })],
  }),
  specialForward: skill('抵肩炮', '小盾顶撞，肩炮补射', 25, {
    velocityEvents: [step(2, 8)], hitboxes: [hit(5, 43, 25)], projectiles: [shot('shard', sun, 9, 10, 31)],
  }),
  specialBack: skill('反冲架', '利用炮火后坐力拉开距离', 26, {
    velocityEvents: [step(5, -12)], projectiles: [shot('shard', jade, 5, 8, 48, { width: 35, knockbackX: 6 })],
  }),
  specialUp: skill('仰角连射', '依次抬高炮口拦跳', 27, {
    projectiles: [0, 1, 2].map((i) => shot('shard', sun, 5 + i * 4, 8, 21, { vy: -1 - 2 * i, offsetY: -32 })),
  }),
  specialDown: skill('折光陷阱', '向前架设短时棱镜', 29, {
    projectiles: [shot('shard', jade, 9, 0, 49, { offsetX: 54, height: 41, width: 32, lifeFrames: 43, knockbackY: -6 })],
  }),
  specialMotion: skill('灼孔', '短程多段切割，最后推开', 35, {
    projectiles: [cannon(10, 100, -25, 3, 24)],
  }),
  airSpecial: skill('落光叉', '俯射两道分叉光矢', 22, {
    projectiles: [shot('shard', sun, 4, 9, 26, { vy: 3 }), shot('shard', jade, 5, 5, 28, { vy: 6 })],
  }),
  super1: skill('三段贯流', '三次平射，弹速逐次加快', 36, {
    projectiles: [0, 1, 2].map((i) => shot('shard', i === 1 ? jade : sun, 6 + i * 6, 7 + i * 2, 37, { width: 34 })),
  }),
  superUp: skill('扇面迎空', '肩炮向前上方扇射，近身可多中', 40, {
    aiRange: 173, projectiles: [0, -2, -4, -6].map((vy, i) => shot('shard', i % 2 ? sun : jade, 7 + i * 2, 10, 32, {
      vy, offsetY: -29, height: 22, knockbackX: 2, knockbackY: -1.8,
    })),
  }),
  superDown: skill('贴地扫线', '低位连续照射，跳跃可躲', 41, {
    aiRange: 300, groundOnly: true, projectiles: [cannon(9, 291, -12, 4, 31)],
  }),
});

export const YAOLEI_CONFIG = fighter({
  id: 'yaolei', name: '曜垒', title: '棱镜卫士', theme: 'prism',
  burstEffect: 'dashRing',
  archetype: '塔盾推进 · 肩炮封线', description: '重盾挡在身前逼退对手。开匣后肩炮分路，压制地面和空中。',
  maxHp: 1070, walkSpeed: 2.8, jumpVelocity: -10.4, doubleJumpVelocity: -9,
  dashSpeed: 8.7, dashFrames: 11, hurtboxWidth: 28, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#879ecd', outfitShadow: '#25365e', outfitSecondary: '#322854', accent: '#dfa7ff' },
}, shield, turret, '开匣', '盾瓣展开，肩炮分路射击');

export const YAOLEI = { config: YAOLEI_CONFIG, art };
