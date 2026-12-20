import { useState, type ReactNode } from 'react';
import type { PrayerProgress } from '../../types/prayer';
import { SITE_PAGES, focusRing, pageHref, pageLinkClick, type SitePage } from './siteUi';

interface SiteLayoutProps {
  page: SitePage;
  progress: PrayerProgress;
  onNavigate: (page: SitePage) => void;
  onClearData: () => void;
  children: ReactNode;
}

/** The menu, page and footer shared by Today, Tracks, Moments and About. */
export function SiteLayout({ page, progress, onNavigate, onClearData, children }: SiteLayoutProps) {
  const [showDataOptions, setShowDataOptions] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const { completedSessionIds, reflections, pausedDates, heldDailyVerse } = progress;
  const daysInStillness = pausedDates.length;
  const hasLocalData =
    daysInStillness > 0 ||
    completedSessionIds.length > 0 ||
    Object.keys(reflections).length > 0 ||
    heldDailyVerse !== null;

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-charcoal">
      <header className="sticky top-0 z-30 border-b border-border-warm/80 bg-paper/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <a
            href={pageHref('home')}
            onClick={pageLinkClick('home', onNavigate)}
            className={`inline-flex min-h-[48px] shrink-0 items-center rounded-lg font-serif text-lg tracking-tight text-charcoal ${focusRing}`}
          >
            Quiet Prayer
          </a>
          <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-1">
            {SITE_PAGES.map((item) => {
              const current = item.id === page;
              return (
                <a
                  key={item.id}
                  href={pageHref(item.id)}
                  onClick={pageLinkClick(item.id, onNavigate)}
                  aria-current={current ? 'page' : undefined}
                  className={`${item.id === 'home' ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-[48px] min-w-[44px] items-center justify-center rounded-xl px-2 text-sm font-medium transition-colors hover:bg-surface/60 hover:text-charcoal sm:px-3 ${
                    current
                      ? 'text-charcoal underline decoration-sage decoration-2 underline-offset-[6px]'
                      : 'text-stone-muted'
                  } ${focusRing}`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border-warm/80 py-8">
        <div className="mx-auto max-w-4xl space-y-4 px-6 text-xs leading-relaxed text-stone-muted">
          {hasLocalData && (
            <div className="border-b border-border-warm/70 pb-4">
              <button
                type="button"
                onClick={() => {
                  setShowDataOptions((prev) => !prev);
                  setConfirmClear(false);
                }}
                aria-expanded={showDataOptions}
                className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-1 text-xs font-medium text-charcoal transition-colors hover:text-sage ${focusRing}`}
              >
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
                {daysInStillness > 0
                  ? daysInStillness === 1
                    ? '1 day in stillness · Your data on this device'
                    : `${daysInStillness} days in stillness · Your data on this device`
                  : 'Your saved verse & notes on this device'}
              </button>

              {showDataOptions && (
                <div className="mt-2 max-w-md rounded-2xl border border-border-warm/80 bg-card/85 px-4 py-3.5">
                  <p className="text-xs leading-relaxed text-stone-muted">
                    Your progress and private prayer notes stay only on this device. Sabbath and
                    rest days belong in a faithful rhythm.
                  </p>
                  <div className="mt-2.5 border-t border-border-warm/70 pt-2.5">
                    {!confirmClear ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className={`inline-flex min-h-[48px] items-center rounded-xl px-1 text-xs font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:text-sage ${focusRing}`}
                      >
                        Clear saved progress &amp; prayers on this device
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-charcoal">Clear all local notes &amp; progress?</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmClear(false)}
                            className={`min-h-[48px] rounded-xl px-3 text-xs font-medium text-stone-muted hover:bg-surface ${focusRing}`}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClearData();
                              setConfirmClear(false);
                              setShowDataOptions(false);
                            }}
                            className={`min-h-[48px] rounded-xl bg-charcoal px-3 text-xs font-medium text-white hover:opacity-90 ${focusRing}`}
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Footer" className="-ml-2 flex flex-wrap items-center">
            {SITE_PAGES.map((item) => (
              <a
                key={item.id}
                href={pageHref(item.id)}
                onClick={pageLinkClick(item.id, onNavigate)}
                aria-current={item.id === page ? 'page' : undefined}
                className={`inline-flex min-h-[48px] items-center rounded-lg px-2 text-xs font-medium transition-colors hover:text-charcoal ${
                  item.id === page ? 'text-charcoal' : 'text-stone-muted'
                } ${focusRing}`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <p>
            Quiet Prayer supports everyday Christian prayer. It is not a substitute for medical
            care, ERP for OCD, or trauma therapy.
          </p>
          <p>Berean Standard Bible (public domain) · No accounts · No analytics · Stays on this device</p>
        </div>
      </footer>
    </div>
  );
}
