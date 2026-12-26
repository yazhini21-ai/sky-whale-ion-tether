/**
 * Core game loop and state machine for Sky-Whale Ion Tether.
 * Coordinates simulation physics, collisions, shadow replay, guided tutorial,
 * audio feedback, particles, HUD updates, and Canvas rendering.
 */

import {
  GAME_STATE,
  FIELD_MODE,
  FIELD_META,
  PALETTE,
} from './constants.js';
import { getLevelById } from './levels.js';
import { loadProgress, loadSettings, saveLevelCompletion, saveSettings } from './storage.js';
import { AudioEngine } from './audio.js';
import { InputController } from './input.js';
import { ShadowRecorder } from './shadow.js';
import {
  createPlayer,
  createNodeState,
  createIon,
  updatePlayer,
  updateNodes,
  activateNode,
  updateIons,
} from './physics.js';
import {
  createCables,
  updateCables,
  createAmbientWorld,
  updateAmbientWorld,
} from './hazards.js';
import {
  resolveIonTubeCollisions,
  checkPlayerShadowCollision,
  checkPlayerCableCollision,
  applyDamage,
} from './collisions.js';
import { Renderer } from './renderer.js';
import { HudController } from './hud.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.hud = new HudController();

    this.settings = loadSettings();
    this.progress = loadProgress();
    this.audio = new AudioEngine(this.settings.muted);
    this.shadowRecorder = new ShadowRecorder(3.0);
    this.ambient = createAmbientWorld();

    this.state = GAME_STATE.MENU;
    this.subModal = null;
    this.currentLevelId = 1;
    this.level = getLevelById(1);

    this.player = createPlayer(this.level.playerStart);
    this.ions = [];
    this.nodes = [];
    this.cables = [];
    this.particles = [];
    this.floatingTexts = [];

    this.simTime = 0;
    this.elapsedTime = 0;
    this.renderTime = 0;
    this.spawnTimer = 0.5;
    this.ionCounter = 0;
    this.collectedIons = 0;
    this.shake = 0;
    this.hitstopTimer = 0;
    this.lastDamageSource = 'shadow';

    // Level 1 guided tutorial state
    this.tutorialIndex = 0;
    this.tutorialDone = false;
    this.tutorialNodeClicked = false;
    this.tutorialNoticeTimer = 0;
    this.hoveredNode = null;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.hudSyncAccum = 0;

    this.input = new InputController(canvas, {
      isPlaying: () => this.state === GAME_STATE.PLAYING,
      onToggleField: () => this.toggleFieldMode(),
      onTogglePause: () => this.togglePause(),
      onRestart: () => {
        if (
          this.state === GAME_STATE.PLAYING ||
          this.state === GAME_STATE.PAUSED ||
          this.state === GAME_STATE.GAME_OVER
        ) {
          this.startLevel(this.currentLevelId);
        }
      },
      onToggleMute: () => this.toggleMute(),
      onPointerClick: (x, y) => this.handleCanvasClick(x, y),
    });

    this.bindUI();
    this.loadLevel(1);
    this.hud.updateSettingsUI(this.settings.muted, this.settings.reducedMotion);
    this.hud.updateLevelSelect(this.progress);
    this.hud.showScreen(GAME_STATE.MENU);
  }

  bindUI() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          this.audio.unlock();
          fn();
        });
      }
    };

    on('btn-play', () => this.startLevel(1));
    on('btn-how-to-play', () => this.openSubModal('howto'));
    on('btn-level-select', () => {
      this.progress = loadProgress();
      this.hud.updateLevelSelect(this.progress);
      this.openSubModal('levels');
    });
    on('btn-howto-back', () => this.closeSubModal());
    on('btn-levels-back', () => this.closeSubModal());

    on('btn-start-l1', () => this.startLevel(1));
    on('btn-start-l2', () => {
      if (this.progress.unlockedLevel >= 2) this.startLevel(2);
    });

    on('btn-mute', () => this.toggleMute());
    on('btn-menu-mute', () => this.toggleMute());
    on('btn-menu-motion', () => this.toggleReducedMotion());
    on('btn-pause-motion', () => this.toggleReducedMotion());

    on('btn-pause', () => this.togglePause());
    on('btn-resume', () => this.resumeGame());
    on('btn-pause-restart', () => this.startLevel(this.currentLevelId));
    on('btn-pause-menu', () => this.returnToMenu());

    on('btn-next-level', () => this.startLevel(2));
    on('btn-complete-replay', () => this.startLevel(this.currentLevelId));
    on('btn-complete-menu', () => this.returnToMenu());

    on('btn-retry', () => this.startLevel(this.currentLevelId));
    on('btn-gameover-menu', () => this.returnToMenu());

    on('btn-victory-replay', () => this.startLevel(2));
    on('btn-victory-menu', () => this.returnToMenu());
  }

  start() {
    this.input.attach();
    this.lastFrameTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.detach();
  }

  openSubModal(modal) {
    this.audio.playClick();
    this.subModal = modal;
    this.hud.showScreen(this.state, modal);
  }

  closeSubModal() {
    this.audio.playClick();
    this.subModal = null;
    this.hud.showScreen(this.state);
  }

  toggleMute() {
    this.settings.muted = this.audio.toggleMute();
    saveSettings({ muted: this.settings.muted });
    this.hud.updateSettingsUI(this.settings.muted, this.settings.reducedMotion);
  }

  toggleReducedMotion() {
    this.settings.reducedMotion = !this.settings.reducedMotion;
    saveSettings({ reducedMotion: this.settings.reducedMotion });
    this.hud.updateSettingsUI(this.settings.muted, this.settings.reducedMotion);
    this.audio.playClick();
  }

  loadLevel(levelId) {
    this.currentLevelId = levelId;
    this.level = getLevelById(levelId);
    this.player = createPlayer(this.level.playerStart);
    this.nodes = this.level.nodes.map(createNodeState);
    this.cables = createCables(this.level.cables);
    this.ions = [];
    this.particles = [];
    this.floatingTexts = [];

    this.simTime = 0;
    this.elapsedTime = 0;
    this.spawnTimer = 0.6;
    this.ionCounter = 0;
    this.collectedIons = 0;
    this.shake = 0;
    this.hitstopTimer = 0;
    this.hoveredNode = null;

    this.shadowRecorder.reset({
      x: this.player.x,
      y: this.player.y,
      tetherLength: this.player.tetherLength,
      angle: this.player.angle,
      fieldMode: this.player.fieldMode,
    });
    if (this.level.shadowActiveAtStart) {
      this.shadowRecorder.activate(0);
    }

    this.tutorialIndex = 0;
    this.tutorialDone = !this.level.hasTutorial;
    this.tutorialNodeClicked = false;
    this.tutorialNoticeTimer = 0;

    // Seed initial ions along the early conduit so the world immediately feels alive
    for (let i = 0; i < this.level.initialIons; i++) {
      const ion = createIon(this.level.tube.emitter, ++this.ionCounter);
      ion.x += i * 38;
      this.ions.push(ion);
    }
  }

  startLevel(levelId) {
    this.audio.unlock();
    this.audio.playClick();
    this.subModal = null;
    this.input.clearKeys();
    this.loadLevel(levelId);
    this.state = GAME_STATE.PLAYING;
    this.hud.showScreen(this.state);
    this.syncTutorialUI();
    this.syncHud();
  }

  returnToMenu() {
    this.audio.playClick();
    this.subModal = null;
    this.input.clearKeys();
    this.state = GAME_STATE.MENU;
    this.progress = loadProgress();
    this.hud.updateLevelSelect(this.progress);
    this.hud.showScreen(this.state);
  }

  togglePause() {
    if (this.subModal) {
      this.closeSubModal();
      return;
    }
    if (this.state === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PAUSED;
      this.input.clearKeys();
      this.audio.playClick();
      this.hud.showScreen(this.state);
    } else if (this.state === GAME_STATE.PAUSED) {
      this.resumeGame();
    }
  }

  resumeGame() {
    if (this.state !== GAME_STATE.PAUSED) return;
    this.state = GAME_STATE.PLAYING;
    this.lastFrameTime = performance.now();
    this.audio.playClick();
    this.hud.showScreen(this.state);
  }

  toggleFieldMode() {
    this.player.fieldMode =
      this.player.fieldMode === FIELD_MODE.AXIAL ? FIELD_MODE.RADIAL : FIELD_MODE.AXIAL;
    this.player.pulseTimer = 0.38;
    this.player.fieldSwitches += 1;
    this.audio.playFieldSwitch(this.player.fieldMode);

    const meta = FIELD_META[this.player.fieldMode];
    this.spawnBurst(this.player.x, this.player.y, meta.color, 10, 110);
    this.addFloatingText(this.player.x, this.player.y - 34, meta.shortLabel, meta.color, 13);
  }

  handleCanvasClick(x, y) {
    if (this.state !== GAME_STATE.PLAYING) return;
    this.audio.unlock();

    // Activate hovered / clicked field node
    for (const node of this.nodes) {
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= (node.radius + 30) * (node.radius + 30)) {
        if (activateNode(node)) {
          this.tutorialNodeClicked = true;
          this.audio.playNodeActivate();
          const meta = FIELD_META[node.mode];
          this.spawnBurst(node.x, node.y, meta.color, 18, 165);
          this.addFloatingText(node.x, node.y - 32, `${node.label.toUpperCase()} ACTIVE`, meta.color, 12);
        } else {
          this.addFloatingText(node.x, node.y - 28, 'RECHARGING', '#c6dce6', 11);
        }
        return;
      }
    }
  }

  update(dt) {
    this.renderTime += dt;
    updateAmbientWorld(this.ambient, dt, this.settings.reducedMotion);

    if (this.state !== GAME_STATE.PLAYING) {
      this.updateFX(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateFX(dt);
      return;
    }

    // Advance monotonic simulation clock used by 3-second shadow replay
    this.simTime += dt;
    this.elapsedTime += dt;

    updatePlayer(this.player, this.input, dt);
    this.hoveredNode = updateNodes(this.nodes, this.input.mouseX, this.input.mouseY, dt);

    // Record timestamped player snapshot for exact 3.0s delayed replay
    this.shadowRecorder.record(this.simTime, {
      x: this.player.x,
      y: this.player.y,
      tetherLength: this.player.tetherLength,
      angle: this.player.angle,
      fieldMode: this.player.fieldMode,
    });

    // Spawn new ions steadily
    this.spawnTimer -= dt;
    const activeIons = this.ions.filter((i) => !i.collected).length;
    if (this.spawnTimer <= 0 && activeIons < this.level.maxActiveIons) {
      this.spawnTimer = this.level.spawnInterval;
      this.ions.push(createIon(this.level.tube.emitter, ++this.ionCounter));
    }

    // Update ions & snapping cables
    updateIons(this.ions, this.level, this.player, this.nodes, dt, this.simTime);
    const cableEvents = updateCables(this.cables, dt);
    for (const ev of cableEvents) {
      if (ev.type === 'warn') {
        this.audio.playCableWarn();
      } else if (ev.type === 'snap') {
        this.audio.playCableSnap();
        this.shake = Math.max(this.shake, 0.55);
        const mx = (ev.cable.ax + ev.cable.bx) * 0.5;
        const my = (ev.cable.ay + ev.cable.by) * 0.5;
        this.spawnBurst(mx, my, '#ff6476', 20, 190);
      }
    }

    // Ion containment & collection dock captures
    const collected = resolveIonTubeCollisions(this.ions, this.level);
    for (const ev of collected) {
      this.collectedIons += 1;
      this.audio.playIonCollect();
      this.spawnBurst(ev.x, ev.y, PALETTE.safeGreen, 16, 150);
      this.addFloatingText(ev.x, ev.y - 24, '+1 ION', PALETTE.safeGreen, 14);
    }
    this.ions = this.ions.filter((i) => !i.collected);

    // Check hazards (3s shadow echo & snapping cables)
    const shadowHit = checkPlayerShadowCollision(this.player, this.shadowRecorder);
    const cableHit = checkPlayerCableCollision(this.player, this.cables);
    const hit = cableHit || shadowHit;

    if (hit && applyDamage(this.player, hit)) {
      this.lastDamageSource = hit.source;
      this.audio.playHit();
      this.shake = 1.0;
      this.hitstopTimer = this.settings.reducedMotion ? 0 : 0.05;
      this.spawnBurst(hit.x, hit.y, PALETTE.danger, 22, 180);
      this.addFloatingText(
        this.player.x,
        this.player.y - 38,
        `-${hit.damage}% ${hit.label}`,
        PALETTE.danger,
        15
      );
    }

    // Level 1 guided tutorial progression -> wakes shadow after step 4
    this.updateTutorial(dt);

    // Effects
    this.updateFX(dt);

    // Check end conditions
    if (this.player.integrity <= 0) {
      this.handleGameOver();
      return;
    }
    if (this.collectedIons >= this.level.targetIons) {
      this.handleLevelComplete();
      return;
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.syncHud();
    }
  }

  updateTutorial(dt) {
    if (!this.level.hasTutorial) return;

    if (this.tutorialNoticeTimer > 0) {
      this.tutorialNoticeTimer = Math.max(0, this.tutorialNoticeTimer - dt);
      if (this.tutorialNoticeTimer === 0) {
        this.hud.updateTutorial(null);
      }
      return;
    }

    if (this.tutorialDone) return;

    const step = this.level.tutorialSteps[this.tutorialIndex];
    if (!step) {
      this.completeTutorialAndAwakenShadow();
      return;
    }

    let advanced = false;
    if (step.id === 'move' && this.player.totalMoved >= 95) advanced = true;
    if (step.id === 'field' && this.player.fieldSwitches >= 1) advanced = true;
    if (step.id === 'tether' && this.player.tetherAdjusted >= 18) advanced = true;
    if (step.id === 'focus' && (this.tutorialNodeClicked || this.collectedIons >= 2)) {
      advanced = true;
    }

    if (advanced) {
      this.tutorialIndex += 1;
      if (this.tutorialIndex >= this.level.tutorialSteps.length) {
        this.completeTutorialAndAwakenShadow();
      } else {
        this.audio.playClick();
        this.syncTutorialUI();
      }
    }
  }

  completeTutorialAndAwakenShadow() {
    this.tutorialDone = true;
    this.shadowRecorder.activate(this.simTime);
    this.audio.playShadowAwaken();
    this.tutorialNoticeTimer = 5.0;
    this.hud.updateTutorial({
      tag: 'STEALTH ACTIVE',
      title: 'Shadow Echo Awakening!',
      text: 'Your violet echo now retraces your path exactly 3.0 seconds behind. Keep moving and avoid crossing your trail!',
      keys: 'ECHO -3.0s',
    });
    this.addFloatingText(this.player.x, this.player.y - 46, 'SHADOW ARMING (3s)', '#d8b8ff', 14);
  }

  syncTutorialUI() {
    if (!this.level.hasTutorial || this.tutorialDone) {
      this.hud.updateTutorial(null);
      return;
    }
    this.hud.updateTutorial(this.level.tutorialSteps[this.tutorialIndex]);
  }

  handleLevelComplete() {
    const stats = {
      collected: this.collectedIons,
      integrity: this.player.integrity,
      time: this.elapsedTime,
    };
    this.progress = saveLevelCompletion(this.currentLevelId, stats);
    this.hud.updateLevelSelect(this.progress);
    this.audio.playVictory();
    this.input.clearKeys();

    if (this.currentLevelId === 1) {
      this.state = GAME_STATE.LEVEL_COMPLETE;
      this.hud.populateComplete(this.level, stats);
    } else {
      this.state = GAME_STATE.VICTORY;
      this.hud.populateVictory(this.level, stats);
    }
    this.hud.showScreen(this.state);
  }

  handleGameOver() {
    this.state = GAME_STATE.GAME_OVER;
    this.audio.playGameOver();
    this.input.clearKeys();
    this.hud.populateGameOver(
      this.level,
      { collected: this.collectedIons, time: this.elapsedTime },
      this.lastDamageSource
    );
    this.hud.showScreen(this.state);
  }

  syncHud() {
    const activeNode = this.nodes.find((n) => n.activeTimer > 0) || null;
    this.hud.updateHud({
      level: this.level,
      player: this.player,
      collectedIons: this.collectedIons,
      elapsedTime: this.elapsedTime,
      shadowRecorder: this.shadowRecorder,
      hoveredNode: this.hoveredNode,
      activeNode,
    });
  }

  spawnBurst(x, y, color, count = 12, speed = 120) {
    if (this.settings.reducedMotion) {
      count = Math.max(3, Math.floor(count * 0.35));
    }
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const s = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.72,
      });
    }
  }

  addFloatingText(x, y, text, color, size = 14) {
    this.floatingTexts.push({
      x,
      y,
      vy: -36,
      text,
      color,
      size,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  updateFX(dt) {
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 3.2);
    }

    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const t of this.floatingTexts) {
      t.life -= dt;
      t.y += t.vy * dt;
    }
    this.floatingTexts = this.floatingTexts.filter((t) => t.life > 0);
  }

  render() {
    this.renderer.render({
      level: this.level,
      ambient: this.ambient,
      player: this.player,
      ions: this.ions,
      nodes: this.nodes,
      cables: this.cables,
      shadowRecorder: this.shadowRecorder,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      collectedIons: this.collectedIons,
      time: this.renderTime,
      shake: this.shake,
      reducedMotion: this.settings.reducedMotion,
    });
  }
}
