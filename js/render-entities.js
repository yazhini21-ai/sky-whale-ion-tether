/**
 * Entity and VFX renderer:
 *  - Four-pole mechanical winch-tether assembly with tensioned cables & quadrupole field lines
 *  - Luminous ions with smooth comet trails
 *  - Snapping winch cables with clear amber/red warning telegraphs
 *  - Three-second trailing shadow echo & dotted temporal ribbon
 *  - Particles, floating feedback text, and damage flash vignette
 */

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FIELD_META,
  PLAYER_CONFIG,
  SHADOW_CONFIG,
  CABLE_STATE,
  PALETTE,
} from './constants.js';
import { getQuadrupolePoles } from './utils.js';

export function drawIons(ctx, ions, time) {
  for (const ion of ions) {
    if (ion.collected) continue;

    // Smooth comet trail
    if (ion.trail.length > 1) {
      for (let i = 1; i < ion.trail.length; i++) {
        const a = ion.trail[i - 1];
        const b = ion.trail[i];
        const ratio = i / ion.trail.length;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = b.resonating
          ? `rgba(116, 255, 240, ${ratio * 0.72})`
          : `rgba(182, 224, 255, ${ratio * 0.42})`;
        ctx.lineWidth = ratio * (b.resonating ? 7.5 : 4.5);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    // Outer ion halo
    const pulse = 1 + 0.14 * Math.sin(time * 7 + ion.phase);
    const haloRadius = (ion.resonating ? 22 : 15) * pulse;
    const halo = ctx.createRadialGradient(ion.x, ion.y, 1, ion.x, ion.y, haloRadius);
    if (ion.resonating) {
      halo.addColorStop(0, 'rgba(235, 255, 252, 0.95)');
      halo.addColorStop(0.35, 'rgba(60, 240, 224, 0.65)');
      halo.addColorStop(1, 'rgba(60, 240, 224, 0)');
    } else if (ion.influenced) {
      halo.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
      halo.addColorStop(0.45, 'rgba(255, 184, 77, 0.42)');
      halo.addColorStop(1, 'rgba(255, 184, 77, 0)');
    } else {
      halo.addColorStop(0, 'rgba(220, 248, 255, 0.88)');
      halo.addColorStop(0.45, 'rgba(116, 205, 255, 0.36)');
      halo.addColorStop(1, 'rgba(116, 205, 255, 0)');
    }

    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ion.x, ion.y, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Bright ion core
    ctx.fillStyle = ion.resonating ? '#ffffff' : '#defaff';
    ctx.beginPath();
    ctx.arc(ion.x, ion.y, ion.radius * (ion.resonating ? 1.08 : 0.95), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPlayerAssembly(ctx, player, time, reducedMotion) {
  const meta = FIELD_META[player.fieldMode];
  const poles = getQuadrupolePoles(player.x, player.y, player.tetherLength, player.angle);
  const invulnBlink = player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;

  ctx.save();
  if (invulnBlink) ctx.globalAlpha = 0.55;

  // Field influence ring
  const range = player.tetherLength + 96;
  const fieldGrad = ctx.createRadialGradient(
    player.x,
    player.y,
    player.tetherLength * 0.25,
    player.x,
    player.y,
    range
  );
  fieldGrad.addColorStop(0, meta.glow);
  fieldGrad.addColorStop(0.55, player.fieldMode === 'axial' ? 'rgba(60, 240, 224, 0.08)' : 'rgba(255, 184, 77, 0.08)');
  fieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fieldGrad;
  ctx.beginPath();
  ctx.arc(player.x, player.y, range, 0, Math.PI * 2);
  ctx.fill();

  // Animated quadrupole field arcs connecting alternating poles
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  const pulse = reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(time * 5.2);
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha *= 0.52;
  const r = player.tetherLength * 0.72 * pulse;
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(r * 0.35, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.12, 0, r * 0.35, r * 0.85);
    ctx.stroke();

    // Small field direction chevrons
    ctx.beginPath();
    const arrowDir = player.fieldMode === 'axial' ? 1 : -1;
    const ax = r * 0.62;
    ctx.moveTo(ax - 4 * arrowDir, -5);
    ctx.lineTo(ax + 3 * arrowDir, 0);
    ctx.lineTo(ax - 4 * arrowDir, 5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Field-switch shockwave ring
  if (player.pulseTimer > 0) {
    const pFrac = 1 - player.pulseTimer / 0.38;
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = (1 - pFrac) * 5;
    ctx.globalAlpha *= 1 - pFrac;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.tetherLength + pFrac * 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = invulnBlink ? 0.55 : 1;
  }

  // Outer dashed tether reach indicator
  ctx.strokeStyle = meta.color;
  ctx.globalAlpha *= 0.3;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.tetherLength, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = invulnBlink ? 0.55 : 1;

  // Tensioned braided cables from hub to the 4 poles
  const tensionColor =
    player.tension > 0.78 ? PALETTE.danger : player.tension > 0.56 ? PALETTE.brassLight : '#b9d4e0';

  for (const pole of poles) {
    const vibrate =
      !reducedMotion && player.tension > 0.65
        ? Math.sin(time * 48 + pole.index * 2.1) * (player.tension - 0.65) * 9
        : 0;
    const mx = (player.x + pole.x) * 0.5 - Math.sin(pole.angle) * vibrate;
    const my = (player.y + pole.y) * 0.5 + Math.cos(pole.angle) * vibrate;

    // Dark cable shadow
    ctx.strokeStyle = 'rgba(10, 22, 34, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.quadraticCurveTo(mx, my, pole.x, pole.y);
    ctx.stroke();

    // Tension core cable
    ctx.strokeStyle = tensionColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.quadraticCurveTo(mx, my, pole.x, pole.y);
    ctx.stroke();
  }

  // Draw the 4 quadrupole poles with clear polarity glyphs (+ / -)
  poles.forEach((pole, idx) => {
    const signLabel = meta.polarityLabels[idx];
    const isPlus = signLabel === '+';
    const poleColor = isPlus ? meta.color : '#ffe9b8';

    // Pole glow
    const pg = ctx.createRadialGradient(pole.x, pole.y, 2, pole.x, pole.y, 18);
    pg.addColorStop(0, poleColor);
    pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(pole.x, pole.y, 18, 0, Math.PI * 2);
    ctx.fill();

    // Mechanical brass cap
    ctx.fillStyle = '#1c3142';
    ctx.strokeStyle = poleColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(pole.x, pole.y, PLAYER_CONFIG.poleRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Polarity symbol
    ctx.fillStyle = poleColor;
    ctx.font = '700 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signLabel, pole.x, pole.y + 0.5);
  });

  // Central winch hub
  ctx.save();
  ctx.translate(player.x, player.y);

  // Hub drop shadow
  ctx.fillStyle = 'rgba(6, 16, 26, 0.5)';
  ctx.beginPath();
  ctx.arc(0, 5, PLAYER_CONFIG.hubRadius + 2, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass gear ring
  ctx.save();
  ctx.rotate(reducedMotion ? 0 : time * 1.1);
  ctx.strokeStyle = '#d4a156';
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_CONFIG.hubRadius + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Steel casing
  const hubGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, PLAYER_CONFIG.hubRadius);
  hubGrad.addColorStop(0, '#6a8699');
  hubGrad.addColorStop(0.65, '#2b4254');
  hubGrad.addColorStop(1, '#182836');
  ctx.fillStyle = hubGrad;
  ctx.strokeStyle = player.hitFlash > 0.2 ? PALETTE.danger : '#f2d08b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_CONFIG.hubRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Active core jewel
  ctx.fillStyle = meta.color;
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function drawShadowEcho(ctx, shadowRecorder, time, reducedMotion) {
  if (!shadowRecorder.active) return;

  // Temporal echo ribbon connecting shadow to player
  const trail = shadowRecorder.getTrailPoints(24);
  if (trail.length > 1) {
    ctx.save();
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1];
      const b = trail[i];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = `rgba(176, 124, 255, ${0.1 + (1 - b.ratio) * 0.28})`;
      ctx.lineWidth = 2 + (1 - b.ratio) * 2.5;
      ctx.setLineDash([5, 7]);
      ctx.stroke();
    }
    ctx.restore();
  }

  const pose = shadowRecorder.current;
  if (!pose) return;

  const isLive = shadowRecorder.isHazardous();
  const warmup = shadowRecorder.getWarmupRemaining();
  const alpha = isLive ? 0.92 : Math.max(0.2, 1 - warmup / SHADOW_CONFIG.delaySeconds) * 0.65;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Haunting radial aura
  const auraR = SHADOW_CONFIG.hitRadius + 24;
  const aura = ctx.createRadialGradient(pose.x, pose.y, 4, pose.x, pose.y, auraR);
  aura.addColorStop(0, isLive ? 'rgba(176, 124, 255, 0.55)' : 'rgba(150, 110, 220, 0.25)');
  aura.addColorStop(0.6, 'rgba(92, 34, 152, 0.22)');
  aura.addColorStop(1, 'rgba(60, 20, 100, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(pose.x, pose.y, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Delayed shadow quadrupole poles
  const poles = getQuadrupolePoles(pose.x, pose.y, pose.tetherLength * 0.85, pose.angle);
  for (const p of poles) {
    ctx.strokeStyle = 'rgba(176, 124, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pose.x, pose.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ctx.fillStyle = '#3a1a66';
    ctx.strokeStyle = '#c59cff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Danger outline ring
  if (isLive) {
    const pulse = reducedMotion ? 1 : 0.94 + 0.08 * Math.sin(time * 8);
    ctx.strokeStyle = '#ff6b9d';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(pose.x, pose.y, (SHADOW_CONFIG.hitRadius + 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Shadow core
  ctx.fillStyle = '#2d124d';
  ctx.strokeStyle = '#d3b3ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(pose.x, pose.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isLive ? '#ff6b9d' : '#b07cff';
  ctx.beginPath();
  ctx.arc(pose.x, pose.y, 6, 0, Math.PI * 2);
  ctx.fill();

  // Readability label
  ctx.font = '700 10px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isLive ? '#ffd2e4' : '#d8c2ff';
  ctx.fillText(isLive ? 'ECHO -3.0s' : `ARMING ${warmup.toFixed(1)}s`, pose.x, pose.y - 29);

  ctx.restore();
}

export function drawSnappingCables(ctx, cables, time, reducedMotion) {
  for (const c of cables) {
    ctx.save();
    const mx = (c.ax + c.bx) * 0.5;
    const my = (c.ay + c.by) * 0.5;
    const dx = c.bx - c.ax;
    const dy = c.by - c.ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    // Anchor mounts
    for (const [px, py] of [[c.ax, c.ay], [c.bx, c.by]]) {
      ctx.fillStyle = '#283c4c';
      ctx.strokeStyle = c.state === CABLE_STATE.CRITICAL || c.state === CABLE_STATE.SNAP ? PALETTE.danger : '#d4a156';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (c.state === CABLE_STATE.IDLE || c.state === CABLE_STATE.COOLDOWN) {
      // Slack safe cable line
      const sag = c.state === CABLE_STATE.COOLDOWN ? 36 : 18;
      ctx.strokeStyle =
        c.state === CABLE_STATE.COOLDOWN ? 'rgba(130, 152, 168, 0.25)' : 'rgba(200, 214, 224, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(c.state === CABLE_STATE.COOLDOWN ? [4, 8] : []);
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.quadraticCurveTo(mx + nx * sag, my + ny * sag, c.bx, c.by);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (c.state === CABLE_STATE.WARN || c.state === CABLE_STATE.CRITICAL) {
      const isCrit = c.state === CABLE_STATE.CRITICAL;
      const jitter = reducedMotion ? 0 : Math.sin(c.whipPhase * (isCrit ? 1.8 : 0.8)) * (isCrit ? 6 : 2.5);
      const color = isCrit ? '#ff4d63' : '#ffba42';

      // Clear warning corridor band
      ctx.strokeStyle = isCrit ? 'rgba(255, 77, 99, 0.22)' : 'rgba(255, 186, 66, 0.14)';
      ctx.lineWidth = c.hitThickness * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.lineTo(c.bx, c.by);
      ctx.stroke();

      // Strained vibrating cable
      ctx.strokeStyle = color;
      ctx.lineWidth = isCrit ? 4.5 : 3.2;
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.quadraticCurveTo(mx + nx * jitter, my + ny * jitter, c.bx, c.by);
      ctx.stroke();

      // Midpoint warning countdown badge
      const blink = !isCrit || Math.floor(time * 12) % 2 === 0;
      if (blink) {
        ctx.fillStyle = '#182430';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(mx, my, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = '700 13px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', mx, my + 1);
      }

      // Progress ring around warning marker
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mx, my, 20, -Math.PI / 2, -Math.PI / 2 + c.progress * Math.PI * 2);
      ctx.stroke();
    } else if (c.state === CABLE_STATE.SNAP) {
      // Active snapping whip hazard arc!
      ctx.strokeStyle = 'rgba(255, 82, 99, 0.55)';
      ctx.lineWidth = c.hitThickness * 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.lineTo(c.bx, c.by);
      ctx.stroke();

      const whip = reducedMotion ? 0 : Math.sin(c.whipPhase * 2.5) * 18;
      ctx.strokeStyle = '#fff1f3';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.quadraticCurveTo(mx + nx * whip, my + ny * whip, c.bx, c.by);
      ctx.stroke();

      ctx.strokeStyle = '#ff3855';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(c.ax, c.ay);
      ctx.quadraticCurveTo(mx - nx * whip * 0.7, my - ny * whip * 0.7, c.bx, c.by);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawFloatingTexts(ctx, texts) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of texts) {
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${t.size || 15}px Consolas, monospace`;
    ctx.fillStyle = 'rgba(8, 18, 28, 0.8)';
    ctx.fillText(t.text, t.x + 1, t.y + 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

export function drawDamageVignette(ctx, intensity) {
  if (intensity <= 0.01) return;
  const grad = ctx.createRadialGradient(
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.5,
    WORLD_WIDTH * 0.28,
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.5,
    WORLD_WIDTH * 0.62
  );
  grad.addColorStop(0, 'rgba(255, 50, 70, 0)');
  grad.addColorStop(1, `rgba(255, 45, 70, ${intensity * 0.45})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
}
