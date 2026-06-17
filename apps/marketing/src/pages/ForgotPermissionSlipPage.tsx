import { AlertTriangle, MailWarning } from 'lucide-react';
import { FAQ } from '@/components/marketing/FAQ';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Hero } from '@/components/marketing/Hero';
import { HowItWorks, deadlineSteps } from '@/components/marketing/HowItWorks';
import { PainPoints, type PainPoint } from '@/components/marketing/PainPoints';
import { Reviews } from '@/components/marketing/Reviews';
import { MarketingLayout } from '@/components/shared/MarketingLayout';

const PAGE = 'forgot_permission_slip' as const;

const deadlinePains: PainPoint[] = [
  {
    icon: AlertTriangle,
    title: 'Buried in email',
    description: 'Important dates hide in paragraph 3 of a 10-paragraph newsletter. You only find them when it\'s too late.',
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
      <Reviews
        heading={
          <>
            Parents who used to forget<br />
            <span className="text-espresso-50">and now never do</span>
          </>
        }
      />
      <FAQ background="cream" />
      <FinalCTA
        page={PAGE}
        heading="Stop finding out when it's already late."
        subhead="Start with a 14-day free trial. Setup takes a few minutes."
        ctaLabel="Catch my next deadline"
        background="tint"
      />
    </MarketingLayout>
  );
}
