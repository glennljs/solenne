import { useEffect, useRef } from 'react';

/**
 * A signed, founder-voiced note that sits below the pricing card and explains —
 * honestly — why Solenne costs what it does. Mirrors the FounderNote styling so
 * the voice is consistent. The `note-on-pricing` anchor is the deep-link target
 * for the in-app billing/paywall surfaces (/pricing#note-on-pricing).
 */
export function PricingNote() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof window === 'undefined') return;
    // If the user arrives via the #note-on-pricing deep link, make sure the
    // browser lands on the note even though it renders below the fold.
    if (window.location.hash === '#note-on-pricing') {
      node.scrollIntoView({ block: 'start' });
    }
  }, []);

  return (
    <section
      ref={sectionRef}
      id="note-on-pricing"
      className="scroll-mt-24 bg-cream pb-24 md:pb-32"
    >
      <div className="mx-auto max-w-2xl px-6 md:px-8">
        <div className="rounded-2xl border border-oat bg-oat-light/60 p-8 md:p-10">
          <img
            src="/brand-mark.svg"
            alt=""
            aria-hidden="true"
            className="h-9 w-9"
          />
          <p className="m-0 mt-6 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
            A note on pricing
          </p>
          <div className="mt-5 space-y-5 font-display text-lg leading-[1.6] text-espresso-75 md:text-xl">
            <p className="m-0 mb-2">
              I want to be transparent about why Solenne costs what it does: we
              use state-of-the-art AI models to extract deadlines, forms, fees,
              and to-dos from your emails and attachments &mdash; or just by
              asking Sol directly. That work, plus the infrastructure that keeps
              your household&rsquo;s plan in sync, is the real cost of running
              Solenne.
            </p>
            <p className="m-0 mb-2">
              I use Solenne personally, and can attest that the hours and effort
              it saves me are worth way more than the two cups of coffee it
              costs. $9.99/month is simply what keeps Solenne sustainable: enough
              to cover the AI and infrastructure each household uses, and to keep
              making it better. No ads, and I&rsquo;ll never sell your data
              &mdash; that&rsquo;s the whole point.
            </p>
            <p className="m-0">
              If the price ever feels wrong for your situation,{' '}
              <a
                href="mailto:support@solenne.life"
                className="text-espresso underline decoration-oat decoration-2 underline-offset-4 transition-colors hover:decoration-sage"
              >
                email me
              </a>{' '}
              &mdash; I&rsquo;d rather hear from you than lose you.
            </p>
          </div>
          <p className="mb-0 mt-8 font-display text-2xl italic text-espresso">
            &mdash; Glenn
          </p>
          <p className="m-0 mt-1 text-sm text-espresso-50">Founder, Solenne</p>
        </div>
      </div>
    </section>
  );
}
