/**
 * Original Web Audio API 6-act Hollywood commercial soundtrack & synchronized SFX engine
 * exclusively for the Rose AI Signals cinematic commercial (`/app/signals`).
 * Strictly muted until the visitor explicitly clicks Enable Sound.
 */

export class SignalsCommercialAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = true;
  private firedCues = new Set<string>();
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

      // Deep cinematic sub-bass foundation bed
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 210;
      droneFilter.Q.value = 1.6;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.0;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 49.0; // G1 thunderous low base

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 73.42; // D2 fifth

      oscA.connect(droneFilter);
      oscB.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(master);

      oscA.start();
      oscB.start();

      // Reusable filtered brown/pink noise buffer for supercar whoosh, wind & wingbeats
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, sr * 3.0, sr);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.045 * white) / 1.045;
        data[i] = lastOut * 2.5;
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.droneGain = droneGain;
      this.droneOscA = oscA;
      this.droneOscB = oscB;
      this.noiseBuffer = buf;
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
        this.masterGain.gain.setTargetAtTime(0.46, now, 0.1);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public resetCues(): void {
    this.firedCues.clear();
  }

  public syncTimeline(elapsedSec: number, active: boolean): void {
    if (this.disposed || this.muted || !this.ctx || !this.droneGain) return;
    const now = this.ctx.currentTime;

    if (!active) {
      this.droneGain.gain.setTargetAtTime(0, now, 0.45);
      return;
    }

    // Scene 1 (0.0 – 3.4s): Supercar revving through futuristic tunnel + Doppler rush past + boom!
    if (elapsedSec < 3.4) {
      this.droneGain.gain.setTargetAtTime(0.28, now, 0.15);
      this.fireOnce('s1_engine', () => this.playSupercarEnginePass());
      if (elapsedSec >= 2.15) {
        this.fireOnce('s1_whoosh', () => this.playDopplerWhooshAndBoom());
      }
    }

    // Scene 2 (3.4 – 6.6s): Live Trading World crystalline arpeggio + emerald data shimmer
    if (elapsedSec >= 3.4 && elapsedSec < 6.6) {
      this.droneGain.gain.setTargetAtTime(0.32, now, 0.22);
      this.fireOnce('s2_arp', () => this.playTradingArpeggio());
      if (elapsedSec >= 5.2) {
        this.fireOnce('s2_riser', () => this.playMetalSweep(240, 1200, 1.35, 0.16));
      }
    }

    // Scene 3 (6.6 – 9.8s): Sentinel AI Robots activation brass swell + servo lock
    if (elapsedSec >= 6.6 && elapsedSec < 9.8) {
      this.droneGain.gain.setTargetAtTime(0.38, now, 0.25);
      this.fireOnce('s3_horn', () => this.playSubBrassSwell(73.42, 2.8));
      this.fireOnce('s3_servo', () => this.playRobotActivation());
    }

    // Scene 4 (9.8 – 13.0s): Living Golden Eagle flight wingbeats + wind rush + perch touchdown
    if (elapsedSec >= 9.8 && elapsedSec < 13.0) {
      this.droneGain.gain.setTargetAtTime(0.30, now, 0.22);
      this.fireOnce('s4_wing1', () => this.playWingBeat(0.55, 360, 0.42));
      if (elapsedSec >= 10.6) {
        this.fireOnce('s4_wing2', () => this.playWingBeat(0.52, 440, 0.48));
      }
      if (elapsedSec >= 11.4) {
        this.fireOnce('s4_wing3', () => this.playWingBeat(0.58, 300, 0.38));
      }
      if (elapsedSec >= 12.6) {
        this.fireOnce('s4_land', () => this.playImpactBoom(125, 38, 0.35));
      }
    }

    // Scene 5 (13.0 – 14.8s): Rose AI Experience grand climax chord
    if (elapsedSec >= 13.0 && elapsedSec < 14.8) {
      this.droneGain.gain.setTargetAtTime(0.42, now, 0.15);
      this.fireOnce('s5_climax', () => this.playGlassChord([146.83, 220, 293.66, 369.99, 440], 2.2));
    }

    // Scene 6 (14.8 – 18.8s): Dramatic slowdown sub-drop -> serene brushed-titanium iPhone reveal chime!
    if (elapsedSec >= 14.8) {
      this.droneGain.gain.setTargetAtTime(0.14, now, 0.35);
      this.fireOnce('s6_drop', () => this.playImpactBoom(150, 34, 0.46));
      if (elapsedSec >= 15.65) {
        this.fireOnce('s6_chime', () => this.playTitaniumChime());
      }
      if (elapsedSec >= 16.2) {
        this.fireOnce('s6_resolve', () => this.playGlassChord([110, 164.81, 220, 277.18, 329.63], 3.2));
      }
    }
  }

  private fireOnce(key: string, fn: () => void): void {
    if (this.firedCues.has(key)) return;
    this.firedCues.add(key);
    fn();
  }

  private playSupercarEnginePass(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(190, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 1.55);
    filter.frequency.exponentialRampToValueAtTime(1180, now + 2.15);
    filter.frequency.exponentialRampToValueAtTime(240, now + 3.0);
    filter.Q.value = 1.8;

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.linearRampToValueAtTime(0.32, now + 0.3);
    bus.gain.linearRampToValueAtTime(0.45, now + 2.05);
    bus.gain.exponentialRampToValueAtTime(0.001, now + 3.1);

    filter.connect(bus);
    bus.connect(this.masterGain);

    // Dual detuned sawtooth oscillators simulating roaring V10 exhaust note + gearshift blip
    [
      [78, 195, 138, 280, 92],
      [156, 390, 276, 560, 184],
    ].forEach((curve, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(curve[0], now);
      osc.frequency.exponentialRampToValueAtTime(curve[1], now + 1.18);
      // Upshift drop!
      osc.frequency.exponentialRampToValueAtTime(curve[2], now + 1.24);
      osc.frequency.exponentialRampToValueAtTime(curve[3], now + 2.22);
      // Doppler pitch plunge past camera!
      osc.frequency.exponentialRampToValueAtTime(curve[4], now + 3.05);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + 3.15);
    });
  }

  private playDopplerWhooshAndBoom(): void {
    this.playMetalSweep(2200, 180, 0.85, 0.36);
    this.playImpactBoom(160, 36, 0.55);
  }

  private playMetalSweep(startFreq: number, endFreq: number, duration: number, level: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, 0, duration + 0.05);
  }

  private playImpactBoom(startHz: number, endHz: number, peak: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.42);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  private playTradingArpeggio(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 369.99, 440, 587.33, 659.25, 880, 739.99, 587.33];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.16;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  private playSubBrassSwell(baseHz: number, duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + duration * 0.55);
    filter.frequency.exponentialRampToValueAtTime(180, now + duration);

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.linearRampToValueAtTime(0.24, now + 0.5);
    bus.gain.exponentialRampToValueAtTime(0.001, now + duration);

    filter.connect(bus);
    bus.connect(this.masterGain);

    [baseHz, baseHz * 1.5, baseHz * 2].forEach((f) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.08);
    });
  }

  private playRobotActivation(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(122, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.0);

    // Dual optical lock pings
    [659.25, 987.77].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + 0.35 + idx * 0.28;
      const ping = this.ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.value = f;
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.001, t);
      pg.gain.linearRampToValueAtTime(0.11, t + 0.03);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      ping.connect(pg);
      pg.connect(this.masterGain);
      ping.start(t);
      ping.stop(t + 1.0);
    });
  }

  private playGlassChord(freqs: number[], duration: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2100, now + duration * 0.4);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.linearRampToValueAtTime(0.24 / Math.max(1, freqs.length * 0.42), now + 0.35);
    bus.gain.exponentialRampToValueAtTime(0.001, now + duration);

    filter.connect(bus);
    bus.connect(this.masterGain);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 6;
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    }
  }

  private playWingBeat(duration: number, peakFreq: number, level: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(110, now);
    filter.frequency.exponentialRampToValueAtTime(peakFreq, now + duration * 0.32);
    filter.frequency.exponentialRampToValueAtTime(95, now + duration);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + duration * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.5, duration + 0.05);
  }

  private playTitaniumChime(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [880, 1318.51, 1760].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.12;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.105, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.65);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.7);
    });
  }

  public dispose(): void {
    this.disposed = true;
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      void this.ctx?.close();
    } catch {
      // ignore teardown errors
    }
    this.ctx = null;
    this.masterGain = null;
    this.droneGain = null;
  }
}
