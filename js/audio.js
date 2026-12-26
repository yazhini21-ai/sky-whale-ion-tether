/**
 * Lightweight procedural Web Audio sound effects engine.
 * Zero external audio assets required. Respects mute toggle and autoplay policies.
 */

export class AudioEngine {
  constructor(initialMuted = false) {
    this.muted = Boolean(initialMuted);
    this.ctx = null;
    this.collectionStreak = 0;
    this.lastCollectTime = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlock();
      this.playClick();
    }
    return this.muted;
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.09, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 640, 0.06, 'triangle', 0.05);
  }

  playFieldSwitch(mode) {
    if (mode === 'axial') {
      this.playTone(280, 520, 0.14, 'triangle', 0.08);
      this.playTone(560, 760, 0.12, 'sine', 0.04, 0.02);
    } else {
      this.playTone(480, 290, 0.15, 'triangle', 0.08);
      this.playTone(320, 220, 0.14, 'sine', 0.04, 0.02);
    }
  }

  playIonCollect() {
    const now = performance.now();
    if (now - this.lastCollectTime < 3500) {
      this.collectionStreak = Math.min(this.collectionStreak + 1, 5);
    } else {
      this.collectionStreak = 0;
    }
    this.lastCollectTime = now;

    // Pentatonic sky-chime scale
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = notes[this.collectionStreak];
    this.playTone(base, base * 1.02, 0.24, 'sine', 0.09);
    this.playTone(base * 1.5, base * 1.52, 0.28, 'triangle', 0.045, 0.04);
  }

  playNodeActivate() {
    this.playTone(392, 587.33, 0.18, 'sine', 0.08);
    this.playTone(587.33, 783.99, 0.22, 'triangle', 0.05, 0.05);
  }

  playCableWarn() {
    this.playTone(190, 240, 0.14, 'sawtooth', 0.025);
  }

  playCableSnap() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Sharp metallic crack
    this.playTone(920, 110, 0.19, 'sawtooth', 0.11);
    this.playTone(210, 62, 0.24, 'square', 0.06, 0.01);

    // Filtered noise burst for the whip snap
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.085;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  playHit() {
    this.playTone(160, 58, 0.26, 'sawtooth', 0.12);
    this.playTone(110, 48, 0.22, 'triangle', 0.08, 0.03);
  }

  playShadowAwaken() {
    this.playTone(220, 165, 0.38, 'sine', 0.08);
    this.playTone(330, 247, 0.42, 'triangle', 0.05, 0.06);
  }

  playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.playTone(f, f * 1.005, 0.55, 'triangle', 0.07, idx * 0.085);
    });
  }

  playGameOver() {
    const notes = [329.63, 277.18, 220.0, 174.61];
    notes.forEach((f, idx) => {
      this.playTone(f, f * 0.96, 0.36, 'sawtooth', 0.055, idx * 0.11);
    });
  }
}
