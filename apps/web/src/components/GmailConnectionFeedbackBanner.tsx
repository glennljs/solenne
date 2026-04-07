type GmailConnectionFeedbackBannerProps = {
	message: string;
	onDismiss: () => void;
	title: string;
	tone: "success" | "error";
};

const bannerToneClasses = {
	success: {
		accent: "var(--solenne-sage)",
		background: "var(--solenne-sage-soft)",
		border: "rgba(81, 96, 81, 0.2)",
		icon: "check_circle",
	},
	error: {
		accent: "var(--solenne-terracotta)",
		background: "var(--solenne-terracotta-soft)",
		border: "rgba(135, 77, 57, 0.2)",
		icon: "warning",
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
			className="flex items-start justify-between gap-3 rounded-lg px-4 py-3"
			style={{
				backgroundColor: palette.background,
				borderColor: palette.border,
			}}
		>
			<div className="flex items-start gap-3">
				<span
					className="material-symbols-outlined flex-shrink-0 mt-0.5"
					style={{
						color: palette.accent,
						fontSize: "20px",
						fontVariationSettings: "'FILL' 1, 'wght' 300",
					}}
				>
					{palette.icon}
				</span>
				<div className="min-w-0">
					<p className="font-body text-sm font-semibold text-[var(--on-surface)]">
						{title}
					</p>
					<p className="mt-0.5 text-sm leading-5 text-[var(--on-surface-variant)]">
						{message}
					</p>
				</div>
			</div>
			<button
				type="button"
				onClick={onDismiss}
				className="shrink-0 rounded-full px-2 py-1 font-body text-xs font-medium text-[var(--solenne-text-muted)] transition-colors hover:text-[var(--on-surface)]"
			>
				Dismiss
			</button>
		</div>
	);
};
