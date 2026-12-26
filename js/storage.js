/**
 * Safe localStorage persistence for unlocked levels, best stats, and settings.
 */

import { STORAGE_KEYS } from './constants.js';

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  completedLevels: {},
};

const DEFAULT_SETTINGS = {
  muted: false,
  reducedMotion: false,
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { ...fallback };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...fallback };
    return { ...fallback, ...parsed };
  } catch {
    return { ...fallback };
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadProgress() {
  const data = safeRead(STORAGE_KEYS.progress, DEFAULT_PROGRESS);
  if (typeof data.unlockedLevel !== 'number' || data.unlockedLevel < 1) {
    data.unlockedLevel = 1;
  }
  if (!data.completedLevels || typeof data.completedLevels !== 'object') {
    data.completedLevels = {};
  }
  return data;
}

export function saveLevelCompletion(levelNumber, stats) {
  const progress = loadProgress();
  const nextUnlock = Math.max(progress.unlockedLevel, levelNumber + 1);
  progress.unlockedLevel = Math.min(nextUnlock, 2);

  const prev = progress.completedLevels[levelNumber];
  if (!prev || stats.time < prev.bestTime || stats.integrity > prev.bestIntegrity) {
    progress.completedLevels[levelNumber] = {
      bestTime: prev ? Math.min(prev.bestTime, stats.time) : stats.time,
      bestIntegrity: prev ? Math.max(prev.bestIntegrity, stats.integrity) : stats.integrity,
      collected: stats.collected,
      completedAt: new Date().toISOString(),
    };
  }

  safeWrite(STORAGE_KEYS.progress, progress);
  return progress;
}

export function resetProgress() {
  const clean = { unlockedLevel: 1, completedLevels: {} };
  safeWrite(STORAGE_KEYS.progress, clean);
  return clean;
}

export function loadSettings() {
  const data = safeRead(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  const systemReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    muted: Boolean(data.muted),
    reducedMotion: Boolean(data.reducedMotion || systemReduced),
    hasExplicitMotionPref: typeof data.reducedMotion === 'boolean',
  };
}

export function saveSettings(partial) {
  const current = safeRead(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  const next = {
    muted: typeof partial.muted === 'boolean' ? partial.muted : Boolean(current.muted),
    reducedMotion:
      typeof partial.reducedMotion === 'boolean'
        ? partial.reducedMotion
        : Boolean(current.reducedMotion),
  };
  safeWrite(STORAGE_KEYS.settings, next);
  return next;
}
