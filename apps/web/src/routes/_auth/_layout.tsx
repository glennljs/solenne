import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { BetaFeedbackToast } from "../../components/BetaFeedbackToast";
import { HeaderActionsProvider } from "../../components/shell/HeaderActions";
import { MobileTopBar } from "../../components/shell/MobileTopBar";
import { Sidebar } from "../../components/shell/Sidebar";

export const Route = createFileRoute("/_auth/_layout")({
	component: AppShellLayout,
});

function AppShellLayout() {
	const [mobileNavOpen, setMobileNavOpen] = useState(false);

	return (
		<HeaderActionsProvider>
			<div className="flex min-h-screen bg-oat-light">
				<Sidebar
					mobileOpen={mobileNavOpen}
					onMobileClose={() => setMobileNavOpen(false)}
				/>
				<div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-60">
					<MobileTopBar onOpenMenu={() => setMobileNavOpen(true)} />
					<div className="h-16 shrink-0" />
					<main className="min-w-0 flex-1 p-4 md:p-5">
						<Outlet />
					</main>
				</div>
				<BetaFeedbackToast />
			</div>
		</HeaderActionsProvider>
	);
}
