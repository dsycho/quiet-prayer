/**
 * Calm spoken Voice Guide using the browser Web Speech API,
 * with drop-in support for recorded MP3 clips (`audioSrc`) later.
 */
export interface VoiceCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

const PREFERRED_VOICE_PATTERNS = [
  /aria.*natural/i,
  /jenny.*natural/i,
  /emma.*natural/i,
  /ava.*natural/i,
  /natural/i,
  /samantha/i,
  /google us english/i,
  /zira/i,
  /daniel/i,
];

export class QuietVoiceGuide {
  private audioEl: HTMLAudioElement | null = null;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private enabled = true;
  private isSpeakingNow = false;

  constructor(enabled = true) {
    this.enabled = enabled;
    if (this.isSpeechSupported()) {
      this.selectBestVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', this.handleVoicesChanged);
    }
  }

  private handleVoicesChanged = () => {
    this.selectBestVoice();
  };

  public isSpeechSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  private selectBestVoice(): void {
    if (!this.isSpeechSupported()) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = englishVoices.length > 0 ? englishVoices : voices;

    for (const pattern of PREFERRED_VOICE_PATTERNS) {
      const match = pool.find((v) => pattern.test(v.name));
      if (match) {
        this.preferredVoice = match;
        return;
      }
    }

    this.preferredVoice =
      pool.find((v) => v.lang.toLowerCase() === 'en-us') ?? pool[0] ?? null;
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

    // Drop-in path for future recorded MP3 narration clips
    if (audioSrc) {
      const audio = new Audio(audioSrc);
      this.audioEl = audio;
      audio.onplay = () => {
        this.isSpeakingNow = true;
        callbacks?.onStart?.();
      };
      audio.onended = () => {
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      };
      audio.onerror = () => {
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      };
      void audio.play().catch(() => {
        this.isSpeakingNow = false;
        callbacks?.onEnd?.();
      });
      return;
    }

    if (!this.isSpeechSupported()) return;
    if (!this.preferredVoice) {
      this.selectBestVoice();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (this.preferredVoice) {
      utterance.voice = this.preferredVoice;
    }
    utterance.lang = this.preferredVoice?.lang ?? 'en-US';
    utterance.rate = 0.85; // Unhurried, calm contemplative cadence
    utterance.pitch = 0.96;
    utterance.volume = 0.95;

    utterance.onstart = () => {
      this.isSpeakingNow = true;
      callbacks?.onStart?.();
    };
    utterance.onend = () => {
      this.isSpeakingNow = false;
      callbacks?.onEnd?.();
    };
    utterance.onerror = () => {
      this.isSpeakingNow = false;
      callbacks?.onEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      this.isSpeakingNow = false;
      callbacks?.onEnd?.();
    }
  }

  public pause(): void {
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
    this.isSpeakingNow = false;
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

  public getIsSpeaking(): boolean {
    return this.isSpeakingNow;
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
