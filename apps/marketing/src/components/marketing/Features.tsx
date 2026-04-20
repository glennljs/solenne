import {
  Mail,
  CalendarDays,
  Users,
  Shield,
  Zap,
  Filter,
} from 'lucide-react';

const features = [
  {
    icon: Mail,
    title: 'Gmail or forwarding',
    description: 'Connect Gmail directly via OAuth, or use a unique forwarding address. Both work seamlessly.',
  },
  {
    icon: Filter,
    title: '8 item types',
    description: 'Tasks, events, deadlines, payments, forms, pickup items, things to bring, and FYIs. All extracted automatically.',
  },
  {
    icon: CalendarDays,
    title: 'Shared family calendar',
    description: 'Month and week views, color-coded by type or family member. Everyone sees the same picture.',
  },
  {
    icon: Users,
    title: 'Household accounts',
    description: 'Invite your partner, older kids, or a nanny. Everyone has their own login but shares one view.',
  },
  {
    icon: Zap,
    title: 'Smart extraction',
    description: 'AI understands context. "Next Thursday" becomes a real date. "$15 for the field trip" becomes a payment due.',
  },
  {
    icon: Shield,
    title: 'Private & secure',
    description: 'Your emails are processed, not stored. We extract the items and discard the content. Your data stays yours.',
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-16">
          <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">Features</p>
          <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
            Everything you need,<br />
            <span className="text-espresso-50">nothing you don't</span>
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
