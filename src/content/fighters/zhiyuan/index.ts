import { VOLLEY_CAST, VOLLEY_RELEASE } from '../../../engine/finishers';
import type { FighterPalette, HitboxSpec } from '../../../engine/types';
import { echoStrike, sageDive, shurikenRelease, staging, swiftPalm, tailBlades, trialPalm, twinPalm, volleyPoses } from './frames';
import { fighter, form, hit, shot, skill, step } from '../kit';
import { art } from './art';
import { sounds } from './sounds';

const paletteP1: FighterPalette = {
  skin: '#ffd4b1', skinShadow: '#c27758', hair: '#ffe036', hairHighlight: '#fff67b',
  outfitPrimary: '#f27c2e', outfitShadow: '#ac401c', outfitSecondary: '#2b2c3a',
  accent: '#bd2842', accentGlow: '#ffbb6a', boot: '#202234', outline: '#11121e',
  auraPrimary: '#50caff', auraSecondary: '#e2ffff',
};
const burstPalette: FighterPalette = {
  ...paletteP1, hair: '#ffce2e', hairHighlight: '#fff9af', outfitPrimary: '#ffe65d', outfitShadow: '#ef8116',
  outfitSecondary: '#201e28', accent: '#ffae18', accentGlow: '#fffbd3', auraPrimary: '#ffb325', auraSecondary: '#fff9b8',
};

function echo(frame: number, kind: Parameters<typeof echoStrike>[1], damage: number,
  reverse = false, elevation = 0, details: Partial<HitboxSpec> = {}): HitboxSpec {
  return hit(frame, 32, damage, {
    echo: echoStrike(frame, kind, reverse, elevation), knockbackX: 1.8,
    sparkColor: reverse ? '#ffbc51' : '#f1f5ff', ...details,
  });
}

function trialRush(awake: boolean) {
  const finish = awake ? 25 : 28;
  return skill(awake ? '仙法·螺旋丸' : '螺旋丸', awake ? '低身冲入，打中后分身绕背踢回' : '持丸压进，打中后分身补踢挑空', awake ? 38 : 41, {
    echoRange: awake ? 202 : 166, approachGap: 44, launcherCancelFrame: finish, cancelEnd: finish + 8,
    guardRecoil: { frame: finish, speed: 5.5 },
    velocityEvents: awake
      ? [step(3, 14), step(7, 15), step(11, 14), step(15, 9), step(17, 0)]
      : [step(5, 10), step(9, 11), step(13, 10), step(17, 9), step(20, 0)],
    hitboxes: [
      hit(awake ? 6 : 8, 33, awake ? 26 : 21, {
        endFrame: awake ? 16 : 19, knockbackX: 1.2, hitstop: 7, hitstun: 25,
      }),
      echo(finish, 'heel', 29, awake, awake ? 2 : 7, {
        requiresHit: true, knockbackX: awake ? 4 : 3.6, knockbackY: -5.8, launches: true,
        hitstop: 12, impact: 'spiralKick', sfx: 'spiralFinish', sparkColor: awake ? '#ffbf36' : '#53dfff',
      }),
    ],
  });
}

function intercept(awake: boolean) {
  const frame = awake ? 4 : 6;
  return skill(awake ? '回风截空' : '撑地翻身踢', awake ? '接住分身踢回的对手，长杆斜扫截空' : '手掌撑地，脚跟自下而上翻踢，命中可跳追', 25, {
    invulnStart: 2, invulnEnd: 5, cancelStart: frame + 2, cancelEnd: 19,
    // Preserve the run-in from the confirmed kick up to the takeoff step.
    velocityEvents: [step(frame - 1, 4, -6.8)],
    hitboxes: [hit(frame, 48, awake ? 66 : 72, { hitstop: awake ? 9 : 11, launches: true, knockbackX: awake ? 6 : 4,
      knockbackY: awake ? -7 : -9, hitstun: 27, sfx: awake ? 'staffHit' : 'kickFinish', impact: 'windCut',
      sparkColor: awake ? '#ffbd32' : '#8aeaff' })],
  });
}

const swift = (trial: boolean) => form('normal', trial ? trialPalm(false) : swiftPalm, {
  name: '体术', tip: trial ? '俯身划切、翻腕回击，侧踢接撑地翻踢' : '俯身划切、翻腕回击，转身侧踢接低掌，再撑地翻踢', reach: 36, stride: 0.8, power: 30,
  ...(trial && { impact: 'windCut' }),
  lights: ['苦无', '翻腕', '侧踢', '截步', '上段踢'], color: paletteP1.accentGlow,
  routes: {
    waveRise: skill('登阶', '分身追上挑空', 25, {
      echoRange: 120, hitboxes: [echo(8, 'rise', 46, false, 0, { knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('扫堂', '分身贴地扫倒', 27, {
      echoRange: 118, hitboxes: [echo(9, 'sweep', 48, false, 0, { knockdown: true })],
    }),
    waveRush: skill('苦无追击', '本体持苦无突进，命中可接挑空', 29, {
      velocityEvents: [step(1, 13), step(5, 13), step(9, 13), step(14, 1)],
      launcherCancelFrame: 6, cancelEnd: 22, hitboxes: [hit(5, 35, 49, { endFrame: 14, knockbackX: 1.2 })],
    }),
    waveRetreat: skill('脱身', '本体后撤，留分身起脚', 29, {
      velocityEvents: [step(1, -8)], echoRange: 90, hitboxes: [echo(10, 'heel', 46)],
    }),
  },
}, {
  ...(trial && { upAttack: intercept(false) }),
  specialNeutral: skill('影分身之术', '结印，分身跑入推掌，可接方向派生', 28, {
    echoRange: 134, followFrame: 15, hitboxes: [echo(10, 'push', 42, false, 0, { hitstun: 27 })],
  }),
  specialForward: trial ? trialRush(false) : skill('螺旋丸', '持丸踏步突进，分身越肩补踢后可挑空', 40, {
    echoRange: 138, velocityEvents: [step(5, 10), step(9, 11), step(13, 10), step(17, 9), step(20, -5), step(25, 0)],
    launcherCancelFrame: 24, cancelEnd: 34,
    hitboxes: [hit(8, 33, 21, { endFrame: 19, knockbackX: 1.2, hitstop: 5 }), echo(24, 'heel', 29, false, 7, { hitstop: 5 })],
  }),
  specialBack: skill('影分身·诱敌', '后撤，分身迎击追兵', 29, {
    echoRange: 62, velocityEvents: [step(2, -8)], hitboxes: [echo(10, 'push', 44, false, 0, { knockbackY: -5 })],
  }),
  specialUp: skill('苦无上挑', '反手上挑，拦截跳入', 25, {
    velocityEvents: [step(3, 5)], hitboxes: [hit(6, 23, 48, { knockbackY: -8, launches: true })],
  }),
  specialDown: skill('滑步扫腿', '滑步扫倒', 27, {
    velocityEvents: [step(2, 10)], hitboxes: [hit(6, 35, 53, { knockdown: true })],
  }),
  specialMotion: skill('大玉螺旋丸', '分身先牵制，本体持大玉突进破防', 32, {
    echoRange: 79, velocityEvents: [step(10, 11), step(15, 0)],
    hitboxes: [echo(8, 'push', 28), hit(15, 36, 50, { guardBreak: true })],
  }),
  airSpecial: skill('螺旋丸·俯冲', '向斜下方俯冲打落', 20, {
    velocityEvents: [step(2, 5, 4)], hitboxes: [hit(4, 30, 48, { endFrame: 11, knockdown: true, knockbackY: 9 })],
  }),
  super1: skill('风遁·螺旋手里剑', '分身协力投出，命中卷起两拍再击飞', 57, {
    superFreezeFrames: 24, sfxEvents: [{ frame: 2, sfx: 'echoIn' }],
    projectiles: [shot('windShuriken', '#58cfff', shurikenRelease.windShuriken, 9, 85, {
      hitsRemaining: 3, hitIntervalFrames: 12, hold: { damage: 24, hitstop: 4, sfx: 'windCut', impact: 'windCut' },
      width: 50, height: 36, hitstop: 9, knockdown: true, knockbackX: 8, knockbackY: -6,
    })],
  }),
  superUp: skill('仙法·超大玉螺旋多连丸', '分身携巨丸从上方轮番压下，封住落点', 76, {
    ultimate: 'sageRain', targetRange: 280, superFreezeFrames: 26, showSkillBanner: false,
    sfxEvents: [{ frame: 2, sfx: 'spiralCharge', charge: true }, { frame: 42, sfx: 'windRise', charge: true }],
    hitboxes: [13, 24, 35, 47].map((frame, i) => hit(frame, 32, [50, 48, 59, 125][i], {
      endFrame: frame + 8, echo: sageDive(frame, i % 2 === 1, [22, 25, 27, 36][i]),
      knockbackX: i === 3 ? 7 : 0.22, knockbackY: i === 3 ? 14 : 5, knockdown: i === 3,
      hitstop: i === 3 ? 11 : 4, sfx: i === 3 ? 'sageCrash' : 'spiralHit',
      impact: i === 3 ? 'sageCrash' : 'spiralBurst',
    })),
  }),
  superDown: skill('仙法·超尾兽螺旋手里剑', '八个分身齐投，本体第九枚引爆风柱', VOLLEY_RELEASE + 53, {
    ultimate: 'beastVolley', groundOnly: true, targetRange: 440, superFreezeFrames: 32, showSkillBanner: false,
    sfxEvents: [{ frame: 9, sfx: 'echoBurst' }, { frame: VOLLEY_CAST - 22, sfx: 'volleyRise', charge: true },
      { frame: VOLLEY_CAST, sfx: 'volleyThrow' }],
    projectiles: [
      ...tailBlades.map(([color, rim, delay, flight], index) =>
        shot('tailedShuriken', color, VOLLEY_CAST + delay, 0, 22, {
          volleyIndex: index, lifeFrames: flight + 2, width: 44, height: 30, colorSecondary: rim,
          offsetX: volleyPoses.cast.hand[0] + 7, offsetY: volleyPoses.cast.hand[1] - 3,
          knockbackX: 0.22, hitstop: 2, chipDamage: 2, sfx: undefined, impactSfx: 'tailHit', impact: 'windCut',
        })),
      shot('tailedShuriken', '#39cdff', VOLLEY_RELEASE, 0, 218, {
        volleyIndex: tailBlades.length, lifeFrames: 35, width: 70, height: 44, chipDamage: 20,
        hitstop: 13, knockdown: true, knockbackX: 8.5, knockbackY: -10, sfx: 'shurikenThrow', impactSfx: 'tailStorm', impact: 'tailStorm',
      }),
    ],
  }),
});

const paired = (trial: boolean) => form('awakened', trial ? trialPalm(true) : twinPalm, {
  ...(trial && { impact: 'windCut' }),
  name: '六道', tip: '黑棒突刺接下扫，转身踢后挑起', reach: 35, stride: 1, power: 29,
  lights: ['黑棒', '扫膝', '高踢', '叠掌', '冲天'], color: burstPalette.accent,
  routes: {
    waveRise: skill('逆挑', '背后分身反挑', 25, {
      echoRange: 128, hitboxes: [echo(8, 'rise', 48, true, 0, { knockbackY: -8, launches: true })],
    }),
    waveSkim: skill('剪步', '背后攻下盘', 27, {
      echoRange: 130, hitboxes: [echo(8, 'sweep', 50, true, 0, { knockdown: true })],
    }),
    waveRush: skill('黑棒追击', '迎着回推的对手出棒，可接挑空', 29, {
      launcherCancelFrame: 6, cancelEnd: 22, velocityEvents: [step(1, 14), step(5, 13), step(9, 12), step(14, 1)],
      hitboxes: [hit(5, 36, 50, { endFrame: 14, knockbackX: 1.2 })],
    }),
    waveRetreat: skill('双绊', '退步时两侧分身轮流扫踢', 30, {
      velocityEvents: [step(1, -9)], echoRange: 110, hitboxes: [echo(8, 'sweep', 21), echo(15, 'heel', 24, true)],
    }),
  },
}, {
  ...(trial && { upAttack: intercept(true) }),
  specialNeutral: skill('影分身·夹击', '正面冲掌，背后踢回', 29, {
    followFrame: 20, echoRange: 142, hitboxes: [echo(8, 'push', 23), echo(16, 'heel', 26, true)],
  }),
  specialForward: trial ? trialRush(true) : skill('仙法·螺旋丸', '持丸加速突进，分身从背后踢回', 36, {
    echoRange: 146, velocityEvents: [step(4, 13), step(8, 14), step(12, 14), step(16, 7), step(17, 0)],
    launcherCancelFrame: 21, cancelEnd: 30,
    hitboxes: [hit(7, 36, 26, { endFrame: 16, knockbackX: 1.6, hitstop: 5 }), echo(21, 'heel', 29, true, 2, { knockbackX: 3.5, hitstop: 5 })],
  }),
  specialBack: skill('影分身·截击', '抽身，两侧分身前后截击', 32, {
    velocityEvents: [step(2, -9)], echoRange: 102, hitboxes: [echo(9, 'push', 18), echo(17, 'push', 21, true)],
  }),
  specialUp: skill('黑棒挑击', '黑棒上挑，分身在高处补击', 27, {
    velocityEvents: [step(2, 5)], echoRange: 56,
    hitboxes: [hit(5, 30, 26, { knockbackY: -6 }), echo(13, 'rise', 31, true, 22, { knockbackY: -8 })],
  }),
  specialDown: skill('影分身·夹扫', '扫腿后分身从背后压落', 29, {
    velocityEvents: [step(1, 7)], echoRange: 69,
    hitboxes: [hit(5, 36, 21), echo(14, 'dive', 34, true, 4, { knockdown: true })],
  }),
  specialMotion: skill('分身三连击', '分身左右开弓，本体进步踢飞', 34, {
    echoRange: 79, velocityEvents: [step(12, 9), step(18, 0)],
    hitboxes: [echo(7, 'push', 20), echo(13, 'push', 21, true), hit(19, 35, 33, { knockbackX: 7 })],
  }),
  airSpecial: skill('分身空袭', '本体横踢，分身截击落点', 23, {
    velocityEvents: [step(1, 5, -2)], echoRange: 73,
    hitboxes: [hit(4, 32, 26), echo(12, 'dive', 29, true, 5, { knockbackY: 10, knockdown: true })],
  }),
  super1: skill('熔遁·螺旋手里剑', '熔岩风刃快速连切，碎裂后击飞', 51, {
    superFreezeFrames: 22,
    projectiles: [shot('lavaShuriken', '#ff6129', shurikenRelease.lavaShuriken, 11, 70, {
      hitsRemaining: 3, hitIntervalFrames: 9, hold: { damage: 18, hitstop: 3, sfx: 'windCut', impact: 'windCut' },
      impactSfx: 'lavaBreak',
      width: 56, height: 40, hitstop: 7, knockdown: true, knockbackX: 9, knockbackY: -7,
    })],
  }),
  superUp: skill('分身·大玉连弹', '两侧分身追打，大玉螺旋丸砸落', 43, {
    echoRange: 59, velocityEvents: [step(2, 6), step(6, 0)], hitboxes: [
      hit(6, 30, 32, { knockbackY: -6.8 }), echo(13, 'rise', 32, true, 25, { knockbackY: -5 }),
      echo(20, 'heel', 31, false, 43), echo(27, 'giant', 36, true, 55, { knockdown: true, knockbackY: 13 }),
    ],
  }),
  superDown: skill('尾兽玉螺旋手里剑', '暗色核心卷住对手，收缩后爆开', 69, {
    groundOnly: true, superFreezeFrames: 27,
    projectiles: [shot('beastShuriken', '#a66bff', shurikenRelease.beastShuriken, 9.5, 87, {
      hitsRemaining: 3, hitIntervalFrames: 15, hold: { damage: 21, hitstop: 4, sfx: 'windCut', impact: 'windCut' },
      impactSfx: 'beastBreak',
      width: 66, height: 48, hitstop: 11, knockdown: true, knockbackX: 10, knockbackY: -7,
    })],
  }),
});

export const createZhiyuan = (trial: boolean) => fighter({
  id: 'zhiyuan', name: '纸鸢', title: '漩涡鸣人 · 忍界大战', theme: 'kite',
  ...(trial && { trial: { combo: ['light1', 'light2', 'light3', 'light5'],
    signature: ['light1', 'light2', 'specialForward', 'upAttack'] } }),
  archetype: '影分身 · 螺旋丸', description: '分身协攻，螺旋丸突进。爆气后换黑棒与六道外衣。',
  maxHp: 950, walkSpeed: 3.5, jumpVelocity: -11.3, doubleJumpVelocity: -10,
  dashSpeed: 10.6, dashFrames: 10, hurtboxWidth: 24, hurtboxHeight: 48,
  paletteP1, burstPalette,
  paletteP2: { ...paletteP1, outfitPrimary: '#48bbf2', outfitShadow: '#245395', accent: '#ff6b7b', accentGlow: '#cdf7ff' },
}, swift(trial), paired(trial), '六道仙人模式', '九喇嘛金焰过渡到六道外衣与求道玉', staging);

export const ZHIYUAN_CONFIG = createZhiyuan(true);
export const ZHIYUAN = { config: ZHIYUAN_CONFIG, createLegacy: () => createZhiyuan(false), art, sounds };
