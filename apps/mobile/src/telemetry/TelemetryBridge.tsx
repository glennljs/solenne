import { useConvexAuth, useQuery } from "convex/react";
import { useGlobalSearchParams, usePathname } from "expo-router";
import { useEffect, useMemo, useRef } from "react";

import { api } from "@/convex/api";
import { trackEvent } from "@/lib/analytics";
import { groupHousehold, identifyUser, resetUser } from "@/lib/posthog";

function getEmailDomain(email: string | null | undefined): string | undefined {
	if (!email) return undefined;
	const [, domain] = email.trim().toLowerCase().split("@");
	return domain || undefined;
}

function serializeSearchParams(params: Record<string, unknown>): string {
	const entries = Object.entries(params)
		.flatMap(([key, value]) => {
			if (typeof value === "undefined") return [];
			if (Array.isArray(value)) {
				return value.map((nestedValue) => [key, String(nestedValue)] as const);
			}
			return [[key, String(value)] as const];
		})
		.sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

	const query = new URLSearchParams(
		entries.map(([key, value]) => [key, value]),
	).toString();
	return query ? `?${query}` : "";
}

export const TelemetryBridge = () => {
	const { isAuthenticated, isLoading } = useConvexAuth();
	const pathname = usePathname();
	const searchParams = useGlobalSearchParams();
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const href = useMemo(
		() => `${pathname}${serializeSearchParams(searchParams)}`,
		[pathname, searchParams],
	);
	const lastTrackedHrefRef = useRef<string | null>(null);
	const identifiedUserIdRef = useRef<string | null>(null);
	const groupedHouseholdIdRef = useRef<string | null>(null);

	useEffect(() => {
		if (!href || lastTrackedHrefRef.current === href) return;

		lastTrackedHrefRef.current = href;
		trackEvent("page_viewed", { path: href });
	}, [href]);

	useEffect(() => {
		if (!user?._id || identifiedUserIdRef.current === user._id) return;

		const emailDomain = getEmailDomain(user.email ?? undefined);
		identifyUser(user._id, {
			...(emailDomain ? { email_domain: emailDomain } : {}),
			has_name: Boolean(user.name?.trim()),
		});
		identifiedUserIdRef.current = user._id;
	}, [user?._id, user?.email, user?.name]);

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
