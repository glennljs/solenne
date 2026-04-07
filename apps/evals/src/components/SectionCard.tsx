import type { PropsWithChildren, ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionCardProps = PropsWithChildren<{
	title: string;
	eyebrow?: string;
	aside?: ReactNode;
	className?: string;
}>;

export const SectionCard = ({
	title,
	eyebrow,
	aside,
	className,
	children,
}: SectionCardProps) => {
	return (
		<section
			className={cn(
				"rounded-[28px] border border-white/10 bg-[var(--panel)]/92 shadow-[var(--shadow-card)] backdrop-blur-sm",
				className,
			)}
		>
			<div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4">
				<div>
					{eyebrow ? (
						<p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[var(--muted)]">
							{eyebrow}
						</p>
					) : null}
					<h2 className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
						{title}
					</h2>
				</div>
				{aside ? <div className="shrink-0">{aside}</div> : null}
			</div>
			<div className="px-5 py-4">{children}</div>
		</section>
	);
};
