/**
 * Automated browser-runnable ES module test suite verifying core simulation,
 * 3-second frame-rate-independent shadow replay, quadrupole physics, cables,
 * collisions, level definitions, and persistence.
 */

import { FIELD_MODE, PLAYER_CONFIG, CABLE_STATE } from '../js/constants.js';
import {
  clamp,
  closestPointOnSegment,
  projectOntoPolyline,
  getQuadrupolePoles,
} from '../js/utils.js';
import { LEVELS, getLevelById } from '../js/levels.js';
import { ShadowRecorder } from '../js/shadow.js';
import {
  createPlayer,
  createNodeState,
  createIon,
  computeQuadrupoleForce,
  activateNode,
  updateIons,
} from '../js/physics.js';
import { createCables, updateCables } from '../js/hazards.js';
import {
  resolveIonTubeCollisions,
  checkPlayerShadowCollision,
  checkPlayerCableCollision,
  applyDamage,
} from '../js/collisions.js';
import { loadProgress, saveLevelCompletion, resetProgress } from '../js/storage.js';

const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err ? err.message : String(err) });
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

function approx(a, b, eps = 1e-2) {
  return Math.abs(a - b) <= eps;
}

// --- Geometry & Constants ---
test('Geometry helpers clamp and project accurately', () => {
  assert(clamp(5, 0, 10) === 5, 'clamp middle');
  assert(clamp(-3, 0, 10) === 0, 'clamp low');
  assert(clamp(99, 0, 10) === 10, 'clamp high');
  const cp = closestPointOnSegment(50, 10, 0, 0, 100, 0);
  assert(approx(cp.x, 50) && approx(cp.y, 0) && approx(cp.distance, 10), 'closestPointOnSegment');
  const poles = getQuadrupolePoles(100, 100, 60, 0);
  assert(poles.length === 4, '4 quadrupole poles');
  assert(approx(poles[0].x, 160) && approx(poles[1].y, 160), 'pole placement');
});

test('Both levels define valid tubes, polarities, nodes, and goals', () => {
  assert(LEVELS.length === 2, 'Expected 2 levels');
  for (const lvl of LEVELS) {
    assert(lvl.tube.points.length >= 4, `Level ${lvl.id} tube needs waypoints`);
    assert(
      lvl.tube.segmentPolarities.length === lvl.tube.points.length - 1,
      `Level ${lvl.id} polarity count mismatch`
    );
    assert(lvl.targetIons >= 8, `Level ${lvl.id} target ions too low`);
    assert(lvl.nodes.length >= 1, `Level ${lvl.id} needs at least one node`);
  }
  const l2 = getLevelById(2);
  assert(l2.cables.length >= 2, 'Level 2 must have snapping cables');
  assert(l2.shadowActiveAtStart === true, 'Level 2 shadow must start active');
  const l1 = getLevelById(1);
  assert(l1.shadowActiveAtStart === false, 'Level 1 shadow should start dormant during tutorial');
  assert(l1.hasTutorial === true, 'Level 1 must have guided tutorial');
});

// --- 3-Second Frame-Rate-Independent Shadow Replay ---
test('Shadow replay maintains exact 3.0s delay at 30 FPS and 144 FPS', () => {
  function runAtFps(fps) {
    const rec = new ShadowRecorder(3.0);
    const dt = 1 / fps;
    let t = 0;
    rec.reset({ x: 0, y: 100, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
    rec.activate(0);

    // Move right at constant 100 px/s for 5.0 seconds
    while (t < 5.0) {
      t += dt;
      rec.record(t, {
        x: t * 100,
        y: 100,
        tetherLength: 70,
        angle: 0,
        fieldMode: FIELD_MODE.AXIAL,
      });
    }
    return rec;
  }

  const r30 = runAtFps(30);
  const r144 = runAtFps(144);
  assert(r30.isHazardous() && r144.isHazardous(), 'Shadow should be hazardous after 5s');
  // Expected shadow X = (t - 3.0) * 100
  const expected30 = (r30.simTime - 3.0) * 100;
  const expected144 = (r144.simTime - 3.0) * 100;
  assert(approx(r30.current.x, expected30, 1.0), `30 FPS delay drift: ${r30.current.x} vs ${expected30}`);
  assert(approx(r144.current.x, expected144, 1.0), `144 FPS delay drift: ${r144.current.x} vs ${expected144}`);
});

test('Shadow stays non-hazardous before 3.0s warmup finishes', () => {
  const rec = new ShadowRecorder(3.0);
  rec.reset({ x: 100, y: 100, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
  rec.activate(2.0);
  rec.record(4.5, { x: 250, y: 100, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
  assert(!rec.isHazardous(), 'Shadow must wait 3.0s after activation');
  rec.record(5.1, { x: 310, y: 100, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
  assert(rec.isHazardous(), 'Shadow should be hazardous 3.1s after activation');
});

// --- Quadrupole Field Alternation ---
test('Alternating field mode visibly changes quadrupole force vector', () => {
  const player = createPlayer({ x: 200, y: 200 });
  player.fieldMode = FIELD_MODE.AXIAL;
  const fA = computeQuadrupoleForce(235, 228, player);

  player.fieldMode = FIELD_MODE.RADIAL;
  const fB = computeQuadrupoleForce(235, 228, player);

  assert(fA.strength > 0 && fB.strength > 0, 'Ion should be in range');
  const diff = Math.hypot(fA.fx - fB.fx, fA.fy - fB.fy);
  assert(diff > 15, `Expected distinct field forces, got diff=${diff}`);
});

test('Matching polarity accelerates ion faster along winding conduit than mismatch', () => {
  const lvl = getLevelById(1);
  const ionMatch = createIon(lvl.tube.emitter, 1);
  const ionMismatch = createIon(lvl.tube.emitter, 2);
  ionMatch.x = 200; ionMatch.y = 390; ionMatch.vx = 0; ionMatch.vy = 0;
  ionMismatch.x = 200; ionMismatch.y = 390; ionMismatch.vx = 0; ionMismatch.vy = 0;

  const pMatch = createPlayer({ x: 200, y: 340 });
  pMatch.fieldMode = FIELD_MODE.AXIAL; // Matches L1 segment 0
  const pMismatch = createPlayer({ x: 200, y: 340 });
  pMismatch.fieldMode = FIELD_MODE.RADIAL;

  for (let i = 0; i < 30; i++) {
    updateIons([ionMatch], lvl, pMatch, [], 1 / 60, i / 60);
    updateIons([ionMismatch], lvl, pMismatch, [], 1 / 60, i / 60);
  }
  assert(ionMatch.x > ionMismatch.x + 15, `Matched ion should outpace mismatched (${ionMatch.x} vs ${ionMismatch.x})`);
});

// --- Nodes & Ion Containment / Collection ---
test('Field node activation and ion collection dock capture', () => {
  const lvl = getLevelById(1);
  const node = createNodeState(lvl.nodes[0]);
  assert(activateNode(node), 'Node should activate');
  assert(node.activeTimer > 0, 'Node active timer set');

  const ion = createIon(lvl.tube.collector, 99);
  ion.x = lvl.tube.collector.x - 10;
  ion.y = lvl.tube.collector.y;
  const collected = resolveIonTubeCollisions([ion], lvl);
  assert(collected.length === 1 && ion.collected, 'Ion should be collected at dock');

  // Far-out ion should be clamped smoothly inside the tube
  const stray = createIon(lvl.tube.emitter, 100);
  stray.x = 200;
  stray.y = 390 + 250;
  resolveIonTubeCollisions([stray], lvl);
  const proj = projectOntoPolyline(stray.x, stray.y, lvl.tube.points);
  assert(proj.distance <= lvl.tubeRadius, `Stray ion not contained: ${proj.distance}`);
});

// --- Snapping Cables & Collision Damage ---
test('Snapping cable cycles IDLE -> WARN -> CRITICAL -> SNAP -> COOLDOWN', () => {
  const cables = createCables([
    {
      id: 't-cable',
      ax: 100, ay: 100, bx: 100, by: 300,
      idleTime: 1.0, warnTime: 1.0, criticalTime: 0.5, snapTime: 0.4, cooldownTime: 0.8,
      initialOffset: 0, hitThickness: 16,
    },
  ]);
  const seen = new Set([cables[0].state]);
  for (let i = 0; i < 80; i++) {
    updateCables(cables, 0.05);
    seen.add(cables[0].state);
  }
  [CABLE_STATE.IDLE, CABLE_STATE.WARN, CABLE_STATE.CRITICAL, CABLE_STATE.SNAP, CABLE_STATE.COOLDOWN]
    .forEach((st) => assert(seen.has(st), `Missing cable state ${st}`));
});

test('Cable snap & shadow collisions reduce integrity and respect invulnerability frames', () => {
  const player = createPlayer({ x: 100, y: 200 });
  const cable = {
    id: 'c1', ax: 100, ay: 100, bx: 100, by: 300,
    state: CABLE_STATE.SNAP, hitThickness: 18,
  };
  const hit = checkPlayerCableCollision(player, [cable]);
  assert(hit && hit.damage === PLAYER_CONFIG.cableDamage, 'Cable snap should register hit');
  assert(applyDamage(player, hit), 'First hit applies damage');
  assert(player.integrity === 70, `Expected 70 integrity, got ${player.integrity}`);
  assert(!checkPlayerCableCollision(player, [cable]), 'Invulnerability frames should prevent double hit');

  // Shadow hit test
  player.invulnTimer = 0;
  const rec = new ShadowRecorder(3.0);
  rec.reset({ x: 100, y: 200, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
  rec.activate(0);
  rec.record(3.5, { x: 100, y: 200, tetherLength: 70, angle: 0, fieldMode: FIELD_MODE.AXIAL });
  const sHit = checkPlayerShadowCollision(player, rec);
  assert(sHit && sHit.damage === PLAYER_CONFIG.shadowDamage, 'Shadow contact should register hit');
  applyDamage(player, sHit);
  assert(player.integrity === 45, `Expected 45 integrity, got ${player.integrity}`);
});

// --- Progress & Level Unlock Persistence ---
test('Completing Level 1 unlocks Level 2 in localStorage', () => {
  const key = 'skyWhaleIonTether.progress.v1';
  const previous = window.localStorage.getItem(key);
  try {
    resetProgress();
    let p = loadProgress();
    assert(p.unlockedLevel === 1, 'Starts with only Level 1 unlocked');
    p = saveLevelCompletion(1, { collected: 8, integrity: 90, time: 38.4 });
    assert(p.unlockedLevel === 2, 'Level 2 should unlock after Level 1 completion');
    assert(p.completedLevels[1].bestIntegrity === 90, 'Best integrity saved');
  } finally {
    if (previous === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, previous);
    }
  }
});

// Render results
const listEl = document.getElementById('results');
const summaryEl = document.getElementById('summary');
let passed = 0;

for (const r of results) {
  const li = document.createElement('li');
  if (r.ok) {
    passed++;
    li.textContent = `PASS — ${r.name}`;
  } else {
    li.classList.add('fail');
    li.textContent = `FAIL — ${r.name}: ${r.error}`;
  }
  listEl.appendChild(li);
}

const failed = results.length - passed;
summaryEl.className = `summary ${failed === 0 ? 'pass' : 'fail'}`;
summaryEl.textContent = `${passed} / ${results.length} tests passed (${failed} failed)`;
window.__testSummary = { total: results.length, passed, failed, results };
