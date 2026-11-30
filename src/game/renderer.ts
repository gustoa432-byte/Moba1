import {
  ARENA_BUSHES,
  ARENA_WALLS,
  DRAGEE_COLORS,
  HOOK_MAX_DIST,
  LORA_SIREN_RADIUS,
  SMOKE_RADIUS,
  ULT_EXTRA_RANGE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { computeHookPreview, raycastWalls } from './physics';
import { getGameSprites, type ProcessedSprite } from './sprites';
import type { AllyEntity, CreepEntity, EnemyEntity, InputSnapshot, WorldState } from './types';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function computeViewportTransform(
  viewportW: number,
  viewportH: number,
): { scale: number; offsetX: number; offsetY: number } {
  // Full-bleed edge-to-edge aspect fit with minimal margin so the 2.5D ruins fill the viewport
  const scale = Math.min(viewportW / WORLD_WIDTH, viewportH / WORLD_HEIGHT);
  const offsetX = (viewportW - WORLD_WIDTH * scale) * 0.5;
  const offsetY = (viewportH - WORLD_HEIGHT * scale) * 0.5;
  return { scale, offsetX, offsetY };
}

let cachedBgCanvas: HTMLCanvasElement | null = null;
let cachedBgW = 0;
let cachedBgH = 0;
let cachedBgReady = false;

function drawArenaBackdropFullBleed(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  _time: number,
): void {
  const bank = getGameSprites();
  const rw = Math.max(1, Math.round(viewportW));
  const rh = Math.max(1, Math.round(viewportH));

  if (
    typeof document !== 'undefined' &&
    (!cachedBgCanvas ||
      cachedBgW !== rw ||
      cachedBgH !== rh ||
      cachedBgReady !== bank.arenaBgReady)
  ) {
    if (!cachedBgCanvas) {
      cachedBgCanvas = document.createElement('canvas');
    }
    cachedBgCanvas.width = rw;
    cachedBgCanvas.height = rh;
    cachedBgW = rw;
    cachedBgH = rh;
    cachedBgReady = bank.arenaBgReady;

    const bctx = cachedBgCanvas.getContext('2d');
    if (bctx) {
      if (bank.arenaBgReady && bank.arenaBg) {
        const img = bank.arenaBg;
        const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const vpRatio = rw / Math.max(1, rh);
        let drawW = rw;
        let drawH = rh;
        let dx = 0;
        let dy = 0;
        if (vpRatio > imgRatio) {
          drawH = rw / imgRatio;
          dy = (rh - drawH) * 0.5;
        } else {
          drawW = rh * imgRatio;
          dx = (rw - drawW) * 0.5;
        }
        bctx.drawImage(img, dx, dy, drawW, drawH);
      } else {
        const bg = bctx.createLinearGradient(0, 0, rw, rh);
        bg.addColorStop(0, '#3D273A');
        bg.addColorStop(0.45, '#59373B');
        bg.addColorStop(1, '#231A2D');
        bctx.fillStyle = bg;
        bctx.fillRect(0, 0, rw, rh);
      }

      // Warm sunset sunlight sweep & soft atmospheric edge vignette baked once per resize
      const sunGrad = bctx.createRadialGradient(
        rw * 0.46,
        rh * 0.44,
        40,
        rw * 0.48,
        rh * 0.48,
        rw * 0.6,
      );
      sunGrad.addColorStop(0, 'rgba(255, 206, 134, 0.09)');
      sunGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.03)');
      sunGrad.addColorStop(1, 'rgba(18, 12, 28, 0.28)');
      bctx.fillStyle = sunGrad;
      bctx.fillRect(0, 0, rw, rh);
    }
  }

  if (cachedBgCanvas) {
    ctx.drawImage(cachedBgCanvas, 0, 0, viewportW, viewportH);
  }
}

function drawBraziersAndRiftMarkers(ctx: CanvasRenderingContext2D, time: number): void {
  // Subtle glowing flame flickers aligned to the stone braziers in the ruins artwork
  const braziers = [
    { x: 382, y: 112 },
    { x: 1118, y: 245 },
    { x: 680, y: 588 },
  ];
  for (let i = 0; i < braziers.length; i++) {
    const b = braziers[i];
    const flicker = 0.85 + Math.sin(time * 9 + i * 2.1) * 0.15;
    const grad = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, 68 * flicker);
    grad.addColorStop(0, 'rgba(255, 224, 130, 0.48)');
    grad.addColorStop(0.45, 'rgba(251, 146, 60, 0.22)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 68 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle carved rune ring at the center pedestal for the Sunset Battery
  const midX = WORLD_WIDTH * 0.5;
  const midY = WORLD_HEIGHT * 0.5;
  ctx.save();
  ctx.translate(midX, midY);
  ctx.scale(1, 0.52);
  ctx.strokeStyle = 'rgba(252, 211, 132, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBushes25D(ctx: CanvasRenderingContext2D, time: number): void {
  for (let i = 0; i < ARENA_BUSHES.length; i++) {
    const b = ARENA_BUSHES[i];
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.62;
    ctx.save();

    // Soft dusk shadow seamlessly grounding the grass patch onto cobblestones
    ctx.fillStyle = 'rgba(20, 14, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, b.w * 0.54, b.h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm mossy stone base cluster matching the Sunset Ruins foliage palette
    const mounds = [
      { ox: -b.w * 0.28, oy: 4, rx: 24, ry: 13 },
      { ox: 0, oy: 2, rx: 32, ry: 16 },
      { ox: b.w * 0.28, oy: 5, rx: 22, ry: 12 },
    ];
    for (let m = 0; m < mounds.length; m++) {
      const md = mounds[m];
      ctx.fillStyle = '#2A3324';
      ctx.beginPath();
      ctx.ellipse(cx + md.ox, cy + md.oy, md.rx, md.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Organic painterly curved sunset-lit grass tufts (warm olive/sage/gold — no neon spikes!)
    const tufts = 7;
    for (let k = 0; k < tufts; k++) {
      const t = k / (tufts - 1);
      const gx = b.x + 16 + t * (b.w - 32);
      const gy = cy + (k % 2 === 0 ? 4 : -2);
      const h = 16 + ((k * 7 + i * 5) % 11);
      const sway = Math.sin(time * 2.0 + k * 1.1 + i * 1.7) * 2.5;
      const curve = (k % 2 === 0 ? -1 : 1) * 6;

      // Shadowed olive back blade
      ctx.fillStyle = '#344229';
      ctx.beginPath();
      ctx.moveTo(gx - 7, gy + 4);
      ctx.quadraticCurveTo(gx + curve * 0.5 + sway, gy - h * 0.7, gx + curve + sway, gy - h);
      ctx.quadraticCurveTo(gx + 4 + sway * 0.6, gy - h * 0.35, gx + 6, gy + 4);
      ctx.closePath();
      ctx.fill();

      // Golden-hour sunlit tip highlight
      ctx.fillStyle = k % 3 === 0 ? '#A48C4E' : '#5E6E3A';
      ctx.beginPath();
      ctx.moveTo(gx - 2, gy + 2);
      ctx.quadraticCurveTo(gx + curve * 0.7 + sway, gy - h * 0.6, gx + curve + 3 + sway, gy - h * 0.88);
      ctx.quadraticCurveTo(gx + 5 + sway * 0.5, gy - h * 0.25, gx + 4, gy + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawStonePillar25D(
  ctx: CanvasRenderingContext2D,
  w: (typeof ARENA_WALLS)[number],
  bounceFlash: number,
  time: number,
): void {
  if (w.kind !== 'pillar') return;

  ctx.save();
  // Soft elongated sunset cast shadow to bottom-right (matches arena lighting direction!)
  ctx.fillStyle = 'rgba(22, 13, 30, 0.44)';
  ctx.beginPath();
  ctx.moveTo(w.x + w.w - 2, w.y + 14);
  ctx.lineTo(w.x + w.w + 28, w.y + 32);
  ctx.lineTo(w.x + w.w + 26, w.y + w.h + 16);
  ctx.lineTo(w.x + 12, w.y + w.h + 16);
  ctx.lineTo(w.x, w.y + w.h - 2);
  ctx.closePath();
  ctx.fill();

  // Weathered carved ruin stone base plinth
  ctx.fillStyle = '#332534';
  ctx.strokeStyle = '#18111E';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, w.x - 4, w.y + w.h - 22, w.w + 8, 24, 6);
  ctx.fill();
  ctx.stroke();

  // Main sandstone-mauve pillar body matching the Sunset Ruins masonry
  const frontGrad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
  frontGrad.addColorStop(0, '#78555C');
  frontGrad.addColorStop(0.5, '#543C4A');
  frontGrad.addColorStop(1, '#312333');
  ctx.fillStyle = frontGrad;
  drawRoundedRect(ctx, w.x, w.y, w.w, w.h - 4, 7);
  ctx.fill();

  // Subtle carved stone masonry joints & sunset rim highlight on left edge
  ctx.strokeStyle = 'rgba(24, 16, 30, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w.x + 4, w.y + w.h * 0.36);
  ctx.lineTo(w.x + w.w - 4, w.y + w.h * 0.36);
  ctx.moveTo(w.x + 4, w.y + w.h * 0.68);
  ctx.lineTo(w.x + w.w - 4, w.y + w.h * 0.68);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 198, 134, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w.x + 3, w.y + 18);
  ctx.lineTo(w.x + 3, w.y + w.h - 10);
  ctx.stroke();

  // Warm sunlit beveled stone cap
  const topGrad = ctx.createLinearGradient(w.x, w.y - 8, w.x + w.w, w.y + 20);
  topGrad.addColorStop(0, '#C58A6E');
  topGrad.addColorStop(0.55, '#8A5D5E');
  topGrad.addColorStop(1, '#583E4B');
  ctx.fillStyle = topGrad;
  drawRoundedRect(ctx, w.x - 2, w.y - 6, w.w + 4, 22, 6);
  ctx.fill();

  // Crisp comic ink outline + gold flash on hook ricochet
  ctx.strokeStyle = bounceFlash > 0 ? '#FDE047' : '#18111E';
  ctx.lineWidth = bounceFlash > 0 ? 3.2 : 2.2;
  drawRoundedRect(ctx, w.x, w.y - 6, w.w, w.h + 2, 7);
  ctx.stroke();

  // Subtle glowing engraved rune emblem
  const cx = w.x + w.w * 0.5;
  const cy = w.y + w.h * 0.52;
  const pulse = 0.55 + Math.sin(time * 3.6 + (w.era === 'future' ? 1.5 : 0)) * 0.25;
  ctx.fillStyle =
    w.era === 'future'
      ? `rgba(125, 211, 252, ${pulse})`
      : `rgba(253, 211, 108, ${pulse})`;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx, cy + 10);
  ctx.lineTo(cx - 7, cy);
  ctx.closePath();
  ctx.fill();

  // Iron brazier bowl & warm flickering ember flame on top
  const fy = w.y - 7;
  ctx.fillStyle = '#241B29';
  ctx.strokeStyle = '#140E18';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(cx, fy + 2, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const flameH = 12 + Math.sin(time * 12 + cx) * 2.5;
  const glow = ctx.createRadialGradient(cx, fy - 4, 2, cx, fy - 4, 30);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
  glow.addColorStop(0.55, 'rgba(249, 115, 22, 0.22)');
  glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, fy - 4, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.moveTo(cx - 7, fy + 1);
  ctx.quadraticCurveTo(cx - 3, fy - flameH, cx, fy - flameH - 3);
  ctx.quadraticCurveTo(cx + 3, fy - flameH, cx + 7, fy + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, fy);
  ctx.quadraticCurveTo(cx, fy - flameH * 0.72, cx + 3.5, fy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawSunsetBatteryRune(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const rune = world.riftRune;
  ctx.save();
  ctx.translate(rune.x, rune.y);

  if (!rune.active) {
    const pct = Math.max(0, Math.min(1, 1 - rune.respawnTimer / 26));
    ctx.scale(1, 0.56);
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.6)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, -Math.PI * 0.5, -Math.PI * 0.5 + pct * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 10, 26, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const hover = Math.sin(rune.pulsePhase) * 4.5 - 6;
  ctx.translate(0, hover);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  glow.addColorStop(0, 'rgba(249, 168, 212, 0.52)');
  glow.addColorStop(0.55, 'rgba(251, 146, 60, 0.25)');
  glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  // Translucent light-pink Sunset Battery capsule ("Закатная Батарейка")
  ctx.fillStyle = 'rgba(251, 207, 232, 0.42)';
  ctx.strokeStyle = '#1C111E';
  ctx.lineWidth = 3.2;
  drawRoundedRect(ctx, -11, -18, 22, 34, 7);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#F9A8D4';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, -10, -17, 20, 32, 6);
  ctx.stroke();

  ctx.fillStyle = '#FCE6A6';
  ctx.strokeStyle = '#1C111E';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, -5, -22, 10, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  const sandGrad = ctx.createLinearGradient(0, -10, 0, 14);
  sandGrad.addColorStop(0, '#FDBA74');
  sandGrad.addColorStop(0.55, '#FB7185');
  sandGrad.addColorStop(1, '#C084FC');
  ctx.fillStyle = sandGrad;
  drawRoundedRect(ctx, -7.5, -7, 15, 21, 4);
  ctx.fill();

  // Orbiting crisp black & white pixels
  for (let i = 0; i < 6; i++) {
    const a = rune.pulsePhase * 0.9 + (i * Math.PI * 2) / 6;
    const px = Math.cos(a) * 23;
    const py = Math.sin(a) * 12;
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#111116';
    ctx.fillRect(px - 2.3, py - 2.3, 4.6, 4.6);
  }
  ctx.restore();
}

function drawFeetRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  primaryColor: string,
  secondaryColor: string,
  time: number,
  segments = 4,
): void {
  const ry = rx * 0.44;
  ctx.save();
  ctx.translate(x, y + 6);

  // Soft dark ground contact shadow
  ctx.fillStyle = 'rgba(15, 10, 22, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 2, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Double-layered luminous isometric MOBA ring (matches screenshot Samy/Knight/Alchemist/Enemies!)
  ctx.scale(1, 0.44);
  const glow = ctx.createRadialGradient(0, 0, rx * 0.5, 0, 0, rx * 1.36);
  glow.addColorStop(0, 'rgba(0,0,0,0)');
  glow.addColorStop(0.68, secondaryColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 1.36, 0, Math.PI * 2);
  ctx.fill();

  // Continuous crisp inner targeting ring
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.88, 0, Math.PI * 2);
  ctx.stroke();

  // Bright segmented outer arcade ring
  ctx.globalAlpha = 1;
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  const rot = time * 0.65;
  const arcLen = (Math.PI * 2) / segments;
  for (let s = 0; s < segments; s++) {
    const start = rot + s * arcLen + 0.16;
    const end = rot + (s + 1) * arcLen - 0.16;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.12, start, end);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMobaHpBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  hp: number,
  ghostHp: number,
  maxHp: number,
  fillColor: string,
  levelBadge?: number,
): void {
  const h = 9;
  const left = x - w * 0.5;
  const top = y - h * 0.5;
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const ghostRatio = Math.max(ratio, Math.min(1, ghostHp / Math.max(1, maxHp)));

  // Thick comic dark frame
  ctx.fillStyle = '#0D0E15';
  drawRoundedRect(ctx, left - 2, top - 2, w + 4, h + 4, 3.5);
  ctx.fill();

  // Delayed white ghost drain
  ctx.fillStyle = 'rgba(255, 245, 228, 0.78)';
  ctx.fillRect(left, top, w * ghostRatio, h);

  // Vivid glossy HP fill
  ctx.fillStyle = fillColor;
  ctx.fillRect(left, top, w * ratio, h);

  // Subtle top glossy highlight stripe (MOBA polish!)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(left, top, w * ratio, 2.5);

  // 5 bold segmented dividers matching screenshot
  ctx.strokeStyle = '#0D0E15';
  ctx.lineWidth = 1.6;
  const segs = 5;
  for (let s = 1; s < segs; s++) {
    const sx = left + (w * s) / segs;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx, top + h);
    ctx.stroke();
  }

  // Circular Level Badge docked on left side (just like "7" on screenshot!)
  if (levelBadge !== undefined) {
    const bx = left - 10;
    ctx.fillStyle = '#121520';
    ctx.strokeStyle = '#DCE4F2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(bx, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(levelBadge), bx, y + 0.5);
  }
}

function drawSpriteAnchored(
  ctx: CanvasRenderingContext2D,
  sprite: ProcessedSprite,
  x: number,
  footY: number,
  targetHeight: number,
  facingLeft: boolean,
  scaleX = 1,
  scaleY = 1,
  leanRad = 0,
  hitFlash = 0,
): void {
  const aspect = sprite.w / Math.max(1, sprite.h);
  const drawH = targetHeight;
  const drawW = drawH * aspect;

  ctx.save();
  ctx.translate(x, footY);
  if (leanRad !== 0) ctx.rotate(leanRad);
  ctx.scale((facingLeft ? -1 : 1) * scaleX, scaleY);
  ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);

  // Clean bright flash overlay on hit without destroying alpha transparency
  if (hitFlash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(0.65, hitFlash * 5);
    ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);
  }
  ctx.restore();
}

function drawHookAimPreview(ctx: CanvasRenderingContext2D, world: WorldState, input: InputSnapshot): void {
  if (world.phase !== 'playing') return;

  ctx.save();
  if (world.sami.heroId === 'samy' && world.hook.state === 'READY' && !world.sami.ultActive) {
    const maxDist = HOOK_MAX_DIST * world.sami.talents.hookRangeMult;
    const preview = computeHookPreview(
      world.sami.x,
      world.sami.y,
      input.aimX,
      input.aimY,
      maxDist,
      ARENA_WALLS,
    );
    const ready = world.hook.cooldown <= 0;

    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -world.time * 36;
    ctx.lineWidth = ready ? 2.6 : 1.5;
    ctx.strokeStyle = ready ? 'rgba(253, 224, 71, 0.58)' : 'rgba(253, 224, 71, 0.2)';
    ctx.beginPath();
    ctx.moveTo(preview.points[0].x, preview.points[0].y);
    ctx.lineTo(preview.points[1].x, preview.points[1].y);
    ctx.stroke();

    if (preview.bounced && preview.points.length === 3 && preview.bouncePoint) {
      ctx.strokeStyle = ready ? 'rgba(250, 204, 21, 0.85)' : 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.moveTo(preview.points[1].x, preview.points[1].y);
      ctx.lineTo(preview.points[2].x, preview.points[2].y);
      ctx.stroke();

      ctx.setLineDash([]);
      const bp = preview.bouncePoint;
      ctx.fillStyle = ready ? '#FEF08A' : 'rgba(254, 240, 138, 0.4)';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  // Crisp cursor reticle
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(input.aimX, input.aimY, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle =
    world.sami.heroId === 'lora'
      ? '#34D399'
      : world.sami.heroId === 'ren'
        ? '#FB923C'
        : '#EF4444';
  ctx.beginPath();
  ctx.arc(input.aimX, input.aimY, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeroAbilitiesUnderlay(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const { sami } = world;

  if (sami.heroId === 'samy' && sami.smokeActive) {
    const r = SMOKE_RADIUS * sami.talents.smokeRadiusMult;
    ctx.save();
    ctx.translate(sami.x, sami.y);
    ctx.scale(1, 0.62);
    const grad = ctx.createRadialGradient(0, 0, 16, 0, 0, r);
    grad.addColorStop(0, 'rgba(244, 114, 182, 0.18)');
    grad.addColorStop(0.55, 'rgba(192, 132, 252, 0.28)');
    grad.addColorStop(0.88, 'rgba(56, 189, 248, 0.25)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -world.time * 48;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    for (let i = 0; i < 10; i++) {
      const a = sami.smokeAngle + (i * Math.PI * 2) / 10;
      const distR = r * (0.64 + 0.16 * Math.sin(world.time * 3 + i * 1.4));
      const dx = sami.x + Math.cos(a) * distR;
      const dy = sami.y + Math.sin(a) * distR * 0.62;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a + world.time * 2);
      ctx.fillStyle = DRAGEE_COLORS[i % DRAGEE_COLORS.length];
      ctx.strokeStyle = '#1A111D';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, -4.5, -2.2, 9, 4.4, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (sami.heroId === 'lora' && sami.sirenActive) {
    ctx.save();
    ctx.translate(sami.x, sami.y);
    ctx.scale(1, 0.62);
    const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, LORA_SIREN_RADIUS);
    grad.addColorStop(0, 'rgba(52, 211, 153, 0.3)');
    grad.addColorStop(0.65, 'rgba(244, 114, 182, 0.18)');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, LORA_SIREN_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    for (let ring = 0; ring < 3; ring++) {
      const phase = (world.time * 1.4 + ring / 3) % 1;
      const ringR = LORA_SIREN_RADIUS * (1 - phase);
      ctx.strokeStyle = `rgba(110, 231, 183, ${0.6 * (1 - phase)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(12, ringR), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < world.delayedZones.length; i++) {
    const z = world.delayedZones[i];
    const progress = 1 - z.delay / z.maxDelay;
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.scale(1, 0.62);
    ctx.fillStyle = `rgba(52, 211, 153, ${0.18 + progress * 0.28})`;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, z.radius * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (sami.heroId === 'ren' && sami.renRemnant.active) {
    const rem = sami.renRemnant;
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(rem.x, rem.y);
    ctx.lineTo(sami.x, sami.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(251, 146, 60, 0.38)';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(rem.x, rem.y, sami.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawVelvetRopeAndCarabiner(ctx: CanvasRenderingContext2D, world: WorldState): void {
  if (world.sami.heroId !== 'samy') return;
  const { hook, sami } = world;
  if (hook.state === 'READY') return;

  ctx.save();
  const points =
    hook.hasBounced && hook.state === 'FLYING'
      ? [
          { x: sami.x, y: sami.y - 12 },
          { x: hook.bounceX, y: hook.bounceY },
          { x: hook.x, y: hook.y - 10 },
        ]
      : [
          { x: sami.x, y: sami.y - 12 },
          { x: hook.x, y: hook.y - 10 },
        ];

  // Blazing golden energy streak behind the hook (matches screenshot hero shot!)
  const startPt = points[points.length - 2];
  const endPt = points[points.length - 1];
  const trailGrad = ctx.createLinearGradient(startPt.x, startPt.y, endPt.x, endPt.y);
  trailGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  trailGrad.addColorStop(0.55, 'rgba(251, 191, 36, 0.35)');
  trailGrad.addColorStop(1, 'rgba(254, 249, 195, 0.85)');
  ctx.strokeStyle = trailGrad;
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startPt.x, startPt.y);
  ctx.lineTo(endPt.x, endPt.y);
  ctx.stroke();

  // Rope ground shadow
  ctx.strokeStyle = 'rgba(15, 8, 22, 0.45)';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y + 18);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y + 18);
  ctx.stroke();

  // Thick comic dark ink outline + rich braided crimson velvet rope
  ctx.strokeStyle = '#1E0B10';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();

  ctx.strokeStyle = '#C81D25';
  ctx.lineWidth = 7.5;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 226, 150, 0.45)';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ricochet spark burst at wall bounce point
  if (hook.hasBounced && hook.state === 'FLYING') {
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(hook.bounceX, hook.bounceY, 6 + hook.bounceFlash * 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Massive gleaming Golden VIP Carabiner head + hanging VIP key tag (matches screenshot!)
  const angle = Math.atan2(
    hook.state === 'FLYING' ? hook.dirY : hook.y - sami.y,
    hook.state === 'FLYING' ? hook.dirX : hook.x - sami.x,
  );
  ctx.translate(endPt.x, endPt.y);
  ctx.rotate(angle);

  // Blazing golden radial flare around carabiner
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
  glow.addColorStop(0, 'rgba(255, 253, 215, 0.92)');
  glow.addColorStop(0.45, 'rgba(250, 204, 21, 0.48)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();

  // Hanging brown leather "VIP" bellhop tag on collar
  ctx.save();
  ctx.rotate(-0.35);
  ctx.fillStyle = '#925B33';
  ctx.strokeStyle = '#1E110A';
  ctx.lineWidth = 2.2;
  drawRoundedRect(ctx, -26, -24, 18, 12, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Comic ink outer silhouette (bold & readable from top-down camera!)
  ctx.strokeStyle = '#1E110A';
  ctx.lineWidth = 14;
  drawRoundedRect(ctx, -22, -16, 44, 32, 13);
  ctx.stroke();

  // Metallic gold carabiner body
  const goldGrad = ctx.createLinearGradient(-22, -16, 22, 16);
  goldGrad.addColorStop(0, '#FFFBEB');
  goldGrad.addColorStop(0.45, '#FACC15');
  goldGrad.addColorStop(1, '#B45309');
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 8.5;
  drawRoundedRect(ctx, -22, -16, 44, 32, 13);
  ctx.stroke();

  // Specular highlight & VIP collar ring
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8, -16);
  ctx.lineTo(12, -16);
  ctx.stroke();

  ctx.fillStyle = '#EAB308';
  ctx.strokeStyle = '#1E110A';
  ctx.lineWidth = 2.2;
  ctx.fillRect(-30, -7, 10, 14);
  ctx.strokeRect(-30, -7, 10, 14);

  ctx.restore();
}

function drawCreep25D(ctx: CanvasRenderingContext2D, c: CreepEntity): void {
  const isBlue = c.team === 'blue';
  const facingLeft = Math.cos(c.facingAngle) < 0;
  const bob = Math.abs(Math.sin(c.walkPhase)) * 3;

  ctx.save();
  ctx.translate(c.x, c.y);

  // Shadow
  ctx.fillStyle = 'rgba(15, 10, 22, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 14, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  if (facingLeft) ctx.scale(-1, 1);

  const ink = '#14101A';
  const armorMain = c.hitFlash > 0 ? '#FFFFFF' : isBlue ? '#2563EB' : '#DC2626';
  const armorHi = isBlue ? '#60A5FA' : '#F87171';

  // Little boots
  ctx.fillStyle = '#1E1B26';
  ctx.fillRect(-7, -2, 5, 7);
  ctx.fillRect(2, -2, 5, 7);

  // Armored body tunic
  ctx.fillStyle = armorMain;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -9, -18, 18, 17, 5);
  ctx.fill();
  ctx.stroke();

  // Tiny helmeted head + visor
  ctx.fillStyle = c.hitFlash > 0 ? '#FFF' : '#475569';
  ctx.beginPath();
  ctx.arc(0, -23, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = armorHi;
  ctx.beginPath();
  ctx.moveTo(-2, -31);
  ctx.lineTo(3, -36);
  ctx.lineTo(6, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(1, -24, 5, 2.5);

  // Round shield & tiny sword
  ctx.fillStyle = armorHi;
  ctx.beginPath();
  ctx.arc(8, -11, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.lineTo(-14, -22);
  ctx.stroke();

  ctx.restore();

  // Tiny overhead creep HP bar when damaged
  if (c.hp < c.maxHp) {
    drawMobaHpBar(
      ctx,
      c.x,
      c.y - 44,
      30,
      c.hp,
      c.hp,
      c.maxHp,
      isBlue ? '#38BDF8' : '#EF4444',
    );
  }
}

function drawStandingSniperComic(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
  const facingLeft = Math.cos(e.facingAngle) < 0;
  const bob = e.dying ? 0 : Math.abs(Math.sin(e.walkPhase)) * 3.5;
  const isFlash = e.hitFlash > 0;
  const ink = '#120E18';

  ctx.save();
  ctx.translate(e.x, e.y + 8 - bob);
  if (facingLeft) ctx.scale(-1, 1);

  // Tall slick agent legs in black trousers
  ctx.fillStyle = isFlash ? '#FFF' : '#181A24';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -12, -26, 9, 26, 3);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 4, -26, 9, 26, 3);
  ctx.fill();
  ctx.stroke();

  // Sharp tailored black suit coat & flowing coat tails
  ctx.fillStyle = isFlash ? '#FFF' : '#1F2330';
  ctx.beginPath();
  ctx.moveTo(-16, -24);
  ctx.lineTo(-13, -62);
  ctx.lineTo(14, -62);
  ctx.lineTo(18, -22);
  ctx.lineTo(6, -25);
  ctx.lineTo(-4, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp white shirt V & crimson tie
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(-4, -61);
  ctx.lineTo(5, -61);
  ctx.lineTo(1, -46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E11D48';
  ctx.fillRect(0, -59, 2.5, 13);

  // Head + slicked dark hair + dark sunglasses (matches top-right sniper on screenshot!)
  ctx.fillStyle = isFlash ? '#FFF' : '#F3C6A5';
  ctx.beginPath();
  ctx.arc(2, -72, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#14151D';
  ctx.beginPath();
  ctx.arc(1, -76, 11.2, Math.PI, Math.PI * 2.05);
  ctx.fill();

  // Shades
  ctx.fillStyle = '#09090B';
  ctx.fillRect(2, -75, 11, 4.5);
  ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
  ctx.fillRect(4, -74, 4, 2);

  // Long high-tech sniper rifle with scope & warm sunset muzzle glint
  ctx.fillStyle = '#27272A';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.fillRect(-10, -52, 58, 7);
  ctx.strokeRect(-10, -52, 58, 7);
  ctx.fillStyle = '#52525B';
  ctx.fillRect(4, -58, 18, 5);
  ctx.strokeRect(4, -58, 18, 5);
  if (e.attackPhase === 'windup') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(50, -48.5, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAllyHero(ctx: CanvasRenderingContext2D, ally: AllyEntity, time: number): void {
  if (!ally.alive) return;
  const bank = getGameSprites();
  const sprite = bank.sprites[ally.kind];
  const facingLeft = Math.cos(ally.facingAngle) < 0;
  const bob = Math.abs(Math.sin(ally.walkPhase)) * 4;
  const lean = Math.sin(ally.walkPhase) * 0.04;

  // Feet ring matching screenshot: Knight has warm golden ring, Alchemist has lime-emerald ring!
  drawFeetRing(
    ctx,
    ally.x,
    ally.y,
    ally.radius * 1.35,
    ally.kind === 'knight' ? '#FBBF24' : '#4ADE80',
    ally.kind === 'knight' ? 'rgba(251, 191, 36, 0.34)' : 'rgba(74, 222, 128, 0.34)',
    time,
    4,
  );

  // Knight greatsword cleave arc effect when swinging
  if (ally.kind === 'knight' && ally.swingTimer > 0) {
    ctx.save();
    ctx.translate(ally.x, ally.y - 24);
    ctx.rotate(ally.facingAngle);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(10, 0, 52, -0.95, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  const targetH = ally.kind === 'knight' ? 142 : 130;
  if (sprite) {
    drawSpriteAnchored(
      ctx,
      sprite,
      ally.x,
      ally.y + 12 - bob,
      targetH,
      facingLeft,
      1,
      1,
      lean,
      ally.hitFlash,
    );
  } else {
    ctx.fillStyle = ally.kind === 'knight' ? '#64748B' : '#EA580C';
    ctx.beginPath();
    ctx.arc(ally.x, ally.y - 24, ally.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMobaHpBar(
    ctx,
    ally.x,
    ally.y - targetH - 4,
    72,
    ally.hp,
    ally.ghostHp,
    ally.maxHp,
    ally.kind === 'knight' ? '#38BDF8' : '#22C55E',
    ally.level,
  );
}

function drawEnemyHero(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  if (!e.alive) return;
  const bank = getGameSprites();
  const alpha = e.dying ? Math.max(0, e.deathTimer / 0.38) : 1;
  const facingLeft = Math.cos(e.facingAngle) < 0;
  const bob = e.dying ? 0 : Math.abs(Math.sin(e.walkPhase)) * 4;
  const lean = e.dying ? (1 - alpha) * 0.9 : Math.sin(e.walkPhase) * 0.045;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Crimson-red enemy feet ring
  drawFeetRing(
    ctx,
    e.x,
    e.y,
    e.radius * 1.35,
    e.slowed ? '#38BDF8' : '#EF4444',
    e.slowed ? 'rgba(56, 189, 248, 0.36)' : 'rgba(239, 68, 68, 0.35)',
    time,
    4,
  );

  // Fox assassin fiery crimson swirl streak beneath feet (just like bottom-right fox on screenshot!)
  if (e.kind === 'phantom' && !e.dying) {
    ctx.save();
    ctx.translate(e.x, e.y + 2);
    ctx.scale(1, 0.45);
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 1.85, time * 5, time * 5 + 2.3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 1.72, time * 5 + 0.4, time * 5 + 1.9);
    ctx.stroke();
    ctx.restore();
  }

  let targetH = 114;
  if (e.kind === 'bruiser' && bank.sprites.boar) {
    targetH = 132;
    drawSpriteAnchored(
      ctx,
      bank.sprites.boar,
      e.x,
      e.y + 12 - bob,
      targetH,
      facingLeft,
      1,
      1,
      lean,
      e.hitFlash,
    );
  } else if (e.kind === 'phantom' && bank.sprites.fox) {
    targetH = 118;
    drawSpriteAnchored(
      ctx,
      bank.sprites.fox,
      e.x,
      e.y + 12 - bob,
      targetH,
      facingLeft,
      1,
      1,
      lean,
      e.hitFlash,
    );
  } else {
    targetH = 104;
    drawStandingSniperComic(ctx, e);
  }

  if (e.attackPhase === 'stunned') {
    for (let s = 0; s < 3; s++) {
      const sa = time * 6 + (s * Math.PI * 2) / 3;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#18121E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(sa) * 20, e.y - targetH - 4 + Math.sin(sa) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();

  if (!e.dying) {
    drawMobaHpBar(
      ctx,
      e.x,
      e.y - targetH - 4,
      66,
      e.hp,
      e.ghostHp,
      e.maxHp,
      '#EF4444',
      Math.max(1, Math.min(9, 1 + Math.floor(e.maxHp / 260))),
    );
  }
}

function drawPlayerHero(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const { sami } = world;
  const bank = getGameSprites();
  const r = sami.radius;
  const facingLeft = Math.cos(sami.facingAngle) < 0;
  const bob = Math.abs(Math.sin(sami.walkPhase)) * 4.5;
  const lean = Math.sin(sami.walkPhase) * 0.05;

  // Samy Ultimate bite aura around locked enemy
  if (sami.heroId === 'samy' && sami.ultActive && sami.ultTargetId !== null) {
    const target = world.enemies.find((e) => e.id === sami.ultTargetId);
    if (target && target.alive) {
      ctx.save();
      const chomp = Math.abs(Math.sin(sami.ultChompPhase * Math.PI));
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
      ctx.lineWidth = 5 + chomp * 4;
      ctx.beginPath();
      ctx.moveTo(sami.x, sami.y - 26);
      ctx.lineTo(target.x, target.y - 26);
      ctx.stroke();

      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(target.x, target.y - 26, target.radius + 12 + chomp * 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFDF9';
      for (let t = 0; t < 8; t++) {
        const a = (t * Math.PI * 2) / 8 + world.time * 4;
        const outerR = target.radius + 16 - chomp * 6;
        const innerR = target.radius + 4 - chomp * 4;
        ctx.beginPath();
        ctx.moveTo(target.x + Math.cos(a - 0.16) * outerR, target.y - 26 + Math.sin(a - 0.16) * outerR);
        ctx.lineTo(target.x + Math.cos(a) * innerR, target.y - 26 + Math.sin(a) * innerR);
        ctx.lineTo(target.x + Math.cos(a + 0.16) * outerR, target.y - 26 + Math.sin(a + 0.16) * outerR);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Samy melee Ult-ready indicator ring
  if (world.phase === 'playing' && sami.heroId === 'samy' && !sami.ultActive && sami.ultCooldown <= 0) {
    const hasTarget = world.enemies.some(
      (e) => e.alive && !e.dying && Math.hypot(e.x - sami.x, e.y - sami.y) <= r + e.radius + ULT_EXTRA_RANGE,
    );
    if (hasTarget) {
      ctx.save();
      ctx.translate(sami.x, sami.y);
      ctx.scale(1, 0.56);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.52 + 0.25 * Math.sin(world.time * 8)})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r + ULT_EXTRA_RANGE * 0.75, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Iconic glowing cyan-teal double segmented ring under player hero (matches screenshot Samy!)
  drawFeetRing(
    ctx,
    sami.x,
    sami.y,
    r * 1.62,
    '#22D3EE',
    'rgba(34, 211, 238, 0.38)',
    world.time,
    4,
  );

  // Coiled red velvet rope loop resting right at Samy's feet when Hook is READY (matches screenshot!)
  if (sami.heroId === 'samy' && world.hook.state === 'READY') {
    ctx.save();
    ctx.translate(sami.x, sami.y + 4);
    ctx.scale(1, 0.45);
    ctx.strokeStyle = '#1E0B10';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0.2, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = '#C81D25';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if (sami.inBush) {
    ctx.globalAlpha = 0.62;
  }

  // Scale Samy visibly taller as he stacks Dragees!
  const growthBonus = sami.heroId === 'samy' ? Math.min(28, sami.drageeStacks * 3.4) : 0;
  let targetH = 140 + growthBonus;

  if (sami.heroId === 'samy' && bank.sprites.samy) {
    drawSpriteAnchored(
      ctx,
      bank.sprites.samy,
      sami.x,
      sami.y + 14 - bob,
      targetH,
      facingLeft,
      sami.scaleX,
      sami.scaleY,
      lean,
      sami.hitFlash,
    );
  } else if (sami.heroId === 'ren' && bank.sprites.fox) {
    targetH = 126;
    if (sami.primarySwingTimer > 0) {
      ctx.save();
      ctx.translate(sami.x, sami.y - 26);
      ctx.rotate(sami.facingAngle);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(8, 0, r + 34, -1.1, 1.1);
      ctx.stroke();
      ctx.restore();
    }
    drawSpriteAnchored(
      ctx,
      bank.sprites.fox,
      sami.x,
      sami.y + 12 - bob,
      targetH,
      facingLeft,
      sami.scaleX,
      sami.scaleY,
      lean,
      sami.hitFlash,
    );
  } else {
    // Stylized 2.5D standing Witch Lora (or fallback Samy) with comic outlines
    targetH = 108;
    ctx.save();
    ctx.translate(sami.x, sami.y - 28 - bob);
    ctx.scale(sami.scaleX, sami.scaleY);
    const flap = Math.sin(world.time * 7) * 0.16;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(-0.2 + flap);
      ctx.fillStyle = 'rgba(110, 231, 183, 0.45)';
      ctx.strokeStyle = '#14111A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(26, -12, 22, 12, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#065F46';
    ctx.strokeStyle = '#14111A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-20, 32);
    ctx.lineTo(-14, -16);
    ctx.lineTo(14, -16);
    ctx.lineTo(20, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(0, -26, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(-5, -27, 3.2, 0, Math.PI * 2);
    ctx.arc(5, -27, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Active Artifact visual auras (BKB golden shield / Blade Mail crimson spikes)
  if (sami.bkbTimer > 0) {
    ctx.strokeStyle = '#FACC15';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sami.x, sami.y - 36, r + 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (sami.blademailTimer > 0) {
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 3;
    for (let sp = 0; sp < 8; sp++) {
      const sa = world.time * 5 + (sp * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(sami.x + Math.cos(sa) * (r + 14), sami.y - 34 + Math.sin(sa) * (r + 14));
      ctx.lineTo(sami.x + Math.cos(sa) * (r + 28), sami.y - 34 + Math.sin(sa) * (r + 28));
      ctx.stroke();
    }
  }

  ctx.restore();

  // Prominent segmented MOBA HP bar + Level circle directly over player hero!
  drawMobaHpBar(
    ctx,
    sami.x,
    sami.y - targetH - 6,
    76,
    sami.hp,
    sami.ghostHp,
    sami.maxHp,
    '#38BDF8',
    sami.level,
  );
}

function drawProjectilesAndMines(ctx: CanvasRenderingContext2D, world: WorldState): void {
  // Alchemist golden steam fireballs!
  for (let i = 0; i < world.allyProjectiles.length; i++) {
    const p = world.allyProjectiles[i];
    const angle = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y - 24);
    ctx.rotate(angle);
    const tail = ctx.createLinearGradient(-34, 0, 8, 0);
    tail.addColorStop(0, 'rgba(251, 146, 60, 0)');
    tail.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(4, 0);
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(4, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player pollen bolts (Lora)
  for (let i = 0; i < world.playerProjectiles.length; i++) {
    const p = world.playerProjectiles[i];
    ctx.save();
    ctx.fillStyle = 'rgba(110, 231, 183, 0.42)';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 24, p.radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 24, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Explosive mines
  for (let i = 0; i < world.mines.length; i++) {
    const m = world.mines[i];
    const progress = 1 - m.fuse / m.maxFuse;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(1, 0.58);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + progress * 0.28})`;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F87171';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, m.radius * progress, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.fillStyle = '#B91C1C';
    ctx.strokeStyle = '#18121E';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -11, -8, 22, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Enemy sniper tracer bolts
  for (let i = 0; i < world.projectiles.length; i++) {
    const p = world.projectiles[i];
    const angle = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y - 28);
    ctx.rotate(angle);
    const tailGrad = ctx.createLinearGradient(-34, 0, 8, 0);
    tailGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
    tailGrad.addColorStop(1, 'rgba(254, 226, 150, 0.95)');
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();

    ctx.fillStyle = '#FFF7ED';
    ctx.beginPath();
    ctx.ellipse(4, 0, 8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawEnemyTelegraphs(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive || e.dying || e.attackPhase !== 'windup') continue;

    ctx.save();
    if (e.kind === 'sniper') {
      const hit = raycastWalls(e.x, e.y, e.aimDirX, e.aimDirY, 720, ARENA_WALLS, 0);
      const len = hit ? hit.t : 720;
      const urgency = 1 - e.attackTimer / 0.65;
      ctx.strokeStyle = `rgba(254, 215, 102, ${0.42 + urgency * 0.52})`;
      ctx.lineWidth = 2 + urgency * 2.5;
      ctx.setLineDash(urgency > 0.7 ? [] : [9, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 28);
      ctx.lineTo(e.x + e.aimDirX * len, e.y - 28 + e.aimDirY * len);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (e.kind === 'bruiser') {
      const hit = raycastWalls(e.x, e.y, e.aimDirX, e.aimDirY, 320, ARENA_WALLS, e.radius * 0.5);
      const len = hit ? hit.t : 320;
      const angle = Math.atan2(e.aimDirY, e.aimDirX);
      const urgency = 1 - e.attackTimer / 0.6;
      ctx.translate(e.x, e.y);
      ctx.rotate(angle);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + urgency * 0.25})`;
      ctx.fillRect(0, -e.radius, len, e.radius * 2);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.6 + urgency * 0.35})`;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, -e.radius, len, e.radius * 2);
    }
    ctx.restore();
  }
}

function drawParticlesAndFloats(ctx: CanvasRenderingContext2D, world: WorldState): void {
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'spark') {
      ctx.translate(p.x, p.y - 16);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillRect(-p.size * 1.4, -p.size * 0.42, p.size * 2.8, p.size * 0.84);
    } else if (p.shape === 'dragee') {
      ctx.translate(p.x, p.y - 16);
      ctx.rotate(p.life * 8);
      drawRoundedRect(ctx, -p.size, -p.size * 0.5, p.size * 2, p.size, p.size * 0.5);
      ctx.fill();
    } else if (p.shape === 'pixel') {
      ctx.fillRect(p.x - p.size * 0.6, p.y - 16 - p.size * 0.6, p.size * 1.2, p.size * 1.2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y - 16, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (let i = 0; i < world.floatingNumbers.length; i++) {
    const f = world.floatingNumbers[i];
    if (!f.active) continue;
    const alpha = Math.max(0, Math.min(1, (f.life / f.maxLife) * 1.35));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${Math.round(16 * f.scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = 'rgba(15, 10, 22, 0.94)';
    ctx.strokeText(f.text, f.x, f.y - 44);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - 44);
    ctx.restore();
  }
}

function drawDayNightTwilightPass(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  world: WorldState,
): void {
  if (world.nightFactor <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(14, 16, 44, ${0.34 * world.nightFactor})`;
  ctx.fillRect(0, 0, viewportW, viewportH);
  ctx.restore();
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  world: WorldState,
  input: InputSnapshot,
): void {
  ctx.save();

  // 1. Edge-to-edge 2.5D Sunset Ruins painted backdrop (ZERO black bars!)
  drawArenaBackdropFullBleed(ctx, viewportW, viewportH, world.time);

  const vp = computeViewportTransform(viewportW, viewportH);
  const shakeMag = world.shakeTrauma * world.shakeTrauma * 12;
  const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

  ctx.translate(vp.offsetX + shakeX, vp.offsetY + shakeY);
  ctx.scale(vp.scale, vp.scale);

  // 2. Ground lighting, fire braziers, bushes, ability underlays, telegraphs, aim preview
  drawBraziersAndRiftMarkers(ctx, world.time);
  drawBushes25D(ctx, world.time);
  drawHeroAbilitiesUnderlay(ctx, world);
  drawEnemyTelegraphs(ctx, world);
  drawHookAimPreview(ctx, world, input);

  // 3. Y-Sorted 2.5D Painter's Algorithm (pillars, rune, creeps, allies, enemies, player!)
  type DrawItem = { y: number; draw: () => void };
  const drawList: DrawItem[] = [];

  for (let i = 0; i < ARENA_WALLS.length; i++) {
    const w = ARENA_WALLS[i];
    if (w.kind === 'pillar') {
      drawList.push({
        y: w.y + w.h,
        draw: () => drawStonePillar25D(ctx, w, world.hook.bounceFlash, world.time),
      });
    }
  }

  drawList.push({
    y: world.riftRune.y,
    draw: () => drawSunsetBatteryRune(ctx, world),
  });

  for (let i = 0; i < world.creeps.length; i++) {
    const c = world.creeps[i];
    if (!c.alive) continue;
    drawList.push({
      y: c.y,
      draw: () => drawCreep25D(ctx, c),
    });
  }

  for (let i = 0; i < world.allies.length; i++) {
    const a = world.allies[i];
    if (!a.alive) continue;
    drawList.push({
      y: a.y,
      draw: () => drawAllyHero(ctx, a, world.time),
    });
  }

  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive) continue;
    drawList.push({
      y: e.y,
      draw: () => drawEnemyHero(ctx, e, world.time),
    });
  }

  drawList.push({
    y: world.sami.y,
    draw: () => drawPlayerHero(ctx, world),
  });

  drawList.sort((a, b) => a.y - b.y);
  for (let i = 0; i < drawList.length; i++) {
    drawList[i].draw();
  }

  // 4. Foreground action FX: blazing golden VIP hook & velvet rope, projectiles, particles, damage popups
  drawVelvetRopeAndCarabiner(ctx, world);
  drawProjectilesAndMines(ctx, world);
  drawParticlesAndFloats(ctx, world);

  ctx.restore();

  // 5. Night phase subtle indigo twilight glaze
  drawDayNightTwilightPass(ctx, viewportW, viewportH, world);
}
