import { api } from "@convex/_generated/api";
import { SUPPORT_EMAIL } from "@solenne/constants";
import { Button } from "@solenne/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useProductTour } from "../../ProductTour";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { settingsTextActionClass } from "./settingsStyles";

export const HelpSettingsSection = () => {
	const resetTour = useMutation(api.users.resetProductTour);
	const tour = useProductTour();
	const [pending, setPending] = useState(false);
	const navigate = useNavigate();

	const handleReplay = async () => {
		if (pending) return;
		setPending(true);
		try {
			await resetTour({});
			tour.start();
			void navigate({ to: "/inbox" });
		} finally {
			setPending(false);
		}
	};

	return (
		<SettingsSection title="Help">
			<SettingsList>
				<SettingsRow
					title="Product tour"
					description="Replay the quick walkthrough of Solenne's main features."
					action={
						<Button
							onClick={() => void handleReplay()}
							className={settingsTextActionClass}
							size="sm"
							variant="accent"
							disabled={pending}
						>
							{pending ? "Starting…" : "Replay tour"}
						</Button>
					}
				/>
				<SettingsRow
					title="Contact support"
					description={`Email ${SUPPORT_EMAIL} with any issues, questions, or feedback.`}
					action={
						<a
							href={`mailto:${SUPPORT_EMAIL}`}
							className={`su-button ${settingsTextActionClass}`}
							data-size="sm"
							data-variant="accent"
						>
							Email us
						</a>
					}
				/>
			</SettingsList>
		</SettingsSection>
	);
};
