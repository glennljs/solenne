import { api } from "@convex/_generated/api";
import { IconButton } from "@solenne/ui";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useMatches } from "@tanstack/react-router";
import { LogOut, X } from "lucide-react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { prefetchEmailListQueries } from "@/lib/emailListPrefetch";
import { prefetchSettingsQueries } from "@/lib/settingsPrefetch";
import { useSignOut } from "@/lib/useSignOut";
import { Logo } from "./Logo";
import { getInitials, SHELL_NAV_ITEMS, type ShellNavId } from "./navigation";

type SidebarProps = {
	mobileOpen: boolean;
	onMobileClose: () => void;
};

type ShellNavProps = {
	currentPath: string;
	onSelect?: () => void;
	onNavIntent: (id: ShellNavId) => void;
};

const ShellNav = ({ currentPath, onSelect, onNavIntent }: ShellNavProps) => (
	<nav className="flex-1 px-3 py-4">
		<ul className="m-0 list-none space-y-1 p-0">
			{SHELL_NAV_ITEMS.map((item) => {
				const isActive =
					currentPath === item.to || currentPath.startsWith(`${item.to}/`);
				const Icon = item.icon;
				const handleIntent = () => onNavIntent(item.id);

				return (
					<li key={item.id}>
						<Link
							to={item.to}
							onClick={onSelect}
							onFocus={handleIntent}
							onMouseEnter={handleIntent}
							onTouchStart={handleIntent}
							className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors ${
								isActive
									? "bg-sage-light text-sage-dark"
									: "text-espresso-50 hover:bg-oat-light hover:text-espresso"
							}`}
						>
							<Icon className="h-5 w-5 shrink-0" />
							{item.label}
						</Link>
					</li>
				);
			})}
		</ul>
	</nav>
);

export const Sidebar = ({ mobileOpen, onMobileClose }: SidebarProps) => {
	const queryClient = useQueryClient();
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const householdLabel = household?.name ?? "Solenne";
	const memberCountLabel =
		members === undefined
			? "Loading members"
			: household === null
				? "Household"
				: `${members.length} member${members.length === 1 ? "" : "s"}`;
	const householdInitial = getInitials(householdLabel).slice(0, 1) || "S";
	const signOut = useSignOut();
	const handleNavIntent = (id: ShellNavId) => {
		if (id === "emails") void prefetchEmailListQueries(queryClient);
		if (id === "settings") void prefetchSettingsQueries(queryClient);
	};
	const handleSettingsIntent = () => handleNavIntent("settings");

	return (
		<>
			<aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-oat bg-surface lg:flex">
				<div className="flex h-16 items-center border-b border-oat px-5">
					<Logo size="sm" />
				</div>

				<ShellNav currentPath={currentPath} onNavIntent={handleNavIntent} />

				<div className="border-t border-oat p-4">
					<div className="flex items-center gap-1">
						<Link
							to="/settings"
							search={{ tab: "household" }}
							onFocus={handleSettingsIntent}
							onMouseEnter={handleSettingsIntent}
							onTouchStart={handleSettingsIntent}
							className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-sm no-underline transition-colors hover:bg-oat-light"
						>
							<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-light text-xs font-semibold text-sage-dark">
								{householdInitial}
							</div>
							<div className="min-w-0 flex-1">
								<p className="m-0 truncate text-sm font-medium text-espresso">
									{householdLabel}
								</p>
								<p className="m-0 text-xs text-espresso-50">
									{memberCountLabel}
								</p>
							</div>
						</Link>
						<IconButton
							aria-label="Sign out"
							onClick={() => void signOut()}
							className="shrink-0 text-espresso-50 hover:bg-oat-light hover:text-espresso"
							size="lg"
						>
							<LogOut />
						</IconButton>
					</div>
				</div>
			</aside>

			{mobileOpen ? (
				<div className="fixed inset-0 z-40 lg:hidden">
					<button
						type="button"
						aria-label="Close navigation"
						onClick={onMobileClose}
						className="absolute inset-0 bg-espresso/20 backdrop-blur-sm"
					/>
					<aside className="absolute inset-y-0 left-0 w-64 animate-slide-in-right bg-surface shadow-lg">
						<div className="flex h-16 items-center justify-between border-b border-oat px-5">
							<Logo size="sm" />
							<IconButton
								aria-label="Close navigation"
								onClick={onMobileClose}
								className="rounded-full bg-oat-light text-espresso-50 hover:bg-oat hover:text-espresso"
								size="lg"
							>
								<X />
							</IconButton>
						</div>
						<ShellNav
							currentPath={currentPath}
							onSelect={onMobileClose}
							onNavIntent={handleNavIntent}
						/>
						<div className="border-t border-oat p-4">
							<div className="flex items-center gap-1">
								<Link
									to="/settings"
									search={{ tab: "household" }}
									onClick={onMobileClose}
									onFocus={handleSettingsIntent}
									onMouseEnter={handleSettingsIntent}
									onTouchStart={handleSettingsIntent}
									className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-sm no-underline transition-colors hover:bg-oat-light"
								>
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-light text-xs font-semibold text-sage-dark">
										{householdInitial}
									</div>
									<div className="min-w-0 flex-1">
										<p className="m-0 truncate text-sm font-medium text-espresso">
											{householdLabel}
										</p>
										<p className="m-0 text-xs text-espresso-50">
											{memberCountLabel}
										</p>
									</div>
								</Link>
								<IconButton
									aria-label="Sign out"
									onClick={() => void signOut()}
									className="shrink-0 text-espresso-50 hover:bg-oat-light hover:text-espresso"
									size="lg"
								>
									<LogOut />
								</IconButton>
							</div>
						</div>
					</aside>
				</div>
			) : null}
		</>
	);
};
