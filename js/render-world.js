/**
 * World backdrop renderer: sky gradient, sun halo, distant parallax sky-whales,
 * drifting layered cumulus clouds, ambient motes, and floating riveted dock platforms.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from './constants.js';

export function drawSkyBackdrop(ctx, level, time) {
  const theme = level.skyTheme;
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  grad.addColorStop(0, theme.top);
  grad.addColorStop(0.56, theme.mid);
  grad.addColorStop(1, theme.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Soft sunlit atmospheric halo
  const sx = WORLD_WIDTH * theme.sunX;
  const sy = WORLD_HEIGHT * theme.sunY;
  const sunGrad = ctx.createRadialGradient(sx, sy, 18, sx, sy, 390);
  sunGrad.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
  sunGrad.addColorStop(0.22, 'rgba(255, 216, 158, 0.22)');
  sunGrad.addColorStop(1, 'rgba(255, 200, 140, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Distant sun disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 244, 220, 0.28)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, 28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 250, 236, 0.55)';
  ctx.fill();
  ctx.restore();

  // Subtle high-altitude haze bands
  const drift = Math.sin(time * 0.2) * 18;
  ctx.fillStyle = 'rgba(255, 232, 204, 0.055)';
  ctx.fillRect(0, WORLD_HEIGHT * 0.62 + drift * 0.4, WORLD_WIDTH, 70);
  ctx.fillRect(0, WORLD_HEIGHT * 0.78 - drift * 0.3, WORLD_WIDTH, 95);
}

export function drawCloudLayer(ctx, clouds, layer) {
  for (const c of clouds) {
    if (c.layer !== layer) continue;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);

    // Underside shadow
    ctx.fillStyle = `rgba(68, 96, 122, ${c.alpha * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(0, 14, 86, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft layered cumulus puffs
    const puffs = [
      { x: -54, y: 4, r: 28 },
      { x: -24, y: -12, r: 36 },
      { x: 14, y: -16, r: 40 },
      { x: 48, y: -2, r: 30 },
      { x: 70, y: 8, r: 22 },
    ];
    ctx.fillStyle = `rgba(255, 242, 224, ${c.alpha * 0.72})`;
    for (let i = 0; i < Math.min(c.puffs + 1, puffs.length); i++) {
      const p = puffs[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highlight rim
    ctx.fillStyle = `rgba(255, 252, 245, ${c.alpha * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(2, -20, 44, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawSkyWhales(ctx, whales, depthFilter = null) {
  for (const w of whales) {
    if (depthFilter !== null && w.depth !== depthFilter) continue;

    const bob = Math.sin(w.phase) * w.bobAmp;
    const tailWag = Math.sin(w.phase * 1.4) * 14;
    const finBeat = Math.sin(w.phase * 0.9 + 0.6) * 10;

    ctx.save();
    ctx.translate(w.x, w.y + bob);
    ctx.scale(w.dir * w.scale, w.scale);

    const alpha = w.depth === 0 ? 0.38 : w.depth === 1 ? 0.28 : 0.2;
    const bodyGrad = ctx.createLinearGradient(-150, -55, 140, 55);
    bodyGrad.addColorStop(0, `rgba(20, 46, 68, ${alpha + 0.12})`);
    bodyGrad.addColorStop(0.55, `rgba(38, 78, 102, ${alpha})`);
    bodyGrad.addColorStop(1, `rgba(74, 124, 142, ${alpha * 0.75})`);

    // Trailing whale silhouette body
    ctx.beginPath();
    ctx.moveTo(135, -4);
    ctx.bezierCurveTo(118, -46, 36, -62, -48, -38);
    ctx.bezierCurveTo(-105, -22, -142, -8, -172, tailWag * 0.35);
    // Tail fluke
    ctx.lineTo(-210, -28 + tailWag);
    ctx.quadraticCurveTo(-190, 2 + tailWag * 0.7, -214, 28 + tailWag);
    ctx.lineTo(-170, 12 + tailWag * 0.3);
    // Belly
    ctx.bezierCurveTo(-116, 38, -28, 52, 56, 40);
    ctx.bezierCurveTo(106, 32, 132, 18, 135, -4);
    ctx.closePath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Sunlit dorsal ridge
    ctx.beginPath();
    ctx.moveTo(115, -18);
    ctx.bezierCurveTo(75, -52, 12, -52, -45, -34);
    ctx.strokeStyle = `rgba(244, 224, 186, ${alpha * 0.85})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Pectoral wing-fin
    ctx.beginPath();
    ctx.moveTo(28, 22);
    ctx.quadraticCurveTo(-18, 66 + finBeat, -62, 58 + finBeat * 1.15);
    ctx.quadraticCurveTo(-24, 30 + finBeat * 0.4, 8, 18);
    ctx.closePath();
    ctx.fillStyle = `rgba(26, 58, 82, ${alpha + 0.08})`;
    ctx.fill();

    // Gentle glowing sky-whale bioluminescent spots
    ctx.fillStyle = `rgba(128, 240, 232, ${alpha * 1.05})`;
    const spots = [
      { x: 64, y: -12, r: 3.5 },
      { x: 32, y: -18, r: 3 },
      { x: 0, y: -15, r: 2.6 },
      { x: -32, y: -10, r: 2.2 },
    ];
    for (const s of spots) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant dock tether ribbon trailing lightly under the whale
    ctx.beginPath();
    ctx.moveTo(52, 42);
    ctx.quadraticCurveTo(22, 74, -22, 66 + tailWag * 0.25);
    ctx.strokeStyle = `rgba(240, 208, 150, ${alpha * 0.42})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}

export function drawAmbientMotes(ctx, motes) {
  for (const m of motes) {
    const twinkle = 0.65 + 0.35 * Math.sin(m.phase);
    ctx.fillStyle = `rgba(182, 246, 242, ${m.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlatforms(ctx, platforms, time) {
  for (const p of platforms) {
    ctx.save();

    // Hanging underside anchor struts & soft buoy glow
    const midX = p.x + p.w * 0.5;
    ctx.strokeStyle = 'rgba(26, 42, 56, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + 22, p.y + p.h);
    ctx.lineTo(p.x + 12, p.y + p.h + 44);
    ctx.moveTo(p.x + p.w - 22, p.y + p.h);
    ctx.lineTo(p.x + p.w - 12, p.y + p.h + 44);
    ctx.stroke();

    // Soft hover-thruster shimmer under major docks
    if (p.kind !== 'anchor') {
      const pulse = 0.72 + 0.28 * Math.sin(time * 3.1 + p.x * 0.02);
      const glow = ctx.createRadialGradient(
        midX,
        p.y + p.h + 12,
        4,
        midX,
        p.y + p.h + 18,
        p.w * 0.36
      );
      glow.addColorStop(0, `rgba(110, 232, 238, ${0.26 * pulse})`);
      glow.addColorStop(1, 'rgba(110, 232, 238, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x, p.y + p.h - 4, p.w, 60);
    }

    // Platform hull shadow
    ctx.fillStyle = 'rgba(8, 20, 32, 0.42)';
    roundRect(ctx, p.x + 4, p.y + 8, p.w, p.h, 14);
    ctx.fill();

    // Main riveted hull
    const hullGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    hullGrad.addColorStop(0, '#5a7384');
    hullGrad.addColorStop(0.28, '#364d5e');
    hullGrad.addColorStop(1, '#1e2e3b');
    ctx.fillStyle = hullGrad;
    roundRect(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.fill();

    // Brass trim border
    ctx.strokeStyle = p.kind === 'collector' ? '#7cf7ea' : '#c99b57';
    ctx.lineWidth = p.kind === 'collector' ? 2.5 : 2;
    roundRect(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.stroke();

    // Top deck highlight stripe
    ctx.fillStyle = 'rgba(255, 240, 210, 0.14)';
    roundRect(ctx, p.x + 8, p.y + 6, p.w - 16, 12, 6);
    ctx.fill();

    // Rivets
    ctx.fillStyle = 'rgba(235, 204, 148, 0.55)';
    for (let rx = p.x + 14; rx <= p.x + p.w - 14; rx += 28) {
      ctx.beginPath();
      ctx.arc(rx, p.y + 12, 2.1, 0, Math.PI * 2);
      ctx.arc(rx, p.y + p.h - 12, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle mechanical grate lines
    ctx.strokeStyle = 'rgba(18, 30, 42, 0.45)';
    ctx.lineWidth = 1.5;
    for (let gx = p.x + 30; gx < p.x + p.w - 24; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, p.y + 24);
      ctx.lineTo(gx, p.y + p.h - 24);
      ctx.stroke();
    }

    // Tiny dock beacon lamps on corners
    const beaconColor = p.kind === 'emitter' ? '#3cf0e0' : p.kind === 'collector' ? '#5ef2a8' : '#ffd080';
    ctx.fillStyle = beaconColor;
    ctx.beginPath();
    ctx.arc(p.x + 12, p.y + 12, 3, 0, Math.PI * 2);
    ctx.arc(p.x + p.w - 12, p.y + 12, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
