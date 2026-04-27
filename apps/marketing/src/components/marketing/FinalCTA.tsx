import { ArrowRight } from 'lucide-react';
import { appSignUpUrl } from '../../lib/appUrl';
import { captureMarketingCtaClick } from '../../posthog';

export function FinalCTA() {
  return (
    <section id="get-started" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight mb-4">
          Ready to stop manually copying dates to your calendar?
        </h2>
        <p className="text-base text-espresso-50 mb-8 max-w-lg mx-auto">
          Solenne is free during early beta. Set up takes a few minutes.
        </p>

        <a
          href={appSignUpUrl()}
          onClick={() =>
            captureMarketingCtaClick({
              page: 'home',
              location: 'final_cta',
              target: 'sign_up',
            })
          }
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium rounded-xl hover:bg-sage-dark transition-colors no-underline text-base shadow-md hover:shadow-lg"
        >
          Get started free
          <ArrowRight className="w-4 h-4" />
        </a>
        <p className="text-xs text-espresso-50 mt-3 m-0">No credit card required</p>
      </div>
    </section>
  );
}
