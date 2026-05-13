import type { Id } from "@convex/_generated/dataModel";
import type { RefObject } from "react";
import { Text, View } from "react-native";

import { AlertDialog, Input, Select, Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { SheetActions } from "./SheetActions";
import { formatTimezoneLabel, TIMEZONES } from "./settingsData";

type HouseholdSettingsSheetsProps = {
	editNameRef: RefObject<SheetRef | null>;
	editTimezoneRef: RefObject<SheetRef | null>;
	inviteComposerRef: RefObject<SheetRef | null>;
	draftName: string;
	draftTimezone: string;
	inviteEmail: string;
	savingName: boolean;
	savingTimezone: boolean;
	sendingInvite: boolean;
	pendingRemoval: { displayName: string; userId: Id<"users"> } | null;
	removingMember: boolean;
	onDraftNameChange: (value: string) => void;
	onDraftTimezoneChange: (value: string) => void;
	onInviteEmailChange: (value: string) => void;
	onSaveName: () => Promise<void>;
	onSaveTimezone: () => Promise<void>;
	onSendInvite: () => Promise<void>;
	onCancelInvite: () => void;
	onRemovalOpenChange: (open: boolean) => void;
	onConfirmRemove: () => Promise<void>;
};

export const HouseholdSettingsSheets = ({
	editNameRef,
	editTimezoneRef,
	inviteComposerRef,
	draftName,
	draftTimezone,
	inviteEmail,
	savingName,
	savingTimezone,
	sendingInvite,
	pendingRemoval,
	removingMember,
	onDraftNameChange,
	onDraftTimezoneChange,
	onInviteEmailChange,
	onSaveName,
	onSaveTimezone,
	onSendInvite,
	onCancelInvite,
	onRemovalOpenChange,
	onConfirmRemove,
}: HouseholdSettingsSheetsProps) => (
	<>
		<Sheet ref={editNameRef} title="Household name">
			<View className="gap-3">
				<Input
					editable={!savingName}
					onChangeText={onDraftNameChange}
					placeholder="Household name"
					returnKeyType="done"
					value={draftName}
				/>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					Visible to all household members.
				</Text>
				<SheetActions
					disabled={savingName}
					saving={savingName}
					onCancel={() => editNameRef.current?.dismiss()}
					onSave={onSaveName}
				/>
			</View>
		</Sheet>
		<Sheet ref={editTimezoneRef} title="Household timezone">
			<View className="gap-3">
				<Select
					label="Timezone"
					options={TIMEZONES.map((timezone) => ({
						label: formatTimezoneLabel(timezone),
						value: timezone,
					}))}
					value={draftTimezone}
					onValueChange={onDraftTimezoneChange}
				/>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					Used when Solenne reads dates from forwarded mail.
				</Text>
				<SheetActions
					disabled={savingTimezone}
					saving={savingTimezone}
					onCancel={() => editTimezoneRef.current?.dismiss()}
					onSave={onSaveTimezone}
				/>
			</View>
		</Sheet>
		<Sheet ref={inviteComposerRef} title="Invite member">
			<View className="gap-3">
				<Input
					autoCapitalize="none"
					autoCorrect={false}
					editable={!sendingInvite}
					inputMode="email"
					keyboardType="email-address"
					onChangeText={onInviteEmailChange}
					placeholder="member@example.com"
					value={inviteEmail}
				/>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					Invited members can access the shared inbox and calendar.
				</Text>
				<SheetActions
					disabled={sendingInvite || !inviteEmail.trim()}
					saving={sendingInvite}
					saveLabel="Send invite"
					onCancel={onCancelInvite}
					onSave={onSendInvite}
				/>
			</View>
		</Sheet>
		<AlertDialog
			open={pendingRemoval !== null}
			onOpenChange={onRemovalOpenChange}
			title="Remove member?"
			description={
				pendingRemoval
					? `${pendingRemoval.displayName} will lose access to this household. You can invite them again later.`
					: "This member will lose access to this household."
			}
			confirmLabel={removingMember ? "Removing" : "Remove"}
			onConfirm={() => {
				void onConfirmRemove();
			}}
		/>
	</>
);
