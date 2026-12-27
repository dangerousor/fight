import type { FighterPalette, HitboxSpec } from '../../engine/types';
import { choreograph } from './choreography';
import { echoStrike, swiftPalm, twinPalm, unfold } from './kiteFrames';
import { fighter, form, hit, skill, step } from './kit';

const paletteP1: FighterPalette = {
  skin: '#ffdbb0', skinShadow: '#c87560', hair: '#171831', hairHighlight: '#475680',
  outfitPrimary: '#26bd99', outfitShadow: '#124652', outfitSecondary: '#203054',
  accent: '#ff765f', accentGlow: '#fff1c8', boot: '#182540', outline: '#0b1327',
  auraPrimary: '#70edc7', auraSecondary: '#faffcf',
};
const burstPalette: FighterPalette = {
  ...paletteP1, hairHighlight: '#7bcec5', outfitPrimary: '#f3ffc8', outfitShadow: '#14706e',
  outfitSecondary: '#165364', accent: '#57f5b4', accentGlow: '#ffb58b', auraPrimary: '#43ec94',
};

function echo(frame: number, kind: Parameters<typeof echoStrike>[1], damage: number,
  reverse = false, elevation = 0, details: Partial<HitboxSpec> = {}): HitboxSpec {
  return hit(frame, 32, damage, {
    echo: echoStrike(frame, kind, reverse, elevation), knockbackX: 1.8,
    sparkColor: reverse ? '#ff997c' : '#70edc7', ...details,
  });
}

const swift = form('normal', {
  name: '游身', tip: '推掌、反手、侧踢，末段高踢', reach: 36, stride: 0.8, startup: 3, power: 30,
  lights: ['探掌', '翻腕', '侧踢', '截步', '挑灯'], color: paletteP1.accent,
  routes: {
    waveRise: skill('登阶', '分身追上挑空', 25, {
      echoRange: 120, hitboxes: [echo(8, 'rise', 46, false, 0, { knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('扫堂', '分身贴地扫倒', 27, {
      echoRange: 118, hitboxes: [echo(9, 'sweep', 48, false, 0, { knockdown: true })],
    }),
    waveRush: skill('衔步', '本体追掌，命中可接挑空', 29, {
      velocityEvents: [step(1, 13), step(5, 13), step(9, 13), step(14, 1)],
      launcherCancelFrame: 6, cancelEnd: 22, hitboxes: [hit(5, 35, 49, { endFrame: 14, knockbackX: 1.2 })],
    }),
    waveRetreat: skill('脱身', '本体后撤，留分身起脚', 29, {
      velocityEvents: [step(1, -8)], echoRange: 90, hitboxes: [echo(10, 'heel', 46)],
    }),
  },
}, {
  specialNeutral: skill('借影', '分身跑入推掌，可预输入方向派生', 28, {
    echoRange: 134, followFrame: 15, hitboxes: [echo(10, 'push', 42, false, 0, { hitstun: 27 })],
  }),
  specialForward: skill('穿堂步', '冲掌后俯身，让分身越肩补踢', 30, {
    echoRange: 74, velocityEvents: [step(1, 9), step(6, 0), step(8, -5), step(13, 0)],
    launcherCancelFrame: 15, cancelEnd: 24,
    hitboxes: [hit(5, 33, 21, { knockbackX: 1.2 }), echo(15, 'heel', 29, false, 7, { hitstop: 5 })],
  }),
  specialBack: skill('留影', '后撤，分身迎击追兵', 29, {
    echoRange: 62, velocityEvents: [step(2, -8)], hitboxes: [echo(10, 'push', 44, false, 0, { knockbackY: -5 })],
  }),
  specialUp: skill('托云', '立掌上挑，拦截跳入', 25, {
    velocityEvents: [step(3, 5)], hitboxes: [hit(6, 23, 48, { knockbackY: -8, launches: true })],
  }),
  specialDown: skill('低飞', '滑步扫倒', 27, {
    velocityEvents: [step(2, 10)], hitboxes: [hit(6, 35, 53, { knockdown: true })],
  }),
  specialMotion: skill('双叠掌', '分身先牵制，本体踏入破防', 32, {
    echoRange: 79, velocityEvents: [step(10, 11), step(15, 0)],
    hitboxes: [echo(8, 'push', 28), hit(15, 36, 50, { guardBreak: true })],
  }),
  airSpecial: skill('落纸', '向斜下方俯冲打落', 20, {
    velocityEvents: [step(2, 5, 4)], hitboxes: [hit(4, 30, 48, { endFrame: 11, knockdown: true, knockbackY: 9 })],
  }),
  super1: skill('檐下三影', '三道分身依次推掌、侧踢、上挑', 42, {
    echoRange: 150, hitboxes: [
      echo(9, 'push', 43), echo(17, 'heel', 43), echo(25, 'rise', 47, false, 0, { knockbackY: -8, knockdown: true }),
    ],
  }),
  superUp: skill('千纸登云', '本体挑起，分身踏空接力', 52, {
    echoRange: 55, velocityEvents: [step(2, 6), step(6, 0)], hitboxes: [
      hit(6, 29, 74, { knockbackY: -7, knockbackX: 0.5 }), echo(14, 'rise', 60, false, 29, { knockbackX: 0.5, knockbackY: -5 }),
      echo(22, 'heel', 60, false, 49, { knockbackX: 0.5 }), echo(30, 'dive', 78, false, 60, { knockdown: true, knockbackY: 14 }),
    ],
  }),
  superDown: skill('地走阵', '低扫封路，最后一掌破防', 52, {
    groundOnly: true, echoRange: 148, hitboxes: [
      echo(9, 'sweep', 61, false, 0, { knockbackX: 0.7 }), echo(17, 'push', 59, false, 0, { knockbackX: 0.7 }),
      echo(25, 'heel', 61, false, 0, { knockbackX: 0.7 }), echo(33, 'dive', 88, false, 4, { guardBreak: true, knockdown: true }),
    ],
  }),
});

const paired = form('awakened', {
  name: '并翼', tip: '低掌接高踢，最后一掌挑起', reach: 35, stride: 1, startup: 4, power: 29,
  lights: ['反身掌', '拍膝', '高踢', '叠掌', '冲天'], color: burstPalette.accent,
  routes: {
    waveRise: skill('逆挑', '背后分身反挑', 25, {
      echoRange: 128, hitboxes: [echo(8, 'rise', 48, true, 0, { knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('剪步', '背后攻下盘', 27, {
      echoRange: 130, hitboxes: [echo(8, 'sweep', 50, true, 0, { knockdown: true })],
    }),
    waveRush: skill('合流', '迎着回推的对手出掌，可接挑空', 29, {
      launcherCancelFrame: 6, cancelEnd: 22, velocityEvents: [step(1, 14), step(5, 13), step(9, 12), step(14, 1)],
      hitboxes: [hit(5, 36, 50, { endFrame: 14, knockbackX: 1.2 })],
    }),
    waveRetreat: skill('双绊', '退步时两侧分身轮流扫踢', 30, {
      velocityEvents: [step(1, -9)], echoRange: 110, hitboxes: [echo(8, 'sweep', 21), echo(15, 'heel', 24, true)],
    }),
  },
}, {
  specialNeutral: skill('双影交错', '正面冲掌，背后踢回', 29, {
    followFrame: 20, echoRange: 142, hitboxes: [echo(8, 'push', 23), echo(16, 'heel', 26, true)],
  }),
  specialForward: skill('牵鸢入阵', '本体冲掌，分身从背后踢回', 30, {
    echoRange: 80, velocityEvents: [step(1, 10), step(6, 0)], launcherCancelFrame: 14, cancelEnd: 23,
    hitboxes: [hit(5, 36, 26, { knockbackX: 1.6 }), echo(14, 'heel', 29, true, 2, { knockbackX: 3.5, hitstop: 5 })],
  }),
  specialBack: skill('风筝扣', '抽身，两侧分身前后截击', 32, {
    velocityEvents: [step(2, -9)], echoRange: 102, hitboxes: [echo(9, 'push', 18), echo(17, 'push', 21, true)],
  }),
  specialUp: skill('托月', '推掌升空，分身在高处补击', 27, {
    velocityEvents: [step(2, 5)], echoRange: 56,
    hitboxes: [hit(5, 30, 26, { knockbackY: -6 }), echo(13, 'rise', 31, true, 22, { knockbackY: -8 })],
  }),
  specialDown: skill('纸剪', '扫腿后分身从背后压落', 29, {
    velocityEvents: [step(1, 7)], echoRange: 69,
    hitboxes: [hit(5, 36, 21), echo(14, 'dive', 34, true, 4, { knockdown: true })],
  }),
  specialMotion: skill('三面风', '分身左右开弓，本体进步踢飞', 34, {
    echoRange: 79, velocityEvents: [step(12, 9), step(18, 0)],
    hitboxes: [echo(7, 'push', 20), echo(13, 'push', 21, true), hit(19, 35, 33, { knockbackX: 7 })],
  }),
  airSpecial: skill('雨燕', '本体横踢，分身截击落点', 23, {
    velocityEvents: [step(1, 5, -2)], echoRange: 73,
    hitboxes: [hit(4, 32, 26), echo(12, 'dive', 29, true, 5, { knockbackY: 10, knockdown: true })],
  }),
  super1: skill('回巢', '两侧分身夹攻，本体冲掌收尾', 39, {
    echoRange: 128, velocityEvents: [step(15, 14), step(19, 12), step(24, 1)],
    hitboxes: [echo(8, 'push', 30), echo(16, 'heel', 32, true), hit(24, 36, 44, { knockbackX: 7, knockdown: true })],
  }),
  superUp: skill('双鸢交剪', '挑飞后两侧分身空中交剪', 43, {
    echoRange: 59, velocityEvents: [step(2, 6), step(6, 0)], hitboxes: [
      hit(6, 30, 32, { knockbackY: -6.8 }), echo(13, 'rise', 32, true, 25, { knockbackY: -5 }),
      echo(20, 'heel', 31, false, 43), echo(27, 'dive', 36, true, 55, { knockdown: true, knockbackY: 13 }),
    ],
  }),
  superDown: skill('伏地合围', '前后夹攻，再滑步扫倒', 43, {
    echoRange: 128, groundOnly: true, velocityEvents: [step(17, 15), step(21, 14), step(25, 1)],
    hitboxes: [echo(8, 'sweep', 39), echo(16, 'push', 41, true), hit(25, 36, 49, { knockdown: true })],
  }),
});

export const ZHIYUAN_CONFIG = choreograph(fighter({
  id: 'zhiyuan', name: '纸鸢', title: '折影拳师', theme: 'kite',
  archetype: '错步短打 · 分身夹击', description: '冲掌让位，分身越肩补踢。并翼后从对手背后夹攻。',
  maxHp: 950, walkSpeed: 3.5, jumpVelocity: -11.3, doubleJumpVelocity: -10,
  dashSpeed: 10.6, dashFrames: 10, hurtboxWidth: 24, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#e773b5', outfitShadow: '#742c6e', accent: '#c69aff', hairHighlight: '#a86583' },
}, swift, paired, '并翼', '分身从另一侧接应，不占援护'), swiftPalm, twinPalm, unfold, 'echoBurst');
