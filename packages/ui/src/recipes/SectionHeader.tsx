import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";

export type SectionHeaderProps = HTMLAttributes<HTMLDivElement> & {
	title: string;
	count?: number;
	description?: ReactNode;
	actions?: ReactNode;
	size?: "md" | "lg";
};

export function SectionHeader({
	actions,
	className,
	count,
	description,
	size = "md",
	title,
	...props
}: SectionHeaderProps) {
	return (
		<div
			{...props}
			className={cx("su-section-header", className)}
			data-size={size}
		>
			<div className="su-section-copy">
				<div className="su-section-title-wrap">
					<h2 className="su-section-title">{title}</h2>
					{count !== undefined ? (
						<span className="su-section-count">{count}</span>
					) : null}
				</div>
				{description ? (
					<p className="su-section-description">{description}</p>
				) : null}
			</div>
			{actions}
		</div>
	);
}
