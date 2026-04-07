import { api } from "@convex/_generated/api";
import { Link, useMatches } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { useSignOut } from "../../lib/useSignOut";

const NAV_ITEMS = [
	{ to: "/dashboard", label: "Inbox", icon: "all_inbox" },
	{ to: "/calendar", label: "Calendar", icon: "calendar_today" },
	{ to: "/settings", label: "Settings", icon: "settings" },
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

function Icon({ name }: { name: string }) {
	return (
		<span className="material-symbols-outlined" style={{ fontSize: "20px" }}>
			{name}
		</span>
	);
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
			<div className="px-6 pt-7 pb-6">
				<div className="flex items-center gap-3 mb-1.5">
					<div className="w-9 h-9 rounded-lg bg-[var(--primary-fixed)] flex items-center justify-center text-[var(--solenne-sage)]">
						<Icon name="home" />
					</div>
					<div>
						<h2 className="font-headline italic text-[var(--solenne-sage)] text-[17px] leading-tight">
							{household?.name ?? "Solenne"}
						</h2>
						<p className="text-[11px] text-[var(--solenne-text-muted)]">
							Your household
						</p>
					</div>
				</div>
			</div>

			{/* Navigation */}
			<nav className="flex-1 px-3">
				{NAV_ITEMS.map((item) => {
					const navItem = item as NavItem;
					const isActive = currentPath.startsWith(navItem.to);
					return (
						<Link
							key={navItem.to}
							to={navItem.to}
							search={{
								gmail: undefined,
								reason: undefined,
							}}
							className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all duration-150 text-sm ${
								isActive
									? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)] font-semibold"
									: "text-[var(--sidebar-foreground)] hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)]"
							}`}
						>
							<span
								className={`flex-shrink-0 transition-colors ${isActive ? "text-[var(--solenne-sage)]" : "text-[var(--outline)]"}`}
							>
								<Icon name={navItem.icon} />
							</span>
							<span className="font-body font-medium text-sm">
								{navItem.label}
							</span>
						</Link>
					);
				})}
			</nav>

			{/* User footer */}
			<div className="p-4 border-t border-[var(--sidebar-border)]">
				<button
					type="button"
					onClick={() => void signOut()}
					className="flex items-center gap-2.5 w-full p-2 rounded-lg hover:bg-[var(--surface-container-high)] transition-colors duration-150 text-left"
				>
					<div className="w-[34px] h-[34px] rounded-full bg-[var(--primary-fixed)] text-[var(--solenne-sage)] font-body font-bold text-sm flex items-center justify-center flex-shrink-0">
						{getInitials(user?.name)}
					</div>
					<div className="min-w-0">
						<div className="font-body font-semibold text-[13px] text-[var(--on-surface)] truncate">
							{user?.name ?? "User"}
						</div>
						<div className="text-[11px] text-[var(--solenne-text-muted)]">
							Sign out
						</div>
					</div>
				</button>
			</div>
		</aside>
	);
}
