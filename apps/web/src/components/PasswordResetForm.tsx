import { useAuthActions } from "@convex-dev/auth/react";
import { Button } from "@solenne/ui";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { trackEvent } from "../lib/analytics";
import {
	buildPasswordResetRedirectTo,
	type PasswordResetSearch,
} from "../lib/authPasswordReset";
import { useAuthCompletionRedirect } from "../lib/useAuthCompletionRedirect";
import { useResolvedAuthRedirectState } from "../lib/useResolvedAuthRedirectState";
import { BrandMark } from "./BrandMark";
import {
	EmailVerificationCodeInput,
	VERIFICATION_CODE_LENGTH,
} from "./EmailVerificationCodeInput";
import { PasswordAuthLegalFooter } from "./PasswordAuthLegalFooter";

const RESEND_COOLDOWN_SECONDS = 60;

type PasswordResetFormProps = {
	searchState: PasswordResetSearch;
};

const AuthLogo = () => (
	<Link
		to="/"
		preload="intent"
		className="inline-flex items-center gap-2 no-underline"
	>
		<BrandMark className="h-5 w-5" />
		<span className="font-display text-lg font-medium tracking-tight text-espresso">
			Solenne
		</span>
	</Link>
);

const PasswordField = ({
	autoComplete,
	id,
	label,
	onChange,
	show,
	value,
}: {
	autoComplete: "new-password";
	id: string;
	label: string;
	onChange: (value: string) => void;
	show: boolean;
	value: string;
}) => (
	<div>
		<label
			htmlFor={id}
			className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-espresso-75"
		>
			{label}
		</label>
		<input
			id={id}
			type={show ? "text" : "password"}
			autoComplete={autoComplete}
			minLength={8}
			required
			value={value}
			onChange={(event) => onChange(event.target.value)}
			className="w-full rounded-xl border border-oat bg-oat-light/50 px-4 py-3 pr-11 text-sm text-espresso transition-all placeholder:text-espresso-50/60 focus:border-sage focus:bg-surface focus:outline-none focus:ring-2 focus:ring-sage-light"
		/>
	</div>
);

export const PasswordResetForm = ({ searchState }: PasswordResetFormProps) => {
	const redirectState = useResolvedAuthRedirectState(searchState);
	const { signIn } = useAuthActions();
	const { isWaitingForRedirect, beginRedirectWait, cancelRedirectWait } =
		useAuthCompletionRedirect({ defaultTo: "/inbox", redirectState });
	const [email, setEmail] = useState(searchState.email ?? "");
	const [requestedEmail, setRequestedEmail] = useState(
		searchState.code && searchState.email ? searchState.email : null,
	);
	const [code, setCode] = useState(searchState.code?.replace(/\D+/g, "") ?? "");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [showPasswords, setShowPasswords] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [cooldownUntil, setCooldownUntil] = useState(0);
	const [now, setNow] = useState(Date.now());

	useEffect(() => {
		if (cooldownUntil <= Date.now()) return;
		const interval = window.setInterval(() => setNow(Date.now()), 1000);
		return () => window.clearInterval(interval);
	}, [cooldownUntil]);

	const cooldownSeconds = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
	const isCompleting = requestedEmail !== null;
	const normalizedEmail = email.trim();
	const codeIsComplete = code.length === VERIFICATION_CODE_LENGTH;
	const canSubmitPassword =
		codeIsComplete && newPassword.length >= 8 && confirmation.length >= 8;
	const genericRequestMessage = useMemo(
		() =>
			requestedEmail
				? `If an email and password account exists for ${requestedEmail}, a ${VERIFICATION_CODE_LENGTH}-digit code is on its way.`
				: "",
		[requestedEmail],
	);

	const requestReset = async (source: "initial" | "resend") => {
		const targetEmail = (requestedEmail ?? normalizedEmail).trim();
		if (!targetEmail) {
			setError("Enter the email you use for Solenne.");
			return;
		}
		setLoading(true);
		setError(null);
		try {
			await signIn("password", {
				email: targetEmail,
				flow: "reset",
				redirectTo: buildPasswordResetRedirectTo({
					email: targetEmail,
					redirectState,
				}),
			});
		} catch {
			// Account and provider state intentionally share the success surface.
		}
		setRequestedEmail(targetEmail);
		setCode("");
		setCooldownUntil(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
		setNow(Date.now());
		trackEvent("password_recovery_requested", { surface: "web", source });
		setLoading(false);
	};

	const handleRequest = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		void requestReset("initial");
	};

	const handleCompletion = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!requestedEmail || !codeIsComplete) {
			setError(
				`Enter the ${VERIFICATION_CODE_LENGTH}-digit code from your email.`,
			);
			return;
		}
		if (newPassword.length < 8) {
			setError("Use a password with at least 8 characters.");
			return;
		}
		if (newPassword !== confirmation) {
			setError("The new passwords do not match.");
			return;
		}

		setLoading(true);
		setError(null);
		try {
			const result = await signIn("password", {
				email: requestedEmail,
				code,
				newPassword,
				flow: "reset-verification",
			});
			if (!result.signingIn) throw new Error("Could not verify code");
			trackEvent("password_recovery_completed", {
				surface: "web",
				destination:
					redirectState.postAuth === "onboarding" ? "onboarding" : "inbox",
			});
			beginRedirectWait();
		} catch (caught) {
			cancelRedirectWait();
			const message = caught instanceof Error ? caught.message : "";
			setError(
				message.includes("TooManyFailedAttempts") || message.includes("rate")
					? "Too many attempts. Wait a few minutes, then request a new code."
					: "That code is invalid or has expired. Request a fresh code and try again.",
			);
			setCode("");
			trackEvent("password_recovery_failed", {
				surface: "web",
				stage: "verification",
			});
			setLoading(false);
		}
	};

	const busy = loading || isWaitingForRedirect;

	return (
		<div className="min-h-screen bg-gradient-to-b from-cream via-cream to-oat-light ph-no-capture">
			<header className="flex h-16 items-center border-b border-oat/60 px-6 md:px-8">
				<AuthLogo />
			</header>
			<main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6 py-12 md:px-8 md:py-16">
				<div className="w-full max-w-md animate-slide-up">
					<div className="mb-8 text-center">
						<div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
							{isCompleting ? (
								<KeyRound className="h-5 w-5" />
							) : (
								<Mail className="h-5 w-5" />
							)}
						</div>
						<h1 className="m-0 font-display text-3xl text-espresso">
							{isCompleting ? "Choose a new password" : "Reset your password"}
						</h1>
						<p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-espresso-50">
							{isCompleting
								? genericRequestMessage
								: "We’ll email you a secure code and link. Apple or Google accounts should continue with their original sign-in method."}
						</p>
					</div>

					<div className="rounded-2xl border border-oat bg-surface p-6 shadow-md md:p-8">
						{isCompleting ? (
							<form className="space-y-5" onSubmit={handleCompletion}>
								<div>
									<span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-espresso-75">
										{VERIFICATION_CODE_LENGTH}-digit code
									</span>
									<EmailVerificationCodeInput
										ariaLabel="Password reset code"
										autoFocus={!searchState.code}
										disabled={busy}
										hasError={Boolean(error)}
										onChange={(next) => {
											setCode(next);
											if (error) setError(null);
										}}
										value={code}
									/>
								</div>
								<div className="relative space-y-4">
									<PasswordField
										autoComplete="new-password"
										id="new-password"
										label="New password"
										onChange={setNewPassword}
										show={showPasswords}
										value={newPassword}
									/>
									<PasswordField
										autoComplete="new-password"
										id="confirm-password"
										label="Confirm new password"
										onChange={setConfirmation}
										show={showPasswords}
										value={confirmation}
									/>
									<button
										type="button"
										onClick={() => setShowPasswords((visible) => !visible)}
										className="absolute right-3 top-8 rounded-md p-1 text-espresso-50 hover:text-espresso"
										aria-label={
											showPasswords ? "Hide passwords" : "Show passwords"
										}
									>
										{showPasswords ? (
											<EyeOff className="h-4 w-4" />
										) : (
											<Eye className="h-4 w-4" />
										)}
									</button>
								</div>
								{error ? (
									<p
										aria-live="polite"
										className="m-0 rounded-xl border border-type-deadline/25 bg-type-deadline/5 px-4 py-3 text-sm text-type-deadline"
									>
										{error}
									</p>
								) : null}
								<Button
									type="submit"
									className="w-full"
									disabled={busy || !canSubmitPassword}
								>
									{busy ? "Updating password…" : "Update password"}
								</Button>
								<div className="flex items-center justify-between gap-3 text-xs text-espresso-50">
									<span>Didn’t get a code?</span>
									<button
										type="button"
										disabled={busy || cooldownSeconds > 0}
										onClick={() => void requestReset("resend")}
										className="font-semibold text-sage disabled:opacity-50"
									>
										{cooldownSeconds > 0
											? `Resend in ${cooldownSeconds}s`
											: "Resend code"}
									</button>
								</div>
							</form>
						) : (
							<form className="space-y-5" onSubmit={handleRequest}>
								<div>
									<label
										htmlFor="reset-email"
										className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-espresso-75"
									>
										Email
									</label>
									<input
										id="reset-email"
										type="email"
										autoComplete="email"
										required
										value={email}
										onChange={(event) => setEmail(event.target.value)}
										placeholder="you@example.com"
										className="w-full rounded-xl border border-oat bg-oat-light/50 px-4 py-3 text-sm text-espresso transition-all placeholder:text-espresso-50/60 focus:border-sage focus:bg-surface focus:outline-none focus:ring-2 focus:ring-sage-light"
									/>
								</div>
								{error ? (
									<p
										aria-live="polite"
										className="m-0 rounded-xl border border-type-deadline/25 bg-type-deadline/5 px-4 py-3 text-sm text-type-deadline"
									>
										{error}
									</p>
								) : null}
								<Button
									type="submit"
									className="w-full"
									disabled={busy || normalizedEmail.length === 0}
								>
									{busy ? "Sending code…" : "Send reset code"}
								</Button>
							</form>
						)}

						<div className="mt-6 border-t border-oat pt-5 text-center">
							{isWaitingForRedirect ? (
								<p className="m-0 inline-flex items-center gap-2 text-sm font-medium text-sage-dark">
									<CheckCircle2 className="h-4 w-4" />
									Password updated. Signing you in…
								</p>
							) : (
								<Link
									to="/sign-in"
									search={redirectState}
									className="text-sm font-semibold text-sage no-underline hover:text-sage-dark"
								>
									Back to sign in
								</Link>
							)}
						</div>
					</div>
					<PasswordAuthLegalFooter />
				</div>
			</main>
		</div>
	);
};
