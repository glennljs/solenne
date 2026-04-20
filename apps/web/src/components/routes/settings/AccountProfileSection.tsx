import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { useConvexQuery as useQuery } from "../../../lib/convexQuery";
import { log } from "../../../lib/logger";
import { useSignOut } from "../../../lib/useSignOut";
import { ProfileEditForm } from "./ProfileEditForm";
import { SettingsList } from "./SettingsList";
import { SettingsRow } from "./SettingsRow";
import { SettingsSection } from "./SettingsSection";
import { settingsTextActionClass } from "./settingsStyles";

export const AccountProfileSection = () => {
	const user = useQuery(api.users.getCurrentUser);
	const updateProfile = useMutation(api.users.updateProfile);
	const signOut = useSignOut();
	const [editingProfile, setEditingProfile] = useState(false);
	const [name, setName] = useState("");
	const [timezone, setTimezone] = useState(
		Intl.DateTimeFormat().resolvedOptions().timeZone,
	);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (editingProfile || !user) return;
		setName(user.name ?? "");
		setTimezone(
			user.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
		);
	}, [editingProfile, user]);

	const handleSaveProfile = async () => {
		setSaving(true);
		try {
			await updateProfile({ name, timezone });
			trackEvent("profile_updated");
			setEditingProfile(false);
		} catch (err) {
			log.error("Profile update failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSaving(false);
		}
	};

	return (
		<SettingsSection title="Profile">
			<SettingsList>
				<SettingsRow
					title="Name"
					description={user?.name ?? "Add your name"}
					action={
						<Button
							onClick={() => setEditingProfile(true)}
							className={settingsTextActionClass}
							size="sm"
							variant="accent"
						>
							Edit
						</Button>
					}
				/>
				<SettingsRow
					title="Email"
					description={user?.email ?? "No email on file"}
				/>
				<SettingsRow
					title="Timezone"
					description={
						user?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
					}
					action={
						<Button
							onClick={() => setEditingProfile(true)}
							className={settingsTextActionClass}
							size="sm"
							variant="accent"
						>
							Change
						</Button>
					}
				/>
				{editingProfile ? (
					<ProfileEditForm
						draft={{ name, timezone }}
						saving={saving}
						onDraftChange={(draft) => {
							setName(draft.name);
							setTimezone(draft.timezone);
						}}
						onSave={handleSaveProfile}
						onCancel={() => setEditingProfile(false)}
					/>
				) : null}
				<SettingsRow
					title="Session"
					description="End this browser session and return to sign in."
					action={
						<Button
							onClick={() => void signOut()}
							className={settingsTextActionClass}
							size="sm"
							variant="accent"
						>
							Sign out
						</Button>
					}
				/>
			</SettingsList>
		</SettingsSection>
	);
};
