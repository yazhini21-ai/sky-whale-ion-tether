/**
 * Application entry point for Sky-Whale Ion Tether.
 */

import { Game } from './game.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Sky-Whale Ion Tether: missing #game-canvas element.');
  }

  const game = new Game(canvas);
  game.start();

  // Keep canvas crisp on window resize / DPR changes
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      game.renderer.resize();
    }, 100);
  });

  // Expose lightweight debug handle for automated inspection (non-intrusive)
  window.__skyWhaleGame = game;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
