const AUTH_PATHS = new Set([
	"/accept-invite",
	"/reset-password",
	"/sign-in",
	"/sign-up",
	"/verify-email",
]);

const serializeSearchParams = (params: Record<string, unknown>): string => {
	const entries = Object.entries(params)
		.flatMap(([key, value]) => {
			if (typeof value === "undefined") return [];
			if (Array.isArray(value)) {
				return value.map((nestedValue) => [key, String(nestedValue)] as const);
			}
			return [[key, String(value)] as const];
		})
		.sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey));

	const query = new URLSearchParams(
		entries.map(([key, value]) => [key, value]),
	).toString();
	return query ? `?${query}` : "";
};

export const getTelemetryPagePath = (
	pathname: string,
	searchParams: Record<string, unknown>,
) =>
	AUTH_PATHS.has(pathname)
		? pathname
		: `${pathname}${serializeSearchParams(searchParams)}`;
