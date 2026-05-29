import type { Id } from "@convex/_generated/dataModel";
import clsx from "clsx";
import type { RefObject } from "react";
import { Pressable, Text, View } from "react-native";

import { AlertDialog, Input, Select, Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { SheetActions } from "./SheetActions";
import {
	DATE_FORMAT_OPTIONS,
	type DateFormatPreference,
	formatTimezoneLabel,
	TIMEZONES,
} from "./settingsData";

type HouseholdSettingsSheetsProps = {
	editNameRef: RefObject<SheetRef | null>;
	editTimezoneRef: RefObject<SheetRef | null>;
	editDateFormatRef: RefObject<SheetRef | null>;
	inviteComposerRef: RefObject<SheetRef | null>;
	draftName: string;
	draftTimezone: string;
	draftDateFormat: DateFormatPreference;
	inviteEmail: string;
	savingName: boolean;
	savingTimezone: boolean;
	savingDateFormat: boolean;
	sendingInvite: boolean;
	pendingRemoval: { displayName: string; userId: Id<"users"> } | null;
	removingMember: boolean;
	onDraftNameChange: (value: string) => void;
	onDraftTimezoneChange: (value: string) => void;
	onDraftDateFormatChange: (value: DateFormatPreference) => void;
	onInviteEmailChange: (value: string) => void;
	onSaveName: () => Promise<void>;
	onSaveTimezone: () => Promise<void>;
	onSaveDateFormat: () => Promise<void>;
	onSendInvite: () => Promise<void>;
	onCancelInvite: () => void;
	onRemovalOpenChange: (open: boolean) => void;
	onConfirmRemove: () => Promise<void>;
};

export const HouseholdSettingsSheets = ({
	editNameRef,
	editTimezoneRef,
	editDateFormatRef,
	inviteComposerRef,
	draftName,
	draftTimezone,
	draftDateFormat,
	inviteEmail,
	savingName,
	savingTimezone,
	savingDateFormat,
	sendingInvite,
	pendingRemoval,
	removingMember,
	onDraftNameChange,
	onDraftTimezoneChange,
	onDraftDateFormatChange,
	onInviteEmailChange,
	onSaveName,
	onSaveTimezone,
	onSaveDateFormat,
	onSendInvite,
	onCancelInvite,
	onRemovalOpenChange,
	onConfirmRemove,
}: HouseholdSettingsSheetsProps) => (
	<>
		<Sheet ref={editNameRef} title="Household name" enableDynamicSizing>
			<View className="gap-3">
				<Input
					bottomSheet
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
					searchable
					searchPlaceholder="Search timezones"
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
		<Sheet ref={editDateFormatRef} title="Household date format">
			<View className="gap-3">
				<View accessibilityRole="radiogroup" className="gap-2">
					{DATE_FORMAT_OPTIONS.map((option) => {
						const selected = option.value === draftDateFormat;

						return (
							<Pressable
								key={option.value}
								accessibilityRole="radio"
								accessibilityState={{ checked: selected }}
								disabled={savingDateFormat}
								className={clsx(
									"bg-surface border border-oat flex-row gap-3 items-center rounded-lg px-4 py-3",
									selected && "bg-sage-light border-sage",
									savingDateFormat && "opacity-60",
								)}
								onPress={() => onDraftDateFormatChange(option.value)}
							>
								<View
									className={clsx(
										"border border-espresso-30 h-5 items-center justify-center rounded-full w-5",
										selected && "border-sage-dark",
									)}
								>
									{selected ? (
										<View className="bg-sage-dark h-2.5 rounded-full w-2.5" />
									) : null}
								</View>
								<View className="flex-1 gap-1">
									<Text
										className={clsx(
											"text-espresso font-body-bold text-[15px] leading-[20px]",
											selected && "text-sage-dark",
										)}
									>
										{option.label}
									</Text>
									<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
										{option.description}
									</Text>
								</View>
							</Pressable>
						);
					})}
				</View>
				<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
					Used to interpret numeric dates in forwarded mail.
				</Text>
				<SheetActions
					disabled={savingDateFormat}
					saving={savingDateFormat}
					onCancel={() => editDateFormatRef.current?.dismiss()}
					onSave={onSaveDateFormat}
				/>
			</View>
		</Sheet>
		<Sheet ref={inviteComposerRef} title="Invite member" enableDynamicSizing>
			<View className="gap-3">
				<Input
					bottomSheet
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
