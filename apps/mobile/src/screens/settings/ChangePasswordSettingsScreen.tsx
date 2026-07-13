import { Ionicons } from "@expo/vector-icons";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/convex/api";
import { Button, Input } from "@/design/primitives";
import { solenneColors } from "@/design/tokens";
import { trackEvent } from "@/lib/analytics";
import { hapticSuccess } from "@/lib/haptics";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsSubScreen } from "./SettingsSubScreen";

export const ChangePasswordSettingsScreen = () => {
	const capabilities = useQuery(api.auth.getPasswordCapabilities);
	const changePassword = useAction(api.auth.changePassword);
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [showPasswords, setShowPasswords] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const handleSubmit = async () => {
		setError(null);
		setSuccess(null);
		if (newPassword.length < 8) {
			setError("Use a password with at least 8 characters.");
			return;
		}
		if (newPassword !== confirmation) {
			setError("The new passwords do not match.");
			return;
		}
		setSaving(true);
		try {
			await changePassword({ currentPassword, newPassword });
			setCurrentPassword("");
			setNewPassword("");
			setConfirmation("");
			setSuccess("Password updated. Your other sessions have been signed out.");
			trackEvent("password_change_completed", { surface: "mobile" });
			hapticSuccess();
		} catch (caught) {
			const message = caught instanceof Error ? caught.message : "";
			const isReauthFailure =
				message.includes("Current password") || message.includes("Too many");
			setError(
				message.includes("Too many")
					? "Too many attempts. Try again later."
					: message.includes("Current password")
						? "Current password is incorrect."
						: message.includes("not just used")
							? "Choose a password different from your current one."
							: "We couldn’t update your password. Please try again.",
			);
			trackEvent("password_change_failed", {
				surface: "mobile",
				stage: isReauthFailure ? "reauth" : "update",
			});
		} finally {
			setSaving(false);
		}
	};

	return (
		<SettingsSubScreen>
			<SettingsGroup
				title="Security"
				footer="Changing your password signs out every other Solenne session."
			>
				{capabilities === undefined ? (
					<View className="px-4 py-5">
						<Text className="text-espresso-50 font-body text-[14px]">
							Checking password settings
						</Text>
					</View>
				) : !capabilities.canChangePassword ? (
					<View className="gap-2 px-4 py-5">
						<Text className="text-espresso font-body-medium text-[15px]">
							Password sign-in isn’t enabled
						</Text>
						<Text className="text-espresso-50 font-body text-[13px] leading-[18px]">
							Continue managing this account through Apple or Google.
						</Text>
					</View>
				) : (
					<View className="gap-4 px-4 py-5">
						<View className="gap-2">
							<Text className="text-espresso-75 font-body-medium text-[13px]">
								Current password
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="current-password"
								onChangeText={setCurrentPassword}
								placeholder="Enter current password"
								secureTextEntry={!showPasswords}
								textContentType="password"
								value={currentPassword}
							/>
						</View>
						<View className="gap-2">
							<Text className="text-espresso-75 font-body-medium text-[13px]">
								New password
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="new-password"
								onChangeText={setNewPassword}
								placeholder="At least 8 characters"
								secureTextEntry={!showPasswords}
								textContentType="newPassword"
								value={newPassword}
							/>
						</View>
						<View className="gap-2">
							<Text className="text-espresso-75 font-body-medium text-[13px]">
								Confirm new password
							</Text>
							<Input
								autoCapitalize="none"
								autoComplete="new-password"
								onChangeText={setConfirmation}
								placeholder="Enter it again"
								secureTextEntry={!showPasswords}
								textContentType="newPassword"
								value={confirmation}
							/>
						</View>
						<Pressable
							accessibilityRole="button"
							onPress={() => setShowPasswords((visible) => !visible)}
							className="items-center self-start flex-row gap-2"
						>
							<Ionicons
								name={showPasswords ? "eye-off-outline" : "eye-outline"}
								size={16}
								color={solenneColors.espresso50}
							/>
							<Text className="text-espresso-50 font-body-medium text-[12px]">
								{showPasswords ? "Hide passwords" : "Show passwords"}
							</Text>
						</Pressable>
						{error ? (
							<Text
								accessibilityLiveRegion="polite"
								className="font-body text-[14px] leading-[20px]"
								style={{ color: solenneColors.typeDeadline }}
							>
								{error}
							</Text>
						) : null}
						{success ? (
							<Text
								accessibilityLiveRegion="polite"
								className="text-sage-dark font-body text-[14px] leading-[20px]"
							>
								{success}
							</Text>
						) : null}
						<Button
							disabled={
								saving ||
								!currentPassword ||
								newPassword.length < 8 ||
								confirmation.length < 8
							}
							isLoading={saving}
							onPress={() => void handleSubmit()}
							size="lg"
						>
							Update password
						</Button>
					</View>
				)}
			</SettingsGroup>
		</SettingsSubScreen>
	);
};
