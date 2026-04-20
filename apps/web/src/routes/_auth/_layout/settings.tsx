import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SettingsPage } from "../../../components/routes/settings/SettingsPage";
import type { SettingsTab } from "../../../components/routes/settings/settingsTypes";

const getSettingsTab = (value: unknown): SettingsTab | undefined => {
	if (
		value === "account" ||
		value === "connected" ||
		value === "household" ||
		value === "notifications"
	) {
		return value;
	}

	return undefined;
};

export const Route = createFileRoute("/_auth/_layout/settings")({
	validateSearch: (search) => ({
		tab: getSettingsTab(search.tab),
	}),
	component: SettingsRoute,
});

function SettingsRoute() {
	const navigate = useNavigate({ from: Route.fullPath });
	const { tab } = Route.useSearch();
	const activeTab = tab ?? "account";

	return (
		<SettingsPage
			activeTab={activeTab}
			onTabChange={(nextTab) => {
				void navigate({
					search: (currentSearch) => ({
						...currentSearch,
						tab: nextTab === "account" ? undefined : nextTab,
					}),
					replace: true,
				});
			}}
		/>
	);
}
