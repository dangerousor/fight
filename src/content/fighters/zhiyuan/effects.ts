import { VOLLEY_CLONES, VOLLEY_SCALE, volleyClone, volleyPoint } from '../../../engine/finishers';
import { poseIndex } from '../../../engine/poses';
import type { SpriteBank } from '../../../engine/spriteSheet';
import { GROUND_Y, type FighterRuntime, type ProjectileEntity, type VfxEntity } from '../../../engine/types';
import { arc, ease, fragments, glow, ice, impactOrigin, turn, unit, white } from '../../duelSupers';
import { ellipse, glint, polygon } from '../../finisherArt';
import { drawFighterSprite } from '../../pixelPainter';
import { drawChakraCloak, drawShuriken, drawSmoke, windBlades } from './chakraArt';
import { tailBlades, volleyPoses } from './frames';

type Ink = CanvasRenderingContext2D;

function drawTailStar(c: Ink, index: number, r: number, clock: number) {
  if (index === VOLLEY_CLONES || index === 3) {
    drawShuriken(c, index === VOLLEY_CLONES ? 'windShuriken' : 'lavaShuriken', r, r * 0.65, clock);
    return;
  }
  const [color, light] = tailBlades[index];
  glow(c, 0, 0, r * 1.91, color, 0.86);
  arc(c, color, r * 1.18, r * 0.86, clock * 0.14 + index, 1.4);
  arc(c, light, r * 1.21, r * 0.9, clock * 0.14 + index + Math.PI, 0.9);
  windBlades(c, r, r * 0.68, clock + index * 2, color);
  const core = r * 0.42;
  ellipse(c, light, 0, 0, core + 0.8, core + 0.8);
  ellipse(c, index === 7 ? '#150924' : color, 0, 0, core, core);
  for (let j = 0; j < 8; j++) {
    const a = clock * 0.1 + j * 2.4;
    const x = Math.cos(a) * core * 0.72, y = Math.sin(a) * core * 0.72;
    const ink = j % 3 ? light : '#15376d';
    switch (index) {
      case 0: arc(c, j % 2 ? light : '#633321', core * (0.23 + 0.1 * j), core * 0.69, a, 1); break;
      case 1: polygon(c, ink, x - 2, y + 3, x, y - 7, x + 3, y - 11, x + 1, y + 3); break;
      case 2: arc(c, light, core * 0.91, core * (0.22 + 0.1 * j), a, 0.76); break;
      case 4: ellipse(c, j % 2 ? color : light, x, y - 4, 3, 4); break;
      case 5: ellipse(c, light, x, y, 1 + j % 3, 1 + j % 3, 0, 0.76); break;
      case 6: polygon(c, ink, x - 3, y, x, y - 1.8, x + 3, y, x, y + 1.8); break;
      case 7: arc(c, color, core * 0.88, core * 0.94, a, 0.45); break;
    }
  }
  glint(c, -core * 0.33, -core * 0.34, core * 0.55);
}

function drawFormation(c: Ink, f: FighterRuntime, sprites: SpriteBank, still: boolean) {
  for (const shot of f.currentMove?.projectiles ?? []) {
    const index = shot.volleyIndex;
    if (index === undefined || index === VOLLEY_CLONES) continue;
    const clone = volleyClone(f, index);
    const age = f.stateFrame - shot.frame;
    if (clone.age < 0 || age >= 13) continue;
    const pose = clone.age < 11 ? volleyPoses.rise : age < -4 ? volleyPoses.hold :
      age < 0 ? volleyPoses.windup : age < 5 ? volleyPoses.cast : volleyPoses.exit;
    c.save();
    c.translate(clone.x, clone.y);
    c.scale(clone.facing * VOLLEY_SCALE, VOLLEY_SCALE);
    c.globalAlpha = unit((13 - age) / 7);
    glow(c, 0, -22, 40, '#ffae16', 0.55);
    drawFighterSprite(c, sprites.getPoseFrame(f.config, pose, f.useAltPalette, true, true));
    if (clone.age < 6 || age >= 6) drawSmoke(c, clone.age < 6 ? clone.age : age - 6, still);
    if (clone.age >= 11 && age < 0) {
      c.translate(pose.hand[0], pose.hand[1] - 16);
      const r = shot.width * 0.5 / VOLLEY_SCALE * ease((clone.age - 10) / 14);
      drawTailStar(c, index, r, still ? 0 : f.stateFrame);
    }
    c.restore();
  }
}

export function drawFormationSuper(c: Ink, f: FighterRuntime, sprites: SpriteBank, still: boolean) {
  const move = f.currentMove;
  if (!move?.track) return;
  const frame = f.stateFrame;
  const pose = move.track[poseIndex(move.track, frame)][1];
  if (move.ultimate === 'beastVolley') drawFormation(c, f, sprites, still);
  if (f.target && (move.ultimate === 'sageRain' || move.ultimate === 'beastVolley')) {
    const finalShot = move.projectiles?.at(-1);
    const last = finalShot ? finalShot.frame + finalShot.lifeFrames - 2 : move.hitboxes[move.hitboxes.length - 1].endFrame;
    if (frame <= last) {
      ellipse(c, ice, f.target.x, GROUND_Y, 42, 5, 0, 1.5);
      ellipse(c, white, f.target.x, GROUND_Y, still ? 32 : 42 - 26 * frame / last, 3, 0, 0.87);
    }
  }
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.facing, 1);
  if (pose.finisher === 'sixPaths') {
    if (pose.kurama && !still) c.scale(1.3, 1.3);
    drawChakraCloak(c, still ? 0 : frame, Boolean(pose.kurama), '#ffac1a');
  }
  c.restore();
}

export function drawVolley(c: Ink, p: ProjectileEntity, _frame: number, still: boolean) {
  if (!p.volley) return;
  const age = p.maxLife - p.life - 1;
  let x = p.x, y = p.y;
  const trail = p.volley.index === VOLLEY_CLONES ? 10 : 8;
  for (let i = 1; !still && i <= Math.min(trail, age); i++) {
    const prev = volleyPoint(p.volley, age - i);
    c.strokeStyle = p.colorPrimary;
    c.lineWidth = (trail + 1 - i) * p.width / 25;
    c.globalAlpha = (trail + 1 - i) / (trail + 3);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(...prev);
    c.stroke();
    c.strokeStyle = white;
    c.lineWidth *= 0.22;
    c.stroke();
    [x, y] = prev;
  }
  c.globalAlpha = 1;
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  drawTailStar(c, p.volley.index, p.width / 2, still ? 0 : age);
}

export function drawSpiralKick(c: Ink, v: VfxEntity, t: number, still: boolean) {
  impactOrigin(c, v, t, still);
  const lift = still ? 0.45 : ease(t);
  c.rotate(-0.88);
  glow(c, 0, 0, 44, v.color, 0.62);
  for (let i = 0; i < 3; i++) {
    const r = 10 + lift * (14 + i * 10);
    const spin = lift * 3 + i * 2;
    const x = (i - 1) * 14 * lift;
    c.save();
    c.translate(x, 0);
    arc(c, v.color, r * 0.52, r, spin, (1 - t) * 5);
    arc(c, white, r * 0.52, r, spin + 0.18, (1 - t) * 1.7);
    c.restore();
  }
  if (still) return;
  for (let i = -3; i <= 3; i++) {
    const x = (72 - Math.abs(i) * 10) * lift;
    const y = i * lift * 11;
    polygon(c, i % 2 ? v.color : white, x - 37 * (1 - t), y * 0.5 - 2, x, y, x - 27 * (1 - t), y * 0.5 + 2);
  }
}

function spiralImpact(c: Ink, t: number, storm: boolean, still: boolean) {
  const open = ease(t * 2.5);
  const r = (storm ? 105 : 86) * open;
  glow(c, 0, -r * 0.5, r * 1.52, ice, 0.83);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.globalAlpha *= 0.69;
  if (storm) {
    for (let i = 0; i <= VOLLEY_CLONES; i++) {
      const x = Math.sin(t * 5 + i * turn / 9) * r;
      c.fillStyle = i === VOLLEY_CLONES ? ice : tailBlades[i][0];
      c.beginPath();
      c.moveTo(-r * 0.26, 0);
      c.bezierCurveTo(x * 1.47, -r * 0.68, -x * 1.8, -r * 1.46, x * 1.7, -r * 2.46);
      c.bezierCurveTo(-x * 0.87, -r * 1.43, x * 2.09, -r, r * 0.16, 0);
      c.fill();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 6;
      ellipse(c, i % 2 ? '#1e92ff' : ice, 0, -r * 0.52, r, r * 0.43, a + t * 3, 6);
    }
  }
  c.restore();
  for (let i = 0; i < 8; i++) {
    const radius = r * (0.79 + Math.sin((i + 0.7) * 0.59) * 0.43);
    c.save();
    c.translate(0, -r * (0.19 + i * (storm ? 0.22 : 0.12)));
    c.rotate(-0.16);
    arc(c, i % 3 ? ice : white, radius, r * 0.21, t * 11 + i, 3);
    arc(c, white, radius * 1.12, r * 0.23, t * 11 + i + 2.7, 1.3);
    c.restore();
  }
  if (storm && !still) {
    for (let i = 0; i < 31; i++) {
      const u = (t * 1.9 + i * 0.37) % 1;
      const a = i * 2.41 + t * 5;
      const x = Math.cos(a) * r * (0.46 + u * 0.79), y = -u * r * 2.22;
      polygon(c, i % 3 ? white : ice, x, y + 6, x + Math.sin(a) * 17, y - 17, x + 2, y);
    }
  }
  ellipse(c, white, 0, 0, r * 1.57, r * 0.17, 0, 1.6);
  if (!still) fragments(c, ice, t, 119);
}

export function drawSpiralImpact(c: Ink, v: VfxEntity, t: number, still: boolean) {
  impactOrigin(c, v, t, still);
  c.translate(0, Math.min(GROUND_Y - v.y, 48));
  spiralImpact(c, still ? 0.38 : t, v.kind === 'tailStorm', still);
}
