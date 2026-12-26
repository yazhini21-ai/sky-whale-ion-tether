/**
 * Level definitions for Sky-Whale Ion Tether.
 *
 * Level 1 — Guided Starter Dock:
 *   Calm cloud dock with one sweeping winding tube, forgiving tube width,
 *   one optional relay node near the exit, and a guided 4-step controls tutorial.
 *   The 3-second trailing shadow awakens after the basic controls tutorial finishes.
 *
 * Level 2 — Multi-Node Sky Dock:
 *   Distinct dual-tier high-altitude dock with a longer S-bend winding tube,
 *   three interactive Field Nodes, active 3-second trailing shadow from the start,
 *   and timed snapping winch cables with clear telegraph warnings.
 */

import { FIELD_MODE } from './constants.js';

export const LEVELS = [
  {
    id: 1,
    code: 'L1',
    name: 'Guided Starter Dock',
    objective: 'Guide 8 ions to the Collection Dock',
    targetIons: 8,
    spawnInterval: 2.35,
    maxActiveIons: 6,
    initialIons: 2,
    tubeRadius: 50,
    playerStart: { x: 240, y: 270 },
    shadowActiveAtStart: false,
    hasTutorial: true,
    skyTheme: {
      top: '#16354d',
      mid: '#2d6687',
      horizon: '#d8ad88',
      glow: '#ffe0ad',
      sunX: 0.78,
      sunY: 0.34,
    },
    /**
     * Winding tube centerline waypoints.
     * segmentPolarities[i] defines which field mode resonates best along segment i -> i+1.
     */
    tube: {
      points: [
        { x: 110, y: 390 },
        { x: 300, y: 390 },
        { x: 460, y: 255 },
        { x: 690, y: 255 },
        { x: 860, y: 445 },
        { x: 1090, y: 445 },
      ],
      segmentPolarities: [
        FIELD_MODE.AXIAL,
        FIELD_MODE.RADIAL,
        FIELD_MODE.AXIAL,
        FIELD_MODE.RADIAL,
        FIELD_MODE.AXIAL,
      ],
      emitter: { x: 110, y: 390 },
      collector: { x: 1090, y: 445, radius: 52 },
    },
    platforms: [
      { x: 54, y: 325, w: 120, h: 132, kind: 'emitter' },
      { x: 182, y: 468, w: 230, h: 72, kind: 'dock' },
      { x: 485, y: 122, w: 245, h: 70, kind: 'dock' },
      { x: 610, y: 480, w: 170, h: 62, kind: 'anchor' },
      { x: 1020, y: 365, w: 196, h: 162, kind: 'collector' },
    ],
    nodes: [
      {
        id: 'l1-relay',
        label: 'Beacon Alpha',
        x: 690,
        y: 350,
        radius: 22,
        effectRadius: 155,
        mode: FIELD_MODE.RADIAL,
        activeDuration: 6.0,
        cooldown: 2.0,
      },
    ],
    cables: [],
    tutorialSteps: [
      {
        id: 'move',
        tag: 'STEP 1 / 4',
        title: 'Move the Winch Assembly',
        text: 'Use WASD or Arrow keys to glide near the glowing cyan conduit.',
        keys: 'WASD / ARROWS',
      },
      {
        id: 'field',
        tag: 'STEP 2 / 4',
        title: 'Alternate the Quadrupole Field',
        text: 'Press Space to flip between α AXIAL (Cyan) and β DEFLECT (Amber). Match the tube chevrons!',
        keys: 'SPACE',
      },
      {
        id: 'tether',
        tag: 'STEP 3 / 4',
        title: 'Adjust Tether Pole Span',
        text: 'Hold Q or E to shorten or extend the four poles and watch cable tension respond.',
        keys: 'Q / E',
      },
      {
        id: 'focus',
        tag: 'STEP 4 / 4',
        title: 'Focus Ions & Click the Beacon',
        text: 'Guide ions along the conduit, or aim and Left-Click Beacon Alpha to boost them toward the dock!',
        keys: 'MOUSE + CLICK',
      },
    ],
  },
  {
    id: 2,
    code: 'L2',
    name: 'Multi-Node Sky Dock',
    objective: 'Guide 14 ions through all relays',
    targetIons: 14,
    spawnInterval: 1.95,
    maxActiveIons: 8,
    initialIons: 3,
    tubeRadius: 43,
    playerStart: { x: 230, y: 205 },
    shadowActiveAtStart: true,
    hasTutorial: false,
    skyTheme: {
      top: '#182442',
      mid: '#3b4f78',
      horizon: '#c98d7c',
      glow: '#f5be8e',
      sunX: 0.24,
      sunY: 0.30,
    },
    tube: {
      points: [
        { x: 100, y: 230 },
        { x: 290, y: 230 },
        { x: 405, y: 500 },
        { x: 645, y: 500 },
        { x: 760, y: 215 },
        { x: 965, y: 215 },
        { x: 1110, y: 455 },
      ],
      segmentPolarities: [
        FIELD_MODE.AXIAL,
        FIELD_MODE.RADIAL,
        FIELD_MODE.AXIAL,
        FIELD_MODE.RADIAL,
        FIELD_MODE.AXIAL,
        FIELD_MODE.RADIAL,
      ],
      emitter: { x: 100, y: 230 },
      collector: { x: 1110, y: 455, radius: 50 },
    },
    platforms: [
      { x: 44, y: 168, w: 116, h: 124, kind: 'emitter' },
      { x: 185, y: 318, w: 145, h: 66, kind: 'anchor' },
      { x: 420, y: 126, w: 210, h: 66, kind: 'dock' },
      { x: 465, y: 560, w: 225, h: 68, kind: 'dock' },
      { x: 775, y: 435, w: 155, h: 66, kind: 'anchor' },
      { x: 855, y: 116, w: 165, h: 58, kind: 'anchor' },
      { x: 1044, y: 382, w: 192, h: 152, kind: 'collector' },
    ],
    nodes: [
      {
        id: 'l2-west',
        label: 'West Relay',
        x: 350,
        y: 365,
        radius: 21,
        effectRadius: 150,
        mode: FIELD_MODE.RADIAL,
        activeDuration: 6.5,
        cooldown: 2.2,
      },
      {
        id: 'l2-center',
        label: 'Center Spine',
        x: 695,
        y: 360,
        radius: 21,
        effectRadius: 155,
        mode: FIELD_MODE.RADIAL,
        activeDuration: 6.5,
        cooldown: 2.2,
      },
      {
        id: 'l2-east',
        label: 'East Dock Node',
        x: 1005,
        y: 325,
        radius: 21,
        effectRadius: 150,
        mode: FIELD_MODE.AXIAL,
        activeDuration: 6.5,
        cooldown: 2.2,
      },
    ],
    /**
     * Timed snapping winch cables with generous readable telegraphs:
     * idle -> warn (amber pulse) -> critical (red jitter) -> snap (hazard arc) -> cooldown
     */
    cables: [
      {
        id: 'cable-west',
        ax: 260,
        ay: 120,
        bx: 485,
        by: 565,
        idleTime: 4.5,
        warnTime: 1.8,
        criticalTime: 0.9,
        snapTime: 0.45,
        cooldownTime: 2.2,
        initialOffset: 1.2,
        hitThickness: 17,
      },
      {
        id: 'cable-mid',
        ax: 565,
        ay: 560,
        bx: 840,
        by: 130,
        idleTime: 4.8,
        warnTime: 1.9,
        criticalTime: 0.9,
        snapTime: 0.45,
        cooldownTime: 2.5,
        initialOffset: 5.0,
        hitThickness: 17,
      },
      {
        id: 'cable-east',
        ax: 915,
        ay: 126,
        bx: 945,
        by: 575,
        idleTime: 5.0,
        warnTime: 1.85,
        criticalTime: 0.9,
        snapTime: 0.45,
        cooldownTime: 2.4,
        initialOffset: 8.6,
        hitThickness: 17,
      },
    ],
    tutorialSteps: [],
  },
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
