import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { SettingsSection } from "./SettingsSection";
import {
	DATE_FORMAT_OPTIONS,
	type DateFormatPreference,
	getDateFormatLabel,
} from "./settingsData";
import {
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";

type HouseholdDateFormatSectionProps = {
	householdId: Id<"households">;
	dateFormatPreference?: DateFormatPreference;
	isOwner: boolean;
};

export const HouseholdDateFormatSection = ({
	householdId,
	dateFormatPreference = "day_month",
	isOwner,
}: HouseholdDateFormatSectionProps) => {
	const updateDateFormatPreference = useMutation(
		api.households.updateDateFormatPreference,
	);
	const [editing, setEditing] = useState(false);
	const [draftPreference, setDraftPreference] =
		useState<DateFormatPreference>(dateFormatPreference);
	const [saving, setSaving] = useState(false);

	const handleSave = async () => {
		setSaving(true);
		try {
			await updateDateFormatPreference({
				householdId,
				dateFormatPreference: draftPreference,
			});
			trackEvent("household_date_format_updated");
			setEditing(false);
		} catch (err) {
			log.error("Household date format update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSaving(false);
		}
	};

	const handleEdit = () => {
		setDraftPreference(dateFormatPreference);
		setEditing(true);
	};

	const handleCancel = () => {
		setDraftPreference(dateFormatPreference);
		setEditing(false);
	};

	return (
		<SettingsSection title="Household date format">
			<div className="rounded-xl border border-oat bg-surface p-5">
				{editing ? (
					<div className="flex flex-col gap-3">
						<fieldset className="flex flex-col gap-2">
							<legend className="sr-only">Date format</legend>
							{DATE_FORMAT_OPTIONS.map((option) => {
								const selected = draftPreference === option.value;
								return (
									<label
										key={option.value}
										className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
											selected
												? "border-sage bg-sage-light/40"
												: "border-oat bg-surface hover:border-stone"
										}`}
									>
										<input
											type="radio"
											name="household-date-format"
											value={option.value}
											checked={selected}
											onChange={() => setDraftPreference(option.value)}
											className="mt-0.5 h-4 w-4 cursor-pointer accent-sage"
										/>
										<span className="flex flex-col">
											<span className="text-sm font-medium text-espresso">
												{option.label}
											</span>
											<span className="text-xs text-espresso-50">
												{option.description}
											</span>
										</span>
									</label>
								);
							})}
						</fieldset>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<p className="m-0 text-xs text-espresso-50">
								Used to interpret numeric dates in forwarded mail
							</p>
							<div className="flex items-center justify-end gap-2">
								<Button
									onClick={handleCancel}
									className={settingsSmallButtonClass}
									size="sm"
									variant="ghost"
								>
									Cancel
								</Button>
								<Button
									disabled={saving}
									onClick={() => void handleSave()}
									size="sm"
									className={settingsSmallButtonClass}
								>
									{saving ? "Saving" : "Save"}
								</Button>
							</div>
						</div>
					</div>
				) : (
					<div className="flex items-center justify-between gap-4">
						<div className="min-w-0 flex-1">
							<p className="m-0 text-sm font-medium text-espresso">
								{getDateFormatLabel(dateFormatPreference)}
							</p>
							<p className="m-0 mt-1 text-xs text-espresso-50">
								Used to interpret numeric dates in forwarded mail
							</p>
						</div>
						{isOwner && (
							<Button
								onClick={handleEdit}
								className={settingsTextActionClass}
								size="sm"
								variant="accent"
							>
								Edit
							</Button>
						)}
					</div>
				)}
			</div>
		</SettingsSection>
	);
};
