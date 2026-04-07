import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthField } from "../components/AuthField";
import { getSignUpErrorMessage } from "../lib/authErrors";
import { trackEvent } from "../lib/analytics";
import {
	readAuthRedirectState,
	writeAuthRedirectState,
} from "../lib/authRedirectState";
import { log } from "../lib/logger";
import { useAuthCompletionRedirect } from "../lib/useAuthCompletionRedirect";

export const Route = createFileRoute("/sign-up")({
	validateSearch: (search) => ({
		postAuth:
			search.postAuth === "onboarding"
				? ("onboarding" as const)
				: undefined,
		token: typeof search.token === "string" ? search.token : undefined,
	}),
	component: SignUpPage,
});

function SignUpPage() {
	const search = Route.useSearch();
	const [storedRedirectState, setStoredRedirectState] = useState(() =>
		readAuthRedirectState(),
	);
	const postAuth = search.postAuth ?? storedRedirectState?.postAuth;
	const token = search.token ?? storedRedirectState?.token;
	const { signIn } = useAuthActions();
	const { isWaitingForRedirect, beginRedirectWait, cancelRedirectWait } =
		useAuthCompletionRedirect({
			defaultTo: "/onboarding",
			postAuth,
			token,
		});
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (search.postAuth || search.token) {
			const nextState = {
				postAuth: search.postAuth,
				token: search.token,
			};
			setStoredRedirectState(nextState);
			writeAuthRedirectState(nextState);
			return;
		}

		setStoredRedirectState(readAuthRedirectState());
	}, [search.postAuth, search.token]);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		let shouldKeepSubmitting = false;
		try {
			const result = await signIn("password", {
				email,
				password,
				flow: "signUp",
			});
			if (!result.signingIn) {
				setLoading(false);
				return;
			}
			trackEvent("user_signed_up");
			beginRedirectWait();
			shouldKeepSubmitting = true;
		} catch (err) {
			cancelRedirectWait();
			const message = getSignUpErrorMessage(err);
			const rawMessage = err instanceof Error ? err.message : String(err ?? "");
			setError(message);
			log.warn("Sign up failed", { message, rawMessage });
		} finally {
			if (!shouldKeepSubmitting) {
				setLoading(false);
			}
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-sm p-8">
				<h1 className="mb-6 text-2xl font-semibold">Create an account</h1>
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
							? "Creating account…"
							: "Create account"}
					</Button>
				</form>
				<p className="mt-4 text-center text-sm text-muted-foreground">
					Already have an account?{" "}
					<Link
						to="/sign-in"
						search={{
							postAuth,
							token,
						}}
						className="text-foreground underline"
					>
						Sign in
					</Link>
				</p>
			</div>
		</div>
	);
}
