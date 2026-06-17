import { Newspaper, EyeOff } from 'lucide-react';
import { FAQ } from '@/components/marketing/FAQ';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { Hero } from '@/components/marketing/Hero';
import { HowItWorks, deadlineSteps } from '@/components/marketing/HowItWorks';
import { PainPoints, type PainPoint } from '@/components/marketing/PainPoints';
import { Reviews } from '@/components/marketing/Reviews';
import { MarketingLayout } from '@/components/shared/MarketingLayout';

const PAGE = 'buried_in_paragraph_6' as const;

const buriedParagraphPains: PainPoint[] = [
  {
    icon: Newspaper,
    title: 'A 1,247-word newsletter for one date',
    description: 'Paragraph 1: warm greeting. Paragraph 6: Wednesday deadline. Paragraph 9: "as always, thank you." You needed one sentence. You got nine paragraphs.',
  },
  {
    icon: EyeOff,
    title: 'You skim — and the date is exactly where you stopped reading',
    description: 'The permission slip is mentioned once, between the art mural update and a note about the cafeteria. By Wednesday morning, you wish you\'d kept reading.',
  },
];

export function BuriedInParagraph6Page() {
  return (
    <MarketingLayout page={PAGE}>
      <Hero
        page={PAGE}
        eyebrow="We read every line of every email"
        headline={
          <>
            The date was in <span className="text-sage">paragraph 6.</span>
          </>
        }
        subhead="School newsletters bury the one thing that matters between nine paragraphs that don't. Solenne reads every line — and surfaces only the dates, forms, and fees onto your shared family calendar."
        primaryCtaLabel="Start free trial"
        secondaryCtaLabel="See how it works"
        previewVariant="default"
      />
      <PainPoints
        eyebrow="Sound familiar?"
        heading={
          <>
            The important sentence is always<br />
            <span className="text-espresso-50">somewhere you stopped reading.</span>
          </>
        }
        pains={buriedParagraphPains}
      />
      <HowItWorks
        eyebrow="How it works"
        heading={
          <>
            From wall of text<br />
            <span className="text-espresso-50">to one clean to-do</span>
          </>
        }
        steps={deadlineSteps}
      />
      <Reviews
        heading={
          <>
            They stopped reading every line<br />
            <span className="text-espresso-50">so they never miss one</span>
          </>
        }
      />
      <FAQ background="cream" />
      <FinalCTA
        page={PAGE}
        heading="Stop skimming. Start signing on time."
        subhead="Start with a 14-day free trial. Setup takes a few minutes."
        ctaLabel="Start free trial"
        background="tint"
      />
    </MarketingLayout>
  );
}
