import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { SettingsSection } from "./SettingsSection";
import { TIMEZONES } from "./settingsData";
import {
	settingsInputClass,
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";

type HouseholdTimezoneSectionProps = {
	householdId: Id<"households">;
	timezone: string;
	isOwner: boolean;
};

const formatTimezoneLabel = (tz: string): string => {
	const city = tz.split("/").pop()?.replace(/_/g, " ") ?? tz;
	try {
		const parts = new Intl.DateTimeFormat("en-US", {
			timeZone: tz,
			timeZoneName: "shortOffset",
		}).formatToParts(new Date());
		const offset = parts.find((p) => p.type === "timeZoneName")?.value;
		return offset ? `${city} (${offset})` : city;
	} catch {
		return city;
	}
};

export const HouseholdTimezoneSection = ({
	householdId,
	timezone,
	isOwner,
}: HouseholdTimezoneSectionProps) => {
	const updateTimezone = useMutation(api.households.updateTimezone);
	const [editingTimezone, setEditingTimezone] = useState(false);
	const [draftTimezone, setDraftTimezone] = useState(timezone);
	const [savingTimezone, setSavingTimezone] = useState(false);

	const handleSaveTimezone = async () => {
		setSavingTimezone(true);
		try {
			await updateTimezone({ householdId, timezone: draftTimezone });
			trackEvent("household_timezone_updated");
			setEditingTimezone(false);
		} catch (err) {
			log.error("Household timezone update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSavingTimezone(false);
		}
	};
	const handleEditTimezone = () => {
		setDraftTimezone(timezone);
		setEditingTimezone(true);
	};
	const handleCancelTimezone = () => {
		setDraftTimezone(timezone);
		setEditingTimezone(false);
	};

	return (
		<SettingsSection title="Household timezone">
			<div className="rounded-xl border border-oat bg-surface p-5">
				{editingTimezone ? (
					<div className="flex flex-col gap-3">
						<select
							value={draftTimezone}
							onChange={(event) => setDraftTimezone(event.target.value)}
							className={settingsInputClass}
						>
							{TIMEZONES.map((value) => (
								<option key={value} value={value}>
									{formatTimezoneLabel(value)}
								</option>
							))}
						</select>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<p className="m-0 text-xs text-espresso-50">
								Used when Solenne reads dates from forwarded mail
							</p>
							<div className="flex items-center justify-end gap-2">
								<Button
									onClick={handleCancelTimezone}
									className={settingsSmallButtonClass}
									size="sm"
									variant="ghost"
								>
									Cancel
								</Button>
								<Button
									disabled={savingTimezone}
									onClick={() => void handleSaveTimezone()}
									size="sm"
									className={settingsSmallButtonClass}
								>
									{savingTimezone ? "Saving" : "Save"}
								</Button>
							</div>
						</div>
					</div>
				) : (
					<div className="flex items-center justify-between gap-4">
						<div className="min-w-0 flex-1">
							<p className="m-0 text-sm font-medium text-espresso">
								{formatTimezoneLabel(timezone)}
							</p>
							<p className="m-0 mt-1 text-xs text-espresso-50">
								Used when Solenne reads dates from forwarded mail
							</p>
						</div>
						{isOwner && (
							<Button
								onClick={handleEditTimezone}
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
