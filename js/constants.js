/**
 * Shared constants, world dimensions, gameplay tuning, and color palette
 * for Sky-Whale Ion Tether.
 */

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export const GAME_STATE = Object.freeze({
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
  VICTORY: 'victory',
});

export const FIELD_MODE = Object.freeze({
  AXIAL: 'axial',     // Config A (Cyan): focuses vertically & drives along horizontal/tube flow
  RADIAL: 'radial',   // Config B (Amber): focuses horizontally & steers vertical/bends
});

export const FIELD_META = Object.freeze({
  [FIELD_MODE.AXIAL]: {
    id: FIELD_MODE.AXIAL,
    label: 'AXIAL FOCUS',
    shortLabel: 'α AXIAL',
    color: '#3cf0e0',
    glow: 'rgba(60, 240, 224, 0.35)',
    deep: '#0e6d74',
    polarityLabels: ['+', '-', '+', '-'],
  },
  [FIELD_MODE.RADIAL]: {
    id: FIELD_MODE.RADIAL,
    label: 'BEND DEFLECT',
    shortLabel: 'β DEFLECT',
    color: '#ffb84d',
    glow: 'rgba(255, 184, 77, 0.35)',
    deep: '#8a4c14',
    polarityLabels: ['-', '+', '-', '+'],
  },
});

export const PLAYER_CONFIG = Object.freeze({
  hubRadius: 18,
  speed: 265,
  accel: 12,
  damping: 7.5,
  minTether: 44,
  maxTether: 118,
  defaultTether: 74,
  tetherAdjustSpeed: 105,
  poleRadius: 9,
  maxIntegrity: 100,
  invulnDuration: 1.4,
  shadowDamage: 25,
  cableDamage: 30,
  margin: 48,
});

export const SHADOW_CONFIG = Object.freeze({
  delaySeconds: 3.0,
  sampleInterval: 0.03,
  maxHistorySeconds: 8.0,
  hitRadius: 24,
  trailStep: 0.14,
});

export const ION_CONFIG = Object.freeze({
  radius: 7,
  baseSpeed: 88,
  maxSpeed: 210,
  fieldRangePadding: 96,
  trailLength: 18,
  wallRestitution: 0.55,
  captureBoost: 1.2,
});

export const CABLE_STATE = Object.freeze({
  IDLE: 'idle',
  WARN: 'warn',
  CRITICAL: 'critical',
  SNAP: 'snap',
  COOLDOWN: 'cooldown',
});

export const STORAGE_KEYS = Object.freeze({
  progress: 'skyWhaleIonTether.progress.v1',
  settings: 'skyWhaleIonTether.settings.v1',
});

export const PALETTE = Object.freeze({
  skyTop: '#16354d',
  skyMid: '#285a78',
  skyHorizon: '#c9a384',
  skyGlow: '#f6d6a6',
  whaleFar: 'rgba(30, 62, 86, 0.38)',
  whaleMid: 'rgba(24, 52, 74, 0.55)',
  whaleHighlight: 'rgba(182, 224, 232, 0.22)',
  cloudLight: 'rgba(255, 244, 228, 0.72)',
  cloudMid: 'rgba(214, 223, 232, 0.45)',
  cloudShadow: 'rgba(92, 118, 142, 0.32)',
  brass: '#d4a156',
  brassLight: '#f3d18d',
  brassDark: '#785224',
  steel: '#4e6372',
  steelLight: '#9cb3c1',
  steelDark: '#263440',
  danger: '#ff5263',
  dangerGlow: 'rgba(255, 82, 99, 0.45)',
  shadowCore: '#b07cff',
  shadowDeep: '#3a1a66',
  shadowGlow: 'rgba(176, 124, 255, 0.42)',
  safeGreen: '#5ef2a8',
});
