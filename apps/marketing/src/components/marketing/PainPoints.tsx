import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type PainPoint = {
  icon: LucideIcon;
  title: string;
  description: string;
};

type PainPointsProps = {
  eyebrow?: string;
  heading?: ReactNode;
  pains: PainPoint[];
};

export function PainPoints({
  eyebrow = 'The problem',
  heading = (
    <>
      Your family isn't disorganized.<br />
      <span className="text-espresso-50">Your tools are.</span>
    </>
  ),
  pains,
}: PainPointsProps) {
  return (
    <section className="py-16 md:py-24 bg-oat-light/50">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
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
