import { api } from "@convex/_generated/api";
import { useRouterState } from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import { useEffect, useRef } from "react";
import { trackEvent } from "../lib/analytics";
import { useConvexQuery as useQuery } from "../lib/convexQuery";
import { groupHousehold, identifyUser, resetUser } from "../lib/posthog";

function getEmailDomain(email: string | null | undefined): string | undefined {
	if (!email) return undefined;
	const [, domain] = email.trim().toLowerCase().split("@");
	return domain || undefined;
}

export const TelemetryBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const href = useRouterState({
		select: (state) => state.location.href,
	});
	const lastTrackedHrefRef = useRef<string | null>(null);
	const identifiedUserIdRef = useRef<string | null>(null);
	const groupedHouseholdIdRef = useRef<string | null>(null);

	useEffect(() => {
		if (!href || lastTrackedHrefRef.current === href) return;

		lastTrackedHrefRef.current = href;
		trackEvent("page_viewed", {
			path: href,
			title: document.title || undefined,
		});
	}, [href]);

	useEffect(() => {
		if (!user?._id || identifiedUserIdRef.current === user._id) return;

		identifyUser(user._id, {
			email_domain: getEmailDomain(user.email ?? undefined),
			has_name: Boolean(user.name?.trim()),
			timezone: user.timezone ?? undefined,
		});
		identifiedUserIdRef.current = user._id;
	}, [user?._id, user?.email, user?.name, user?.timezone]);

	useEffect(() => {
		if (!household?._id || groupedHouseholdIdRef.current === household._id)
			return;

		groupHousehold(household._id, {
			household_name: household.name,
		});
		groupedHouseholdIdRef.current = household._id;
	}, [household?._id, household?.name]);

	useEffect(() => {
		if (isLoading || isAuthenticated) return;
		if (
			identifiedUserIdRef.current === null &&
			groupedHouseholdIdRef.current === null
		) {
			return;
		}

		resetUser();
		identifiedUserIdRef.current = null;
		groupedHouseholdIdRef.current = null;
	}, [isAuthenticated, isLoading]);

	return null;
};
