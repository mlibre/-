/**
 * Self-contained procedural Web Audio score & tactile paper foley engine.
 * Synthesizes a gentle felt-piano D-minor contemplative bed plus crisp cardstock
 * page-turn rustles and soft pop-up tab snaps with zero external audio files.
 */

const D_MINOR_NOTES = [
  146.83, // D3
  174.61, // F3
  220.0, // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  349.23, // F4
  440.0, // A4
  523.25, // C5
];

export class PaperAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private muted = false;
  private noteIdx = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.08);
    }
    if (muted) {
      this.stopScore();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /**
   * Gentle felt-piano ambient pulse while storybook playback is active.
   */
  startScore(): void {
    if (this.muted || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pattern = [0, 2, 4, 3, 1, 2, 5, 4, 0, 3, 6, 4, 2, 7, 4, 1];
    this.playFeltNote(D_MINOR_NOTES[pattern[this.noteIdx % pattern.length]], 0.22);
    this.noteIdx++;

    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const pIdx = pattern[this.noteIdx % pattern.length];
      const freq = D_MINOR_NOTES[pIdx];
      this.playFeltNote(freq, this.noteIdx % 4 === 0 ? 0.26 : 0.14);
      if (this.noteIdx % 8 === 0) {
        // Warm low drone fifth
        this.playFeltNote(73.42, 0.18, 4.2);
      }
      this.noteIdx++;
    }, 1850);
  }

  stopScore(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playFeltNote(freq: number, volume = 0.2, duration = 2.8): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscSub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.value = freq;
    oscSub.type = 'sine';
    oscSub.frequency.value = freq * 2;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + duration);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    oscSub.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(master);

    osc.start(now);
    oscSub.start(now);
    osc.stop(now + duration + 0.05);
    oscSub.stop(now + duration + 0.05);
  }

  /**
   * Soft tactile thick-cardstock page turn rustle.
   */
  playPageTurn(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.28);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.54);
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.54);

    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(now);
    src.stop(now + 0.56);
  }

  /**
   * Subtle crisp cardstock latch snap when a pop-up spread completes unfolding.
   */
  playTabSnap(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.8;

    const env = ctx.createGain();
    env.gain.value = 0.16;

    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(now);
    src.stop(now + 0.09);
  }

  dispose(): void {
    this.stopScore();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
