import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	getKidColorHex,
	KID_COLOR_TOKENS,
	MAX_KIDS_PER_HOUSEHOLD,
} from "@solenne/constants";
import { Button, Input } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import type { HouseholdKidRow } from "../../../lib/kidTags";
import { log } from "../../../lib/logger";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import {
	settingsInputClass,
	settingsSmallButtonClass,
	settingsTextActionClass,
} from "./settingsStyles";

type KidsSettingsSectionProps = {
	householdId: Id<"households">;
};

const splitAliases = (value: string): string[] =>
	value
		.split(",")
		.map((alias) => alias.trim())
		.filter(Boolean);

const ColorSwatchRow = ({
	value,
	onChange,
	disabled,
}: {
	value: string;
	onChange: (token: string) => void;
	disabled?: boolean;
}) => (
	<div className="flex flex-wrap gap-2">
		{KID_COLOR_TOKENS.map((token) => {
			const hex = getKidColorHex(token);
			const selected = value === token;
			return (
				<button
					key={token}
					type="button"
					aria-label={`Color ${token}`}
					aria-pressed={selected}
					disabled={disabled}
					onClick={() => onChange(token)}
					className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105"
					style={{
						backgroundColor: `color-mix(in srgb, ${hex} ${selected ? 28 : 12}%, white)`,
						border: selected ? `2px solid ${hex}` : "2px solid transparent",
					}}
				>
					<span
						aria-hidden="true"
						className="h-3 w-3 rounded-full"
						style={{ backgroundColor: hex }}
					/>
				</button>
			);
		})}
	</div>
);

type KidEditorState = {
	// null = adding a new kid; otherwise the kid being edited.
	kid: HouseholdKidRow | null;
	name: string;
	aliases: string;
	color: string;
};

// "Kids" section on household settings: register kids once so extraction can
// auto-tag items. All household members can manage kids (not just owners).
export const KidsSettingsSection = ({
	householdId,
}: KidsSettingsSectionProps) => {
	const kids = useQuery(api.kids.list, { householdId, includeArchived: true });
	const createKid = useMutation(api.kids.create);
	const renameKid = useMutation(api.kids.rename);
	const setKidAliases = useMutation(api.kids.setAliases);
	const setKidColor = useMutation(api.kids.setColor);
	const archiveKid = useMutation(api.kids.archive);
	const unarchiveKid = useMutation(api.kids.unarchive);

	const [editor, setEditor] = useState<KidEditorState | null>(null);
	const [saving, setSaving] = useState(false);
	const [feedback, setFeedback] = useState<string | null>(null);

	const activeKids = (kids ?? []).filter((kid) => kid.archivedAt === undefined);
	const archivedKids = (kids ?? []).filter(
		(kid) => kid.archivedAt !== undefined,
	);
	const canAddKid = activeKids.length < MAX_KIDS_PER_HOUSEHOLD;

	const closeEditor = () => {
		setEditor(null);
		setFeedback(null);
	};

	const handleSave = async () => {
		if (!editor) return;
		const name = editor.name.trim();
		if (!name) return;
		setSaving(true);
		setFeedback(null);
		try {
			if (editor.kid === null) {
				await createKid({
					householdId,
					name,
					aliases: splitAliases(editor.aliases),
					...(editor.color ? { color: editor.color } : {}),
				});
				trackEvent("kid_created", {});
			} else {
				if (name !== editor.kid.name) {
					await renameKid({ kidId: editor.kid._id, name });
					trackEvent("kid_updated", { action: "rename" });
				}
				const aliases = splitAliases(editor.aliases);
				if (aliases.join(",") !== editor.kid.aliases.join(",")) {
					await setKidAliases({ kidId: editor.kid._id, aliases });
					trackEvent("kid_updated", { action: "aliases" });
				}
				if (editor.color && editor.color !== editor.kid.color) {
					await setKidColor({ kidId: editor.kid._id, color: editor.color });
					trackEvent("kid_updated", { action: "color" });
				}
			}
			closeEditor();
		} catch (error) {
			setFeedback(
				error instanceof Error ? error.message : "Could not save kid.",
			);
		} finally {
			setSaving(false);
		}
	};

	const handleArchive = async () => {
		if (!editor?.kid) return;
		setSaving(true);
		setFeedback(null);
		try {
			await archiveKid({ kidId: editor.kid._id });
			trackEvent("kid_updated", { action: "archive" });
			closeEditor();
		} catch (error) {
			setFeedback(
				error instanceof Error ? error.message : "Could not archive kid.",
			);
		} finally {
			setSaving(false);
		}
	};

	const handleUnarchive = async (kid: HouseholdKidRow) => {
		try {
			await unarchiveKid({ kidId: kid._id });
			trackEvent("kid_updated", { action: "unarchive" });
		} catch (error) {
			log.error("Unarchive kid failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		}
	};

	return (
		<SettingsSection
			title="Kids"
			description="Solenne tags new items with the kid they're about, colors the calendar per kid, and never guesses a name that isn't listed here."
			action={
				canAddKid && !editor ? (
					<Button
						onClick={() =>
							setEditor({ kid: null, name: "", aliases: "", color: "" })
						}
						className={settingsSmallButtonClass}
						size="sm"
						variant="accent"
					>
						Add kid
					</Button>
				) : null
			}
		>
			<SettingsList>
				{kids === undefined ? <SettingsRow title="Loading kids" /> : null}
				{activeKids.map((kid) => (
					<SettingsRow
						key={kid._id}
						title={kid.name}
						description={
							<span className="inline-flex items-center gap-2">
								<span
									aria-hidden="true"
									className="h-2.5 w-2.5 rounded-full"
									style={{ backgroundColor: getKidColorHex(kid.color) }}
								/>
								{kid.aliases.length > 0
									? `Also known as ${kid.aliases.join(", ")}`
									: "No nicknames"}
							</span>
						}
						action={
							<Button
								onClick={() => {
									setFeedback(null);
									setEditor({
										kid,
										name: kid.name,
										aliases: kid.aliases.join(", "),
										color: kid.color,
									});
								}}
								className={settingsTextActionClass}
								size="sm"
								variant="accent"
							>
								Edit
							</Button>
						}
					/>
				))}
				{kids !== undefined && activeKids.length === 0 && !editor ? (
					<SettingsRow
						title="No kids yet"
						description="Add your kids so Solenne can tag items and color the calendar for each of them."
					/>
				) : null}
				{archivedKids.map((kid) => (
					<SettingsRow
						key={kid._id}
						title={kid.name}
						description="Archived — past items keep this tag."
						action={
							<Button
								onClick={() => void handleUnarchive(kid)}
								className={settingsTextActionClass}
								size="sm"
								variant="ghost"
							>
								Restore
							</Button>
						}
					/>
				))}
				{editor ? (
					<div className="px-4 py-4 sm:px-5">
						<div className="flex flex-col gap-3">
							<Input
								value={editor.name}
								onChange={(event) =>
									setEditor({ ...editor, name: event.target.value })
								}
								placeholder="Name"
								className={settingsInputClass}
							/>
							<Input
								value={editor.aliases}
								onChange={(event) =>
									setEditor({ ...editor, aliases: event.target.value })
								}
								placeholder="Nicknames, comma-separated (e.g. Ollie)"
								className={settingsInputClass}
							/>
							<p className="m-0 text-xs text-espresso-50">
								Nicknames help Solenne match emails that use a short name.
							</p>
							<ColorSwatchRow
								value={editor.color}
								onChange={(token) => setEditor({ ...editor, color: token })}
								disabled={saving}
							/>
							{feedback ? (
								<p className="m-0 text-xs text-type-deadline">{feedback}</p>
							) : null}
							<div className="flex flex-wrap items-center justify-end gap-2">
								{editor.kid ? (
									<Button
										disabled={saving}
										onClick={() => void handleArchive()}
										className={`${settingsSmallButtonClass} mr-auto`}
										size="sm"
										variant="ghost"
									>
										Archive kid
									</Button>
								) : null}
								<Button
									onClick={closeEditor}
									className={settingsSmallButtonClass}
									size="sm"
									variant="ghost"
								>
									Cancel
								</Button>
								<Button
									disabled={saving || !editor.name.trim()}
									onClick={() => void handleSave()}
									size="sm"
									className={settingsSmallButtonClass}
								>
									{saving ? "Saving" : editor.kid ? "Save" : "Add kid"}
								</Button>
							</div>
						</div>
					</div>
				) : null}
			</SettingsList>
		</SettingsSection>
	);
};
