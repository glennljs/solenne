import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { api } from "@/convex/api";
import { useMobileSignOut } from "@/auth/useMobileSignOut";
import { AlertDialog, Avatar, Button, Input, Sheet } from "@/design/primitives";
import type { SheetRef } from "@/design/primitives/Sheet";
import { fontFamilies } from "@/design/fonts";
import { solenneColors, solenneSpacing } from "@/design/tokens";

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

	const handleSaveProfile = async () => {
		setSavingProfile(true);
		try {
			await updateProfile({ name: draftName });
			editProfileRef.current?.dismiss();
		} catch (error) {
			console.warn("Profile update failed", {
				error: error instanceof Error ? error.message : String(error)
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
			router.replace("/inbox");
		} catch (error) {
			console.warn("Product tour reset failed", {
				error: error instanceof Error ? error.message : String(error)
			});
		} finally {
			setResettingTour(false);
		}
	};

	const handleDeleteAccount = async () => {
		setDeletingAccount(true);
		try {
			await deleteAccount({});
			await signOut();
		} catch (error) {
			console.warn("Delete account failed", {
				error: error instanceof Error ? error.message : String(error)
			});
			setDeletingAccount(false);
			setConfirmDeleteOpen(false);
		}
	};

	return (
		<SettingsSubScreen>
			<View style={styles.profileBlock}>
				<Avatar initials={initialsFor(displayName)} size="lg" />
				<Text style={styles.name}>{displayName}</Text>
				<Text style={styles.email}>{email}</Text>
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

			<SettingsGroup title="Danger zone" footer="Permanently removes your account and household data.">
				<SettingsRow
					disabled={deletingAccount}
					label={deletingAccount ? "Deleting account" : "Delete account"}
					tone="danger"
					onPress={() => setConfirmDeleteOpen(true)}
				/>
			</SettingsGroup>

			<Sheet ref={editProfileRef} title="Edit profile">
				<View style={styles.sheetBody}>
					<Input
						autoCapitalize="words"
						autoCorrect
						editable={!savingProfile}
						onChangeText={setDraftName}
						placeholder="Your name"
						returnKeyType="done"
						value={draftName}
					/>
					<Text style={styles.sheetHelp}>Visible to household members.</Text>
					<View style={styles.sheetActions}>
						<Button
							disabled={savingProfile}
							size="sm"
							variant="ghost"
							style={styles.sheetAction}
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
							style={styles.sheetAction}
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

const styles = StyleSheet.create({
	profileBlock: {
		alignItems: "center",
		gap: solenneSpacing[2],
		paddingVertical: solenneSpacing[3]
	},
	name: {
		color: solenneColors.espresso,
		fontFamily: fontFamilies.displayBold,
		fontSize: 22,
		lineHeight: 28
	},
	email: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 14,
		lineHeight: 20
	},
	sheetBody: {
		gap: solenneSpacing[3]
	},
	sheetHelp: {
		color: solenneColors.espresso50,
		fontFamily: fontFamilies.bodyRegular,
		fontSize: 12,
		lineHeight: 16
	},
	sheetActions: {
		flexDirection: "row",
		gap: solenneSpacing[3],
		justifyContent: "flex-end"
	},
	sheetAction: {
		flex: 1
	}
});
