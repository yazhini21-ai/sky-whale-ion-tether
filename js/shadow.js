/**
 * Timestamped 3-second shadow replay engine.
 *
 * Records player snapshots keyed by monotonic simulation time so the shadow
 * delay stays strictly 3.0 seconds regardless of monitor refresh rate or frame drops.
 */

import { SHADOW_CONFIG, FIELD_MODE } from './constants.js';
import { lerp, lerpAngle } from './utils.js';

export class ShadowRecorder {
  constructor(delaySeconds = SHADOW_CONFIG.delaySeconds) {
    this.delaySeconds = delaySeconds;
    this.sampleInterval = SHADOW_CONFIG.sampleInterval;
    this.maxHistorySeconds = Math.max(SHADOW_CONFIG.maxHistorySeconds, delaySeconds + 3);
    this.reset();
  }

  reset(initialState = null) {
    this.history = [];
    this.simTime = 0;
    this.lastSampleTime = -Infinity;
    this.active = false;
    this.armedAt = null;
    this.current = null;
    if (initialState) {
      this.record(0, initialState);
    }
  }

  /**
   * Arm the shadow hazard so it begins manifesting after delaySeconds
   * of recorded player history from the arming moment onward.
   */
  activate(simTime) {
    if (this.active) return false;
    this.active = true;
    this.armedAt = simTime;
    return true;
  }

  record(simTime, state) {
    this.simTime = simTime;

    const shouldPush =
      this.history.length === 0 || simTime - this.lastSampleTime >= this.sampleInterval;

    if (shouldPush) {
      this.history.push({
        t: simTime,
        x: state.x,
        y: state.y,
        tetherLength: state.tetherLength,
        angle: state.angle,
        fieldMode: state.fieldMode || FIELD_MODE.AXIAL,
      });
      this.lastSampleTime = simTime;
    } else {
      // Keep the latest sample fresh for crisp interpolation without growing memory.
      const last = this.history[this.history.length - 1];
      if (simTime >= last.t) {
        this.history.push({
          t: simTime,
          x: state.x,
          y: state.y,
          tetherLength: state.tetherLength,
          angle: state.angle,
          fieldMode: state.fieldMode || FIELD_MODE.AXIAL,
        });
        this.lastSampleTime = simTime;
      }
    }

    // Prune samples older than maxHistorySeconds
    const cutoff = simTime - this.maxHistorySeconds;
    while (this.history.length > 2 && this.history[1].t < cutoff) {
      this.history.shift();
    }

    this.current = this.sampleAt(simTime - this.delaySeconds);
    return this.current;
  }

  sampleAt(targetTime) {
    if (this.history.length === 0) return null;
    if (targetTime < this.history[0].t) return null;

    // Binary search for bracketing samples [low, high] around targetTime
    let lo = 0;
    let hi = this.history.length - 1;
    if (targetTime >= this.history[hi].t) {
      return { ...this.history[hi], t: targetTime };
    }

    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.history[mid].t <= targetTime) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    const a = this.history[lo];
    const b = this.history[hi];
    const span = b.t - a.t;
    const f = span > 1e-6 ? (targetTime - a.t) / span : 0;

    return {
      t: targetTime,
      x: lerp(a.x, b.x, f),
      y: lerp(a.y, b.y, f),
      tetherLength: lerp(a.tetherLength, b.tetherLength, f),
      angle: lerpAngle(a.angle, b.angle, f),
      fieldMode: f < 0.5 ? a.fieldMode : b.fieldMode,
    };
  }

  /**
   * Returns true once the shadow is armed AND has a full 3-second delayed pose.
   */
  isHazardous() {
    if (!this.active || !this.current) return false;
    if (this.armedAt === null) return false;
    return this.simTime - this.armedAt >= this.delaySeconds;
  }

  /**
   * Returns countdown seconds until the armed shadow becomes hazardous (0 if live).
   */
  getWarmupRemaining() {
    if (!this.active || this.armedAt === null) return this.delaySeconds;
    return Math.max(0, this.delaySeconds - (this.simTime - this.armedAt));
  }

  /**
   * Extracts evenly spaced breadcrumb points connecting the delayed shadow
   * to the player's current position so the player can read their exact echo path.
   */
  getTrailPoints(maxPoints = 22) {
    if (!this.active || this.history.length < 2) return [];
    const startT = Math.max(this.simTime - this.delaySeconds, this.history[0].t);
    const endT = this.simTime;
    const span = endT - startT;
    if (span <= 0.05) return [];

    const pts = [];
    for (let i = 0; i <= maxPoints; i++) {
      const t = startT + (span * i) / maxPoints;
      const s = this.sampleAt(t);
      if (s) pts.push({ x: s.x, y: s.y, ratio: i / maxPoints });
    }
    return pts;
  }
}
