// Lightweight Web Audio synthesizer — zero external audio downloads needed.

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  tone(freq, duration = 0.14, type = 'triangle', volume = 0.1, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playAdd() {
    this.tone(523.25, 0.14, 'triangle', 0.09, 0);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.07);
    this.tone(783.99, 0.22, 'triangle', 0.08, 0.14);
  }

  playLevelUp(level = 2) {
    if (level >= 5) {
      // Skyscraper fanfare
      this.tone(523.25, 0.18, 'triangle', 0.1, 0);
      this.tone(659.25, 0.18, 'triangle', 0.1, 0.08);
      this.tone(783.99, 0.22, 'triangle', 0.11, 0.16);
      this.tone(1046.5, 0.42, 'sine', 0.12, 0.25);
      this.tone(1318.5, 0.35, 'sine', 0.07, 0.32);
    } else {
      const base = 420 + level * 70;
      this.tone(base, 0.12, 'triangle', 0.09, 0);
      this.tone(base * 1.25, 0.2, 'triangle', 0.1, 0.07);
    }
  }

  playHorn() {
    this.tone(392, 0.13, 'sawtooth', 0.055, 0);
    this.tone(494, 0.13, 'sawtooth', 0.04, 0);
    this.tone(392, 0.2, 'sawtooth', 0.055, 0.17);
    this.tone(494, 0.2, 'sawtooth', 0.04, 0.17);
  }

  playPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playMode() {
    this.tone(330, 0.1, 'sine', 0.05, 0);
    this.tone(495, 0.14, 'sine', 0.05, 0.05);
  }

  playBump() {
    const nowMs = Date.now();
    if (this._lastBump && nowMs - this._lastBump < 180) return;
    this._lastBump = nowMs;
    this.tone(110, 0.1, 'triangle', 0.09, 0);
    this.tone(72, 0.12, 'sine', 0.08, 0.02);
  }
}

export const soundFX = new SoundFX();
