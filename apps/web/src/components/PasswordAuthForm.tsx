import { useAuthActions } from "@convex-dev/auth/react";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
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
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-sm p-8">
				<h1 className="mb-6 text-2xl font-semibold">{config.title}</h1>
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
					{error && (
						<p aria-live="polite" className="text-destructive text-sm">
							{error}
						</p>
					)}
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
				<p className="mt-4 text-center text-sm text-muted-foreground">
					{config.alternatePrompt}{" "}
					<Link
						to={config.alternateActionTo}
						search={authRedirectState}
						className="text-foreground underline"
					>
						{config.alternateActionLabel}
					</Link>
				</p>
			</div>
		</div>
	);
};
