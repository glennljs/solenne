import type { Doc } from "@convex/_generated/dataModel";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type MemberWithUser = {
	member: Doc<"householdMembers">;
	user: Doc<"users"> | null;
};

interface HouseholdSectionProps {
	household: Doc<"households">;
	members: MemberWithUser[];
}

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

export function HouseholdSection({ household, members }: HouseholdSectionProps) {
	return (
		<section>
			<h1 className="text-2xl font-semibold tracking-tight mb-4">{household.name}</h1>
			<div className="flex flex-col gap-2">
				{members.map(({ member, user }) => (
					<div key={member._id} className="flex items-center gap-3">
						<Avatar className="h-8 w-8">
							<AvatarFallback className="text-xs">
								{getInitials(user?.name)}
							</AvatarFallback>
						</Avatar>
						<span className="text-sm">
							{user?.name ?? user?.email ?? "Unknown member"}
						</span>
						{member.role === "owner" && (
							<span className="text-xs text-muted-foreground">Owner</span>
						)}
					</div>
				))}
			</div>
		</section>
	);
}
