import type { LabelHTMLAttributes } from "react";
import { cx } from "../cx";

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ className, ...props }: LabelProps) {
	return <label {...props} className={cx("su-label", className)} />;
}
