import { ArrowRight, Mail, CheckCircle2, Calendar, Paperclip, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { appSignUpUrl } from '../../lib/appUrl';
import { captureMarketingCtaClick, type MarketingPage } from '../../posthog';

type ExtractedItem = {
  type: 'event' | 'form' | 'deadline' | 'payment' | 'task';
  label: string;
  text: string;
  date?: string;
  color: string;
  assignedTo?: 'mom' | 'dad' | 'both';
  highlight?: boolean;
  fromAttachment?: boolean;
};

const defaultItems: ExtractedItem[] = [
  { type: 'event', label: 'Event', text: 'Picture Day', date: 'Oct 17', color: 'bg-type-event/12 text-type-event' },
  { type: 'form', label: 'Form', text: 'Permission form due', date: 'Oct 16', color: 'bg-type-form/12 text-type-form' },
  { type: 'event', label: 'Event', text: 'Field trip', date: 'Oct 25', color: 'bg-type-event/12 text-type-event', fromAttachment: true },
  { type: 'task', label: 'Task', text: 'Bring packed lunch', date: 'Oct 25', color: 'bg-type-task/12 text-type-task', fromAttachment: true },
  { type: 'payment', label: 'Payment', text: '$12 museum fee', color: 'bg-type-payment/12 text-type-payment', fromAttachment: true },
];

const deadlineItems: ExtractedItem[] = [
  { type: 'form', label: 'Form', text: 'Permission form due', date: 'Tomorrow', color: 'bg-type-form/12 text-type-form', highlight: true },
  { type: 'deadline', label: 'Deadline', text: 'Volunteer signup', date: 'This Friday', color: 'bg-type-deadline/12 text-type-deadline', highlight: true },
  { type: 'payment', label: 'Payment', text: '$10 for supplies', date: 'Oct 17', color: 'bg-type-payment/12 text-type-payment', highlight: true },
  { type: 'event', label: 'Event', text: 'Picture Day', date: 'Oct 17', color: 'bg-type-event/12 text-type-event' },
  { type: 'event', label: 'Event', text: 'Fall Festival', date: 'Oct 25', color: 'bg-type-event/12 text-type-event' },
];

const coparentItems: ExtractedItem[] = [
  { type: 'form', label: 'Form', text: 'Permission form due', date: 'Oct 16', color: 'bg-type-form/12 text-type-form', assignedTo: 'mom' },
  { type: 'payment', label: 'Payment', text: '$10 supply fee', date: 'Oct 17', color: 'bg-type-payment/12 text-type-payment', assignedTo: 'dad' },
  { type: 'event', label: 'Event', text: 'Picture Day', date: 'Oct 17', color: 'bg-type-event/12 text-type-event', assignedTo: 'both' },
  { type: 'deadline', label: 'Deadline', text: 'Volunteer signup', date: 'This Friday', color: 'bg-type-deadline/12 text-type-deadline', assignedTo: 'mom' },
  { type: 'event', label: 'Event', text: 'Fall Festival', date: 'Oct 25', color: 'bg-type-event/12 text-type-event', assignedTo: 'both' },
];

const assigneeStyles: Record<NonNullable<ExtractedItem['assignedTo']>, { label: string; chip: string }> = {
  mom: { label: 'Mom', chip: 'bg-sage-light text-sage-dark' },
  dad: { label: 'Dad', chip: 'bg-type-event/15 text-type-event' },
  both: { label: 'Both', chip: 'bg-oat text-espresso-75' },
};

type HeroProps = {
  page?: MarketingPage;
  eyebrow?: string;
  headline?: ReactNode;
  subhead?: ReactNode;
  primaryCtaLabel?: string;
  secondaryCtaLabel?: string;
  previewVariant?: 'default' | 'deadline' | 'coparent';
};

export function Hero({
  page = 'home',
  eyebrow = '14-day free trial',
  headline = (
    <>
      Turn school emails into your <span className="text-sage">family calendar</span>
    </>
  ),
  subhead = 'Solenne reads school emails, newsletters, PDFs, and image attachments — then extracts every date, deadline, form, fee, and to-do into one shared family calendar.',
  primaryCtaLabel = 'Start free trial',
  secondaryCtaLabel = 'See how it works',
  previewVariant = 'default',
}: HeroProps = {}) {
  const items =
    previewVariant === 'deadline'
      ? deadlineItems
      : previewVariant === 'coparent'
        ? coparentItems
        : defaultItems;

  const showAssignees = previewVariant === 'coparent';

  return (
    <section className="relative overflow-hidden">
      {/* Subtle background texture */}
      <div className="absolute inset-0 bg-gradient-to-b from-cream via-cream to-oat-light" />

      <div className="relative max-w-6xl mx-auto px-6 md:px-8 pt-8 md:pt-10 lg:pt-12 pb-20 md:pb-32">
        {/* Eyebrow */}
        <div className="animate-fade-in flex items-center justify-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sage-light text-sage-dark text-xs font-medium rounded-full">
            <span className="w-1.5 h-1.5 bg-sage rounded-full" />
            {eyebrow}
          </span>
        </div>

        {/* Headline */}
        <h1 className="animate-slide-up text-center font-display text-4xl sm:text-5xl md:text-5xl lg:text-6xl font-medium tracking-tight text-espresso max-w-4xl mx-auto leading-[1.1]">
          {headline}
        </h1>

        {/* Subheadline */}
        <p className="animate-slide-up text-center text-base md:text-lg text-espresso-50 max-w-2xl mx-auto mt-4 leading-relaxed" style={{ animationDelay: '100ms' }}>
          {subhead}
        </p>

        {/* CTA */}
        <div className="animate-slide-up flex flex-col items-center gap-3 mt-6" style={{ animationDelay: '200ms' }}>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={appSignUpUrl()}
              onClick={() =>
                captureMarketingCtaClick({
                  page,
                  location: 'hero_primary',
                  target: 'sign_up',
                })
              }
              className="inline-flex items-center gap-2 px-6 py-3 bg-sage text-white font-medium rounded-xl hover:bg-sage-dark transition-colors no-underline text-base shadow-md hover:shadow-lg"
            >
              {primaryCtaLabel}
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#how-it-works"
              onClick={() =>
                captureMarketingCtaClick({
                  page,
                  location: 'hero_secondary',
                  target: 'how_it_works',
                })
              }
              className="inline-flex items-center gap-2 px-6 py-3 bg-transparent text-espresso-75 font-medium rounded-xl hover:bg-oat-light transition-colors no-underline text-base"
            >
              {secondaryCtaLabel}
            </a>
          </div>
          <p className="text-xs text-espresso-50 m-0">
            No charge today. Then $9.99/month unless you cancel.
          </p>
        </div>

        {/* Product preview — email → extracted items visual */}
        <div className="animate-slide-up mt-8 md:mt-10 max-w-4xl mx-auto" style={{ animationDelay: '350ms' }}>
          <div className="bg-surface rounded-2xl border border-oat shadow-lg overflow-hidden">
            {/* Fake email header */}
            <div className="px-5 md:px-6 py-4 border-b border-oat bg-oat-light/50">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-espresso-50" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-espresso m-0 truncate">Lincoln Elementary Weekly Newsletter</p>
                  <p className="text-xs text-espresso-50 m-0">office@lincolnelementary.edu</p>
                </div>
                <span className="text-xs text-espresso-50 hidden sm:inline">Today, 8:14 AM</span>
              </div>
            </div>

            {/* Transformation area */}
            <div className="p-5 md:p-8">
              <div className="grid md:grid-cols-2 gap-6 md:gap-8">
                {/* Email content side */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-espresso-50 uppercase tracking-wider m-0">Email content</p>
                  </div>
                  <div className="bg-oat-light/60 rounded-xl p-4 text-sm text-espresso-75 leading-relaxed">
                    <div className="space-y-2">
                      <p className="m-0">Dear Parents,</p>
                      <p className="m-0">
                        A reminder that <span className="bg-type-event/15 px-1 rounded font-medium text-type-event">picture day is next Thursday, Oct 17th</span>. Please
                        ensure your child brings their <span className="bg-type-form/15 px-1 rounded font-medium text-type-form">signed permission form by Wednesday</span>.
                      </p>
                      <p className="m-0">
                        Please see the attached field trip flyer for the schedule, lunch note, and payment details.
                      </p>
                    </div>
                    <div className="mt-5 rounded-lg border border-oat bg-surface px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-espresso mb-1">
                        <Paperclip className="h-3.5 w-3.5 text-espresso-50" />
                        field-trip-flyer.jpg
                      </div>
                      <p className="m-0 text-xs text-espresso-50">
                        <span className="bg-type-event/15 px-1 rounded font-medium text-type-event">Field trip: Oct 25</span>.{' '}
                        <span className="bg-type-task/15 px-1 rounded font-medium text-type-task">Bring packed lunch</span>.{' '}
                        <span className="bg-type-payment/15 px-1 rounded font-medium text-type-payment">Museum fee: $12</span>.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Extracted items side */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-medium text-espresso-50 uppercase tracking-wider m-0">Solenne extracted</p>
                    <span className="inline-flex items-center gap-1 text-xs text-sage font-medium">
                      <CheckCircle2 className="w-3 h-3" /> {items.length} items
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.map((item, i) => {
                      const dimmed = previewVariant === 'deadline' && !item.highlight;
                      return (
                        <div
                          key={i}
                          className={`flex items-center gap-3 bg-surface border rounded-lg px-3.5 py-2.5 transition-colors ${
                            dimmed
                              ? 'border-oat opacity-50'
                              : item.highlight
                                ? 'border-sage shadow-sm'
                                : 'border-oat hover:border-stone'
                          }`}
                        >
                          <span className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full ${item.color}`}>
                            {item.label}
                          </span>
                          <span className="flex-1 flex items-center gap-1.5 min-w-0">
                            <span className="text-sm text-espresso font-medium truncate">{item.text}</span>
                            {item.fromAttachment && (
                              <span
                                className="inline-flex items-center shrink-0 text-espresso-50"
                                title="Pulled from field-trip-flyer.jpg"
                                aria-label="From attachment"
                              >
                                <Paperclip className="w-3 h-3" />
                              </span>
                            )}
                          </span>
                          {showAssignees && item.assignedTo && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full ${assigneeStyles[item.assignedTo].chip}`}>
                              <User className="w-3 h-3" />
                              {assigneeStyles[item.assignedTo].label}
                            </span>
                          )}
                          {item.date && (
                            <span className={`text-xs flex items-center gap-1 ${item.highlight ? 'text-sage-dark font-medium' : 'text-espresso-50'}`}>
                              <Calendar className="w-3 h-3" />
                              {item.date}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
