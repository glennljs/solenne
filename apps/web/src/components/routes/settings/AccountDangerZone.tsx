import { api } from "@convex/_generated/api";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	Button,
} from "@solenne/ui";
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
	const [confirmOpen, setConfirmOpen] = useState(false);

	const handleDeleteAccount = async () => {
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
			setConfirmOpen(false);
		}
	};

	return (
		<SettingsSection title="Danger zone">
			<div className="rounded-xl border border-type-deadline/30 bg-surface p-4 sm:p-5">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
					<div className="min-w-0">
						<p className="m-0 text-sm font-medium text-espresso">
							Delete account
						</p>
						<p className="m-0 mt-0.5 text-xs leading-snug text-espresso-50">
							Permanently remove your account and all data. This cannot be
							undone.
						</p>
					</div>
					<Button
						disabled={deleting}
						onClick={() => setConfirmOpen(true)}
						className={`${settingsSmallButtonClass} !whitespace-nowrap self-start sm:self-auto`}
						size="sm"
						variant="danger"
					>
						{deleting ? "Deleting" : "Delete account"}
					</Button>
				</div>
			</div>
			<AlertDialog
				open={confirmOpen}
				onOpenChange={(open) => {
					if (!deleting) setConfirmOpen(open);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete your account?</AlertDialogTitle>
						<AlertDialogDescription>
							This permanently removes your account and all data. If you are the
							only owner of a household, that household's data may also be
							deleted. This cannot be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
						<AlertDialogAction
							variant="danger"
							disabled={deleting}
							onClick={(event) => {
								event.preventDefault();
								void handleDeleteAccount();
							}}
						>
							{deleting ? "Deleting" : "Delete account"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</SettingsSection>
	);
};
