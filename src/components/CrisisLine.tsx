interface CrisisLineProps {
  className?: string;
}

const linkClass =
  'inline-flex min-h-[48px] items-center rounded-lg px-2 text-sm font-medium text-charcoal underline decoration-border-warm underline-offset-4 transition-colors hover:bg-surface hover:text-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage';

/**
 * One calm, tappable line for someone who may not be safe. Used wherever the
 * app meets people in hard moments, always with the same words.
 */
export function CrisisLine({ className = '' }: CrisisLineProps) {
  return (
    <aside aria-label="If you are not safe" className={`text-sm leading-relaxed ${className}`}>
      <p className="text-stone-muted">
        If you might hurt yourself or aren&rsquo;t safe, you don&rsquo;t have to carry this alone.
        In the US, call or text 988, any time. Elsewhere, call your local emergency number.
      </p>
      <p className="-ml-2 mt-1 flex flex-wrap gap-x-1">
        <a href="tel:988" className={linkClass}>
          Call 988
        </a>
        <a href="sms:988" className={linkClass}>
          Text 988
        </a>
      </p>
    </aside>
  );
}
