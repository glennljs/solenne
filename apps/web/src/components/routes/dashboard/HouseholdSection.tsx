import type { Doc, Id } from "@convex/_generated/dataModel";

type MemberWithUser = {
	member: Doc<"householdMembers">;
	user: {
		_id: Id<"users">;
		email?: string;
		name?: string;
	};
};

interface HouseholdSectionProps {
	members: MemberWithUser[];
}

const MEMBER_COLORS = ["#516051", "#4e6170", "#8b6ba8", "#d4930d", "#874d39"];

function getGreeting(): string {
	const hour = new Date().getHours();
	if (hour < 12) return "Good morning";
	if (hour < 18) return "Good afternoon";
	return "Good evening";
}

function formatDate(): string {
	return new Date().toLocaleDateString("en-US", {
		weekday: "long",
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

export function HouseholdSection({ members }: HouseholdSectionProps) {
	const firstName = members[0]?.user?.name?.split(" ")[0];

	return (
		<section>
			{/* Desktop header */}
			<div className="hidden md:block">
				<h1 className="font-headline text-4xl text-[var(--on-surface)]">
					Inbox
				</h1>
				<p className="font-body text-sm text-[var(--on-surface-variant)] mt-1">
					{formatDate()}
				</p>
			</div>

			{/* Mobile greeting */}
			<div className="md:hidden">
				<h1 className="font-headline text-3xl text-[var(--on-surface)] leading-snug">
					{getGreeting()}
					{firstName ? `, ${firstName}` : ""}
				</h1>
				<p className="font-body text-xs text-[var(--solenne-text-muted)] mt-1">
					{formatDate()}
				</p>
			</div>

			{/* Member chips */}
			<div className="flex gap-2 mt-4 overflow-x-auto items-center">
				<span className="text-xs text-[var(--solenne-text-muted)] font-body mr-1 flex-shrink-0">
					Members
				</span>
				{members.map(({ member, user }, i) => (
					<div
						key={member._id}
						className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--surface-container-low)] text-sm font-body font-medium text-[var(--on-surface-variant)] whitespace-nowrap"
					>
						<span
							className="w-[7px] h-[7px] rounded-full flex-shrink-0"
							style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}
						/>
						{user?.name ?? "Unknown"}
					</div>
				))}
			</div>
		</section>
	);
}
