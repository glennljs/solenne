import { AlertTriangle, Clock, Users, Search, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type PainPoint = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const defaultPains: PainPoint[] = [
  {
    icon: AlertTriangle,
    title: 'Buried in email',
    description: 'Important dates hide in paragraph 3 of a 10-paragraph newsletter. You only find them when it\'s too late.',
  },
  {
    icon: Clock,
    title: 'Manual entry is a tax',
    description: 'You read an email, open your calendar, type the event, set a reminder. Repeat 15 times a week. That\'s unpaid work.',
  },
  {
    icon: Users,
    title: 'No single source of truth',
    description: 'One parent knows about the bake sale. The other knows about early dismissal. Neither knows about both.',
  },
  {
    icon: Search,
    title: 'Things fall through cracks',
    description: 'Permission slips, $5 fees, picture day outfits. Not because you don\'t care — because no system catches them.',
  },
];

type PainPointsProps = {
  eyebrow?: string;
  heading?: ReactNode;
  pains?: PainPoint[];
};

export function PainPoints({
  eyebrow = 'The problem',
  heading = (
    <>
      Your family isn't disorganized.<br />
      <span className="text-espresso-50">Your tools are.</span>
    </>
  ),
  pains = defaultPains,
}: PainPointsProps = {}) {
  return (
    <section className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">{eyebrow}</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            {heading}
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 md:gap-8 max-w-4xl mx-auto">
          {pains.map((pain, i) => (
            <div
              key={i}
              className="bg-surface rounded-xl border border-oat p-6 md:p-8 hover:shadow-md hover:border-stone transition-all"
            >
              <div className="w-10 h-10 rounded-lg bg-oat-light flex items-center justify-center mb-4">
                <pain.icon className="w-5 h-5 text-espresso-50" />
              </div>
              <h3 className="font-display text-lg font-medium text-espresso mb-2">{pain.title}</h3>
              <p className="text-sm text-espresso-50 leading-relaxed m-0">{pain.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export {
  AlertTriangle as PainIconAlert,
  Clock as PainIconClock,
  Users as PainIconUsers,
  Search as PainIconSearch,
};
