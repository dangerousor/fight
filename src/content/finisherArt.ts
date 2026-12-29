import { fighterPalette } from '../engine/forms';
import { contactLine, poseIndex } from '../engine/poses';
import { LOGIC_HEIGHT, LOGIC_WIDTH, MAX_ENERGY, type FighterRuntime, type PoseTrack, type SuperCutInState } from '../engine/types';
import { drawFighterSprite } from './pixelPainter';
import type { Portrait } from './fighters/module';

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
  if (illustrated) {
    const blade = style.motif === 'slash';
    polygon(c, p.outfitShadow, 0, 0, 193, 0, 134, 120, 0, 120);
    for (let i = 0; i < 6; i++) {
      const x = i * 35 + t * 20;
      if (blade) polygon(c, trim, x - 94, 126, x + 19, -10, x + 6, 17);
      else polygon(c, p.accent, x - 25, 45, x, 12, x - 8, 45, x, 67);
    }
    if (atlas?.naturalWidth) {
      const { tile } = style;
      const w = atlas.naturalWidth / 2, h = atlas.naturalHeight / 8;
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

// Draw a stroke from the preceding joint to the current one, never to a future contact.
export function limbStroke(f: FighterRuntime) {
  const move = f.currentMove;
  if (!move?.track || !f.config.trial || (f.moveHitIds.size && !f.moveConnected)) return;
  const i = poseIndex(move.track, f.stateFrame);
  const [frame, pose, part] = move.track[i];
  if (!i || (part !== 'hand' && part !== 'offHand' && part !== 'frontFoot')) return;
  const hit = move.hitboxes.find(h => h.startFrame === frame && h.stroke && !h.echo);
  if (!hit) return;
  const age = f.stateFrame - frame;
  const heavy = hit.hitstop >= 7;
  const strength = 1 - age / (heavy ? 6 : 4);
  if (strength <= 0) return;
  return { start: move.track[i - 1][1][part], end: pose[part], foot: part === 'frontFoot', strength, heavy };
}

// Rotate about the moving grip and interpolate projected length as the blade turns edge-on.
export function bladeSamples(track: PoseTrack, first: number, last: number, blade: 'edge' | 'shortEdge', divisions: number) {
  const points = [];
  for (let i = first + 1; i <= last; i++) {
    const [a, b] = contactLine(track[i - 1][1], blade);
    const [h, tip] = contactLine(track[i][1], blade);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const delta = Math.atan2(tip[1] - h[1], tip[0] - h[0]) - angle;
    const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const length = Math.hypot(tip[0] - h[0], tip[1] - h[1]);
    for (let j = i === first + 1 ? 0 : 1; j <= divisions; j++) {
      const t = j / divisions, theta = angle + sweep * t;
      const radius = r + (length - r) * t;
      const dx = Math.cos(theta) * radius, dy = Math.sin(theta) * radius;
      points.push({ x: a[0] + (h[0] - a[0]) * t + dx, y: a[1] + (h[1] - a[1]) * t + dy, dx, dy });
    }
  }
  return points;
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
