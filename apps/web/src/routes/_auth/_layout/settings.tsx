import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "../../../components/routes/settings/SettingsPage";

export const Route = createFileRoute("/_auth/_layout/settings")({
	component: SettingsRoute,
});

function SettingsRoute() {
	return <SettingsPage />;
}
