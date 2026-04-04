import { Link, useMatches } from "@tanstack/react-router";

const TABS = [
	{ to: "/dashboard", label: "Inbox", icon: "📬" },
	{ to: "/calendar", label: "Calendar", icon: "📅" },
	{ to: "/settings", label: "More", icon: "⚙️" },
] as const;

export function BottomNav() {
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";

	return (
		<nav className="md:hidden fixed bottom-0 inset-x-0 h-[var(--nav-height)] bg-[var(--background)]/85 backdrop-blur-[20px] backdrop-saturate-[1.4] border-t border-black/[0.06] flex justify-around pt-2 pb-5 z-50">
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
						className="flex flex-col items-center gap-[3px] px-4 py-1 relative [-webkit-tap-highlight-color:transparent] active:scale-[0.88] transition-transform duration-150"
					>
						{/* Active pill indicator */}
						<div
							className={`absolute top-0 w-10 h-[3px] rounded-b-[3px] bg-[var(--solenne-accent)] transition-opacity duration-250 ${
								isActive ? "opacity-100" : "opacity-0"
							}`}
						/>
						<span
							className={`text-[22px] leading-none transition-opacity duration-250 ${
								isActive ? "opacity-100" : "opacity-35"
							}`}
						>
							{tab.icon}
						</span>
						<span
							className={`font-display text-[10px] transition-colors duration-250 ${
								isActive
									? "text-[var(--solenne-accent)] font-bold"
									: "text-[var(--solenne-text-muted)] font-semibold"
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
