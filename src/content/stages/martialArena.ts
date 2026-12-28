import { GROUND_Y, LOGIC_HEIGHT, LOGIC_WIDTH, STAGE_LEFT, STAGE_RIGHT, WORLD_WIDTH, type FighterTheme } from '../../engine/types';

export interface StageCamera {
  x: number;
  y: number;
  zoom: number;
}

const skies: Record<FighterTheme, string[]> = {
  star: ['#050819', '#091130', '#0f1c49', '#172963', '#1d3678'],
  flame: ['#1b070c', '#3c0d14', '#6b1a14', '#9c2c13', '#c84b14'],
  ultra: ['#061020', '#152439', '#1a3550', '#356584', '#8496ae'],
  blade: ['#190d1b', '#351127', '#641c35', '#89273d', '#b74a41'],
  kite: ['#061915', '#0a3027', '#165043', '#206754', '#2f8566'],
  water: ['#060f27', '#08274d', '#0b4264', '#006d86', '#4b9fb6'],
  infinity: ['#0e0a20', '#22123e', '#341e61', '#472d86', '#6442a1'],
};

/**
 * Cloud Martial Arena ("云巅武道台")
 * Multi-layer pixel-art parallax stage with dusk sunset bands, floating pagodas,
 * drifting cloud sea, waving martial banners, and carved stone ring floor.
 */
export function renderMartialArenaStage(
  ctx: CanvasRenderingContext2D,
  cam: StageCamera,
  frameCount: number,
  superTheme: FighterTheme | null
): void {
  // 1) Crisp banded 16-bit sky gradient
  const skyBands = superTheme ? skies[superTheme] : ['#181633', '#2e1f4d', '#5d2b57', '#a8444e', '#df7642', '#f3b258'];

  const bandH = Math.ceil(LOGIC_HEIGHT / skyBands.length);
  for (let i = 0; i < skyBands.length; i++) {
    ctx.fillStyle = skyBands[i];
    ctx.fillRect(0, i * bandH, LOGIC_WIDTH, bandH + 1);
  }

  // Pixel dithering seam lines between sky bands
  for (let i = 1; i < skyBands.length; i++) {
    const sy = i * bandH;
    ctx.fillStyle = skyBands[i - 1];
    for (let x = 0; x < LOGIC_WIDTH; x += 4) {
      ctx.fillRect(x, sy, 2, 1);
      ctx.fillRect(x + 2, sy + 2, 2, 1);
    }
  }

  // Twinkling stars in upper sky (intensify during Star super!)
  const starCount = superTheme === 'star' ? 60 : 22;
  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 73 + 19) % LOGIC_WIDTH) | 0;
    const sy = ((i * 37 + 11) % (superTheme === 'star' ? 180 : 92)) | 0;
    const twinkle = (frameCount + i * 9) % 40 < 28;
    if (!twinkle) continue;
    ctx.fillStyle = superTheme === 'star' ? (i % 3 === 0 ? '#7dd3fc' : '#ffffff') : '#fde68a';
    ctx.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
  }

  // Giant sunset sun or dramatic starlight halo
  const sunX = Math.round(LOGIC_WIDTH * 0.5 - (cam.x - WORLD_WIDTH * 0.5) * 0.08);
  const sunY = 98;
  if (!superTheme) {
    ctx.fillStyle = 'rgba(255, 224, 130, 0.14)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 130, 0.24)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 37, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (superTheme === 'star') {
    // Draw subtle constellation lines during star super!
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(70, 50);
    ctx.lineTo(145, 78);
    ctx.lineTo(230, 48);
    ctx.lineTo(318, 82);
    ctx.lineTo(410, 52);
    ctx.stroke();
  }

  // 2) Parallax drifting pixel cloud sea (0.18x)
  const cloudDrift = (frameCount * 0.14) % 160;
  const cloudPar = (cam.x - WORLD_WIDTH * 0.5) * 0.18;
  ctx.fillStyle = superTheme === 'flame' ? '#7c2d12' : superTheme ? skyBands[3] : '#d97a6c';
  for (let i = -1; i < 6; i++) {
    const cx = Math.round(i * 120 - cloudDrift - cloudPar * 0.4);
    const cy = 150 + (i % 2) * 8;
    ctx.fillRect(cx, cy, 86, 16);
    ctx.fillRect(cx + 12, cy - 8, 52, 10);
    ctx.fillRect(cx + 28, cy - 13, 24, 6);
  }
  ctx.fillStyle = superTheme === 'flame' ? '#431407' : superTheme ? skyBands[2] : '#a84d62';
  for (let i = -1; i < 6; i++) {
    const cx = Math.round(i * 130 + cloudDrift * 0.7 - cloudPar * 0.6);
    const cy = 166 + (i % 2) * 6;
    ctx.fillRect(cx, cy, 104, 24);
    ctx.fillRect(cx + 16, cy - 7, 62, 9);
  }

  // 3) Distant mountain silhouettes & floating pagoda (0.3x parallax)
  const farOffset = Math.round(-(cam.x - WORLD_WIDTH * 0.5) * 0.3);
  ctx.fillStyle = superTheme ? '#0d1328' : '#2a1d3d';
  const peaks = [
    [20, 190, 90, 74],
    [130, 190, 110, 92],
    [275, 190, 120, 86],
    [400, 190, 100, 70],
  ];
  for (const [px, baseY, w, h] of peaks) {
    const x = px + farOffset;
    // Pixel stepped mountain pyramid
    const steps = 10;
    for (let s = 0; s < steps; s++) {
      const sw = Math.round(w * (1 - s / steps));
      const sh = Math.ceil(h / steps);
      ctx.fillRect(Math.round(x + (w - sw) / 2), baseY - (s + 1) * sh, sw, sh + 1);
    }
  }

  // Floating eastern pagoda on left-center mountain
  const pagX = 216 + farOffset;
  const pagY = 122;
  ctx.fillStyle = superTheme ? '#131d3d' : '#1b132b';
  for (let tier = 0; tier < 3; tier++) {
    const tw = 34 - tier * 6;
    const ty = pagY + tier * 14;
    ctx.fillRect(pagX - tw / 2, ty, tw, 4);
    ctx.fillRect(pagX - tw / 2 - 4, ty + 2, tw + 8, 2);
    ctx.fillRect(pagX - (tw - 8) / 2, ty + 4, tw - 8, 10);
    // Warm lit paper window
    ctx.fillStyle = superTheme === 'star' ? '#38bdf8' : '#fbbf24';
    ctx.fillRect(pagX - 2, ty + 6, 4, 5);
    ctx.fillStyle = superTheme ? '#131d3d' : '#1b132b';
  }
  ctx.fillRect(pagX - 1, pagY - 12, 2, 12);

  // 4) World-space mid & foreground elements (transformed by camera)
  ctx.save();
  ctx.translate(LOGIC_WIDTH * 0.5, LOGIC_HEIGHT * 0.5);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Midground pillars and fluttering martial banners along arena perimeter
  const pillarPositions = [110, 265, 460, 655, 810];
  for (let i = 0; i < pillarPositions.length; i++) {
    const px = pillarPositions[i];
    const isCenter = i === 2;
    const ph = isCenter ? 104 : 88;
    const py = GROUND_Y - ph;

    // Stone pillar body
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - 10, py, 20, ph);
    ctx.fillStyle = '#475569';
    ctx.fillRect(px - 10, py, 6, ph);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 5, py, 5, ph);
    // Pillar cap & base
    ctx.fillStyle = '#64748b';
    ctx.fillRect(px - 14, py - 6, 28, 7);
    ctx.fillRect(px - 13, GROUND_Y - 10, 26, 10);

    // Animated fluttering martial banner
    if (!isCenter) {
      const wave1 = Math.round(Math.sin(frameCount * 0.1 + i) * 3);
      const wave2 = Math.round(Math.sin(frameCount * 0.1 + i + 1.4) * 4);
      const flagColor = i < 2 ? '#dc2626' : '#2563eb';
      const trimColor = i < 2 ? '#fde047' : '#bae6fd';
      ctx.fillStyle = flagColor;
      ctx.fillRect(px - 7, py + 6, 14, 18);
      ctx.fillRect(px - 7 + wave1 * 0.4, py + 24, 14, 16);
      ctx.fillRect(px - 5 + wave2 * 0.6, py + 40, 10, 10);
      ctx.fillStyle = trimColor;
      ctx.fillRect(px - 2, py + 12, 4, 18);
    } else {
      // Grand tournament lantern crest on center stone arch
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(px - 8, py + 8, 16, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(px - 4, py + 12, 8, 8);
    }
  }

  // Carved stone guardrail wall behind floor
  const edge = Math.floor(Math.min(0, cam.x - LOGIC_WIDTH / (2 * cam.zoom))) - 2;
  const farEdge = Math.ceil(Math.max(WORLD_WIDTH, cam.x + LOGIC_WIDTH / (2 * cam.zoom))) + 2;
  const floorDepth = Math.ceil(cam.y + LOGIC_HEIGHT / (2 * cam.zoom) - GROUND_Y);
  ctx.fillStyle = '#273046';
  ctx.fillRect(edge, GROUND_Y - 22, farEdge - edge, 22);
  ctx.fillStyle = '#475569';
  ctx.fillRect(edge, GROUND_Y - 24, farEdge - edge, 4);
  for (let x = STAGE_LEFT - 32; x < STAGE_RIGHT + 32; x += 28) {
    ctx.fillStyle = '#181e2e';
    ctx.fillRect(x, GROUND_Y - 17, 16, 11);
  }

  // Foreground stone arena slab floor
  ctx.fillStyle = '#64748b';
  ctx.fillRect(edge, GROUND_Y, farEdge - edge, 6);
  ctx.fillStyle = '#475569';
  ctx.fillRect(edge, GROUND_Y + 6, farEdge - edge, 18);
  ctx.fillStyle = '#283247';
  ctx.fillRect(edge, GROUND_Y + 24, farEdge - edge, Math.max(60, floorDepth - 22));

  // Tile seams & center martial emblem line
  ctx.fillStyle = '#334155';
  for (let x = STAGE_LEFT - 40; x <= STAGE_RIGHT + 40; x += 32) {
    ctx.fillRect(x, GROUND_Y, 2, 24);
  }
  ctx.fillStyle = '#94a3b8';
  for (let x = STAGE_LEFT - 38; x <= STAGE_RIGHT + 36; x += 32) {
    ctx.fillRect(x, GROUND_Y + 1, 24, 2);
  }

  // Arena boundary warning markers at STAGE_LEFT and STAGE_RIGHT
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(STAGE_LEFT - 4, GROUND_Y, 4, 8);
  ctx.fillRect(STAGE_RIGHT, GROUND_Y, 4, 8);

  // Center ring gold stripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(WORLD_WIDTH * 0.5 - 3, GROUND_Y, 6, 22);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(WORLD_WIDTH * 0.5 - 1, GROUND_Y + 1, 2, 16);

  ctx.restore();
}
