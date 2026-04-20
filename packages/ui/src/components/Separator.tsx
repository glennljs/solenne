import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type SeparatorProps = HTMLAttributes<HTMLDivElement>;

export function Separator({ className, ...props }: SeparatorProps) {
	return <div {...props} className={cx("su-separator", className)} />;
}
