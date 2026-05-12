import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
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
	const updateProfile = useMutation(api.users.updateProfile);
	const resetProductTour = useMutation(api.users.resetProductTour);
	const deleteAccount = useMutation(api.users.deleteAccount);
	const { isSigningOut, signOut } = useMobileSignOut();
	const editProfileRef = useRef<SheetRef>(null);
	const [draftName, setDraftName] = useState("");
	const [savingProfile, setSavingProfile] = useState(false);
	const [resettingTour, setResettingTour] = useState(false);
	const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
	const [deletingAccount, setDeletingAccount] = useState(false);
	const displayName = user?.name?.trim() || user?.email || "Solenne member";
	const email = user?.email ?? "No email on file";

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

	const handleReplayTour = async () => {
		if (resettingTour) return;
		setResettingTour(true);
		try {
			await resetProductTour({});
			hapticSuccess();
			router.replace("/inbox");
		} catch (error) {
			console.warn("Product tour reset failed", {
				error: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setResettingTour(false);
		}
	};

	const handleDeleteAccount = async () => {
		setDeletingAccount(true);
		try {
			await deleteAccount({});
			trackEvent("account_deleted");
			hapticWarning();
			await signOut();
		} catch (error) {
			console.warn("Delete account failed", {
				error: error instanceof Error ? error.message : String(error),
			});
			setDeletingAccount(false);
			setConfirmDeleteOpen(false);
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

			<SettingsGroup title="Help">
				<SettingsRow
					disabled={resettingTour}
					label={resettingTour ? "Starting tour" : "Replay product tour"}
					description="Replay the quick walkthrough of Solenne's main features."
					tone="accent"
					onPress={() => {
						void handleReplayTour();
					}}
				/>
			</SettingsGroup>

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
				footer="Permanently removes your account and household data."
			>
				<SettingsRow
					disabled={deletingAccount}
					label={deletingAccount ? "Deleting account" : "Delete account"}
					tone="danger"
					onPress={() => setConfirmDeleteOpen(true)}
				/>
			</SettingsGroup>

			<Sheet ref={editProfileRef} title="Edit profile">
				<View className="gap-3">
					<Input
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
				description="This permanently removes your account and all data. If you are the only owner of a household, that household's data may also be deleted. This cannot be undone."
				confirmLabel={deletingAccount ? "Deleting" : "Delete account"}
				onConfirm={() => {
					void handleDeleteAccount();
				}}
			/>
		</SettingsSubScreen>
	);
};
