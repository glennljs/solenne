import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { SettingsSection } from "./SettingsSection";
import { formatTimezoneLabel, TIMEZONES } from "./settingsData";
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

export const HouseholdTimezoneSection = ({
	householdId,
	timezone,
	isOwner,
}: HouseholdTimezoneSectionProps) => {
	const updateTimezone = useMutation(api.households.updateTimezone);
	const [editingTimezone, setEditingTimezone] = useState(false);
	const [draftTimezone, setDraftTimezone] = useState(timezone);
	const [savingTimezone, setSavingTimezone] = useState(false);
	const [timezoneFilter, setTimezoneFilter] = useState("");
	const [dropdownOpen, setDropdownOpen] = useState(false);
	const comboboxRef = useRef<HTMLDivElement>(null);

	const filteredTimezones = useMemo(() => {
		const query = timezoneFilter.trim().toLowerCase();
		if (!query) return TIMEZONES;
		return TIMEZONES.filter(
			(value) =>
				formatTimezoneLabel(value).toLowerCase().includes(query) ||
				value.toLowerCase().includes(query),
		);
	}, [timezoneFilter]);

	useEffect(() => {
		if (!dropdownOpen) return;
		const handlePointer = (event: MouseEvent) => {
			if (
				comboboxRef.current &&
				!comboboxRef.current.contains(event.target as Node)
			) {
				setDropdownOpen(false);
				setTimezoneFilter("");
			}
		};
		document.addEventListener("mousedown", handlePointer);
		return () => document.removeEventListener("mousedown", handlePointer);
	}, [dropdownOpen]);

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
		setTimezoneFilter("");
		setDropdownOpen(false);
		setEditingTimezone(true);
	};
	const handleCancelTimezone = () => {
		setDraftTimezone(timezone);
		setTimezoneFilter("");
		setDropdownOpen(false);
		setEditingTimezone(false);
	};
	const handleSelectTimezone = (value: string) => {
		setDraftTimezone(value);
		setDropdownOpen(false);
		setTimezoneFilter("");
	};

	return (
		<SettingsSection title="Household timezone">
			<div className="rounded-xl border border-oat bg-surface p-5">
				{editingTimezone ? (
					<div className="flex flex-col gap-3">
						<div ref={comboboxRef} className="relative">
							<input
								type="text"
								role="combobox"
								aria-expanded={dropdownOpen}
								aria-controls="timezone-options"
								aria-autocomplete="list"
								value={
									dropdownOpen
										? timezoneFilter
										: formatTimezoneLabel(draftTimezone)
								}
								onChange={(event) => {
									setTimezoneFilter(event.target.value);
									if (!dropdownOpen) setDropdownOpen(true);
								}}
								onFocus={() => {
									setDropdownOpen(true);
									setTimezoneFilter("");
								}}
								onKeyDown={(event) => {
									if (event.key === "Escape") {
										setDropdownOpen(false);
										setTimezoneFilter("");
										event.currentTarget.blur();
									}
								}}
								placeholder="Search timezones"
								className={settingsInputClass}
							/>
							{dropdownOpen && (
								<div
									id="timezone-options"
									role="listbox"
									className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-lg border border-oat bg-surface shadow-lg"
								>
									{filteredTimezones.length === 0 ? (
										<div className="px-3 py-2 text-sm text-espresso-50">
											No timezones match
										</div>
									) : (
										filteredTimezones.map((value) => {
											const selected = value === draftTimezone;
											return (
												<div
													key={value}
													role="option"
													aria-selected={selected}
													tabIndex={-1}
													onMouseDown={(event) => {
														event.preventDefault();
														handleSelectTimezone(value);
													}}
													className={`cursor-pointer px-3 py-2 text-sm text-espresso hover:bg-oat-light ${
														selected
															? "bg-sage-light font-medium text-sage-dark"
															: ""
													}`}
												>
													{formatTimezoneLabel(value)}
												</div>
											);
										})
									)}
								</div>
							)}
						</div>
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
