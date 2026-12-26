/**
 * HUD and overlay screen controller with keyboard focus management.
 */

import { FIELD_META, FIELD_MODE, GAME_STATE } from './constants.js';
import { formatTime } from './utils.js';

export class HudController {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      statusStrip: document.getElementById('status-strip'),
      tutorialBanner: document.getElementById('tutorial-banner'),
      tutorialTag: document.getElementById('tutorial-step-tag'),
      tutorialTitle: document.getElementById('tutorial-title'),
      tutorialText: document.getElementById('tutorial-text'),
      tutorialKeys: document.getElementById('tutorial-keys'),

      levelVal: document.getElementById('hud-level-value'),
      ionsVal: document.getElementById('hud-ions-value'),
      ionsBar: document.getElementById('hud-ions-bar'),
      integrityVal: document.getElementById('hud-integrity-value'),
      integrityBar: document.getElementById('hud-integrity-bar'),
      objective: document.getElementById('hud-objective'),
      fieldPill: document.getElementById('hud-field-pill'),
      fieldVal: document.getElementById('hud-field-value'),
      tensionVal: document.getElementById('hud-tension-value'),
      tensionBar: document.getElementById('hud-tension-bar'),
      timeVal: document.getElementById('hud-time-value'),

      shadowBadge: document.getElementById('shadow-badge'),
      shadowText: document.getElementById('shadow-badge-text'),
      nodeBadge: document.getElementById('node-badge'),
      nodeText: document.getElementById('node-badge-text'),

      muteIcon: document.getElementById('mute-icon'),
      menuMuteBtn: document.getElementById('btn-menu-mute'),
      menuMotionBtn: document.getElementById('btn-menu-motion'),
      pauseMotionBtn: document.getElementById('btn-pause-motion'),

      screenMenu: document.getElementById('screen-menu'),
      screenHowto: document.getElementById('screen-howto'),
      screenLevels: document.getElementById('screen-levels'),
      screenPause: document.getElementById('screen-pause'),
      screenComplete: document.getElementById('screen-level-complete'),
      screenGameover: document.getElementById('screen-gameover'),
      screenVictory: document.getElementById('screen-victory'),

      cardL2: document.getElementById('card-level-2'),
      metaL1: document.getElementById('meta-level-1'),
      metaL2: document.getElementById('meta-level-2'),
      btnStartL2: document.getElementById('btn-start-l2'),

      completeHeading: document.getElementById('complete-heading'),
      completeSubtitle: document.getElementById('complete-subtitle'),
      completeIons: document.getElementById('complete-ions'),
      completeIntegrity: document.getElementById('complete-integrity'),
      completeTime: document.getElementById('complete-time'),

      gameoverReason: document.getElementById('gameover-reason'),
      gameoverIons: document.getElementById('gameover-ions'),
      gameoverTime: document.getElementById('gameover-time'),

      victoryIons: document.getElementById('victory-ions'),
      victoryIntegrity: document.getElementById('victory-integrity'),
      victoryTime: document.getElementById('victory-time'),

      canvas: document.getElementById('game-canvas'),
    };
  }

  hideAllOverlays() {
    [
      this.el.screenMenu,
      this.el.screenHowto,
      this.el.screenLevels,
      this.el.screenPause,
      this.el.screenComplete,
      this.el.screenGameover,
      this.el.screenVictory,
    ].forEach((node) => node && node.classList.add('hidden'));
  }

  showScreen(state, subModal = null) {
    this.hideAllOverlays();

    const showHud = state === GAME_STATE.PLAYING || state === GAME_STATE.PAUSED;
    this.el.hud.classList.toggle('hidden', !showHud);
    this.el.statusStrip.classList.toggle('hidden', !showHud);

    if (!showHud) {
      this.el.tutorialBanner.classList.add('hidden');
    }

    if (subModal === 'howto') {
      this.el.screenHowto.classList.remove('hidden');
      this.focusFirstButton(this.el.screenHowto);
      return;
    }
    if (subModal === 'levels') {
      this.el.screenLevels.classList.remove('hidden');
      this.focusFirstButton(this.el.screenLevels);
      return;
    }

    switch (state) {
      case GAME_STATE.MENU:
        this.el.screenMenu.classList.remove('hidden');
        this.focusFirstButton(this.el.screenMenu);
        break;
      case GAME_STATE.PAUSED:
        this.el.screenPause.classList.remove('hidden');
        this.focusFirstButton(this.el.screenPause);
        break;
      case GAME_STATE.LEVEL_COMPLETE:
        this.el.screenComplete.classList.remove('hidden');
        this.focusFirstButton(this.el.screenComplete);
        break;
      case GAME_STATE.GAME_OVER:
        this.el.screenGameover.classList.remove('hidden');
        this.focusFirstButton(this.el.screenGameover);
        break;
      case GAME_STATE.VICTORY:
        this.el.screenVictory.classList.remove('hidden');
        this.focusFirstButton(this.el.screenVictory);
        break;
      case GAME_STATE.PLAYING:
      default:
        if (this.el.canvas && typeof this.el.canvas.focus === 'function') {
          this.el.canvas.focus({ preventScroll: true });
        }
        break;
    }
  }

  focusFirstButton(container) {
    const btn = container ? container.querySelector('button:not(:disabled)') : null;
    if (btn && typeof btn.focus === 'function') {
      requestAnimationFrame(() => btn.focus({ preventScroll: true }));
    }
  }

  updateHud({ level, player, collectedIons, elapsedTime, shadowRecorder, hoveredNode, activeNode }) {
    this.el.levelVal.textContent = level.code;
    this.el.ionsVal.textContent = `${collectedIons} / ${level.targetIons}`;
    this.el.ionsBar.style.width = `${Math.min(100, (collectedIons / level.targetIons) * 100)}%`;

    const integrityPct = Math.round(player.integrity);
    this.el.integrityVal.textContent = `${integrityPct}%`;
    this.el.integrityBar.style.width = `${integrityPct}%`;
    this.el.integrityBar.classList.toggle('low', integrityPct <= 30);
    this.el.integrityBar.classList.toggle('mid', integrityPct > 30 && integrityPct <= 60);

    this.el.objective.textContent = level.objective;

    const meta = FIELD_META[player.fieldMode];
    this.el.fieldVal.textContent = meta.shortLabel;
    this.el.fieldPill.classList.toggle('mode-radial', player.fieldMode === FIELD_MODE.RADIAL);

    const tensionPct = Math.round(player.tension * 100);
    this.el.tensionVal.textContent = `${tensionPct}%`;
    this.el.tensionBar.style.width = `${tensionPct}%`;
    this.el.tensionBar.classList.toggle('high', tensionPct >= 78);

    this.el.timeVal.textContent = formatTime(elapsedTime);

    // Shadow status badge
    if (!shadowRecorder.active) {
      this.el.shadowBadge.classList.remove('active-shadow');
      this.el.shadowText.textContent = 'SHADOW STANDBY';
    } else if (shadowRecorder.isHazardous()) {
      this.el.shadowBadge.classList.add('active-shadow');
      this.el.shadowText.textContent = 'SHADOW LIVE (-3.0s)';
    } else {
      const rem = shadowRecorder.getWarmupRemaining();
      this.el.shadowBadge.classList.add('active-shadow');
      this.el.shadowText.textContent = `SHADOW ARMING ${rem.toFixed(1)}s`;
    }

    // Node indicator badge
    const displayNode = hoveredNode || activeNode;
    if (displayNode) {
      this.el.nodeBadge.classList.remove('hidden');
      this.el.nodeBadge.classList.toggle('active-node', displayNode.activeTimer > 0);
      this.el.nodeText.textContent =
        displayNode.activeTimer > 0
          ? `${displayNode.label.toUpperCase()} ${displayNode.activeTimer.toFixed(1)}s`
          : `CLICK: ${displayNode.label.toUpperCase()}`;
    } else {
      this.el.nodeBadge.classList.add('hidden');
    }
  }

  updateTutorial(step) {
    if (!step) {
      this.el.tutorialBanner.classList.add('hidden');
      return;
    }
    this.el.tutorialBanner.classList.remove('hidden');
    this.el.tutorialTag.textContent = step.tag;
    this.el.tutorialTitle.textContent = step.title;
    this.el.tutorialText.textContent = step.text;
    this.el.tutorialKeys.textContent = step.keys;
  }

  updateSettingsUI(muted, reducedMotion) {
    this.el.muteIcon.textContent = muted ? '🔇' : '🔊';
    this.el.menuMuteBtn.textContent = `Sound: ${muted ? 'OFF' : 'ON'}`;
    this.el.menuMotionBtn.textContent = `Motion: ${reducedMotion ? 'REDUCED' : 'FULL'}`;
    this.el.pauseMotionBtn.textContent = `Reduced Motion: ${reducedMotion ? 'ON' : 'OFF'}`;
  }

  updateLevelSelect(progress) {
    const l2Unlocked = progress.unlockedLevel >= 2;
    this.el.cardL2.classList.toggle('locked', !l2Unlocked);
    this.el.btnStartL2.disabled = !l2Unlocked;
    this.el.btnStartL2.textContent = l2Unlocked ? 'Launch Dock 2' : 'Locked';

    const c1 = progress.completedLevels[1];
    this.el.metaL1.textContent = c1
      ? `Cleared · Best ${formatTime(c1.bestTime)} · ${Math.round(c1.bestIntegrity)}% integrity`
      : 'Goal: 8 ions · Calm hazards';

    const c2 = progress.completedLevels[2];
    if (!l2Unlocked) {
      this.el.metaL2.textContent = 'Locked — Complete Level 1 to unlock';
    } else if (c2) {
      this.el.metaL2.textContent = `Cleared · Best ${formatTime(c2.bestTime)} · ${Math.round(c2.bestIntegrity)}% integrity`;
    } else {
      this.el.metaL2.textContent = 'Unlocked · Goal: 14 ions · Snapping cables';
    }
  }

  populateComplete(level, stats) {
    this.el.completeHeading.textContent = `Level ${level.id} Complete!`;
    this.el.completeSubtitle.textContent =
      level.id === 1
        ? 'Ion stream secured. Level 2 — Multi-Node Sky Dock is now unlocked!'
        : 'All dock relays harmonized!';
    this.el.completeIons.textContent = `${stats.collected} / ${level.targetIons}`;
    this.el.completeIntegrity.textContent = `${Math.round(stats.integrity)}%`;
    this.el.completeTime.textContent = formatTime(stats.time);
  }

  populateGameOver(level, stats, reason) {
    this.el.gameoverReason.textContent =
      reason === 'cable'
        ? 'A snapping winch cable sheared through your assembly.'
        : 'Your three-second shadow echo overtook your winch hub.';
    this.el.gameoverIons.textContent = `${stats.collected} / ${level.targetIons}`;
    this.el.gameoverTime.textContent = formatTime(stats.time);
  }

  populateVictory(level, stats) {
    this.el.victoryIons.textContent = `${stats.collected} / ${level.targetIons}`;
    this.el.victoryIntegrity.textContent = `${Math.round(stats.integrity)}%`;
    this.el.victoryTime.textContent = formatTime(stats.time);
  }
}
