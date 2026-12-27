import { drawChakraCloak, drawHeldChakra, drawSmoke, drawVortex } from '../content/chakraArt';
import { drawDuelImpact, drawDuelShot, drawDuelSuper, drawRoyalCharge } from '../content/duelSupers';
import { windAssist } from '../content/fighters/kiteFrames';
import { drawBladeBurst, drawFinisher, drawTrace, drawUltimateIntro, drawWeaponShot } from '../content/finisherArt';
import { drawFighterSprite, SPRITE_CENTER_X, SPRITE_FOOT_Y } from '../content/pixelPainter';
import { renderMartialArenaStage, type StageCamera } from '../content/stages/martialArena';
import { assistCost, getFighterHurtbox, getHitboxWorldRect, getProjectileRect } from './combat';
import { CORE_IMPACT, ROYAL_RELEASE, TENSA_LIFT, TENSA_SPLIT, VOLLEY_CLONES, spiralPose, volleyClone } from './finishers';
import { awakenedPose, fighterPalette } from './forms';
import { controlKeys } from './input';
import { echoActor, poseIndex } from './poses';
import type { SpriteBank } from './spriteSheet';
import {
  ASSIST_PER_BAR,
  BURST_FRAMES,
  ENERGY_PER_BAR,
  GROUND_Y,
  LOGIC_HEIGHT,
  LOGIC_WIDTH,
  MAX_ASSIST_GAUGE,
  MAX_ENERGY,
  MAX_STAMINA,
  WORLD_WIDTH,
  type ControlLayoutId,
  type FighterRuntime,
  type MatchState,
  type ProjectileEntity,
  type VfxEntity,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function behindFighters(v: VfxEntity): boolean {
  // Keep the silhouette visible through impact freezes and ground eruptions.
  return v.kind === 'dashAfterimage' || v.kind === 'groundCrack' || v.kind === 'dust' ||
    v.kind === 'flamePillar' || v.kind === 'explosion' || v.kind === 'windVortex' || v.kind === 'crossRift' ||
    v.kind === 'moonBurst' || v.kind === 'skyRift' || v.kind === 'sageCrash' || v.kind === 'tailStorm';
}

function activeSuperTheme(state: MatchState) {
  if (state.superCutIn.active) return state.superCutIn.theme;
  const caster = state.fighters.find((f) => f.currentMove?.ultimate);
  if (caster) return caster.config.theme;
  // The blast can still be visible after the thrower recovers.
  for (const shot of state.projectiles) {
    if (shot.kind === 'beastShuriken' || shot.volley) return 'kite';
    if (shot.kind === 'royalGetsuga') return 'blade';
  }
  for (const effect of state.vfx) {
    if (effect.kind === 'tailStorm') return 'kite';
    if (effect.kind === 'skyRift') return 'blade';
  }
  return null;
}

function overlayRow(state: MatchState, cam: StageCamera, left: number, width: number, rows: number[]): number {
  return rows.find((y) => !state.fighters.some((f) => {
    const x = LOGIC_WIDTH / 2 + (f.x - cam.x) * cam.zoom;
    const feet = LOGIC_HEIGHT / 2 + (f.y - cam.y) * cam.zoom;
    return x + 21 * cam.zoom > left && x - 21 * cam.zoom < left + width &&
      feet > y - 20 && feet - 55 * cam.zoom < y + 14;
  })) ?? rows[0];
}

export function frameFighters(fighters: MatchState['fighters'], previous?: StageCamera): StageCamera {
  const [a, b] = fighters;
  // Enclose hair, extended limbs and feet, not just the two collision boxes.
  const margin = (f: FighterRuntime) => f.config.theme === 'blade' ? 79 : f.config.theme === 'chime' ? 53 : 36;
  let left = Math.min(a.x - margin(a), b.x - margin(b));
  let right = Math.max(a.x + margin(a), b.x + margin(b));
  const headroom = (f: FighterRuntime) => {
    if (f.currentMove?.ultimate === 'skyCore' && f.stateFrame < CORE_IMPACT) return 121;
    if (f.currentMove?.projectiles?.[0]?.kind.endsWith('Shuriken')) return 90;
    return f.config.theme === 'blade' ? 92 : 62;
  };
  let top = Math.min(a.y - headroom(a), b.y - headroom(b));
  for (const fighter of fighters) {
    const ultimate = fighter.currentMove?.ultimate;
    if (fighter.target && fighter.currentMove?.targetRange) {
      left = Math.min(left, fighter.target.x - 48);
      right = Math.max(right, fighter.target.x + 48);
    }
    if (ultimate === 'tensa') {
      const opening = clamp((fighter.stateFrame - TENSA_LIFT) / (TENSA_SPLIT - TENSA_LIFT), 0, 1);
      top = Math.min(top, GROUND_Y - 122 - opening * 80);
    } else if (ultimate === 'royalGetsuga') {
      top = Math.min(top, GROUND_Y - 108 - clamp(fighter.stateFrame - ROYAL_RELEASE + 15, 0, 15) * 2.8);
    } else if (ultimate === 'beastVolley' && fighter.target) {
      for (const index of [0, VOLLEY_CLONES - 1]) {
        const clone = volleyClone(fighter, index);
        left = Math.min(left, clone.x - 39);
        right = Math.max(right, clone.x + 39);
      }
      top = Math.min(top, GROUND_Y - 188);
    } else if (ultimate === 'sageRain') {
      top = Math.min(top, GROUND_Y - 190);
    }
    for (const hit of fighter.currentMove?.hitboxes ?? []) {
      const echo = echoActor(fighter, hit);
      if (!echo) continue;
      left = Math.min(left, echo.x - 36);
      right = Math.max(right, echo.x + 36);
      top = Math.min(top, echo.y - 60);
    }
  }
  const bottom = Math.max(a.y, b.y) + 4;
  const cx = LOGIC_WIDTH / 2;
  const cy = LOGIC_HEIGHT / 2;
  // Leave room for the fixed HUD and the strongest impact shake.
  const inset = 14;
  const safeTop = 64;
  const safeBottom = LOGIC_HEIGHT - 50;
  const fit = Math.min((LOGIC_WIDTH - inset * 2) / (right - left), (safeBottom - safeTop) / (bottom - top));
  const targetZoom = Math.min(1.48, fit * 0.94);
  // Ease inside the safe area, but never let interpolation strand a player offscreen.
  const zoom = previous ? Math.min(fit, previous.zoom + (targetZoom - previous.zoom) * 0.14) : targetZoom;
  const halfWorld = Math.min(WORLD_WIDTH / 2, cx / zoom);
  const targetX = clamp((left + right) / 2, halfWorld, WORLD_WIDTH - halfWorld);
  const feet = Math.max(a.y, b.y);
  const targetY = feet - (78 - Math.min(51, (GROUND_Y - feet) * zoom * 0.5)) / zoom;
  const x = previous ? previous.x + (targetX - previous.x) * 0.18 : targetX;
  const y = previous ? previous.y + (targetY - previous.y) * 0.18 : targetY;
  return {
    x: clamp(x, right - (cx - inset) / zoom, left + (cx - inset) / zoom),
    y: clamp(y, bottom - (safeBottom - cy) / zoom, top + (cy - safeTop) / zoom),
    zoom,
  };
}

export class PixelRenderer {
  private sprites: SpriteBank;
  private cam?: StageCamera;
  private reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(sprites: SpriteBank) {
    this.sprites = sprites;
  }

  resetCamera(): void {
    this.cam = undefined;
  }

  renderMenuBackdrop(ctx: CanvasRenderingContext2D, frameCount: number): void {
    ctx.imageSmoothingEnabled = false;
    const demoCam: StageCamera = {
      x: WORLD_WIDTH * 0.5 + Math.sin(frameCount * 0.008) * 90,
      y: 148,
      zoom: 1.0,
    };
    renderMartialArenaStage(ctx, demoCam, frameCount, null);
  }

  renderMatch(ctx: CanvasRenderingContext2D, state: MatchState, layout: ControlLayoutId = 'classic'): void {
    ctx.imageSmoothingEnabled = false;
    this.cam = frameFighters(state.fighters, state.phase === 'intro' ? undefined : this.cam);

    const impact = state.vfx.find((v) => v.impact && v.frame <= v.impact.stop + 2);
    const decay = impact?.impact ? (1 - (impact.frame - 1) / (impact.impact.stop + 2)) ** 2 : 1;
    const shake = !this.reducedMotion && state.shakeFrames > 0 ? state.shakeIntensity * decay : 0;
    const shakeX = Math.round(impact ? -impact.facing * Math.cos((impact.frame - 1) * 1.56) * shake :
      Math.sin(state.frameCount * 1.9) * shake);
    const shakeY = Math.round(Math.cos((impact?.frame ?? state.frameCount) * 2.3) * shake * 0.7);

    const camWithShake: StageCamera = {
      x: this.cam.x + shakeX,
      y: this.cam.y + shakeY,
      zoom: this.cam.zoom,
    };

    const superTheme = activeSuperTheme(state);

    // 1) Parallax stage
    renderMartialArenaStage(ctx, camWithShake, state.frameCount, superTheme);
    if (superTheme) {
      ctx.fillStyle = 'rgba(6,8,26,0.38)';
      ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);
    }

    // 2) World-space entities
    ctx.save();
    ctx.translate(LOGIC_WIDTH * 0.5, LOGIC_HEIGHT * 0.5);
    ctx.scale(camWithShake.zoom, camWithShake.zoom);
    ctx.translate(-camWithShake.x, -camWithShake.y);

    // Back VFX (afterimages, ground cracks)
    for (const v of state.vfx) {
      if (behindFighters(v)) {
        this.drawVfx(ctx, v, state);
      }
    }

    for (const f of state.fighters) {
      const move = f.currentMove;
      if (move?.track && move.ultimate && move.ultimate !== 'technique') {
        drawDuelSuper(ctx, f, this.sprites, this.reducedMotion);
      } else {
        drawFinisher(ctx, f, state.fighters[f.slot === 0 ? 1 : 0], this.reducedMotion);
      }
      this.drawEchoes(ctx, f);
    }

    // Assists
    for (const a of state.assists) {
      const active = a.frame >= a.config.actionFrame - 2;
      const sprite = this.sprites.getAssistFrame(a.config, active);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(Math.round(a.x - 14), GROUND_Y - 2, 28, 4);
      ctx.translate(Math.round(a.x), Math.round(a.y));
      ctx.scale(a.facing, 1);
      ctx.drawImage(sprite, -SPRITE_CENTER_X, -SPRITE_FOOT_Y);
      ctx.restore();
    }

    // Fighters (draw attacker on top for crisp overlap)
    const drawOrder: FighterRuntime[] =
      state.fighters[0].state === 'attack' && state.fighters[1].state !== 'attack'
        ? [state.fighters[1], state.fighters[0]]
        : [state.fighters[0], state.fighters[1]];

    const spin = spiralPose(state.fighters[0]) ?? spiralPose(state.fighters[1]);
    for (const f of drawOrder) {
      this.drawFighter(ctx, f, state, spin?.angle ?? 0);
    }

    // Projectiles
    for (const p of state.projectiles) {
      this.drawProjectile(ctx, p, state.frameCount);
    }

    // Front VFX (hit sparks, punch flurries, charge vortex)
    for (const v of state.vfx) {
      if (!behindFighters(v)) {
        this.drawVfx(ctx, v, state);
      }
      if (v.impact && v.frame <= 4) {
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.scale(v.facing, 1);
        ctx.rotate(v.kind === 'moonBurst' ? (v.impact.rising ? -1 : 1) : -0.12);
        const reach = 5 + v.impact.stop * 1.65;
        ctx.globalAlpha = (this.reducedMotion ? 0.4 : 1) * (5 - v.frame) / 4;
        ctx.fillStyle = '#fffef2';
        ctx.fillRect(-reach, -1, reach * 2, 2);
        ctx.fillRect(-1, -reach * 0.55, 2, reach * 1.1);
        ctx.restore();
      }
    }

    // Optional debug hitboxes (F1)
    if (state.showHitboxes) {
      this.drawDebugBoxes(ctx, state);
    }

    ctx.restore();

    // 3) Super Freeze Cut-In overlay
    if (state.superCutIn.active) {
      this.drawSuperCutIn(ctx, state);
    }

    // 4) BVN Classic HUD, shout banners, combos & round announcements
    this.drawHud(ctx, state, layout);
    this.drawCombos(ctx, state, camWithShake);
    if (!state.superCutIn.active) this.drawShoutBanners(ctx, state, camWithShake);
    this.drawPhaseAnnouncements(ctx, state);
  }

  private drawEchoes(ctx: CanvasRenderingContext2D, f: FighterRuntime): void {
    if (f.currentMove?.projectiles?.[0]?.kind === 'windShuriken' && f.stateFrame <= 12) {
      for (const dir of [-1, 1]) {
        const pose = windAssist[(Math.floor(f.stateFrame / 3) + (dir === 1 ? 0 : 1)) % 2];
        const sprite = this.sprites.getPoseFrame(f.config, pose, f.useAltPalette, false, true);
        ctx.save();
        ctx.translate(f.x + (11 - dir * 33) * f.facing, f.y);
        ctx.scale(dir * f.facing, 1);
        ctx.globalAlpha = Math.min(0.96, (13 - f.stateFrame) / 4);
        drawFighterSprite(ctx, sprite);
        drawSmoke(ctx, Math.min(f.stateFrame - 1, 12 - f.stateFrame), this.reducedMotion);
        ctx.restore();
      }
    }
    for (const hit of f.currentMove?.hitboxes ?? []) {
      const echo = echoActor(f, hit);
      if (!echo) continue;
      const { x, y, facing, track, age, remaining } = echo;
      const pose = track[poseIndex(track, f.stateFrame)][1];
      const sprite = this.sprites.getPoseFrame(f.config, pose, f.useAltPalette, f.moveAwakened, true);
      const color = f.moveAwakened ? '#ffe77b' : '#d2f2ff';
      ctx.save();
      ctx.fillStyle = 'rgba(6,26,36,0.34)';
      ctx.fillRect(x - 10, GROUND_Y - 1, 20, 2);
      ctx.translate(Math.round(x), Math.round(y));
      ctx.scale(facing, 1);
      if (hit.echo?.drop && !this.reducedMotion && f.stateFrame >= hit.startFrame && f.stateFrame <= hit.endFrame) {
        ctx.fillStyle = 'rgba(123,235,255,0.47)';
        for (let i = 0; i < 6; i++) ctx.fillRect(-14 + i * 9, -57 - (i * 17) % 23, 1.3, 43);
      }
      drawTrace(ctx, track, f.stateFrame, color, this.reducedMotion);
      ctx.globalAlpha = Math.min(0.96, (age + 1) / 3, remaining / 4);
      drawFighterSprite(ctx, sprite);
      drawHeldChakra(ctx, pose, f.stateFrame, this.reducedMotion);
      ctx.globalAlpha = 1;
      drawSmoke(ctx, Math.min(age, remaining), this.reducedMotion);
      ctx.restore();
    }
  }

  private drawFighter(ctx: CanvasRenderingContext2D, f: FighterRuntime, state: MatchState, rotation: number): void {
    const { frameCount } = state;
    // Ground shadow scales with altitude
    const airHeight = Math.max(0, GROUND_Y - f.y);
    const shadowScale = clamp(1 - airHeight / 170, 0.35, 1);
    const shadowW = Math.round(28 * shadowScale);
    ctx.fillStyle = 'rgba(5, 8, 18, 0.48)';
    ctx.fillRect(Math.round(f.x - shadowW / 2), GROUND_Y - 2, shadowW, 4);

    // Burst mode glowing aura behind fighter!
    const aura = f.config.stances ? awakenedPose(f) && (f.currentMove?.id !== 'burst' || f.stateFrame >= 4) : f.burstFrames > 0;
    if (aura) {
      this.drawBurstAura(ctx, f, this.reducedMotion ? 0 : frameCount);
    }

    const sprite = this.sprites.getFighterFrame(
      f.config,
      f.anim,
      f.stateFrame,
      f.useAltPalette,
      awakenedPose(f),
      f.currentMove
    );

    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));
    if (rotation) {
      ctx.translate(0, -24);
      ctx.rotate(rotation);
      ctx.translate(0, 24);
    }
    ctx.scale(f.facing, 1);

    // Invulnerability flicker on wakeup
    if (f.state === 'wakeup' && frameCount % 4 < 2) {
      ctx.globalAlpha = 0.6;
    }

    // The pose stays frozen for the entire stop, the contact light does not.
    const impact = state.vfx.find((v) => v.fighterSlot === f.slot && v.impact && v.frame <= v.impact.stop + 3);
    if (!this.reducedMotion && (impact ? impact.frame <= 2 : f.state === 'hurt' && f.stateFrame <= 2)) {
      ctx.filter = 'brightness(2.4)';
    }
    drawFighterSprite(ctx, sprite);
    ctx.filter = 'none';
    const track = f.currentMove?.track;
    if (track) {
      const [, pose, part] = track[poseIndex(track, f.stateFrame)];
      if (pose.finisher === 'horn') drawRoyalCharge(ctx, pose, f.stateFrame, this.reducedMotion);
      if (part !== 'chakra' || pose.chakra?.kind === 'rasengan') {
        drawHeldChakra(ctx, pose, f.stateFrame, this.reducedMotion, f.vx * f.facing > 1);
      }
    }
    ctx.restore();

    // Pixel Guard Shield arc when blocking
    if (f.state === 'block') {
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2;
      const sx = Math.round(f.x + f.facing * 15);
      const sy = Math.round(f.y - 26);
      ctx.beginPath();
      if (f.facing === 1) {
        ctx.arc(sx - 6, sy, 20, -1.1, 1.1);
      } else {
        ctx.arc(sx + 6, sy, 20, Math.PI - 1.1, Math.PI + 1.1);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBurstAura(ctx: CanvasRenderingContext2D, f: FighterRuntime, frameCount: number): void {
    const cx = Math.round(f.x);
    const cy = Math.round(f.y - 26);
    const pal = f.config.burstPalette;

    ctx.save();
    if (f.config.theme === 'flame') {
      // Surging golden flame tongues + crackling pixel lightning arcs
      for (let i = 0; i < 6; i++) {
        const phase = (frameCount * 0.25 + i * 1.1) % (Math.PI * 2);
        const fx = cx + Math.round(Math.sin(phase * 1.7 + i) * 14);
        const fh = 24 + Math.round(Math.abs(Math.cos(phase)) * 22);
        ctx.fillStyle = i % 2 === 0 ? pal.auraPrimary : '#fb923c';
        ctx.globalAlpha = 0.45;
        ctx.fillRect(fx - 4, f.y - fh, 8, fh);
        ctx.fillStyle = '#fffbeb';
        ctx.globalAlpha = 0.6;
        ctx.fillRect(fx - 2, f.y - Math.round(fh * 0.65), 4, Math.round(fh * 0.55));
      }
      // Crackling arcs every few frames
      if (frameCount % 6 < 3) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1;
        const side = frameCount % 12 < 6 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(cx + side * 14, cy - 18);
        ctx.lineTo(cx + side * 20, cy - 6);
        ctx.lineTo(cx + side * 13, cy + 4);
        ctx.lineTo(cx + side * 19, cy + 16);
        ctx.stroke();
      }
    } else if (f.config.theme === 'star') {
      // Rotating starlight constellation ring + shimmering star motes
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = pal.auraPrimary;
      ctx.beginPath();
      ctx.arc(cx, cy, 26 + Math.sin(frameCount * 0.2) * 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 6; i++) {
        const ang = frameCount * 0.1 + (i * Math.PI) / 3;
        const sx = Math.round(cx + Math.cos(ang) * 22);
        const sy = Math.round(cy + Math.sin(ang) * 28);
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7dd3fc';
        ctx.fillRect(sx - 2, sy, 5, 1);
        ctx.fillRect(sx, sy - 2, 1, 5);
      }
    } else if (f.config.theme === 'kite') {
      ctx.translate(cx, Math.round(f.y));
      ctx.scale(f.facing, 1);
      const cloak = f.currentMove?.id === 'burst' && f.stateFrame < 22;
      drawChakraCloak(ctx, this.reducedMotion ? 0 : f.stateFrame, cloak,
        fighterPalette(f.config, f.useAltPalette, true).outfitShadow);
    } else if (f.config.theme === 'blade') {
      ctx.translate(cx, cy);
      ctx.scale(f.facing, 1);
      for (let i = 0; i < 9; i++) {
        const t = ((frameCount + i * 13) % 54) / 54;
        const x = (i % 2 ? -1 : 1) * (10 + 10 * Math.cos(i + t)) - t * 13;
        const y = 22 - t * 58;
        ctx.globalAlpha = Math.sin(Math.PI * t);
        ctx.fillStyle = i % 3 ? pal.auraPrimary : pal.auraSecondary;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 5);
      }
    } else {
      ctx.translate(cx, cy);
      ctx.fillStyle = pal.auraPrimary;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 8; i++) {
        const t = ((frameCount + 7 * i) % 50) / 50;
        const x = (i % 2 ? 1 : -1) * Math.round(14 + Math.sin(i + t * 4) * 8);
        const y = Math.round(24 - t * 56);
        ctx.fillStyle = i % 3 ? pal.auraPrimary : pal.auraSecondary;
        ctx.fillRect(x, y, 2, 3);
        ctx.fillRect(x - 1, y + 1, 4, 1);
      }
    }
    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity, frameCount: number): void {
    ctx.save();
    if (p.kind === 'royalGetsuga' || p.volley) {
      drawDuelShot(ctx, p, this.reducedMotion);
    } else if (p.kind === 'beam') {
      const rect = getProjectileRect(p);
      const pulse = Math.sin(frameCount * 0.7) * 3;
      const outerH = p.height + pulse;
      const midH = Math.round(outerH * 0.68);
      const coreH = Math.round(outerH * 0.36);

      // Outer radiant halo
      ctx.fillStyle = p.colorPrimary;
      ctx.globalAlpha = 0.68;
      ctx.fillRect(Math.round(rect.x), Math.round(p.y - outerH / 2), Math.round(rect.w), Math.round(outerH));

      // Bright inner plasma
      ctx.fillStyle = p.colorSecondary;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(Math.round(rect.x), Math.round(p.y - midH / 2), Math.round(rect.w), midH);

      // Pure white-hot core
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1;
      ctx.fillRect(Math.round(rect.x), Math.round(p.y - coreH / 2), Math.round(rect.w), coreH);

      // Spiraling energy rings racing down the beam!
      const ringSpacing = 36;
      const travel = (frameCount * 9) % ringSpacing;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let d = travel; d < rect.w; d += ringSpacing) {
        const rx = Math.round(p.x + p.facing * d);
        ctx.beginPath();
        ctx.ellipse(rx, Math.round(p.y), 5, Math.round(outerH * 0.56), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Origin muzzle energy sphere
      ctx.fillStyle = p.colorPrimary;
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y), Math.round(outerH * 0.62), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(Math.round(p.x), Math.round(p.y), Math.round(outerH * 0.34), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'starOrb' && !p.vx && !p.vy) {
      ctx.translate(p.x, p.y);
      ctx.rotate(frameCount * 0.045);
      ctx.strokeStyle = p.colorPrimary;
      ctx.lineWidth = 1;
      ctx.strokeRect(-10, -10, 20, 20);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = p.colorPrimary;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(5, 0);
        ctx.lineTo(-5, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -9, 2, 9);
      }
    } else if (p.kind === 'starOrb') {
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);
      // Meteor streak trail
      ctx.fillStyle = p.colorPrimary;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(cx - p.facing * 20, cy - 3, p.facing * 20, 6);
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.colorPrimary;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 6, cy - 1, 12, 2);
      ctx.fillRect(cx - 1, cy - 6, 2, 12);
    } else if (p.kind === 'groundWave') {
      ctx.translate(p.x, p.y);
      ctx.scale(p.facing, 1);
      ctx.fillStyle = p.colorPrimary;
      ctx.beginPath();
      ctx.moveTo(-28, 8);
      ctx.quadraticCurveTo(-5, 5, 7, -11);
      ctx.lineTo(16, 6);
      ctx.lineTo(10, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-14, 5, 27, 2);
      ctx.fillRect(5, -4, 3, 9);
    } else if (p.kind === 'windBlade') {
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);
      ctx.strokeStyle = p.colorPrimary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx - p.facing * 6, cy, 12, p.facing === 1 ? -1.1 : Math.PI - 1.1, p.facing === 1 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (p.kind === 'shockwave') {
      const progress = 1 - p.life / p.maxLife;
      const cx = Math.round(p.x);
      ctx.globalAlpha = 1 - progress * 0.7;
      ctx.fillStyle = p.colorPrimary;
      ctx.fillRect(Math.round(cx - p.width * 0.5), GROUND_Y - Math.round(p.height * (1 - progress * 0.3)), p.width, Math.round(p.height * (1 - progress * 0.3)));
      ctx.fillStyle = p.colorSecondary;
      ctx.fillRect(Math.round(cx - p.width * 0.35), GROUND_Y - Math.round(p.height * 0.6), Math.round(p.width * 0.7), Math.round(p.height * 0.5));
    } else if (p.kind === 'orb') {
      // Standard Ki blast orb with flaming tail
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);
      ctx.fillStyle = p.colorPrimary;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(cx - p.facing * 18, cy - 5, p.facing * 18, 10);
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.colorSecondary;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const clock = p.impactSfx ? p.maxLife - p.life : frameCount;
      drawWeaponShot(ctx, p, clock, this.reducedMotion);
    }
    ctx.restore();
  }

  private drawVfx(ctx: CanvasRenderingContext2D, v: VfxEntity, state: MatchState): void {
    const t = v.frame / Math.max(1, v.duration);
    const alpha = Math.max(0, 1 - t);
    const cx = Math.round(v.x);
    const cy = Math.round(v.y);

    ctx.save();
    switch (v.kind) {
      case 'dashAfterimage': {
        if (this.reducedMotion || v.fighterSlot === undefined || !v.anim) break;
        const owner = state.fighters[v.fighterSlot];
        const sprite = this.sprites.getFighterFrame(
          owner.config,
          v.anim,
          v.animFrame ?? 0,
          Boolean(v.useAltPalette),
          Boolean(v.burstActive),
          v.move
        );
        ctx.globalAlpha = alpha * 0.48;
        ctx.translate(cx, cy);
        ctx.scale(v.facing, 1);
        drawFighterSprite(ctx, sprite);
        break;
      }
      case 'dashRing': {
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 4 + t * 10 * v.scale, (12 + t * 14) * v.scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'skyRift':
      case 'royalCut':
      case 'sageCrash':
      case 'tailStorm':
        drawDuelImpact(ctx, v, this.reducedMotion);
        break;
      case 'windVortex':
      case 'windCut':
      case 'spiralBurst': {
        ctx.translate(cx, cy);
        drawVortex(ctx, v, t, this.reducedMotion);
        break;
      }
      case 'moonBurst':
      case 'crossRift': {
        ctx.translate(cx, cy);
        drawBladeBurst(ctx, v, t, this.reducedMotion);
        break;
      }
      case 'edgeSpark':
      case 'palmSpark': {
        const edge = v.kind === 'edgeSpark';
        const travel = this.reducedMotion ? 0.3 : 1 - alpha ** 3;
        const weight = v.scale * (0.72 + (v.impact?.stop ?? 3) * 0.058);
        ctx.translate(cx, cy);
        ctx.scale(v.facing * weight, weight);
        ctx.globalAlpha = alpha;
        if (!edge) {
          ctx.strokeStyle = '#fff4b6';
          ctx.lineWidth = 3 * alpha;
          ctx.beginPath();
          ctx.ellipse(0, 0, 6 + travel * 13, 9 + travel * 17, -0.23, -1.95, 1.85);
          ctx.stroke();
        }
        for (let i = 0; i < 10; i++) {
          const len = (i < 2 && edge ? 39 : 9 + (i * 13) % 17) * (0.69 + travel * 0.65);
          const base = t * len * 0.93;
          const w = (edge ? 1.7 : 3.5) * alpha;
          ctx.save();
          ctx.rotate(i < 2 && edge ? Math.PI * i - 0.85 : i * 2.41 - 0.25);
          ctx.fillStyle = i % 3 === 2 ? '#fffce0' : v.color;
          ctx.beginPath();
          ctx.moveTo(base, -w);
          ctx.lineTo(len, 0);
          ctx.lineTo(base, w);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.fillRect(base, -0.42, (len - base) * 0.87, 0.84);
          ctx.restore();
        }
        break;
      }
      case 'hitSpark': {
        ctx.globalAlpha = alpha;
        const r = (6 + t * 16) * v.scale;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + t * 0.5;
          const px = Math.round(cx + Math.cos(ang) * r);
          const py = Math.round(cy + Math.sin(ang) * r);
          ctx.fillStyle = i % 2 === 0 ? v.color : '#ffffff';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
        break;
      }
      case 'blockSpark': {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2;
        const r = (8 + t * 16) * v.scale;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'chargeVortex': {
        // Inward spiraling energy particles converging to palm
        ctx.globalAlpha = Math.min(1, alpha + 0.25);
        for (let i = 0; i < 10; i++) {
          const ang = i * 0.63 + v.frame * 0.35;
          const dist = Math.max(2, (1 - t) * 32 * v.scale);
          const px = Math.round(cx + Math.cos(ang) * dist);
          const py = Math.round(cy + Math.sin(ang) * dist);
          ctx.fillStyle = i % 2 === 0 ? v.color : v.secondaryColor;
          ctx.fillRect(px - 1, py - 1, 3, 3);
        }
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.arc(cx, cy, (4 + t * 6) * v.scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, (2 + t * 3) * v.scale, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'punchFlurry': {
        // Rapid overlapping anime meteor-fist streaks!
        ctx.globalAlpha = Math.min(1, alpha + 0.2);
        for (let i = 0; i < 9; i++) {
          const seed = v.frame * 13 + i * 29;
          const ox = ((seed % 34) - 10) * v.scale * v.facing;
          const oy = (((seed * 7) % 36) - 18) * v.scale;
          const len = (14 + (seed % 14)) * v.scale;
          ctx.fillStyle = i % 2 === 0 ? v.color : v.secondaryColor;
          ctx.fillRect(Math.round(cx + ox - (v.facing === 1 ? len : 0)), Math.round(cy + oy - 1), Math.round(len), 3);
          // Star flash at fist tip
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(cx + ox - 2), Math.round(cy + oy - 2), 4, 4);
        }
        break;
      }
      case 'flamePillar': {
        ctx.globalAlpha = alpha * 0.85;
        const baseW = Math.round((22 + t * 14) * v.scale);
        const h = Math.round((44 + t * 24) * v.scale);
        const baseY = cy + 24;
        for (let layer = 0; layer < 3; layer++) {
          const w = baseW * (1 - layer * 0.3);
          const height = h * (1 - layer * 0.21);
          const sway = Math.sin(v.frame * 0.64 + layer) * 4;
          ctx.fillStyle = layer === 0 ? v.color : layer === 1 ? v.secondaryColor : '#fffce0';
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.45, baseY);
          ctx.lineTo(cx - w * 0.58, baseY - height * 0.68);
          ctx.lineTo(cx - w * 0.2, baseY - height * 0.36);
          ctx.lineTo(cx + sway, baseY - height);
          ctx.lineTo(cx + w * 0.18, baseY - height * 0.57);
          ctx.lineTo(cx + w * 0.65, baseY - height * 0.82);
          ctx.lineTo(cx + w * 0.36, baseY);
          ctx.fill();
        }
        for (let e = 0; e < 4; e++) {
          const ex = cx + Math.round(Math.sin(v.frame * 0.5 + e * 2.1) * baseW * 0.65);
          const ey = baseY - Math.round(h * (0.4 + ((e * 0.22 + t) % 0.8)));
          ctx.fillStyle = e % 2 === 0 ? '#ffffff' : v.secondaryColor;
          ctx.fillRect(ex, ey, 2, 2);
        }
        break;
      }
      case 'starBurst': {
        ctx.globalAlpha = alpha * 0.9;
        const r = (10 + t * 30) * v.scale;
        ctx.strokeStyle = v.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        // 8-ray starlight flash
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4 + t * 0.4;
          const px = Math.round(cx + Math.cos(ang) * r * 1.15);
          const py = Math.round(cy + Math.sin(ang) * r * 1.15);
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : v.color;
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
        break;
      }
      case 'groundCrack': {
        ctx.globalAlpha = alpha;
        const spread = Math.round(32 * v.scale);
        ctx.fillStyle = v.color;
        ctx.fillRect(cx - spread, GROUND_Y - 2, spread * 2, 4);
        // Flying pixel pebbles
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const px = cx + dir * Math.round((6 + i * 5) * (0.4 + t));
          const py = GROUND_Y - Math.round(Math.sin(t * Math.PI) * (16 + i * 4));
          ctx.fillStyle = i % 2 === 0 ? '#94a3b8' : v.secondaryColor;
          ctx.fillRect(px, py, 3, 3);
        }
        break;
      }
      case 'dust': {
        ctx.globalAlpha = alpha * 0.65;
        for (let i = -1; i <= 1; i++) {
          const px = cx + i * Math.round(6 + t * 14);
          const py = cy - Math.round(t * 8);
          ctx.fillStyle = v.color;
          ctx.fillRect(px - 3, py - 3, 6, 6);
        }
        break;
      }
      case 'explosion': {
        ctx.globalAlpha = alpha;
        const r = (10 + t * 26) * v.scale;
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'assistFlash': {
        ctx.globalAlpha = alpha * 0.9;
        const w = Math.round((16 + t * 24) * v.scale);
        ctx.fillStyle = v.color;
        ctx.fillRect(cx - w / 2, 0, w, GROUND_Y);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - w / 4, 0, w / 2, GROUND_Y);
        break;
      }
    }
    ctx.restore();
  }

  private drawSuperCutIn(ctx: CanvasRenderingContext2D, state: MatchState): void {
    const cut = state.superCutIn;
    const progress = 1 - cut.framesLeft / Math.max(1, cut.maxFrames);
    const fighter = state.fighters[cut.slot];
    const awakened = awakenedPose(fighter);
    const palette = fighterPalette(fighter.config, fighter.useAltPalette, awakened);
    const move = fighter.currentMove;
    const intro = move?.track ? Math.max(1, (move.track.find(([, , part]) => part)?.[0] ?? 4) - 3) : 4;
    const sprite = this.sprites.getFighterFrame(
      fighter.config,
      move?.ultimate && !move.track ? 'idle' : fighter.anim,
      intro,
      fighter.useAltPalette,
      awakened,
      move
    );
    if (move?.ultimate || move?.track) {
      drawUltimateIntro(ctx, cut, fighter, this.reducedMotion, sprite, this.sprites.duelPortraits);
      return;
    }

    ctx.save();
    // Dim arena dramatically
    ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
    ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);

    // High-energy anime speedline banner across middle of screen
    const bandY = 84;
    const bandH = 84;
    ctx.fillStyle = '#12152e';
    ctx.fillRect(0, bandY, LOGIC_WIDTH, bandH);
    ctx.fillStyle = palette.auraPrimary;
    ctx.fillRect(0, bandY, LOGIC_WIDTH, 3);
    ctx.fillRect(0, bandY + bandH - 3, LOGIC_WIDTH, 3);

    // Racing pixel speedlines
    for (let i = 0; i < 16; i++) {
      const sy = bandY + 6 + ((i * 19) % (bandH - 12));
      const sx = (((this.reducedMotion ? 0 : state.frameCount * 24) + i * 73) % (LOGIC_WIDTH + 120)) - 120;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : palette.auraSecondary;
      ctx.fillRect(sx, sy, 68 + (i % 4) * 18, i % 3 === 0 ? 2 : 1);
    }

    // Zoomed-in crisp pixel fighter portrait sliding in!
    const slide = this.reducedMotion ? 1 : Math.min(1, progress * 3.5);
    const px = cut.slot === 0 ? Math.round(-20 + slide * 74) : Math.round(LOGIC_WIDTH - 46 - slide * 74);
    ctx.save();
    ctx.translate(px, bandY + 68);
    ctx.scale(cut.slot === 0 ? 2.1 : -2.1, 2.1);
    drawFighterSprite(ctx, sprite);
    ctx.restore();

    // Bold move name banner
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090b12';
    ctx.fillText(cut.moveName, LOGIC_WIDTH * 0.5 + 2, bandY + 46 + 2);
    ctx.fillStyle = palette.auraSecondary;
    ctx.fillText(cut.moveName, LOGIC_WIDTH * 0.5, bandY + 46);

    ctx.font = 'bold 11px "PingFang SC", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cut.fighterName, LOGIC_WIDTH * 0.5, bandY + 66);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D, state: MatchState, layout: ControlLayoutId): void {
    const [p1, p2] = state.fighters;
    const barW = 164;
    const barH = 12;
    const topY = 12;

    // 1) Center Timer
    ctx.save();
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(LOGIC_WIDTH * 0.5 - 20, 7, 40, 26);
    ctx.strokeStyle = '#f5b942';
    ctx.lineWidth = 2;
    ctx.strokeRect(LOGIC_WIDTH * 0.5 - 20, 7, 40, 26);

    const secs = Math.ceil(state.roundTimerFrames / 60);
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.mode !== 'training' && secs <= 15 ? '#fb7185' : '#fef08a';
    ctx.fillText(state.mode === 'training' ? '∞' : String(secs).padStart(2, '0'), LOGIC_WIDTH * 0.5, 25);

    // 2) Draw symmetric P1 (left) and P2 (right) top HUD bars
    this.drawPlayerTopHud(ctx, p1, 14, topY, barW, barH, state.wins[0], 'left');
    this.drawPlayerTopHud(ctx, p2, LOGIC_WIDTH - 14 - barW, topY, barW, barH, state.wins[1], 'right');

    // 3) Bottom 3-bar Energy Meter + Burst countdown
    this.drawEnergyBar(ctx, p1, 14, LOGIC_HEIGHT - 22, 'left', state.frameCount, layout);
    this.drawEnergyBar(ctx, p2, LOGIC_WIDTH - 14 - 142, LOGIC_HEIGHT - 22, 'right', state.frameCount, layout);
    ctx.restore();
  }

  private drawPlayerTopHud(
    ctx: CanvasRenderingContext2D,
    f: FighterRuntime,
    x: number,
    y: number,
    barW: number,
    barH: number,
    wins: number,
    side: 'left' | 'right'
  ): void {
    const hpRatio = clamp(f.hp / f.config.maxHp, 0, 1);
    const delayRatio = clamp(f.displayHp / f.config.maxHp, 0, 1);

    // HP bar frame
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4);
    ctx.fillStyle = '#291522';
    ctx.fillRect(x, y, barW, barH);

    // Red delayed damage trail
    const delayW = Math.round(barW * delayRatio);
    const curW = Math.round(barW * hpRatio);
    ctx.fillStyle = '#ef4444';
    if (side === 'left') {
      ctx.fillRect(x + barW - delayW, y, delayW, barH);
    } else {
      ctx.fillRect(x, y, delayW, barH);
    }

    // Active HP fill (shifts golden -> emerald / crimson at low HP)
    ctx.fillStyle = hpRatio > 0.32 ? (side === 'left' ? '#f59e0b' : '#38bdf8') : '#fb7185';
    if (side === 'left') {
      ctx.fillRect(x + barW - curW, y, curW, barH);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + barW - curW, y, curW, 3);
    } else {
      ctx.fillRect(x, y, curW, barH);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x, y, curW, 3);
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1, y - 1, barW + 2, barH + 2);

    // Name & round win stars
    ctx.font = 'bold 9px "PingFang SC", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    const nameX = side === 'left' ? x : x + barW;
    ctx.fillText(`${side === 'left' ? '1P' : '2P'} ${f.config.name}`, nameX, y + barH + 11);

    // Win pips
    for (let i = 0; i < 2; i++) {
      const pipX = side === 'left' ? x + barW - 10 - i * 11 : x + 4 + i * 11;
      const pipY = y + barH + 4;
      ctx.fillStyle = i < wins ? '#facc15' : '#1e293b';
      ctx.fillRect(pipX, pipY, 7, 7);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(pipX, pipY, 7, 7);
    }

    // Stamina mini bar (Dash / Substitution)
    const stamW = 76;
    const stamY = y + barH + 15;
    const stamX = side === 'left' ? x : x + barW - stamW;
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(stamX - 1, stamY - 1, stamW + 2, 6);
    ctx.fillStyle = f.stamina >= 55 ? '#34d399' : '#64748b';
    ctx.fillRect(stamX, stamY, Math.round(stamW * (f.stamina / MAX_STAMINA)), 4);

    const asstW = 73;
    const asstX = side === 'left' ? stamX + stamW + 8 : stamX - asstW - 8;
    const cost = assistCost(f);
    const assistReady = f.assistGauge >= cost;
    const bars = Math.floor(f.assistGauge / ASSIST_PER_BAR);
    for (let i = 0; i < MAX_ASSIST_GAUGE / ASSIST_PER_BAR; i++) {
      const pos = asstX + (side === 'left' ? i : 2 - i) * 25;
      const filled = Math.round(23 * clamp(f.assistGauge / ASSIST_PER_BAR - i, 0, 1));
      ctx.fillStyle = '#0c1020';
      ctx.fillRect(pos - 1, stamY - 1, 25, 7);
      ctx.fillStyle = '#34405c';
      ctx.fillRect(pos, stamY, 23, 5);
      ctx.fillStyle = i < bars ? f.assistConfig.colorPrimary : '#99a9cc';
      ctx.fillRect(side === 'left' ? pos : pos + 23 - filled, stamY, filled, 5);
    }

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.fillStyle = assistReady ? '#fde047' : '#cbd5e1';
    ctx.fillText(
      `${f.assistConfig.name} ${bars}/3 · ${cost === MAX_ASSIST_GAUGE ? '解围' : '援护'}${cost / ASSIST_PER_BAR}`,
      side === 'left' ? asstX : asstX + asstW,
      stamY + 14,
      asstW
    );
  }

  private drawEnergyBar(
    ctx: CanvasRenderingContext2D,
    f: FighterRuntime,
    x: number,
    y: number,
    side: 'left' | 'right',
    frameCount: number,
    layout: ControlLayoutId
  ): void {
    const segW = 44;
    const segGap = 4;
    const totalW = segW * 3 + segGap * 2;
    const barsFull = Math.floor(f.energy / ENERGY_PER_BAR);

    // Burst timer bar above energy bar when transformed
    if (f.burstFrames > 0) {
      const ratio = f.burstFrames / BURST_FRAMES;
      ctx.fillStyle = '#090b12';
      ctx.fillRect(x, y - 9, totalW, 5);
      ctx.fillStyle = f.config.burstPalette.auraPrimary;
      ctx.fillRect(x, y - 9, Math.round(totalW * ratio), 5);
    }

    for (let i = 0; i < 3; i++) {
      const sx = x + i * (segW + segGap);
      const fill = clamp((f.energy - i * ENERGY_PER_BAR) / ENERGY_PER_BAR, 0, 1);

      ctx.fillStyle = '#0b0e1a';
      ctx.fillRect(sx - 1, y - 1, segW + 2, 11);
      ctx.fillStyle = '#1e253d';
      ctx.fillRect(sx, y, segW, 9);

      if (fill > 0) {
        const isMax = f.energy >= MAX_ENERGY;
        const palette = f.burstFrames ? f.config.burstPalette : f.config.paletteP1;
        ctx.fillStyle = isMax && !this.reducedMotion && frameCount % 12 < 6
          ? '#fef08a'
          : fill >= 1 ? palette.auraPrimary : '#60a5fa';
        ctx.fillRect(sx, y, Math.round(segW * fill), 9);
      }

      ctx.strokeStyle = fill >= 1 ? '#fde68a' : '#475569';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 0.5, y - 0.5, segW + 1, 10);
    }

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.fillStyle = barsFull >= 3 ? '#fef08a' : barsFull >= 1 ? '#e2e8f0' : '#94a3b8';
    let label = `气 ${barsFull}/3`;
    if (f.burstFrames > 0) {
      label = `觉醒 · 气 ${barsFull}/3 · 必杀 1 格`;
    } else if (f.energy >= MAX_ENERGY) {
      const k = controlKeys(layout, f.slot);
      label = `${k.up}/${k.down}+${k.superBtn} 超必杀 · ${k.attack}+${k.jump} 爆气`;
    }
    ctx.fillText(label, side === 'left' ? x : x + totalW, y - (f.burstFrames > 0 ? 12 : 4), totalW);
  }

  private drawCombos(ctx: CanvasRenderingContext2D, state: MatchState, cam: StageCamera): void {
    for (const f of state.fighters) {
      if (f.comboCount < 2) continue;
      const isLeft = f.slot === 0;
      const x = isLeft ? 20 : LOGIC_WIDTH - 20;
      const y = overlayRow(state, cam, isLeft ? x : x - 95, 95, [89, 169]);

      ctx.save();
      ctx.textAlign = isLeft ? 'left' : 'right';
      ctx.font = '900 20px monospace';
      ctx.fillStyle = '#090b12';
      ctx.fillText(`${f.comboCount} HITS!`, x + 2, y + 2);
      ctx.fillStyle = f.comboCount >= 6 ? '#fde047' : isLeft ? '#fb923c' : '#7dd3fc';
      ctx.fillText(`${f.comboCount} HITS!`, x, y);

      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`${f.comboDamage} DMG`, x, y + 12);
      ctx.restore();
    }
  }

  private drawShoutBanners(ctx: CanvasRenderingContext2D, state: MatchState, cam: StageCamera): void {
    for (const b of state.banners) {
      const actor = state.fighters[b.slot];
      const shot = actor.currentMove?.projectiles?.[0];
      // The cut-in already names the move. Keep its overhead silhouette clear until release.
      if (shot?.kind.endsWith('Shuriken') && actor.stateFrame < shot.frame && b.text === actor.currentMove?.displayName) continue;
      const alpha = Math.min(1, b.framesLeft / 14);
      const isLeft = b.slot === 0;
      const x = isLeft ? 16 : LOGIC_WIDTH - 16;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      const tw = Math.max(ctx.measureText(b.text).width, b.subText ? ctx.measureText(b.subText).width * 0.8 : 0) + 16;
      const bx = isLeft ? x : x - tw;
      const y = overlayRow(state, cam, bx, tw, actor.config.stances ? [212, 128, 76] : [212, 128]);

      ctx.fillStyle = 'rgba(10, 14, 28, 0.84)';
      ctx.fillRect(bx, y - 13, tw, b.subText ? 26 : 18);
      ctx.fillStyle = b.color;
      ctx.fillRect(isLeft ? bx : bx + tw - 3, y - 13, 3, b.subText ? 26 : 18);

      ctx.textAlign = isLeft ? 'left' : 'right';
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, isLeft ? bx + 8 : bx + tw - 8, y - 2);
      if (b.subText) {
        ctx.font = 'bold 8px "PingFang SC", sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(b.subText, isLeft ? bx + 8 : bx + tw - 8, y + 9);
      }
      ctx.restore();
    }
  }

  private drawPhaseAnnouncements(ctx: CanvasRenderingContext2D, state: MatchState): void {
    let main = '';
    let sub = '';
    let color = '#fef08a';

    if (state.phase === 'intro') {
      if (state.phaseTimer > 30) {
        main = `ROUND ${state.roundNumber}`;
        sub = 'READY';
      } else {
        main = 'FIGHT!';
        color = '#fb923c';
      }
    } else if (state.phase === 'ko_slowmo') {
      main = state.roundTimerFrames <= 0 ? 'TIME UP!' : 'K.O.!';
      color = '#fb7185';
    } else if (state.phase === 'round_end') {
      const [p1, p2] = state.fighters;
      main = p1.hp > p2.hp ? `${p1.config.name} WINS` : p2.hp > p1.hp ? `${p2.config.name} WINS` : 'DRAW';
      sub = `${state.wins[0]} - ${state.wins[1]}`;
    }

    if (!main) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 32px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#090b12';
    ctx.fillText(main, LOGIC_WIDTH * 0.5 + 3, LOGIC_HEIGHT * 0.46 + 3);
    ctx.fillStyle = color;
    ctx.fillText(main, LOGIC_WIDTH * 0.5, LOGIC_HEIGHT * 0.46);

    if (sub) {
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(sub, LOGIC_WIDTH * 0.5, LOGIC_HEIGHT * 0.46 + 20);
    }
    ctx.restore();
  }

  private drawDebugBoxes(ctx: CanvasRenderingContext2D, state: MatchState): void {
    ctx.save();
    ctx.lineWidth = 1;
    for (const f of state.fighters) {
      const hurt = getFighterHurtbox(f);
      ctx.strokeStyle = '#34d399';
      ctx.strokeRect(hurt.x, hurt.y, hurt.w, hurt.h);

      if (f.state === 'attack' && f.currentMove) {
        ctx.strokeStyle = '#f43f5e';
        for (const hb of f.currentMove.hitboxes) {
          if (f.currentMove.track && f.moveHitIds.has(hb.id) && !state.hitstopFrames) continue;
          if (f.stateFrame >= hb.startFrame && f.stateFrame <= hb.endFrame) {
            const r = getHitboxWorldRect(f, hb);
            ctx.strokeRect(r.x, r.y, r.w, r.h);
          }
        }
      }
    }
    ctx.strokeStyle = '#facc15';
    for (const p of state.projectiles) {
      const r = getProjectileRect(p);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }
}
