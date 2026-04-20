import type { HTMLAttributes } from "react";
import { cx } from "../cx";

export type PageHeaderProps = HTMLAttributes<HTMLDivElement> & {
	eyebrow?: string;
	title: string;
	description?: string;
};

export function PageHeader({
	className,
	description,
	eyebrow,
	title,
	...props
}: PageHeaderProps) {
	return (
		<div {...props} className={cx("su-page-header", className)}>
			{eyebrow ? <div className="su-page-eyebrow">{eyebrow}</div> : null}
			<h1 className="su-page-title">{title}</h1>
			{description ? <p className="su-page-description">{description}</p> : null}
		</div>
	);
}
