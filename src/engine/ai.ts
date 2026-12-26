import { createEmptyInput } from './input';
import {
  ENERGY_PER_BAR,
  MAX_ASSIST_GAUGE,
  MAX_ENERGY,
  type AiDifficulty,
  type InputSnapshot,
  type MatchState,
  type PlayerSlot,
} from './types';

interface DifficultyProfile {
  decisionInterval: number;
  blockChance: number;
  subChance: number;
  comboCancelChance: number;
  superChance: number;
  assistChance: number;
  aggressiveness: number;
}

const PROFILES: Record<AiDifficulty, DifficultyProfile> = {
  easy: {
    decisionInterval: 18,
    blockChance: 0.22,
    subChance: 0.08,
    comboCancelChance: 0.35,
    superChance: 0.2,
    assistChance: 0.18,
    aggressiveness: 0.45,
  },
  normal: {
    decisionInterval: 10,
    blockChance: 0.5,
    subChance: 0.26,
    comboCancelChance: 0.68,
    superChance: 0.45,
    assistChance: 0.38,
    aggressiveness: 0.68,
  },
  hard: {
    decisionInterval: 5,
    blockChance: 0.78,
    subChance: 0.52,
    comboCancelChance: 0.88,
    superChance: 0.72,
    assistChance: 0.65,
    aggressiveness: 0.86,
  },
};

export class AiController {
  private rngState = 0x51a7c93d;
  private holdBlockFrames = 0;
  private approachFrames = 0;
  private retreatFrames = 0;

  private rand(): number {
    // Deterministic lightweight xorshift32 for reproducible behavior
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x >>> 0;
    return this.rngState / 0xffffffff;
  }

  computeInput(state: MatchState, slot: PlayerSlot): InputSnapshot {
    const snap = createEmptyInput();
    if (state.phase !== 'fighting' || state.mode === 'training') {
      return snap;
    }

    const me = state.fighters[slot];
    const opp = state.fighters[slot === 0 ? 1 : 0];
    const prof = PROFILES[state.aiDifficulty];

    const dx = opp.x - me.x;
    const absDx = Math.abs(dx);
    const dirToOpp = dx >= 0 ? 1 : -1;

    // 1) Emergency substitution when getting combo'd
    if (me.state === 'hurt' && me.stamina >= 55 && opp.comboCount >= 2) {
      if (this.rand() < prof.subChance * 0.25) {
        snap.dash = true;
        snap.dashPressed = true;
        return snap;
      }
    }

    // 2) Continue combo chain if already hitting!
    if (me.state === 'attack' && me.currentMove && me.moveConnected) {
      const m = me.currentMove;
      if (
        m.cancelStart !== undefined &&
        m.cancelEnd !== undefined &&
        me.stateFrame >= m.cancelStart &&
        me.stateFrame <= m.cancelEnd
      ) {
        if (m.nextComboMove && this.rand() < prof.comboCancelChance) {
          snap.attack = true;
          snap.attackPressed = true;
          return snap;
        }
        if (m.id === 'light3' && me.energy >= ENERGY_PER_BAR && this.rand() < prof.superChance) {
          if (me.energy >= MAX_ENERGY && this.rand() < 0.65) {
            snap.up = true;
          }
          snap.superBtn = true;
          snap.superPressed = true;
          return snap;
        }
        if (m.id === 'light2' && this.rand() < prof.comboCancelChance * 0.5) {
          snap.down = true;
          snap.special = true;
          snap.specialPressed = true;
          return snap;
        }
      }
      return snap;
    }

    // Ongoing block / move timers
    if (this.holdBlockFrames > 0) {
      this.holdBlockFrames -= 1;
      snap.down = true;
      return snap;
    }

    // Check incoming danger: enemy projectile or close enemy attack
    const incomingProj = state.projectiles.some(
      (p) =>
        p.ownerSlot !== slot &&
        Math.abs(p.x - me.x) < 125 &&
        Math.sign(p.vx || p.facing) === Math.sign(me.x - p.x)
    );
    const enemyAttackingClose = opp.state === 'attack' && absDx < 96;

    if ((incomingProj || enemyAttackingClose) && me.grounded) {
      const r = this.rand();
      if (r < prof.blockChance * 0.35) {
        this.holdBlockFrames = 14;
        snap.down = true;
        return snap;
      }
      if (incomingProj && r < prof.blockChance * 0.55) {
        snap.jump = true;
        snap.jumpPressed = true;
        if (dirToOpp > 0) snap.right = true;
        else snap.left = true;
        return snap;
      }
      if (me.stamina >= 30 && r < prof.blockChance * 0.72) {
        snap.dash = true;
        snap.dashPressed = true;
        if (dirToOpp > 0) snap.right = true;
        else snap.left = true;
        return snap;
      }
    }

    // Decision cooldown throttle so AI feels human instead of jittering every frame
    if (me.aiBrainCooldown > 0) {
      me.aiBrainCooldown -= 1;
      if (this.approachFrames > 0) {
        this.approachFrames -= 1;
        if (dirToOpp > 0) snap.right = true;
        else snap.left = true;
      } else if (this.retreatFrames > 0) {
        this.retreatFrames -= 1;
        if (dirToOpp > 0) snap.left = true;
        else snap.right = true;
      }
      return snap;
    }
    me.aiBrainCooldown = Math.max(2, Math.round(prof.decisionInterval * (0.7 + this.rand() * 0.6)));

    // 3) Burst liberation when full 300 energy and safe spacing
    if (me.grounded && me.energy >= MAX_ENERGY && me.burstFrames <= 0 && absDx > 95 && this.rand() < 0.25) {
      snap.attack = true;
      snap.jump = true;
      snap.attackPressed = true;
      snap.jumpPressed = true;
      return snap;
    }

    // 4) Call assist if ready
    if (me.assistGauge >= MAX_ASSIST_GAUGE && absDx < 220 && this.rand() < prof.assistChance) {
      snap.assist = true;
      snap.assistPressed = true;
      return snap;
    }

    // 5) Super move when opponent is within effective range
    if (me.grounded && me.energy >= MAX_ENERGY && absDx < 280 && this.rand() < prof.superChance * 0.45) {
      snap.up = true;
      snap.superBtn = true;
      snap.superPressed = true;
      return snap;
    }
    if (me.grounded && me.energy >= ENERGY_PER_BAR && absDx < 230 && this.rand() < prof.superChance * 0.35) {
      snap.superBtn = true;
      snap.superPressed = true;
      return snap;
    }

    // 6) Close-range combat decisions
    if (absDx < 66) {
      const r = this.rand();
      if (opp.state === 'block' && r < 0.45) {
        // Guard break with S+J
        snap.down = true;
        snap.attack = true;
        snap.attackPressed = true;
        return snap;
      }
      if (!opp.grounded && opp.y < me.y - 25 && r < 0.6) {
        // Anti-air W+J
        snap.up = true;
        snap.attack = true;
        snap.attackPressed = true;
        return snap;
      }
      if (r < prof.aggressiveness * 0.62) {
        snap.attack = true;
        snap.attackPressed = true;
        return snap;
      }
      if (r < prof.aggressiveness * 0.85) {
        snap.down = true;
        snap.special = true;
        snap.specialPressed = true;
        return snap;
      }
      this.retreatFrames = 12;
      return snap;
    }

    // 7) Mid-range decisions
    if (absDx < 175) {
      const r = this.rand();
      if (r < 0.25 && me.stamina >= 32) {
        if (dirToOpp > 0) snap.right = true;
        else snap.left = true;
        snap.dash = true;
        snap.dashPressed = true;
        return snap;
      }
      if (r < 0.48) {
        snap.up = true;
        snap.special = true;
        snap.specialPressed = true;
        return snap;
      }
      if (r < 0.68) {
        snap.special = true;
        snap.specialPressed = true;
        return snap;
      }
      this.approachFrames = 18;
      if (dirToOpp > 0) snap.right = true;
      else snap.left = true;
      return snap;
    }

    // 8) Long range: zone with projectile or dash in
    const r = this.rand();
    if (r < 0.36) {
      snap.special = true;
      snap.specialPressed = true;
      return snap;
    }
    if (r < 0.62 && me.stamina >= 35) {
      if (dirToOpp > 0) snap.right = true;
      else snap.left = true;
      snap.dash = true;
      snap.dashPressed = true;
      return snap;
    }
    this.approachFrames = 24;
    if (dirToOpp > 0) snap.right = true;
    else snap.left = true;
    return snap;
  }
}
