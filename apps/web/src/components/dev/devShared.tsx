import { useState } from "react";

// Shared helpers for the dev harness. Intentionally tiny and dependency-free.

export function formatTimestamp(ts: number | null | undefined): string {
	if (ts === null || ts === undefined) return "—";
	const d = new Date(ts);
	return `${d.toLocaleString()} (${ts})`;
}

export function newRequestId(): string {
	// crypto.randomUUID is available in all modern browsers.
	return crypto.randomUUID();
}

/** Collapsible raw-JSON inspector — the whole point of a test harness. */
export function JsonBlock({
	label,
	value,
	defaultOpen = false,
}: {
	label: string;
	value: unknown;
	defaultOpen?: boolean;
}) {
	const [open, setOpen] = useState(defaultOpen);
	return (
		<div className="rounded-md border border-oat bg-oat-light/40">
			<button
				className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-espresso-75"
				onClick={() => setOpen((v) => !v)}
				type="button"
			>
				<span>{label}</span>
				<span>{open ? "▾" : "▸"}</span>
			</button>
			{open ? (
				<pre className="max-h-72 overflow-auto border-t border-oat px-3 py-2 text-[11px] leading-relaxed text-espresso">
					{JSON.stringify(value, null, 2)}
				</pre>
			) : null}
		</div>
	);
}
