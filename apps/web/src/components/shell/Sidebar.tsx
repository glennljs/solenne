import { api } from "@convex/_generated/api";
import { IconButton } from "@solenne/ui";
import { Link, useMatches } from "@tanstack/react-router";
import { LogOut, X } from "lucide-react";
import { useConvexQuery as useQuery } from "@/lib/convexQuery";
import { useSignOut } from "@/lib/useSignOut";
import { Logo } from "./Logo";
import { getInitials, SHELL_NAV_ITEMS } from "./navigation";

type SidebarProps = {
	mobileOpen: boolean;
	onMobileClose: () => void;
};

type ShellNavVariant = "desktop" | "mobile";

type ShellNavProps = {
	currentPath: string;
	inboxBadgeLabel: string | null;
	variant: ShellNavVariant;
	onSelect?: () => void;
};

type LogoutButtonProps = {
	onClick: () => void;
};

const getInboxBadgeLabel = (count: number | undefined) => {
	if (!count || count <= 0) return null;
	return count > 99 ? "99+" : String(count);
};

const getShellNavTourId = (id: string, variant: ShellNavVariant) => {
	if (id === "ask") return `tour-nav-ask-${variant}`;
	if (id === "calendar") return `tour-nav-calendar-${variant}`;
	return undefined;
};

const ShellNav = ({
	currentPath,
	inboxBadgeLabel,
	variant,
	onSelect,
}: ShellNavProps) => (
	<nav className="flex-1 px-3 py-4">
		<ul className="m-0 list-none space-y-1 p-0">
			{SHELL_NAV_ITEMS.map((item) => {
				const isActive =
					currentPath === item.to || currentPath.startsWith(`${item.to}/`);
				const Icon = item.icon;
				const showBadge = item.id === "inbox" && inboxBadgeLabel !== null;

				return (
					<li key={item.id}>
						<Link
							to={item.to}
							preload="intent"
							onClick={onSelect}
							data-tour-id={getShellNavTourId(item.id, variant)}
							className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors ${
								isActive
									? "bg-sage-light text-sage-dark"
									: "text-espresso-50 hover:bg-oat-light hover:text-espresso"
							}`}
						>
							<Icon className="h-5 w-5 shrink-0" />
							<span className="min-w-0 flex-1 truncate">{item.label}</span>
							{showBadge ? (
								<span
									aria-hidden="true"
									className="ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-sage px-1.5 text-[11px] font-semibold leading-none text-surface"
								>
									{inboxBadgeLabel}
								</span>
							) : null}
							{item.id === "ask" ? (
								<span className="ml-auto inline-flex shrink-0 items-center rounded-full bg-sage-light px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide text-sage-dark">
									New
								</span>
							) : null}
						</Link>
					</li>
				);
			})}
		</ul>
	</nav>
);

const LogoutButton = ({ onClick }: LogoutButtonProps) => (
	<div className="group relative shrink-0">
		<IconButton
			aria-label="Logout"
			title="Logout"
			onClick={onClick}
			className="text-espresso-50 hover:bg-oat-light hover:text-espresso"
			size="lg"
		>
			<LogOut />
		</IconButton>
		<span
			aria-hidden="true"
			className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-md bg-espresso px-2 py-1 text-xs font-medium whitespace-nowrap text-surface opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
		>
			Logout
		</span>
	</div>
);

export const Sidebar = ({ mobileOpen, onMobileClose }: SidebarProps) => {
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";
	const household = useQuery(api.households.getCurrentHousehold);
	const members = useQuery(
		api.household_members.getMembersWithUsers,
		household ? { householdId: household._id } : "skip",
	);
	const inboxBadge = useQuery(
		api.inbox.getActionableBadgeCount,
		household ? { householdId: household._id } : "skip",
	);
	const inboxBadgeLabel = getInboxBadgeLabel(inboxBadge?.count);
	const householdLabel = household?.name ?? "Solenne";
	const memberCountLabel =
		members === undefined
			? "Loading members"
			: household === null
				? "Household"
				: `${members.length} member${members.length === 1 ? "" : "s"}`;
	const householdInitial = getInitials(householdLabel).slice(0, 1) || "S";
	const signOut = useSignOut();

	return (
		<>
			<aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-oat bg-surface lg:flex">
				<div className="flex h-16 items-center border-b border-oat px-5">
					<Logo size="sm" />
				</div>

				<ShellNav
					currentPath={currentPath}
					inboxBadgeLabel={inboxBadgeLabel}
					variant="desktop"
				/>

				<div className="border-t border-oat p-4">
					<div className="flex items-center gap-1">
						<Link
							to="/settings"
							search={{ tab: "household" }}
							preload="intent"
							data-tour-id="tour-household-settings-desktop"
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
						<LogoutButton onClick={() => void signOut()} />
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
							inboxBadgeLabel={inboxBadgeLabel}
							variant="mobile"
							onSelect={onMobileClose}
						/>
						<div className="border-t border-oat p-4">
							<div className="flex items-center gap-1">
								<Link
									to="/settings"
									search={{ tab: "household" }}
									preload="intent"
									onClick={onMobileClose}
									data-tour-id="tour-household-settings-mobile"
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
								<LogoutButton onClick={() => void signOut()} />
							</div>
						</div>
					</aside>
				</div>
			) : null}
		</>
	);
};
