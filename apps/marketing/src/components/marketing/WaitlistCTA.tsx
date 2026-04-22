import { useMutation } from 'convex/react';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../../../../convex/_generated/api';
import {
  captureMarketingCtaClick,
  captureWaitlistDuplicate,
  captureWaitlistJoinFailed,
  captureWaitlistJoined,
  captureWaitlistManualFallbackClick,
  captureWaitlistUnavailableViewed,
} from '../../posthog';

const waitlistEnabled = Boolean(import.meta.env.VITE_CONVEX_URL);

export function WaitlistCTA() {
  return (
    <section id="waitlist" className="py-24 md:py-32 bg-oat-light/50">
      <div className="max-w-2xl mx-auto px-6 md:px-8 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-medium text-espresso tracking-tight mb-4">
          Ready to stop managing<br />and start living?
        </h2>
        <p className="text-base text-espresso-50 mb-8 max-w-lg mx-auto">
          Join the waitlist for early access. We'll let you in as soon as a spot opens.
        </p>

        {waitlistEnabled ? <WaitlistForm /> : <WaitlistUnavailable />}

        <p className="text-xs text-espresso-50 mt-4">No spam, ever. Unsubscribe anytime.</p>
      </div>
    </section>
  );
}

type FormStatus =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; message: string }
  | { kind: 'already'; message: string }
  | { kind: 'error'; message: string };

function WaitlistForm() {
  const joinWaitlist = useMutation(api.waitlist.joinWaitlist);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email || status.kind === 'loading') return;

      setStatus({ kind: 'loading' });

      try {
        const result = await joinWaitlist({ email, hookVariant: 'default' });
        if (!result.joined) {
          captureWaitlistDuplicate({ email });
          setStatus({ kind: 'already', message: result.message });
          inputRef.current?.focus();
          return;
        }

        captureWaitlistJoined({ email });
        setStatus({ kind: 'success', message: result.message });
      } catch (submitError) {
        const reason =
          submitError instanceof Error
            ? submitError.message
            : 'Something went wrong. Please try again.';
        captureWaitlistJoinFailed({ reason });
        setStatus({ kind: 'error', message: reason });
        inputRef.current?.focus();
      }
    },
    [email, joinWaitlist, status.kind],
  );

  if (status.kind === 'success') {
    return (
      <div className="inline-flex items-center gap-2 px-6 py-4 bg-sage-light text-sage-dark font-medium rounded-xl">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        {status.message}
      </div>
    );
  }

  const loading = status.kind === 'loading';

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
      >
        <input
          ref={inputRef}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status.kind === 'error' || status.kind === 'already') {
              setStatus({ kind: 'idle' });
            }
          }}
          placeholder="you@example.com"
          required
          disabled={loading}
          aria-invalid={status.kind === 'error'}
          aria-label="Email address"
          className="flex-1 px-4 py-3 bg-surface border border-oat rounded-xl text-sm text-espresso placeholder:text-stone focus:outline-none focus:border-sage focus:ring-2 focus:ring-sage/20 transition-all font-[inherit] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium text-sm rounded-xl hover:bg-sage-dark transition-colors cursor-pointer border-none font-[inherit] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-sage"
        >
          {loading ? 'Joining...' : 'Join waitlist'}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      {status.kind === 'error' && (
        <div
          role="alert"
          className="mt-4 mx-auto max-w-md inline-flex items-start gap-2 px-4 py-3 bg-[#dc2626]/6 border border-[#dc2626]/15 rounded-xl text-sm text-[#b42318] text-left"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{status.message}</span>
        </div>
      )}

      {status.kind === 'already' && (
        <div
          role="status"
          className="mt-4 mx-auto max-w-md inline-flex items-start gap-2 px-4 py-3 bg-oat-light border border-oat rounded-xl text-sm text-espresso-75 text-left"
        >
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{status.message}</span>
        </div>
      )}
    </>
  );
}

function WaitlistUnavailable() {
  useEffect(() => {
    captureWaitlistUnavailableViewed();
  }, []);

  return (
    <div className="mx-auto max-w-md rounded-xl border border-oat bg-surface px-6 py-5 text-left">
      <p className="font-medium text-espresso m-0">
        Waitlist signup is temporarily unavailable.
      </p>
      <p className="mt-2 text-sm text-espresso-50 m-0">
        To join manually, email{' '}
        <a
          href="mailto:solenneapp@gmail.com?subject=Solenne%20Waitlist"
          onClick={() => {
            captureMarketingCtaClick({
              page: 'home',
              location: 'waitlist_unavailable',
              target: 'manual_fallback_email',
            });
            captureWaitlistManualFallbackClick();
          }}
          className="text-sage underline decoration-sage/30 underline-offset-4"
        >
          solenneapp@gmail.com
        </a>
        .
      </p>
    </div>
  );
}
