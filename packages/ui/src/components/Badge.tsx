import type { HTMLAttributes } from "react";
import { cx } from "../cx";

type BadgeTone = "neutral" | "success" | "warning" | "danger";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
	tone?: BadgeTone;
};

export function Badge({
	className,
	tone = "neutral",
	...props
}: BadgeProps) {
	return (
		<span
			{...props}
			className={cx("su-badge", className)}
			data-tone={tone}
		/>
	);
}
