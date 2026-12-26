/**
 * Keyboard & mouse input controller with canvas coordinate mapping
 * and safe focus/scroll handling.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from './constants.js';

export class InputController {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.keys = new Set();
    this.mouseX = WORLD_WIDTH * 0.5;
    this.mouseY = WORLD_HEIGHT * 0.5;
    this.mouseInside = false;
    this.mouseMoved = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    if (this.canvas) {
      this.canvas.addEventListener('pointermove', this.handleMouseMove);
      this.canvas.addEventListener('pointerdown', this.handleMouseDown);
      this.canvas.addEventListener('pointerleave', this.handleMouseLeave);
    }
  }

  detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    if (this.canvas) {
      this.canvas.removeEventListener('pointermove', this.handleMouseMove);
      this.canvas.removeEventListener('pointerdown', this.handleMouseDown);
      this.canvas.removeEventListener('pointerleave', this.handleMouseLeave);
    }
  }

  clearKeys() {
    this.keys.clear();
  }

  isGameKey(code) {
    return (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    );
  }

  handleKeyDown(e) {
    const code = e.code;
    const isPlaying = this.callbacks.isPlaying ? this.callbacks.isPlaying() : false;
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    const onInteractive = activeTag === 'BUTTON' || activeTag === 'INPUT' || activeTag === 'SELECT';

    if (this.isGameKey(code) && (isPlaying || (!onInteractive && code === 'Space'))) {
      e.preventDefault();
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (wasDown || e.repeat) return;

    if (code === 'Space' && isPlaying && this.callbacks.onToggleField) {
      this.callbacks.onToggleField();
    } else if ((code === 'KeyP' || code === 'Escape') && this.callbacks.onTogglePause) {
      e.preventDefault();
      this.callbacks.onTogglePause();
    } else if (code === 'KeyR' && this.callbacks.onRestart) {
      this.callbacks.onRestart();
    } else if (code === 'KeyM' && this.callbacks.onToggleMute) {
      this.callbacks.onToggleMute();
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleBlur() {
    this.keys.clear();
  }

  updateMouseCoords(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseX = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
    this.mouseInside = true;
    this.mouseMoved = true;
  }

  handleMouseMove(e) {
    this.updateMouseCoords(e);
  }

  handleMouseDown(e) {
    if (e.button !== 0) return;
    this.updateMouseCoords(e);
    if (this.canvas && typeof this.canvas.focus === 'function') {
      this.canvas.focus({ preventScroll: true });
    }
    if (this.callbacks.onPointerClick) {
      this.callbacks.onPointerClick(this.mouseX, this.mouseY);
    }
  }

  handleMouseLeave() {
    this.mouseInside = false;
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  getTetherDelta() {
    let delta = 0;
    if (this.keys.has('KeyQ')) delta -= 1;
    if (this.keys.has('KeyE')) delta += 1;
    return delta;
  }
}
