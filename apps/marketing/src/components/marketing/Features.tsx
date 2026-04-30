import {
  Mail,
  CalendarDays,
  Users,
  Shield,
  Zap,
  Filter,
  Bell,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const forwarding: Feature = {
  icon: Mail,
  title: 'Manual or automatic forwarding',
  description: 'Forward emails yourself when needed, or set up Gmail forwarding so selected messages arrive automatically.',
};
const itemTypes: Feature = {
  icon: Filter,
  title: '8 item types',
  description: 'Tasks, events, deadlines, payments, forms, pickup items, things to bring, and FYIs. All extracted automatically.',
};
const calendar: Feature = {
  icon: CalendarDays,
  title: 'Shared family calendar',
  description: 'Month and week views, color-coded by type or family member. Everyone sees the same picture.',
};
const accounts: Feature = {
  icon: Users,
  title: 'Household accounts',
  description: 'Invite your partner, older kids, or a nanny. Everyone has their own login but shares one view.',
};
const extraction: Feature = {
  icon: Zap,
  title: 'Smart extraction',
  description: 'AI understands context. "Next Thursday" becomes a real date. "$15 for the field trip" becomes a payment due.',
};
const privacy: Feature = {
  icon: Shield,
  title: 'Private & secure',
  description: 'You choose what reaches Solenne. We keep the account, message, and planning data needed to operate the service and never sell your personal information.',
};
const reminders: Feature = {
  icon: Bell,
  title: 'Reminders before deadlines',
  description: 'Solenne nudges you the day before — and the morning of — anything that\'s due. The forms you used to forget land back in front of you in time.',
};

export const homeFeatures: Feature[] = [forwarding, itemTypes, calendar, accounts, extraction, privacy];

export const deadlineFeatures: Feature[] = [extraction, reminders, itemTypes, forwarding, calendar, privacy];

export const coparentFeatures: Feature[] = [accounts, calendar, extraction, itemTypes, forwarding, privacy];

type FeaturesProps = {
  eyebrow?: string;
  heading?: ReactNode;
  features?: Feature[];
};

export function Features({
  eyebrow = 'Features',
  heading = (
    <>
      Everything you need,<br />
      <span className="text-espresso-50">nothing you don't</span>
    </>
  ),
  features = homeFeatures,
}: FeaturesProps = {}) {
  return (
    <section id="features" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">{eyebrow}</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            {heading}
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {features.map((feature, i) => (
            <div
              key={i}
              className="bg-surface rounded-xl border border-oat p-6 hover:shadow-md hover:border-stone transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-sage-light flex items-center justify-center mb-4 group-hover:bg-sage group-hover:text-white transition-colors">
                <feature.icon className="w-5 h-5 text-sage-dark group-hover:text-white transition-colors" />
              </div>
              <h3 className="font-display text-base font-medium text-espresso mb-2">{feature.title}</h3>
              <p className="text-sm text-espresso-50 leading-relaxed m-0">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
