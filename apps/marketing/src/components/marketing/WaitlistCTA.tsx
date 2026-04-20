import { ArrowRight } from 'lucide-react';
import { useState } from 'react';

export function WaitlistCTA() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <section id="waitlist" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight mb-4">
          Ready to stop managing<br />and start living?
        </h2>
        <p className="text-base text-espresso-50 mb-8 max-w-lg mx-auto">
          Join the waitlist for early access. We'll let you in as soon as a spot opens.
        </p>

        {submitted ? (
          <div className="inline-flex items-center gap-2 px-6 py-4 bg-sage-light text-sage-dark font-medium rounded-xl">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            You're on the list. We'll be in touch.
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (email) setSubmitted(true);
            }}
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="flex-1 px-4 py-3 bg-surface border border-oat rounded-xl text-sm text-espresso placeholder:text-stone focus:outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 transition-all font-[inherit]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium text-sm rounded-xl hover:bg-sage-dark transition-colors cursor-pointer border-none font-[inherit]"
            >
              Join waitlist
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <p className="text-xs text-espresso-50 mt-4">No spam, ever. Unsubscribe anytime.</p>
      </div>
    </section>
  );
}
