import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { AuthField } from "../components/AuthField";
import { trackEvent } from "../lib/analytics";
import { log } from "../lib/logger";

export const Route = createFileRoute("/sign-in")({
	component: SignInPage,
});

function SignInPage() {
	const { signIn } = useAuthActions();
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		try {
			await signIn("password", { email, password, flow: "signIn" });
			trackEvent("user_signed_in");
			await navigate({ to: "/dashboard" });
		} catch (err) {
			const message = err instanceof Error ? err.message : "Sign in failed.";
			setError(message);
			log.warn("Sign in failed", { message });
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-sm p-8">
				<h1 className="mb-6 text-2xl font-semibold">Sign in</h1>
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<AuthField id="email" label="Email" type="email" value={email} onChange={setEmail} />
					<AuthField id="password" label="Password" type="password" value={password} onChange={setPassword} />
					{error && <p className="text-red-500 text-sm">{error}</p>}
					<button
						type="submit"
						disabled={loading}
						className="w-full py-3 rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50"
					>
						{loading ? "Signing in…" : "Sign in"}
					</button>
				</form>
				<p className="mt-4 text-center text-sm text-gray-500">
					No account?{" "}
					<Link to="/sign-up" className="text-gray-900 underline">
						Sign up
					</Link>
				</p>
			</div>
		</div>
	);
}
