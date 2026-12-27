import { getHitboxWorldRect, getProjectileRect } from '../engine/combat';
import { ROYAL_RELEASE, SHELL_BREAK, VOLLEY_CLONES, VOLLEY_SCALE, volleyClone, volleyPoint } from '../engine/finishers';
import { poseIndex } from '../engine/poses';
import type { SpriteBank } from '../engine/spriteSheet';
import { GROUND_Y, type FighterPose, type FighterRuntime, type ProjectileEntity, type VfxEntity } from '../engine/types';
import { drawChakraCloak, drawShuriken, drawSmoke, halo, windBlades } from './chakraArt';
import { tailBlades, volleyPoses } from './fighters/kiteFrames';
import { drawTrace, ellipse, glint, polygon } from './finisherArt';
import { drawFighterSprite } from './pixelPainter';

type Ink = CanvasRenderingContext2D;
const turn = 2 * Math.PI;
const white = '#fff9e9', red = '#ff1c44', dark = '#0b0615', ice = '#86faff';
const unit = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => 1 - (1 - unit(value)) ** 3;

function glow(c: Ink, x: number, y: number, radius: number, color: string, alpha: number) {
  c.save();
  c.translate(x, y);
  c.globalAlpha *= alpha;
  halo(c, radius, color);
  c.restore();
}

function arc(c: Ink, color: string, radius: number, height: number, angle: number, width: number) {
  c.beginPath();
  c.ellipse(0, 0, radius, height, 0, angle, angle + 2.4);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function fragments(c: Ink, color: string, t: number, reach: number) {
  for (let i = 0; i < 23; i++) {
    const x = Math.sin(i * 2.41) * reach * (0.18 + t) * (0.5 + i % 5 * 0.14);
    const y = -Math.abs(Math.cos(i * 1.6)) * Math.sin(Math.PI * t) * reach * 0.79;
    polygon(c, i % 4 ? color : white, x - 3, y + 2, x + 1, y - 5, x + 3, y);
    polygon(c, dark, x - 3, y + 2, x + 3, y, x + 2, y + 3);
  }
}

function drawTensa(c: Ink, f: FighterRuntime, pose: FighterPose, still: boolean) {
  if (!f.target || !f.currentMove) return;
  const frame = f.stateFrame;
  const split = frame - SHELL_BREAK;
  if (split >= 0 && split < 16 && pose.edge) {
    c.save();
    c.translate(f.x + f.facing * pose.hand[0], f.y + pose.hand[1]);
    c.globalAlpha = 1 - split / 16;
    if (!still) fragments(c, '#c9efff', split / 16, 51);
    glint(c, 0, -19, 24 - split);
    c.restore();
  }
  for (const hit of f.currentMove.hitboxes) {
    const age = frame - hit.startFrame;
    if (age < -12 || age > 21) continue;
    const rect = getHitboxWorldRect(f, hit);
    const x = rect.x + rect.w / 2, y = rect.y + rect.h;
    const w = rect.w / 2, h = rect.h;
    c.save();
    c.translate(x, y);
    c.scale(f.facing, 1);
    const fade = 1 - unit((age - 5) / 17);
    c.globalAlpha = fade;
    ellipse(c, ice, 0, 0, w, 4, 0, 1.6);
    if (age < 0) {
      const from = (f.x - x) * f.facing;
      const to = from * (1 - ease((age + 12) / 12));
      polygon(c, ice, from, 0, to, -3, to + 4, 0, to, 1);
      glint(c, to, -2, 7);
    } else if (!hit.knockdown) {
      glow(c, 0, -h * 0.5, h * 0.65, ice, 0.7);
      for (const [bend, color] of [[1, '#2385cb'], [0.88, white], [0.54, '#77eaff']] as const) {
        c.beginPath();
        c.moveTo(-w, 0);
        c.bezierCurveTo(w * 1.8 * bend, -h * 0.15, w * bend, -h * 0.66, w * 0.24, -h);
        c.bezierCurveTo(w * 0.21, -h * 0.64, -w * 0.27, -h * 0.33, -w, 0);
        c.fillStyle = color;
        c.fill();
      }
      if (!still) fragments(c, ice, age / 22, w * 1.43);
    } else {
      const color = '#1798ff';
      glow(c, 0, -h * 0.45, h * 0.68, color, 0.74);
      for (let i = -3; i <= 3; i++) {
        const dx = w * i / 3;
        const top = -h * (1 - Math.abs(i) * 0.09);
        polygon(c, i % 2 ? color : white, dx - 9 * fade, 0, dx * 0.75, top, dx + 9 * fade, 0);
      }
      polygon(c, dark, -w * 0.53 * fade, 0, 0, -h, w * 0.53 * fade, 0);
      polygon(c, white, -3, 0, 0, -h, 3, 0);
      for (let i = 0; i < 3; i++) {
        const rise = (i / 3 + (still ? 0 : age * 0.06)) % 1;
        ellipse(c, i === 1 ? ice : white, 0, -h * rise, w * (1.4 - rise), 5, -0.16, 1.6);
      }
      if (!still) fragments(c, color, age / 22, w * 1.6);
    }
    c.restore();
  }
}

export function drawRoyalCharge(c: Ink, pose: FighterPose, frame: number, still: boolean) {
  if (!pose.edge || frame >= ROYAL_RELEASE) return;
  c.save();
  const t = unit((frame - 10) / 32);
  const r = (3 + 12 * t) * (1 - 0.6 * unit((frame - 44) / 9));
  const phase = still ? 0 : frame * 0.19;
  const [x, y] = pose.edge;
  polygon(c, red, ...pose.hand, x - 4, y + 7, x, y, x + 4, y - 6);
  c.translate(x * 0.8 + pose.hand[0] * 0.2, y * 0.8 + pose.hand[1] * 0.2);
  glow(c, 0, 0, r * 4.2, red, 0.93);
  for (let i = 0; i < 5; i++) {
    c.save();
    c.rotate(i * 2.39 + phase * 0.42);
    arc(c, i % 2 ? red : white, r * (1.6 + i * 0.3), r * 0.72, phase * 2, 1.2);
    c.restore();
  }
  if (!still) {
    for (let i = 0; i < 28; i++) {
      const u = (i * 7 + frame) % 23 / 23;
      const a = i * 2.4 + u * 0.55;
      const d = r + 49 * (1 - u);
      const px = d * Math.cos(a), py = d * Math.sin(a);
      polygon(c, i % 4 ? red : white, px, py, px * 0.65, py * 0.54, px * 0.68 + 1.5, py * 0.6);
    }
  }
  ellipse(c, red, 0, 0, r * 1.15, r * 1.15);
  ellipse(c, white, 0, 0, r, r);
  ellipse(c, dark, 0, 0, r * 0.91, r * 0.91);
  glint(c, 0, 0, r * 0.64);
  polygon(c, white, -r * 3.6, 0, 0, -0.64, r * 3.6, 0, 0, 0.64);
  c.restore();
}

function drawRoyalWave(c: Ink, p: ProjectileEntity, still: boolean) {
  const r = p.height / 2;
  const clock = still ? 0 : p.maxLife - p.life;
  const length = p.holding ? 168 : Math.min(195, p.width + clock * 12);
  const rect = getProjectileRect(p);
  c.translate(rect.x + rect.w / 2, rect.y + r);
  c.scale(p.facing, 1);
  c.translate(p.width / 2, 0);
  if (p.holding) c.globalAlpha = still ? 0.48 : 0.27 + 0.55 * p.hitCooldown / p.hitIntervalFrames;
  glow(c, -19, 0, r * 1.6, red, 0.87);
  for (let i = 0; i < 17; i++) {
    const y = (i - 8) * r * 0.084;
    const tip = -length * (0.48 + ((i * 17 + clock * 4) % 43) / 86);
    polygon(c, i % 3 ? dark : red, 0, 0, tip, y, tip * 0.45, y * 0.3, -4, y * 0.69);
  }
  polygon(c, red, 0, -19, -length, -3, -length, 3, 0, 19);
  polygon(c, dark, 0, -13, -length, 0, 0, 14);
  polygon(c, white, 0, -2.6, -length, 0, 0, 2.6);
  for (let i = 1; i <= 4; i++) {
    ellipse(c, i % 2 ? red : white, -length * i / 6, 0, 6, 20 + Math.sin(clock * 0.34 + i) * 6, -0.14, 1);
  }
  for (const [scale, color] of [[1.04, red], [1, white], [0.96, red], [0.86, dark]] as const) {
    c.save();
    c.scale(scale, scale);
    c.beginPath();
    c.moveTo(-p.width, -r);
    c.bezierCurveTo(7, -r * 0.92, 35, -4, -p.width * 0.73, r);
    c.bezierCurveTo(-17, 9, -21, -r * 0.63, -p.width, -r);
    c.fillStyle = color;
    c.fill();
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    const j = 4 * Math.sin(clock * 0.41);
    polygon(c, red, -1, 0, -34, 14, -28, 14, -48, 39 + j, -23, 13, -29, 13);
    c.restore();
  }
  glint(c, -2, 0, 15);
}

function drawTailStar(c: Ink, index: number, r: number, clock: number) {
  if (index === VOLLEY_CLONES || index === 3) {
    drawShuriken(c, index === VOLLEY_CLONES ? 'windShuriken' : 'lavaShuriken', r, r * 0.65, clock);
    return;
  }
  const [color, light] = tailBlades[index];
  glow(c, 0, 0, r * 1.55, color, 0.78);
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

export function drawDuelSuper(c: Ink, f: FighterRuntime, sprites: SpriteBank, still: boolean) {
  const move = f.currentMove;
  if (!move?.track) return;
  const frame = f.stateFrame;
  const pose = move.track[poseIndex(move.track, frame)][1];
  if (move.ultimate === 'tensa') drawTensa(c, f, pose, still);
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
  if (move.ultimate === 'royalGetsuga') {
    drawTrace(c, move.track, frame, red, still, true);
    if (pose.finisher === 'horn' && !still) {
      const spread = 20 + 37 * ease((frame - 10) / 23);
      ellipse(c, red, 0, 0, spread, 4, 0, 1.2);
      for (let i = 0; i < 21; i++) {
        const t = ((i * 7 + frame) % 35) / 35;
        const x = Math.sin(i * 2.4) * (spread + t * 17);
        const y = -t * 98;
        polygon(c, i % 4 ? red : white, x, y, x + 3, y - 6, x + 1.5, y - 1);
      }
    }
  } else if (move.ultimate === 'tensa') {
    drawTrace(c, move.track, frame, ice, still);
  } else if (pose.finisher === 'sixPaths') {
    if (pose.kurama && !still) c.scale(1.3, 1.3);
    drawChakraCloak(c, still ? 0 : frame, Boolean(pose.kurama), '#ffac1a');
  }
  c.restore();
}

export function drawDuelShot(c: Ink, p: ProjectileEntity, still: boolean) {
  if (p.kind === 'royalGetsuga') {
    drawRoyalWave(c, p, still);
    return;
  }
  if (!p.volley) return;
  const age = p.maxLife - p.life - 1;
  let x = p.x, y = p.y;
  for (let i = 1; !still && i <= Math.min(6, age); i++) {
    const prev = volleyPoint(p.volley, age - i);
    c.strokeStyle = p.colorPrimary;
    c.lineWidth = (7 - i) * p.width / 25;
    c.globalAlpha = (7 - i) / 11;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(...prev);
    c.stroke();
    [x, y] = prev;
  }
  c.globalAlpha = 1;
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  drawTailStar(c, p.volley.index, p.width / 2, still ? 0 : age);
}

function skyRift(c: Ink, t: number, still: boolean) {
  const open = ease(t * 3);
  c.rotate(-0.64);
  glow(c, 0, 0, 146 * open, red, 0.89);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const h = Math.sin(i * 2.41) * 87 * open;
    const w = 10 + i % 7 * 4;
    const tip = side * (65 + 229 * ((i * 0.41 + t * 0.53) % 1));
    polygon(c, i % 5 ? red : white, -side * 49, h * 0.19, tip * 0.53, h - w * open, tip, h, tip * 0.39, h + w * open);
    polygon(c, dark, -side * 49, h * 0.18, tip * 0.53, h - w * open + 4, tip * 0.95, h, tip * 0.39, h + w * open - 3);
  }
  for (const [w, color] of [[47, red], [39, dark], [10, red], [3, white]] as const) {
    polygon(c, color, -365, 0, 0, -w * open, 365, 0, 0, w * open);
  }
  if (!still) fragments(c, red, t, 147);
}

function spiralImpact(c: Ink, t: number, storm: boolean, still: boolean) {
  const open = ease(t * 2.5);
  const r = (storm ? 101 : 78) * open;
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

export function drawDuelImpact(c: Ink, v: VfxEntity, still: boolean) {
  const t = v.frame / v.duration;
  c.translate(v.x, v.y);
  c.scale(v.facing, 1);
  c.globalAlpha = (still ? 0.52 : 1) * Math.min(1, (1 - t) * 1.54);
  if (v.kind === 'royalCut') {
    c.rotate(-0.64);
    const width = (still ? 4 : 12) * (1 - t);
    polygon(c, red, -213, 0, 0, -width, 213, 0, 0, width);
    polygon(c, white, -208, 0, 0, -width * 0.38, 208, 0, 0, width * 0.38);
  } else if (v.kind === 'skyRift') {
    skyRift(c, still ? 0.33 : t, still);
  } else {
    c.translate(0, Math.min(GROUND_Y - v.y, 48));
    spiralImpact(c, still ? 0.38 : t, v.kind === 'tailStorm', still);
  }
}
