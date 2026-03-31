const typeColors: Record<string, string> = {
	event: "text-blue-600 bg-blue-50",
	deadline: "text-accent bg-accent/10",
	form: "text-amber-700 bg-amber-50",
	bring: "text-violet-600 bg-violet-50",
	payment: "text-accent bg-accent/10",
};

export function ExtractedCard({
	type,
	title,
	meta,
	update,
	alert,
	note,
	index = 0,
}: {
	type: string;
	title: string;
	meta: string;
	update?: string;
	alert?: string;
	note?: string;
	index?: number;
}) {
	const delay = `${0.5 + index * 0.2}s`;
	const colorClass =
		typeColors[type.toLowerCase()] ?? "text-accent bg-accent/10";

	return (
		<div
			className="animate-[cardSlideIn_0.5s_ease-out_both] overflow-hidden rounded-[10px] border border-card-border bg-white p-3 sm:p-4 shadow-sm transition-colors hover:border-accent/20"
			style={{ animationDelay: delay }}
		>
			<div className="flex items-start gap-2 sm:gap-3.5">
				<div className="min-w-0 flex-1">
					<div className="flex items-start justify-between gap-2">
						<div className="text-[13px] sm:text-sm font-semibold leading-snug text-text-on-light">
							{title}
						</div>
						<span
							className={`shrink-0 rounded px-1.5 sm:px-2 py-0.5 font-mono text-[9px] sm:text-[10px] font-medium uppercase tracking-wide ${colorClass}`}
						>
							{type}
						</span>
					</div>
					<div className="mt-1 font-mono text-[10px] sm:text-xs leading-relaxed text-muted">
						{meta}
					</div>
					{update || alert ? (
						<div className="mt-2 sm:mt-3 flex flex-wrap gap-1.5 sm:gap-2.5">
							{update ? (
								<div className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-md border border-[rgba(37,211,102,0.18)] bg-[rgba(37,211,102,0.08)] px-2 sm:px-2.5 py-1 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-[#1a9e4a]">
									<span className="size-1.5 shrink-0 rounded-full bg-[#25d366]" />
									<span className="truncate">{update}</span>
								</div>
							) : null}
							{alert ? (
								<div className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-md border border-[rgba(239,68,68,0.16)] bg-[rgba(239,68,68,0.06)] px-2 sm:px-2.5 py-1 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-[#dc2626]">
									<span className="shrink-0">⚠</span>
									<span className="truncate">{alert}</span>
								</div>
							) : null}
						</div>
					) : null}
				</div>
			</div>
			{note ? (
				<div className="mt-3 rounded-md bg-[#faf7f2] px-3 py-2.5">
					<div className="font-mono text-[10px] font-medium uppercase tracking-wide text-accent">
						Notes
					</div>
					<div className="mt-1 text-[13px] leading-relaxed text-body-text">
						{note}
					</div>
				</div>
			) : null}
		</div>
	);
}
