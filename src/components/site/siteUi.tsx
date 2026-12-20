import type { MouseEvent, ReactNode } from 'react';

/** The website's pages. Each has its own address, so the menu opens a page instead of scrolling. */
export type SitePage = 'home' | 'tracks' | 'moments' | 'about';

export const SITE_PAGES: { id: SitePage; hash: string; label: string }[] = [
  { id: 'home', hash: '', label: 'Today' },
  { id: 'tracks', hash: '#tracks', label: 'Tracks' },
  { id: 'moments', hash: '#moments', label: 'Moments' },
  { id: 'about', hash: '#about', label: 'About' },
];

export function pageHash(page: SitePage): string {
  return SITE_PAGES.find((p) => p.id === page)?.hash ?? '';
}

/** What a Back button says when it returns to this page. */
export function pageBackLabel(page: SitePage): string {
  return page === 'home' ? 'Home' : (SITE_PAGES.find((p) => p.id === page)?.label ?? 'Home');
}

/** The link address for a page: the site root for Home, else its hash. */
export function pageHref(page: SitePage): string {
  return pageHash(page) || './';
}

/** Opens a page in place, but leaves ctrl/cmd/shift/middle clicks to the browser (new tab, etc.). */
export function pageLinkClick(page: SitePage, onNavigate: (page: SitePage) => void) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    onNavigate(page);
  };
}

export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage';

export const LockIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M10 2a4 4 0 0 0-4 4v2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V6a4 4 0 0 0-4-4Zm2.5 6V6a2.5 2.5 0 0 0-5 0v2h5Z"
      clipRule="evenodd"
    />
  </svg>
);

export const CheckIcon = ({ className = 'h-3.5 w-3.5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.2 7.25a1 1 0 0 1-1.42 0l-3.3-3.32a1 1 0 1 1 1.42-1.41l2.59 2.606 6.49-6.535a1 1 0 0 1 1.414-.005Z"
      clipRule="evenodd"
    />
  </svg>
);

export const Chevron = ({ open }: { open: boolean }) => (
  <svg
    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.22 7.72a.75.75 0 0 1 1.06 0L10 11.44l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 8.78a.75.75 0 0 1 0-1.06Z"
      clipRule="evenodd"
    />
  </svg>
);

export const ArrowIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.72a.75.75 0 1 1 1.026-1.094l5.25 4.93a.75.75 0 0 1 0 1.094l-5.25 4.93a.75.75 0 1 1-1.026-1.094l3.96-3.72H3.75A.75.75 0 0 1 3 10Z"
      clipRule="evenodd"
    />
  </svg>
);

export const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-xs font-semibold tracking-widest uppercase text-sage">{children}</p>
);

/** The heading block at the top of Tracks, Moments and About. */
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-3 font-serif text-[2.1rem] leading-[1.15] font-normal tracking-tight text-charcoal sm:text-4xl">
        {title}
      </h1>
      {children && (
        <p className="mt-3 max-w-xl text-base leading-relaxed text-stone-muted">{children}</p>
      )}
    </div>
  );
}
