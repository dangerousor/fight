import { ROYAL_RELEASE, TENSA_LIFT, TENSA_SPLIT } from '../../../engine/finishers';
import { poseIndex } from '../../../engine/poses';
import { GROUND_Y } from '../../../engine/types';
import { drawBladeAction, drawBladeBurst, drawBladeSuper, drawGetsuga, drawMoonFracture, drawRoyalCharge, drawRoyalImpact, drawRoyalWave } from './effects';
import { bodyBounds, type FighterArt } from '../module';
import { paint } from './pose';
import { drawBladeCut } from './sweep';

export const art: FighterArt = {
  model: { kind: 'poses', paint, borrowsOutfit: (pose) => pose.finisher === 'horn' },
  awakenedPreview: { x: -3, scale: 0.77 },
  portrait(f) {
    const borrowsOutfit = f.currentMove?.ultimate === 'royalGetsuga';
    return { tile: f.moveAwakened || borrowsOutfit ? 1 : 0, motif: 'slash', borrowsOutfit };
  },
  bounds(f) {
    const view = bodyBounds(f, 79, 92);
    if (f.currentMove?.ultimate === 'tensa') {
      const opening = Math.min(1, Math.max(0, (f.stateFrame - TENSA_LIFT) / (TENSA_SPLIT - TENSA_LIFT)));
      view.top = Math.min(view.top, GROUND_Y - 122 - opening * 80);
    } else if (f.currentMove?.ultimate === 'royalGetsuga') {
      view.top = Math.min(view.top, GROUND_Y - 108 - Math.max(0, Math.min(15, f.stateFrame - ROYAL_RELEASE + 15)) * 2.8);
    }
    return view;
  },
  stageShots: ['royalGetsuga'],
  stageImpacts: ['skyRift'],
  shots: {
    bladeWave: drawGetsuga, blackGetsuga: drawGetsuga, getsugaCross: drawGetsuga,
    royalGetsuga: drawRoyalWave,
  },
  impacts: {
    bladeCut: drawBladeCut, moonBurst: drawBladeBurst, moonFracture: drawMoonFracture, crossRift: drawBladeBurst,
    royalCut: drawRoyalImpact, skyRift: drawRoyalImpact,
  },
  action(c, f, _opponent, still) {
    if (f.currentMove?.ultimate && f.currentMove.ultimate !== 'technique') drawBladeSuper(c, f, still);
    else drawBladeAction(c, f, still);
  },
  overlay(c, f, still) {
    const track = f.currentMove?.track;
    if (!track) return;
    const pose = track[poseIndex(track, f.stateFrame)][1];
    if (pose.finisher === 'horn') drawRoyalCharge(c, pose, f.stateFrame, still);
  },
  aura(ctx, f, frameCount) {
    const cx = Math.round(f.x);
    const cy = Math.round(f.y - 26);
    const pal = f.config.burstPalette;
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
  },
};
