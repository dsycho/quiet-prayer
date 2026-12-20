/**
 * Gentle spoken Voice Guide using the browser Web Speech API,
 * with drop-in support for recorded studio MP3 clips (`audioSrc`) later.
 *
 * Smoothness improvements for browser TTS:
 * - Strongly prefers neural / online natural voices over legacy robotic voices
 * - Speaks sentence-by-sentence with gentle 420ms breathing pauses; very long sentences are
 *   spoken in clauses (the words are unchanged), because some voices stop after ~15 seconds
 * - A safety timer per piece, so a voice that never reports finishing can't stall the session
 * - Uses natural rate (0.91) to avoid metallic time-stretch distortion
 */
export interface VoiceCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

export interface VoiceOption {
  name: string;
  label: string;
}

function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  if (!lang.startsWith('en')) return -100;

  let score = 0;

  // Highest quality: modern neural / natural cloud or enhanced OS voices
  if (name.includes('natural') || name.includes('neural')) score += 60;
  if (name.includes('online')) score += 25;
  if (name.includes('enhanced') || name.includes('premium')) score += 45;

  // Particularly warm, gentle voices across Edge, Chrome, macOS, and iOS
  if (/\b(ava|emma|aria|jenny|sonia|libby|serena|moira|samantha|karen)\b/.test(name)) {
    score += 35;
  }
  if (name.includes('google uk english female')) score += 48;
  if (name.includes('google us english')) score += 40;
  if (name.includes('google')) score += 20;

  // Deprioritize harsh legacy desktop voices when smoother voices exist
  if (/\b(david|mark|george|richard|espeak)\b/.test(name)) score -= 35;
  if (/\bzira\b/.test(name)) score -= 20;

  if (lang === 'en-us' || lang === 'en-gb') score += 5;
  return score;
}

function cleanVoiceLabel(name: string): string {
  return name
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s+-\s+English.*$/i, '')
    .replace(/\s+\(United States\)$/i, '')
    .replace(/\s+Online\s+\(Natural\)/i, ' (Natural)')
    .trim();
}

/** One piece of speech and the pause after it. */
export interface SpokenPhrase {
  text: string;
  pauseAfterMs: number;
}

/** Pieces longer than this many words are spoken in clauses (about 10 s at the guide's pace). */
const MAX_PHRASE_WORDS = 22;
const SENTENCE_PAUSE_MS = 420;
const CLAUSE_PAUSE_MS = 180;

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Splits a long sentence at ; : and , into clauses, then packs neighbouring clauses back
 * together up to MAX_PHRASE_WORDS. Only the pauses move: every word is kept, in order.
 */
function splitLongSentence(sentence: string): string[] {
  if (wordCount(sentence) <= MAX_PHRASE_WORDS) return [sentence];
  const clauses = sentence
    .replace(/([;:,])\s+/g, '$1\u0000')
    .split('\u0000')
    .map((c) => c.trim())
    .filter(Boolean);
  const pieces: string[] = [];
  let current = '';
  for (const clause of clauses) {
    const joined = current ? `${current} ${clause}` : clause;
    if (current && wordCount(joined) > MAX_PHRASE_WORDS) {
      pieces.push(current);
      current = clause;
    } else {
      current = joined;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

/**
 * Sentences end at . ! or ? (also when a closing quote follows, as in “…weakness.”).
 * No lookbehind, so older Safari versions can parse it.
 */
export function splitIntoGentlePhrases(text: string): SpokenPhrase[] {
  const sentences = text
    .replace(/([.!?]["”’')\]]*)\s+/g, '$1\u0000')
    .split('\u0000')
    .map((s) => s.trim())
    .filter(Boolean);
  const phrases: SpokenPhrase[] = [];
  for (const sentence of sentences.length > 0 ? sentences : [text.trim()]) {
    const pieces = splitLongSentence(sentence);
    pieces.forEach((piece, i) => {
      phrases.push({
        text: piece,
        pauseAfterMs: i < pieces.length - 1 ? CLAUSE_PAUSE_MS : SENTENCE_PAUSE_MS,
      });
    });
  }
  return phrases;
}

/** Generous time a piece may take (about half the guide's pace, plus 4 s) before moving on. */
function safetyTimeoutMs(text: string): number {
  return (wordCount(text) / 1.1) * 1000 + 4000;
}

interface SpeechRun {
  phrases: SpokenPhrase[];
  idx: number;
  callbacks?: VoiceCallbacks;
}

export class QuietVoiceGuide {
  // Single persistent <audio playsinline> element reused across cues so iOS Safari
  // keeps autoplay unlocked after the initial Play/Reset tap gesture.
  private audioEl: HTMLAudioElement | null = null;
  private audioPaused = false;
  private audioCallbacks?: VoiceCallbacks;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private customVoiceName: string | null = null;
  private enabled = true;
  private isSpeakingNow = false;
  private pauseTimer: number | null = null;
  private safetyTimer: number | null = null;
  private runToken = 0;
  /** The spoken text in progress: its sentences and the one being spoken (or about to be). */
  private currentRun: SpeechRun | null = null;
  /** Where to pick up after pause(): the start of the sentence that was interrupted. */
  private resumePoint: SpeechRun | null = null;
  // When the phone itself cut speech off (a call, Siri), so a pause soon after can resume it
  private cutOffAt: number | null = null;
  private onVoicesUpdated?: (options: VoiceOption[], activeName: string) => void;

  constructor(
    enabled = true,
    onVoicesUpdated?: (options: VoiceOption[], activeName: string) => void
  ) {
    this.enabled = enabled;
    this.onVoicesUpdated = onVoicesUpdated;
    if (this.isSpeechSupported()) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', this.handleVoicesChanged);
    }
  }

  private handleVoicesChanged = () => {
    this.refreshVoices();
  };

  public isSpeechSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  private getRankedEnglishVoices(): SpeechSynthesisVoice[] {
    if (!this.isSpeechSupported()) return [];
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return [];

    return voices
      .filter((v) => v.lang.toLowerCase().startsWith('en'))
      .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  }

  public refreshVoices(): void {
    const ranked = this.getRankedEnglishVoices();
    if (ranked.length === 0) return;

    if (this.customVoiceName) {
      const custom = ranked.find((v) => v.name === this.customVoiceName);
      this.preferredVoice = custom ?? ranked[0];
    } else {
      this.preferredVoice = ranked[0];
    }

    const topOptions: VoiceOption[] = ranked.slice(0, 8).map((v) => ({
      name: v.name,
      label: cleanVoiceLabel(v.name),
    }));
    this.onVoicesUpdated?.(topOptions, this.preferredVoice?.name ?? '');
  }

  public setOnVoicesUpdated(
    callback?: (options: VoiceOption[], activeName: string) => void
  ): void {
    this.onVoicesUpdated = callback;
    if (callback) {
      this.refreshVoices();
    }
  }

  public setVoiceByName(name: string): void {
    this.customVoiceName = name;
    this.refreshVoices();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  private getOrCreateAudioEl(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.volume = 0.95;
      this.audioEl = el;
    }
    return this.audioEl;
  }

  /**
   * Unlocks the reusable <audio> element synchronously inside a user tap gesture
   * so later cues triggered by the session timer can play without iOS blocking them.
   */
  public unlockAudioInGesture(): void {
    const el = this.getOrCreateAudioEl();
    if (!el || (!el.paused && el.currentSrc)) return;
    try {
      // Tiny silent 8-bit PCM WAV data URI (46 bytes) to unlock iOS media playback
      if (!el.currentSrc) {
        el.src =
          'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      }
      const p = el.play();
      if (p) {
        void p
          .then(() => {
            if (!this.isSpeakingNow && el.src.startsWith('data:')) {
              el.pause();
            }
          })
          .catch(() => {
            // Ignore if already superseded by real clip playback
          });
      }
    } catch {
      // Ignore browser quirks
    }
  }

  public speak(
    text: string,
    audioSrc: string | null,
    callbacks?: VoiceCallbacks
  ): void {
    if (!this.enabled) return;
    this.stop();
    const token = ++this.runToken;

    const fallbackToSpeech = () => {
      if (this.runToken !== token || !this.enabled) return;
      if (!this.isSpeechSupported()) {
        callbacks?.onEnd?.();
        return;
      }
      if (!this.preferredVoice) {
        this.refreshVoices();
      }
      this.speakPhrases(splitIntoGentlePhrases(text), 0, callbacks, token);
    };

    // Recorded studio / neural MP3 clip path (reuses one unlocked element for iOS reliability)
    if (audioSrc) {
      const audio = this.getOrCreateAudioEl();
      if (!audio) {
        fallbackToSpeech();
        return;
      }
      this.audioPaused = false;
      this.audioCallbacks = callbacks;
      audio.onplay = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = true;
        callbacks?.onStart?.();
      };
      audio.onended = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        this.audioPaused = false;
        this.audioCallbacks = undefined;
        callbacks?.onEnd?.();
      };
      audio.onerror = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        this.audioPaused = false;
        this.audioCallbacks = undefined;
        fallbackToSpeech();
      };
      audio.src = audioSrc;
      audio.currentTime = 0;
      void audio.play().catch(() => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        this.audioPaused = false;
        this.audioCallbacks = undefined;
        fallbackToSpeech();
      });
      return;
    }

    if (!this.isSpeechSupported()) return;
    if (!this.preferredVoice) {
      this.refreshVoices();
    }

    this.speakPhrases(splitIntoGentlePhrases(text), 0, callbacks, token);
  }

  /** Speaks the pieces one at a time from `startIdx`, with a short breath between them. */
  private speakPhrases(
    phrases: SpokenPhrase[],
    startIdx: number,
    callbacks: VoiceCallbacks | undefined,
    token: number
  ): void {
    const endRun = () => {
      this.clearSafetyTimer();
      this.currentRun = null;
      this.isSpeakingNow = false;
      callbacks?.onEnd?.();
    };

    const speakPhraseAt = (idx: number) => {
      if (this.runToken !== token || !this.enabled) return;
      if (idx >= phrases.length) {
        endRun();
        return;
      }
      this.currentRun = { phrases, idx, callbacks };
      const phrase = phrases[idx];

      const utterance = new SpeechSynthesisUtterance(phrase.text);
      if (this.preferredVoice) {
        utterance.voice = this.preferredVoice;
      }
      utterance.lang = this.preferredVoice?.lang ?? 'en-US';
      utterance.rate = 0.91; // Gentle pace without robotic time-stretch distortion
      utterance.pitch = 0.98;
      utterance.volume = 0.9;

      // Each piece finishes exactly once: by its end event, an error, or the safety timer.
      let settled = false;
      const finishPiece = (failed: boolean, cutOff = false) => {
        if (settled || this.runToken !== token) return;
        settled = true;
        this.clearSafetyTimer();
        if (cutOff) {
          // Not our own cancel (that changes the token first): the phone interrupted it.
          // Keep this piece so a pause and Play can say it again.
          this.resumePoint = { phrases, idx, callbacks };
          this.cutOffAt = Date.now();
        }
        if (failed || idx + 1 >= phrases.length) {
          endRun();
          return;
        }
        // Gentle breathing pause between pieces; a pause() here resumes at the next one
        this.currentRun = { phrases, idx: idx + 1, callbacks };
        this.pauseTimer = window.setTimeout(() => {
          this.pauseTimer = null;
          speakPhraseAt(idx + 1);
        }, phrase.pauseAfterMs);
      };

      utterance.onstart = () => {
        if (this.runToken !== token) return;
        if (!this.isSpeakingNow) {
          this.isSpeakingNow = true;
          callbacks?.onStart?.();
        }
      };
      utterance.onend = () => finishPiece(false);
      utterance.onerror = (event) =>
        finishPiece(true, event.error === 'interrupted' || event.error === 'canceled');

      try {
        window.speechSynthesis.speak(utterance);
        this.clearSafetyTimer();
        this.safetyTimer = window.setTimeout(() => {
          this.safetyTimer = null;
          if (settled || this.runToken !== token) return;
          // The voice never said it finished (some voices go quiet after ~15 s): move on.
          finishPiece(false);
          try {
            window.speechSynthesis.cancel();
          } catch {
            // Ignore
          }
        }, safetyTimeoutMs(phrase.text));
      } catch {
        finishPiece(true);
      }
    };

    speakPhraseAt(startIdx);
  }

  private clearSafetyTimer(): void {
    if (this.safetyTimer !== null) {
      window.clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }

  /**
   * Pauses the guide. Speech is stopped cleanly rather than paused, because
   * speechSynthesis.pause() is unreliable (Android Chrome cancels instead, and a
   * pause between sentences used to drop the rest). resume() restarts the
   * interrupted sentence from its beginning, so no Scripture is skipped.
   */
  public pause(): void {
    this.clearSafetyTimer();
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.audioEl && !this.audioEl.paused && !this.audioEl.src.startsWith('data:')) {
      this.audioEl.pause();
      this.audioPaused = true;
      this.isSpeakingNow = false;
    }
    if (!this.currentRun && this.cutOffAt !== null && Date.now() - this.cutOffAt > 8000) {
      this.resumePoint = null;
    }
    this.cutOffAt = null;
    if (this.currentRun) {
      this.resumePoint = this.currentRun;
      this.currentRun = null;
      this.runToken += 1; // ignore events from the cancelled utterance
      this.isSpeakingNow = false;
      if (this.isSpeechSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore browser quirks
        }
      }
    }
  }

  public resume(): void {
    if (!this.enabled) return;
    if (
      this.audioPaused &&
      this.audioEl &&
      this.audioEl.paused &&
      !this.audioEl.ended &&
      !this.audioEl.src.startsWith('data:')
    ) {
      this.audioPaused = false;
      void this.audioEl.play().catch(() => {
        this.audioCallbacks?.onEnd?.();
      });
      return;
    }
    const point = this.resumePoint;
    this.resumePoint = null;
    if (point && this.isSpeechSupported()) {
      const token = ++this.runToken;
      this.speakPhrases(point.phrases, point.idx, point.callbacks, token);
    }
  }

  public stop(): void {
    this.runToken += 1;
    this.isSpeakingNow = false;
    this.currentRun = null;
    this.resumePoint = null;
    this.cutOffAt = null;
    this.clearSafetyTimer();
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    this.audioPaused = false;
    this.audioCallbacks = undefined;
    if (this.audioEl) {
      this.audioEl.onplay = null;
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      try {
        this.audioEl.pause();
      } catch {
        // Ignore
      }
    }
    if (this.isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public dispose(): void {
    this.stop();
    if (this.isSpeechSupported()) {
      window.speechSynthesis.removeEventListener?.(
        'voiceschanged',
        this.handleVoicesChanged
      );
    }
  }
}
