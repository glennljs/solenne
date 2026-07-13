import { useAction, useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useMobileSignOut } from "@/auth/useMobileSignOut";
import { api } from "@/convex/api";
import { AlertDialog, Avatar, Button, Input, Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess, hapticWarning } from "@/lib/haptics";

import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { SettingsSubScreen } from "./SettingsSubScreen";

const initialsFor = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();

export const AccountSettingsScreen = () => {
	const router = useRouter();
	const user = useQuery(api.users.getCurrentUser);
	const passwordCapabilities = useQuery(api.auth.getPasswordCapabilities);
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const updateProfile = useMutation(api.users.updateProfile);
	const requestAccountDeletion = useAction(
		api.account_deletion_actions.requestAccountDeletion,
	);
	const cancelScheduledAccountDeletion = useMutation(
		api.users.cancelScheduledAccountDeletion,
	);
	const { isSigningOut, signOut } = useMobileSignOut();
	const editProfileRef = useRef<SheetRef>(null);
	const [draftName, setDraftName] = useState("");
	const [savingProfile, setSavingProfile] = useState(false);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
	const [deletingAccount, setDeletingAccount] = useState(false);
	const [cancelingDeletion, setCancelingDeletion] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const displayName = user?.name?.trim() || user?.email || "Solenne member";
	const email = user?.email ?? "No email on file";
	const hasSoleOwnedWebSubscription = useMemo(() => {
		if (!user || !members || access?.managedVia !== "web") return false;
		const activeOwners = members.filter(
			(entry) =>
				entry.member.role === "owner" && entry.member.status === "active",
		);
		return (
			activeOwners.length === 1 &&
			activeOwners[0]?.member.userId === user._id &&
			(access.entitlementActive ||
				["active", "in_grace", "trialing"].includes(access.status))
		);
	}, [access, members, user]);
	const scheduledDate = user?.accountDeletionScheduledAt
		? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(
				new Date(user.accountDeletionScheduledAt),
			)
		: null;

	useEffect(() => {
		trackEvent("settings_viewed", { tab: "account" });
	}, []);

	const handleSaveProfile = async () => {
		setSavingProfile(true);
		try {
			await updateProfile({ name: draftName });
			trackEvent("profile_updated");
			hapticSuccess();
			editProfileRef.current?.dismiss();
		} catch (error) {
			console.warn("Profile update failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSavingProfile(false);
		}
	};

	const handleDeleteAccount = async (mode: "immediate" | "period_end") => {
		setDeletingAccount(true);
		setDeleteError(null);
		try {
			const result = await requestAccountDeletion({ mode });
			if (result.kind === "deletion_scheduled") {
				trackEvent("account_deletion_scheduled", {
					deletionAt: result.deletionAt,
				});
				hapticWarning();
				setDeletingAccount(false);
				setConfirmDeleteOpen(false);
				return;
			}
			trackEvent("account_deleted");
			hapticWarning();
			await signOut();
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Account deletion failed. Please try again.";
			console.warn("Delete account failed", {
				error: message,
			});
			setDeleteError(message);
			setDeletingAccount(false);
		}
	};

	const handleKeepAccount = async () => {
		setCancelingDeletion(true);
		try {
			await cancelScheduledAccountDeletion({});
			trackEvent("account_deletion_canceled");
			hapticSuccess();
		} catch (error) {
			console.warn("Cancel scheduled account deletion failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setCancelingDeletion(false);
		}
	};

	return (
		<SettingsSubScreen>
			<View className="items-center gap-2 py-3">
				<Avatar initials={initialsFor(displayName)} size="lg" />
				<Text className="text-espresso font-display text-[22px] leading-[28px]">
					{displayName}
				</Text>
				<Text className="text-espresso-50 font-body text-[14px] leading-[20px]">
					{email}
				</Text>
			</View>

			<SettingsGroup title="Profile">
				<SettingsRow
					label="Name"
					value={user === undefined ? "Loading" : user?.name || "Add your name"}
					showChevron
					onPress={() => {
						setDraftName(user?.name ?? "");
						editProfileRef.current?.present();
					}}
				/>
				<SettingsRow label="Email" value={email} />
			</SettingsGroup>

			{passwordCapabilities?.canChangePassword ? (
				<SettingsGroup title="Security">
					<SettingsRow
						label="Change password"
						description="Signs out your other sessions"
						showChevron
						onPress={() => router.push("/settings/change-password")}
					/>
				</SettingsGroup>
			) : null}

			<SettingsGroup title="Session">
				<SettingsRow
					disabled={isSigningOut || deletingAccount}
					label={isSigningOut ? "Signing out" : "Sign out"}
					tone="accent"
					onPress={() => {
						void signOut();
					}}
				/>
			</SettingsGroup>

			<SettingsGroup
				title="Danger zone"
				footer={
					scheduledDate
						? `Deletion is scheduled for ${scheduledDate}. Keeping your account will not reactivate the subscription.`
						: "Permanently removes your account and household data."
				}
			>
				<SettingsRow
					disabled={deletingAccount || cancelingDeletion}
					label={
						cancelingDeletion
							? "Keeping account"
							: scheduledDate
								? "Keep account"
								: deletingAccount
									? "Deleting account"
									: "Delete account"
					}
					tone={scheduledDate ? "accent" : "danger"}
					onPress={() => {
						if (scheduledDate) {
							void handleKeepAccount();
							return;
						}
						setDeleteError(null);
						setConfirmDeleteOpen(true);
					}}
				/>
			</SettingsGroup>

			<Sheet ref={editProfileRef} title="Edit profile" enableDynamicSizing>
				<View className="gap-3">
					<Input
						bottomSheet
						autoCapitalize="words"
						autoCorrect
						editable={!savingProfile}
						onChangeText={setDraftName}
						placeholder="Your name"
						returnKeyType="done"
						value={draftName}
					/>
					<Text className="text-espresso-50 font-body text-[12px] leading-[16px]">
						Visible to household members.
					</Text>
					<View className="flex-row gap-3 justify-end">
						<Button
							disabled={savingProfile}
							size="sm"
							variant="ghost"
							className="flex-1"
							onPress={() => {
								if (!savingProfile) editProfileRef.current?.dismiss();
							}}
						>
							Cancel
						</Button>
						<Button
							disabled={savingProfile}
							isLoading={savingProfile}
							size="sm"
							className="flex-1"
							onPress={() => {
								void handleSaveProfile();
							}}
						>
							Save
						</Button>
					</View>
				</View>
			</Sheet>
			<AlertDialog
				open={confirmDeleteOpen}
				onOpenChange={(open) => {
					if (!deletingAccount) setConfirmDeleteOpen(open);
				}}
				title="Delete your account?"
				description="This permanently removes your account and all data. If you are the only owner of a household, that household's data may also be deleted. This cannot be undone. An active web subscription can be ended now or at the end of its current billing period."
				confirmDisabled={deletingAccount}
				confirmLabel={
					deletingAccount
						? "Deleting"
						: hasSoleOwnedWebSubscription
							? "Delete now"
							: "Delete account"
				}
				onConfirm={() => {
					void handleDeleteAccount("immediate");
				}}
			>
				{hasSoleOwnedWebSubscription ? (
					<Button
						disabled={deletingAccount}
						size="sm"
						variant="outline"
						onPress={() => {
							void handleDeleteAccount("period_end");
						}}
					>
						{deletingAccount ? "Working" : "Delete at period end"}
					</Button>
				) : null}
				{deleteError ? (
					<Text className="text-type-deadline font-body text-[12px] leading-[16px]">
						{deleteError}
					</Text>
				) : null}
			</AlertDialog>
		</SettingsSubScreen>
	);
};
