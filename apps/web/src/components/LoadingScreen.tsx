export const LoadingScreen = () => (
	<div
		className="flex items-center justify-center h-screen"
		aria-label="Loading"
		aria-live="polite"
	>
		<div className="size-8 rounded-full border-2 border-border border-t-foreground animate-spin" />
	</div>
);
