import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
	Badge,
	Button,
	Input,
	Label,
	SectionHeader,
	StatusPill,
	Textarea,
} from "@solenne/ui";
import { useAction, useMutation } from "convex/react";
import { useState } from "react";
import { formatTimestamp, JsonBlock, newRequestId } from "./devShared";

type ParseResult = Awaited<
	ReturnType<ReturnType<typeof useAction<typeof api.quickcreate.parse>>>
>;
type OkResult = Extract<ParseResult, { status: "ok" }>;
type Draft = OkResult["drafts"][number];

const ITEM_TYPES = [
	"task",
	"event",
	"deadline",
	"payment",
	"form",
	"pickup",
	"bring",
	"other",
] as const;

export function QuickCreatePanel({
	householdId,
}: {
	householdId: Id<"households">;
}) {
	const parse = useAction(api.quickcreate.parse);
	const createFromAssistant = useMutation(api.items.createFromAssistant);

	const [text, setText] = useState(
		"pay school fees Friday and book dentist next week",
	);
	const [parsing, setParsing] = useState(false);
	const [result, setResult] = useState<ParseResult | null>(null);
	const [drafts, setDrafts] = useState<Draft[]>([]);
	const [created, setCreated] = useState<Record<number, Id<"items"> | "error">>(
		{},
	);

	const handleParse = async () => {
		setParsing(true);
		setCreated({});
		try {
			const res = await parse({
				householdId,
				text,
				requestId: newRequestId(),
			});
			setResult(res);
			setDrafts(res.status === "ok" ? res.drafts : []);
		} catch (err) {
			setResult({
				status: "error",
				code: "provider_failed",
			} as ParseResult);
			console.error("[dev] parse threw", err);
		} finally {
			setParsing(false);
		}
	};

	const patchDraft = (index: number, patch: Partial<Draft>) => {
		setDrafts((prev) =>
			prev.map((d, i) => (i === index ? { ...d, ...patch } : d)),
		);
	};

	const handleCreate = async (index: number) => {
		const draft = drafts[index];
		try {
			const result = await createFromAssistant({
				householdId,
				actionability: draft.actionability,
				type: draft.type,
				title: draft.title,
				summary: draft.summary,
				location: draft.location,
				dueAt: draft.dueAt,
				startAt: draft.startAt,
				endAt: draft.endAt,
				allDay: draft.allDay,
				confidenceScore: draft.confidenceScore,
				requiresReview: draft.requiresReview,
				ambiguousTimingText: draft.ambiguousTimingText,
				evidenceText: draft.evidenceText,
			});
			setCreated((prev) => ({ ...prev, [index]: result.itemId }));
		} catch (err) {
			setCreated((prev) => ({ ...prev, [index]: "error" }));
			console.error("[dev] createFromAssistant threw", err);
		}
	};

	return (
		<div className="space-y-4">
			<SectionHeader
				description="quickcreate.parse → editable drafts → items.createFromAssistant"
				title="Quick-Create (PRD A)"
			/>

			<div className="space-y-2">
				<Label htmlFor="qc-text">Utterance</Label>
				<Textarea
					id="qc-text"
					onChange={(e) => setText(e.target.value)}
					rows={3}
					value={text}
				/>
				<Button disabled={parsing} onClick={handleParse}>
					{parsing ? "Parsing…" : "Parse"}
				</Button>
			</div>

			{result?.status === "capped" ? (
				<StatusPill tone="danger">
					Capped — remaining {String(result.meter.remainingUnits)}
				</StatusPill>
			) : null}
			{result?.status === "error" ? (
				<StatusPill tone="danger">Error — {result.code}</StatusPill>
			) : null}
			{result?.status === "ok" && result.needsClarification ? (
				<div className="rounded-md border border-oat bg-cream px-3 py-2 text-sm text-espresso">
					<span className="font-medium">Needs clarification: </span>
					{result.needsClarification}
				</div>
			) : null}

			{drafts.length > 0 ? (
				<div className="space-y-3">
					{drafts.map((draft, index) => (
						<DraftCard
							// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
							key={index}
							created={created[index]}
							draft={draft}
							onChange={(patch) => patchDraft(index, patch)}
							onCreate={() => handleCreate(index)}
						/>
					))}
				</div>
			) : null}

			{result ? <JsonBlock label="Raw parse result" value={result} /> : null}
		</div>
	);
}

function DraftCard({
	draft,
	created,
	onChange,
	onCreate,
}: {
	draft: Draft;
	created: Id<"items"> | "error" | undefined;
	onChange: (patch: Partial<Draft>) => void;
	onCreate: () => void;
}) {
	return (
		<div className="space-y-3 rounded-lg border border-oat bg-surface p-3">
			<div className="space-y-1">
				<Label>Title</Label>
				<Input
					onChange={(e) => onChange({ title: e.target.value })}
					value={draft.title}
				/>
			</div>

			<div className="grid grid-cols-2 gap-3">
				<div className="space-y-1">
					<Label>Type</Label>
					<select
						className="su-input"
						onChange={(e) =>
							onChange({ type: e.target.value as Draft["type"] })
						}
						value={draft.type}
					>
						{ITEM_TYPES.map((t) => (
							<option key={t} value={t}>
								{t}
							</option>
						))}
					</select>
				</div>
				<div className="space-y-1">
					<Label>Actionability</Label>
					<select
						className="su-input"
						onChange={(e) =>
							onChange({
								actionability: e.target.value as Draft["actionability"],
							})
						}
						value={draft.actionability}
					>
						<option value="action">action</option>
						<option value="fyi">fyi</option>
					</select>
				</div>
			</div>

			<div className="space-y-1">
				<Label>Summary</Label>
				<Textarea
					onChange={(e) => onChange({ summary: e.target.value || null })}
					rows={2}
					value={draft.summary ?? ""}
				/>
			</div>

			<div className="space-y-1">
				<Label>Location</Label>
				<Input
					onChange={(e) => onChange({ location: e.target.value || null })}
					value={draft.location ?? ""}
				/>
			</div>

			<div className="flex flex-wrap gap-2 text-xs">
				<Badge tone={draft.requiresReview ? "warning" : "neutral"}>
					requiresReview: {String(draft.requiresReview)}
				</Badge>
				<Badge>confidence: {draft.confidenceScore ?? "—"}</Badge>
				{draft.ambiguousTimingText ? (
					<Badge tone="warning">ambiguous: {draft.ambiguousTimingText}</Badge>
				) : null}
			</div>

			<div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-espresso-75">
				<span>dueAt: {formatTimestamp(draft.dueAt)}</span>
				<span>allDay: {String(draft.allDay)}</span>
				<span>startAt: {formatTimestamp(draft.startAt)}</span>
				<span>endAt: {formatTimestamp(draft.endAt)}</span>
			</div>

			<div className="flex items-center gap-3">
				<Button
					disabled={created !== undefined && created !== "error"}
					onClick={onCreate}
					size="sm"
				>
					Create item
				</Button>
				{created === "error" ? (
					<StatusPill tone="danger">create failed</StatusPill>
				) : created ? (
					<StatusPill tone="success">created {created}</StatusPill>
				) : null}
			</div>
		</div>
	);
}
