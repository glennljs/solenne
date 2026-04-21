import { IconButton } from "@solenne/ui";
import { useMatches } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { HeaderActionsSlot } from "./HeaderActions";
import { getCurrentNavItem } from "./navigation";

type MobileTopBarProps = {
	onOpenMenu: () => void;
};

export const MobileTopBar = ({ onOpenMenu }: MobileTopBarProps) => {
	const matches = useMatches();
	const currentPath = matches[matches.length - 1]?.pathname ?? "";
	const activeItem = getCurrentNavItem(currentPath);

	return (
		<header className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-oat bg-surface/80 px-4 backdrop-blur-md md:px-5 lg:left-60">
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
			<HeaderActionsSlot className="hidden items-center gap-2 lg:flex" />
		</header>
	);
};
