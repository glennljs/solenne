import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type LoadingStateProps = HTMLAttributes<HTMLDivElement> & {
	fullScreen?: boolean;
	label?: string;
};

export function LoadingState({
	className,
	fullScreen = false,
	label = "Loading",
	...props
}: LoadingStateProps) {
	return (
		<div
			{...props}
			aria-live="polite"
			className={cx("su-loading-state", className)}
			data-full-screen={fullScreen ? "true" : undefined}
			role="status"
		>
			<span aria-hidden="true" className="su-loading-state-spinner" />
			<span className="su-loading-state-label">{label}</span>
		</div>
	);
}
