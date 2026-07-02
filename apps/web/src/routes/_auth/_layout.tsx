import {
	createFileRoute,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { Toaster } from "sonner";
import { BetaFeedbackToast } from "../../components/BetaFeedbackToast";
import { ProductTourProvider } from "../../components/ProductTour";
import { InboxReadOnlyNotice } from "../../components/routes/inbox/InboxReadOnlyNotice";
import { HeaderActionsProvider } from "../../components/shell/HeaderActions";
import {
	MobileNavProvider,
	useMobileNav,
} from "../../components/shell/MobileNavContext";
import { MobileTopBar } from "../../components/shell/MobileTopBar";
import { Sidebar } from "../../components/shell/Sidebar";

export const Route = createFileRoute("/_auth/_layout")({
	component: AppShellLayout,
});

function AppShellLayout() {
	return (
		<HeaderActionsProvider>
			<MobileNavProvider>
				<ProductTourProvider>
					<AppShellInner />
				</ProductTourProvider>
			</MobileNavProvider>
		</HeaderActionsProvider>
	);
}

function AppShellInner() {
	const { open, setOpen } = useMobileNav();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	// The read-only notice links to the billing settings tab, so suppress it
	// there to avoid a redundant "subscribe" prompt on the page it points to.
	const showReadOnlyNotice = !pathname.startsWith("/settings");
	return (
		<div className="flex min-h-screen bg-oat-light">
			<Sidebar mobileOpen={open} onMobileClose={() => setOpen(false)} />
			<div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-60">
				<MobileTopBar onOpenMenu={() => setOpen(true)} />
				<div className="h-16 shrink-0" />
				<main className="min-w-0 flex-1 p-4 md:p-5">
					{showReadOnlyNotice ? <InboxReadOnlyNotice /> : null}
					<Outlet />
				</main>
			</div>
			<BetaFeedbackToast />
			<Toaster
				position="bottom-right"
				toastOptions={{
					style: {
						background: "var(--color-surface)",
						border: "1px solid var(--color-oat)",
						color: "var(--color-espresso)",
					},
					actionButtonStyle: {
						background: "var(--color-sage)",
						color: "white",
					},
				}}
			/>
		</div>
	);
}
