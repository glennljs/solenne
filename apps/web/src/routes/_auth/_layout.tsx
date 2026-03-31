import { Outlet, createFileRoute } from "@tanstack/react-router";
import { TopNav } from "../../components/shell/TopNav";

export const Route = createFileRoute("/_auth/_layout")({
	component: AppShellLayout,
});

function AppShellLayout() {
	return (
		<div className="min-h-screen flex flex-col">
			<TopNav />
			<main className="flex-1">
				<Outlet />
			</main>
		</div>
	);
}
