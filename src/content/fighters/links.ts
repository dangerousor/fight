import type { MoveDef, ProjectileKind, VfxKind, WaveFollow } from '../../engine/types';

type Link = 'light4' | 'light5' | 'drive' | 'cross' | 'airFollow' | 'airSpike' | WaveFollow;

type LinkStyle = {
  color: string;
  glow: string;
  impact: VfxKind;
  names: Record<Link, string>;
  reach: number;
  stride: number;
  fourth: number;
  fifth: number;
} & ({ projectile: ProjectileKind; speed: number } | { routes: Record<WaveFollow, MoveDef> });

const originals: Record<'flame' | 'star', LinkStyle> = {
  flame: {
    color: '#ff8c37', glow: '#ffef99', projectile: 'orb', impact: 'flamePillar',
    reach: 0, stride: 0, speed: 7.4, fourth: 36, fifth: 70,
    names: {
      light4: '横身撞膝', light5: '焰轮踢', drive: '进步双打', cross: '闪步回肘', airFollow: '凌空追拳', airSpike: '重锤落地',
      waveRise: '升空追炎', waveSkim: '地走炎波', waveRush: '踏波冲拳', waveRetreat: '退步双炎',
    },
  },
  star: {
    color: '#67e8ff', glow: '#e0f7ff', projectile: 'starOrb', impact: 'starBurst',
    reach: 0, stride: 0, speed: 8.3, fourth: 32, fifth: 65,
    names: {
      light4: '旋步勾拳', light5: '坠星穿拳', drive: '双星追击', cross: '流星绕背', airFollow: '空旋腿', airSpike: '流星俯冲',
      waveRise: '升弧星芒', waveSkim: '切地星弧', waveRush: '逐光突刺', waveRetreat: '折光双闪',
    },
  },
};

export function comboLinks(style: keyof typeof originals | LinkStyle): Record<Link, MoveDef> {
  const profile = typeof style === 'string' ? originals[style] : style;
  const { color, glow, impact, names, reach, stride, fourth, fifth } = profile;
  const melee: Record<Exclude<Link, WaveFollow>, MoveDef> = {
    light4: {
      id: 'light4', displayName: names.light4, animation: 'light4',
      groundOnly: true, totalFrames: 18, energyCost: 0, cancelStart: 7, cancelEnd: 16, nextComboMove: 'light5',
      velocityEvents: [{ frame: 2, vx: 4.6 + stride }],
      sfxEvents: [{ frame: 3, sfx: 'swingLight' }],
      hitboxes: [{
        id: 'fourth', startFrame: 5, endFrame: 10, offsetX: 24 + reach / 2, offsetY: -27, width: 35 + reach, height: 29,
        damage: fourth, hitstun: 21, blockstun: 10, knockbackX: 2.1, knockbackY: 0,
        hitstop: 4, energyGainAttacker: 9, energyGainDefender: 7, sfx: 'hitLight',
      }],
    },
    light5: {
      id: 'light5', displayName: names.light5, animation: 'light5',
      groundOnly: true, totalFrames: 28, energyCost: 0, cancelEnd: 18,
      velocityEvents: [{ frame: 4, vx: 5.4 + stride }],
      sfxEvents: [{ frame: 5, sfx: 'swingHeavy' }],
      vfxEvents: [{ frame: 7, kind: impact, offsetX: 27 + reach / 2, offsetY: -24, color, duration: 14 }],
      hitboxes: [{
        id: 'finish', startFrame: 7, endFrame: 13, offsetX: 31 + reach / 2, offsetY: -26, width: 40 + reach, height: 34,
        damage: fifth, hitstun: 28, blockstun: 15, knockbackX: 8, knockbackY: -5.8,
        knockdown: true, hitstop: 8, energyGainAttacker: 15, energyGainDefender: 11, sfx: 'hitHeavy',
      }],
    },
    drive: {
      id: 'drive', displayName: names.drive, animation: 'drive',
      groundOnly: true, totalFrames: 23, energyCost: 0, cancelStart: 9, cancelEnd: 20,
      velocityEvents: [{ frame: 1, vx: 6.7 + stride }, { frame: 7, vx: 5.5 + stride }],
      sfxEvents: [{ frame: 1, sfx: 'dash' }],
      hitboxes: [4, 9].map((frame, i) => ({
        id: `drive${i}`, startFrame: frame, endFrame: frame + 3, offsetX: 24 + reach / 2, offsetY: i ? -32 : -19,
        width: 38 + reach, height: 24, damage: i ? 24 : 18, hitstun: 20, blockstun: 9, knockbackX: i ? 3 : 4,
        knockbackY: 0, hitstop: 3, energyGainAttacker: 5, energyGainDefender: 4, sfx: 'hitLight',
      })),
    },
    cross: {
      id: 'cross', displayName: names.cross, animation: 'cross',
      groundOnly: true, totalFrames: 22, energyCost: 0, cancelStart: 8, cancelEnd: 19,
      sfxEvents: [{ frame: 3, sfx: 'dash' }],
      hitboxes: [{
        id: 'backstrike', startFrame: 6, endFrame: 10, offsetX: 21 + reach / 2, offsetY: -27, width: 38 + reach, height: 30,
        damage: 37, hitstun: 23, blockstun: 12, knockbackX: 2.3, knockbackY: 0,
        hitstop: 5, energyGainAttacker: 9, energyGainDefender: 6, sfx: 'hitHeavy',
      }],
    },
    airFollow: {
      id: 'airFollow', displayName: names.airFollow, animation: 'airFollow',
      airOnly: true, totalFrames: 19, energyCost: 0, cancelEnd: 15,
      velocityEvents: [{ frame: 1, vx: 4.8 + stride, vy: -1.8 }],
      sfxEvents: [{ frame: 2, sfx: 'swingLight' }],
      hitboxes: [{
        id: 'airLink', startFrame: 4, endFrame: 10, offsetX: 26 + reach / 2, offsetY: -12, width: 48 + reach, height: 45,
        damage: 33, hitstun: 20, blockstun: 10, knockbackX: 3, knockbackY: -2,
        hitstop: 4, energyGainAttacker: 8, energyGainDefender: 6, sfx: 'hitLight',
      }],
    },
    airSpike: {
      id: 'airSpike', displayName: names.airSpike, animation: 'airSpike',
      airOnly: true, totalFrames: 22, energyCost: 0,
      velocityEvents: [{ frame: 2, vx: 3.6 + stride, vy: 5.3 }],
      sfxEvents: [{ frame: 2, sfx: 'swingHeavy' }],
      hitboxes: [{
        id: 'airSpike', startFrame: 3, endFrame: 11, offsetX: 23 + reach / 2, offsetY: -13, width: 50 + reach, height: 48,
        damage: 61, hitstun: 29, blockstun: 15, knockbackX: 3.2, knockbackY: 13,
        knockdown: true, hitstop: 7, energyGainAttacker: 12, energyGainDefender: 10, sfx: 'hitHeavy',
      }],
    },
  };
  if ('routes' in profile) return { ...melee, ...profile.routes };
  const { projectile, speed } = profile;
  const bolt = {
    kind: projectile, width: 17, height: 15, lifeFrames: 58, hitsRemaining: 1, hitIntervalFrames: 6,
    colorPrimary: color, colorSecondary: glow, sfx: 'kiBlast',
    chipDamage: 5, hitstun: 21, blockstun: 11, hitstop: 4, knockbackX: 3,
  } as const;
  return {
    ...melee,
    waveRise: {
      id: 'waveRise', displayName: names.waveRise, animation: 'waveRise',
      groundOnly: true, totalFrames: 23, energyCost: 0, showSkillBanner: true, hitboxes: [],
      projectiles: [{
        ...bolt, frame: 4, offsetX: 22, offsetY: -17, vx: speed, vy: -3.2,
        damage: 46, launches: true, knockbackY: -8, hitstun: 28,
      }],
    },
    waveSkim: {
      id: 'waveSkim', displayName: names.waveSkim, animation: 'waveSkim',
      groundOnly: true, totalFrames: 27, energyCost: 0, showSkillBanner: true, hitboxes: [],
      projectiles: [{
        ...bolt, frame: 5, kind: 'groundWave', offsetX: 18, offsetY: -9, vx: 9.6 + stride, vy: 0, width: 30, height: 18,
        damage: 47, knockdown: true, knockbackX: 5.6, knockbackY: -5.2,
      }],
    },
    waveRush: {
      id: 'waveRush', displayName: names.waveRush, animation: 'advance',
      groundOnly: true, totalFrames: 29, energyCost: 0, showSkillBanner: true, launcherCancelFrame: 6, cancelEnd: 22,
      velocityEvents: [{ frame: 1, vx: 12 + stride }, { frame: 5, vx: 12 }, { frame: 9, vx: 12 }, { frame: 14, vx: 2 }],
      sfxEvents: [{ frame: 1, sfx: 'dash' }],
      hitboxes: [{
        id: 'rush', startFrame: 5, endFrame: 17, offsetX: 22 + reach / 2, offsetY: -23, width: 41 + reach, height: 32,
        damage: 52, hitstun: 24, blockstun: 13, knockbackX: 1.5, knockbackY: 0,
        hitstop: 5, energyGainAttacker: 10, energyGainDefender: 7, sfx: 'hitHeavy',
      }],
    },
    waveRetreat: {
      id: 'waveRetreat', displayName: names.waveRetreat, animation: 'special',
      groundOnly: true, totalFrames: 30, energyCost: 0, showSkillBanner: true, hitboxes: [],
      velocityEvents: [{ frame: 2, vx: -8.6 - stride }, { frame: 7, vx: -5.2 }],
      projectiles: [4, 10].map((frame, i) => ({
        ...bolt, frame, offsetX: 23, offsetY: i ? -14 : -36, vx: 8 + i * 0.8, vy: 0,
        damage: 22, knockbackY: 0, knockbackX: 2, width: 14, height: 12, hitstop: 2,
      })),
    },
  };
}
