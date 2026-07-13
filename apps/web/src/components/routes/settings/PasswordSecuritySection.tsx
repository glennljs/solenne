import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useAction, useQuery } from "convex/react";
import { Eye, EyeOff } from "lucide-react";
import { type FormEvent, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { settingsInputClass, settingsTextActionClass } from "./settingsStyles";

export const PasswordSecuritySection = () => {
	const capabilities = useQuery(api.auth.getPasswordCapabilities);
	const changePassword = useAction(api.auth.changePassword);
	const [editing, setEditing] = useState(false);
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmation, setConfirmation] = useState("");
	const [showPasswords, setShowPasswords] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	if (!capabilities?.canChangePassword) return null;

	const resetForm = () => {
		setCurrentPassword("");
		setNewPassword("");
		setConfirmation("");
		setError(null);
		setEditing(false);
	};

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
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
			trackEvent("password_change_completed", { surface: "web" });
			resetForm();
			setSuccess("Password updated. Your other sessions have been signed out.");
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
				surface: "web",
				stage: isReauthFailure ? "reauth" : "update",
			});
		} finally {
			setSaving(false);
		}
	};

	return (
		<SettingsSection
			title="Security"
			description="Manage the password used for email sign-in."
		>
			<SettingsList>
				<SettingsRow
					title="Password"
					description="Changing it signs out every other Solenne session."
					action={
						<Button
							size="sm"
							variant="accent"
							className={settingsTextActionClass}
							onClick={() => {
								setSuccess(null);
								setEditing((open) => !open);
							}}
						>
							{editing ? "Close" : "Change password"}
						</Button>
					}
				/>
				{editing ? (
					<form onSubmit={handleSubmit} className="space-y-4 px-4 py-4 sm:px-5">
						<div className="grid gap-4 sm:grid-cols-2">
							<label className="space-y-1.5 text-xs font-medium text-espresso-75 sm:col-span-2">
								<span>Current password</span>
								<input
									type={showPasswords ? "text" : "password"}
									autoComplete="current-password"
									required
									value={currentPassword}
									onChange={(event) => setCurrentPassword(event.target.value)}
									className={settingsInputClass}
								/>
							</label>
							<label className="space-y-1.5 text-xs font-medium text-espresso-75">
								<span>New password</span>
								<input
									type={showPasswords ? "text" : "password"}
									autoComplete="new-password"
									minLength={8}
									required
									value={newPassword}
									onChange={(event) => setNewPassword(event.target.value)}
									className={settingsInputClass}
								/>
							</label>
							<label className="space-y-1.5 text-xs font-medium text-espresso-75">
								<span>Confirm new password</span>
								<input
									type={showPasswords ? "text" : "password"}
									autoComplete="new-password"
									minLength={8}
									required
									value={confirmation}
									onChange={(event) => setConfirmation(event.target.value)}
									className={settingsInputClass}
								/>
							</label>
						</div>
						<button
							type="button"
							onClick={() => setShowPasswords((visible) => !visible)}
							className="inline-flex items-center gap-1.5 text-xs font-medium text-espresso-50 hover:text-espresso"
						>
							{showPasswords ? (
								<EyeOff className="h-3.5 w-3.5" />
							) : (
								<Eye className="h-3.5 w-3.5" />
							)}
							{showPasswords ? "Hide passwords" : "Show passwords"}
						</button>
						{error ? (
							<p aria-live="polite" className="m-0 text-sm text-type-deadline">
								{error}
							</p>
						) : null}
						<div className="flex justify-end gap-3">
							<Button
								type="button"
								variant="ghost"
								disabled={saving}
								onClick={resetForm}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={saving}>
								{saving ? "Updating…" : "Update password"}
							</Button>
						</div>
					</form>
				) : null}
				{success ? (
					<p
						aria-live="polite"
						className="m-0 px-4 py-3 text-sm text-sage-dark sm:px-5"
					>
						{success}
					</p>
				) : null}
			</SettingsList>
		</SettingsSection>
	);
};
