import { api } from "@convex/_generated/api";
import { Link, useMatches } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useSignOut } from "../../lib/useSignOut";

const NAV_ITEMS = [
	{ label: "Overview", section: true },
	{ to: "/dashboard", label: "Action Inbox", icon: "📬" },
	{ to: "/calendar", label: "Calendar", icon: "📅" },
	{ label: "Account", section: true },
	{ to: "/settings", label: "Settings", icon: "⚙️" },
] as const;

type NavItem = (typeof NAV_ITEMS)[number];

function getInitials(name: string | undefined | null): string {
	if (!name) return "?";
	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export function Sidebar() {
	const user = useQuery(api.users.getCurrentUser);
	const household = useQuery(api.households.getCurrentHousehold);
	const signOut = useSignOut();
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";

	return (
		<aside className="hidden md:flex w-[var(--sidebar-width)] flex-col flex-shrink-0 bg-[var(--sidebar)] border-r border-[var(--sidebar-border)] overflow-y-auto">
			{/* Brand */}
			<div className="px-6 pt-7 pb-8 flex items-center gap-2.5">
				<span className="font-display font-[800] text-[22px] text-[var(--solenne-accent)] lowercase tracking-[-0.04em]">
					solenne
				</span>
				{household?.name && (
					<span className="font-mono text-[10px] text-white/30 px-2 py-0.5 border border-white/[0.08] rounded-md whitespace-nowrap">
						{household.name}
					</span>
				)}
			</div>

			{/* Navigation */}
			<nav className="flex-1 px-3">
				{NAV_ITEMS.map((item) => {
					if ("section" in item && item.section) {
						return (
							<div
								key={item.label}
								className="font-display text-[10px] font-bold uppercase tracking-[0.08em] text-white/20 px-3 pt-5 pb-2"
							>
								{item.label}
							</div>
						);
					}
					const navItem = item as NavItem & { to: string; icon: string };
					const isActive = currentPath.startsWith(navItem.to);
					return (
						<Link
							key={navItem.to}
							to={navItem.to}
							search={{
								gmail: undefined,
								reason: undefined,
							}}
							className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] mb-0.5 transition-all duration-150 text-sm ${
								isActive
									? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-semibold"
									: "text-[var(--sidebar-foreground)] hover:bg-white/[0.06] hover:text-white/70"
							}`}
						>
							<span className="w-5 text-base flex-shrink-0">
								{navItem.icon}
							</span>
							<span className="font-display font-medium text-sm">
								{navItem.label}
							</span>
						</Link>
					);
				})}
			</nav>

			{/* User footer */}
			<div className="p-4 border-t border-white/[0.06]">
				<button
					type="button"
					onClick={() => void signOut()}
					className="flex items-center gap-2.5 w-full p-2 rounded-[10px] hover:bg-white/[0.06] transition-colors duration-150 text-left"
				>
					<div className="w-[34px] h-[34px] rounded-full bg-[rgba(217,95,43,0.2)] text-[var(--solenne-accent)] font-display font-bold text-sm flex items-center justify-center">
						{getInitials(user?.name)}
					</div>
					<div className="min-w-0">
						<div className="font-display font-semibold text-[13px] text-white/80 truncate">
							{user?.name ?? "User"}
						</div>
						<div className="text-[11px] text-white/30">Sign out</div>
					</div>
				</button>
			</div>
		</aside>
	);
}
