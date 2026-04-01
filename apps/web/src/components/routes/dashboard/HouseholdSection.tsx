import type { Doc } from "@convex/_generated/dataModel";

type MemberWithUser = {
	member: Doc<"householdMembers">;
	user: Doc<"users"> | null;
};

interface HouseholdSectionProps {
	members: MemberWithUser[];
}

const MEMBER_COLORS = ["#5b8c6d", "#4a7fb5", "#8b6ba8", "#d4930d", "#d95f2b"];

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
				<h1 className="font-display font-bold text-xl tracking-[-0.02em]">
					Action Inbox
				</h1>
				<p className="font-mono text-xs text-[var(--solenne-text-muted)] mt-1">
					{formatDate()}
				</p>
			</div>

			{/* Mobile greeting */}
			<div className="md:hidden">
				<h1 className="font-display font-[800] text-[26px] tracking-[-0.03em] leading-[1.15]">
					{getGreeting()}
					{firstName ? `, ${firstName}` : ""}
				</h1>
				<p className="font-mono text-xs text-[var(--solenne-text-muted)] mt-1 tracking-[0.01em]">
					{formatDate()}
				</p>
			</div>

			{/* Member chips */}
			<div className="flex gap-2 mt-4 overflow-x-auto">
				{members.map(({ member, user }, i) => (
					<div
						key={member._id}
						className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-card text-sm font-display font-medium text-[var(--solenne-text-secondary)] whitespace-nowrap"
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
