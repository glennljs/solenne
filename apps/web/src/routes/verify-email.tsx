import { useAuthActions } from "@convex-dev/auth/react";
import { Button, Card } from "@solenne/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { CheckCircle2, Loader2, MailWarning } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	EmailVerificationCodeInput,
	VERIFICATION_CODE_LENGTH,
} from "../components/EmailVerificationCodeInput";
import { trackEvent } from "../lib/analytics";
import {
	buildEmailVerificationRedirectTo,
	validateEmailVerificationSearch,
} from "../lib/authEmailVerification";
import { log } from "../lib/logger";
import { useAuthCompletionRedirect } from "../lib/useAuthCompletionRedirect";

export const Route = createFileRoute("/verify-email")({
	validateSearch: validateEmailVerificationSearch,
	component: VerifyEmailPage,
});

type Status = "awaiting-code" | "verifying" | "success" | "error";

function VerifyEmailPage() {
	const search = Route.useSearch();
	const { signIn } = useAuthActions();
	const { isAuthenticated } = useConvexAuth();
	const defaultTo = search.next === "onboarding" ? "/onboarding" : "/inbox";
	const { isWaitingForRedirect, beginRedirectWait } = useAuthCompletionRedirect(
		{
			defaultTo,
			redirectState: search,
		},
	);
	const linkVerificationStarted = useRef(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [resending, setResending] = useState(false);
	const [code, setCode] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const hasEmail = Boolean(search.email);
	const hasLinkCredentials = Boolean(search.code && search.email);

	const runVerification = useCallback(
		async (codeToSubmit: string) => {
			if (!search.email) return;
			setSubmitting(true);
			setError(null);
			try {
				const result = await signIn("password", {
					code: codeToSubmit,
					email: search.email,
					flow: "email-verification",
				});
				if (!result.signingIn) {
					trackEvent("email_verification_failed", {
						source: "verify_email_route",
					});
					setError(
						"That code didn't match. Double-check the email we sent, or request a new one.",
					);
					setCode("");
					return;
				}
				trackEvent("email_verification_completed", {
					destination: defaultTo === "/onboarding" ? "onboarding" : "inbox",
				});
				trackEvent("user_signed_in", { method: "email_verification" });
				beginRedirectWait();
			} catch (err) {
				const rawMessage =
					err instanceof Error ? err.message : String(err ?? "");
				setError(
					"That code didn't match. Double-check the email we sent, or request a new one.",
				);
				setCode("");
				trackEvent("email_verification_failed", {
					source: "verify_email_route",
				});
				trackEvent("auth_failed", {
					flow: "email_verification",
					source: "verify_email_route",
				});
				log.warn("Email verification failed", { rawMessage });
			} finally {
				setSubmitting(false);
			}
		},
		[beginRedirectWait, defaultTo, search.email, signIn],
	);

	useEffect(() => {
		if (linkVerificationStarted.current || isAuthenticated) return;
		if (!search.code || !search.email) return;

		linkVerificationStarted.current = true;
		void runVerification(search.code);
	}, [isAuthenticated, runVerification, search.code, search.email]);

	const handleResend = async () => {
		if (!search.email) {
			setError("This verification link is missing the account email.");
			return;
		}

		setError(null);
		setInfo(null);
		setResending(true);
		setCode("");
		try {
			await signIn("password", {
				email: search.email,
				flow: "email-verification",
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo,
					email: search.email,
					redirectState: search,
				}),
			});
			trackEvent("verification_email_resent", {
				source: "verify_email_route",
			});
			setInfo("We sent a fresh code to your inbox. It expires in 15 minutes.");
		} catch (err) {
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError("We couldn't resend the verification email right now.");
			trackEvent("auth_failed", {
				flow: "verification_resend",
				source: "verify_email_route",
			});
			log.warn("Resend verification from route failed", { rawMessage });
		} finally {
			setResending(false);
		}
	};

	const handleManualSubmit = (override?: string) => {
		const submission = (override ?? code).replace(/\D+/g, "");
		if (submission.length !== VERIFICATION_CODE_LENGTH) {
			setError(
				`Enter the ${VERIFICATION_CODE_LENGTH}-digit code from your email.`,
			);
			return;
		}
		void runVerification(submission);
	};

	const status: Status = isWaitingForRedirect
		? "success"
		: hasLinkCredentials && !error
			? "verifying"
			: hasEmail
				? "awaiting-code"
				: "error";

	const fallbackLinkTo = defaultTo === "/onboarding" ? "/sign-up" : "/sign-in";
	const fallbackLinkLabel =
		fallbackLinkTo === "/sign-up" ? "sign up" : "sign in";

	const { title, body } = getStatusCopy({ status, error });

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(129,151,126,0.12),transparent_34%),linear-gradient(180deg,rgba(251,248,241,1),rgba(255,255,255,1))]">
			<div className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-5 py-10 md:px-8">
				<Card padding="lg" className="w-full max-w-xl">
					<StatusBadge status={status} />
					<h1 className="mt-4 font-[var(--ui-font-display)] text-3xl leading-tight text-[var(--ui-color-espresso)]">
						{title}
					</h1>
					<p className="mt-3 text-sm leading-6 text-[var(--ui-color-espresso-50)]">
						{body}
					</p>
					{search.email ? (
						<p className="mt-2 text-sm font-medium text-[var(--ui-color-espresso)]">
							{search.email}
						</p>
					) : null}

					{status === "awaiting-code" ? (
						<form
							className="mt-7"
							onSubmit={(event) => {
								event.preventDefault();
								handleManualSubmit();
							}}
						>
							<EmailVerificationCodeInput
								autoFocus
								value={code}
								onChange={(next) => {
									setCode(next);
									if (error) setError(null);
								}}
								onComplete={(complete) => handleManualSubmit(complete)}
								disabled={submitting || resending}
								hasError={Boolean(error)}
							/>
							<p className="mt-3 text-xs text-espresso-50">
								The code expires 15 minutes after it was sent.
							</p>

							{error ? (
								<p
									aria-live="polite"
									className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]"
								>
									{error}
								</p>
							) : null}
							{info ? (
								<p
									aria-live="polite"
									className="mt-4 rounded-xl border border-sage-light bg-sage-light/40 px-4 py-3 text-sm text-espresso"
								>
									{info}
								</p>
							) : null}

							<Button
								type="submit"
								className="mt-5 w-full"
								disabled={
									submitting ||
									resending ||
									code.replace(/\D+/g, "").length !== VERIFICATION_CODE_LENGTH
								}
							>
								{submitting ? "Verifying…" : "Verify email"}
							</Button>

							<div className="mt-4 flex items-center justify-between text-xs text-espresso-50">
								<span>Didn't get a code?</span>
								<button
									type="button"
									onClick={() => void handleResend()}
									disabled={resending || submitting}
									className="font-semibold text-espresso underline decoration-sage-light underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
								>
									{resending ? "Sending…" : "Resend code"}
								</button>
							</div>
						</form>
					) : null}

					{status === "error" ? (
						<>
							{info ? (
								<p
									aria-live="polite"
									className="mt-5 rounded-[1rem] border border-[color-mix(in_srgb,var(--ui-color-sage)_25%,white)] bg-[color-mix(in_srgb,var(--ui-color-sage)_10%,white)] px-4 py-3 text-sm text-[var(--ui-color-espresso)]"
								>
									{info}
								</p>
							) : null}
							<div className="mt-6 flex flex-wrap items-center gap-3">
								<Button
									type="button"
									onClick={() => void handleResend()}
									disabled={resending || !search.email}
								>
									{resending ? "Sending…" : "Resend verification email"}
								</Button>
								<Link
									to={fallbackLinkTo}
									search={{
										postAuth: search.postAuth,
										invite: search.invite,
										inviteStatus: search.inviteStatus,
									}}
									preload="intent"
									className="text-sm font-semibold text-[var(--ui-color-espresso)] underline decoration-[color-mix(in_srgb,var(--ui-color-sage)_35%,white)] underline-offset-4"
								>
									Back to {fallbackLinkLabel}
								</Link>
							</div>
						</>
					) : null}
				</Card>
			</div>
		</div>
	);
}

function getStatusCopy({
	status,
	error,
}: {
	status: Status;
	error: string | null;
}): { title: string; body: string } {
	if (status === "success") {
		return {
			title: "Email verified",
			body: "Signing you in now — hang tight.",
		};
	}
	if (status === "verifying") {
		return {
			title: "Verifying your email",
			body: "This only takes a second.",
		};
	}
	if (status === "awaiting-code") {
		return {
			title: `Enter your ${VERIFICATION_CODE_LENGTH}-digit code`,
			body: "We sent a code to the email below. You can also tap the link in the email instead.",
		};
	}
	return {
		title: "This verification link is incomplete",
		body:
			error ??
			"The link is missing the details we need. Request a fresh verification email below.",
	};
}

function StatusBadge({ status }: { status: Status }) {
	if (status === "success") {
		return (
			<div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ui-color-sage)_30%,white)] bg-[color-mix(in_srgb,var(--ui-color-sage)_12%,white)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-sage)]">
				<CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
				Verified
			</div>
		);
	}
	if (status === "verifying") {
		return (
			<div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ui-color-sage)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-sage)_6%,white)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-sage)]">
				<Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
				Verifying
			</div>
		);
	}
	if (status === "awaiting-code") {
		return (
			<div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ui-color-sage)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-sage)_6%,white)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-sage)]">
				<span className="h-1.5 w-1.5 rounded-full bg-[var(--ui-color-sage)]" />
				Code sent
			</div>
		);
	}
	return (
		<div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_25%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-type-deadline)]">
			<MailWarning className="h-3.5 w-3.5" aria-hidden />
			Link invalid
		</div>
	);
}
