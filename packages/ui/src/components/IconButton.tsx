import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";
import { Button } from "./Button";

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?:
		| "primary"
		| "secondary"
		| "outline"
		| "ghost"
		| "muted"
		| "accent"
		| "danger"
		| "dangerGhost";
	size?: "sm" | "md" | "lg";
};

export function IconButton({
	className,
	variant = "ghost",
	size = "md",
	type = "button",
	...props
}: IconButtonProps) {
	return (
		<Button
			{...props}
			className={cx("su-icon-button", className)}
			size={size}
			type={type}
			variant={variant}
		/>
	);
}
