import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";

export type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
	title: string;
	description: string;
	actions?: ReactNode;
};

export function EmptyState({
	actions,
	className,
	description,
	title,
	...props
}: EmptyStateProps) {
	return (
		<div {...props} className={cx("su-empty-state", className)}>
			<h2 className="su-empty-state-title">{title}</h2>
			<p className="su-empty-state-description">{description}</p>
			{actions}
		</div>
	);
}
