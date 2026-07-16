import { useConvexAuth, useQuery } from "convex/react";
import { useGlobalSearchParams, usePathname } from "expo-router";
import { useEffect, useMemo, useRef } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { groupHousehold, identifyUser, resetUser } from "@/lib/posthog";
import { getTelemetryPagePath } from "./authTelemetry";

function getEmailDomain(email: string | null | undefined): string | undefined {
	if (!email) return undefined;
	const [, domain] = email.trim().toLowerCase().split("@");
	return domain || undefined;
}

export const TelemetryBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const pathname = usePathname();
	const searchParams = useGlobalSearchParams();
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const href = useMemo(
		() => getTelemetryPagePath(pathname, searchParams),
		[pathname, searchParams],
	);
	const lastTrackedHrefRef = useRef<string | null>(null);
	const identifiedUserKeyRef = useRef<string | null>(null);
	const groupedHouseholdIdRef = useRef<string | null>(null);

	useEffect(() => {
		if (!href || lastTrackedHrefRef.current === href) return;

		lastTrackedHrefRef.current = href;
		trackEvent("page_viewed", { path: href });
	}, [href]);

	useEffect(() => {
		if (!user?._id) return;
		// The v2 onboarding cohort latches shortly after the first identify (a
		// brand-new user enrolls on onboarding mount), so key the dedupe on
		// user + cohort to re-identify once when it flips undefined -> "v2".
		const onboardingCohort = user.mobileOnboardingCohort ?? "legacy";
		const identifyKey = `${user._id}:${onboardingCohort}`;
		if (identifiedUserKeyRef.current === identifyKey) return;

		const emailDomain = getEmailDomain(user.email ?? undefined);
		identifyUser(user._id, {
			...(emailDomain ? { email_domain: emailDomain } : {}),
			has_name: Boolean(user.name?.trim()),
			onboarding_cohort: onboardingCohort,
		});
		identifiedUserKeyRef.current = identifyKey;
	}, [user?._id, user?.email, user?.name, user?.mobileOnboardingCohort]);

	useEffect(() => {
		if (!household?._id || groupedHouseholdIdRef.current === household._id) {
			return;
		}

		groupHousehold(household._id, {
			household_name: household.name,
			timezone: household.timezone,
		});
		groupedHouseholdIdRef.current = household._id;
	}, [household?._id, household?.name, household?.timezone]);

	useEffect(() => {
		if (isLoading || isAuthenticated) return;
		if (
			identifiedUserKeyRef.current === null &&
			groupedHouseholdIdRef.current === null
		) {
			return;
		}

		resetUser();
		identifiedUserKeyRef.current = null;
		groupedHouseholdIdRef.current = null;
	}, [isAuthenticated, isLoading]);

	return null;
};
