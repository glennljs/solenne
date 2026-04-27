import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { log } from "../../../lib/logger";
import { EmailNotificationsMasterToggle } from "./EmailNotificationsMasterToggle";
import { EmailPreviewTestSection } from "./EmailPreviewTestSection";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { SettingsToggle } from "./SettingsToggle";

export const NotificationSettingsSection = () => {
	const prefs = useQuery(api.notifications.getCurrentPreferences);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const [savingKey, setSavingKey] = useState<string | null>(null);

	if (prefs === undefined || prefs === null) return null;

	const update = async (
		key:
			| "emailEnabled"
			| "dueSoonEnabled"
			| "digestEnabled"
			| "assignmentAlertEnabled"
			| "ingestionReceiptEnabled",
		value: boolean,
	) => {
		setSavingKey(key);
		try {
			await updatePrefs({ [key]: value });
		} catch (error) {
			log.error("Notification preference update failed", {
				key,
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingKey(null);
		}
	};

	const childrenDisabled = !prefs.emailEnabled;

	return (
		<div className="space-y-6">
			<SettingsSection
				title="Email notifications"
				description="Choose which household updates Solenne sends by email."
			>
				<div className="overflow-hidden rounded-xl border border-oat bg-surface">
					<EmailNotificationsMasterToggle
						enabled={prefs.emailEnabled}
						disabled={savingKey === "emailEnabled"}
						onChange={(next) => void update("emailEnabled", next)}
					/>
					<div
						className={`divide-y divide-oat border-t border-oat transition-opacity ${
							childrenDisabled ? "opacity-50" : ""
						}`}
					>
						<SettingsRow
							title="Processing receipts"
							description="A short confirmation after Solenne processes forwarded email."
							action={
								<SettingsToggle
									ariaLabel="Processing receipts"
									checked={prefs.ingestionReceiptEnabled ?? true}
									disabled={
										childrenDisabled || savingKey === "ingestionReceiptEnabled"
									}
									onChange={(next) =>
										void update("ingestionReceiptEnabled", next)
									}
								/>
							}
						/>
						<SettingsRow
							title="Due reminders"
							description="A morning email when household items are due soon or overdue."
							action={
								<SettingsToggle
									ariaLabel="Due reminders"
									checked={prefs.dueSoonEnabled}
									disabled={childrenDisabled || savingKey === "dueSoonEnabled"}
									onChange={(next) => void update("dueSoonEnabled", next)}
								/>
							}
						/>
						<SettingsRow
							title="Assignment alerts"
							description="An email when someone else assigns a household item to you."
							action={
								<SettingsToggle
									ariaLabel="Assignment alerts"
									checked={prefs.assignmentAlertEnabled ?? true}
									disabled={
										childrenDisabled || savingKey === "assignmentAlertEnabled"
									}
									onChange={(next) =>
										void update("assignmentAlertEnabled", next)
									}
								/>
							}
						/>
						<SettingsRow
							title="Weekly digest"
							description="A weekly recap of what is due, waiting, new, and done."
							action={
								<SettingsToggle
									ariaLabel="Weekly digest"
									checked={prefs.digestEnabled}
									disabled={childrenDisabled || savingKey === "digestEnabled"}
									onChange={(next) => void update("digestEnabled", next)}
								/>
							}
						/>
					</div>
				</div>
			</SettingsSection>
			<EmailPreviewTestSection />
		</div>
	);
};
