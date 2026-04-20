import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'How does Solenne access my emails?',
    a: 'You have two options: connect your Gmail account directly via secure OAuth (we only read, never send), or forward specific emails to your unique Solenne address. You choose what Solenne sees.',
  },
  {
    q: 'What types of items does it extract?',
    a: 'Solenne recognizes 8 types: tasks, events, deadlines, payments, forms to sign, items to pick up, things to bring, and general FYIs. Each gets its own color and icon in your calendar.',
  },
  {
    q: 'Does it automatically add things to my calendar?',
    a: 'No — and that\'s by design. Extracted items appear as "candidates" in your review queue. You approve, dismiss, or edit each one before it hits the shared calendar. You stay in control.',
  },
  {
    q: 'Can my whole family use it?',
    a: 'Yes. You create a household and invite other members — your partner, older kids, a nanny. Everyone gets their own login but shares the same calendar and task list.',
  },
  {
    q: 'What about privacy?',
    a: 'We process emails to extract action items, then discard the email content. We don\'t store your messages, sell your data, or train AI on your family\'s information.',
  },
  {
    q: 'Is it free?',
    a: 'Solenne will be free during the early access period. We\'re working on fair, simple pricing for when we launch publicly. Join the waitlist to lock in early access.',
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
                  onClick={() => setOpenIndex(isOpen ? null : i)}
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
