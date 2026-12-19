/**
 * Zero-dependency Web Audio API engine for V1 playback.
 * Provides:
 * - Soft instrumental hymn arrangement ("Be Thou My Vision" / Slane, public domain)
 *   synthesized with warm, low-passed felt-piano / gentle organ tones
 * - Smooth volume ducking when the spoken voice guide is speaking
 * - Warm harmonic closing chime tuned in D major
 */

interface MelodyEvent {
  beat: number;
  freq: number;
  durationBeats: number;
  velocity?: number;
}

interface ChordEvent {
  beat: number;
  freqs: number[];
  durationBeats: number;
}

// D Major frequencies (Hz)
const NOTE = {
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  Fs5: 739.99,
} as const;

// Traditional Irish hymn tune "Slane" ("Be Thou My Vision", public domain) in 3/4, D Major
// Total loop = 54 beats (16 bars of melody + 2 calm bars of sustained D major rest)
const TOTAL_LOOP_BEATS = 54;
const BEAT_SEC = 1.08; // ~55.5 BPM — unhurried, contemplative pace

const SLANE_MELODY: MelodyEvent[] = [
  // Phrase 1 (bars 1–4)
  { beat: 0, freq: NOTE.D4, durationBeats: 1 },
  { beat: 1, freq: NOTE.D4, durationBeats: 1 },
  { beat: 2, freq: NOTE.E4, durationBeats: 0.5 },
  { beat: 2.5, freq: NOTE.D4, durationBeats: 0.5 },
  { beat: 3, freq: NOTE.B3, durationBeats: 1 },
  { beat: 4, freq: NOTE.A3, durationBeats: 1 },
  { beat: 5, freq: NOTE.A3, durationBeats: 0.5 },
  { beat: 5.5, freq: NOTE.B3, durationBeats: 0.5 },
  { beat: 6, freq: NOTE.D4, durationBeats: 1 },
  { beat: 7, freq: NOTE.D4, durationBeats: 1 },
  { beat: 8, freq: NOTE.E4, durationBeats: 1 },
  { beat: 9, freq: NOTE.Fs4, durationBeats: 3, velocity: 0.9 },

  // Phrase 2 (bars 5–8)
  { beat: 12, freq: NOTE.E4, durationBeats: 1 },
  { beat: 13, freq: NOTE.E4, durationBeats: 1 },
  { beat: 14, freq: NOTE.E4, durationBeats: 1 },
  { beat: 15, freq: NOTE.E4, durationBeats: 1 },
  { beat: 16, freq: NOTE.Fs4, durationBeats: 1 },
  { beat: 17, freq: NOTE.A4, durationBeats: 1 },
  { beat: 18, freq: NOTE.B4, durationBeats: 1 },
  { beat: 19, freq: NOTE.A4, durationBeats: 1 },
  { beat: 20, freq: NOTE.Fs4, durationBeats: 1 },
  { beat: 21, freq: NOTE.A4, durationBeats: 3, velocity: 0.9 },

  // Phrase 3 (bars 9–12)
  { beat: 24, freq: NOTE.B4, durationBeats: 1 },
  { beat: 25, freq: NOTE.B4, durationBeats: 0.5 },
  { beat: 25.5, freq: NOTE.Cs5, durationBeats: 0.5 },
  { beat: 26, freq: NOTE.D5, durationBeats: 0.5 },
  { beat: 26.5, freq: NOTE.Cs5, durationBeats: 0.5 },
  { beat: 27, freq: NOTE.B4, durationBeats: 1 },
  { beat: 28, freq: NOTE.A4, durationBeats: 1 },
  { beat: 29, freq: NOTE.Fs4, durationBeats: 1 },
  { beat: 30, freq: NOTE.D4, durationBeats: 1 },
  { beat: 31, freq: NOTE.D4, durationBeats: 1 },
  { beat: 32, freq: NOTE.Fs4, durationBeats: 0.5 },
  { beat: 32.5, freq: NOTE.E4, durationBeats: 0.5 },
  { beat: 33, freq: NOTE.D4, durationBeats: 2 },
  { beat: 35, freq: NOTE.B3, durationBeats: 1 },

  // Phrase 4 (bars 13–16)
  { beat: 36, freq: NOTE.A3, durationBeats: 1 },
  { beat: 37, freq: NOTE.D4, durationBeats: 1 },
  { beat: 38, freq: NOTE.Fs4, durationBeats: 1 },
  { beat: 39, freq: NOTE.A4, durationBeats: 1 },
  { beat: 40, freq: NOTE.B4, durationBeats: 0.5 },
  { beat: 40.5, freq: NOTE.A4, durationBeats: 0.5 },
  { beat: 41, freq: NOTE.Fs4, durationBeats: 1 },
  { beat: 42, freq: NOTE.E4, durationBeats: 1 },
  { beat: 43, freq: NOTE.D4, durationBeats: 1 },
  { beat: 44, freq: NOTE.D4, durationBeats: 1 },
  { beat: 45, freq: NOTE.D4, durationBeats: 3.5, velocity: 0.85 },
];

const SLANE_CHORDS: ChordEvent[] = [
  { beat: 0, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3 },
  { beat: 3, freqs: [NOTE.G2, NOTE.D3, NOTE.B3], durationBeats: 3 },
  { beat: 6, freqs: [NOTE.B2, NOTE.Fs3, NOTE.D4], durationBeats: 3 },
  { beat: 9, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3 },

  { beat: 12, freqs: [NOTE.A2, NOTE.E3, NOTE.Cs4], durationBeats: 6 },
  { beat: 18, freqs: [NOTE.G2, NOTE.D3, NOTE.B3], durationBeats: 3 },
  { beat: 21, freqs: [NOTE.A2, NOTE.E3, NOTE.Cs4], durationBeats: 3 },

  { beat: 24, freqs: [NOTE.B2, NOTE.Fs3, NOTE.D4], durationBeats: 3 },
  { beat: 27, freqs: [NOTE.G2, NOTE.D3, NOTE.B3], durationBeats: 3 },
  { beat: 30, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3 },
  { beat: 33, freqs: [NOTE.B2, NOTE.Fs3, NOTE.D4], durationBeats: 3 },

  { beat: 36, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3 },
  { beat: 39, freqs: [NOTE.G2, NOTE.D3, NOTE.B3], durationBeats: 3 },
  { beat: 42, freqs: [NOTE.A2, NOTE.E3, NOTE.G3, NOTE.Cs4], durationBeats: 3 },
  { beat: 45, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 9 },
];

export class QuietAudioEngine {
  private ctx: AudioContext | null = null;
  private hymnMasterGain: GainNode | null = null;
  private hymnFilter: BiquadFilterNode | null = null;
  private isPlayingHymn = false;
  private volume = 0.35;
  private isDucked = false;

  // Scheduler state for seamless looping hymn playback
  private schedulerTimer: number | null = null;
  private currentBeat = 0;
  private nextLoopEpochSec = 0;
  private scheduledMelodyIdx = 0;
  private scheduledChordIdx = 0;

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

  private setupHymnBus(ctx: AudioContext): void {
    if (this.hymnMasterGain && this.hymnFilter) return;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1150;
    lowpass.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    lowpass.connect(gain);
    gain.connect(ctx.destination);

    this.hymnFilter = lowpass;
    this.hymnMasterGain = gain;
  }

  private targetGainValue(): number {
    const duckMultiplier = this.isDucked ? 0.42 : 1.0;
    return Math.max(0.0001, this.volume * 0.28 * duckMultiplier);
  }

  private scheduleMelodyNote(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    durationSec: number,
    velocity = 1
  ): void {
    if (!this.hymnFilter) return;

    // Felt-piano / warm flute-organ blend: fundamental sine + subtle soft triangle
    const fundamental = ctx.createOscillator();
    const warmth = ctx.createOscillator();
    const noteGain = ctx.createGain();

    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, startTime);

    warmth.type = 'triangle';
    warmth.frequency.setValueAtTime(freq, startTime);

    const warmthMix = ctx.createGain();
    warmthMix.gain.setValueAtTime(0.18, startTime);

    const peak = 0.26 * velocity;
    const attack = Math.min(0.14, durationSec * 0.25);
    const releaseTail = 0.85;

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(peak, startTime + attack);
    noteGain.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + durationSec);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + releaseTail);

    fundamental.connect(noteGain);
    warmth.connect(warmthMix);
    warmthMix.connect(noteGain);
    noteGain.connect(this.hymnFilter);

    fundamental.start(startTime);
    warmth.start(startTime);
    fundamental.stop(startTime + durationSec + releaseTail + 0.05);
    warmth.stop(startTime + durationSec + releaseTail + 0.05);
  }

  private scheduleChordPad(
    ctx: AudioContext,
    startTime: number,
    freqs: number[],
    durationSec: number
  ): void {
    if (!this.hymnFilter) return;

    const perVoicePeak = 0.11 / Math.sqrt(freqs.length);
    const attack = 0.65;
    const releaseTail = 1.2;

    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(perVoicePeak, startTime + attack);
      gain.gain.setValueAtTime(perVoicePeak * 0.85, startTime + Math.max(attack + 0.1, durationSec - 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + releaseTail);

      osc.connect(gain);
      gain.connect(this.hymnFilter!);

      osc.start(startTime);
      osc.stop(startTime + durationSec + releaseTail + 0.05);
    });
  }

  private pumpScheduler(): void {
    if (!this.isPlayingHymn || !this.ctx) return;

    const ctx = this.ctx;
    const lookaheadSec = 1.6;
    const horizonTime = ctx.currentTime + lookaheadSec;

    // Schedule upcoming melody notes within lookahead window
    while (true) {
      if (this.scheduledMelodyIdx >= SLANE_MELODY.length) {
        const nextEpoch = this.nextLoopEpochSec + TOTAL_LOOP_BEATS * BEAT_SEC;
        if (nextEpoch <= horizonTime) {
          this.nextLoopEpochSec = nextEpoch;
          this.scheduledMelodyIdx = 0;
          this.scheduledChordIdx = 0;
        } else {
          break;
        }
      }

      const ev = SLANE_MELODY[this.scheduledMelodyIdx];
      const evTime = this.nextLoopEpochSec + ev.beat * BEAT_SEC;
      if (evTime > horizonTime) break;

      if (evTime >= ctx.currentTime - 0.05) {
        this.scheduleMelodyNote(
          ctx,
          Math.max(ctx.currentTime + 0.02, evTime),
          ev.freq,
          ev.durationBeats * BEAT_SEC,
          ev.velocity ?? 1
        );
      }
      this.scheduledMelodyIdx += 1;
    }

    // Schedule upcoming accompaniment chords
    while (this.scheduledChordIdx < SLANE_CHORDS.length) {
      const ch = SLANE_CHORDS[this.scheduledChordIdx];
      const chTime = this.nextLoopEpochSec + ch.beat * BEAT_SEC;
      if (chTime > horizonTime) break;

      if (chTime >= ctx.currentTime - 0.05) {
        this.scheduleChordPad(
          ctx,
          Math.max(ctx.currentTime + 0.02, chTime),
          ch.freqs,
          ch.durationBeats * BEAT_SEC
        );
      }
      this.scheduledChordIdx += 1;
    }

    // Keep approximate beat position for calm resume after Pause
    const elapsedInLoop = (ctx.currentTime - this.nextLoopEpochSec) / BEAT_SEC;
    if (elapsedInLoop >= 0) {
      this.currentBeat = elapsedInLoop % TOTAL_LOOP_BEATS;
    }
  }

  public startHymn(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.setupHymnBus(ctx);
    this.isPlayingHymn = true;

    // Align loop epoch to resume smoothly near where we paused
    this.nextLoopEpochSec = ctx.currentTime - this.currentBeat * BEAT_SEC + 0.12;
    this.scheduledMelodyIdx = SLANE_MELODY.findIndex((e) => e.beat >= this.currentBeat);
    if (this.scheduledMelodyIdx === -1) this.scheduledMelodyIdx = SLANE_MELODY.length;

    this.scheduledChordIdx = SLANE_CHORDS.findIndex((c) => c.beat >= this.currentBeat);
    if (this.scheduledChordIdx === -1) this.scheduledChordIdx = SLANE_CHORDS.length;

    // Immediately cushion the start with a soft current chord if resuming mid-phrase
    const activeChord = [...SLANE_CHORDS]
      .reverse()
      .find((c) => c.beat <= this.currentBeat);
    if (activeChord && this.currentBeat > 0) {
      this.scheduleChordPad(ctx, ctx.currentTime + 0.05, activeChord.freqs, 2.8);
    }

    if (this.hymnMasterGain) {
      const now = ctx.currentTime;
      this.hymnMasterGain.gain.cancelScheduledValues(now);
      this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
      this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 0.7);
    }

    this.pumpScheduler();
    if (this.schedulerTimer === null) {
      this.schedulerTimer = window.setInterval(() => this.pumpScheduler(), 350);
    }
  }

  public setHymnVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.hymnMasterGain || !this.isPlayingHymn) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 0.18);
  }

  public setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.hymnMasterGain || !this.isPlayingHymn) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 0.45);
  }

  public pauseHymn(): void {
    this.isPlayingHymn = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (!this.ctx || !this.hymnMasterGain) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
  }

  public resetHymnPosition(): void {
    this.currentBeat = 0;
  }

  /**
   * Warm harmonic closing chime tuned in D major to resolve out of the hymn.
   */
  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const partials = [
      { freq: NOTE.D4, peak: 0.11, decay: 4.4 },
      { freq: NOTE.A4, peak: 0.045, decay: 3.3 },
      { freq: NOTE.Fs5, peak: 0.022, decay: 2.5 },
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
    this.pauseHymn();
    if (this.hymnFilter) {
      try {
        this.hymnFilter.disconnect();
      } catch {
        // Ignore
      }
      this.hymnFilter = null;
    }
    if (this.hymnMasterGain) {
      try {
        this.hymnMasterGain.disconnect();
      } catch {
        // Ignore
      }
      this.hymnMasterGain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
