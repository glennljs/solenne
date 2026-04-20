import { useAuthActions } from "@convex-dev/auth/react";
import { Badge, Button, Card } from "@solenne/ui";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { trackEvent } from "../lib/analytics";
import type {
	AuthCompletionTarget,
	AuthRedirectState,
} from "../lib/authRedirectState";
import { log } from "../lib/logger";
import { useAuthCompletionRedirect } from "../lib/useAuthCompletionRedirect";
import { useResolvedAuthRedirectState } from "../lib/useResolvedAuthRedirectState";
import { AuthField } from "./AuthField";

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

export const PasswordAuthForm = ({
	config,
	searchState,
}: PasswordAuthFormProps) => {
	const authRedirectState = useResolvedAuthRedirectState(searchState);
	const { signIn } = useAuthActions();
	const { isWaitingForRedirect, beginRedirectWait, cancelRedirectWait } =
		useAuthCompletionRedirect({
			defaultTo: config.defaultTo,
			redirectState: authRedirectState,
		});
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		let shouldKeepSubmitting = false;
		try {
			const result = await signIn("password", {
				email,
				password,
				flow: config.flow,
			});
			if (!result.signingIn) {
				setLoading(false);
				return;
			}
			trackEvent(config.successEvent);
			beginRedirectWait();
			shouldKeepSubmitting = true;
		} catch (err) {
			cancelRedirectWait();
			const message = config.getErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			log.warn(config.failureLogMessage, { message, rawMessage });
		} finally {
			if (!shouldKeepSubmitting) {
				setLoading(false);
			}
		}
	};

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(129,151,126,0.12),transparent_34%),linear-gradient(180deg,rgba(251,248,241,1),rgba(255,255,255,1))]">
			<div className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-10 md:px-8">
				<div className="grid w-full gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(22rem,26rem)] lg:items-center">
					<div className="max-w-xl">
						<div className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--ui-color-sage)]">
							Solenne account
						</div>
						<h1 className="mt-4 font-[var(--ui-font-display)] text-5xl leading-[1.02] text-[var(--ui-color-espresso)]">
							{config.flow === "signIn"
								? "Return to the family command center."
								: "Start the household workspace."}
						</h1>
						<p className="mt-5 max-w-lg text-base leading-7 text-[var(--ui-color-espresso-50)]">
							{config.flow === "signIn"
								? "Sign in to review school email, keep dates moving, and stay inside the shared household flow."
								: "Create your account first, then create or join the household before you route school email into Solenne."}
						</p>
						<div className="mt-6 flex flex-wrap gap-2">
							<Badge tone="success">Live auth flow</Badge>
							{authRedirectState.postAuth === "onboarding" ? (
								<Badge tone="warning">Invite-aware redirect</Badge>
							) : null}
						</div>
					</div>

					<Card padding="lg">
						<div className="mb-6">
							<div className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--ui-color-sage)]">
								{config.flow === "signIn" ? "Welcome back" : "Create account"}
							</div>
							<h2 className="mt-3 font-[var(--ui-font-display)] text-3xl leading-tight text-[var(--ui-color-espresso)]">
								{config.title}
							</h2>
							<p className="mt-3 text-sm leading-6 text-[var(--ui-color-espresso-50)]">
								Use email and password authentication. Redirect and invite
								context is preserved automatically.
							</p>
						</div>

						<form onSubmit={handleSubmit} className="flex flex-col gap-4">
							<AuthField
								id="email"
								label="Email"
								type="email"
								value={email}
								onChange={setEmail}
							/>
							<AuthField
								id="password"
								label="Password"
								type="password"
								value={password}
								onChange={setPassword}
							/>
							{error ? (
								<p
									aria-live="polite"
									className="rounded-[1rem] border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]"
								>
									{error}
								</p>
							) : null}
							<Button
								type="submit"
								disabled={loading || isWaitingForRedirect}
								className="w-full"
							>
								{loading || isWaitingForRedirect
									? config.submittingLabel
									: config.submitLabel}
							</Button>
						</form>
						<p className="mt-5 text-center text-sm text-[var(--ui-color-espresso-50)]">
							{config.alternatePrompt}{" "}
							<Link
								to={config.alternateActionTo}
								search={authRedirectState}
								className="font-semibold text-[var(--ui-color-espresso)] underline decoration-[color-mix(in_srgb,var(--ui-color-sage)_35%,white)] underline-offset-4"
							>
								{config.alternateActionLabel}
							</Link>
						</p>
					</Card>
				</div>
			</div>
		</div>
	);
};
