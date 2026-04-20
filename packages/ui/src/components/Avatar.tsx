import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
	initials: string;
};

export function Avatar({
	className,
	initials,
	...props
}: AvatarProps) {
	return (
		<span {...props} className={cx("su-assignee-avatar", className)}>
			{initials}
		</span>
	);
}
