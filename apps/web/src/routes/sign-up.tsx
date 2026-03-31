import { useAuthActions } from "@convex-dev/auth/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { AuthField } from "../components/AuthField";
import { trackEvent } from "../lib/analytics";
import { log } from "../lib/logger";

export const Route = createFileRoute("/sign-up")({
	component: SignUpPage,
});

function SignUpPage() {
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
			await signIn("password", { email, password, flow: "signUp" });
			trackEvent("user_signed_up");
			await navigate({ to: "/onboarding" });
		} catch (err) {
			const message = err instanceof Error ? err.message : "Sign up failed.";
			setError(message);
			log.warn("Sign up failed", { message });
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center">
			<div className="w-full max-w-sm p-8">
				<h1 className="mb-6 text-2xl font-semibold">Create an account</h1>
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<AuthField id="email" label="Email" type="email" value={email} onChange={setEmail} />
					<AuthField id="password" label="Password" type="password" value={password} onChange={setPassword} />
					{error && <p className="text-red-500 text-sm">{error}</p>}
					<button
						type="submit"
						disabled={loading}
						className="w-full py-3 rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50"
					>
						{loading ? "Creating account…" : "Create account"}
					</button>
				</form>
				<p className="mt-4 text-center text-sm text-gray-500">
					Already have an account?{" "}
					<Link to="/sign-in" className="text-gray-900 underline">
						Sign in
					</Link>
				</p>
			</div>
		</div>
	);
}
