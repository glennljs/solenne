import type { HTMLAttributes } from "react";
import { Avatar } from "../components/Avatar";
import { cx } from "../cx";

export type AssigneeChipProps = HTMLAttributes<HTMLSpanElement> & {
	initials: string;
	label: string;
};

export function AssigneeChip({
	className,
	initials,
	label,
	...props
}: AssigneeChipProps) {
	return (
		<span {...props} className={cx("su-assignee-chip", className)}>
			<Avatar initials={initials} />
			{label}
		</span>
	);
}
