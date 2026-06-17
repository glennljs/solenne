import { Users, MessageSquareWarning } from 'lucide-react';
import { FAQ } from '@/components/marketing/FAQ';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Hero } from '@/components/marketing/Hero';
import { HowItWorks, coparentSteps } from '@/components/marketing/HowItWorks';
import { PainPoints, type PainPoint } from '@/components/marketing/PainPoints';
import { Reviews } from '@/components/marketing/Reviews';
import { MarketingLayout } from '@/components/shared/MarketingLayout';

const PAGE = 'coparenting_school_emails' as const;

const coparentPains: PainPoint[] = [
  {
    icon: Users,
    title: 'No single source of truth',
    description: 'One parent knows about the bake sale. The other knows about early dismissal. Neither knows about both.',
  },
  {
    icon: MessageSquareWarning,
    title: 'The 10pm "wait, did you…?" text',
    description: '"I thought you handled it." "I thought you handled it." Nobody handled it.',
  },
];

export function CoparentingPage() {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        page={PAGE}
        eyebrow="Built for two-parent households"
        headline={<>&ldquo;I thought <span className="text-sage">you</span> handled it.&rdquo;</>}
        subhead="A shared task list built from school emails. Assign each item to a parent. No more missed handoffs."
        primaryCtaLabel="Get on the same page"
        secondaryCtaLabel="See how it works"
        previewVariant="coparent"
      />
      <PainPoints
        eyebrow="Sound familiar?"
        heading={
          <>
            One inbox per parent.<br />
            <span className="text-espresso-50">Zero shared picture.</span>
          </>
        }
        pains={coparentPains}
      />
      <HowItWorks
        eyebrow="How it works"
        heading={
          <>
            From two inboxes<br />
            <span className="text-espresso-50">to one shared list</span>
          </>
        }
        steps={coparentSteps}
      />
      <Reviews
        heading={
          <>
            Co-parents who stopped<br />
            <span className="text-espresso-50">playing telephone</span>
          </>
        }
      />
      <FAQ background="cream" />
      <FinalCTA
        page={PAGE}
        heading="Stop playing telephone with your coparent."
        subhead="One inbox, one list, both phones. Start with a 14-day free trial."
        ctaLabel="Get on the same page"
        background="tint"
      />
    </MarketingLayout>
  );
}
