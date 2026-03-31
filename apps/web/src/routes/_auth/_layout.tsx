import { Outlet, createFileRoute } from "@tanstack/react-router";
import { Sidebar } from "../../components/shell/Sidebar";
import { BottomNav } from "../../components/shell/BottomNav";
import { MobileTopBar } from "../../components/shell/MobileTopBar";

export const Route = createFileRoute("/_auth/_layout")({
	component: AppShellLayout,
});

function AppShellLayout() {
	return (
		<div className="h-screen flex overflow-hidden">
			{/* Desktop sidebar */}
			<Sidebar />

			{/* Main content area */}
			<div className="flex-1 flex flex-col overflow-hidden">
				{/* Mobile top bar */}
				<MobileTopBar />

				{/* Scrollable content */}
				<main className="flex-1 overflow-y-auto pb-[var(--nav-height)] md:pb-0">
					<Outlet />
				</main>
			</div>

			{/* Mobile bottom nav */}
			<BottomNav />
		</div>
	);
}
