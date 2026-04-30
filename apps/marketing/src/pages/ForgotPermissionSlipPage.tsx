import { AlertTriangle, Clock, Search, MailWarning } from 'lucide-react';
import { FAQ } from '@/components/marketing/FAQ';
import { Features, deadlineFeatures } from '@/components/marketing/Features';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Hero } from '@/components/marketing/Hero';
import { HowItWorks, deadlineSteps } from '@/components/marketing/HowItWorks';
import { PainPoints, type PainPoint } from '@/components/marketing/PainPoints';
import { Pricing } from '@/components/marketing/Pricing';
import { MarketingLayout } from '@/components/shared/MarketingLayout';

const PAGE = 'forgot_permission_slip' as const;

const deadlinePains: PainPoint[] = [
  {
    icon: AlertTriangle,
    title: 'Buried in email',
    description: 'Important dates hide in paragraph 3 of a 10-paragraph newsletter. You only find them when it\'s too late.',
  },
  {
    icon: Search,
    title: 'Things fall through the cracks',
    description: 'Permission slips, $5 fees, picture day outfits. Not because you don\'t care — because no system catches them.',
  },
  {
    icon: Clock,
    title: 'Manual entry is a tax',
    description: 'Read email, open calendar, type event, set reminder. Repeat 15 times a week. That\'s unpaid work that you\'re too tired to do.',
  },
  {
    icon: MailWarning,
    title: 'You only find out when the teacher emails you',
    description: '"Just a reminder — please send the form by Friday." It\'s already Friday. Now you\'re scrambling.',
  },
];

export function ForgotPermissionSlipPage() {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        page={PAGE}
        eyebrow="Catches what your inbox buries"
        headline={
          <>
            Forgot the permission slip. <span className="text-sage">Again.</span>
          </>
        }
        subhead="Solenne turns school emails into simple tasks — and reminds you before the next deadline sneaks past."
        primaryCtaLabel="Catch my next deadline"
        secondaryCtaLabel="See how it works"
        previewVariant="deadline"
      />
      <PainPoints
        eyebrow="Sound familiar?"
        heading={
          <>
            It's not that you don't care.<br />
            <span className="text-espresso-50">It's that nothing catches them.</span>
          </>
        }
        pains={deadlinePains}
      />
      <HowItWorks
        eyebrow="How it works"
        heading={
          <>
            From buried in email<br />
            <span className="text-espresso-50">to never missing a deadline</span>
          </>
        }
        steps={deadlineSteps}
      />
      <Features
        eyebrow="Features"
        heading={
          <>
            Built to catch the things<br />
            <span className="text-espresso-50">you keep forgetting</span>
          </>
        }
        features={deadlineFeatures}
      />
      <Pricing page={PAGE} />
      <FAQ page={PAGE} />
      <FinalCTA
        page={PAGE}
        heading="Stop finding out when it's already late."
        subhead="Free for early households. Setup takes a few minutes."
        ctaLabel="Catch my next deadline"
      />
    </MarketingLayout>
  );
}
