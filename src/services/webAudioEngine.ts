const NOTES: Record<string, number> = {
  C4: 261.63,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0
};

const MELODY = ['C5', 'E5', 'G5', 'E5', 'A4', null, 'C5', 'D5', 'E5', 'G5', 'A5', 'G5', 'E5', null, 'D5', null];
const BASS = ['C4', null, null, null, 'A4', null, null, null, 'E4', null, null, null, 'G4', null, null, null];

/**
 * Web Audio synthesizer for Science Island BGM & SFX.
 * Pre-allocates and reuses a single noise AudioBuffer instead of allocating every beat.
 */
export class IslandAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private shakerBuffer: AudioBuffer | null = null;
  private bgmTimer: number | null = null;
  private stepIdx = 0;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private bgmDucked = false;
  private bgmStarted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.045 : 0;
      this.bgmGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.14 : 0;
      this.sfxGain.connect(this.ctx.destination);

      // Cached reusable noise buffer (allocated once!)
      const len = Math.floor(this.ctx.sampleRate * 0.035);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      this.shakerBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (this.ensureContext() && this.bgmEnabled && !this.bgmStarted) {
      this.startBgmLoop();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (enabled) {
      this.ensureContext();
      if (!this.bgmStarted) this.startBgmLoop();
    }
    if (this.bgmGain && this.ctx) {
      const target = enabled ? (this.bgmDucked ? 0.016 : 0.045) : 0;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.14 : 0, this.ctx.currentTime, 0.04);
    }
  }

  public setBgmDucked(ducked: boolean): void {
    this.bgmDucked = ducked;
    if (this.bgmGain && this.ctx && this.bgmEnabled) {
      this.bgmGain.gain.setTargetAtTime(ducked ? 0.016 : 0.045, this.ctx.currentTime, 0.1);
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;
    this.bgmStarted = true;
    this.bgmTimer = window.setInterval(() => {
      if (document.hidden || !this.bgmEnabled || !this.ctx || !this.bgmGain || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const m = MELODY[this.stepIdx % MELODY.length];
      const b = BASS[this.stepIdx % BASS.length];
      if (m) this.playTone(this.bgmGain, NOTES[m], now, 0.18, 0.6, 'triangle');
      if (b) this.playTone(this.bgmGain, NOTES[b] * 0.5, now, 0.25, 0.35, 'sine');
      if (this.stepIdx % 2 === 1) this.playShaker(this.bgmGain, now, 0.1);
      this.stepIdx++;
    }, 260);
  }

  private playTone(
    dest: AudioNode,
    freq: number,
    start: number,
    dur: number,
    vol: number,
    type: OscillatorType = 'triangle'
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playShaker(dest: AudioNode, start: number, vol: number): void {
    if (!this.ctx || !this.shakerBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.shakerBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.035);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(start);
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.sfxEnabled) return;
    this.playTone(this.sfxGain, 660, ctx.currentTime, 0.07, 0.4, 'sine');
  }

  public playTick(urgent: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.sfxEnabled) return;
    this.playTone(this.sfxGain, urgent ? 880 : 520, ctx.currentTime, 0.08, urgent ? 0.55 : 0.3, 'triangle');
  }

  public playReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.sfxEnabled) return;
    const t = ctx.currentTime;
    this.playTone(this.sfxGain, NOTES.C5, t, 0.14, 0.45, 'triangle');
    this.playTone(this.sfxGain, NOTES.E5, t + 0.08, 0.14, 0.45, 'triangle');
    this.playTone(this.sfxGain, NOTES.G5, t + 0.16, 0.24, 0.55, 'triangle');
  }

  public dispose(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.shakerBuffer = null;
  }
}
