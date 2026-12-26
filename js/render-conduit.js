/**
 * Conduit tube, emitter, collection dock, and interactive Field Node renderer.
 */

import { FIELD_META } from './constants.js';
import { dist } from './utils.js';

export function drawWindingTube(ctx, level, time, activeFieldMode, reducedMotion) {
  const pts = level.tube.points;
  const polarities = level.tube.segmentPolarities;
  const outerW = level.tubeRadius * 2;
  const innerW = outerW - 14;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer brass cradle shadow
  tracePolyline(ctx, pts);
  ctx.strokeStyle = 'rgba(7, 18, 28, 0.55)';
  ctx.lineWidth = outerW + 14;
  ctx.stroke();

  // Outer brass flange frame
  tracePolyline(ctx, pts);
  ctx.strokeStyle = '#6c5231';
  ctx.lineWidth = outerW + 8;
  ctx.stroke();

  // Metallic rim highlight
  tracePolyline(ctx, pts);
  ctx.strokeStyle = '#cfa05b';
  ctx.lineWidth = outerW + 2;
  ctx.stroke();

  // Translucent dark-glass interior bore
  tracePolyline(ctx, pts);
  ctx.strokeStyle = 'rgba(11, 29, 44, 0.84)';
  ctx.lineWidth = innerW;
  ctx.stroke();

  // Per-segment resonance color wash & animated flow chevrons
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const pol = polarities[i];
    const meta = FIELD_META[pol];
    const matches = pol === activeFieldMode;

    // Segment tinted glass liner
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = matches ? meta.glow : 'rgba(120, 148, 168, 0.14)';
    ctx.lineWidth = innerW - 10;
    ctx.stroke();

    // Crisp colored polarity edge highlight
    ctx.strokeStyle = meta.color;
    ctx.globalAlpha = matches ? 0.88 : 0.34;
    ctx.lineWidth = matches ? 3.5 : 2;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = reducedMotion ? 0 : -time * (matches ? 36 : 14);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Animated directional chevrons inside the tube
    const segLen = dist(a.x, a.y, b.x, b.y);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const spacing = 54;
    const count = Math.max(2, Math.floor(segLen / spacing));
    const scroll = reducedMotion ? 0 : (time * (matches ? 0.9 : 0.35)) % 1;

    for (let k = 0; k < count; k++) {
      const t = (k + scroll) / count;
      if (t < 0.08 || t > 0.92) continue;
      const cx = a.x + (b.x - a.x) * t;
      const cy = a.y + (b.y - a.y) * t;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-7, -11);
      ctx.lineTo(6, 0);
      ctx.lineTo(-7, 11);
      ctx.strokeStyle = meta.color;
      ctx.globalAlpha = matches ? 0.82 : 0.32;
      ctx.lineWidth = matches ? 3 : 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  // Brass joint collars at each bend
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, level.tubeRadius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 44, 62, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, level.tubeRadius + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(232, 190, 120, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Upper glass specular sheen
  tracePolyline(ctx, pts);
  ctx.strokeStyle = 'rgba(220, 248, 255, 0.14)';
  ctx.lineWidth = innerW * 0.26;
  ctx.stroke();

  ctx.restore();
}

export function drawEmitterAndCollector(ctx, level, time, collectedCount) {
  const em = level.tube.emitter;
  const col = level.tube.collector;
  const progress = Math.min(1, collectedCount / level.targetIons);

  // Emitter muzzle
  ctx.save();
  ctx.translate(em.x, em.y);
  const pulse = 0.85 + 0.15 * Math.sin(time * 4.2);

  const eGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, 56 * pulse);
  eGlow.addColorStop(0, 'rgba(60, 240, 224, 0.65)');
  eGlow.addColorStop(0.5, 'rgba(60, 240, 224, 0.18)');
  eGlow.addColorStop(1, 'rgba(60, 240, 224, 0)');
  ctx.fillStyle = eGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 56 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b3546';
  ctx.strokeStyle = '#d4a156';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7cf7ea';
  ctx.beginPath();
  ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 11px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8f9f5';
  ctx.fillText('EMITTER', 0, -34);
  ctx.restore();

  // Collection Dock
  ctx.save();
  ctx.translate(col.x, col.y);

  const cGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, col.radius * 1.65);
  cGlow.addColorStop(0, 'rgba(94, 242, 168, 0.55)');
  cGlow.addColorStop(0.55, 'rgba(60, 240, 224, 0.18)');
  cGlow.addColorStop(1, 'rgba(60, 240, 224, 0)');
  ctx.fillStyle = cGlow;
  ctx.beginPath();
  ctx.arc(0, 0, col.radius * 1.65, 0, Math.PI * 2);
  ctx.fill();

  // Rotating intake ring
  ctx.save();
  ctx.rotate(time * 0.7);
  ctx.strokeStyle = 'rgba(94, 242, 168, 0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, col.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Progress arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, col.radius - 10, 0, Math.PI * 2);
  ctx.stroke();

  if (progress > 0) {
    ctx.strokeStyle = '#5ef2a8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, col.radius - 10, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
  }

  // Core dock aperture
  ctx.fillStyle = 'rgba(9, 28, 38, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, col.radius - 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e7fff3';
  ctx.font = '700 14px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${collectedCount}/${level.targetIons}`, 0, 0);

  ctx.font = '700 11px Consolas, monospace';
  ctx.fillStyle = '#b4ffe0';
  ctx.fillText('GOAL DOCK', 0, -col.radius - 12);
  ctx.restore();
}

export function drawFieldNodes(ctx, nodes, time) {
  for (const node of nodes) {
    const meta = FIELD_META[node.mode];
    const isActive = node.activeTimer > 0;
    const isCooldown = node.cooldownTimer > 0 && !isActive;

    ctx.save();
    ctx.translate(node.x, node.y);

    // Active relay aura
    if (isActive) {
      const pulse = 0.94 + 0.06 * Math.sin(node.pulsePhase * 2);
      const aura = ctx.createRadialGradient(0, 0, node.radius, 0, 0, node.effectRadius * pulse);
      aura.addColorStop(0, meta.glow);
      aura.addColorStop(0.7, 'rgba(60, 240, 224, 0.06)');
      aura.addColorStop(1, 'rgba(60, 240, 224, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, node.effectRadius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = meta.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 28;
      ctx.beginPath();
      ctx.arc(0, 0, node.effectRadius * 0.92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Hover selection reticle
    if (node.hovered) {
      ctx.strokeStyle = '#fff0be';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 11 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer node housing
    ctx.fillStyle = '#182e3f';
    ctx.strokeStyle = isCooldown ? '#677c8a' : meta.color;
    ctx.lineWidth = isActive ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner core diamond glyph
    ctx.rotate(isActive ? time * 1.6 : 0);
    ctx.fillStyle = isCooldown ? '#495d6c' : meta.color;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Label & timer arc
    ctx.save();
    ctx.translate(node.x, node.y);
    if (isActive) {
      const frac = node.activeTimer / node.activeDuration;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 5, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    } else if (isCooldown) {
      const frac = 1 - node.cooldownTimer / node.cooldown;
      ctx.strokeStyle = 'rgba(200, 214, 224, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + 5, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = '700 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isActive ? meta.color : node.hovered ? '#fff4cf' : '#c6dce6';
    const sub = isActive
      ? `${node.activeTimer.toFixed(1)}s`
      : isCooldown
        ? 'RECHARGING'
        : node.hovered
          ? 'CLICK TO ACTIVATE'
          : node.label.toUpperCase();
    ctx.fillText(sub, 0, node.radius + 17);
    ctx.restore();
  }
}

function tracePolyline(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
}
