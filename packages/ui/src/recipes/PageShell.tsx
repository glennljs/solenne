import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";

export type PageShellProps = HTMLAttributes<HTMLDivElement> & {
	children: ReactNode;
};

export function PageShell({ children, className, ...props }: PageShellProps) {
	return (
		<div {...props} className={cx("su-page-shell", className)}>
			<div className="su-page-content">{children}</div>
		</div>
	);
}
