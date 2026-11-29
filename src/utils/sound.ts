class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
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
    } catch {
      // Ignore Web Audio errors
    }
  }

  playClick() {
    this.playTone(620, 0.06, 'triangle', 0.06);
  }

  playTick() {
    this.playTone(880, 0.035, 'square', 0.035);
  }

  playWinFanfare(isJackpot = false) {
    const notes = isJackpot ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.08, idx * 0.08);
    });
  }

  playBoxOpen() {
    [440, 554.37, 659.25, 880].forEach((n, idx) => {
      this.playTone(n, 0.16, 'sine', 0.08, idx * 0.07);
    });
  }

  playScratchReveal() {
    [587.33, 739.99, 880].forEach((n, idx) => {
      this.playTone(n, 0.15, 'triangle', 0.07, idx * 0.07);
    });
  }
}

export const soundEngine = new SoundEngine();
