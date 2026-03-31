import { api } from "@convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
				<Label htmlFor="invite-token">Invite token</Label>
				<Input
					id="invite-token"
					type="text"
					value={token}
					onChange={(event) => setToken(event.target.value)}
					placeholder="Paste your invite token"
					required
				/>
			</div>
			{error && <p className="text-destructive text-sm">{error}</p>}
			<Button type="submit" disabled={loading} className="w-full">
				{loading ? "Joining…" : "Join household"}
			</Button>
		</form>
	);
};
