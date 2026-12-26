/**
 * Physics simulation for the four-pole winch assembly, quadrupole field forces,
 * tether length/tension, field node activation, and ion guidance through winding tubes.
 */

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FIELD_MODE,
  PLAYER_CONFIG,
  ION_CONFIG,
} from './constants.js';
import {
  clamp,
  dist,
  lerp,
  lerpAngle,
  projectOntoPolyline,
} from './utils.js';

export function createPlayer(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    tetherLength: PLAYER_CONFIG.defaultTether,
    tension: 0.42,
    angle: 0,
    targetAngle: 0,
    fieldMode: FIELD_MODE.AXIAL,
    fieldTransition: 0,
    pulseTimer: 0,
    integrity: PLAYER_CONFIG.maxIntegrity,
    invulnTimer: 0,
    hitFlash: 0,
    totalMoved: 0,
    tetherAdjusted: 0,
    fieldSwitches: 0,
  };
}

export function createNodeState(nodeDef) {
  return {
    ...nodeDef,
    activeTimer: 0,
    cooldownTimer: 0,
    hovered: false,
    pulsePhase: Math.random() * Math.PI * 2,
  };
}

export function createIon(emitter, index = 0) {
  const spread = (Math.random() - 0.5) * 28;
  return {
    id: index,
    x: emitter.x + (Math.random() - 0.5) * 14,
    y: emitter.y + spread,
    vx: 44 + Math.random() * 14,
    vy: (Math.random() - 0.5) * 10,
    radius: ION_CONFIG.radius,
    trail: [],
    resonating: false,
    influenced: false,
    boostedByNode: false,
    phase: Math.random() * Math.PI * 2,
    wobbleSeed: Math.random() * 100,
    age: 0,
    collected: false,
  };
}

export function updatePlayer(player, input, dt) {
  const move = input.getMoveVector();
  const prevX = player.x;
  const prevY = player.y;

  // Smooth velocity response
  const targetVx = move.x * PLAYER_CONFIG.speed;
  const targetVy = move.y * PLAYER_CONFIG.speed;
  const blend = move.x !== 0 || move.y !== 0 ? PLAYER_CONFIG.accel : PLAYER_CONFIG.damping;
  const factor = 1 - Math.exp(-blend * dt);

  player.vx = lerp(player.vx, targetVx, factor);
  player.vy = lerp(player.vy, targetVy, factor);

  player.x = clamp(
    player.x + player.vx * dt,
    PLAYER_CONFIG.margin,
    WORLD_WIDTH - PLAYER_CONFIG.margin
  );
  player.y = clamp(
    player.y + player.vy * dt,
    PLAYER_CONFIG.margin + 36,
    WORLD_HEIGHT - PLAYER_CONFIG.margin
  );

  player.totalMoved += dist(prevX, prevY, player.x, player.y);

  // Tether pole span (Q shorten / E extend)
  const tetherDelta = input.getTetherDelta();
  if (tetherDelta !== 0) {
    const prevLen = player.tetherLength;
    player.tetherLength = clamp(
      player.tetherLength + tetherDelta * PLAYER_CONFIG.tetherAdjustSpeed * dt,
      PLAYER_CONFIG.minTether,
      PLAYER_CONFIG.maxTether
    );
    player.tetherAdjusted += Math.abs(player.tetherLength - prevLen);
  }

  // Cable tension reflects tether extension + movement strain
  const extRatio =
    (player.tetherLength - PLAYER_CONFIG.minTether) /
    (PLAYER_CONFIG.maxTether - PLAYER_CONFIG.minTether);
  const speedRatio = Math.hypot(player.vx, player.vy) / PLAYER_CONFIG.speed;
  const fieldStrain = player.fieldMode === FIELD_MODE.RADIAL ? 0.08 : 0.0;
  const targetTension = clamp(0.18 + extRatio * 0.64 + speedRatio * 0.14 + fieldStrain, 0.1, 1);
  player.tension = lerp(player.tension, targetTension, 1 - Math.exp(-8 * dt));

  // Aim quadrupole toward mouse subtly; shift base orientation by 90° on mode flip
  const baseOffset = player.fieldMode === FIELD_MODE.RADIAL ? Math.PI / 4 : 0;
  let aimAngle = 0;
  if (input.mouseMoved) {
    const dx = input.mouseX - player.x;
    const dy = input.mouseY - player.y;
    if (dx * dx + dy * dy > 100) {
      // Gentle bias so mouse aim rotates the field visibly without disorienting
      aimAngle = Math.atan2(dy, dx) * 0.35;
    }
  }
  player.targetAngle = baseOffset + aimAngle;
  player.angle = lerpAngle(player.angle, player.targetAngle, 1 - Math.exp(-10 * dt));

  // Timers
  if (player.pulseTimer > 0) player.pulseTimer = Math.max(0, player.pulseTimer - dt);
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt * 2.5);
}

export function updateNodes(nodes, mouseX, mouseY, dt) {
  let hoveredNode = null;
  for (const node of nodes) {
    node.pulsePhase += dt * 2.6;
    if (node.activeTimer > 0) {
      node.activeTimer = Math.max(0, node.activeTimer - dt);
      if (node.activeTimer === 0) {
        node.cooldownTimer = node.cooldown;
      }
    } else if (node.cooldownTimer > 0) {
      node.cooldownTimer = Math.max(0, node.cooldownTimer - dt);
    }

    const d = dist(mouseX, mouseY, node.x, node.y);
    node.hovered = d <= node.radius + 26;
    if (node.hovered) {
      hoveredNode = node;
    }
  }
  return hoveredNode;
}

export function activateNode(node) {
  if (!node) return false;
  if (node.cooldownTimer > 0 && node.activeTimer <= 0) return false;
  node.activeTimer = node.activeDuration;
  node.cooldownTimer = 0;
  return true;
}

/**
 * Evaluate the 2D quadrupole force vector at (ix, iy) generated by a winch hub.
 * Returns { fx, fy, strength } where alternating field modes rotate the saddle 90°,
 * producing a clearly visible change in ion flow direction.
 */
export function computeQuadrupoleForce(ix, iy, player) {
  const range = player.tetherLength + ION_CONFIG.fieldRangePadding;
  const dx = ix - player.x;
  const dy = iy - player.y;
  const d = Math.hypot(dx, dy);
  if (d > range || d < 0.001) {
    return { fx: 0, fy: 0, strength: 0 };
  }

  const falloff = 1 - d / range;
  const focusTightness = lerp(
    1.35,
    0.85,
    (player.tetherLength - PLAYER_CONFIG.minTether) /
      (PLAYER_CONFIG.maxTether - PLAYER_CONFIG.minTether)
  );
  const mag = falloff * falloff * 165 * focusTightness;

  // Rotate coordinates into the player's field frame
  const cos = Math.cos(-player.angle);
  const sin = Math.sin(-player.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  // Quadrupole saddle: focuses one axis while accelerating along the orthogonal axis
  let flx = 0;
  let fly = 0;
  if (player.fieldMode === FIELD_MODE.AXIAL) {
    flx = mag * 0.55;
    fly = -clamp(ly / (range * 0.55), -1, 1) * mag;
  } else {
    flx = -clamp(lx / (range * 0.55), -1, 1) * mag * 0.8;
    fly = (dy >= 0 ? 1 : -1) * mag * 0.45 + mag * 0.25 * Math.sign(ly || 1);
  }

  // Rotate force back to world frame
  const wCos = Math.cos(player.angle);
  const wSin = Math.sin(player.angle);
  return {
    fx: flx * wCos - fly * wSin,
    fy: flx * wSin + fly * wCos,
    strength: falloff,
  };
}

export function updateIons(ions, level, player, nodes, dt, simTime) {
  const tubePoints = level.tube.points;
  const polarities = level.tube.segmentPolarities;
  const collector = level.tube.collector;

  for (const ion of ions) {
    if (ion.collected) continue;
    ion.age += dt;
    ion.phase += dt * 4.5;

    const proj = projectOntoPolyline(ion.x, ion.y, tubePoints);
    const segPolarity = polarities[proj.segmentIndex] || FIELD_MODE.AXIAL;

    // Gentle ambient forward drift so ions feel alive in the cloud conduit
    let fx = proj.tx * ION_CONFIG.baseSpeed * 0.42;
    let fy = proj.ty * ION_CONFIG.baseSpeed * 0.42;

    // Light ambient centering inside the tube
    const toCenterX = proj.x - ion.x;
    const toCenterY = proj.y - ion.y;
    fx += toCenterX * 1.45;
    fy += toCenterY * 1.45;

    // Organic drifting swirl
    const swirl = Math.sin(simTime * 2.1 + ion.wobbleSeed) * 18;
    fx += proj.nx * swirl;
    fy += proj.ny * swirl;

    // Player quadrupole interaction
    const playerRange = player.tetherLength + ION_CONFIG.fieldRangePadding;
    const distToPlayer = dist(ion.x, ion.y, player.x, player.y);
    ion.influenced = distToPlayer <= playerRange;
    ion.resonating = false;
    ion.boostedByNode = false;

    if (ion.influenced) {
      const q = computeQuadrupoleForce(ion.x, ion.y, player);
      const proximity = 1 - distToPlayer / playerRange;
      const matched = player.fieldMode === segPolarity;

      if (matched) {
        // Resonant lock: crisp forward conduit drive + tight centerline focus
        ion.resonating = true;
        const drive = lerp(170, 295, proximity);
        fx += proj.tx * drive + toCenterX * 5.2;
        fy += proj.ty * drive + toCenterY * 5.2;
      } else {
        // Mismatched polarity visibly deflects and slows the ion laterally
        const lateralSign = Math.sin(ion.phase * 0.9 + ion.id) >= 0 ? 1 : -1;
        fx += q.fx * 0.52 + proj.nx * lateralSign * 58 * proximity - proj.tx * 22 * proximity;
        fy += q.fy * 0.52 + proj.ny * lateralSign * 58 * proximity - proj.ty * 22 * proximity;
      }
    }

    // Active Field Nodes act as stationary relay boosters
    for (const node of nodes) {
      if (node.activeTimer <= 0) continue;
      const nd = dist(ion.x, ion.y, node.x, node.y);
      if (nd <= node.effectRadius) {
        const nf = 1 - nd / node.effectRadius;
        const nodeMatches = node.mode === segPolarity;
        const boost = nodeMatches ? 270 : 145;
        ion.boostedByNode = true;
        ion.resonating = ion.resonating || nodeMatches;
        fx += proj.tx * boost * (0.45 + nf * 0.7) + toCenterX * 4.2 * nf;
        fy += proj.ty * boost * (0.45 + nf * 0.7) + toCenterY * 4.2 * nf;
      }
    }

    // Gentle magnetic pull near the collection dock mouth
    const cd = dist(ion.x, ion.y, collector.x, collector.y);
    if (cd < collector.radius * 2.2) {
      const pull = (1 - cd / (collector.radius * 2.2)) * 220;
      const dx = collector.x - ion.x;
      const dy = collector.y - ion.y;
      const dLen = Math.hypot(dx, dy) || 1;
      fx += (dx / dLen) * pull;
      fy += (dy / dLen) * pull;
    }

    // Integrate velocity with smooth drag
    ion.vx += fx * dt;
    ion.vy += fy * dt;

    const drag = ion.resonating ? 2.6 : 2.2;
    const damp = Math.exp(-drag * dt);
    ion.vx *= damp;
    ion.vy *= damp;

    // Clamp max speed for readable motion
    const speed = Math.hypot(ion.vx, ion.vy);
    const maxS = ion.resonating ? ION_CONFIG.maxSpeed : ION_CONFIG.maxSpeed * 0.72;
    if (speed > maxS) {
      ion.vx = (ion.vx / speed) * maxS;
      ion.vy = (ion.vy / speed) * maxS;
    }

    ion.x += ion.vx * dt;
    ion.y += ion.vy * dt;

    // Record smooth ion trail
    ion.trail.push({ x: ion.x, y: ion.y, resonating: ion.resonating });
    if (ion.trail.length > ION_CONFIG.trailLength) {
      ion.trail.shift();
    }
  }
}
