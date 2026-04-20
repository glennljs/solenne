import type { InputHTMLAttributes } from "react";
import { cx } from "../cx";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
	return <input {...props} className={cx("su-input", className)} />;
}
