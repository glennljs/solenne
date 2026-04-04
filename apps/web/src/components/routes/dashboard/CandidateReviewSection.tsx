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
			<div className="flex justify-between items-center mb-3.5 mt-1.5">
				<h2 className="font-display font-bold text-base tracking-[-0.01em]">
					{title}
				</h2>
				<span className="font-mono text-[11px] text-[var(--solenne-text-muted)] bg-[var(--muted)] px-2.5 py-0.5 rounded-[10px]">
					{candidates.length}
				</span>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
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
