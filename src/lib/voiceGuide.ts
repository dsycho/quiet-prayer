/**
 * Gentle spoken Voice Guide using the browser Web Speech API,
 * with drop-in support for recorded studio MP3 clips (`audioSrc`) later.
 *
 * Smoothness improvements for browser TTS:
 * - Strongly prefers neural / online natural voices over legacy robotic voices
 * - Speaks sentence-by-sentence with gentle 420ms breathing pauses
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

function splitIntoGentlePhrases(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return sentences.length > 0 ? sentences : [text.trim()];
}

export class QuietVoiceGuide {
  private audioEl: HTMLAudioElement | null = null;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private customVoiceName: string | null = null;
  private enabled = true;
  private isSpeakingNow = false;
  private pauseTimer: number | null = null;
  private runToken = 0;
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

  public speak(
    text: string,
    audioSrc: string | null,
    callbacks?: VoiceCallbacks
  ): void {
    if (!this.enabled) return;
    this.stop();
    const token = ++this.runToken;

    // Drop-in path for future recorded human/studio MP3 clips
    if (audioSrc) {
      const audio = new Audio(audioSrc);
      this.audioEl = audio;
      audio.onplay = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = true;
        callbacks?.onStart?.();
      };
      audio.onended = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      };
      audio.onerror = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      };
      void audio.play().catch(() => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      });
      return;
    }

    if (!this.isSpeechSupported()) return;
    if (!this.preferredVoice) {
      this.refreshVoices();
    }

    const phrases = splitIntoGentlePhrases(text);
    const speakPhraseAt = (idx: number) => {
      if (this.runToken !== token || !this.enabled) return;
      if (idx >= phrases.length) {
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(phrases[idx]);
      if (this.preferredVoice) {
        utterance.voice = this.preferredVoice;
      }
      utterance.lang = this.preferredVoice?.lang ?? 'en-US';
      utterance.rate = 0.91; // Gentle pace without robotic time-stretch distortion
      utterance.pitch = 0.98;
      utterance.volume = 0.9;

      utterance.onstart = () => {
        if (this.runToken !== token) return;
        if (!this.isSpeakingNow) {
          this.isSpeakingNow = true;
          callbacks?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (this.runToken !== token) return;
        if (idx + 1 < phrases.length) {
          // Gentle breathing pause between sentences
          this.pauseTimer = window.setTimeout(() => {
            this.pauseTimer = null;
            speakPhraseAt(idx + 1);
          }, 420);
        } else {
          this.isSpeakingNow = false;
          callbacks?.onEnd?.();
        }
      };

      utterance.onerror = () => {
        if (this.runToken !== token) return;
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      }
    };

    speakPhraseAt(0);
  }

  public pause(): void {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    if (this.isSpeechSupported() && window.speechSynthesis.speaking) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // Ignore browser quirks
      }
    }
  }

  public resume(): void {
    if (!this.enabled) return;
    if (this.audioEl && this.audioEl.paused) {
      void this.audioEl.play();
    }
    if (this.isSpeechSupported() && window.speechSynthesis.paused) {
      try {
        window.speechSynthesis.resume();
      } catch {
        // Ignore
      }
    }
  }

  public stop(): void {
    this.runToken += 1;
    this.isSpeakingNow = false;
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.audioEl = null;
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
