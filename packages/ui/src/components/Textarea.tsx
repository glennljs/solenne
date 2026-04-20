import type { TextareaHTMLAttributes } from "react";
import { cx } from "../cx";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
	return <textarea {...props} className={cx("su-textarea", className)} />;
}
