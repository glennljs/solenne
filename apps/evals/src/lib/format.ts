export const formatPercent = (value: number | null | undefined) => {
	if (typeof value !== "number" || Number.isNaN(value)) return "—";
	return `${(value * 100).toFixed(1)}%`;
};

export const formatCount = (value: number | null | undefined) => {
	if (typeof value !== "number" || Number.isNaN(value)) return "—";
	return value.toLocaleString();
};

export const formatRunTime = (value: string | null | undefined) => {
	if (!value) return "Unknown";
	const parsed = value.includes("T")
		? new Date(value)
		: new Date(
				value.replace(
					/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/,
					"$1:$2:$3.$4",
				),
			);
	if (Number.isNaN(parsed.getTime())) return value;
	return parsed.toLocaleString(undefined, {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		second: "2-digit",
	});
};

export const formatElapsed = (startedAt: string, endedAt?: string | null) => {
	const start = new Date(startedAt).getTime();
	const end = endedAt ? new Date(endedAt).getTime() : Date.now();
	if (Number.isNaN(start) || Number.isNaN(end)) return "—";
	const seconds = Math.max(0, Math.round((end - start) / 1000));
	const minutes = Math.floor(seconds / 60);
	const remainder = seconds % 60;
	return `${minutes}m ${remainder.toString().padStart(2, "0")}s`;
};
