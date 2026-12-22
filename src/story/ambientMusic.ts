/**
 * Warm, gentle Web Audio soundtrack designed as a lullaby-like bed beneath the
 * Persian storybook narrator. Automatically ducks softly whenever narration plays
 * so every spoken word remains crystal clear.
 */

const PENTATONIC_SCALE_HZ = [
  196.0, // G3
  220.0, // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0, // G4
  440.0, // A4
  523.25, // C5
];

const CHORD_PROGRESSION: number[][] = [
  [146.83, 220.0, 293.66], // Dm-ish open fifth
  [164.81, 246.94, 329.63], // Em open
  [130.81, 196.0, 261.63], // C major open
  [174.61, 220.0, 261.63], // F warm
];

export class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private running = false;
  private ducked = false;
  private chimeTimer: number | null = null;
  private padOscs: OscillatorNode[] = [];
  private chordIdx = 0;

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    return ctx;
  }

  private targetGain(): number {
    if (!this.enabled || !this.running) return 0;
    // Gently duck under spoken narrator so Persian voice sits clearly on top
    return this.ducked ? 0.085 : 0.22;
  }

  private rampMaster(duration = 0.65): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.targetGain(), now + duration);
  }

  start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.running = true;

    if (this.padOscs.length === 0) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460;
      lp.Q.value = 0.7;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.24;
      lp.connect(padGain);
      padGain.connect(this.masterGain);

      const baseChord = CHORD_PROGRESSION[0];
      for (const freq of baseChord) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(lp);
        osc.start();
        this.padOscs.push(osc);
      }

      // Soft gentle upper shimmer harmonic
      const shimmer = ctx.createOscillator();
      shimmer.type = 'triangle';
      shimmer.frequency.value = baseChord[2] * 2;
      const shGain = ctx.createGain();
      shGain.gain.value = 0.035;
      shimmer.connect(shGain);
      shGain.connect(lp);
      shimmer.start();
      this.padOscs.push(shimmer);
    }

    if (this.chimeTimer === null) {
      this.scheduleNextChime(1400);
    }
    this.rampMaster(1.1);
  }

  pause(): void {
    this.running = false;
    this.rampMaster(0.5);
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled && this.running) {
      this.start();
    } else {
      this.rampMaster(0.45);
    }
  }

  setDucking(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.rampMaster(0.55);
  }

  advanceChord(): void {
    if (!this.ctx || this.padOscs.length < 3) return;
    this.chordIdx = (this.chordIdx + 1) % CHORD_PROGRESSION.length;
    const chord = CHORD_PROGRESSION[this.chordIdx];
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this.padOscs[i].frequency.setTargetAtTime(chord[i], now, 1.4);
    }
    if (this.padOscs[3]) {
      this.padOscs[3].frequency.setTargetAtTime(chord[2] * 2, now, 1.4);
    }
    // Gentle soft transition chime on chapter change
    this.playSoftBell(chord[2] * 2, 0.09, 2.8);
  }

  private playSoftBell(freq: number, volume = 0.065, decaySec = 3.1): void {
    if (!this.ctx || !this.masterGain || !this.enabled || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + decaySec + 0.1);
  }

  private scheduleNextChime(delayMs: number): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
    }
    this.chimeTimer = window.setTimeout(() => {
      this.chimeTimer = null;
      if (!this.running) return;
      const note = PENTATONIC_SCALE_HZ[Math.floor(Math.random() * PENTATONIC_SCALE_HZ.length)];
      this.playSoftBell(note, 0.055, 3.2);
      if (Math.random() < 0.35) {
        this.advanceChord();
      }
      this.scheduleNextChime(3200 + Math.random() * 2800);
    }, delayMs);
  }

  dispose(): void {
    this.pause();
    for (const osc of this.padOscs) {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    }
    this.padOscs = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
