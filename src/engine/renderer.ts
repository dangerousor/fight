import { SPRITE_CENTER_X, SPRITE_FOOT_Y } from '../content/pixelPainter';
import { renderMartialArenaStage, type StageCamera } from '../content/stages/martialArena';
import { getFighterHurtbox, getHitboxWorldRect, getProjectileRect } from './combat';
import type { SpriteBank } from './spriteSheet';
import {
  ENERGY_PER_BAR,
  GROUND_Y,
  LOGIC_HEIGHT,
  LOGIC_WIDTH,
  MAX_ASSIST_GAUGE,
  MAX_ENERGY,
  MAX_STAMINA,
  WORLD_WIDTH,
  type FighterRuntime,
  type MatchState,
  type ProjectileEntity,
  type VfxEntity,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class PixelRenderer {
  private sprites: SpriteBank;
  private cam: StageCamera = { x: WORLD_WIDTH * 0.5, y: 150, zoom: 1.05 };

  constructor(sprites: SpriteBank) {
    this.sprites = sprites;
  }

  resetCamera(): void {
    this.cam = { x: WORLD_WIDTH * 0.5, y: 150, zoom: 1.05 };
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

  renderMatch(ctx: CanvasRenderingContext2D, state: MatchState): void {
    ctx.imageSmoothingEnabled = false;
    this.updateCamera(state);

    const shakeX =
      state.shakeFrames > 0 ? Math.round((Math.sin(state.frameCount * 1.9) * state.shakeIntensity)) : 0;
    const shakeY =
      state.shakeFrames > 0 ? Math.round((Math.cos(state.frameCount * 2.3) * state.shakeIntensity * 0.7)) : 0;

    const camWithShake: StageCamera = {
      x: this.cam.x + shakeX,
      y: this.cam.y + shakeY,
      zoom: this.cam.zoom,
    };

    // Determine dramatic background theme during supers
    let superTheme: 'flame' | 'star' | null = state.superCutIn.active ? state.superCutIn.theme : null;
    if (!superTheme) {
      for (const f of state.fighters) {
        if (f.state === 'attack' && f.currentMove?.id === 'super3') {
          superTheme = f.config.theme;
          break;
        }
      }
    }

    // 1) Parallax stage
    renderMartialArenaStage(ctx, camWithShake, state.frameCount, superTheme);

    // 2) World-space entities
    ctx.save();
    ctx.translate(LOGIC_WIDTH * 0.5, LOGIC_HEIGHT * 0.5);
    ctx.scale(camWithShake.zoom, camWithShake.zoom);
    ctx.translate(-camWithShake.x, -camWithShake.y);

    // Back VFX (afterimages, ground cracks)
    for (const v of state.vfx) {
      if (v.kind === 'dashAfterimage' || v.kind === 'groundCrack' || v.kind === 'dust') {
        this.drawVfx(ctx, v, state);
      }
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

    for (const f of drawOrder) {
      this.drawFighter(ctx, f, state.frameCount);
    }

    // Projectiles (beams, comets, star orbs, wind blades)
    for (const p of state.projectiles) {
      this.drawProjectile(ctx, p, state.frameCount);
    }

    // Front VFX (hit sparks, punch flurries, flame pillars, charge vortex)
    for (const v of state.vfx) {
      if (v.kind !== 'dashAfterimage' && v.kind !== 'groundCrack' && v.kind !== 'dust') {
        this.drawVfx(ctx, v, state);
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
    this.drawHud(ctx, state);
    this.drawCombos(ctx, state);
    this.drawShoutBanners(ctx, state);
    this.drawPhaseAnnouncements(ctx, state);
  }

  private updateCamera(state: MatchState): void {
    const [p1, p2] = state.fighters;
    const midX = (p1.x + p2.x) * 0.5;
    const minY = Math.min(p1.y, p2.y);
    const dist = Math.abs(p2.x - p1.x);

    const targetZoom = clamp(1.18 - (dist - 140) * 0.001, 0.78, 1.18);
    const halfViewW = (LOGIC_WIDTH * 0.5) / targetZoom;
    const targetX = clamp(midX, halfViewW + 10, WORLD_WIDTH - halfViewW - 10);
    const targetY = clamp(150 - Math.max(0, GROUND_Y - minY - 40) * 0.35, 118, 152);

    this.cam.x += (targetX - this.cam.x) * 0.16;
    this.cam.y += (targetY - this.cam.y) * 0.16;
    this.cam.zoom += (targetZoom - this.cam.zoom) * 0.14;
  }

  private drawFighter(ctx: CanvasRenderingContext2D, f: FighterRuntime, frameCount: number): void {
    // Ground shadow scales with altitude
    const airHeight = Math.max(0, GROUND_Y - f.y);
    const shadowScale = clamp(1 - airHeight / 170, 0.35, 1);
    const shadowW = Math.round(28 * shadowScale);
    ctx.fillStyle = 'rgba(5, 8, 18, 0.48)';
    ctx.fillRect(Math.round(f.x - shadowW / 2), GROUND_Y - 2, shadowW, 4);

    // Burst mode glowing aura behind fighter!
    if (f.burstFrames > 0) {
      this.drawBurstAura(ctx, f, frameCount);
    }

    const sprite = this.sprites.getFighterFrame(
      f.config,
      f.anim,
      f.stateFrame,
      f.useAltPalette,
      f.burstFrames > 0
    );

    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));
    ctx.scale(f.facing, 1);

    // Invulnerability flicker on wakeup
    if (f.state === 'wakeup' && frameCount % 4 < 2) {
      ctx.globalAlpha = 0.6;
    }

    // Crisp brief bright hit flash without touching the stage background
    if (f.state === 'hurt' && f.stateFrame <= 2) {
      ctx.filter = 'brightness(2.4)';
    }
    ctx.drawImage(sprite, -SPRITE_CENTER_X, -SPRITE_FOOT_Y);
    ctx.filter = 'none';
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
    } else {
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
    }
    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, p: ProjectileEntity, frameCount: number): void {
    ctx.save();
    if (p.kind === 'beam') {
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
    } else if (p.kind === 'comet') {
      // Giant spinning azure-white comet sphere + long starry tail!
      const cx = Math.round(p.x);
      const cy = Math.round(p.y);
      const r = Math.round(p.width * 0.48);

      // Blazing comet tail
      for (let t = 1; t <= 6; t++) {
        ctx.globalAlpha = 0.58 - t * 0.08;
        ctx.fillStyle = t % 2 === 0 ? p.colorSecondary : p.colorPrimary;
        const tx = cx - p.facing * t * 14;
        const tr = Math.max(4, r - t * 4);
        ctx.beginPath();
        ctx.arc(tx, cy + Math.sin(frameCount * 0.5 + t) * 3, tr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer star aura
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.colorPrimary;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fill();

      // White-hot core
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.round(r * 0.62), 0, Math.PI * 2);
      ctx.fill();

      // Orbiting 4-point pixel stars
      for (let i = 0; i < 4; i++) {
        const ang = frameCount * 0.28 + (i * Math.PI) / 2;
        const sx = Math.round(cx + Math.cos(ang) * (r + 5));
        const sy = Math.round(cy + Math.sin(ang) * (r + 5));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 4, sy, 9, 2);
        ctx.fillRect(sx, sy - 4, 2, 9);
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
    } else {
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
        if (!v.fighterId || !v.anim) break;
        const owner = state.fighters.find((f) => f.config.id === v.fighterId);
        if (!owner) break;
        const sprite = this.sprites.getFighterFrame(
          owner.config,
          v.anim,
          v.animFrame ?? 0,
          Boolean(v.useAltPalette),
          Boolean(v.burstActive)
        );
        ctx.globalAlpha = alpha * 0.48;
        ctx.translate(cx, cy);
        ctx.scale(v.facing, 1);
        ctx.drawImage(sprite, -SPRITE_CENTER_X, -SPRITE_FOOT_Y);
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
        // Layered tapering pixel flame spire + rising embers
        for (let seg = 0; seg < 4; seg++) {
          const sw = Math.max(4, Math.round(baseW * (1 - seg * 0.22)));
          const sh = Math.ceil(h / 4);
          const sy = baseY - (seg + 1) * sh;
          const sway = Math.round(Math.sin(v.frame * 0.6 + seg) * 2);
          ctx.fillStyle = v.color;
          ctx.fillRect(cx - Math.round(sw / 2) + sway, sy, sw, sh + 1);
          const iw = Math.max(2, Math.round(sw * 0.52));
          ctx.fillStyle = v.secondaryColor;
          ctx.fillRect(cx - Math.round(iw / 2) + sway, sy + 1, iw, sh);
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
    const sprite = this.sprites.getFighterFrame(
      fighter.config,
      fighter.anim,
      4,
      fighter.useAltPalette,
      fighter.burstFrames > 0 || fighter.currentMove?.id === 'burst'
    );

    ctx.save();
    // Dim arena dramatically
    ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
    ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);

    // High-energy anime speedline banner across middle of screen
    const bandY = 84;
    const bandH = 84;
    ctx.fillStyle = cut.theme === 'flame' ? '#7c1d0c' : '#0c2754';
    ctx.fillRect(0, bandY, LOGIC_WIDTH, bandH);
    ctx.fillStyle = cut.theme === 'flame' ? '#f97316' : '#38bdf8';
    ctx.fillRect(0, bandY, LOGIC_WIDTH, 3);
    ctx.fillRect(0, bandY + bandH - 3, LOGIC_WIDTH, 3);

    // Racing pixel speedlines
    for (let i = 0; i < 16; i++) {
      const sy = bandY + 6 + ((i * 19) % (bandH - 12));
      const sx = ((state.frameCount * 24 + i * 73) % (LOGIC_WIDTH + 120)) - 120;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : cut.theme === 'flame' ? '#fde047' : '#bae6fd';
      ctx.fillRect(sx, sy, 68 + (i % 4) * 18, i % 3 === 0 ? 2 : 1);
    }

    // Zoomed-in crisp pixel fighter portrait sliding in!
    const slide = Math.min(1, progress * 3.5);
    const px = cut.slot === 0 ? Math.round(-20 + slide * 74) : Math.round(LOGIC_WIDTH - 46 - slide * 74);
    ctx.save();
    ctx.translate(px, bandY + 68);
    ctx.scale(cut.slot === 0 ? 2.1 : -2.1, 2.1);
    ctx.drawImage(sprite, -SPRITE_CENTER_X, -SPRITE_FOOT_Y);
    ctx.restore();

    // Bold move name banner
    ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090b12';
    ctx.fillText(cut.moveName, LOGIC_WIDTH * 0.5 + 2, bandY + 46 + 2);
    ctx.fillStyle = cut.theme === 'flame' ? '#fef08a' : '#e0f2fe';
    ctx.fillText(cut.moveName, LOGIC_WIDTH * 0.5, bandY + 46);

    ctx.font = 'bold 11px "PingFang SC", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cut.fighterName, LOGIC_WIDTH * 0.5, bandY + 66);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D, state: MatchState): void {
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
    this.drawPlayerTopHud(ctx, p1, 14, topY, barW, barH, state.wins[0], 'left', state.frameCount);
    this.drawPlayerTopHud(ctx, p2, LOGIC_WIDTH - 14 - barW, topY, barW, barH, state.wins[1], 'right', state.frameCount);

    // 3) Bottom 3-bar Energy Meter + Burst countdown
    this.drawEnergyBar(ctx, p1, 14, LOGIC_HEIGHT - 22, 'left', state.frameCount);
    this.drawEnergyBar(ctx, p2, LOGIC_WIDTH - 14 - 142, LOGIC_HEIGHT - 22, 'right', state.frameCount);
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
    side: 'left' | 'right',
    frameCount: number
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

    // Assist Gauge bar right beside stamina (flashes when ready to press O / 6!)
    const asstW = 68;
    const asstX = side === 'left' ? stamX + stamW + 8 : stamX - asstW - 8;
    const assistReady = f.assistGauge >= MAX_ASSIST_GAUGE;
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(asstX - 1, stamY - 1, asstW + 2, 6);
    ctx.fillStyle = assistReady
      ? frameCount % 16 < 8
        ? '#fef08a'
        : f.assistConfig.colorPrimary
      : '#3b82f6';
    ctx.fillRect(asstX, stamY, Math.round(asstW * (f.assistGauge / MAX_ASSIST_GAUGE)), 4);

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.fillStyle = assistReady ? '#fde047' : '#cbd5e1';
    ctx.fillText(
      assistReady ? `援护 READY [${f.assistConfig.name}]` : `援护 ${f.assistConfig.name}`,
      side === 'left' ? asstX : asstX + asstW,
      stamY + 14
    );
  }

  private drawEnergyBar(
    ctx: CanvasRenderingContext2D,
    f: FighterRuntime,
    x: number,
    y: number,
    side: 'left' | 'right',
    frameCount: number
  ): void {
    const segW = 44;
    const segGap = 4;
    const totalW = segW * 3 + segGap * 2;
    const barsFull = Math.floor(f.energy / ENERGY_PER_BAR);

    // Burst timer bar above energy bar when transformed
    if (f.burstFrames > 0) {
      const ratio = f.burstFrames / 600;
      ctx.fillStyle = '#090b12';
      ctx.fillRect(x, y - 9, totalW, 5);
      ctx.fillStyle = f.config.theme === 'flame' ? '#facc15' : '#7dd3fc';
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
        ctx.fillStyle = isMax
          ? frameCount % 12 < 6
            ? '#fef08a'
            : f.config.theme === 'flame'
              ? '#ff6a2b'
              : '#38bdf8'
          : fill >= 1
            ? f.config.theme === 'flame'
              ? '#f97316'
              : '#38bdf8'
            : '#60a5fa';
        ctx.fillRect(sx, y, Math.round(segW * fill), 9);
      }

      ctx.strokeStyle = fill >= 1 ? '#fde68a' : '#475569';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 0.5, y - 0.5, segW + 1, 10);
    }

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = side === 'left' ? 'left' : 'right';
    ctx.fillStyle = barsFull >= 3 ? '#fef08a' : barsFull >= 1 ? '#e2e8f0' : '#94a3b8';
    const label =
      f.burstFrames > 0
        ? 'BURST ACTIVE!'
        : barsFull >= 3
          ? 'MAX! W+I 超必杀 / J+K 爆气'
          : `QI ${barsFull}/3`;
    ctx.fillText(label, side === 'left' ? x : x + totalW, y - (f.burstFrames > 0 ? 12 : 4));
  }

  private drawCombos(ctx: CanvasRenderingContext2D, state: MatchState): void {
    for (const f of state.fighters) {
      if (f.comboCount < 2) continue;
      const isLeft = f.slot === 0;
      const x = isLeft ? 20 : LOGIC_WIDTH - 20;
      const y = 92;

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

  private drawShoutBanners(ctx: CanvasRenderingContext2D, state: MatchState): void {
    for (const b of state.banners) {
      const alpha = Math.min(1, b.framesLeft / 14);
      const isLeft = b.slot === 0;
      const x = isLeft ? 16 : LOGIC_WIDTH - 16;
      const y = LOGIC_HEIGHT - 54;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 11px "PingFang SC", sans-serif';
      const tw = Math.max(ctx.measureText(b.text).width, b.subText ? ctx.measureText(b.subText).width * 0.8 : 0) + 16;
      const bx = isLeft ? x : x - tw;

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
