import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";
import type { CandidateReviewItemData } from "./CandidateReviewCard";
import { CandidateReviewCard } from "./CandidateReviewCard";
import { CandidateReviewDrawer } from "./CandidateReviewDrawer";

interface CandidateReviewSectionProps {
	householdId: Id<"households">;
}

function splitCandidates(candidates: CandidateReviewItemData[]) {
	return {
		actionCandidates: candidates.filter(
			(candidate) => candidate.actionability !== "fyi",
		),
		fyiCandidates: candidates.filter(
			(candidate) => candidate.actionability === "fyi",
		),
	};
}

function renderCandidateGrid(
	title: string,
	candidates: CandidateReviewItemData[],
	onSelect: (candidate: CandidateReviewItemData) => void,
) {
	if (candidates.length === 0) return null;

	return (
		<section>
			<div className="flex items-center justify-between mb-4 px-1">
				<h2 className="font-headline text-xl text-[var(--on-surface)] flex items-center gap-2">
					{title}
					<span className="text-sm font-body font-normal px-2 py-0.5 bg-[var(--surface-container-high)] rounded-full text-[var(--solenne-text-muted)]">
						{candidates.length}
					</span>
				</h2>
			</div>

			<div className="flex flex-col gap-3">
				{candidates.map((candidate) => (
					<CandidateReviewCard
						key={candidate._id}
						candidate={candidate}
						onClick={() => onSelect(candidate)}
					/>
				))}
			</div>
		</section>
	);
}

export function CandidateReviewSection({
	householdId,
}: CandidateReviewSectionProps) {
	const candidates = useQuery(api.ingestion.listCandidatesByHousehold, {
		householdId,
	});
	const [selected, setSelected] = useState<CandidateReviewItemData | null>(
		null,
	);

	// Loading: render nothing to avoid flashing empty state
	if (candidates === undefined) return null;

	// Empty: hide section entirely
	if (candidates.length === 0) return null;

	const { actionCandidates, fyiCandidates } = splitCandidates(candidates);

	return (
		<div className="flex flex-col gap-6">
			{renderCandidateGrid("Needs review", actionCandidates, setSelected)}
			{renderCandidateGrid("FYI", fyiCandidates, setSelected)}
			<CandidateReviewDrawer
				candidate={selected}
				open={selected !== null}
				onOpenChange={(open) => {
					if (!open) setSelected(null);
				}}
			/>
		</div>
	);
}
