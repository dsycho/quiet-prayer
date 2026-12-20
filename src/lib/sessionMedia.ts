import { QuietAudioEngine } from './audioEngine';
import { QuietVoiceGuide } from './voiceGuide';
import type { PrayerSession } from '../types/prayer';

/**
 * Shared singleton audio & voice controllers so mobile Safari (iOS) can
 * synchronously unlock Web Audio + Web Speech directly inside a card's
 * click handler (e.g., tapping a 3-minute Right Now triage card) before
 * React mounts PlayerScreen.
 */
let sharedAudio: QuietAudioEngine | null = null;
let sharedVoice: QuietVoiceGuide | null = null;

export function getSharedAudioEngine(): QuietAudioEngine {
  if (!sharedAudio) {
    sharedAudio = new QuietAudioEngine();
  }
  return sharedAudio;
}

export function getSharedVoiceGuide(): QuietVoiceGuide {
  if (!sharedVoice) {
    sharedVoice = new QuietVoiceGuide(true);
  }
  return sharedVoice;
}

/**
 * Synchronously starts the hymn pad and opening spoken cue inside the user's
 * tap gesture for instant zero-setup Right Now resets.
 * Returns the cue index already spoken (0) or null if none.
 */
export function startSessionPlaybackInGesture(
  session: PrayerSession,
  ambientVolume: number,
  voiceGuideEnabled: boolean
): number | null {
  const audio = getSharedAudioEngine();
  const voice = getSharedVoiceGuide();

  voice.setEnabled(voiceGuideEnabled);
  voice.stop();
  if (voiceGuideEnabled) {
    voice.unlockAudioInGesture();
  }
  audio.resetHymnPosition();
  audio.startHymn(ambientVolume);

  const firstCue = session.cues[0];
  if (firstCue && firstCue.type === 'voice' && voiceGuideEnabled) {
    voice.speak(firstCue.text, firstCue.audioSrc, {
      onStart: () => audio.setDucked(true),
      onEnd: () => audio.setDucked(false),
    });
    return 0;
  }
  return null;
}
