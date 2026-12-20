/**
 * Where keyboard and screen-reader focus goes when the screen changes.
 *
 * Going forward, focus moves to the new screen's main heading, so a screen reader
 * announces where you are. Going back, focus returns to the control you used to
 * leave (for example the verse you opened), found again by position and label.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A control remembered in a history entry, so Back can return focus to it. */
export interface SavedFocus {
  index: number;
  label: string;
}

function focusables(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0
  );
}

function labelOf(el: HTMLElement): string {
  return (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
}

/** The control that has focus now, if any (a tap in Safari focuses nothing, which is fine). */
export function captureFocus(): SavedFocus | undefined {
  if (typeof document === 'undefined') return undefined;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return undefined;
  const index = focusables().indexOf(active);
  if (index < 0) return undefined;
  return { index, label: labelOf(active) };
}

/** Puts focus back on a remembered control; returns it, or null if it is no longer on screen. */
export function restoreFocus(saved: SavedFocus | undefined): HTMLElement | null {
  if (!saved || typeof document === 'undefined') return null;
  const items = focusables();
  let el: HTMLElement | undefined = items[saved.index];
  if (!el || labelOf(el) !== saved.label) {
    el = items.find((item) => labelOf(item) === saved.label);
  }
  if (!el) return null;
  el.focus({ preventScroll: true });
  return el;
}

/** Moves focus to the screen's main heading without scrolling, so it is announced. */
export function focusMainHeading(): void {
  if (typeof document === 'undefined') return;
  const heading = document.querySelector<HTMLElement>('main h1');
  if (!heading) return;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}
