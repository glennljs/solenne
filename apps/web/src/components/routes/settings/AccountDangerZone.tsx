import { api } from "@convex/_generated/api";
import { Button } from "@solenne/ui";
import { useMutation } from "convex/react";
import { useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { useSignOut } from "../../../lib/useSignOut";
import { SettingsSection } from "./SettingsSection";
import { settingsSmallButtonClass } from "./settingsStyles";

export const AccountDangerZone = () => {
	const deleteAccount = useMutation(api.users.deleteAccount);
	const signOut = useSignOut();
	const [deleting, setDeleting] = useState(false);

	const handleDeleteAccount = async () => {
		const confirmed = window.confirm(
			"Delete your account? This permanently removes your account and may delete household data if you are the only owner.",
		);
		if (!confirmed) return;

		setDeleting(true);
		try {
			await deleteAccount();
			trackEvent("account_deleted");
			await signOut();
		} catch (err) {
			log.error("Delete account failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setDeleting(false);
		}
	};

	return (
		<SettingsSection title="Danger zone">
			<div className="rounded-xl border border-type-deadline/30 bg-surface p-5">
				<div className="flex items-center justify-between gap-4">
					<div>
						<p className="m-0 text-sm font-medium text-espresso">
							Delete account
						</p>
						<p className="m-0 mt-0.5 text-xs text-espresso-50">
							Permanently remove your account and all data. This cannot be
							undone.
						</p>
					</div>
					<Button
						disabled={deleting}
						onClick={() => void handleDeleteAccount()}
						className={settingsSmallButtonClass}
						size="sm"
						variant="danger"
					>
						{deleting ? "Deleting" : "Delete account"}
					</Button>
				</div>
			</div>
		</SettingsSection>
	);
};
