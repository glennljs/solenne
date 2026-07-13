import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type {
	BillingPrompt,
	BillingWriteBlockReason,
} from "@solenne/constants";
import {
	getBillingPrompt,
	getBillingWriteBlockReasonFromError,
} from "@solenne/constants";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";

type PromptState = {
	content: BillingPrompt;
	reason: BillingWriteBlockReason;
};

const fallbackReason = (status: string): BillingWriteBlockReason =>
	status === "none" ? "trial_not_started" : "subscription_inactive";

export const usePlanningWriteGate = (
	householdId: Id<"households"> | undefined,
) => {
	const navigate = useNavigate();
	const currentUser = useQuery(api.users.getCurrentUser);
	const access = useQuery(
		api.billing.getAccess,
		householdId ? { householdId } : "skip",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		householdId ? { householdId } : "skip",
	);
	const [promptState, setPromptState] = useState<PromptState | null>(null);
	const currentMembership = members?.find(
		({ member }) => member.userId === currentUser?._id,
	);
	const isOwner = currentMembership?.member.role === "owner";

	const showPrompt = useCallback(
		(reason: BillingWriteBlockReason, action: string) => {
			trackEvent("billing_write_blocked", {
				surface: "web",
				action,
				reason,
				role: isOwner ? "owner" : "member",
			});
			setPromptState({
				content: getBillingPrompt(reason, isOwner),
				reason,
			});
		},
		[isOwner],
	);

	const ensureCanWrite = useCallback(
		(action: string): boolean => {
			if (!access || access.canWritePlanning) return true;
			showPrompt(
				access.writeBlockReason ?? fallbackReason(access.status),
				action,
			);
			return false;
		},
		[access, showPrompt],
	);

	const handleWriteError = useCallback(
		(error: unknown, action: string): boolean => {
			const reason = getBillingWriteBlockReasonFromError(error);
			if (!reason) return false;
			showPrompt(reason, action);
			return true;
		},
		[showPrompt],
	);

	const closePrompt = useCallback(() => setPromptState(null), []);
	const openBilling = useCallback(() => {
		if (!promptState) return;
		trackEvent("billing_write_prompt_cta_clicked", {
			surface: "web",
			reason: promptState.reason,
		});
		setPromptState(null);
		void navigate({ to: "/settings", search: { tab: "billing" } });
	}, [navigate, promptState]);

	return {
		prompt: promptState?.content ?? null,
		ensureCanWrite,
		handleWriteError,
		showPrompt,
		closePrompt,
		openBilling,
	};
};
