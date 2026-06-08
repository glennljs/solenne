import type { LucideIcon } from "lucide-react";
import { Calendar, Inbox, Mail, Settings, Sparkles } from "lucide-react";

export type ShellNavId = "inbox" | "ask" | "calendar" | "emails" | "settings";

export type ShellNavItem = {
	id: ShellNavId;
	label: string;
	to: "/inbox" | "/ask" | "/calendar" | "/emails" | "/settings";
	icon: LucideIcon;
};

export const SHELL_NAV_ITEMS: readonly ShellNavItem[] = [
	{ id: "inbox", label: "Inbox", to: "/inbox", icon: Inbox },
	{ id: "ask", label: "Ask Sol", to: "/ask", icon: Sparkles },
	{ id: "calendar", label: "Calendar", to: "/calendar", icon: Calendar },
	{ id: "emails", label: "Emails", to: "/emails", icon: Mail },
	{ id: "settings", label: "Settings", to: "/settings", icon: Settings },
] as const;

export function getInitials(name: string | undefined | null): string {
	if (!name) return "?";

	return name
		.trim()
		.split(/\s+/)
		.map((part) => part[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export function getCurrentNavItem(pathname: string | undefined) {
	const currentPath = pathname ?? "";

	return (
		SHELL_NAV_ITEMS.find(
			(item) =>
				currentPath === item.to || currentPath.startsWith(`${item.to}/`),
		) ?? SHELL_NAV_ITEMS[0]
	);
}
