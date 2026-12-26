/**
 * Snapping winch cable hazard state machine and ambient world simulation
 * (drifting cumulus clouds and distant sky-whales).
 */

import { WORLD_WIDTH, WORLD_HEIGHT, CABLE_STATE } from './constants.js';

export function createCables(cableDefs = []) {
  return cableDefs.map((def) => {
    const cable = {
      ...def,
      state: CABLE_STATE.IDLE,
      timer: def.idleTime,
      progress: 0,
      snapFlash: 0,
      justWarned: false,
      justSnapped: false,
      whipPhase: 0,
    };
    // Advance initial phase offset so cables stagger naturally
    let offset = def.initialOffset || 0;
    const cycle = def.idleTime + def.warnTime + def.criticalTime + def.snapTime + def.cooldownTime;
    offset = ((offset % cycle) + cycle) % cycle;
    const phases = [
      [CABLE_STATE.IDLE, def.idleTime],
      [CABLE_STATE.WARN, def.warnTime],
      [CABLE_STATE.CRITICAL, def.criticalTime],
      [CABLE_STATE.SNAP, def.snapTime],
      [CABLE_STATE.COOLDOWN, def.cooldownTime],
    ];
    for (const [state, dur] of phases) {
      if (offset < dur) {
        cable.state = state;
        cable.timer = dur - offset;
        break;
      }
      offset -= dur;
    }
    return cable;
  });
}

export function updateCables(cables, dt) {
  const events = [];

  for (const c of cables) {
    c.justWarned = false;
    c.justSnapped = false;
    c.timer -= dt;
    c.whipPhase += dt * 28;
    if (c.snapFlash > 0) c.snapFlash = Math.max(0, c.snapFlash - dt * 2.5);

    if (c.timer <= 0) {
      switch (c.state) {
        case CABLE_STATE.IDLE:
          c.state = CABLE_STATE.WARN;
          c.timer = c.warnTime;
          c.justWarned = true;
          events.push({ type: 'warn', cable: c });
          break;
        case CABLE_STATE.WARN:
          c.state = CABLE_STATE.CRITICAL;
          c.timer = c.criticalTime;
          break;
        case CABLE_STATE.CRITICAL:
          c.state = CABLE_STATE.SNAP;
          c.timer = c.snapTime;
          c.snapFlash = 1;
          c.justSnapped = true;
          events.push({ type: 'snap', cable: c });
          break;
        case CABLE_STATE.SNAP:
          c.state = CABLE_STATE.COOLDOWN;
          c.timer = c.cooldownTime;
          break;
        case CABLE_STATE.COOLDOWN:
        default:
          c.state = CABLE_STATE.IDLE;
          c.timer = c.idleTime;
          break;
      }
    }

    const dur =
      c.state === CABLE_STATE.IDLE
        ? c.idleTime
        : c.state === CABLE_STATE.WARN
          ? c.warnTime
          : c.state === CABLE_STATE.CRITICAL
            ? c.criticalTime
            : c.state === CABLE_STATE.SNAP
              ? c.snapTime
              : c.cooldownTime;

    c.progress = dur > 0 ? Math.max(0, Math.min(1, 1 - c.timer / dur)) : 0;
  }

  return events;
}

export function createAmbientWorld() {
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const layer = i < 6 ? 0 : i < 11 ? 1 : 2;
    clouds.push({
      x: Math.random() * (WORLD_WIDTH + 360) - 180,
      y: layer === 0 ? 70 + Math.random() * 210 : layer === 1 ? 180 + Math.random() * 340 : 480 + Math.random() * 220,
      scale: layer === 0 ? 0.65 + Math.random() * 0.45 : layer === 1 ? 0.9 + Math.random() * 0.5 : 1.15 + Math.random() * 0.55,
      speed: layer === 0 ? 7 + Math.random() * 6 : layer === 1 ? 14 + Math.random() * 9 : 22 + Math.random() * 12,
      layer,
      alpha: layer === 0 ? 0.34 : layer === 1 ? 0.46 : 0.38,
      puffs: 4 + (i % 3),
    });
  }

  const whales = [
    {
      x: 280,
      y: 165,
      scale: 0.95,
      speed: 14,
      dir: 1,
      phase: 0.4,
      depth: 0,
      bobAmp: 12,
    },
    {
      x: 980,
      y: 525,
      scale: 0.62,
      speed: 9.5,
      dir: -1,
      phase: 2.3,
      depth: 1,
      bobAmp: 8,
    },
    {
      x: 740,
      y: 290,
      scale: 0.42,
      speed: 6.5,
      dir: 1,
      phase: 4.1,
      depth: 2,
      bobAmp: 6,
    },
  ];

  // Subtle floating dust / ion motes in the sky dock atmosphere
  const motes = [];
  for (let i = 0; i < 36; i++) {
    motes.push({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * WORLD_HEIGHT,
      r: 1 + Math.random() * 2.1,
      vx: 8 + Math.random() * 16,
      vy: -3 + Math.random() * 6,
      alpha: 0.2 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return { clouds, whales, motes };
}

export function updateAmbientWorld(ambient, dt, reducedMotion = false) {
  const speedScale = reducedMotion ? 0.2 : 1.0;

  for (const c of ambient.clouds) {
    c.x += c.speed * speedScale * dt;
    if (c.x > WORLD_WIDTH + 240) {
      c.x = -240;
    }
  }

  for (const w of ambient.whales) {
    w.phase += dt * (reducedMotion ? 0.45 : 1.15);
    w.x += w.speed * w.dir * speedScale * dt;
    if (w.dir > 0 && w.x > WORLD_WIDTH + 280) {
      w.x = -280;
    } else if (w.dir < 0 && w.x < -280) {
      w.x = WORLD_WIDTH + 280;
    }
  }

  for (const m of ambient.motes) {
    m.phase += dt * 1.8;
    m.x += m.vx * speedScale * dt;
    m.y += (m.vy + Math.sin(m.phase) * 5) * speedScale * dt;
    if (m.x > WORLD_WIDTH + 10) m.x = -10;
    if (m.y < -10) m.y = WORLD_HEIGHT + 10;
    if (m.y > WORLD_HEIGHT + 10) m.y = -10;
  }
}
