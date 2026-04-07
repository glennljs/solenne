import { Link, useMatches } from "@tanstack/react-router";

const TABS = [
	{ to: "/dashboard", label: "Inbox", icon: "all_inbox" },
	{ to: "/calendar", label: "Calendar", icon: "calendar_today" },
	{ to: "/settings", label: "More", icon: "person" },
] as const;

function Icon({ name, filled }: { name: string; filled?: boolean }) {
	return (
		<span
			className="material-symbols-outlined"
			style={{
				fontSize: "22px",
				fontVariationSettings: filled
					? "'FILL' 1, 'wght' 300, 'GRAD' 0, 'opsz' 24"
					: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 24",
			}}
		>
			{name}
		</span>
	);
}

export function BottomNav() {
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";

	return (
		<nav className="md:hidden fixed bottom-0 inset-x-0 z-50 flex justify-around items-center px-4 pb-7 pt-3 bg-[var(--background)]/90 backdrop-blur-xl rounded-t-3xl border-t border-[var(--outline-variant)]/20 shadow-[0_-4px_20px_rgba(30,27,23,0.04)]">
			{TABS.map((tab) => {
				const isActive = currentPath.startsWith(tab.to);
				return (
					<Link
						key={tab.to}
						to={tab.to}
						search={{
							gmail: undefined,
							reason: undefined,
						}}
						className={`flex flex-col items-center justify-center gap-1 px-5 py-2 rounded-2xl transition-all duration-150 [-webkit-tap-highlight-color:transparent] active:scale-90 ${
							isActive
								? "bg-[var(--solenne-sage-soft)] text-[var(--solenne-sage)]"
								: "text-[var(--outline)]"
						}`}
					>
						<Icon name={tab.icon} filled={isActive} />
						<span
							className={`text-[10px] uppercase tracking-widest font-body transition-colors ${
								isActive ? "font-semibold" : ""
							}`}
						>
							{tab.label}
						</span>
					</Link>
				);
			})}
		</nav>
	);
}
