import { IconButton } from "@solenne/ui";
import { useMatches } from "@tanstack/react-router";
import { Bell, Menu, User } from "lucide-react";
import { getCurrentNavItem } from "./navigation";

type MobileTopBarProps = {
	onOpenMenu: () => void;
};

export const MobileTopBar = ({ onOpenMenu }: MobileTopBarProps) => {
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";
	const activeItem = getCurrentNavItem(currentPath);

	return (
		<header className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between border-b border-oat bg-surface/80 px-4 backdrop-blur-md md:px-5 lg:left-60">
			<div className="flex min-w-0 items-center gap-3">
				<div className="lg:hidden">
					<IconButton
						aria-label="Open navigation"
						onClick={onOpenMenu}
						className="text-espresso-50 hover:bg-oat-light hover:text-espresso"
						size="lg"
					>
						<Menu />
					</IconButton>
				</div>
				<h1 className="m-0 font-display text-lg font-medium text-espresso">
					{activeItem.label}
				</h1>
			</div>
			<div className="flex items-center gap-3">
				<IconButton
					aria-label="Notifications"
					className="relative rounded-full bg-oat-light text-espresso-50 hover:bg-oat hover:text-espresso"
					size="lg"
				>
					<Bell />
					<span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-sage ring-2 ring-surface" />
				</IconButton>
				<span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sage-light text-sage-dark ring-1 ring-sage/12">
					<User className="h-6 w-6" />
				</span>
			</div>
		</header>
	);
};
