import { Users, Search, AlertTriangle, MessageSquareWarning } from 'lucide-react';
import { FAQ } from '@/components/marketing/FAQ';
import { Features, coparentFeatures } from '@/components/marketing/Features';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Hero } from '@/components/marketing/Hero';
import { HowItWorks, coparentSteps } from '@/components/marketing/HowItWorks';
import { PainPoints, type PainPoint } from '@/components/marketing/PainPoints';
import { Pricing } from '@/components/marketing/Pricing';
import { MarketingLayout } from '@/components/shared/MarketingLayout';

const PAGE = 'coparenting_school_emails' as const;

const coparentPains: PainPoint[] = [
  {
    icon: Users,
    title: 'No single source of truth',
    description: 'One parent knows about the bake sale. The other knows about early dismissal. Neither knows about both.',
  },
  {
    icon: Search,
    title: 'Things fall through the cracks',
    description: 'Permission slips, $5 fees, picture day outfits. Not because you don\'t care — because no system catches them.',
  },
  {
    icon: AlertTriangle,
    title: 'Buried in email',
    description: 'Important dates hide in paragraph 3 of a 10-paragraph newsletter. Whichever parent gets the email is the only one who sees it.',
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
      <Features
        eyebrow="Features"
        heading={
          <>
            Built for the way<br />
            <span className="text-espresso-50">two parents actually run a household</span>
          </>
        }
        features={coparentFeatures}
      />
      <Pricing page={PAGE} />
      <FAQ page={PAGE} />
      <FinalCTA
        page={PAGE}
        heading="Stop playing telephone with your coparent."
        subhead="One inbox, one list, both phones. Free for early households."
        ctaLabel="Get on the same page"
      />
    </MarketingLayout>
  );
}
