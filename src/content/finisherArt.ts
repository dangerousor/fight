import { getHitboxWorldRect } from '../engine/combat';
import { fighterPalette } from '../engine/forms';
import { contactLine, poseIndex } from '../engine/poses';
import { LOGIC_HEIGHT, LOGIC_WIDTH, MAX_ENERGY, type FighterRuntime, type PoseTrack, type SuperCutInState } from '../engine/types';
import { drawFighterSprite } from './pixelPainter';
import type { Portrait, ShotPainter } from './fighters/module';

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

function drawEye(c: Ink, f: FighterRuntime, star: boolean): void {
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
  portrait: HTMLCanvasElement, style: Portrait, atlas?: HTMLImageElement): void {
  const t = still ? 0.5 : 1 - cut.framesLeft / cut.maxFrames;
  const illustrated = typeof style === 'object';
  const p = fighterPalette(f.config, f.useAltPalette, f.moveAwakened || (illustrated && style.borrowsOutfit));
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
  if (illustrated) c.globalAlpha = 0.28;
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
  if (style === 'flameEye' || style === 'starEye') {
    drawEye(c, f, style === 'starEye');
    glint(c, 156, 62, 4 + 9 * Math.sin(t * Math.PI), '#fff');
  } else if (illustrated) {
    const blade = style.motif === 'slash';
    polygon(c, p.outfitShadow, 0, 0, 193, 0, 134, 120, 0, 120);
    for (let i = 0; i < 6; i++) {
      const x = i * 35 + t * 20;
      if (blade) polygon(c, trim, x - 94, 126, x + 19, -10, x + 6, 17);
      else polygon(c, p.accent, x - 25, 45, x, 12, x - 8, 45, x, 67);
    }
    if (atlas?.naturalWidth) {
      const { tile } = style;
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
  c.fillStyle = illustrated ? '#050913' : p.outfitShadow;
  c.fillText(cut.moveName, 1, 69, 205);
  c.fillStyle = '#fffefa';
  c.fillText(cut.moveName, 0, 66, 205);
  c.fillStyle = trim;
  c.font = 'bold 9px "PingFang SC", sans-serif';
  const full = f.currentMove?.energyCost === MAX_ENERGY && f.currentMove.id !== 'burst';
  const subtitle = illustrated ? `${f.config.title}${full ? '  /  三格超必杀' : ''}`
    : `${cut.fighterName}   /   ${f.moveAwakened ? '觉 醒 必 杀' : '超 必 杀'}`;
  c.fillText(subtitle, 0, 98);
  c.restore();
}

export function weaponShot(paint: (c: Ink, primary: string, secondary: string, frame: number) => void): ShotPainter {
  return (c, p, frame, still) => {
    c.translate(p.x, p.y);
    c.scale(p.facing * p.width / 20, p.height / 16);
    paint(c, p.colorPrimary, p.colorSecondary, still ? 0 : frame);
  };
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

type StrikeShape = 'diamond' | 'ring' | 'arc' | 'chime';

export function drawStrike(c: Ink, f: FighterRuntime, shape: StrikeShape): void {
  const move = f.currentMove;
  if (!move || move.id === 'burst') return;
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
    if (shape === 'ring') {
      ellipse(c, color, 0, 0, r, v, 0, 2);
      ellipse(c, p.auraSecondary, 0, 0, r * 0.8, v * 0.72, 0, 1);
      glint(c, hit.knockbackX < 0 ? -r : r, 0, 6);
    } else if (shape === 'diamond') {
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
      if (shape === 'chime') ellipse(c, p.accent, r * 0.6, 0, r / 3, v, -0.3, 1.5);
    }
    c.restore();
  }
}

export function drawPulseAura(ctx: Ink, f: FighterRuntime, frameCount: number): void {
  const cx = Math.round(f.x);
  const cy = Math.round(f.y - 26);
  const pal = f.config.burstPalette;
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
