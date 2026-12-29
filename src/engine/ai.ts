import { assistCost } from './combat';
import { fighterForm, followFrame, requiredEnergy, signatureFollow } from './forms';
import { createEmptyInput, moveInput } from './input';
import {
  MAX_ENERGY,
  type AiDifficulty,
  type InputSnapshot,
  type MatchState,
  type MoveDef,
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
    if (state.phase !== 'fighting' || state.mode === 'training' || state.hitstopFrames || state.superCutIn.active) {
      return snap;
    }

    const me = state.fighters[slot];
    const opp = state.fighters[slot === 0 ? 1 : 0];
    const prof = PROFILES[state.aiDifficulty];

    const dx = opp.x - me.x;
    const absDx = Math.abs(dx);
    const dirToOpp = dx >= 0 ? 1 : -1;
    const forward = dirToOpp > 0 ? 'right' : 'left';
    const back = dirToOpp > 0 ? 'left' : 'right';
    const { super1, superUp, superDown, specialNeutral } = fighterForm(me.config, me.burstFrames > 0).moves;
    const canReachWithSkill = !me.grounded || absDx <= (specialNeutral.aiRange ?? specialNeutral.echoRange ?? Infinity);
    const canUse = (move: MoveDef) =>
      me.energy >= requiredEnergy(move) && absDx <= (move.aiRange ?? move.targetRange ?? move.echoRange ?? 230) &&
      (!move.groundOnly || me.grounded);
    // Bank early meter for a transformation or a full super; spend freely in danger or when awakened.
    const spendSingle = canUse(super1) &&
      (me.burstFrames > 0 || me.hp <= me.config.maxHp / 2 || opp.hp <= opp.config.maxHp / 4);
    const useSuper = () => {
      const high = canUse(superUp);
      const low = canUse(superDown);
      snap.up = high && (!low || !opp.grounded || this.rand() < 0.5);
      snap.down = low && !snap.up;
      snap.superBtn = snap.superPressed = true;
      return snap;
    };

    // 1) Emergency substitution when getting combo'd
    if (me.state === 'hurt' && me.stamina >= 55 && opp.comboCount >= 2) {
      if (this.rand() < prof.subChance * 0.25) {
        snap.dash = true;
        snap.dashPressed = true;
        return snap;
      }
    }

    if ((me.state === 'hurt' || (me.state === 'block' && me.stunFrames > 0)) &&
        me.assistGauge >= assistCost(me) && this.rand() < prof.assistChance * 0.04) {
      snap.assist = snap.assistPressed = true;
      return snap;
    }

    if (me.state === 'attack' && me.currentMove) {
      const m = me.currentMove;
      if (m.superFreezeFrames) return snap;
      const next = signatureFollow(me);
      if (next && this.rand() < prof.comboCancelChance) {
        return { ...snap, ...moveInput(next, forward) };
      }
      if (me.stateFrame === followFrame(m) &&
          this.rand() < prof.comboCancelChance) {
        if (!opp.grounded) snap.up = true;
        else if (absDx < 55) snap[back] = true;
        else if (absDx < 158) snap[forward] = true;
        else snap.down = true;
        snap.special = snap.specialPressed = true;
        return snap;
      }
      if (me.assistLinkFrames && opp.state === 'hurt') {
        snap[forward] = true;
        snap.special = snap.specialPressed = true;
        return snap;
      }
      if (!me.moveConnected || me.stateFrame < (m.cancelStart ?? 0) ||
          me.stateFrame > (m.cancelEnd ?? m.totalFrames)) return snap;
      if (m.id === 'upAttack' && !me.grounded && opp.state === 'hurt') {
        snap.jump = snap.jumpPressed = true;
      } else if (m.id === 'airAttack' || m.id === 'airFollow') {
        if (this.rand() < prof.comboCancelChance) {
          snap.attack = snap.attackPressed = true;
          snap.down = m.id === 'airFollow';
        } else {
          snap.special = snap.specialPressed = true;
        }
      } else if ((m.nextComboMove || me.comboResume) && this.rand() < prof.comboCancelChance) {
        if (m.id === 'light2' && state.assists.some((a) => a.ownerSlot === slot && !a.triggered)) return snap;
        const route = this.rand();
        if (m.id === 'light2' && route < 0.35) {
          snap[route < 0.22 ? forward : 'down'] = true;
          snap.special = snap.specialPressed = true;
        } else {
          snap.attack = snap.attackPressed = true;
          snap.up = m.id === 'light2' && route < 0.68;
          if (m.id === 'light3' && route < 0.5) snap[forward] = true;
          if (m.id === 'light4' && route < 0.4) snap[back] = true;
          if (m.id === 'light1' && me.assistGauge >= assistCost(me) && route < prof.assistChance) {
            snap.assist = snap.assistPressed = true;
          }
        }
      } else if (m.launcherCancelFrame && me.stateFrame >= m.launcherCancelFrame && this.rand() < prof.comboCancelChance) {
        snap.up = snap.attack = snap.attackPressed = true;
      } else if (!m.nextComboMove && (spendSingle || canUse(superUp) || canUse(superDown)) && this.rand() < prof.superChance) {
        return useSuper();
      }
      return snap;
    }

    if (!me.grounded && opp.state === 'hurt' && absDx < 56 && Math.abs(me.y - opp.y) < 35) {
      snap.attack = snap.attackPressed = true;
      return snap;
    }

    // Ongoing block / move timers
    if (this.holdBlockFrames > 0) {
      this.holdBlockFrames -= 1;
      snap.down = true;
      return snap;
    }

    if (me.state === 'block' && me.motion.downFrames && !me.stunFrames && absDx < 68) {
      snap[forward] = true;
      snap.special = snap.specialPressed = true;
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
    if (me.grounded && me.energy >= MAX_ENERGY && me.burstFrames <= 0 &&
        (absDx > 95 || opp.state === 'knockdown') && this.rand() < 0.35) {
      snap.attack = true;
      snap.jump = true;
      snap.attackPressed = true;
      snap.jumpPressed = true;
      return snap;
    }

    // 4) Call assist if ready
    if (me.assistGauge >= assistCost(me) && absDx < 220 && this.rand() < prof.assistChance) {
      snap.assist = true;
      snap.assistPressed = true;
      return snap;
    }

    // 5) Super move when opponent is within effective range
    if (me.grounded && (canUse(superUp) || canUse(superDown)) && this.rand() < prof.superChance * 0.45) {
      return useSuper();
    }
    if (me.grounded && spendSingle && this.rand() < prof.superChance * 0.35) {
      snap.superBtn = snap.superPressed = true;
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
      if (r < prof.aggressiveness * 0.13 && me.grounded) {
        // Start the same two-step down, forward + skill command as a player.
        snap.down = true;
        return snap;
      }
      if (r < prof.aggressiveness * 0.62) {
        snap.attack = true;
        snap.attackPressed = true;
        return snap;
      }
      if (r < prof.aggressiveness * 0.85) {
        snap[r < prof.aggressiveness * 0.72 ? back : 'down'] = true;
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
        snap[absDx < 95 ? forward : 'up'] = true;
        snap.special = true;
        snap.specialPressed = true;
        return snap;
      }
      if (r < 0.68 && canReachWithSkill) {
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
    if (r < 0.36 && canReachWithSkill) {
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
