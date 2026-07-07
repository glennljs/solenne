import { Badge, TypeBadge } from "@solenne/ui";
import { AlertTriangle, Calendar, Pencil, Repeat } from "lucide-react";
import { KidTagChip } from "@/components/kids/KidTagChip";
import { getItemType } from "@/lib/itemTypeConfig";
import { useKidTags } from "@/lib/kidTags";
import {
	getDraftDateLabel,
	getDraftRecurrenceLabel,
	type QuickCreateDraft,
} from "./quickCreateShared";

interface QuickCreateDraftListProps {
	drafts: QuickCreateDraft[];
	busy: boolean;
	createdIndices: ReadonlySet<number>;
	onEditDraft: (index: number) => void;
	onAddAll: () => void;
	primaryActionLabel?: string;
}

// Stacked draft cards shown when Quick-Create parses 2+ drafts. Visual language
// mirrors the email CandidateQueueRow (TypeBadge + title + resolved date) so the
// review vocabulary is identical across capture paths (PRD §9.2 / §9.5).
export const QuickCreateDraftList = ({
	drafts,
	busy,
	createdIndices,
	onEditDraft,
	onAddAll,
	primaryActionLabel,
}: QuickCreateDraftListProps) => {
	const { kidById } = useKidTags();
	const remaining = drafts.length - createdIndices.size;
	const allCreated = remaining <= 0;

	return (
		<div className="space-y-3">
			<div className="space-y-2">
				{drafts.map((draft, index) => {
					const date = getDraftDateLabel(draft);
					const repeatLabel = getDraftRecurrenceLabel(draft);
					const created = createdIndices.has(index);
					const kid = draft.kidId ? kidById.get(draft.kidId) : undefined;
					return (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: drafts are a stable parse snapshot
							key={index}
							className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
								created
									? "border-sage/40 bg-sage/5"
									: "border-oat bg-surface hover:bg-surface-hover"
							}`}
						>
							<TypeBadge
								className="shrink-0"
								itemType={getItemType(draft.type)}
							/>

							<div className="min-w-0 flex-1">
								<p className="m-0 truncate text-sm font-medium text-espresso">
									{draft.title || "Untitled"}
								</p>
								<div className="mt-0.5 flex flex-wrap items-center gap-2">
									{date ? (
										<span className="flex shrink-0 items-center gap-1 text-xs text-espresso-50">
											<Calendar className="h-3 w-3" />
											{date}
										</span>
									) : null}
									{repeatLabel ? (
										<span className="flex shrink-0 items-center gap-1 text-xs text-espresso-50">
											<Repeat className="h-3 w-3" />
											{repeatLabel}
										</span>
									) : null}
									{kid ? <KidTagChip kid={kid} /> : null}
									{draft.requiresReview ? (
										<span className="flex items-center gap-1 text-xs text-type-deadline">
											<AlertTriangle className="h-3 w-3" />
											Needs review
										</span>
									) : null}
									{draft.ambiguousTimingText ? (
										<Badge tone="warning">{draft.ambiguousTimingText}</Badge>
									) : null}
								</div>
							</div>

							{created ? (
								<span className="shrink-0 text-xs font-medium text-sage-dark">
									Added
								</span>
							) : (
								<button
									type="button"
									aria-label={`Edit ${draft.title || "draft"}`}
									disabled={busy}
									onClick={() => onEditDraft(index)}
									className="flex shrink-0 items-center gap-1.5 rounded-full border-none bg-oat-light px-3 py-1.5 text-xs font-medium text-espresso-75 transition-colors hover:bg-oat hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
								>
									<Pencil className="h-3 w-3" />
									Edit
								</button>
							)}
						</div>
					);
				})}
			</div>

			<button
				type="button"
				onClick={onAddAll}
				disabled={busy || allCreated}
				className="w-full rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
			>
				{primaryActionLabel ??
					(allCreated
						? "All added"
						: busy
							? "Adding…"
							: `Add all (${remaining})`)}
			</button>
		</div>
	);
};
