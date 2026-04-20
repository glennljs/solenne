import type { HTMLAttributes } from "react";
import { cx } from "../cx";

type CardPadding = "sm" | "md" | "lg";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
	padding?: CardPadding;
};

export function Card({
	className,
	padding = "md",
	...props
}: CardProps) {
	return (
		<div
			{...props}
			className={cx("su-card", className)}
			data-padding={padding}
		/>
	);
}
