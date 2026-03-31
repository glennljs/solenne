import { api } from "@convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type FormEvent, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";

export const JoinHouseholdForm = () => {
	const acceptInvite = useMutation(api.invites.acceptInvite);
	const navigate = useNavigate();
	const [token, setToken] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		try {
			const householdId = await acceptInvite({ token: token.trim() });
			trackEvent("invite_accepted", { householdId });
			await navigate({ to: "/dashboard" });
		} catch (err) {
			const message = err instanceof Error ? err.message : "Failed to accept invite.";
			setError(message);
			log.error("Accept invite failed", { message });
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<div className="flex flex-col gap-1">
				<label htmlFor="invite-token" className="text-sm font-medium text-gray-700">
					Invite token
				</label>
				<input
					id="invite-token"
					type="text"
					value={token}
					onChange={(event) => setToken(event.target.value)}
					placeholder="Paste your invite token"
					required
					className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900"
				/>
			</div>
			{error && <p className="text-red-500 text-sm">{error}</p>}
			<button
				type="submit"
				disabled={loading}
				className="w-full py-3 rounded-lg bg-gray-900 text-white hover:bg-gray-700 disabled:opacity-50"
			>
				{loading ? "Joining…" : "Join household"}
			</button>
		</form>
	);
};
