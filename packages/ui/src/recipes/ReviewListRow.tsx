import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";

export type ReviewListRowProps = HTMLAttributes<HTMLDivElement> & {
	title: string;
	meta?: string;
	leading?: ReactNode;
	trailing?: ReactNode;
};

export function ReviewListRow({
	className,
	leading,
	meta,
	title,
	trailing,
	...props
}: ReviewListRowProps) {
	return (
		<div {...props} className={cx("su-review-row", className)}>
			<div className="su-section-header">
				<div className="su-section-title-wrap">
					{leading}
					<h3 className="su-review-row-title">{title}</h3>
				</div>
				{trailing}
			</div>
			{meta ? <p className="su-review-row-meta">{meta}</p> : null}
		</div>
	);
}
