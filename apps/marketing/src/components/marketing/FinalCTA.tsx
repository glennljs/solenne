import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { appSignUpUrl } from '../../lib/appUrl';
import { captureMarketingCtaClick, type MarketingPage } from '../../posthog';

type FinalCTAProps = {
  page?: MarketingPage;
  heading?: ReactNode;
  subhead?: ReactNode;
  ctaLabel?: string;
  /** Section background. Defaults to plain cream as used on feature pages. */
  background?: 'tint' | 'cream';
};

export function FinalCTA({
  page = 'home',
  heading = 'Ready to stop manually copying dates to your calendar?',
  subhead = 'Start with a 14-day free trial. Setup takes a few minutes.',
  ctaLabel = 'Start free trial',
  background = 'cream',
}: FinalCTAProps = {}) {
  return (
    <section
      id="get-started"
      className={`py-16 md:py-20 ${background === 'tint' ? 'bg-oat-light/50' : ''}`}
    >
      <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
        <h2 className="font-display text-2xl md:text-3xl font-medium text-espresso tracking-tight mb-3">
          {heading}
        </h2>
        <p className="text-sm md:text-base text-espresso-50 mb-6 max-w-lg mx-auto">
          {subhead}
        </p>

        <a
          href={appSignUpUrl()}
          onClick={() =>
            captureMarketingCtaClick({
              page,
              location: 'final_cta',
              target: 'sign_up',
            })
          }
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium rounded-xl hover:bg-sage-dark transition-colors no-underline text-base shadow-md hover:shadow-lg"
        >
          {ctaLabel}
          <ArrowRight className="w-4 h-4" />
        </a>
        <p className="text-xs text-espresso-50 mt-3 m-0">
          No charge today. Then $9.99/month unless you cancel.
        </p>
      </div>
    </section>
  );
}
