/**
 * Collision detection and feedback resolution for Sky-Whale Ion Tether.
 * Handles:
 *  - Ion containment within forgiving winding tube walls
 *  - Ion capture at the Collection Dock
 *  - Player contact with the 3-second trailing shadow echo
 *  - Player contact with snapping winch cables
 *  - Damage, invulnerability frames, and gentle knockback
 */

import { PLAYER_CONFIG, SHADOW_CONFIG, CABLE_STATE, ION_CONFIG } from './constants.js';
import {
  closestPointOnSegment,
  dist,
  normalize,
  projectOntoPolyline,
} from './utils.js';

export function resolveIonTubeCollisions(ions, level) {
  const tubePoints = level.tube.points;
  const maxOffset = Math.max(18, level.tubeRadius - 8);
  const collector = level.tube.collector;
  const collectedEvents = [];

  for (const ion of ions) {
    if (ion.collected) continue;

    // Collection Dock capture check
    const dc = dist(ion.x, ion.y, collector.x, collector.y);
    if (dc <= collector.radius) {
      ion.collected = true;
      collectedEvents.push({ x: ion.x, y: ion.y, ion });
      continue;
    }

    // Soft forgiving tube wall containment
    const proj = projectOntoPolyline(ion.x, ion.y, tubePoints);
    if (proj.distance > maxOffset) {
      const n = normalize(ion.x - proj.x, ion.y - proj.y);
      ion.x = proj.x + n.x * maxOffset;
      ion.y = proj.y + n.y * maxOffset;

      const vn = ion.vx * n.x + ion.vy * n.y;
      if (vn > 0) {
        ion.vx -= (1 + ION_CONFIG.wallRestitution) * vn * n.x;
        ion.vy -= (1 + ION_CONFIG.wallRestitution) * vn * n.y;
      }
    }
  }

  return collectedEvents;
}

export function checkPlayerShadowCollision(player, shadowRecorder) {
  if (!shadowRecorder.isHazardous() || player.invulnTimer > 0) {
    return null;
  }
  const shadowPose = shadowRecorder.current;
  if (!shadowPose) return null;

  const d = dist(player.x, player.y, shadowPose.x, shadowPose.y);
  const hitDist = PLAYER_CONFIG.hubRadius + SHADOW_CONFIG.hitRadius;
  if (d <= hitDist) {
    const n = normalize(player.x - shadowPose.x, player.y - shadowPose.y);
    return {
      source: 'shadow',
      damage: PLAYER_CONFIG.shadowDamage,
      label: 'SHADOW ECHO',
      knockX: (n.len > 0 ? n.x : 1) * 210,
      knockY: (n.len > 0 ? n.y : 0) * 210,
      x: (player.x + shadowPose.x) * 0.5,
      y: (player.y + shadowPose.y) * 0.5,
    };
  }
  return null;
}

export function checkPlayerCableCollision(player, cables) {
  if (player.invulnTimer > 0) return null;

  for (const cable of cables) {
    if (cable.state !== CABLE_STATE.SNAP) continue;
    const hit = closestPointOnSegment(player.x, player.y, cable.ax, cable.ay, cable.bx, cable.by);
    const hitDist = PLAYER_CONFIG.hubRadius + (cable.hitThickness || 16);
    if (hit.distance <= hitDist) {
      const n = normalize(player.x - hit.x, player.y - hit.y);
      return {
        source: 'cable',
        damage: PLAYER_CONFIG.cableDamage,
        label: 'CABLE SNAP',
        knockX: (n.len > 0 ? n.x : 0) * 250,
        knockY: (n.len > 0 ? n.y : -1) * 250,
        x: hit.x,
        y: hit.y,
        cable,
      };
    }
  }
  return null;
}

export function applyDamage(player, hit) {
  if (!hit || player.invulnTimer > 0) return false;
  player.integrity = Math.max(0, player.integrity - hit.damage);
  player.invulnTimer = PLAYER_CONFIG.invulnDuration;
  player.hitFlash = 1.0;
  player.vx = hit.knockX;
  player.vy = hit.knockY;
  return true;
}
