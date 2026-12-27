import {
  BURST_FRAMES, ENERGY_PER_BAR, MAX_ENERGY, type FighterAnimKey, type FighterConfig,
  type FighterForm, type FighterPalette, type HitboxSpec, type MoveDef, type ProjectileKind,
  type ProjectileSpawnSpec, type VelocityEvent, type WaveFollow,
} from '../../engine/types';
import { comboLinks } from './links';

export function hit(frame: number, reach: number, damage: number, details: Partial<HitboxSpec> = {}): HitboxSpec {
  const heavy = damage >= 48;
  return {
    id: `strike${frame}`, startFrame: frame, endFrame: frame + 4,
    offsetX: (reach + 4) / 2, offsetY: -25, width: reach - 4, height: 32,
    damage, hitstun: heavy ? 25 : 20, blockstun: heavy ? 14 : 10,
    knockbackX: heavy ? 5.5 : 2, knockbackY: 0, hitstop: heavy ? 6 : 3,
    energyGainAttacker: heavy ? 13 : 8, energyGainDefender: heavy ? 10 : 6,
    sfx: heavy ? 'hitHeavy' : 'hitLight', ...details,
  };
}

export function shot(kind: ProjectileKind, color: string, frame: number, vx: number, damage: number,
  details: Partial<ProjectileSpawnSpec> = {}): ProjectileSpawnSpec {
  const blockedDamage = damage + (details.hold?.damage ?? 0) * ((details.hitsRemaining ?? 1) - 1);
  return {
    frame, kind, offsetX: 23, offsetY: -26, vx, vy: 0, width: 20, height: 16,
    lifeFrames: 60, damage, chipDamage: Math.max(2, Math.round(blockedDamage * 0.14)),
    hitstun: 22, blockstun: 11, knockbackX: 3, knockbackY: 0, hitstop: 3,
    hitsRemaining: 1, hitIntervalFrames: 6, colorPrimary: color, colorSecondary: '#fff',
    sfx: 'kiBlast', ...details,
  };
}

export function step(frame: number, vx: number, vy?: number): VelocityEvent {
  return { frame, vx, vy };
}

type TechniqueId = 'specialNeutral' | 'specialForward' | 'specialBack' | 'specialUp' | 'specialDown'
  | 'specialMotion' | 'airSpecial' | 'super1' | 'superUp' | 'superDown';

type Technique = {
  displayName: string;
  tip: string;
  totalFrames: number;
  action: Partial<Omit<MoveDef, 'id' | 'displayName' | 'totalFrames' | 'energyCost' | 'requiresFullEnergy'>>
    & ({ hitboxes: HitboxSpec[] } | { projectiles: ProjectileSpawnSpec[] });
};

export function skill(displayName: string, tip: string, totalFrames: number, action: Technique['action']): Technique {
  return { displayName, tip, totalFrames, action };
}

type Chain = {
  name: string;
  tip: string;
  lights: [string, string, string, string, string];
  reach: number;
  stride: number;
  startup: number;
  power: number;
  color: string;
} & ({ projectile: ProjectileKind; speed: number } | { routes: Record<WaveFollow, Technique> });

export function form(kind: 'normal' | 'awakened', chain: Chain, techniques: Record<TechniqueId, Technique>): FighterForm {
  const { name, lights, reach, stride, startup, power, color } = chain;
  const routes = 'routes' in chain ? chain.routes : undefined;
  function branch(id: WaveFollow, animation: FighterAnimKey, move: Technique): MoveDef {
    return {
      id, animation, displayName: move.displayName, totalFrames: move.totalFrames,
      groundOnly: true, showSkillBanner: true, energyCost: 0, hitboxes: [], ...move.action,
    };
  }
  const links = comboLinks({
    color, glow: '#fff', impact: 'hitSpark',
    reach: reach - 42, stride, fourth: power + 2, fifth: power + 32,
    ...('routes' in chain ? { routes: {
      waveRise: branch('waveRise', 'waveRise', chain.routes.waveRise),
      waveSkim: branch('waveSkim', 'waveSkim', chain.routes.waveSkim),
      waveRush: branch('waveRush', 'advance', chain.routes.waveRush),
      waveRetreat: branch('waveRetreat', 'retreat', chain.routes.waveRetreat),
    } } : { projectile: chain.projectile, speed: chain.speed }),
    names: {
      light4: lights[3], light5: lights[4], drive: `${name}双击`, cross: `${name}绕背`,
      airFollow: `${name}追空`, airSpike: `${name}坠击`, waveRise: `${name}斜升`, waveSkim: `${name}扫地`,
      waveRush: `${name}破阵`, waveRetreat: `${name}回撤`,
    },
  });

  function light(id: 'light1' | 'light2' | 'light3', index: number, nextComboMove: MoveDef['nextComboMove']): MoveDef {
    const frame = startup + index;
    return {
      id, displayName: lights[index], animation: id, groundOnly: true, totalFrames: frame + 12 + index * 2,
      energyCost: 0, cancelStart: frame + 2, cancelEnd: frame + 11 + index * 2, nextComboMove,
      velocityEvents: [step(2, 2.6 + stride + index * 1.3)],
      sfxEvents: [{ frame: frame - 1, sfx: index === 2 ? 'swingHeavy' : 'swingLight' }],
      hitboxes: [hit(frame, reach + index * 2, power + index * 4, {
        offsetY: [-27, -21, -29][index], knockbackX: 1.8 + index * 0.3, sparkColor: color,
      })],
    };
  }

  function technique(id: TechniqueId, animation: FighterAnimKey): MoveDef {
    const { displayName, totalFrames, action } = techniques[id];
    const directional = id === 'superUp' || id === 'superDown';
    const isSuper = directional || id === 'super1';
    const full = directional && kind === 'normal';
    const hits = action.hitboxes ?? [];
    return {
      id, displayName, totalFrames, animation, showSkillBanner: true,
      groundOnly: !isSuper && id !== 'airSpecial', airOnly: id === 'airSpecial',
      energyCost: full ? MAX_ENERGY : isSuper ? ENERGY_PER_BAR : 0,
      ultimate: directional ? 'technique' : undefined,
      superFreezeFrames: full ? 22 : isSuper ? 14 : undefined,
      invulnStart: isSuper ? 1 : undefined, invulnEnd: isSuper ? 6 : undefined,
      ...action,
      hitboxes: isSuper ? hits.map((box) => ({ ...box, energyGainAttacker: 0 })) : hits,
    };
  }

  return {
    moves: {
      ...links,
      light1: light('light1', 0, 'light2'),
      light2: light('light2', 1, 'light3'),
      light3: light('light3', 2, 'light4'),
      upAttack: {
        id: 'upAttack', displayName: `${name}挑空`, animation: 'upAttack', groundOnly: true, energyCost: 0,
        totalFrames: 25, invulnStart: 2, invulnEnd: 7, cancelStart: 9, cancelEnd: 21,
        velocityEvents: [step(4, 2.6 + stride * 0.4, -8.5)],
        sfxEvents: [{ frame: 3, sfx: 'swingHeavy' }],
        hitboxes: [hit(5, reach, power + 20, {
          offsetY: -32, height: 48, endFrame: 12, launches: true, knockbackY: -8.8,
          knockbackX: 3 + stride * 0.4, hitstun: 28, sparkColor: color,
        })],
      },
      downAttack: {
        id: 'downAttack', displayName: `${name}破防`, animation: 'downAttack', groundOnly: true,
        totalFrames: 29, energyCost: 0, velocityEvents: [step(7, 3.4 + stride)],
        sfxEvents: [{ frame: 7, sfx: 'swingHeavy' }],
        vfxEvents: [{ frame: 9, kind: 'groundCrack', offsetX: 25, offsetY: 0, color, duration: 15 }],
        hitboxes: [hit(9, reach + 5, power + 25, {
          offsetY: -17, guardBreak: true, launches: true, knockbackY: -4.5, sparkColor: color,
        })],
      },
      airAttack: {
        id: 'airAttack', displayName: `${name}掠空`, animation: 'airAttack', airOnly: true, energyCost: 0,
        totalFrames: 19, cancelEnd: 16, sfxEvents: [{ frame: 3, sfx: 'swingLight' }],
        hitboxes: [hit(4, reach + 3, power + 9, {
          endFrame: 11, offsetY: -16, height: 38, knockbackX: 3.4 + stride * 0.4, knockbackY: 1, sparkColor: color,
        })],
      },
      specialNeutral: technique('specialNeutral', 'special'),
      specialUp: technique('specialUp', 'waveRise'),
      specialDown: technique('specialDown', 'waveSkim'),
      specialForward: technique('specialForward', 'advance'),
      specialBack: technique('specialBack', 'retreat'),
      specialMotion: technique('specialMotion', 'command'),
      airSpecial: technique('airSpecial', 'special'),
      super1: technique('super1', 'beam'),
      superUp: technique('superUp', 'superUp'),
      superDown: technique('superDown', 'superDown'),
    },
    moveListSummary: {
      light1: chain.tip, drive: '插入两击，再接普攻', cross: '绕到对手身后继续连段',
      upAttack: '命中后跳跃追击', downAttack: '打破格挡，挑起对手',
      airAttack: '空中起手，可接技能', airFollow: '空中第二击，接下攻砸落', airSpike: '将滞空对手打落',
      waveRise: routes?.waveRise.tip ?? '斜上追击，挑空', waveSkim: routes?.waveSkim.tip ?? '贴地追击，扫倒',
      waveRush: routes?.waveRush.tip ?? '跟进，命中可接挑空', waveRetreat: routes?.waveRetreat.tip ?? '后撤时上下分射',
      specialNeutral: techniques.specialNeutral.tip, specialForward: techniques.specialForward.tip,
      specialBack: techniques.specialBack.tip, specialUp: techniques.specialUp.tip, specialDown: techniques.specialDown.tip,
      specialMotion: techniques.specialMotion.tip, airSpecial: techniques.airSpecial.tip, super1: techniques.super1.tip,
      superUp: techniques.superUp.tip, superDown: techniques.superDown.tip,
    },
  };
}

function burst(displayName: string, palette: FighterPalette): MoveDef {
  return {
    id: 'burst', displayName, animation: 'burst', groundOnly: true, totalFrames: 34,
    energyCost: MAX_ENERGY, activatesBurstFrames: BURST_FRAMES, superFreezeFrames: 22,
    showSkillBanner: true, superBannerText: `觉醒 · ${displayName}`, invulnStart: 1, invulnEnd: 28,
    sfxEvents: [{ frame: 3, sfx: 'burstAura' }],
    vfxEvents: [
      { frame: 3, kind: 'dashRing', offsetX: 0, offsetY: -25, color: palette.auraPrimary, duration: 24, scale: 1.6 },
      { frame: 5, kind: 'groundCrack', offsetX: 0, offsetY: 0, color: palette.auraSecondary, duration: 24 },
    ],
    hitboxes: [hit(4, 59, 35, {
      endFrame: 12, offsetX: 0, width: 118, height: 68, hitstun: 26, knockbackX: 8.8, knockbackY: -5.5,
      hitstop: 6, energyGainAttacker: 0, knockdown: true, guardBreak: true, sfx: 'hitHeavy', sparkColor: palette.auraPrimary,
    })],
  };
}

export function fighter(
  profile: Omit<FighterConfig, 'moves' | 'moveListSummary' | 'awakened'>,
  normal: FighterForm, awakened: FighterForm, title: string, tip: string
): FighterConfig {
  return {
    ...profile, awakened,
    moves: { ...normal.moves, burst: burst(title, profile.burstPalette) },
    moveListSummary: { ...normal.moveListSummary, burst: tip },
  };
}
