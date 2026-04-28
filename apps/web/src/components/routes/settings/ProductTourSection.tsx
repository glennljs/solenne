import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useProductTour } from "../../ProductTour";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { settingsTextActionClass } from "./settingsStyles";

export const ProductTourSection = () => {
	const resetTour = useMutation(api.users.resetProductTour);
	const tour = useProductTour();
	const [pending, setPending] = useState(false);

	const handleReplay = async () => {
		if (pending) return;
		setPending(true);
		try {
			await resetTour({});
			tour.start();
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
			</SettingsList>
		</SettingsSection>
	);
};
