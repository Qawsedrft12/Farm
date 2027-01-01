/**
 * Harvest Realms — Procedural Web Audio Synthesizer
 * Zero external audio files. Organic foley & warm harmonic chimes.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startOffset = 0,
    freqEnd?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public playTill(): void {
    this.noiseBurst(0.11, 520, 0.11);
    this.tone(135, 0.09, 'triangle', 0.09, 0, 72);
  }

  public playPlant(): void {
    this.tone(240, 0.09, 'sine', 0.08, 0, 390);
    this.noiseBurst(0.06, 1200, 0.04);
  }

  public playWater(): void {
    this.noiseBurst(0.18, 1700, 0.05);
    this.tone(520, 0.11, 'sine', 0.05, 0.02, 740);
    this.tone(680, 0.1, 'sine', 0.04, 0.07, 920);
  }

  public playHarvest(isGolden = false): void {
    if (isGolden) {
      this.tone(523.25, 0.18, 'triangle', 0.1, 0);
      this.tone(659.25, 0.2, 'triangle', 0.1, 0.06);
      this.tone(783.99, 0.22, 'sine', 0.11, 0.12);
      this.tone(1046.5, 0.38, 'sine', 0.1, 0.18);
    } else {
      this.tone(392, 0.11, 'triangle', 0.09, 0, 520);
      this.tone(587.33, 0.15, 'sine', 0.08, 0.06);
    }
  }

  public playCoin(): void {
    this.tone(987.77, 0.1, 'sine', 0.07, 0);
    this.tone(1318.5, 0.2, 'sine', 0.08, 0.06);
  }

  public playOrderComplete(): void {
    this.tone(523.25, 0.15, 'triangle', 0.09, 0);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.09, 0.14);
    this.tone(1046.5, 0.34, 'sine', 0.1, 0.21);
  }

  public playCraftStart(): void {
    this.tone(190, 0.09, 'square', 0.035, 0, 140);
    this.tone(330, 0.12, 'triangle', 0.06, 0.04, 410);
  }

  public playCraftReady(): void {
    this.tone(880, 0.24, 'sine', 0.08, 0);
    this.tone(1174.66, 0.3, 'sine', 0.07, 0.09);
  }

  public playStageUpgrade(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, i) => {
      this.tone(n, 0.4, 'triangle', 0.09, i * 0.08);
    });
  }

  public playError(): void {
    this.tone(190, 0.12, 'sawtooth', 0.04, 0, 150);
  }
}

export const sound = new SoundEngine();
