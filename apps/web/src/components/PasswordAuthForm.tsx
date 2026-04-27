import { useAuthActions } from "@convex-dev/auth/react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Lock, Mail, MailCheck } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { trackEvent } from "../lib/analytics";
import { buildEmailVerificationRedirectTo } from "../lib/authEmailVerification";
import { getGoogleAuthErrorMessage } from "../lib/authErrors";
import type {
	AuthCompletionTarget,
	AuthRedirectState,
} from "../lib/authRedirectState";
import { buildAuthCompletionRedirectTo } from "../lib/authRedirectState";
import { useAuthSessionPersistence } from "../lib/authSessionPersistence";
import { log } from "../lib/logger";
import { marketingPrivacyUrl, marketingTermsUrl } from "../lib/marketingUrl";
import { useAuthCompletionRedirect } from "../lib/useAuthCompletionRedirect";
import { useResolvedAuthRedirectState } from "../lib/useResolvedAuthRedirectState";
import { BrandMark } from "./BrandMark";

type PasswordAuthFlow = "signIn" | "signUp";
type PasswordAuthEvent = "user_signed_in" | "user_signed_up";
type PasswordAuthLinkTarget = "/sign-in" | "/sign-up";

export type PasswordAuthFormConfig = {
	title: string;
	submitLabel: string;
	submittingLabel: string;
	alternatePrompt: string;
	alternateActionLabel: string;
	alternateActionTo: PasswordAuthLinkTarget;
	flow: PasswordAuthFlow;
	defaultTo: AuthCompletionTarget;
	successEvent: PasswordAuthEvent;
	getErrorMessage: (error: unknown) => string;
	failureLogMessage: string;
};

type PasswordAuthFormProps = {
	config: PasswordAuthFormConfig;
	searchState: AuthRedirectState;
};

function GoogleIcon() {
	return (
		<svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
			<path
				fill="#4285F4"
				d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
			/>
			<path
				fill="#34A853"
				d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
			/>
			<path
				fill="#FBBC05"
				d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
			/>
			<path
				fill="#EA4335"
				d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
			/>
		</svg>
	);
}

function SolenneLogo() {
	return (
		<Link
			to="/"
			preload="intent"
			className="inline-flex items-center gap-2 no-underline"
		>
			<BrandMark className="h-5 w-5" />
			<span className="font-display font-medium tracking-tight text-espresso text-lg">
				Solenne
			</span>
		</Link>
	);
}

export const PasswordAuthForm = ({
	config,
	searchState,
}: PasswordAuthFormProps) => {
	const authRedirectState = useResolvedAuthRedirectState(searchState);
	const { signIn } = useAuthActions();
	const signInRef = useRef(signIn);
	signInRef.current = signIn;
	const { persistence, setPersistence } = useAuthSessionPersistence();
	const { isWaitingForRedirect, beginRedirectWait, cancelRedirectWait } =
		useAuthCompletionRedirect({
			defaultTo: config.defaultTo,
			redirectState: authRedirectState,
		});
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [remember, setRemember] = useState(persistence === "local");
	const [error, setError] = useState<string | null>(null);
	const [info, setInfo] = useState<string | null>(null);
	const [isGoogleLoading, setIsGoogleLoading] = useState(false);
	const [loading, setLoading] = useState(false);

	const isSignIn = config.flow === "signIn";

	useEffect(() => {
		setRemember(persistence === "local");
	}, [persistence]);

	const applySessionPersistence = () => {
		flushSync(() => {
			setPersistence(remember ? "local" : "session");
		});
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setInfo(null);
		setLoading(true);
		let shouldKeepSubmitting = false;
		try {
			applySessionPersistence();
			const result = await signInRef.current("password", {
				email,
				password,
				flow: config.flow,
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: config.defaultTo,
					email,
					redirectState: authRedirectState,
				}),
			});
			if (!result.signingIn) {
				if (!isSignIn) {
					trackEvent("user_signed_up", {
						method: "password",
						verificationRequired: true,
					});
				}
				setInfo(
					isSignIn
						? "Check your email to verify your address before signing in."
						: "Account created. Check your email to verify your address and finish signing in.",
				);
				setLoading(false);
				return;
			}
			trackEvent(config.successEvent, { method: "password" });
			beginRedirectWait();
			shouldKeepSubmitting = true;
		} catch (err) {
			cancelRedirectWait();
			const message = config.getErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			trackEvent("auth_failed", {
				flow: isSignIn ? "password_sign_in" : "password_sign_up",
				source: "password_form",
			});
			log.warn(config.failureLogMessage, { message, rawMessage });
		} finally {
			if (!shouldKeepSubmitting) {
				setLoading(false);
			}
		}
	};

	const handleResendVerification = async () => {
		setError(null);
		setInfo(null);
		setLoading(true);
		try {
			await signIn("password", {
				email,
				flow: "email-verification",
				redirectTo: buildEmailVerificationRedirectTo({
					defaultTo: config.defaultTo,
					email,
					redirectState: authRedirectState,
				}),
			});
			trackEvent("verification_email_resent", { source: "password_form" });
			setInfo("Verification email sent. Check your inbox for a fresh link.");
		} catch (err) {
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError("We couldn't resend the verification email right now.");
			trackEvent("auth_failed", {
				flow: "verification_resend",
				source: "password_form",
			});
			log.warn("Resend verification failed", { rawMessage });
		} finally {
			setLoading(false);
		}
	};

	const handleGoogleSignIn = async () => {
		setError(null);
		setInfo(null);
		setIsGoogleLoading(true);
		try {
			applySessionPersistence();
			trackEvent("google_auth_started", {
				flow: isSignIn ? "sign_in" : "sign_up",
			});
			await signInRef.current("google", {
				redirectTo: buildAuthCompletionRedirectTo(
					config.defaultTo,
					authRedirectState,
				),
			});
		} catch (err) {
			const message = getGoogleAuthErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			trackEvent("auth_failed", {
				flow: isSignIn ? "google_sign_in" : "google_sign_up",
				source: "password_form",
			});
			log.warn(isSignIn ? "Google sign in failed" : "Google sign up failed", {
				message,
				rawMessage,
			});
		} finally {
			setIsGoogleLoading(false);
		}
	};

	const pillLabel = isSignIn ? "Welcome back" : "Get started";
	const heading = isSignIn ? (
		<>
			Sign in to your <span className="text-sage">family inbox</span>
		</>
	) : (
		<>
			Create your <span className="text-sage">family inbox</span>
		</>
	);
	const subtitle = isSignIn
		? "Pick up where you left off — your calendar, to-dos, and extracted items are waiting."
		: "One shared place for school email, calendar, and to-dos — set up in just a few minutes.";
	const submitting = loading || isWaitingForRedirect || isGoogleLoading;

	return (
		<div className="min-h-screen bg-gradient-to-b from-cream via-cream to-oat-light flex flex-col">
			{/* Top bar */}
			<header className="h-16 flex items-center px-6 md:px-8 border-b border-oat/60">
				<SolenneLogo />
			</header>

			{/* Content */}
			<main className="flex-1 flex items-center justify-center px-6 md:px-8 py-12 md:py-16">
				<div className="w-full max-w-md animate-slide-up">
					{/* Welcome */}
					<div className="text-center mb-8">
						<span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sage-light text-sage-dark text-xs font-medium rounded-full mb-5">
							<span className="w-1.5 h-1.5 bg-sage rounded-full" />
							{pillLabel}
						</span>
						<h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-espresso leading-[1.15] m-0">
							{heading}
						</h1>
						<p className="text-sm md:text-base text-espresso-50 mt-3 m-0">
							{subtitle}
						</p>
					</div>

					{/* Card */}
					<div className="bg-surface rounded-2xl border border-oat shadow-md p-6 md:p-8">
						{/* Google sign-in */}
						<button
							type="button"
							onClick={() => void handleGoogleSignIn()}
							disabled={submitting}
							className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 bg-surface border border-oat rounded-xl text-espresso font-medium text-sm hover:bg-surface-hover hover:border-stone transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
						>
							<GoogleIcon />
							{isGoogleLoading
								? "Redirecting to Google…"
								: "Continue with Google"}
						</button>

						{/* Divider */}
						<div className="relative my-6">
							<div className="absolute inset-0 flex items-center">
								<div className="w-full border-t border-oat" />
							</div>
							<div className="relative flex justify-center">
								<span className="bg-surface px-3 text-[11px] text-espresso-50 uppercase tracking-wider font-medium">
									Or with email
								</span>
							</div>
						</div>

						{/* Email / password */}
						<form onSubmit={handleSubmit} className="space-y-4">
							<div>
								<label
									htmlFor="email"
									className="block text-[11px] font-medium text-espresso-75 uppercase tracking-wider mb-2"
								>
									Email
								</label>
								<div className="relative">
									<Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-espresso-50 pointer-events-none" />
									<input
										id="email"
										type="email"
										autoComplete="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="you@example.com"
										required
										className="w-full pl-10 pr-4 py-3 bg-oat-light/50 border border-oat rounded-xl text-sm text-espresso placeholder:text-espresso-50/60 focus:outline-none focus:border-sage focus:bg-surface focus:ring-2 focus:ring-sage-light transition-all"
									/>
								</div>
							</div>

							<div>
								<div className="flex items-center justify-between mb-2">
									<label
										htmlFor="password"
										className="block text-[11px] font-medium text-espresso-75 uppercase tracking-wider"
									>
										Password
									</label>
									{isSignIn ? (
										<button
											type="button"
											className="text-xs text-sage hover:text-sage-dark font-medium bg-transparent border-none cursor-pointer p-0"
										>
											Forgot password?
										</button>
									) : null}
								</div>
								<div className="relative">
									<Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-espresso-50 pointer-events-none" />
									<input
										id="password"
										type={showPassword ? "text" : "password"}
										autoComplete={
											isSignIn ? "current-password" : "new-password"
										}
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										placeholder="Enter your password"
										required
										className="w-full pl-10 pr-10 py-3 bg-oat-light/50 border border-oat rounded-xl text-sm text-espresso placeholder:text-espresso-50/60 focus:outline-none focus:border-sage focus:bg-surface focus:ring-2 focus:ring-sage-light transition-all"
									/>
									<button
										type="button"
										onClick={() => setShowPassword((v) => !v)}
										aria-label={
											showPassword ? "Hide password" : "Show password"
										}
										className="absolute right-3 top-1/2 -translate-y-1/2 text-espresso-50 hover:text-espresso bg-transparent border-none cursor-pointer p-1 rounded-md"
									>
										{showPassword ? (
											<EyeOff className="w-4 h-4" />
										) : (
											<Eye className="w-4 h-4" />
										)}
									</button>
								</div>
							</div>

							{/* Remember me */}
							<label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
								<span className="relative inline-flex items-center justify-center">
									<input
										type="checkbox"
										checked={remember}
										onChange={(e) => setRemember(e.target.checked)}
										className="peer appearance-none w-4 h-4 rounded border border-stone bg-surface checked:bg-sage checked:border-sage focus:outline-none focus:ring-2 focus:ring-sage-light cursor-pointer transition-colors"
									/>
									<svg
										viewBox="0 0 16 16"
										fill="none"
										className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
										aria-hidden="true"
									>
										<path
											d="M3 8.5L6.5 12L13 4.5"
											stroke="currentColor"
											strokeWidth="2"
											strokeLinecap="round"
											strokeLinejoin="round"
										/>
									</svg>
								</span>
								<span className="text-sm text-espresso-75">
									Keep me signed in on this device
								</span>
							</label>

							{error ? (
								<p
									aria-live="polite"
									className="rounded-xl border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]"
								>
									{error}
								</p>
							) : null}

							{info ? (
								<div className="rounded-xl border border-sage-light bg-sage-light/40 px-4 py-3 text-sm text-espresso">
									<div className="flex items-start gap-2">
										<MailCheck
											className="mt-0.5 h-4 w-4 shrink-0 text-sage"
											aria-hidden
										/>
										<p aria-live="polite" className="m-0 leading-6">
											{info}
										</p>
									</div>
									<p className="m-0 mt-2 pl-6 text-xs text-espresso-50">
										Didn't get it?{" "}
										<button
											type="button"
											onClick={() => void handleResendVerification()}
											disabled={loading || email.length === 0}
											className="font-medium text-espresso underline decoration-sage-light underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
										>
											Resend email
										</button>
									</p>
								</div>
							) : null}

							<button
								type="submit"
								disabled={submitting}
								className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-sage text-white font-medium text-sm rounded-xl hover:bg-sage-dark transition-colors cursor-pointer border-none shadow-sm hover:shadow-md mt-2 disabled:cursor-not-allowed disabled:opacity-70"
							>
								{submitting ? (
									config.submittingLabel
								) : (
									<>
										{config.submitLabel}
										<ArrowRight className="w-4 h-4" />
									</>
								)}
							</button>
						</form>

						{/* Switch auth flow */}
						<div className="mt-6 pt-5 border-t border-oat text-center">
							<p className="text-sm text-espresso-75 m-0">
								{config.alternatePrompt}{" "}
								<Link
									to={config.alternateActionTo}
									search={authRedirectState}
									preload="intent"
									className="text-sage hover:text-sage-dark font-semibold no-underline"
								>
									{config.alternateActionLabel}
								</Link>
							</p>
						</div>
					</div>

					{/* Footer legal */}
					<p className="text-center text-xs text-espresso-50 mt-6 leading-relaxed m-0">
						By continuing, you agree to Solenne's{" "}
						<a
							href={marketingTermsUrl()}
							className="text-espresso-75 hover:text-espresso no-underline border-b border-oat hover:border-stone transition-colors"
						>
							Terms
						</a>{" "}
						and{" "}
						<a
							href={marketingPrivacyUrl()}
							className="text-espresso-75 hover:text-espresso no-underline border-b border-oat hover:border-stone transition-colors"
						>
							Privacy Policy
						</a>
						.
					</p>
				</div>
			</main>
		</div>
	);
};
