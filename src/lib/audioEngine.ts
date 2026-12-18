/**
 * Zero-dependency Web Audio API engine for V1 stub playback.
 * Provides:
 * - Soft filtered noise bed (gentle distant rain texture)
 * - Subtle warm harmonic closing bell chime
 */
export class QuietAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private isAmbientRunning = false;
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Creates a seamless 4-second brown/pink-ish noise buffer with smooth
   * crossfaded loop edges so it loops without any audible click.
   */
  private createSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const durationSec = 4;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Gentle brown/pink blend for soft rain-like warmth
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.8 + white * 0.08;
    }

    // Crossfade the final 0.1s into the opening 0.1s for seamless looping
    const fadeSamples = Math.floor(sampleRate * 0.1);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
    }

    return buffer;
  }

  private setupAmbientGraph(ctx: AudioContext): void {
    if (this.noiseSource && this.ambientGain) return;

    const buffer = this.createSoftNoiseBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 110;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 460;
    lowpass.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);

    source.start();

    this.noiseSource = source;
    this.ambientGain = gain;
  }

  public startAmbient(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.setupAmbientGraph(ctx);
    this.isAmbientRunning = true;

    if (this.ambientGain) {
      const now = ctx.currentTime;
      const targetGain = this.volume * 0.22;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(targetGain, now + 0.6);
    }
  }

  public setAmbientVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.ambientGain || !this.isAmbientRunning) return;

    const now = this.ctx.currentTime;
    const targetGain = this.volume * 0.22;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(targetGain, now + 0.15);
  }

  public pauseAmbient(): void {
    this.isAmbientRunning = false;
    if (!this.ctx || !this.ambientGain) return;

    const now = this.ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
    this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
  }

  /**
   * Subtle warm closing chime synthesized via soft sine harmonics.
   */
  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const partials = [
      { freq: 329.63, peak: 0.11, decay: 4.2 }, // E4 fundamental
      { freq: 493.88, peak: 0.045, decay: 3.1 }, // B4 fifth harmonic
      { freq: 659.25, peak: 0.025, decay: 2.4 }, // E5 octave
    ];

    partials.forEach(({ freq, peak, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + decay + 0.1);
    });
  }

  public dispose(): void {
    this.isAmbientRunning = false;
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
      this.noiseSource = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // Ignore
      }
      this.ambientGain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
