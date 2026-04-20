import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type TypeBadgeItemType =
	| "task"
	| "event"
	| "deadline"
	| "payment"
	| "form"
	| "pickup"
	| "bring"
	| "fyi"
	| "other";

export type TypeBadgeProps = HTMLAttributes<HTMLSpanElement> & {
	itemType: TypeBadgeItemType;
	label?: string;
};

const LABELS: Record<TypeBadgeItemType, string> = {
	task: "Task",
	event: "Event",
	deadline: "Deadline",
	payment: "Payment",
	form: "Form",
	pickup: "Pickup",
	bring: "Bring",
	fyi: "FYI",
	other: "Other",
};

export function TypeBadge({
	className,
	itemType,
	label,
	...props
}: TypeBadgeProps) {
	const resolvedLabel = label ?? LABELS[itemType];

	return (
		<span
			{...props}
			className={cx("su-type-badge", className)}
			data-item-type={itemType}
		>
			{resolvedLabel}
		</span>
	);
}
