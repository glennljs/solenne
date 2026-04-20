import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

type ButtonVariant =
	| "primary"
	| "secondary"
	| "outline"
	| "ghost"
	| "muted"
	| "accent"
	| "danger"
	| "dangerGhost";
type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: ButtonVariant;
	size?: ButtonSize;
};

export function Button({
	className,
	variant = "primary",
	size = "md",
	type = "button",
	...props
}: ButtonProps) {
	return (
		<button
			{...props}
			className={cx("su-button", className)}
			data-size={size}
			data-variant={variant}
			type={type}
		/>
	);
}
