import { BLINK_FRAME, CORE_IMPACT, CORE_RELEASE } from '../../../engine/finishers';
import { WORLD_WIDTH, type FighterPalette } from '../../../engine/types';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { choreography, staging, trialFists } from './frames';
import { sounds } from './sounds';

const blue = '#56dcff';
const gold = '#ffd84a';
const paletteP1: FighterPalette = {
  skin: '#ffd1a2', skinShadow: '#c77950', hair: '#191a24', hairHighlight: '#45445a',
  outfitPrimary: '#ff8a07', outfitShadow: '#c34008', outfitSecondary: '#2156a2',
  accent: '#ffc435', accentGlow: '#ffffdb', boot: '#122c5c', outline: '#110e1b',
  auraPrimary: blue, auraSecondary: '#e6fcff',
};

function wave(frame: number, full: boolean) {
  return shot('beam', blue, frame, 0, full ? 39 : 28, {
    width: full ? 385 : 310, height: full ? 38 : 30, lifeFrames: full ? 23 : 28,
    hitsRemaining: full ? 3 : 5, hitIntervalFrames: full ? 7 : 5, chipDamage: 5,
    anchoredToOwner: true, piercing: true, hitstop: full ? 5 : 3, knockdown: true,
    knockbackX: 7.2, knockbackY: -5.4, sfx: 'kiSurge', impact: 'kiBurst', impactSfx: 'hitSuper',
  });
}

function pursuit(golden: boolean) {
  const sparkColor = golden ? gold : blue;
  const lift = golden ? 7 : 10;
  return {
    upAttack: skill(golden ? '折步飞膝' : '沉身升龙拳', golden ? '贴地冲入，腹击后以膝顶起' : '沉身打腹，再蹬地出升拳；挑中可跳追', 26, {
      invulnStart: 2, invulnEnd: 5, cancelStart: lift, cancelEnd: 20,
      velocityEvents: [step(1, golden ? 8 : 5.5), step(4, 1), step(lift - 1, 3, -8)],
      hitboxes: [
        hit(golden ? 3 : 4, 37, 19, { knockbackX: 1, hitstop: 4, sfx: 'bodyBlow', impact: 'kiBurst', sparkColor }),
        hit(lift, 40, 42, { knockbackX: golden ? 4 : 3, knockbackY: -9, launches: true, hitstun: 28,
          hitstop: golden ? 7 : 9, sfx: 'risingBlow', impact: 'kiBurst', sparkColor }),
      ],
    }),
    airAttack: skill(golden ? '截空拳' : '横空摆腿', '空中截住，可接下攻', 19, {
      cancelEnd: 15, hitboxes: [hit(golden ? 3 : 4, 40, 33, {
        hitstop: 5, impact: 'kiBurst', sparkColor, knockbackX: 2.8, knockbackY: -2,
      })],
    }),
    airSpike: skill(golden ? '金焰折坠' : '破空落踵', '抬腿蓄势，脚跟下压，命中后砸向地面', 23, {
      velocityEvents: [step(1, 1.8, -1.2), step(golden ? 4 : 6, 3.6, 5.3)],
      hitboxes: [hit(golden ? 4 : 6, 45, 70, { knockbackY: 14, knockbackX: golden ? 7.5 : 3, knockdown: true,
        hitstop: 12, sfx: 'heelDrop', impact: 'kiBurst', sparkColor })],
    }),
  };
}

const base = (trial: boolean) => form('normal', trial ? trialFists(false) : choreography(false), {
  name: '龟仙流', tip: trial ? '探拳、回身踢、冲拳接回旋重踢' : '探拳接快踢，落脚冲拳、沉腰勾拳，再转髋向斜上方踢飞', reach: 42, stride: 0, power: 34,
  lights: ['探拳', '回身踢', '冲拳', '肋下勾拳', '回旋重踢'], projectile: 'orb', color: trial ? blue : gold, speed: 7.4,
  ...(trial && { impact: 'kiBurst' }),
}, {
  ...(trial && pursuit(false)),
  specialNeutral: skill('气功弹', '单手快发，出手后可选方向追击', 24, {
    projectiles: [shot('orb', gold, 10, 7.4, 54, { lifeFrames: 68, hitstop: 5, knockbackX: 4.6, knockbackY: -2.2 })],
  }),
  specialForward: skill('踏步突拳', '沉肩抢进，命中可接挑空', 24, {
    velocityEvents: [step(2, 9), step(6, 3)], launcherCancelFrame: 5, cancelEnd: 18,
    hitboxes: [hit(5, 40, 48, { knockbackX: 2.8, hitstop: 5, sfx: 'bodyBlow' })],
  }),
  specialBack: skill('残像拳·扫腿', '虚晃退步，再压低重心扫倒追兵', 29, {
    velocityEvents: [step(1, -6.6), step(8, 5.8)], invulnStart: 2, invulnEnd: 5,
    vfxEvents: [{ frame: 1, kind: 'dashAfterimage', duration: 11 }, { frame: 4, kind: 'dashAfterimage', duration: 8 }],
    hitboxes: [hit(10, 52, 64, { knockdown: true, knockbackY: -5.5 })],
  }),
  specialUp: skill('旋身冲拳', '抗住轻击，冲入后再挑起', 28, {
    velocityEvents: [step(4, 8.6, -1.6), step(14, 3.4)], superArmor: true,
    hitboxes: [hit(6, 45, 34, { knockbackX: 3 }), hit(12, 43, 48, { knockbackY: -8 })],
  }),
  specialDown: skill('气合震退', '双臂张开，震开身前的对手', 26, {
    hitboxes: [hit(7, 62, 66, { anchor: 'fighter', knockbackX: 8.2, knockbackY: -5, impact: 'kiBurst' })],
    sfxEvents: [{ frame: 6, sfx: 'kiBlast' }],
  }),
  specialMotion: skill('龟仙流·双掌击', '沉腰蓄气，贴身推掌破防', 37, {
    velocityEvents: [step(10, 7.5)], sfxEvents: [{ frame: 2, sfx: 'kiFocus', charge: true }],
    hitboxes: [hit(12, 46, 92, { guardBreak: true, knockdown: true, knockbackX: 9, impact: 'kiBurst' })],
  }),
  airSpecial: skill('空中气功弹', '向斜下方发射，借反作用力后移', 20, {
    velocityEvents: [step(4, -1.8, -3)], projectiles: [shot('orb', gold, 7, 8, 48, { vy: 4, height: 21 })],
  }),
  super1: skill('龟派气功', '双掌收至腰侧蓄气，向前推出连续光束', 56, {
    aiRange: 260, superFreezeFrames: 16, invulnEnd: 12,
    sfxEvents: [{ frame: 2, sfx: 'kiFocus', charge: true }], projectiles: [wave(15, false)],
  }),
  superUp: skill('瞬间移动龟派气功', '先蓄力，闪到对手原站位背后近距离发射', 49, {
    ultimate: 'blinkBlast', aiRange: WORLD_WIDTH, superFreezeFrames: 22, showSkillBanner: false,
    invulnStart: 8, invulnEnd: BLINK_FRAME + 2,
    sfxEvents: [{ frame: 1, sfx: 'kiFocus', charge: true }, { frame: BLINK_FRAME, sfx: 'dash' }, { frame: 16, sfx: 'kiSurge' }],
    hitboxes: [16, 20, 24, 28].map((frame, i) => hit(frame, 125, i === 3 ? 118 : 43, {
      anchor: 'fighter', endFrame: frame + 2, offsetX: 74, offsetY: -29, width: 104, height: 42,
      chipDamage: 6, hitstun: 23, blockstun: 12, knockbackX: i === 3 ? 11 : 3.3,
      knockbackY: i === 3 ? -7 : 0, hitstop: i === 3 ? 9 : 3, knockdown: i === 3,
      sfx: 'hitSuper', sparkColor: blue, impact: 'kiBurst',
    })),
  }),
  superDown: skill('元气弹', '双手高举聚气，向起手时的标记投下巨弹', 79, {
    ultimate: 'skyCore', groundOnly: true, aiRange: WORLD_WIDTH, superFreezeFrames: 22, showSkillBanner: false,
    invulnEnd: 9, sfxEvents: [{ frame: 2, sfx: 'kiFocus', charge: true }, { frame: CORE_RELEASE, sfx: 'kiBlast' },
      { frame: CORE_IMPACT, sfx: 'spiritBurst' }],
    hitboxes: [
      hit(CORE_RELEASE, 56, 54, {
        anchor: 'skyCore', endFrame: CORE_IMPACT - 1, offsetX: 0, offsetY: 0,
        width: 56, height: 56, knockbackX: 0.8, hitstop: 3, impact: 'kiBurst'
      }),
      hit(CORE_IMPACT, 104, 84, {
        anchor: 'skyCore', offsetX: 0, offsetY: 0,
        width: 104, height: 90, knockbackX: 0, hitstop: 5, impact: 'kiBurst'
      }),
      hit(CORE_IMPACT + 7, 144, 142, {
        anchor: 'skyCore', offsetX: 0, offsetY: -13, width: 144, height: 108,
        knockbackX: 9, knockbackY: -10, knockdown: true, hitstop: 10, sfx: 'hitSuper', impact: 'kiBurst'
      }),
    ],
  }),
});

const saiyan = (trial: boolean) => form('awakened', trial ? trialFists(true) : choreography(true), {
  name: '超赛', tip: trial ? '疾冲打腹，侧踢后蹬地冲天' : '低身抢攻，交替追拳，蹬地上击', reach: 46, stride: 1.1, power: 32,
  lights: ['截拳', '腹击', '飞身侧踢', '反手拳', '冲天拳'], projectile: 'orb', color: gold, speed: 9.2,
  ...(trial && { impact: 'kiBurst' }),
}, {
  ...(trial && pursuit(true)),
  specialNeutral: skill('连续气功弹', '两手交替，后一弹更快', 25, {
    projectiles: [shot('orb', gold, 5, 6, 26), shot('orb', gold, 11, 9.5, 30)],
  }),
  specialForward: skill('爆发连击', '突进出拳，再推掌，可接挑空', 26, {
    velocityEvents: [step(1, 12), step(5, 4)], launcherCancelFrame: 10, cancelEnd: 19,
    hitboxes: [hit(4, 45, 24), hit(10, 58, 37, { knockbackX: 2.2, impact: 'kiBurst' })],
  }),
  specialBack: skill('残像拳·反击', '后撤留下残像，向追来的对手发射气弹', 28, {
    vfxEvents: [{ frame: 2, kind: 'dashAfterimage', duration: 12 }],
    velocityEvents: [step(2, -8)], projectiles: [shot('orb', blue, 7, 11, 49, { knockbackY: -6 })],
  }),
  specialUp: skill('飞身二连击', '冲拳托起，转身接高踢', 29, {
    velocityEvents: [step(3, 3.6, -6)], hitboxes: [hit(4, 44, 25, { knockbackY: -6 }), hit(10, 49, 39, { knockbackY: -7 })],
  }),
  specialDown: skill('落踵', '高抬腿后压落，劈开格挡', 32, {
    hitboxes: [hit(11, 51, 61, { guardBreak: true, knockdown: true })],
  }),
  specialMotion: skill('超赛·三连打', '两拳截停后第三击推出', 33, {
    velocityEvents: [step(3, 5)],
    hitboxes: [hit(6, 50, 18, { knockbackX: -1 }), hit(10, 52, 19, { knockbackX: -1 }), hit(17, 55, 43, { knockbackX: 8 })],
  }),
  airSpecial: skill('俯射气功弹', '向下扇射两发，借力后跳', 22, {
    velocityEvents: [step(3, -2, -2)],
    projectiles: [shot('orb', gold, 4, 7, 28, { vy: 3.5 }), shot('orb', gold, 8, 5, 28, { vy: 5 })],
  }),
  super1: skill('超级龟派气功', '缩短蓄势，三次脉冲后轰飞', 47, {
    aiRange: 325, sfxEvents: [{ frame: 1, sfx: 'kiFocus', charge: true }], projectiles: [wave(12, true)],
  }),
  superUp: skill('瞬间移动·追空', '冲拳命中后才瞬移到另一侧踢落', 42, {
    aiRange: 86, crossOnHitFrame: 12, velocityEvents: [step(2, 13), step(6, 2, -7.5), step(16, 0, 5)],
    hitboxes: [hit(6, 46, 45, { knockbackY: -7.5 }), hit(16, 46, 76, { knockdown: true, knockbackY: 12, impact: 'kiBurst' })],
  }),
  superDown: skill('俯冲龟派气功', '向后跃起，连续三发斜压地面', 48, {
    aiRange: 115, groundOnly: true, velocityEvents: [step(3, -0.9, -6), step(16, 0, -1)],
    sfxEvents: [{ frame: 3, sfx: 'kiFocus', charge: true }],
    projectiles: [16, 20, 24].map((frame, i) => shot('orb', blue, frame, 11, 39, {
      vy: 3.6 + i * 0.5, width: 36, height: 34, knockdown: i === 2, knockbackX: 3.5, impact: 'kiBurst',
    })),
  }),
});

const createYanwu = (trial: boolean) => fighter({
  ...(trial && { trial: { combo: ['light1', 'light2', 'light3', 'light5'],
    signature: ['light1', 'light2', 'upAttack', 'jump', 'airAttack', 'airSpike'] } }),
  id: 'yanwu', name: '炎武', title: '孙悟空', theme: 'flame',
  archetype: '龟仙流 · 瞬间移动', description: '气功弹掩护拳脚，蓄气后绕背推波。超赛可闪到空中追击。',
  maxHp: 1000, walkSpeed: 3.15, jumpVelocity: -10.8, doubleJumpVelocity: -9.4,
  dashSpeed: 9.6, dashFrames: 11, hurtboxWidth: 26, hurtboxHeight: 48,
  paletteP1, paletteP2: { ...paletteP1, outfitPrimary: '#ea375a', outfitShadow: '#861b45', accent: '#ff9593' },
  burstPalette: { ...paletteP1, hair: '#ffce19', hairHighlight: '#fffca7', outfitSecondary: '#284875', auraPrimary: gold },
}, base(trial), saiyan(trial), '超级赛亚人', '战损金发，连续气功弹与瞬移追击', staging);

export const YANWU_CONFIG = createYanwu(true);
export const YANWU = { config: YANWU_CONFIG, createLegacy: () => createYanwu(false), art, sounds };
