import { ChevronDown } from 'lucide-react';
import { marketingFaqs } from '../../content/marketingFaqs';
import { captureMarketingFaqToggle, type MarketingPage } from '../../posthog';

type FAQProps = {
  page?: MarketingPage;
};

export function FAQ({ page = 'home' }: FAQProps = {}) {
  return (
    <section id="faq" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-3xl mx-auto px-6 md:px-8">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">FAQ</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            Common questions
          </h2>
        </div>

        <div className="space-y-2">
          {marketingFaqs.map((faq) => (
            <details
              key={faq.id}
              className="group bg-surface border border-oat rounded-xl overflow-hidden"
              onToggle={(event) => {
                captureMarketingFaqToggle({
                  page,
                  faqId: faq.id,
                  action: event.currentTarget.open ? 'opened' : 'closed',
                });
              }}
            >
              <summary className="flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="text-base font-medium text-espresso">{faq.question}</span>
                <ChevronDown className="w-4 h-4 text-stone shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-4">
                <p className="text-sm text-espresso-50 leading-relaxed m-0">{faq.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
