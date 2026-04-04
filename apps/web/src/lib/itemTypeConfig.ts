export const TYPE_CONFIG: Record<
	string,
	{ label: string; color: string; softColor: string; borderColor: string }
> = {
	task: {
		label: "TASK",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
	event: {
		label: "EVENT",
		color: "var(--solenne-blue)",
		softColor: "var(--solenne-blue-soft)",
		borderColor: "var(--solenne-blue)",
	},
	deadline: {
		label: "DEADLINE",
		color: "var(--solenne-amber)",
		softColor: "var(--solenne-amber-soft)",
		borderColor: "var(--solenne-amber)",
	},
	payment: {
		label: "PAYMENT",
		color: "var(--solenne-accent)",
		softColor: "var(--solenne-accent-soft)",
		borderColor: "var(--solenne-accent)",
	},
	form: {
		label: "FORM",
		color: "var(--solenne-violet)",
		softColor: "var(--solenne-violet-soft)",
		borderColor: "var(--solenne-violet)",
	},
	pickup: {
		label: "PICKUP",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	bring: {
		label: "BRING",
		color: "var(--solenne-green)",
		softColor: "var(--solenne-green-soft)",
		borderColor: "var(--solenne-green)",
	},
	other: {
		label: "OTHER",
		color: "var(--solenne-text-muted)",
		softColor: "rgba(138,138,138,0.08)",
		borderColor: "var(--solenne-text-muted)",
	},
};

export function formatDueDate(dueAt: number): string {
	return new Date(dueAt).toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
}
