import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export type Review = {
  /** The testimonial body. */
  quote: string;
  /** Reviewer's display name. */
  name: string;
  /** Short context line, e.g. "Mom of 3 · Austin, TX". */
  context: string;
};

// NOTE: These are illustrative testimonials created for pre-launch design and
// are not real customer reviews.
const defaultReviews: Review[] = [
  {
    quote:
      'The Tuesday newsletter is always three screens long and the one date I need is buried in the middle. Now it just shows up on our calendar. I genuinely stopped reading those emails line by line.',
    name: 'Priya N.',
    context: 'Mom of 2 · Austin, TX',
  },
  {
    quote:
      'A teacher sent the field trip details as a photo of a flyer. I forwarded it half-expecting nothing — and it pulled out the date, the $12 fee, and the permission slip deadline. That sold me.',
    name: 'Marcus B.',
    context: 'Dad of 1 · Portland, OR',
  },
  {
    quote:
      'My ex and I were double-booking and dropping things constantly. Now we share one calendar and each item is assigned to whoever has it that week. The handoff finally stopped being a fight.',
    name: 'Anonymous',
    context: 'Co-parent of 2 · Denver, CO',
  },
  {
    quote:
      'I used to remember the permission slip at 11pm the night it was already due. Solenne nudges me the evening before, every time. We have not missed one this whole semester.',
    name: 'Hannah C.',
    context: 'Mom of 3 · Seattle, WA',
  },
  {
    quote:
      'Three kids, two schools, a soccer league and a swim team. The amount of email is unreal. Having every fee and date land in one place is the only reason I feel on top of it.',
    name: 'Olu A.',
    context: 'Dad of 3 · Houston, TX',
  },
  {
    quote:
      'I added our nanny to the household so she sees pickup changes and early-release days without me having to text her a screenshot every morning. She loves it as much as I do.',
    name: 'Rebecca S.',
    context: 'Working mom · Chicago, IL',
  },
  {
    quote:
      'The coach emails practice changes at the worst possible times. Now those go straight onto the family calendar too, so my husband sees the new time even if I missed the email.',
    name: 'Tara W.',
    context: 'Mom of 2 · Nashville, TN',
  },
  {
    quote:
      'I was worried it would just dump random stuff on my calendar. It does not — everything lands in a review queue first and I approve it with one tap. I am still in control, it just removed the typing.',
    name: 'Anonymous',
    context: 'Dad of 2 · Atlanta, GA',
  },
  {
    quote:
      'Picture day outfit, $5 here, $10 there, the bake sale, the form. None of it is hard on its own — it is the volume. This is the first thing that actually catches all of it for me.',
    name: 'Sofia M.',
    context: 'Mom of 4 · Phoenix, AZ',
  },
];

function Stars() {
  return (
    <div className="flex items-center gap-0.5 mb-4" aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className="w-4 h-4 fill-type-payment text-type-payment" />
      ))}
    </div>
  );
}

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="flex h-full flex-col bg-surface rounded-xl border border-oat p-6 md:p-7 hover:shadow-md hover:border-stone transition-all">
      <Stars />
      <blockquote className="flex-1 m-0">
        <p className="text-sm text-espresso-75 leading-relaxed m-0">{review.quote}</p>
      </blockquote>

      <figcaption className="flex items-center gap-3 mt-6 pt-5 border-t border-oat">
        <div className="w-9 h-9 rounded-full bg-sage-light flex items-center justify-center shrink-0">
          <span className="text-xs font-semibold text-sage-dark">{initials(review.name)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-espresso m-0 truncate">{review.name}</p>
          <p className="text-xs text-espresso-50 m-0 truncate">{review.context}</p>
        </div>
      </figcaption>
    </figure>
  );
}

type ReviewsProps = {
  eyebrow?: string;
  heading?: ReactNode;
  subhead?: ReactNode;
  reviews?: Review[];
};

export function Reviews({
  eyebrow = 'Loved by busy families',
  heading = (
    <>
      The families who needed this most<br />
      <span className="text-espresso-50">are the ones who stopped worrying</span>
    </>
  ),
  subhead = 'Parents, co-parents, and caregivers using Solenne to keep the whole household on the same page.',
  reviews = defaultReviews,
}: ReviewsProps = {}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(1);
  const [activePage, setActivePage] = useState(0);

  // Recompute paging from actual layout so it stays correct across breakpoints
  // (1 card on mobile, 2 on tablet, 3 on desktop) without hardcoding counts.
  const sync = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const pages = Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
    setPageCount(pages);
    setActivePage(Math.round(el.scrollLeft / el.clientWidth));
  }, []);

  useEffect(() => {
    sync();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      el.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [sync]);

  const scrollByPage = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  const scrollToPage = (page: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: page * el.clientWidth, behavior: 'smooth' });
  };

  const atStart = activePage <= 0;
  const atEnd = activePage >= pageCount - 1;

  return (
    <section id="reviews" className="scroll-mt-16 py-16 md:py-24 bg-oat-light/50">
      <div className="max-w-6xl mx-auto px-6 md:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10 md:mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-sage uppercase tracking-wider mb-3">{eyebrow}</p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight">
              {heading}
            </h2>
            <p className="text-base text-espresso-50 leading-relaxed mt-4 mb-0">{subhead}</p>
          </div>

          {/* Aggregate social proof + carousel controls */}
          <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-oat">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-type-payment text-type-payment" />
                ))}
              </div>
              <span className="text-sm font-medium text-espresso">4.9</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByPage(-1)}
                disabled={atStart}
                aria-label="Previous reviews"
                className="w-9 h-9 rounded-full bg-surface border border-oat flex items-center justify-center text-espresso-75 hover:border-stone hover:text-espresso disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByPage(1)}
                disabled={atEnd}
                aria-label="Next reviews"
                className="w-9 h-9 rounded-full bg-surface border border-oat flex items-center justify-center text-espresso-75 hover:border-stone hover:text-espresso disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scroll-snap track: 1 card on mobile, 2 on tablet, 3 on desktop */}
        <div
          ref={trackRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 -mx-6 px-6 md:mx-0 md:px-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {reviews.map((review, i) => (
            <div
              key={i}
              className="snap-start shrink-0 basis-[85%] sm:basis-[calc(50%-12px)] lg:basis-[calc(33.333%-16px)]"
            >
              <ReviewCard review={review} />
            </div>
          ))}
        </div>

        {/* Dot indicators */}
        {pageCount > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollToPage(i)}
                aria-label={`Go to review group ${i + 1}`}
                aria-current={i === activePage}
                className={`h-2 rounded-full transition-all ${
                  i === activePage ? 'w-6 bg-sage' : 'w-2 bg-stone hover:bg-espresso-50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
