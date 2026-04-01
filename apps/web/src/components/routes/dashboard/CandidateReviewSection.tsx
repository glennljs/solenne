import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { CandidateReviewCard } from "./CandidateReviewCard";

interface CandidateReviewSectionProps {
	householdId: Id<"households">;
}

export function CandidateReviewSection({
	householdId,
}: CandidateReviewSectionProps) {
	const candidates = useQuery(api.ingestion.listCandidatesByHousehold, {
		householdId,
	});

	// Loading: render nothing to avoid flashing empty state
	if (candidates === undefined) return null;

	// Empty: hide section entirely
	if (candidates.length === 0) return null;

	return (
		<section>
			<div className="flex justify-between items-center mb-3.5 mt-1.5">
				<h2 className="font-display font-bold text-base tracking-[-0.01em]">
					Needs review
				</h2>
				<span className="font-mono text-[11px] text-[var(--solenne-text-muted)] bg-[var(--muted)] px-2.5 py-0.5 rounded-[10px]">
					{candidates.length}
				</span>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
				{candidates.map((candidate) => (
					<CandidateReviewCard key={candidate._id} candidate={candidate} />
				))}
			</div>
		</section>
	);
}
