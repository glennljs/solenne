import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button, Input } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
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
	const [draftName, setDraftName] = useState("");
	const [savingName, setSavingName] = useState(false);

	useEffect(() => {
		if (editingName) return;
		setDraftName(householdName);
	}, [editingName, householdName]);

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

	return (
		<SettingsSection title="Household name">
			<div className="rounded-xl border border-oat bg-surface p-5">
				<div className="flex items-center justify-between gap-4">
					<div className="min-w-0 flex-1">
						{editingName ? (
							<Input
								value={draftName}
								onChange={(event) => setDraftName(event.target.value)}
								className={settingsInputClass}
							/>
						) : (
							<>
								<p className="m-0 text-sm font-medium text-espresso">
									{householdName}
								</p>
								<p className="m-0 text-xs text-espresso-50">
									Visible to all household members
								</p>
							</>
						)}
					</div>
					{editingName ? (
						<div className="flex items-center gap-2">
							<Button
								disabled={savingName}
								onClick={() => void handleSaveName()}
								size="sm"
								className={settingsSmallButtonClass}
							>
								{savingName ? "Saving" : "Save"}
							</Button>
							<Button
								onClick={() => setEditingName(false)}
								className={settingsSmallButtonClass}
								size="sm"
								variant="ghost"
							>
								Cancel
							</Button>
						</div>
					) : (
						isOwner && (
							<Button
								onClick={() => setEditingName(true)}
								className={settingsTextActionClass}
								size="sm"
								variant="accent"
							>
								Edit
							</Button>
						)
					)}
				</div>
			</div>
		</SettingsSection>
	);
};
