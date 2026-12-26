/**
 * Pure math, vector, and polyline geometry helpers.
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function distSq(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function normalize(x, y) {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 0, y: 0, len: 0 };
  return { x: x / len, y: y / len, len };
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Closest point on segment AB to point P.
 * Returns { x, y, t, distance, distSq }.
 */
export function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = 0;
  if (lenSq > 1e-8) {
    t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  }
  const x = ax + abx * t;
  const y = ay + aby * t;
  const dSq = distSq(px, py, x, y);
  return { x, y, t, distSq: dSq, distance: Math.sqrt(dSq) };
}

/**
 * Find the closest projection of point (px, py) onto a polyline of { x, y } points.
 * Also returns unit tangent (tx, ty), unit normal (nx, ny), segment index, and progress ratio [0..1].
 */
export function projectOntoPolyline(px, py, points) {
  let best = {
    x: points[0].x,
    y: points[0].y,
    distance: Infinity,
    distSq: Infinity,
    segmentIndex: 0,
    t: 0,
    tx: 1,
    ty: 0,
    nx: 0,
    ny: 1,
    arcLength: 0,
    totalLength: 0,
    progress: 0,
  };

  let runningLen = 0;
  let bestArcLen = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = dist(a.x, a.y, b.x, b.y);
    const proj = closestPointOnSegment(px, py, a.x, a.y, b.x, b.y);

    if (proj.distSq < best.distSq) {
      const tx = segLen > 1e-6 ? (b.x - a.x) / segLen : 1;
      const ty = segLen > 1e-6 ? (b.y - a.y) / segLen : 0;
      best = {
        x: proj.x,
        y: proj.y,
        distance: proj.distance,
        distSq: proj.distSq,
        segmentIndex: i,
        t: proj.t,
        tx,
        ty,
        nx: -ty,
        ny: tx,
        arcLength: runningLen + segLen * proj.t,
        totalLength: 0,
        progress: 0,
      };
      bestArcLen = best.arcLength;
    }

    runningLen += segLen;
  }

  best.totalLength = runningLen || 1;
  best.arcLength = bestArcLen;
  best.progress = clamp(bestArcLen / best.totalLength, 0, 1);
  return best;
}

/**
 * Sample a point and tangent along a polyline at normalized progress [0..1].
 */
export function samplePolyline(points, progress) {
  const segLengths = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const l = dist(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    segLengths.push(l);
    total += l;
  }
  const target = clamp(progress, 0, 1) * total;
  let acc = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const l = segLengths[i];
    if (acc + l >= target || i === segLengths.length - 1) {
      const t = l > 1e-6 ? (target - acc) / l : 0;
      const a = points[i];
      const b = points[i + 1];
      const tx = l > 1e-6 ? (b.x - a.x) / l : 1;
      const ty = l > 1e-6 ? (b.y - a.y) / l : 0;
      return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        tx,
        ty,
        segmentIndex: i,
      };
    }
    acc += l;
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, tx: 1, ty: 0, segmentIndex: points.length - 2 };
}

/**
 * Compute world positions of the 4 quadrupole poles around (cx, cy).
 * Even indices (0, 2) share one polarity; odd indices (1, 3) share the opposite.
 */
export function getQuadrupolePoles(cx, cy, tetherLength, rotationAngle) {
  const poles = [];
  for (let i = 0; i < 4; i++) {
    const a = rotationAngle + (i * Math.PI) / 2;
    poles.push({
      index: i,
      angle: a,
      x: cx + Math.cos(a) * tetherLength,
      y: cy + Math.sin(a) * tetherLength,
      sign: i % 2 === 0 ? 1 : -1,
    });
  }
  return poles;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
