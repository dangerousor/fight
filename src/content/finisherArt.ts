import { BLINK_FRAME, CORE_IMPACT, CORE_RELEASE, METEOR_FINISH, METEOR_START, THROW_IMPACT, skyCore, spiralPose } from '../engine/finishers';
import { getHitboxWorldRect } from '../engine/combat';
import { fighterPalette } from '../engine/forms';
import { contactLine, poseIndex } from '../engine/poses';
import { GROUND_Y, LOGIC_HEIGHT, LOGIC_WIDTH, MAX_ENERGY, type FighterRuntime, type PoseTrack, type ProjectileEntity, type SuperCutInState, type VfxEntity } from '../engine/types';
import { drawFighterSprite } from './pixelPainter';
import { drawShuriken, drawWindField } from './chakraArt';

type Ink = CanvasRenderingContext2D;
const TURN = 2 * Math.PI;

export function polygon(c: Ink, color: string, ...xy: number[]): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}

export function ellipse(c: Ink, color: string, x: number, y: number, rx: number, ry: number, angle = 0, width = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TURN);
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}

export function glint(c: Ink, x: number, y: number, r: number, color = '#fffde6'): void {
  const t = r * 0.19;
  polygon(c, color, x, y - r, x + t, y - t, x + r, y, x + t, y + t,
    x, y + r, x - t, y + t, x - r, y, x - t, y - t);
}

function drawEye(c: Ink, f: FighterRuntime): void {
  const star = f.config.theme === 'star';
  const p = f.burstFrames ? f.config.burstPalette : f.useAltPalette ? f.config.paletteP2 : f.config.paletteP1;
  const outline = '#100f22';
  const light = star ? '#8cf6ff' : '#ffe574';
  polygon(c, p.skinShadow, 4, 0, 202, 0, 187, 59, 214, 86, 184, 92, 182, 126, 28, 122);
  polygon(c, p.skin, 91, 12, 194, 23, 181, 57, 208, 84, 179, 83, 176, 123, 103, 115, 65, 65);
  polygon(c, '#ffeed0', 118, 81, 173, 68, 143, 87, 96, 95);
  polygon(c, '#b95e45', 183, 61, 206, 85, 178, 81, 168, 98);
  polygon(c, outline, 90, 39, 171, 57, 163, 80, 129, 78, 110, 67);
  polygon(c, '#fffdfa', 100, 46, 169, 58, 160, 77, 129, 75, 114, 65);
  c.save();
  c.clip();
  ellipse(c, outline, 150, 60, 13.5, 19);
  ellipse(c, star ? '#1261bb' : '#a63817', 150, 60, 11, 16);
  ellipse(c, light, 150, 67, 8.5, 8);
  ellipse(c, outline, 151, 59, 6.5, 11);
  ellipse(c, '#fff', 156, 62, 3.5, 3.5);
  c.restore();
  polygon(c, outline, 63, 17, 118, 31, 163, 51, 177, 47, 163, 60, 102, 41, 70, 37, 90, 34);
  polygon(c, '#8d402d', 133, 83, 164, 81, 148, 85);
  polygon(c, p.hair, 0, 0, 191, 0, 174, 18, 130, 29, 67, 19, 90, 78, 55, 53, 63, 108, 28, 76, 0, 103);
  polygon(c, p.hairHighlight, 7, 9, 61, 22, 49, 36, 76, 65, 17, 29, 34, 33);
  if (star) {
    polygon(c, p.outfitShadow, 16, 0, 195, 0, 179, 29, 152, 20, 75, 27, 59, 68, 45, 38);
    polygon(c, p.outfitPrimary, 20, 0, 178, 0, 151, 15, 66, 23, 57, 50, 47, 23);
    polygon(c, '#fff', 15, 0, 44, 1, 56, 21, 158, 9, 65, 27, 53, 49, 53, 24);
    polygon(c, p.outfitSecondary, 123, 0, 165, 0, 152, 27);
    glint(c, 148, 11, 17, '#19dcff');
    glint(c, 148, 11, 9);
  } else {
    polygon(c, p.outfitShadow, 0, 0, 195, 0, 178, 24, 110, 14, 4, 42);
    polygon(c, p.outfitPrimary, 0, 6, 183, 0, 177, 15, 91, 11, 0, 35);
    polygon(c, light, 0, 18, 93, 5, 181, 8, 82, 10);
    polygon(c, p.hair, 45, 0, 94, 0, 98, 64, 74, 22, 70, 50);
    polygon(c, p.hairHighlight, 60, 0, 88, 2, 92, 34);
  }
  polygon(c, p.hair, 158, 0, 208, 0, 180, 17, 169, 41, 166, 17, 152, 35);
  polygon(c, outline, 0, 100, 29, 99, 78, 63, 64, 92, 128, 100, 180, 128, 0, 128);
  polygon(c, star ? p.accent : p.outfitPrimary, 0, 107, 89, 86, 152, 121, 55, 102);
}

export function drawUltimateIntro(c: Ink, cut: SuperCutInState, f: FighterRuntime, still: boolean,
  portrait: HTMLCanvasElement, atlas?: HTMLImageElement): void {
  const t = still ? 0.5 : 1 - cut.framesLeft / cut.maxFrames;
  const royal = f.currentMove?.ultimate === 'royalGetsuga';
  const volley = f.currentMove?.ultimate === 'beastVolley';
  const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened || royal || volley);
  const trim = p.auraSecondary;
  const mirrored = cut.slot === 1;
  const slide = 30 * (1 - Math.min(1, t * 4)) ** 3;
  c.save();
  c.fillStyle = 'rgba(5,7,18,.55)';
  c.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);
  c.translate(mirrored ? LOGIC_WIDTH : 0, 78);
  c.scale(mirrored ? -1 : 1, 1);
  polygon(c, trim, 0, 7, 480, -15, 480, 101, 0, 126);
  polygon(c, '#080e21', 0, 10, 480, -12, 480, 98, 0, 123);
  c.clip();
  c.save();
  if (f.currentMove?.track) c.globalAlpha = 0.28;
  for (let i = 0; i < 28; i++) {
    const x = (i * 91 + t * 260) % 600;
    const y = (i * 47) % 120;
    polygon(c, p.outfitShadow, x - 127, y + 13, x, y, x + 48, y + 1);
  }
  c.restore();
  c.save();
  c.translate(-slide, 0);
  polygon(c, trim, 0, 0, 245, -8, 182, 126, 0, 126);
  polygon(c, p.auraPrimary, 0, 0, 238, -8, 168, 126, 0, 126);
  c.clip();
  if (!f.moveAwakened && (f.config.theme === 'flame' || f.config.theme === 'star')) {
    drawEye(c, f);
    glint(c, 156, 62, 4 + 9 * Math.sin(t * Math.PI), '#fff');
  } else if (f.currentMove?.track) {
    const blade = f.config.theme === 'blade';
    polygon(c, p.outfitShadow, 0, 0, 193, 0, 134, 120, 0, 120);
    for (let i = 0; i < 6; i++) {
      const x = i * 35 + t * 20;
      if (blade) polygon(c, trim, x - 94, 126, x + 19, -10, x + 6, 17);
      else polygon(c, p.accent, x - 25, 45, x, 12, x - 8, 45, x, 67);
    }
    if (atlas?.naturalWidth) {
      // Atlas rows: single / dual Zangetsu, base / Kurama, two Six Paths portraits.
      const tile = blade ? Number(f.moveAwakened || royal) : volley ? 5 : f.currentMove.id === 'burst' ? 3 :
        !f.moveAwakened ? 2 : f.currentMove.id === 'super1' ? 4 : 5;
      const w = atlas.naturalWidth / 2, h = atlas.naturalHeight / 3;
      c.drawImage(atlas, tile % 2 * w, Math.floor(tile / 2) * h, w, h, -10, -10, 252, 136);
    } else {
      c.translate(blade ? 92 : 102, 187);
      c.scale(3.45, 3.45);
      drawFighterSprite(c, portrait);
    }
  } else {
    ellipse(c, p.outfitShadow, 91, 70, 87, 87);
    ellipse(c, trim, 91, 70, 79, 79, 0, 2);
    c.translate(98, 189);
    c.scale(3.8, 3.8);
    drawFighterSprite(c, portrait);
  }
  c.restore();
  polygon(c, trim, 216, 87, 457, 78, 421, 82, 214, 90);
  for (let i = 0; i < 3; i++) {
    const x = 327 + 12 * i;
    polygon(c, trim, x, 20, x + 7, 20, x + 3, 29, x - 4, 29);
  }
  if (mirrored) {
    c.translate(LOGIC_WIDTH, 0);
    c.scale(-1, 1);
  }
  c.translate(mirrored ? 142 - slide : 338 + slide, 0);
  c.textAlign = 'center';
  c.font = '900 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  c.fillStyle = f.currentMove?.track ? '#050913' : p.outfitShadow;
  c.fillText(cut.moveName, 1, 69, 205);
  c.fillStyle = '#fffefa';
  c.fillText(cut.moveName, 0, 66, 205);
  c.fillStyle = trim;
  c.font = 'bold 9px "PingFang SC", sans-serif';
  const full = f.currentMove?.energyCost === MAX_ENERGY && f.currentMove.id !== 'burst';
  const subtitle = f.currentMove?.track ? `${f.config.title}${full ? '  /  三格超必杀' : ''}`
    : `${cut.fighterName}   /   ${f.moveAwakened ? '觉 醒 必 杀' : '超 必 杀'}`;
  c.fillText(subtitle, 0, 98);
  c.restore();
}

function drawCore(c: Ink, f: FighterRuntime, clock: number): void {
  const orb = skyCore(f);
  const age = f.stateFrame - CORE_IMPACT;
  if (age > 19) return;
  if (age < 0 && f.target) {
    const radius = 60 + (1 - Math.min(f.stateFrame / CORE_IMPACT, 1)) * 20;
    ellipse(c, '#96f9ff', f.target.x, GROUND_Y - 1, radius, 4, 0, 0.9);
    ellipse(c, '#60cfff', f.target.x, GROUND_Y - 1, radius * 0.6, 2, 0, 0.7);
  }
  c.translate(orb.x, orb.y);
  const r = orb.radius + Math.max(0, age) * 3.5;
  c.globalAlpha = age > 10 ? (20 - age) / 10 : 1;
  const aura = c.createRadialGradient(-r * 0.13, -r * 0.18, 0, 0, 0, r * 1.55);
  aura.addColorStop(0, '#ffffff');
  aura.addColorStop(0.32, '#e6fffd');
  aura.addColorStop(0.5, '#72ecff');
  aura.addColorStop(0.61, '#138fea');
  aura.addColorStop(0.64, '#d1ffff');
  aura.addColorStop(0.68, 'rgba(0,181,255,.66)');
  aura.addColorStop(1, 'rgba(12,105,226,0)');
  c.fillStyle = aura;
  c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
  for (let i = 0; i < 3; i++) {
    ellipse(c, i === 0 ? '#ffeeab' : '#eaffff', 0, 0, r * (1.18 + 0.07 * i), r * (0.36 + 0.1 * i),
      clock * 0.045 + i * 1.1, i === 0 ? 1.6 : 0.7);
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4 + clock * 0.018;
    const t = ((i * 17 + clock * 3) % 57) / 57;
    const distance = r + (age < 0 ? (1 - t) * (f.stateFrame < CORE_RELEASE ? 58 : 15) : t * 53);
    const x = Math.cos(a) * distance;
    const y = Math.sin(a) * distance;
    if (i % 3 === 0) glint(c, x, y, 2 + 3 * t);
    else polygon(c, i % 2 ? '#5eeaff' : '#fff5ae', x, y - 1, x * 1.19, y * 1.19, x + 1.5, y + 1);
  }
  if (age >= 0) {
    ellipse(c, '#ffffff', 0, 21, r * 1.45, r * 0.2, 0, 2);
    ellipse(c, '#7ae8ff', 0, 20, r * 1.9, r * 0.24, 0, 1);
  }
}

function drawFlash(c: Ink, frame: number, clock: number): void {
  if (frame < 16) {
    const x = frame < BLINK_FRAME ? -5 : 0;
    ellipse(c, '#88edff', x, -21, 11 + frame * 0.35, 7, clock * 0.16, 1);
    glint(c, x, -21, 6 + frame, '#adfdff');
    return;
  }
  if (frame > 36) return;
  c.translate(21, -29);
  const fade = Math.min(1, (37 - frame) / 7);
  const width = (25 + Math.sin(clock * 1.2) * 3) * fade;
  const length = 103 * Math.min(1, (frame - 13) / 4);
  c.globalAlpha = fade;
  for (const [scale, color] of [[1.25, '#126ae0'], [1, '#27deff'], [0.69, '#cfffff'], [0.42, '#ffffff']] as const) {
    const h = width * scale;
    polygon(c, color, -5, 0, 0, -h * 0.35, length * 0.79, -h, length * 0.7, -h * 0.58,
      length + h * 0.8, -h * 0.4, length, 0, length + h, h * 0.57, length * 0.75, h * 0.5,
      length * 0.93, h, 0, h * 0.32);
  }
  for (let i = 0; i < 4; i++) {
    const t = ((clock * 5 + i * 26) % 104) / 104;
    ellipse(c, i % 2 ? '#fff2ae' : '#fff', length * t, 0, 4 + 6 * t, width * (0.55 + t), 0.15, 1.4);
  }
  glint(c, 4, 0, 17 * fade);
}

function drawFist(c: Ink, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  polygon(c, '#247ac7', -18, -6, -7, -10, 7, -9, 11, -5, 10, 5, 4, 10, -8, 9, -17, 5);
  polygon(c, '#a2f7ff', -19, -4, -7, -8, 6, -8, 9, -4, 8, 5, 3, 8, -10, 7);
  for (let i = 0; i < 4; i++) {
    const y0 = -8 + 3.5 * i;
    const x0 = 7 - Math.abs(i - 1) * 1.2;
    polygon(c, '#ffffff', x0 - 9, y0, x0, y0, x0 + 1, y0 + 2.5, x0 - 6, y0 + 2.8);
  }
  polygon(c, '#478ddd', -10, 5, 0, 0, 6, 6, 2, 8, -8, 7);
  polygon(c, '#fff9d4', -10, 4, 0, 1, 4, 5, -3, 7);
  c.restore();
}

function drawMeteors(c: Ink, f: FighterRuntime, opponent: FighterRuntime): void {
  const frame = f.stateFrame;
  if (frame < METEOR_START || frame > METEOR_FINISH + 10) return;
  c.translate(19, -28);
  const dx = (opponent.x - f.x) * f.facing;
  const length = Math.min(207, dx > 0 ? Math.max(29, dx - 14) : 207);
  if (frame < METEOR_FINISH) {
    const focus = Math.min(1, (METEOR_FINISH - frame) / 7);
    for (let i = 0; i < 11; i++) {
      const phase = ((frame * 3 + i * 7) % 23) / 23;
      const x = (0.22 + phase * 0.78) * length * focus;
      const y = (i - 5) * 5.8 * focus;
      const arc = y * (1.8 - phase);
      c.beginPath();
      c.moveTo(-11, y * 0.12);
      c.quadraticCurveTo(x * 0.54, arc - 4, x, y);
      c.quadraticCurveTo(x * 0.5, arc + 5, -11, y * 0.12);
      c.fillStyle = i % 2 ? '#42c6ffb3' : '#a0edffdb';
      c.fill();
      if (i % 2 === frame % 2) drawFist(c, x, y, 0.32 + phase * 0.32);
      else glint(c, x, y, phase * 5);
    }
  } else {
    const t = (frame - METEOR_FINISH) / 11;
    c.globalAlpha = 1 - t;
    const x = length + t * 24;
    polygon(c, '#187ee6', -19, 0, x - 30, -22, x, -15, x + 8, 20);
    polygon(c, '#8feeff', -10, 0, x, -15, x, 16);
    polygon(c, '#fffdf1', -20, -5, x, -9, x, 6);
    ellipse(c, '#fff4ae', x, 0, 9 + t * 10, 32 + t * 25, -0.18, 2.5);
    drawFist(c, x, 0, 1.95);
    glint(c, x + 20, -4, 13);
  }
}

function moon(c: Ink, width: number, height: number, color: string, dark: boolean) {
  const x = width / 2, y = height / 2;
  for (const [scale, fill, bend] of [[1.06, color, -0.16], [1, '#fffdde', 0.04], [0.91, dark ? '#100817' : color, 0.22]] as const) {
    c.beginPath();
    c.moveTo(-x * scale, -y * scale);
    c.bezierCurveTo(x * 1.58 * scale, -y * 0.62, x * 1.58 * scale, y * 0.62, -x * scale, y * scale);
    c.bezierCurveTo(x * bend, y * 0.43, x * bend, -y * 0.43, -x * scale, -y * scale);
    c.fillStyle = fill;
    c.fill();
  }
  polygon(c, dark ? '#ff395c' : '#ffffe9', -x * 2.1, 0, x * 0.52, -2, x, 0, x * 0.6, 1);
  glint(c, x * 0.83, 0, x * 0.35);
}

function horizontalMoon(c: Ink, r: number, color: string) {
  for (const [edge, fill] of [[0.65, '#b4430c'], [0.57, color], [0.36, '#fffef5']] as const) {
    c.beginPath();
    c.moveTo(-r, -r * 0.22);
    c.quadraticCurveTo(0, r * edge, r, -r * 0.22);
    c.quadraticCurveTo(0, 0, -r, -r * 0.22);
    c.fillStyle = fill;
    c.fill();
  }
}

function drawGetsuga(c: Ink, p: ProjectileEntity, clock: number, still: boolean) {
  const r = p.width / 2;
  const color = p.colorPrimary;
  const dark = p.kind === 'blackGetsuga';
  c.scale(p.facing, 1);
  c.rotate(Math.atan2(p.vy, Math.abs(p.vx)));
  if (!p.holding) {
    c.save();
    const sweep = dark && !p.knockdown ? (p.knockbackY < 0 ? 1 : -1) : 0;
    const trail = still ? 0.45 : Math.min(1, clock / 4);
    for (let i = 0; i < 11; i++) {
      const u = (i - 5) / 6;
      const y = u * p.height / 2;
      const x = r * (0.69 - 1.35 * u * u);
      const len = (1 - u * u * 0.6) * (32 + (i * 17 + clock * 4) % 32) * trail * (p.knockdown ? 1.45 : 1);
      const tailY = y + sweep * len * 0.19;
      c.globalAlpha = dark ? 0.85 : 0.51;
      polygon(c, dark ? '#1b0719' : color, x, y - 4, x - len, tailY, x - len * 0.24, y + 2, x, y + 4);
      polygon(c, dark ? color : '#ffffd9', x - len, tailY, x, y - 0.85, x, y + 0.9);
    }
    c.restore();
  }
  if (p.kind === 'getsugaCross') {
    if (p.holding) {
      const charge = still ? 0.55 : 1 - p.hitCooldown / p.hitIntervalFrames;
      const close = 1 - charge ** 3 * 0.45;
      c.scale(close, close);
      for (let i = 0; i < 8; i++) {
        c.rotate(Math.PI / 4);
        const d = r * (0.35 + (1 - charge) * (0.75 + (i % 2) * 0.55));
        polygon(c, color, d, -1.5, d + 9, 0, d - 5, 1);
      }
      ellipse(c, '#fff5a8', 0, 0, r, r, 0, 1.1);
    }
    for (const angle of [0, Math.PI / 2]) {
      c.save();
      c.rotate(angle);
      horizontalMoon(c, r, color);
      c.restore();
    }
    glint(c, 0, 0, r * (0.65 + 0.08 * Math.sin(clock)));
    c.rotate(Math.PI / 4);
    glint(c, 0, 0, r * 0.38, '#ffdf5c');
  } else {
    moon(c, p.width, p.height, color, dark);
  }
}

export function drawBladeBurst(c: Ink, v: VfxEntity, t: number, still: boolean): void {
  const cross = v.kind === 'crossRift';
  const dark = v.impact?.projectile === 'blackGetsuga';
  const stop = v.impact?.stop ?? 1;
  const cut = still ? 1 : 1 - (1 - Math.min(1, v.frame / stop)) ** 3;
  const scatter = still ? 0.15 : Math.max(0, v.frame - stop) / (v.duration - stop);
  const r = (23 + stop * 3) * (0.55 + 0.45 * cut + scatter * 0.45);
  const width = (cross ? 8 : 13) * (1 - t);
  const deep = dark ? '#120819' : '#dd5110';
  c.globalAlpha = Math.min(1, (1 - t) * 1.45);
  c.scale(v.facing, 1);
  if (v.y + r >= GROUND_Y) {
    ellipse(c, v.color, 0, GROUND_Y - v.y, r, 3 * (1 - t));
    ellipse(c, '#fff5cc', 0, GROUND_Y - v.y, r * 0.76, 1);
  }
  if (dark && v.scale > 1) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * r * 0.26;
      const y = -r * (0.65 + (i * 7 % 9) * 0.086);
      const tip = x * 1.17 + r * 0.41;
      polygon(c, deep, x * 0.65 - 9, 15, x, y * 0.41, tip, y, x + 6, y * 0.22, x * 0.65 + 6, 18);
      polygon(c, v.color, x, y * 0.41, tip, y, x + 5, y * 0.32, x - 1, y * 0.41, x * 0.68, 10);
    }
  }
  if (!cross) c.rotate(v.impact?.rising ? -1 : 1);
  for (let i = 0; i < (cross ? 4 : 2); i++) {
    c.rotate(cross ? Math.PI / 2 : Math.PI);
    const gap = r * scatter;
    polygon(c, deep, gap, -width, r * 1.35, 0, gap, width);
    polygon(c, v.color, gap, -width * 0.73, r * 1.28, 0, gap, width * 0.7);
    polygon(c, dark ? '#0e0817' : '#fff7b7', gap, -width * 0.41, r, 0, gap, width * 0.53);
    polygon(c, '#fffef1', gap, -1.7, r * 1.45, 0, gap, 1.5);
    for (let j = 0; j < 6; j++) {
      const x = r * (0.13 + ((j * 13 + i * 3) % 17) * 0.049 + scatter * 0.6);
      const y = (j % 2 ? 1 : -1) * (7 + j * 1.2 + (cut + scatter * 3) * (3 + j));
      polygon(c, j % 3 ? v.color : deep, x - 17, y * 0.6, x, y - 2, x + 7, y + 1, x, y + 2);
    }
  }
}

export function drawWeaponShot(c: Ink, p: ProjectileEntity, tick: number, still: boolean): void {
  const frame = still ? 0 : tick;
  c.translate(p.x, p.y);
  if (p.kind === 'bladeWave' || p.kind === 'blackGetsuga' || p.kind === 'getsugaCross') {
    drawGetsuga(c, p, frame, still);
    return;
  }
  if (p.kind === 'windShuriken' || p.kind === 'lavaShuriken' || p.kind === 'beastShuriken') {
    c.scale(p.facing, 1);
    if (p.holding) drawWindField(c, p, frame, still);
    else drawShuriken(c, p.kind, p.width / 2, p.height / 2, frame, true);
    return;
  }
  c.scale(p.facing * p.width / 20, p.height / 16);
  const color = p.colorPrimary;
  const light = p.colorSecondary;
  if (p.kind === 'ring') {
    c.rotate(frame * 0.15);
    ellipse(c, color, 0, 0, 9, 7, 0, 2.5);
    ellipse(c, light, 0, 0, 8, 6, 0, 1);
    glint(c, 8, 0, 4);
    glint(c, -8, 0, 3);
  } else if (p.kind === 'shard') {
    polygon(c, color, -12, 0, 2, -7, 11, 0, 2, 7);
    polygon(c, light, -9, 0, 2, -5, 9, 0, 2, 2);
    glint(c, 4, -3, 3);
  } else if (p.kind === 'pole') {
    c.rotate(frame * 0.08);
    ellipse(c, color, 0, 0, 8, 7, 0, 1);
    polygon(c, color, -10, -5, 0, -1, -10, 5);
    polygon(c, light, 10, -5, 0, 1, 10, 5);
    glint(c, 0, 0, 4);
  } else {
    const pulse = p.kind === 'pulse';
    for (let i = 0; i < (pulse ? 3 : 1); i++) {
      const x = 3 - i * 6;
      c.beginPath();
      c.moveTo(x - 6, -8);
      c.quadraticCurveTo(x + 16, 0, x - 6, 8);
      c.quadraticCurveTo(x + (pulse ? 9 : 0), 0, x - 6, -8);
      c.fillStyle = i === 1 ? light : color;
      c.fill();
    }
  }
}

export function drawTrace(c: Ink, track: PoseTrack, frame: number, color: string, still: boolean, dark = false): void {
  const index = poseIndex(track, frame);
  const [start, pose, part] = track[index];
  const age = frame - start;
  if (!part || part === 'chakra' || index === 0 || age > 3) return;
  const [a, b] = contactLine(pose, part);
  c.save();
  c.globalAlpha = (still ? 0.5 : 0.9) * (1 - age * 0.22);
  if (part === 'edge' || part === 'shortEdge' || part === 'weapon') {
    const previous = track[index - 1][1];
    const [from, tip] = contactLine(previous, part);
    const angle = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
    const delta = Math.atan2(b[1] - a[1], b[0] - a[0]) - angle;
    const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
    const length = Math.hypot(b[1] - a[1], b[0] - a[0]);
    const steel = part === 'weapon' ? '#ecfaff' : part === 'shortEdge' ? '#f9e997' : color;
    // Interpolate both the grip and the angle: the tip does not orbit the torso.
    for (const [rim, width, ink] of [[1, 0.43, steel], [0.95, dark ? 0.31 : 0.07, dark ? '#12081b' : '#fffbe2'],
      [0.91, 0.026, '#fff'], [0.68, 0.035, '#fff']] as const) {
      const path: number[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = (i <= 12 ? i : 24 - i) / 12;
        const r = length * (rim - (i > 12 ? width * t : 0));
        path.push(from[0] + (a[0] - from[0]) * t + r * Math.cos(angle + sweep * t),
          from[1] + (a[1] - from[1]) * t + r * Math.sin(angle + sweep * t));
      }
      polygon(c, ink, ...path);
    }
  } else {
    c.translate(b[0], b[1]);
    c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    const reach = part === 'frontFoot' ? 27 : 18;
    polygon(c, color, -reach, -7, 1, -3, 3, 0, -6, -1);
    polygon(c, '#fffce3', -reach + 6, -5, 0, -3, 2, -1);
    polygon(c, color, -reach, 5, -2, 1, 1, 3);
  }
  c.restore();
}

function drawStrike(c: Ink, f: FighterRuntime): void {
  const move = f.currentMove;
  if (!move || move.id === 'burst') return;
  const theme = f.config.theme;
  const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened);
  for (const hit of move.hitboxes) {
    const ahead = hit.startFrame - f.stateFrame;
    if (ahead > (move.ultimate ? 5 : 0) || f.stateFrame > hit.endFrame) continue;
    const { x, y, w, h } = getHitboxWorldRect(f, hit);
    c.save();
    c.translate(x + w / 2, y + h / 2);
    c.scale(f.facing, 1);
    const r = w / 2;
    const v = h / 2;
    const color = p.auraPrimary;
    c.globalAlpha = ahead > 0 ? 0.34 : move.ultimate ? 0.95 : 0.72;
    if (theme === 'magnet' || theme === 'star') {
      ellipse(c, color, 0, 0, r, v, 0, 2);
      ellipse(c, p.auraSecondary, 0, 0, r * 0.8, v * 0.72, 0, 1);
      glint(c, hit.knockbackX < 0 ? -r : r, 0, 6);
    } else if (theme === 'prism') {
      polygon(c, color, -r, 0, r / 2, -v, r, 0, r / 2, v);
      polygon(c, p.auraSecondary, -r, 0, r / 3, -v / 2, r, 0, r / 3, 1);
    } else {
      c.beginPath();
      c.moveTo(-r, v * 0.7);
      c.quadraticCurveTo(r * 0.9, v * 1.3, r, -v);
      c.quadraticCurveTo(r * 0.33, v * 0.47, -r, v * 0.7);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = p.auraSecondary;
      c.lineWidth = 1;
      c.stroke();
      if (theme === 'chime') ellipse(c, p.accent, r * 0.6, 0, r / 3, v, -0.3, 1.5);
    }
    c.restore();
  }
}

function drawSplit(c: Ink, track: PoseTrack, frame: number, color: string, still: boolean): void {
  if (frame < 4 || frame >= 24) return;
  const t = (frame - 4) / 20;
  const pose = track[poseIndex(track, frame)][1];
  const spread = still ? 1 : 1 - (1 - t) ** 4;
  c.globalAlpha = 1 - t;
  if (pose.edge && pose.shortEdge) {
    for (const [x, y] of [pose.edge, pose.shortEdge]) glint(c, x, y, 10 * (1 - t));
    for (const dir of [-1, 1]) {
      const x = dir * (20 + 39 * spread);
      polygon(c, color, 0, -22, x, -68, x * 0.52, -35, -x, -7);
      polygon(c, '#fff5cd', -x, -7, x, -68, x * 0.34, -44);
    }
  }
}

function windUpBlade(c: Ink, f: FighterRuntime, track: PoseTrack, color: string, still: boolean) {
  const move = f.currentMove;
  if (!move) return;
  const frame = f.stateFrame;
  const shot = move.projectiles?.find((p) => p.frame > frame);
  const charging = move.id === 'specialMotion' && !f.moveAwakened && frame < move.hitboxes[0].startFrame;
  if (!shot && !charging) return;
  const pose = track[poseIndex(track, frame)][1];
  if (!pose.edge) return;
  const dark = shot?.kind === 'blackGetsuga';
  const heavy = dark && shot.knockdown;
  const until = (shot?.frame ?? move.hitboxes[0].startFrame) - frame;
  const buildup = 1 - (until - 1) / (heavy ? 29 : dark ? 14 : 16);
  if (buildup <= 0 && shot?.kind !== 'getsugaCross') return;
  const ink = dark ? '#ff2344' : color;
  if (shot?.kind === 'getsugaCross') {
    const held = track.find(([, , part]) => part === 'shortEdge');
    if (held && frame >= held[0]) {
      c.save();
      c.translate(shot.offsetX + shot.vx, shot.offsetY + shot.vy);
      horizontalMoon(c, shot.width / 2, ink);
      const t = (frame - held[0]) / (shot.frame - held[0]);
      glint(c, 0, 0, 4 + 8 * t);
      if (!still) glint(c, shot.width * (t - 0.5), -2, 4);
      c.restore();
    }
  }
  if (buildup <= 0) return;
  const [a, b] = contactLine(pose, 'edge');
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  c.globalAlpha = Math.min(0.95, buildup * 1.8);
  const w = 4 + buildup * (heavy ? 11 : 4);
  polygon(c, ink, 0, -3, len * 0.65, -w, len + w, 0, len * 0.65, w, 0, 3);
  polygon(c, dark ? '#110822' : '#fffce0', 1, -2, len * 0.6, 2 - w, len + w - 2, 0, len * 0.6, w - 2, 1, 2);
  if (dark && !still) {
    for (let i = 0; i < (heavy ? 16 : 7); i++) {
      const phase = (i * 7 + frame) % 15 / 15;
      const x = (i * 13 % 41) + 8;
      const y = (i % 2 ? 1 : -1) * (1 - phase) * (heavy ? 45 : 24);
      polygon(c, i % 3 ? ink : '#ffefdb', x + 15, y, x, y * 0.55, x + 5, y * 0.57 + 1.6);
    }
  }
  glint(c, len + 2, 0, (heavy ? 15 : 7) * buildup);
  c.restore();
}

export function drawFinisher(c: Ink, f: FighterRuntime, opponent: FighterRuntime, still: boolean): void {
  if (f.currentMove?.track) {
    c.save();
    c.translate(f.x, f.y);
    c.scale(f.facing, 1);
    const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened);
    if (f.currentMove.id === 'burst') drawSplit(c, f.currentMove.track, f.stateFrame, p.auraPrimary, still);
    else {
      const shot = f.currentMove.projectiles?.[0];
      if (f.config.theme === 'blade') windUpBlade(c, f, f.currentMove.track, p.auraPrimary, still);
      drawTrace(c, f.currentMove.track, f.stateFrame, shot?.colorPrimary ?? p.auraPrimary, still, shot?.kind === 'blackGetsuga');
    }
    c.restore();
    return;
  }
  const kind = f.currentMove?.ultimate;
  if (!kind || kind === 'technique') {
    if (f.moveAwakened || (f.config.theme !== 'flame' && f.config.theme !== 'star')) drawStrike(c, f);
    return;
  }
  const clock = still ? 0 : f.stateFrame;
  c.save();
  if (kind === 'skyCore') {
    drawCore(c, f, clock);
  } else if (kind === 'spiralThrow') {
    const spin = spiralPose(f);
    if (spin) {
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.04 + clock * 0.18;
        const y = spin.y - 42 + i * 8;
        ellipse(c, i % 2 ? '#ffdf8d' : '#72dfff', spin.x, y, 30 + i * 2, 11, -0.27, 1.2);
        glint(c, spin.x + Math.cos(angle) * (30 + i * 2), y + Math.sin(angle) * 10, 5);
      }
    } else if (f.target && f.stateFrame >= THROW_IMPACT) {
      const t = Math.min(1, (f.stateFrame - THROW_IMPACT) / 16);
      c.globalAlpha = 1 - t;
      ellipse(c, '#9cecff', f.target.x, GROUND_Y - 4, 35 + 62 * t, 12 + 13 * t, 0, 3);
      glint(c, f.target.x, GROUND_Y - 20, 49 + t * 17);
    }
  } else {
    c.translate(f.x, f.y);
    c.scale(f.facing, 1);
    if (kind === 'blinkBlast') drawFlash(c, f.stateFrame, clock);
    else if (kind === 'meteorRush') drawMeteors(c, f, opponent);
  }
  c.restore();
}
