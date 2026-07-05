import type { Id } from "@convex/_generated/dataModel";
import {
	getKidColorHex,
	KID_COLOR_TOKENS,
	MAX_KIDS_PER_HOUSEHOLD,
} from "@solenne/constants";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, Input, Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { mixColor, solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";
import type { HouseholdKidRow } from "@/lib/kidTags";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SheetActions } from "./SheetActions";

type KidsSettingsGroupProps = {
	householdId: Id<"households">;
};

const splitAliases = (value: string): string[] =>
	value
		.split(",")
		.map((alias) => alias.trim())
		.filter(Boolean);

const joinAliases = (aliases: string[]): string => aliases.join(", ");

const ColorSwatchRow = ({
	value,
	onChange,
	disabled,
}: {
	value: string;
	onChange: (token: string) => void;
	disabled?: boolean;
}) => (
	<View className="flex-row flex-wrap gap-2">
		{KID_COLOR_TOKENS.map((token) => {
			const hex = getKidColorHex(token);
			const selected = value === token;
			return (
				<Pressable
					key={token}
					accessibilityRole="button"
					accessibilityLabel={`Color ${token}`}
					accessibilityState={{ selected }}
					disabled={disabled}
					className="items-center justify-center rounded-full h-8 w-8"
					style={{
						backgroundColor: mixColor(hex, selected ? 0.28 : 0.12, "#ffffff"),
						borderWidth: selected ? 2 : 0,
						borderColor: hex,
					}}
					onPress={() => onChange(token)}
				>
					<View
						className="rounded-full h-[14px] w-[14px]"
						style={{ backgroundColor: hex }}
					/>
				</Pressable>
			);
		})}
	</View>
);

// "Kids" section on household settings: register kids once so extraction can
// auto-tag items. All household members can manage kids (not just owners).
export const KidsSettingsGroup = ({ householdId }: KidsSettingsGroupProps) => {
	const kids = useQuery(api.kids.list, {
		householdId,
		includeArchived: true,
	});
	const createKid = useMutation(api.kids.create);
	const renameKid = useMutation(api.kids.rename);
	const setKidAliases = useMutation(api.kids.setAliases);
	const setKidColor = useMutation(api.kids.setColor);
	const archiveKid = useMutation(api.kids.archive);
	const unarchiveKid = useMutation(api.kids.unarchive);

	const editorRef = useRef<SheetRef>(null);
	// null = "add kid" mode; otherwise the kid being edited.
	const [editingKid, setEditingKid] = useState<HouseholdKidRow | null>(null);
	const [draftName, setDraftName] = useState("");
	const [draftAliases, setDraftAliases] = useState("");
	const [draftColor, setDraftColor] = useState<string>("");
	const [saving, setSaving] = useState(false);
	const [feedback, setFeedback] = useState<string | null>(null);

	const activeKids = (kids ?? []).filter((kid) => kid.archivedAt === undefined);
	const archivedKids = (kids ?? []).filter(
		(kid) => kid.archivedAt !== undefined,
	);
	const canAddKid = activeKids.length < MAX_KIDS_PER_HOUSEHOLD;

	const openAddKid = () => {
		setEditingKid(null);
		setDraftName("");
		setDraftAliases("");
		setDraftColor("");
		setFeedback(null);
		editorRef.current?.present();
	};

	const openEditKid = (kid: HouseholdKidRow) => {
		setEditingKid(kid);
		setDraftName(kid.name);
		setDraftAliases(joinAliases(kid.aliases));
		setDraftColor(kid.color);
		setFeedback(null);
		editorRef.current?.present();
	};

	const handleSave = async () => {
		const name = draftName.trim();
		if (!name) return;
		setSaving(true);
		setFeedback(null);
		try {
			if (editingKid === null) {
				await createKid({
					householdId,
					name,
					aliases: splitAliases(draftAliases),
					...(draftColor ? { color: draftColor } : {}),
				});
				trackEvent("kid_created", {});
			} else {
				if (name !== editingKid.name) {
					await renameKid({ kidId: editingKid._id, name });
					trackEvent("kid_updated", { action: "rename" });
				}
				const aliases = splitAliases(draftAliases);
				if (joinAliases(aliases) !== joinAliases(editingKid.aliases)) {
					await setKidAliases({ kidId: editingKid._id, aliases });
					trackEvent("kid_updated", { action: "aliases" });
				}
				if (draftColor && draftColor !== editingKid.color) {
					await setKidColor({ kidId: editingKid._id, color: draftColor });
					trackEvent("kid_updated", { action: "color" });
				}
			}
			hapticSuccess();
			editorRef.current?.dismiss();
		} catch (error) {
			setFeedback(
				error instanceof Error ? error.message : "Could not save kid.",
			);
		} finally {
			setSaving(false);
		}
	};

	const handleArchive = async () => {
		if (!editingKid) return;
		setSaving(true);
		setFeedback(null);
		try {
			await archiveKid({ kidId: editingKid._id });
			trackEvent("kid_updated", { action: "archive" });
			hapticWarning();
			editorRef.current?.dismiss();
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
			hapticSuccess();
		} catch (error) {
			console.warn("Unarchive kid failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		}
	};

	return (
		<>
			<SettingsGroup
				title={`Kids · ${kids === undefined ? "…" : activeKids.length}`}
				footer="Solenne tags new items with the kid they're about, colors the calendar per kid, and never guesses a name that isn't listed here."
			>
				{kids === undefined ? (
					<SettingsRow label="Loading kids" />
				) : (
					activeKids.map((kid) => (
						<SettingsRow
							key={kid._id}
							label={kid.name}
							description={
								kid.aliases.length > 0
									? `Also known as ${kid.aliases.join(", ")}`
									: undefined
							}
							rightSlot={
								<View
									className="rounded-full h-[12px] w-[12px]"
									style={{ backgroundColor: getKidColorHex(kid.color) }}
								/>
							}
							showChevron
							onPress={() => openEditKid(kid)}
						/>
					))
				)}
				{canAddKid ? (
					<SettingsRow
						icon="plus"
						iconBackground={mixColor(solenneColors.sage, 0.16)}
						iconColor={solenneColors.sageDark}
						label="Add kid"
						description="Solenne auto-tags items with your kids' names."
						tone="accent"
						onPress={openAddKid}
					/>
				) : null}
				{archivedKids.map((kid) => (
					<SettingsRow
						key={kid._id}
						label={kid.name}
						description="Archived — past items keep this tag."
						rightSlot={
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={`Restore ${kid.name}`}
								hitSlop={8}
								onPress={() => void handleUnarchive(kid)}
							>
								<Text className="text-sage-dark font-body-medium text-[13px]">
									Restore
								</Text>
							</Pressable>
						}
					/>
				))}
			</SettingsGroup>

			<Sheet
				ref={editorRef}
				title={editingKid ? "Edit kid" : "Add kid"}
				enableDynamicSizing
			>
				<View className="gap-3">
					<Input
						bottomSheet
						editable={!saving}
						onChangeText={setDraftName}
						placeholder="Name"
						returnKeyType="done"
						value={draftName}
					/>
					<Input
						bottomSheet
						autoCapitalize="words"
						editable={!saving}
						onChangeText={setDraftAliases}
						placeholder="Nicknames, comma-separated (e.g. Ollie)"
						returnKeyType="done"
						value={draftAliases}
					/>
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
						Nicknames help Solenne match emails that use a short name.
					</Text>
					<ColorSwatchRow
						value={draftColor || (editingKid?.color ?? "")}
						onChange={setDraftColor}
						disabled={saving}
					/>
					{feedback ? (
						<Text className="text-[#a14545] font-body text-[12px] leading-[16px]">
							{feedback}
						</Text>
					) : null}
					<SheetActions
						disabled={saving || !draftName.trim()}
						saving={saving}
						saveLabel={editingKid ? "Save" : "Add kid"}
						onCancel={() => editorRef.current?.dismiss()}
						onSave={handleSave}
					/>
					{editingKid ? (
						<Button
							disabled={saving}
							size="sm"
							variant="ghost"
							onPress={() => {
								void handleArchive();
							}}
						>
							Archive kid
						</Button>
					) : null}
				</View>
			</Sheet>
		</>
	);
};
