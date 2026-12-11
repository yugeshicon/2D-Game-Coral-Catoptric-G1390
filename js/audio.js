(function (global) {
  'use strict';

  const CC = (global.CoralCatoptric = global.CoralCatoptric || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastBarrierWarnAt = 0;
      this.lastTiltAt = 0;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (_err) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playSelect() {
      this.playTone(540, 0.07, 'triangle', 0.045);
    }

    playTiltTick() {
      const now = performance.now();
      if (now - this.lastTiltAt < 65) return;
      this.lastTiltAt = now;
      this.playTone(420, 0.04, 'sine', 0.025);
    }

    playReceiverLock(index) {
      const base = 523.25 + (index || 0) * 65;
      this.playTone(base, 0.16, 'sine', 0.08, 0);
      this.playTone(base * 1.25, 0.22, 'triangle', 0.07, 0.08);
    }

    playTideShift(phase) {
      if (phase === 'ebb') {
        this.playTone(260, 0.22, 'sine', 0.05, 0);
        this.playTone(210, 0.28, 'sine', 0.05, 0.09);
      } else if (phase === 'flood') {
        this.playTone(220, 0.22, 'sine', 0.05, 0);
        this.playTone(290, 0.28, 'sine', 0.05, 0.09);
      } else {
        this.playTone(310, 0.16, 'triangle', 0.04, 0);
      }
    }

    playBarrierHit() {
      const now = performance.now();
      if (now - this.lastBarrierWarnAt < 420) return;
      this.lastBarrierWarnAt = now;
      this.playTone(150, 0.16, 'sawtooth', 0.045);
    }

    playLevelWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.26, 'triangle', 0.08, idx * 0.09);
      });
    }

    playGameOver() {
      const notes = [330, 277.18, 220];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.28, 'sawtooth', 0.05, idx * 0.14);
      });
    }
  }

  CC.audio = new SoundEngine();
})(window);
