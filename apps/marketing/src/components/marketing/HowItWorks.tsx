import { Mail, Sparkles, CalendarCheck, Users } from 'lucide-react';

const steps = [
  {
    number: '01',
    icon: Mail,
    title: 'Forward or connect',
    description: 'Forward any email to your Solenne address, or set up Gmail forwarding so matching messages arrive automatically. School newsletters, coach updates, PTA emails — all of it.',
    visual: (
      <div className="bg-oat-light/70 rounded-xl p-4 border border-oat">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-sage-light flex items-center justify-center">
            <Mail className="w-4 h-4 text-sage-dark" />
          </div>
          <div>
            <p className="text-xs font-medium text-espresso m-0">Forward to</p>
            <p className="text-sm text-sage-dark font-mono m-0">lee-family@solenne.app</p>
          </div>
        </div>
        <div className="space-y-1.5">
          {['Weekly Newsletter — Lincoln ES', 'Soccer Practice Update', 'PTA Meeting Minutes'].map((e, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-espresso-50 bg-surface px-3 py-2 rounded-lg border border-oat">
              <Mail className="w-3 h-3 shrink-0" />
              <span className="truncate">{e}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    number: '02',
    icon: Sparkles,
    title: 'AI extracts everything',
    description: 'Solenne reads each message and pulls out dates, deadlines, payments, forms, and to-dos. No templates, no rules to set up.',
    visual: (
      <div className="bg-oat-light/70 rounded-xl p-4 border border-oat">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-sage" />
          <p className="text-xs font-medium text-espresso m-0">Extracted from newsletter</p>
        </div>
        <div className="space-y-2">
          {[
            { badge: 'Event', badgeClass: 'bg-type-event/12 text-type-event', text: 'Picture Day — Oct 17' },
            { badge: 'Deadline', badgeClass: 'bg-type-deadline/12 text-type-deadline', text: 'Permission form — Oct 16' },
            { badge: 'Payment', badgeClass: 'bg-type-payment/12 text-type-payment', text: '$10 supply fee' },
            { badge: 'Task', badgeClass: 'bg-type-task/12 text-type-task', text: 'Sign up for volunteer slots' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-2.5 bg-surface px-3 py-2 rounded-lg border border-oat">
              <span className={`inline-flex px-2 py-0.5 text-[10px] font-medium rounded-full ${item.badgeClass}`}>
                {item.badge}
              </span>
              <span className="text-sm text-espresso">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    number: '03',
    icon: CalendarCheck,
    title: 'Review and confirm',
    description: 'Candidates appear in your review queue. One tap to add to the family calendar, dismiss, or edit. You stay in control.',
    visual: (
      <div className="bg-oat-light/70 rounded-xl p-4 border border-oat">
        <p className="text-xs font-medium text-espresso m-0 mb-3">Review queue</p>
        <div className="space-y-2">
          {[
            { text: 'Picture Day', date: 'Oct 17', status: 'accepted' },
            { text: 'Permission form', date: 'Oct 16', status: 'accepted' },
            { text: '$10 supply fee', date: '', status: 'pending' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 bg-surface px-3 py-2 rounded-lg border border-oat">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                item.status === 'accepted' ? 'bg-sage border-sage' : 'border-stone'
              }`}>
                {item.status === 'accepted' && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className="flex-1 text-sm text-espresso">{item.text}</span>
              {item.date && <span className="text-xs text-espresso-50">{item.date}</span>}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    number: '04',
    icon: Users,
    title: 'The whole family sees it',
    description: 'Every confirmed item shows on the shared household calendar and task list. Everyone knows what\'s happening, who\'s responsible, and what\'s due.',
    visual: (
      <div className="bg-oat-light/70 rounded-xl p-4 border border-oat">
        <p className="text-xs font-medium text-espresso m-0 mb-3">Shared calendar — October</p>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['M','T','W','T','F','S','S'].map((d, i) => (
            <span key={i} className="text-[10px] text-espresso-50 font-medium py-1">{d}</span>
          ))}
          {Array.from({ length: 31 }, (_, i) => {
            const day = i + 1;
            const events: Record<number, string> = { 16: 'bg-type-form', 17: 'bg-type-event', 25: 'bg-type-event' };
            const hasEvent = events[day];
            return (
              <span
                key={day}
                className={`text-xs py-1 rounded ${
                  hasEvent
                    ? `${hasEvent} text-white font-medium`
                    : 'text-espresso-50'
                }`}
              >
                {day}
              </span>
            );
          })}
        </div>
      </div>
    ),
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-16 md:mb-24">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">How it works</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            From inbox chaos to family clarity<br />
            <span className="text-espresso-50">in four simple steps</span>
          </h2>
        </div>

        <div className="space-y-16 md:space-y-24 max-w-5xl mx-auto">
          {steps.map((step, i) => (
            <div key={i} className={`flex flex-col md:flex-row items-start gap-8 md:gap-16 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
              {/* Text */}
              <div className="flex-1 md:pt-4">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-mono font-bold text-sage">{step.number}</span>
                  <div className="w-8 h-8 rounded-lg bg-sage-light flex items-center justify-center">
                    <step.icon className="w-4 h-4 text-sage-dark" />
                  </div>
                </div>
                <h3 className="font-display text-2xl md:text-3xl font-medium text-espresso mb-3">{step.title}</h3>
                <p className="text-base text-espresso-50 leading-relaxed m-0">{step.description}</p>
              </div>

              {/* Visual */}
              <div className="flex-1 w-full">{step.visual}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
