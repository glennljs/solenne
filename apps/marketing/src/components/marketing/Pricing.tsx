import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { appSignUpUrl } from '../../lib/appUrl';
import {
  captureMarketingCtaClick,
  captureMarketingPricingViewed,
  type MarketingPage,
} from '../../posthog';

const includedItems = [
  'A private email address for school and family updates',
  'Dates, forms, fees, and to-dos pulled out automatically',
  'A review queue before anything reaches your calendar',
  'Sol answers questions like "what is due this week?"',
  'Tell Sol to add, assign, or update tasks in plain English',
  'Partner or co-parent access to the same shared plan',
  'Links back to the original email or attachment',
];

type PricingProps = {
  page?: MarketingPage;
};

export function Pricing({ page = 'home' }: PricingProps = {}) {
  const sectionRef = useRef<HTMLElement>(null);
  // On the standalone /pricing page this is the page's primary heading, so it
  // must be the h1. On the homepage it's a secondary section under the hero h1.
  const Heading = page === 'pricing' ? 'h1' : 'h2';
  const sectionClassName =
    page === 'pricing'
      ? 'pt-12 pb-24 md:pt-16 md:pb-32 bg-cream'
      : 'py-24 md:py-32 bg-cream';

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    let fired = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !fired) {
            fired = true;
            captureMarketingPricingViewed(page);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [page]);

  return (
    <section
      ref={sectionRef}
      id="pricing"
      className={sectionClassName}
    >
      <div className="max-w-4xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">
            Pricing
          </p>
          <Heading className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            Start your 14-day free trial
          </Heading>
          <p className="text-base text-espresso-50 mt-4 leading-relaxed">
            Full Household access during the trial: forwarding, extraction,
            your shared plan, partner invite, reminders, and source-linked
            details. Then $9.99/month — or $79.99/year — unless you cancel
            before renewal.
          </p>
        </div>

        <div className="mt-12 max-w-md mx-auto bg-surface border border-oat rounded-2xl shadow-md p-8">
          <div className="flex items-center gap-4 sm:justify-between">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1 bg-sage-light text-sage-dark text-xs font-medium rounded-full">
              <span className="w-1.5 h-1.5 bg-sage rounded-full" />
              14-day free trial
            </span>
            <span className="hidden text-xs text-espresso-50 uppercase tracking-wider sm:inline">
              Household
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-2">
            <span className="font-display text-5xl md:text-6xl font-medium text-espresso leading-none">
              $9.99
            </span>
            <span className="text-sm text-espresso-50">/ month after trial</span>
          </div>
          <p className="mt-3 text-sm text-espresso-75 leading-relaxed">
            or <span className="font-medium text-espresso">$79.99/year</span> —
            save 33%
          </p>
          <p className="mt-2 text-sm text-espresso-50 leading-relaxed">
            No charge today. One free trial per household.
          </p>

          <div className="mt-6 border-t border-oat pt-6">
            <p className="text-xs font-medium text-espresso-50 uppercase tracking-wider m-0 mb-4">
              What's included
            </p>
            <ul className="space-y-3 list-none p-0 m-0">
              {includedItems.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-sage mt-0.5 shrink-0" />
                  <span className="text-sm text-espresso-75 leading-relaxed">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <a
            href={appSignUpUrl()}
            onClick={() =>
              captureMarketingCtaClick({
                page,
                location: 'pricing_card',
                target: 'sign_up',
              })
            }
            className="mt-8 w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium rounded-xl hover:bg-sage-dark transition-colors no-underline text-base shadow-md hover:shadow-lg"
          >
            Start 14-day trial
            <ArrowRight className="w-4 h-4" />
          </a>
          <p className="text-xs text-espresso-50 text-center mt-3 mb-0">
            No charge today. Then $9.99/month or $79.99/year unless you cancel
            before renewal.
          </p>
        </div>

      </div>
    </section>
  );
}
