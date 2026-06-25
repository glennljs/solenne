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
import { useAction, useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { trackEvent } from "../../../lib/analytics";
import { log } from "../../../lib/logger";
import { useSignOut } from "../../../lib/useSignOut";
import { SettingsSection } from "./SettingsSection";
import { settingsSmallButtonClass } from "./settingsStyles";

export const AccountDangerZone = () => {
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const requestAccountDeletion = useAction(
		api.account_deletion_actions.requestAccountDeletion,
	);
	const cancelScheduledAccountDeletion = useMutation(
		api.users.cancelScheduledAccountDeletion,
	);
	const signOut = useSignOut();
	const [deleting, setDeleting] = useState(false);
	const [cancelingDeletion, setCancelingDeletion] = useState(false);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const hasSoleOwnedWebSubscription = useMemo(() => {
		if (!currentUser || !members || access?.managedVia !== "web") return false;
		const activeOwners = members.filter(
			(entry) =>
				entry.member.role === "owner" && entry.member.status === "active",
		);
		return (
			activeOwners.length === 1 &&
			activeOwners[0]?.member.userId === currentUser._id &&
			(access.entitlementActive ||
				["active", "in_grace", "trialing"].includes(access.status))
		);
	}, [access, currentUser, members]);
	const scheduledAt = currentUser?.accountDeletionScheduledAt;

	const handleDeleteAccount = async (mode: "immediate" | "period_end") => {
		setDeleting(true);
		setErrorMessage(null);
		try {
			const result = await requestAccountDeletion({ mode });
			if (result.kind === "deletion_scheduled") {
				trackEvent("account_deletion_scheduled", {
					deletionAt: result.deletionAt,
				});
				setDeleting(false);
				setConfirmOpen(false);
				return;
			}
			trackEvent("account_deleted");
			await signOut();
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Account deletion failed. Please try again.";
			log.error("Delete account failed", {
				error: message,
			});
			setErrorMessage(message);
			setDeleting(false);
		}
	};

	const handleKeepAccount = async () => {
		setCancelingDeletion(true);
		try {
			await cancelScheduledAccountDeletion();
			trackEvent("account_deletion_canceled");
		} catch (err) {
			log.error("Cancel scheduled account deletion failed", {
				error: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setCancelingDeletion(false);
		}
	};

	const scheduledDate = scheduledAt
		? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(
				new Date(scheduledAt),
			)
		: null;

	return (
		<SettingsSection title="Danger zone">
			<div className="rounded-xl border border-type-deadline/30 bg-surface p-4 sm:p-5">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
					<div className="min-w-0">
						<p className="m-0 text-sm font-medium text-espresso">
							{scheduledDate ? "Account deletion scheduled" : "Delete account"}
						</p>
						<p className="m-0 mt-0.5 text-xs leading-snug text-espresso-50">
							{scheduledDate
								? `Your account will be deleted after your subscription ends on ${scheduledDate}. Keeping your account will not reactivate the subscription.`
								: "Permanently remove your account and all data. This cannot be undone."}
						</p>
					</div>
					<Button
						disabled={deleting || cancelingDeletion}
						onClick={() => {
							if (scheduledDate) {
								void handleKeepAccount();
								return;
							}
							setErrorMessage(null);
							setConfirmOpen(true);
						}}
						className={`${settingsSmallButtonClass} !whitespace-nowrap self-start sm:self-auto`}
						size="sm"
						variant={scheduledDate ? "outline" : "danger"}
					>
						{cancelingDeletion
							? "Keeping account"
							: scheduledDate
								? "Keep account"
								: deleting
									? "Deleting"
									: "Delete account"}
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
							deleted. This cannot be undone. An active web subscription can be
							ended now or at the end of its current billing period.
						</AlertDialogDescription>
						{errorMessage ? (
							<p className="m-0 text-sm text-type-deadline">{errorMessage}</p>
						) : null}
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
						{hasSoleOwnedWebSubscription ? (
							<AlertDialogAction
								variant="outline"
								disabled={deleting}
								onClick={(event) => {
									event.preventDefault();
									void handleDeleteAccount("period_end");
								}}
							>
								{deleting ? "Working" : "Delete at period end"}
							</AlertDialogAction>
						) : null}
						<AlertDialogAction
							variant="danger"
							disabled={deleting}
							onClick={(event) => {
								event.preventDefault();
								void handleDeleteAccount("immediate");
							}}
						>
							{deleting
								? "Deleting"
								: hasSoleOwnedWebSubscription
									? "Delete now"
									: "Delete account"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</SettingsSection>
	);
};
