import type { HTMLAttributes } from "react";
import { cx } from "../cx";

type ChipTone = "neutral";

export type ChipProps = HTMLAttributes<HTMLSpanElement> & {
	tone?: ChipTone;
};

export function Chip({ className, tone = "neutral", ...props }: ChipProps) {
	return (
		<span
			{...props}
			className={cx("su-chip", className)}
			data-tone={tone}
		/>
	);
}
