import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type StatusPillTone = "success" | "warning" | "danger" | "neutral";

export type StatusPillProps = HTMLAttributes<HTMLSpanElement> & {
	tone?: StatusPillTone;
};

export function StatusPill({
	className,
	tone = "neutral",
	...props
}: StatusPillProps) {
	return (
		<span
			{...props}
			className={cx("su-status-pill", className)}
			data-tone={tone}
		/>
	);
}
