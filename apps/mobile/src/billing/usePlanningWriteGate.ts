import type { BillingWriteBlockReason } from "@solenne/constants";
import {
	getBillingPrompt,
	getBillingWriteBlockReasonFromError,
} from "@solenne/constants";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { Alert } from "react-native";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";

const fallbackReason = (status: string): BillingWriteBlockReason =>
	status === "none" ? "trial_not_started" : "subscription_inactive";

export const usePlanningWriteGate = () => {
	const router = useRouter();
	const household = useQuery(api.households.getCurrentHousehold);
	const currentUser = useQuery(api.users.getCurrentUser);
	const access = useQuery(
		api.billing.getAccess,
		household ? { householdId: household._id } : "skip",
	);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const currentMembership = members?.find(
		({ member }) => member.userId === currentUser?._id,
	);
	const isOwner = currentMembership?.member.role === "owner";

	const showPrompt = useCallback(
		(reason: BillingWriteBlockReason, action: string) => {
			const prompt = getBillingPrompt(reason, isOwner);
			trackEvent("billing_write_blocked", {
				surface: "ios",
				action,
				reason,
				role: isOwner ? "owner" : "member",
			});
			const buttons = isOwner
				? [
						{ text: "Not now", style: "cancel" as const },
						{
							text: prompt.ctaLabel ?? "View billing",
							onPress: () => {
								trackEvent("billing_write_prompt_cta_clicked", {
									surface: "ios",
									reason,
								});
								router.push("/settings/billing");
							},
						},
					]
				: [{ text: "OK" }];
			Alert.alert(prompt.title, prompt.message, buttons);
		},
		[isOwner, router],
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

	return {
		// Exposed for useApprovalPaywallGate, which needs the raw billing status
		// and role to decide whether an approval attempt should open the trial
		// paywall instead of the blocked prompt.
		access,
		ensureCanWrite,
		handleWriteError,
		household,
		isOwner,
		showPrompt,
	};
};
