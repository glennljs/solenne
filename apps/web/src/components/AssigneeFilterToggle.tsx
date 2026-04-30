import type { Id } from "@convex/_generated/dataModel";
import type { AssigneeFilterValue } from "@/lib/assigneeFilter";

type OtherMember = {
	userId: Id<"users">;
	label: string;
};

type AssigneeFilterToggleProps = {
	value: AssigneeFilterValue;
	otherMembers: OtherMember[];
	onChange: (value: AssigneeFilterValue) => void;
	ariaLabel?: string;
};

export const AssigneeFilterToggle = ({
	value,
	otherMembers,
	onChange,
	ariaLabel = "Filter by assignee",
}: AssigneeFilterToggleProps) => {
	const buttons: { value: AssigneeFilterValue; label: string }[] = [
		{ value: "mine", label: "Mine" },
		...otherMembers.map((member) => ({
			value: member.userId,
			label: member.label,
		})),
		{ value: "everyone", label: "Everyone" },
	];
	return (
		<div
			role="group"
			aria-label={ariaLabel}
			className="inline-flex rounded-full border border-oat bg-surface p-0.5 text-xs"
		>
			{buttons.map((button) => {
				const active = value === button.value;
				return (
					<button
						key={button.value}
						type="button"
						onClick={() => onChange(button.value)}
						aria-pressed={active}
						className={`cursor-pointer rounded-full border-none px-3 py-1 transition-colors ${
							active
								? "bg-sage/15 font-medium text-sage-dark"
								: "bg-transparent text-espresso-50 hover:text-espresso"
						}`}
					>
						{button.label}
					</button>
				);
			})}
		</div>
	);
};
