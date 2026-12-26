import type { FighterConfig, MoveDef, WaveFollow } from '../../engine/types';

type Link = 'light4' | 'light5' | 'drive' | 'cross' | 'airFollow' | 'airSpike' | WaveFollow;

export function comboLinks(theme: FighterConfig['theme']): Record<Link, MoveDef> {
  const star = theme === 'star';
  const color = star ? '#67e8ff' : '#ff8c37';
  const bolt = {
    kind: star ? 'starOrb' : 'orb', width: 17, height: 15, lifeFrames: 58, hitsRemaining: 1, hitIntervalFrames: 6,
    colorPrimary: color, colorSecondary: star ? '#e0f7ff' : '#ffef99', sfx: 'kiBlast',
    chipDamage: 5, hitstun: 21, blockstun: 11, hitstop: 4, knockbackX: 3,
  } as const;
  return {
    light4: {
      id: 'light4', displayName: star ? '旋步勾拳' : '横身撞膝', animation: 'light4',
      groundOnly: true, totalFrames: 18, energyCost: 0, cancelStart: 7, cancelEnd: 16, nextComboMove: 'light5',
      velocityEvents: [{ frame: 2, vx: 4.6 }],
      sfxEvents: [{ frame: 3, sfx: 'swingLight' }],
      hitboxes: [{
        id: 'fourth', startFrame: 5, endFrame: 10, offsetX: 24, offsetY: -27, width: 35, height: 29,
        damage: star ? 32 : 36, hitstun: 21, blockstun: 10, knockbackX: 2.1, knockbackY: 0,
        hitstop: 4, energyGainAttacker: 9, energyGainDefender: 7, sfx: 'hitLight',
      }],
    },
    light5: {
      id: 'light5', displayName: star ? '坠星穿拳' : '焰轮踢', animation: 'light5',
      groundOnly: true, totalFrames: 28, energyCost: 0, cancelEnd: 18,
      velocityEvents: [{ frame: 4, vx: 5.4 }],
      sfxEvents: [{ frame: 5, sfx: 'swingHeavy' }],
      vfxEvents: [{ frame: 7, kind: star ? 'starBurst' : 'flamePillar', offsetX: 27, offsetY: -24, color, duration: 14 }],
      hitboxes: [{
        id: 'finish', startFrame: 7, endFrame: 13, offsetX: 31, offsetY: -26, width: 40, height: 34,
        damage: star ? 65 : 70, hitstun: 28, blockstun: 15, knockbackX: 8, knockbackY: -5.8,
        knockdown: true, hitstop: 8, energyGainAttacker: 15, energyGainDefender: 11, sfx: 'hitHeavy',
      }],
    },
    drive: {
      id: 'drive', displayName: star ? '双星追击' : '进步双打', animation: 'drive',
      groundOnly: true, totalFrames: 23, energyCost: 0, cancelStart: 9, cancelEnd: 20,
      velocityEvents: [{ frame: 1, vx: 6.7 }, { frame: 7, vx: 5.5 }],
      sfxEvents: [{ frame: 1, sfx: 'dash' }],
      hitboxes: [4, 9].map((frame, i) => ({
        id: `drive${i}`, startFrame: frame, endFrame: frame + 3, offsetX: 24, offsetY: i ? -32 : -19,
        width: 38, height: 24, damage: i ? 24 : 18, hitstun: 20, blockstun: 9, knockbackX: i ? 3 : 4,
        knockbackY: 0, hitstop: 3, energyGainAttacker: 5, energyGainDefender: 4, sfx: 'hitLight',
      })),
    },
    cross: {
      id: 'cross', displayName: star ? '流星绕背' : '闪步回肘', animation: 'cross',
      groundOnly: true, totalFrames: 22, energyCost: 0, cancelStart: 8, cancelEnd: 19,
      sfxEvents: [{ frame: 3, sfx: 'dash' }],
      hitboxes: [{
        id: 'backstrike', startFrame: 6, endFrame: 10, offsetX: 21, offsetY: -27, width: 38, height: 30,
        damage: 37, hitstun: 23, blockstun: 12, knockbackX: 2.3, knockbackY: 0,
        hitstop: 5, energyGainAttacker: 9, energyGainDefender: 6, sfx: 'hitHeavy',
      }],
    },
    airFollow: {
      id: 'airFollow', displayName: star ? '空旋腿' : '凌空追拳', animation: 'airFollow',
      airOnly: true, totalFrames: 19, energyCost: 0, cancelEnd: 15,
      velocityEvents: [{ frame: 1, vx: 4.8, vy: -1.8 }],
      sfxEvents: [{ frame: 2, sfx: 'swingLight' }],
      hitboxes: [{
        id: 'airLink', startFrame: 4, endFrame: 10, offsetX: 26, offsetY: -12, width: 48, height: 45,
        damage: 33, hitstun: 20, blockstun: 10, knockbackX: 3, knockbackY: -2,
        hitstop: 4, energyGainAttacker: 8, energyGainDefender: 6, sfx: 'hitLight',
      }],
    },
    airSpike: {
      id: 'airSpike', displayName: star ? '流星俯冲' : '重锤落地', animation: 'airSpike',
      airOnly: true, totalFrames: 22, energyCost: 0,
      velocityEvents: [{ frame: 2, vx: 3.6, vy: 5.3 }],
      sfxEvents: [{ frame: 2, sfx: 'swingHeavy' }],
      hitboxes: [{
        id: 'airSpike', startFrame: 3, endFrame: 11, offsetX: 23, offsetY: -13, width: 50, height: 48,
        damage: 61, hitstun: 29, blockstun: 15, knockbackX: 3.2, knockbackY: 13,
        knockdown: true, hitstop: 7, energyGainAttacker: 12, energyGainDefender: 10, sfx: 'hitHeavy',
      }],
    },
    waveRise: {
      id: 'waveRise', displayName: star ? '升弧星芒' : '升空追炎', animation: 'waveRise',
      groundOnly: true, totalFrames: 23, energyCost: 0, showSkillBanner: true, hitboxes: [],
      projectiles: [{
        ...bolt, frame: 4, offsetX: 22, offsetY: -17, vx: star ? 8.3 : 7.4, vy: -3.2,
        damage: 46, launches: true, knockbackY: -8, hitstun: 28,
      }],
    },
    waveSkim: {
      id: 'waveSkim', displayName: star ? '切地星弧' : '地走炎波', animation: 'waveSkim',
      groundOnly: true, totalFrames: 27, energyCost: 0, showSkillBanner: true, hitboxes: [],
      projectiles: [{
        ...bolt, frame: 5, kind: 'groundWave', offsetX: 18, offsetY: -9, vx: 9.6, vy: 0, width: 30, height: 18,
        damage: 47, knockdown: true, knockbackX: 5.6, knockbackY: -5.2,
      }],
    },
    waveRush: {
      id: 'waveRush', displayName: star ? '逐光突刺' : '踏波冲拳', animation: 'advance',
      groundOnly: true, totalFrames: 29, energyCost: 0, showSkillBanner: true, launcherCancelFrame: 6, cancelEnd: 22,
      velocityEvents: [{ frame: 1, vx: 12 }, { frame: 5, vx: 12 }, { frame: 9, vx: 12 }, { frame: 14, vx: 2 }],
      sfxEvents: [{ frame: 1, sfx: 'dash' }],
      hitboxes: [{
        id: 'rush', startFrame: 5, endFrame: 17, offsetX: 22, offsetY: -23, width: 41, height: 32,
        damage: 52, hitstun: 24, blockstun: 13, knockbackX: 1.5, knockbackY: 0,
        hitstop: 5, energyGainAttacker: 10, energyGainDefender: 7, sfx: 'hitHeavy',
      }],
    },
    waveRetreat: {
      id: 'waveRetreat', displayName: star ? '折光双闪' : '退步双炎', animation: 'special',
      groundOnly: true, totalFrames: 30, energyCost: 0, showSkillBanner: true, hitboxes: [],
      velocityEvents: [{ frame: 2, vx: -8.6 }, { frame: 7, vx: -5.2 }],
      projectiles: [4, 10].map((frame, i) => ({
        ...bolt, frame, offsetX: 23, offsetY: i ? -14 : -36, vx: 8 + i * 0.8, vy: 0,
        damage: 22, knockbackY: 0, knockbackX: 2, width: 14, height: 12, hitstop: 2,
      })),
    },
  };
}
