import { useAuthActions } from "@convex-dev/auth/react";
import { Button, Card } from "@solenne/ui";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { CheckCircle2, Loader2, MailWarning } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

type Status = "verifying" | "success" | "error";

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
	const verificationStarted = useRef(false);
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [resending, setResending] = useState(false);

	useEffect(() => {
		if (verificationStarted.current || isAuthenticated) return;
		if (!search.code || !search.email) return;

		verificationStarted.current = true;
		void signIn("password", {
			code: search.code,
			email: search.email,
			flow: "email-verification",
		})
			.then((result) => {
				if (!result.signingIn) {
					trackEvent("email_verification_failed", {
						source: "verify_email_route",
					});
					setError(
						"This verification link is invalid or expired. Request a new one below.",
					);
					return;
				}
				trackEvent("email_verification_completed", {
					destination: defaultTo === "/onboarding" ? "onboarding" : "inbox",
				});
				trackEvent("user_signed_in", { method: "email_verification" });
				beginRedirectWait();
			})
			.catch((err) => {
				const rawMessage =
					err instanceof Error ? err.message : String(err ?? "");
				setError(
					"This verification link is invalid or expired. Request a new one below.",
				);
				trackEvent("email_verification_failed", {
					source: "verify_email_route",
				});
				trackEvent("auth_failed", {
					flow: "email_verification",
					source: "verify_email_route",
				});
				log.warn("Email verification failed", { rawMessage });
			});
	}, [
		beginRedirectWait,
		defaultTo,
		isAuthenticated,
		search.code,
		search.email,
		signIn,
	]);

	const handleResend = async () => {
		if (!search.email) {
			setError("This verification link is missing the account email.");
			return;
		}

		setError(null);
		setInfo(null);
		setResending(true);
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
			setInfo("Verification email sent. Check your inbox for a fresh link.");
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

	const hasCredentials = Boolean(search.code && search.email);
	const status: Status = isWaitingForRedirect
		? "success"
		: error
			? "error"
			: hasCredentials
				? "verifying"
				: "error";

	const fallbackLinkTo = defaultTo === "/onboarding" ? "/sign-up" : "/sign-in";
	const fallbackLinkLabel =
		fallbackLinkTo === "/sign-up" ? "sign up" : "sign in";

	const { title, body } = getStatusCopy({
		status,
		hasCredentials,
		error,
	});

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
						<p className="mt-2 text-sm text-[var(--ui-color-espresso)]">
							{search.email}
						</p>
					) : null}
					{info ? (
						<p
							aria-live="polite"
							className="mt-5 rounded-[1rem] border border-[color-mix(in_srgb,var(--ui-color-sage)_25%,white)] bg-[color-mix(in_srgb,var(--ui-color-sage)_10%,white)] px-4 py-3 text-sm text-[var(--ui-color-espresso)]"
						>
							{info}
						</p>
					) : null}
					{status === "error" ? (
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
					) : null}
				</Card>
			</div>
		</div>
	);
}

function getStatusCopy({
	status,
	hasCredentials,
	error,
}: {
	status: Status;
	hasCredentials: boolean;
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
	if (hasCredentials) {
		return {
			title: "We couldn't verify this link",
			body:
				error ??
				"The link is invalid or expired. Request a fresh one and try again.",
		};
	}
	return {
		title: "This verification link is incomplete",
		body: "The link is missing the details we need. Request a fresh verification email below.",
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
	return (
		<div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_25%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-type-deadline)]">
			<MailWarning className="h-3.5 w-3.5" aria-hidden />
			Link invalid
		</div>
	);
}
