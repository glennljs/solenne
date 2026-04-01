type GmailConnectionFeedbackBannerProps = {
	message: string;
	onDismiss: () => void;
	title: string;
	tone: "success" | "error";
};

const bannerToneClasses = {
	success: {
		accent: "var(--solenne-green)",
		background: "var(--solenne-green-soft)",
		border: "rgba(74, 140, 94, 0.2)",
		icon: "✓",
	},
	error: {
		accent: "var(--solenne-danger)",
		background: "rgba(192, 64, 48, 0.08)",
		border: "rgba(192, 64, 48, 0.18)",
		icon: "!",
	},
} as const;

export const GmailConnectionFeedbackBanner = ({
	message,
	onDismiss,
	title,
	tone,
}: GmailConnectionFeedbackBannerProps) => {
	const palette = bannerToneClasses[tone];

	return (
		<div
			className="flex items-start justify-between gap-3 rounded-[var(--radius)] border px-4 py-3 shadow-[var(--solenne-card-shadow)]"
			style={{
				backgroundColor: palette.background,
				borderColor: palette.border,
			}}
		>
			<div className="flex items-start gap-3">
				<div
					className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold"
					style={{
						backgroundColor: "rgba(255,255,255,0.72)",
						color: palette.accent,
					}}
				>
					{palette.icon}
				</div>
				<div className="min-w-0">
					<p className="font-display text-sm font-semibold text-[var(--solenne-text-primary)]">
						{title}
					</p>
					<p className="mt-1 text-sm leading-5 text-[var(--solenne-text-secondary)]">
						{message}
					</p>
				</div>
			</div>
			<button
				type="button"
				onClick={onDismiss}
				className="shrink-0 rounded-full px-2 py-1 font-display text-xs font-semibold text-[var(--solenne-text-muted)] transition-colors hover:text-[var(--solenne-text-primary)]"
			>
				Dismiss
			</button>
		</div>
	);
};
