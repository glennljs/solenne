import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { captureMarketingFaqToggle } from '../../posthog';

const faqs = [
  {
    id: 'email_access',
    q: 'How does Solenne access my emails?',
    a: 'You can either forward emails to your Solenne address yourself, or set up Gmail forwarding so matching emails reach Solenne automatically. You decide which messages are sent into the service.',
  },
  {
    id: 'item_types',
    q: 'What types of items does it extract?',
    a: 'Solenne recognizes 8 types: tasks, events, deadlines, payments, forms to sign, items to pick up, things to bring, and general FYIs. Each gets its own color and icon in your calendar.',
  },
  {
    id: 'calendar_control',
    q: 'Does it automatically add things to my calendar?',
    a: 'No — and that\'s by design. Extracted items appear as "candidates" in your review queue. You approve, dismiss, or edit each one before it hits the shared calendar. You stay in control.',
  },
  {
    id: 'family_access',
    q: 'Can my whole family use it?',
    a: 'Yes. You create a household and invite other members — your partner, older kids, a nanny. Everyone gets their own login but shares the same calendar and task list.',
  },
  {
    id: 'privacy',
    q: 'What about privacy?',
    a: 'We use the data you send to Solenne to run the service, including extracting planning items and supporting your household account. We don\'t sell your personal information, and we don\'t use your family\'s data to train public AI models.',
  },
  {
    id: 'beta_status',
    q: 'Is Solenne ready to use day-to-day?',
    a: 'Yes. The core workflow — forwarding emails, extracting items, reviewing what hits your calendar — is what we\'re polishing during beta. Source emails stay attached to every item, so nothing gets lost in translation, and you stay in control of what becomes part of your plan.',
  },
  {
    id: 'pricing',
    q: 'Is it free?',
    a: 'Solenne is free during early beta. We\'re working on fair, simple pricing for when we open paid plans — beta households will get advance notice before any billing begins, plus early-user pricing once paid plans launch.',
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="py-24 md:py-32">
      <div className="max-w-3xl mx-auto px-6 md:px-8">
        <div className="text-center mb-16">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">FAQ</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            Common questions
          </h2>
        </div>

        <div className="space-y-2">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div key={i} className="bg-surface border border-oat rounded-xl overflow-hidden">
                <button
                  onClick={() => {
                    const nextIsOpen = !isOpen;
                    setOpenIndex(nextIsOpen ? i : null);
                    captureMarketingFaqToggle({
                      faqId: faq.id,
                      action: nextIsOpen ? 'opened' : 'closed',
                    });
                  }}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left bg-transparent border-none cursor-pointer"
                >
                  <span className="text-base font-medium text-espresso">{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-espresso-50 leading-relaxed m-0">{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
