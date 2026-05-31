import { api } from "@convex/_generated/api";
import { Button, Input, Label } from "@solenne/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { getDetectedDateFormatPreference } from "../settings/settingsData";

function getDetectedTimezone() {
	return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

interface CreateHouseholdFormProps {
	// Name captured at sign-in (Google/Apple), threaded down from the already-
	// resolved onboarding query so we can prefill without a second query or a
	// post-mount effect that would flash an empty field. See the onboarding route.
	suggestedDisplayName?: string;
}

export const CreateHouseholdForm = ({
	suggestedDisplayName,
}: CreateHouseholdFormProps) => {
	const createHousehold = useMutation(api.households.createHousehold);
	const navigate = useNavigate();
	const [displayName, setDisplayName] = useState(suggestedDisplayName ?? "");
	const [name, setName] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const hasEditedDisplayNameRef = useRef(false);

	useEffect(() => {
		// This is intentionally a narrow prop-to-state sync. The SSO name can arrive
		// after the form has mounted, but remounting the form with a key would also
		// clear household name, errors, and loading state. Only apply the suggested
		// name while the user has not started editing this field.
		if (!hasEditedDisplayNameRef.current && suggestedDisplayName) {
			setDisplayName(suggestedDisplayName);
		}
	}, [suggestedDisplayName]);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setLoading(true);
		try {
			const householdId = await createHousehold({
				name,
				timezone: getDetectedTimezone(),
				dateFormatPreference: getDetectedDateFormatPreference(),
				displayName: displayName.trim() || undefined,
			});
			trackEvent("household_created", { householdId });
			await navigate({
				to: "/onboarding",
				search: {
					step: undefined,
					tab: undefined,
					invite: undefined,
					inviteStatus: undefined,
				},
			});
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to create household.";
			setError(message);
			log.error("Create household failed", { message });
		} finally {
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<div className="flex flex-col gap-1">
				<Label htmlFor="display-name">Your name</Label>
				<Input
					id="display-name"
					type="text"
					value={displayName}
					onChange={(event) => {
						hasEditedDisplayNameRef.current = true;
						setDisplayName(event.target.value);
					}}
					placeholder="Jane Smith"
					required
				/>
			</div>
			<div className="flex flex-col gap-1">
				<Label htmlFor="household-name">Household name</Label>
				<Input
					id="household-name"
					type="text"
					value={name}
					onChange={(event) => setName(event.target.value)}
					placeholder="The Smith Family"
					required
				/>
			</div>
			{error ? (
				<p className="rounded-[1rem] border border-[color-mix(in_srgb,var(--ui-color-type-deadline)_20%,white)] bg-[color-mix(in_srgb,var(--ui-color-type-deadline)_8%,white)] px-4 py-3 text-sm text-[var(--ui-color-type-deadline)]">
					{error}
				</p>
			) : null}
			<Button type="submit" disabled={loading} className="w-full">
				{loading ? "Creating…" : "Create household"}
			</Button>
		</form>
	);
};
