import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { SettingsPage } from "../../../components/routes/settings/SettingsPage";
import type { SettingsTab } from "../../../components/routes/settings/settingsTypes";
import { trackEvent } from "../../../lib/analytics";
import { prefetchSettingsQueries } from "../../../lib/settingsPrefetch";

const getSettingsTab = (value: unknown): SettingsTab | undefined => {
	if (
		value === "account" ||
		value === "billing" ||
		value === "notifications" ||
		value === "connected" ||
		value === "household" ||
		value === "help"
	) {
		return value;
	}

	return undefined;
};

export const Route = createFileRoute("/_auth/_layout/settings")({
	validateSearch: (search) => ({
		tab: getSettingsTab(search.tab),
	}),
	loader: ({ context: { queryClient } }) =>
		prefetchSettingsQueries(queryClient),
	component: SettingsRoute,
});

function SettingsRoute() {
	const navigate = useNavigate({ from: Route.fullPath });
	const { tab } = Route.useSearch();

	useEffect(() => {
		if (tab) trackEvent("settings_viewed", { tab });
	}, [tab]);

	return (
		<SettingsPage
			activeTab={tab}
			onTabChange={(nextTab) => {
				void navigate({
					search: (currentSearch) => ({
						...currentSearch,
						tab: nextTab,
					}),
				});
			}}
		/>
	);
}
