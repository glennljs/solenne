import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { log } from "../../../lib/logger";
import { EmailNotificationsMasterToggle } from "./EmailNotificationsMasterToggle";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { SettingsToggle } from "./SettingsToggle";
import {
	DEFAULT_REMINDER_HOUR,
	formatReminderHourLabel,
	formatTimezoneLabel,
	REMINDER_HOUR_OPTIONS,
} from "./settingsData";
import {
	settingsInputClass,
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";

export const NotificationSettingsSection = () => {
	const prefs = useQuery(api.notifications.getCurrentPreferences);
	const household = useQuery(api.households.getCurrentHousehold);
	const updatePrefs = useMutation(api.notifications.updateCurrentPreferences);
	const [savingKey, setSavingKey] = useState<string | null>(null);
	const [editingReminderTime, setEditingReminderTime] = useState(false);
	const [draftReminderHour, setDraftReminderHour] = useState(
		DEFAULT_REMINDER_HOUR,
	);

	if (prefs === undefined || prefs === null) return null;

	const reminderHour =
		"reminderHour" in prefs && typeof prefs.reminderHour === "number"
			? prefs.reminderHour
			: DEFAULT_REMINDER_HOUR;

	const handleEditReminderTime = () => {
		setDraftReminderHour(reminderHour);
		setEditingReminderTime(true);
	};

	const handleSaveReminderTime = async () => {
		setSavingKey("reminderHour");
		try {
			await updatePrefs({ reminderHour: draftReminderHour });
			setEditingReminderTime(false);
		} catch (error) {
			log.error("Notification preference update failed", {
				key: "reminderHour",
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingKey(null);
		}
	};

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
									checked={prefs.assignmentAlertEnabled ?? false}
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
							description="A weekly recap of what is due, new, and done."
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

			{/* Its own section, not gated behind the email master toggle: the
			    reminder time also governs push-delivered reminders configured
			    on mobile. */}
			<SettingsSection
				title="When"
				description={
					household?.timezone
						? `Times use your household timezone (${formatTimezoneLabel(household.timezone)}).`
						: "Times use your household timezone."
				}
			>
				<div className="overflow-hidden rounded-xl border border-oat bg-surface">
					{editingReminderTime ? (
						<div className="px-4 py-4 sm:px-5">
							<div className="flex flex-col gap-3">
								<label className="flex flex-col gap-1.5">
									<span className="text-sm font-medium text-espresso">
										Reminder time
									</span>
									<select
										className={settingsInputClass}
										value={draftReminderHour}
										onChange={(event) =>
											setDraftReminderHour(Number(event.target.value))
										}
									>
										{REMINDER_HOUR_OPTIONS.map((option) => (
											<option key={option.value} value={option.value}>
												{option.label}
											</option>
										))}
									</select>
								</label>
								<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
									<p className="m-0 text-xs text-espresso-50">
										Due reminders and your weekly digest
									</p>
									<div className="flex items-center justify-end gap-2">
										<Button
											onClick={() => setEditingReminderTime(false)}
											className={settingsSmallButtonClass}
											size="sm"
											variant="ghost"
										>
											Cancel
										</Button>
										<Button
											disabled={savingKey === "reminderHour"}
											onClick={() => void handleSaveReminderTime()}
											size="sm"
											className={settingsSmallButtonClass}
										>
											{savingKey === "reminderHour" ? "Saving" : "Save"}
										</Button>
									</div>
								</div>
							</div>
						</div>
					) : (
						<SettingsRow
							title="Reminder time"
							description={`Due reminders and your weekly digest · ${formatReminderHourLabel(reminderHour)}`}
							action={
								<Button
									onClick={handleEditReminderTime}
									className={settingsTextActionClass}
									size="sm"
									variant="accent"
								>
									Edit
								</Button>
							}
						/>
					)}
				</div>
			</SettingsSection>
		</div>
	);
};
