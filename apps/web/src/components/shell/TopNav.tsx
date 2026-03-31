import { api } from "@convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Settings, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "../ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useSignOut } from "../../lib/useSignOut";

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

export function TopNav() {
	const user = useQuery(api.users.getCurrentUser);
	const signOut = useSignOut();

	return (
		<header className="border-b bg-background">
			<div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
				<Link to="/dashboard" className="text-sm font-semibold tracking-tight">
					Solenne
				</Link>

				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<button type="button" className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
							<Avatar className="h-8 w-8 cursor-pointer">
								<AvatarFallback className="text-xs">
									{getInitials(user?.name)}
								</AvatarFallback>
							</Avatar>
						</button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-48">
						{user?.name && (
							<>
								<div className="px-2 py-1.5 text-sm font-medium truncate">
									{user.name}
								</div>
								<DropdownMenuSeparator />
							</>
						)}
						<DropdownMenuItem asChild>
							<Link to="/settings" className="flex items-center gap-2 cursor-pointer">
								<Settings className="h-4 w-4" />
								Settings
							</Link>
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							className="flex items-center gap-2 cursor-pointer text-destructive focus:text-destructive"
							onSelect={() => void signOut()}
						>
							<LogOut className="h-4 w-4" />
							Sign out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</header>
	);
}
