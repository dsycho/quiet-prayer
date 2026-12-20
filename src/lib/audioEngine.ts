/**
 * Zero-dependency Web Audio API engine for V1 playback, with optional
 * drop-in support for a real recorded acoustic hymn MP3 (`customHymnSrc`).
 *
 * Acoustic design:
 * - Synthesized 4.2-second stereo chapel ConvolverNode reverb (warm wooden-room decay)
 * - Lush, gently detuned warm pad chords with slow 2.4s swells and overlapping 3.2s tails
 * - Soft, deeply reverbed felt-piano/harp whispers tracing "Be Thou My Vision" (Slane)
 * - Smooth volume ducking while the spoken guide is active
 * - Warm D-major singing-bowl closing chime through the same chapel reverb
 */

interface MelodyEvent {
  beat: number;
  freq: number;
  durationBeats: number;
  velocity?: number;
}

interface ChordEvent {
  beat: number;
  bassFreq: number;
  freqs: number[];
  durationBeats: number;
}

// Warm D Major frequencies (Hz) — shifted into a rich, mellow mid-low register
const NOTE = {
  D2: 73.42,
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
} as const;

// Traditional Irish hymn tune "Slane" ("Be Thou My Vision", public domain)
// Slow, meditative 3/4 meter with generous breathing space between phrases
const TOTAL_LOOP_BEATS = 60;
const BEAT_SEC = 1.25; // ~48 BPM — deeply unhurried ambient worship pad pace

// Gentle, lyrical melody whispers floating inside the chapel pad
const SLANE_MELODY: MelodyEvent[] = [
  // Phrase 1
  { beat: 0, freq: NOTE.D4, durationBeats: 1.5, velocity: 0.75 },
  { beat: 1.5, freq: NOTE.E4, durationBeats: 1.5, velocity: 0.7 },
  { beat: 3, freq: NOTE.B3, durationBeats: 1.5, velocity: 0.72 },
  { beat: 4.5, freq: NOTE.A3, durationBeats: 1.5, velocity: 0.68 },
  { beat: 6, freq: NOTE.D4, durationBeats: 2, velocity: 0.75 },
  { beat: 8, freq: NOTE.E4, durationBeats: 1, velocity: 0.72 },
  { beat: 9, freq: NOTE.Fs4, durationBeats: 3, velocity: 0.8 },

  // Phrase 2
  { beat: 13, freq: NOTE.E4, durationBeats: 2, velocity: 0.72 },
  { beat: 15, freq: NOTE.E4, durationBeats: 1, velocity: 0.68 },
  { beat: 16, freq: NOTE.Fs4, durationBeats: 1.5, velocity: 0.74 },
  { beat: 17.5, freq: NOTE.A4, durationBeats: 1.5, velocity: 0.76 },
  { beat: 19, freq: NOTE.B4, durationBeats: 1.5, velocity: 0.74 },
  { beat: 20.5, freq: NOTE.A4, durationBeats: 1.5, velocity: 0.72 },
  { beat: 22, freq: NOTE.Fs4, durationBeats: 1, velocity: 0.68 },
  { beat: 23, freq: NOTE.A4, durationBeats: 3, velocity: 0.78 },

  // Phrase 3
  { beat: 27, freq: NOTE.B4, durationBeats: 1.5, velocity: 0.76 },
  { beat: 28.5, freq: NOTE.Cs5, durationBeats: 1.5, velocity: 0.72 },
  { beat: 30, freq: NOTE.B4, durationBeats: 1.5, velocity: 0.74 },
  { beat: 31.5, freq: NOTE.A4, durationBeats: 1.5, velocity: 0.72 },
  { beat: 33, freq: NOTE.Fs4, durationBeats: 2, velocity: 0.74 },
  { beat: 35, freq: NOTE.D4, durationBeats: 2, velocity: 0.72 },
  { beat: 37, freq: NOTE.E4, durationBeats: 1, velocity: 0.68 },
  { beat: 38, freq: NOTE.D4, durationBeats: 3, velocity: 0.74 },

  // Phrase 4
  { beat: 42, freq: NOTE.A3, durationBeats: 1.5, velocity: 0.68 },
  { beat: 43.5, freq: NOTE.D4, durationBeats: 1.5, velocity: 0.74 },
  { beat: 45, freq: NOTE.Fs4, durationBeats: 1.5, velocity: 0.78 },
  { beat: 46.5, freq: NOTE.A4, durationBeats: 1.5, velocity: 0.76 },
  { beat: 48, freq: NOTE.Fs4, durationBeats: 1.5, velocity: 0.72 },
  { beat: 49.5, freq: NOTE.E4, durationBeats: 1.5, velocity: 0.7 },
  { beat: 51, freq: NOTE.D4, durationBeats: 4.5, velocity: 0.78 },
];

// Lush, warm open voicings with deep bass foundation
const SLANE_CHORDS: ChordEvent[] = [
  { beat: 0, bassFreq: NOTE.D2, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3.5 },
  { beat: 3, bassFreq: NOTE.G2, freqs: [NOTE.D3, NOTE.G3, NOTE.B3], durationBeats: 3.5 },
  { beat: 6, bassFreq: NOTE.B2, freqs: [NOTE.Fs3, NOTE.B3, NOTE.D4], durationBeats: 3.5 },
  { beat: 9, bassFreq: NOTE.D2, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 4.5 },

  { beat: 13, bassFreq: NOTE.A2, freqs: [NOTE.E3, NOTE.A3, NOTE.Cs4], durationBeats: 6.5 },
  { beat: 19, bassFreq: NOTE.G2, freqs: [NOTE.D3, NOTE.G3, NOTE.B3], durationBeats: 4.5 },
  { beat: 23, bassFreq: NOTE.A2, freqs: [NOTE.E3, NOTE.A3, NOTE.Cs4], durationBeats: 4.5 },

  { beat: 27, bassFreq: NOTE.B2, freqs: [NOTE.Fs3, NOTE.B3, NOTE.D4], durationBeats: 3.5 },
  { beat: 30, bassFreq: NOTE.G2, freqs: [NOTE.D3, NOTE.G3, NOTE.B3], durationBeats: 3.5 },
  { beat: 33, bassFreq: NOTE.D2, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 5.5 },
  { beat: 38, bassFreq: NOTE.B2, freqs: [NOTE.Fs3, NOTE.B3, NOTE.D4], durationBeats: 4.5 },

  { beat: 42, bassFreq: NOTE.D2, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 3.5 },
  { beat: 45, bassFreq: NOTE.G2, freqs: [NOTE.D3, NOTE.G3, NOTE.B3], durationBeats: 3.5 },
  { beat: 48, bassFreq: NOTE.A2, freqs: [NOTE.E3, NOTE.G3, NOTE.Cs4], durationBeats: 3.5 },
  { beat: 51, bassFreq: NOTE.D2, freqs: [NOTE.D3, NOTE.A3, NOTE.Fs4], durationBeats: 9.5 },
];

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: {
    type: 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
  };
}

/**
 * Generates an in-memory 1-second silent 8-bit PCM WAV Blob URL (zero external files).
 * Playing a silent looping <audio playsinline> element during Web Audio playback
 * switches iOS Safari from the "ambient" category (muted by the hardware ringer switch)
 * to the "playback" category so the hymn pad and chime remain audible in silent mode.
 */
function createSilentWavBlobUrl(): string | null {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined') return null;
  const sampleRate = 8000;
  const dataSize = sampleRate; // 1 second of 8-bit mono PCM
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // Byte rate
  view.setUint16(32, 1, true); // Block align
  view.setUint16(34, 8, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  // 128 is digital zero (silence) in unsigned 8-bit PCM
  new Uint8Array(buffer, 44).fill(128);

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

export class QuietAudioEngine {
  private ctx: AudioContext | null = null;
  private hymnMasterGain: GainNode | null = null;
  private padBus: GainNode | null = null;
  private melodyBus: GainNode | null = null;
  private reverbInput: GainNode | null = null;
  private iosSilentAudio: HTMLAudioElement | null = null;
  private iosSilentBlobUrl: string | null = null;
  private chimeSilenceTimer: number | null = null;
  private isPlayingHymn = false;
  private volume = 0.35;
  private isDucked = false;

  // Scheduler state for seamless looping ambient hymn
  private schedulerTimer: number | null = null;
  private currentBeat = 0;
  private nextLoopEpochSec = 0;
  private scheduledMelodyIdx = 0;
  private scheduledChordIdx = 0;

  // The chime's own echo, so fading the hymn never cuts a bell's ring short
  private reverbImpulse: AudioBuffer | null = null;
  private chimeReverbInput: GainNode | null = null;
  // Chimes ringing or scheduled to ring, on the audio clock: when each starts and is over
  private chimes = new Map<number, { startAt: number; endAt: number }>();
  private chimeSeq = 0;
  // When the last hymn note already scheduled stops sounding (sleep waits for it, so
  // notes frozen by a suspend can't replay on the next Play)
  private hymnNotesEndAt = 0;

  // Sleep: the audio clock is suspended a moment after everything has faded out
  private sleepTimer: number | null = null;
  private sleeping = false;

  // Recovery after a phone call, Siri or an alarm interrupts the audio (iOS 'interrupted')
  private recoveryTimer: number | null = null;
  private onInterrupted?: () => void;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private enablePlaybackAudioSession(): void {
    if (typeof window === 'undefined') return;

    if (this.chimeSilenceTimer !== null) {
      window.clearTimeout(this.chimeSilenceTimer);
      this.chimeSilenceTimer = null;
    }

    // 1. Modern iOS 17+ Safari AudioSession API — when available, no silent <audio> workaround needed
    try {
      const nav = navigator as NavigatorWithAudioSession;
      if (nav.audioSession) {
        if (nav.audioSession.type !== 'playback') {
          nav.audioSession.type = 'playback';
        }
        return;
      }
    } catch {
      // Fall through to silent <audio> fallback if audioSession throws
    }

    // 2. Fallback only when navigator.audioSession is missing:
    // silent looping <audio playsinline> element to switch older iOS Safari into playback mode
    if (!this.iosSilentAudio && typeof Audio !== 'undefined') {
      const blobUrl = createSilentWavBlobUrl();
      if (blobUrl) {
        this.iosSilentBlobUrl = blobUrl;
        const el = new Audio(blobUrl);
        el.loop = true;
        el.preload = 'auto';
        el.setAttribute('playsinline', '');
        el.setAttribute('x-webkit-airplay', 'deny');
        this.iosSilentAudio = el;
      }
    }

    if (this.iosSilentAudio && this.iosSilentAudio.paused) {
      void this.iosSilentAudio.play().catch(() => {
        // Ignore if autoplay blocked outside direct user gesture
      });
    }
  }

  private pausePlaybackAudioSession(): void {
    if (this.chimeSilenceTimer !== null) {
      window.clearTimeout(this.chimeSilenceTimer);
      this.chimeSilenceTimer = null;
    }
    if (this.iosSilentAudio && !this.iosSilentAudio.paused) {
      try {
        this.iosSilentAudio.pause();
      } catch {
        // Ignore
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.ctx.addEventListener('statechange', this.handleStateChange);
    }
    this.clearSleepTimer();
    // Not only 'suspended': iOS uses 'interrupted' after a call or Siri. While a sleep is
    // in flight the state can still read 'running', so wake it then too.
    if (this.ctx.state !== 'running' || this.sleeping) {
      this.sleeping = false;
      void this.ctx.resume().catch(() => {
        // Recovery below decides what to do if it will not restart
      });
      this.watchForRecovery();
    }
    return this.ctx;
  }

  /** True while something should be audible: the hymn session, or a chime still ringing. */
  private wantsSound(): boolean {
    if (this.isPlayingHymn) return true;
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    for (const [id, chime] of this.chimes) {
      if (chime.endAt <= now) this.chimes.delete(id);
    }
    return this.chimes.size > 0;
  }

  /** True while a chime has just started ringing (its first 3 seconds). */
  public isChimeSounding(): boolean {
    if (!this.ctx) return false;
    const now = this.ctx.currentTime;
    for (const chime of this.chimes.values()) {
      if (now >= chime.startAt - 0.05 && now < chime.startAt + 3) return true;
    }
    return false;
  }

  /**
   * The audio clock in seconds while sound is running, else null. The player's timer follows
   * it, so the screen, the bells and the hymn share one clock (it stops during a phone call).
   */
  public getClockTime(): number | null {
    return this.ctx && this.ctx.state === 'running' && !this.sleeping ? this.ctx.currentTime : null;
  }

  /** True once a Web Audio context exists (even if momentarily interrupted or suspended). */
  public hasAudioContext(): boolean {
    return this.ctx !== null;
  }

  private noteHymnStop(stopAt: number): void {
    if (stopAt > this.hymnNotesEndAt) this.hymnNotesEndAt = stopAt;
  }

  private handleStateChange = () => {
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      this.clearRecoveryTimer();
      // Back from an interruption with nothing to play: let it sleep again
      if (!this.isPlayingHymn && !this.wantsSound()) this.scheduleSleep();
      return;
    }
    if (this.sleeping || this.ctx.state === 'closed' || !this.wantsSound()) return;
    void this.ctx.resume().catch(() => {});
    this.watchForRecovery();
  };

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
    if (!this.ctx || this.sleeping || this.ctx.state === 'running' || !this.wantsSound()) return;
    void this.ctx.resume().catch(() => {});
    this.watchForRecovery();
  };

  /** If the audio still is not running shortly after asking it to, tell the player. */
  private watchForRecovery(): void {
    if (this.recoveryTimer !== null || typeof window === 'undefined') return;
    this.recoveryTimer = window.setTimeout(() => {
      this.recoveryTimer = null;
      if (!this.ctx || this.sleeping || this.ctx.state === 'running') return;
      if (this.isPlayingHymn) this.onInterrupted?.();
    }, 1500);
  }

  private clearRecoveryTimer(): void {
    if (this.recoveryTimer !== null) {
      window.clearTimeout(this.recoveryTimer);
      this.recoveryTimer = null;
    }
  }

  /** Called when sound was interrupted and could not restart on its own; a tap can restart it. */
  public setInterruptionListener(listener?: () => void): void {
    this.onInterrupted = listener;
  }

  private clearSleepTimer(): void {
    if (this.sleepTimer !== null) {
      window.clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
  }

  /** Suspends the audio clock about a second after the hymn and any chime have faded out. */
  private scheduleSleep(): void {
    if (typeof window === 'undefined') return;
    this.clearSleepTimer();
    const check = () => {
      this.sleepTimer = null;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      if (this.isPlayingHymn) return;
      let busyUntil = this.hymnNotesEndAt;
      if (this.wantsSound()) {
        for (const chime of this.chimes.values()) busyUntil = Math.max(busyUntil, chime.endAt);
      }
      if (busyUntil > ctx.currentTime) {
        this.sleepTimer = window.setTimeout(check, Math.max(250, (busyUntil - ctx.currentTime) * 1000 + 250));
        return;
      }
      this.sleeping = true;
      void ctx.suspend().catch(() => {
        this.sleeping = false;
      });
    };
    this.sleepTimer = window.setTimeout(check, 1000);
  }

  /**
   * Generates a lush 4.2-second stereo sanctuary reverb impulse response
   * with progressive warmth (gentle low-pass smoothing along the tail).
   */
  private createChapelReverbImpulse(ctx: AudioContext): AudioBuffer {
    const durationSec = 4.2;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Smooth early bloom + long exponential warm tail
        const env = Math.pow(1 - t, 2.7) * Math.min(1, i / (sampleRate * 0.04));
        const white = Math.random() * 2 - 1;
        // One-pole lowpass so the reverb tail stays silky and warm
        lp = lp * 0.78 + white * 0.22;
        data[i] = lp * env;
      }
    }

    return impulse;
  }

  private getReverbImpulse(ctx: AudioContext): AudioBuffer {
    if (!this.reverbImpulse) this.reverbImpulse = this.createChapelReverbImpulse(ctx);
    return this.reverbImpulse;
  }

  /** The chime's echo runs straight to the speakers, at the level it had under the default hymn volume. */
  private setupChimeBus(ctx: AudioContext): void {
    if (this.chimeReverbInput) return;
    const convolver = ctx.createConvolver();
    convolver.buffer = this.getReverbImpulse(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const wet = ctx.createGain();
    wet.gain.setValueAtTime(0.1, ctx.currentTime);
    const input = ctx.createGain();
    input.connect(convolver);
    convolver.connect(filter);
    filter.connect(wet);
    wet.connect(ctx.destination);
    this.chimeReverbInput = input;
  }

  private setupHymnBus(ctx: AudioContext): void {
    if (this.hymnMasterGain && this.padBus && this.melodyBus && this.reverbInput) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Warm stereo chapel reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = this.getReverbImpulse(ctx);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 1400;

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.78, ctx.currentTime);

    const reverbIn = ctx.createGain();
    reverbIn.gain.setValueAtTime(1.0, ctx.currentTime);
    reverbIn.connect(convolver);
    convolver.connect(reverbFilter);
    reverbFilter.connect(wetGain);
    wetGain.connect(masterGain);

    // Warm low-passed pad bus (mostly wet for seamless sanctuary bloom)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 540;
    padFilter.Q.value = 0.5;

    const padDry = ctx.createGain();
    padDry.gain.setValueAtTime(0.32, ctx.currentTime);

    const padBus = ctx.createGain();
    padBus.connect(padFilter);
    padFilter.connect(padDry);
    padDry.connect(masterGain);
    padFilter.connect(reverbIn);

    // Soft felt-piano/harp whisper melody bus (very gentle & spacious)
    const melodyFilter = ctx.createBiquadFilter();
    melodyFilter.type = 'lowpass';
    melodyFilter.frequency.value = 740;
    melodyFilter.Q.value = 0.5;

    const melodyDry = ctx.createGain();
    melodyDry.gain.setValueAtTime(0.22, ctx.currentTime);

    const melodyBus = ctx.createGain();
    melodyBus.connect(melodyFilter);
    melodyFilter.connect(melodyDry);
    melodyDry.connect(masterGain);
    melodyFilter.connect(reverbIn);

    this.hymnMasterGain = masterGain;
    this.padBus = padBus;
    this.melodyBus = melodyBus;
    this.reverbInput = reverbIn;
  }

  private targetGainValue(): number {
    const duckMultiplier = this.isDucked ? 0.42 : 1.0;
    return Math.max(0.0001, this.volume * 0.38 * duckMultiplier);
  }

  /**
   * Soft, dreamy felt-piano / muted-harp note floating inside the reverb.
   * Zero sharp percussive attack so it never feels like a dry MIDI note.
   */
  private scheduleSoftMelodyWhisper(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    durationSec: number,
    velocity = 0.75
  ): void {
    if (!this.melodyBus || this.volume <= 0) return;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const noteGain = ctx.createGain();

    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(freq, startTime);

    // Tiny +/- 2 cent warmth shimmer
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(freq * 1.0012, startTime);

    const peak = 0.14 * velocity;
    const attack = Math.min(0.32, durationSec * 0.3);
    const releaseTail = 2.2;

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(peak, startTime + attack);
    noteGain.gain.exponentialRampToValueAtTime(peak * 0.35, startTime + durationSec);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + releaseTail);

    oscA.connect(noteGain);
    oscB.connect(noteGain);
    noteGain.connect(this.melodyBus);

    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + durationSec + releaseTail + 0.1);
    oscB.stop(startTime + durationSec + releaseTail + 0.1);
    this.noteHymnStop(startTime + durationSec + releaseTail + 0.1);
  }

  /**
   * Lush, slow-swelling chorus pad chord with deep warm bass root.
   * Overlapping 2.2s attacks and 3.0s tails create continuous ambient smoothness.
   */
  private scheduleLushPad(
    ctx: AudioContext,
    startTime: number,
    chord: ChordEvent,
    durationSec: number
  ): void {
    if (!this.padBus || this.volume <= 0) return;

    const attack = 2.2;
    const releaseTail = 3.0;
    const totalDur = durationSec + releaseTail;

    // Deep warm bass root
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord.bassFreq, startTime);

    bassGain.gain.setValueAtTime(0.0001, startTime);
    bassGain.gain.linearRampToValueAtTime(0.11, startTime + attack);
    bassGain.gain.setValueAtTime(0.095, startTime + Math.max(attack + 0.2, durationSec));
    bassGain.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur);

    bassOsc.connect(bassGain);
    bassGain.connect(this.padBus);
    bassOsc.start(startTime);
    bassOsc.stop(startTime + totalDur + 0.1);
    this.noteHymnStop(startTime + totalDur + 0.1);

    // Rich detuned string/organ voices per chord tone
    const perVoicePeak = 0.065 / Math.sqrt(chord.freqs.length);
    chord.freqs.forEach((freq) => {
      const detunes = [-4, 4]; // Gentle analog chorus warmth (cents)
      detunes.forEach((cents) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        osc.detune.setValueAtTime(cents, startTime);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(perVoicePeak, startTime + attack);
        gain.gain.setValueAtTime(
          perVoicePeak * 0.88,
          startTime + Math.max(attack + 0.2, durationSec)
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + totalDur);

        osc.connect(gain);
        gain.connect(this.padBus!);

        osc.start(startTime);
        osc.stop(startTime + totalDur + 0.1);
      });
    });
  }

  private pumpScheduler(): void {
    if (!this.isPlayingHymn || !this.ctx) return;

    const ctx = this.ctx;
    const lookaheadSec = 2.0;
    const horizonTime = ctx.currentTime + lookaheadSec;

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
        this.scheduleSoftMelodyWhisper(
          ctx,
          Math.max(ctx.currentTime + 0.05, evTime),
          ev.freq,
          ev.durationBeats * BEAT_SEC,
          ev.velocity ?? 0.75
        );
      }
      this.scheduledMelodyIdx += 1;
    }

    while (this.scheduledChordIdx < SLANE_CHORDS.length) {
      const ch = SLANE_CHORDS[this.scheduledChordIdx];
      const chTime = this.nextLoopEpochSec + ch.beat * BEAT_SEC;
      if (chTime > horizonTime) break;

      if (chTime >= ctx.currentTime - 0.05) {
        this.scheduleLushPad(
          ctx,
          Math.max(ctx.currentTime + 0.02, chTime),
          ch,
          ch.durationBeats * BEAT_SEC
        );
      }
      this.scheduledChordIdx += 1;
    }

    const elapsedInLoop = (ctx.currentTime - this.nextLoopEpochSec) / BEAT_SEC;
    if (elapsedInLoop >= 0) {
      this.currentBeat = elapsedInLoop % TOTAL_LOOP_BEATS;
    }
  }

  public startHymn(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.enablePlaybackAudioSession();
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.setupHymnBus(ctx);
    this.isPlayingHymn = true;

    this.nextLoopEpochSec = ctx.currentTime - this.currentBeat * BEAT_SEC + 0.12;
    this.scheduledMelodyIdx = SLANE_MELODY.findIndex((e) => e.beat >= this.currentBeat);
    if (this.scheduledMelodyIdx === -1) this.scheduledMelodyIdx = SLANE_MELODY.length;

    this.scheduledChordIdx = SLANE_CHORDS.findIndex((c) => c.beat >= this.currentBeat);
    if (this.scheduledChordIdx === -1) this.scheduledChordIdx = SLANE_CHORDS.length;

    // Cushion entry with a warm pad swell immediately
    const activeChord =
      [...SLANE_CHORDS].reverse().find((c) => c.beat <= this.currentBeat) ?? SLANE_CHORDS[0];
    if (activeChord && this.currentBeat > 0) {
      this.scheduleLushPad(ctx, ctx.currentTime + 0.02, activeChord, 3.8);
    }

    if (this.hymnMasterGain) {
      const now = ctx.currentTime;
      this.hymnMasterGain.gain.cancelScheduledValues(now);
      this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
      this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 1.1);
    }

    this.pumpScheduler();
    if (this.schedulerTimer === null) {
      this.schedulerTimer = window.setInterval(() => this.pumpScheduler(), 400);
    }
  }

  public setHymnVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.hymnMasterGain || !this.isPlayingHymn) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 0.22);
  }

  public setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    if (!this.ctx || !this.hymnMasterGain || !this.isPlayingHymn) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(this.targetGainValue(), now + 0.6);
  }

  public pauseHymn(): void {
    this.isPlayingHymn = false;
    this.pausePlaybackAudioSession();
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (!this.ctx || !this.hymnMasterGain) return;

    const now = this.ctx.currentTime;
    this.hymnMasterGain.gain.cancelScheduledValues(now);
    this.hymnMasterGain.gain.setValueAtTime(this.hymnMasterGain.gain.value, now);
    this.hymnMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.65);
    this.clearRecoveryTimer();
    this.scheduleSleep();
  }

  public resetHymnPosition(): void {
    this.currentBeat = 0;
  }

  /**
   * Warm D-major singing-bowl chime with its own soft chapel echo.
   * When `soft` is true (midpoint chime during long silences), plays a gentler,
   * quieter single-harmonic call back without startling.
   */
  public playChime(soft = false): void {
    this.scheduleChime(0, soft);
  }

  /**
   * Schedules a chime on the audio clock `delaySec` from now, so it rings on time even
   * when the phone slows the page down. Returns a cancel function (true if it was
   * stopped before sounding), or null if audio is unavailable.
   */
  public scheduleChime(delaySec: number, soft = false): (() => boolean) | null {
    this.enablePlaybackAudioSession();
    const ctx = this.ensureContext();
    if (!ctx) return null;
    this.setupChimeBus(ctx);

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const scale = soft ? 0.45 : 1;
    const partials = soft
      ? [
          { freq: NOTE.D4, peak: 0.095 * scale, decay: 3.4 },
          { freq: NOTE.A4, peak: 0.025 * scale, decay: 2.6 },
        ]
      : [
          { freq: NOTE.D4, peak: 0.095, decay: 4.8 },
          { freq: NOTE.A4, peak: 0.036, decay: 3.6 },
          { freq: NOTE.Fs4, peak: 0.025, decay: 3.2 },
        ];

    const oscillators: OscillatorNode[] = [];
    let longestDecay = 0;
    partials.forEach(({ freq, peak, decay }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(peak, startAt + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      if (this.chimeReverbInput) {
        gain.connect(this.chimeReverbInput);
      }

      osc.start(startAt);
      osc.stop(startAt + decay + 0.15);
      oscillators.push(osc);
      longestDecay = Math.max(longestDecay, decay);
    });

    // Sound is over once the bowl and its echo (about 4 s) have faded
    const id = ++this.chimeSeq;
    this.chimes.set(id, { startAt, endAt: startAt + longestDecay + 4.2 });

    // If the hymn isn't running, pause the fallback silent <audio> loop once the chime decays
    if (!this.isPlayingHymn && this.iosSilentAudio) {
      const waitMs = Math.max(0, delaySec) * 1000 + (soft ? 3800 : 5200);
      this.chimeSilenceTimer = window.setTimeout(() => {
        this.chimeSilenceTimer = null;
        if (!this.isPlayingHymn) {
          this.pausePlaybackAudioSession();
        }
      }, waitMs);
    }
    if (!this.isPlayingHymn) this.scheduleSleep();

    let cancelled = false;
    return () => {
      if (cancelled) return true;
      if (!this.ctx || this.ctx !== ctx || ctx.currentTime >= startAt - 0.03) return false;
      cancelled = true;
      oscillators.forEach((osc) => {
        // Disconnecting silences it everywhere; a second stop() throws on older Safari
        try {
          osc.disconnect();
        } catch {
          // Already disconnected
        }
        try {
          osc.stop();
        } catch {
          // Already stopped
        }
      });
      this.chimes.delete(id);
      return true;
    };
  }

  public dispose(): void {
    this.pauseHymn();
    this.clearSleepTimer();
    this.clearRecoveryTimer();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    if (this.iosSilentAudio) {
      this.iosSilentAudio.src = '';
      this.iosSilentAudio = null;
    }
    if (this.iosSilentBlobUrl && typeof URL !== 'undefined') {
      URL.revokeObjectURL(this.iosSilentBlobUrl);
      this.iosSilentBlobUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.hymnMasterGain = null;
    this.padBus = null;
    this.melodyBus = null;
    this.reverbInput = null;
    this.chimeReverbInput = null;
    this.reverbImpulse = null;
    this.chimes.clear();
    this.hymnNotesEndAt = 0;
  }
}
