export const CalendarRefreshIndicator = () => (
	<span className="inline-flex items-center" role="status">
		<span
			aria-hidden="true"
			className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-oat border-t-sage"
		/>
		<span className="sr-only">Updating calendar</span>
	</span>
);
