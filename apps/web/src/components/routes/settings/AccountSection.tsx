import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { useSignOut } from "../../../lib/useSignOut";

export function AccountSection() {
	const signOut = useSignOut();
	const deleteAccount = useMutation(api.users.deleteAccount);
	const [deleting, setDeleting] = useState(false);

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
		}
	};

	return (
		<section>
			<h2 className="text-lg font-medium mb-4">Account</h2>
			<div className="flex flex-col gap-6 max-w-sm">
				<div className="flex flex-col gap-1.5">
					<span className="text-sm font-medium">Session</span>
					<Button
						type="button"
						variant="outline"
						className="w-fit"
						onClick={() => void signOut()}
					>
						Sign out
					</Button>
				</div>

				<div className="flex flex-col gap-1.5">
					<span className="text-sm font-medium text-destructive">Danger zone</span>
					<p className="text-sm text-muted-foreground">
						Permanently delete your account and all associated data. This cannot be undone.
					</p>
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button type="button" variant="destructive" className="w-fit">
								Delete account
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Delete your account?</AlertDialogTitle>
								<AlertDialogDescription>
									This will permanently delete your account and all data associated
									with it, including any households you own. This action cannot be
									undone.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<AlertDialogAction
									onClick={() => void handleDeleteAccount()}
									disabled={deleting}
									className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
								>
									{deleting ? "Deleting…" : "Delete account"}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			</div>
		</section>
	);
}
