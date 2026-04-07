import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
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

interface AccountSectionProps {
	onDeletionStateChange?: (isDeleting: boolean) => void;
}

export function AccountSection({ onDeletionStateChange }: AccountSectionProps) {
	const signOut = useSignOut();
	const deleteAccount = useMutation(api.users.deleteAccount);
	const [deleting, setDeleting] = useState(false);

	const handleDeleteAccount = async () => {
		setDeleting(true);
		onDeletionStateChange?.(true);
		try {
			await deleteAccount();
			trackEvent("account_deleted");
			await signOut();
		} catch (err) {
			log.error("Delete account failed", {
				error: err instanceof Error ? err.message : String(err),
			});
			setDeleting(false);
			onDeletionStateChange?.(false);
		}
	};

	return (
		<section>
			<div className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--solenne-text-muted)] mb-2 pl-1">
				Account
			</div>
			<div className="bg-card border border-[var(--border)] rounded-[var(--radius)] shadow-[var(--solenne-card-shadow)] overflow-hidden">
				{/* Sign out */}
				<button
					type="button"
					className="flex justify-between items-center w-full px-4 md:px-[18px] py-3.5 border-b border-[var(--border)] cursor-pointer transition-colors duration-150 hover:bg-[var(--background)] active:bg-[var(--muted)] text-left"
					onClick={() => void signOut()}
				>
					<div className="flex items-center gap-3">
						<div className="w-[34px] h-[34px] rounded-[9px] bg-[var(--muted)] flex items-center justify-center text-base">
							🚪
						</div>
						<div className="font-display font-medium text-sm">Sign out</div>
					</div>
					<span className="text-[var(--solenne-text-faint)] text-lg">›</span>
				</button>

				{/* Delete account */}
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<button
							type="button"
							className="flex justify-between items-center w-full px-4 md:px-[18px] py-3.5 cursor-pointer transition-colors duration-150 hover:bg-[var(--background)] active:bg-[var(--muted)] text-left"
						>
							<div className="flex items-center gap-3">
								<div className="w-[34px] h-[34px] rounded-[9px] bg-[rgba(192,64,48,0.08)] flex items-center justify-center text-base">
									⚠️
								</div>
								<div>
									<div className="font-display font-medium text-sm text-[var(--solenne-danger)]">
										Delete account
									</div>
									<div className="text-xs text-[var(--solenne-text-muted)]">
										Permanently delete all data
									</div>
								</div>
							</div>
							<span className="text-[var(--solenne-text-faint)] text-lg">
								›
							</span>
						</button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle className="font-display">
								Delete your account?
							</AlertDialogTitle>
							<AlertDialogDescription>
								This permanently deletes your account. If you are the only
								active owner of a household, Solenne also deletes that household
								and its connected inbox history. If another owner remains, only
								your membership is removed. This action cannot be undone.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel className="font-display">
								Cancel
							</AlertDialogCancel>
							<AlertDialogAction
								onClick={() => void handleDeleteAccount()}
								disabled={deleting}
								className="bg-[var(--solenne-danger)] text-white hover:bg-[var(--solenne-danger)]/90 font-display"
							>
								{deleting ? "Deleting…" : "Delete account"}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</div>
		</section>
	);
}
