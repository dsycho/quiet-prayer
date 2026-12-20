/**
 * Screen Wake Lock helper so mobile phones do not lock and stop
 * the prayer timer, hymn pad, or spoken guide during quiet stretches.
 *
 * Automatically re-acquires the wake lock if the user briefly switches
 * tabs/notifications and returns while a session is still playing.
 */

export class ScreenWakeLock {
  private sentinel: WakeLockSentinel | null = null;
  private wanted = false;
  // Only one request at a time, so a quick Play/Pause/Play can't leave an extra lock behind
  private pending: Promise<void> | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private handleVisibilityChange = () => {
    if (document.visibilityState === 'visible' && this.wanted) {
      void this.requestNow();
    }
  };

  private requestNow(): Promise<void> {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return Promise.resolve();
    if (!navigator.wakeLock?.request) return Promise.resolve();
    if (this.sentinel && !this.sentinel.released) return Promise.resolve();
    if (this.pending) return this.pending;

    this.pending = (async () => {
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (!this.wanted || (this.sentinel && !this.sentinel.released)) {
          await sentinel.release();
          return;
        }
        this.sentinel = sentinel;
        sentinel.addEventListener('release', () => {
          if (this.sentinel === sentinel) {
            this.sentinel = null;
          }
        });
      } catch {
        // Gracefully ignore when unsupported, low-battery mode, or unfocused
      } finally {
        this.pending = null;
      }
    })();
    return this.pending;
  }

  public acquire(): void {
    this.wanted = true;
    void this.requestNow();
  }

  public release(): void {
    this.wanted = false;
    if (this.sentinel) {
      const toRelease = this.sentinel;
      this.sentinel = null;
      void toRelease.release().catch(() => {
        // Ignore already-released sentinel
      });
    }
  }

  public dispose(): void {
    this.release();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }
}
