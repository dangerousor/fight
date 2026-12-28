import { VOLLEY_CLONES, volleyClone } from '../../../engine/finishers';
import { fighterPalette } from '../../../engine/forms';
import { echoActor, poseIndex } from '../../../engine/poses';
import type { SpriteBank } from '../../../engine/spriteSheet';
import { GROUND_Y, type FighterRuntime } from '../../../engine/types';
import { drawChakraCloak, drawHeldChakra, drawShurikenShot, drawSmoke, drawVortex } from './chakraArt';
import { drawFormationSuper, drawSpiralImpact, drawSpiralKick, drawVolley } from './effects';
import { drawTrace } from '../../finisherArt';
import { drawFighterSprite } from '../../pixelPainter';
import { bodyBounds, type FighterArt } from '../module';
import { windAssist } from './frames';
import { paint } from './pose';

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: (pose) => pose.finisher === 'sixPaths' },
  portrait(f) {
    const borrowsOutfit = f.currentMove?.ultimate === 'beastVolley';
    const tile = borrowsOutfit ? 5 : f.currentMove?.id === 'burst' ? 3 : !f.moveAwakened ? 2 : f.currentMove?.id === 'super1' ? 4 : 5;
    return { tile, motif: 'flare', borrowsOutfit };
  },
  bounds(f) {
    const view = bodyBounds(f, 36, f.currentMove?.projectiles?.[0]?.kind.endsWith('Shuriken') ? 90 : 62);
    if (f.currentMove?.ultimate === 'beastVolley' && f.target) {
      for (const index of [0, VOLLEY_CLONES - 1]) {
        const clone = volleyClone(f, index);
        view.left = Math.min(view.left, clone.x - 39);
        view.right = Math.max(view.right, clone.x + 39);
      }
      view.top = Math.min(view.top, GROUND_Y - 188);
    } else if (f.currentMove?.ultimate === 'sageRain') {
      view.top = Math.min(view.top, GROUND_Y - 190);
    }
    return view;
  },
  stageShots: ['beastShuriken', 'tailedShuriken'],
  stageImpacts: ['tailStorm'],
  shots: {
    windShuriken: drawShurikenShot, lavaShuriken: drawShurikenShot, beastShuriken: drawShurikenShot,
    tailedShuriken: drawVolley,
  },
  impacts: {
    windVortex: drawVortex, windCut: drawVortex, spiralBurst: drawVortex, spiralKick: drawSpiralKick,
    tailStorm: drawSpiralImpact, sageCrash: drawSpiralImpact,
  },
  aura(c, f, _frame, still) {
    c.translate(Math.round(f.x), Math.round(f.y));
    c.scale(f.facing, 1);
    const cloak = f.currentMove?.id === 'burst' && f.stateFrame < 22;
    drawChakraCloak(c, still ? 0 : f.stateFrame, cloak, fighterPalette(f.config, f.useAltPalette, true).outfitShadow);
  },
  action(c, f, _opponent, still, sprites) {
    const move = f.currentMove;
    if (move?.ultimate && move.ultimate !== 'technique') {
      drawFormationSuper(c, f, sprites, still);
    } else if (move?.track && move.id !== 'burst') {
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.facing, 1);
      const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened);
      drawTrace(c, move.track, f.stateFrame, move.projectiles?.[0]?.colorPrimary ?? p.auraPrimary, still);
      c.restore();
    }
    drawEchoes(c, f, sprites, still);
  },
  overlay(c, f, still) {
    const track = f.currentMove?.track;
    if (!track) return;
    const [, pose, part] = track[poseIndex(track, f.stateFrame)];
    if (part !== 'chakra' || pose.chakra?.kind === 'rasengan') {
      drawHeldChakra(c, pose, f.stateFrame, still, f.vx * f.facing > 1);
    }
  },
};

function drawEchoes(ctx: CanvasRenderingContext2D, f: FighterRuntime, sprites: SpriteBank, still: boolean): void {
  if (f.currentMove?.projectiles?.[0]?.kind === 'windShuriken' && f.stateFrame <= 12) {
    for (const dir of [-1, 1]) {
      const pose = windAssist[(Math.floor(f.stateFrame / 3) + (dir === 1 ? 0 : 1)) % 2];
      const sprite = sprites.getPoseFrame(f.config, pose, f.useAltPalette, false, true);
      ctx.save();
      ctx.translate(f.x + (11 - dir * 33) * f.facing, f.y);
      ctx.scale(dir * f.facing, 1);
      ctx.globalAlpha = Math.min(0.96, (13 - f.stateFrame) / 4);
      drawFighterSprite(ctx, sprite);
      drawSmoke(ctx, Math.min(f.stateFrame - 1, 12 - f.stateFrame), still);
      ctx.restore();
    }
  }
  for (const hit of f.currentMove?.hitboxes ?? []) {
    const echo = echoActor(f, hit);
    if (!echo) continue;
    const { x, y, facing, track, age, remaining } = echo;
    const pose = track[poseIndex(track, f.stateFrame)][1];
    const sprite = sprites.getPoseFrame(f.config, pose, f.useAltPalette, f.moveAwakened, true);
    const color = f.moveAwakened ? '#ffe77b' : '#d2f2ff';
    ctx.save();
    ctx.fillStyle = 'rgba(6,26,36,0.34)';
    ctx.fillRect(x - 10, GROUND_Y - 1, 20, 2);
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing, 1);
    if (hit.echo?.drop && !still && f.stateFrame >= hit.startFrame && f.stateFrame <= hit.endFrame) {
      ctx.fillStyle = 'rgba(123,235,255,0.47)';
      for (let i = 0; i < 6; i++) ctx.fillRect(-14 + i * 9, -57 - (i * 17) % 23, 1.3, 43);
    }
    drawTrace(ctx, track, f.stateFrame, color, still);
    ctx.globalAlpha = Math.min(0.96, (age + 1) / 3, remaining / 4);
    drawFighterSprite(ctx, sprite);
    drawHeldChakra(ctx, pose, f.stateFrame, still);
    ctx.globalAlpha = 1;
    drawSmoke(ctx, Math.min(age, remaining), still);
    ctx.restore();
  }
}
