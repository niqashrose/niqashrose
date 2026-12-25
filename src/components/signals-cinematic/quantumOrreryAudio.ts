/**
 * Subtle luxury mechanical watch escapement tick + ethereal glass harmonic drone
 * exclusively for the ChronoRose Quantum Orrery showcase (`/app/signals`).
 * Strictly muted until the visitor explicitly clicks Enable Sound.
 */
export class QuantumOrreryAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneA: OscillatorNode | null = null;
  private droneB: OscillatorNode | null = null;
  private tickTimer: number | null = null;
  private muted = true;
  private disposed = false;

  private ensureGraph(): boolean {
    if (this.disposed || typeof window === 'undefined') return false;
    if (this.ctx) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.22;

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 65.41; // C2 serene glass foundation

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 98.0; // G2 fifth

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(bedGain);
      bedGain.connect(master);

      oscA.start();
      oscB.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.droneA = oscA;
      this.droneB = oscB;

      // Delicate Swiss mechanical watchmaker tick (2 Hz escapement beat)
      this.tickTimer = window.setInterval(() => {
        if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1850, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.022);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.04);
      }, 500);

      return true;
    } catch {
      return false;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted) {
      if (!this.ensureGraph()) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.36, now, 0.16);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    try {
      this.droneA?.stop();
      this.droneB?.stop();
      void this.ctx?.close();
    } catch {
      // ignore teardown errors
    }
    this.ctx = null;
    this.masterGain = null;
  }
}
