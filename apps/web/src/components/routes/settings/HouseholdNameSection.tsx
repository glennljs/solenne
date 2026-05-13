import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button, Input } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { SettingsSection } from "./SettingsSection";
import {
	settingsInputClass,
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";

type HouseholdNameSectionProps = {
	householdId: Id<"households">;
	householdName: string;
	isOwner: boolean;
};

export const HouseholdNameSection = ({
	householdId,
	householdName,
	isOwner,
}: HouseholdNameSectionProps) => {
	const updateName = useMutation(api.households.updateName);
	const [editingName, setEditingName] = useState(false);
	const [draftName, setDraftName] = useState(householdName);
	const [savingName, setSavingName] = useState(false);

	const handleSaveName = async () => {
		if (!draftName.trim()) return;
		setSavingName(true);
		try {
			await updateName({ householdId, name: draftName });
			trackEvent("household_name_updated");
			setEditingName(false);
		} catch (err) {
			log.error("Household name update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSavingName(false);
		}
	};
	const handleEditName = () => {
		setDraftName(householdName);
		setEditingName(true);
	};
	const handleCancelName = () => {
		setDraftName(householdName);
		setEditingName(false);
	};

	return (
		<SettingsSection title="Household name">
			<div className="rounded-xl border border-oat bg-surface p-5">
				{editingName ? (
					<div className="flex flex-col gap-3">
						<Input
							value={draftName}
							onChange={(event) => setDraftName(event.target.value)}
							className={settingsInputClass}
						/>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<p className="m-0 text-xs text-espresso-50">
								Visible to all household members
							</p>
							<div className="flex items-center justify-end gap-2">
								<Button
									onClick={handleCancelName}
									className={settingsSmallButtonClass}
									size="sm"
									variant="ghost"
								>
									Cancel
								</Button>
								<Button
									disabled={savingName}
									onClick={() => void handleSaveName()}
									size="sm"
									className={settingsSmallButtonClass}
								>
									{savingName ? "Saving" : "Save"}
								</Button>
							</div>
						</div>
					</div>
				) : (
					<div className="flex items-center justify-between gap-4">
						<div className="min-w-0 flex-1">
							<p className="m-0 text-sm font-medium text-espresso">
								{householdName}
							</p>
							<p className="m-0 text-xs text-espresso-50">
								Visible to all household members
							</p>
						</div>
						{isOwner && (
							<Button
								onClick={handleEditName}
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
