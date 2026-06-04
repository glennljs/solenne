export const AIShimmerText = ({
	children,
	tone = "default",
}: {
	children: string;
	tone?: "default" | "inverse";
}) => (
	<span
		className="ai-shimmer-text"
		data-tone={tone === "inverse" ? tone : undefined}
	>
		{children}
	</span>
);
