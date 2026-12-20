import { PageIntro } from './siteUi';

const PROMISES = [
  {
    title: 'Scripture, never empty silence',
    body: 'Every session rests on Scripture from the Berean Standard Bible, quoted word for word, with a spoken guide and a soft hymn pad.',
  },
  {
    title: 'Gentle on anxious minds',
    body: 'Gentle breathing with no holds unless you choose them, an eyes-open option, a Ground button whenever you pray, and prayers offered once, never repeated to feel sure.',
  },
  {
    title: 'Grace, not streaks',
    body: 'No streaks or scores. Miss a week and pick up where you left off. Your progress and notes stay on this device.',
  },
];

/** What makes Quiet Prayer different. */
export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
      <PageIntro eyebrow="About" title="Made for real nervous systems and honest faith">
        One verse of Scripture, prayed slowly. No accounts, no streaks, nothing to keep up with.
      </PageIntro>
      <ul className="mt-10 grid gap-6 sm:grid-cols-3">
        {PROMISES.map((item) => (
          <li key={item.title} className="border-t-2 border-sage/40 pt-4">
            <h2 className="font-serif text-lg font-normal text-charcoal">{item.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
