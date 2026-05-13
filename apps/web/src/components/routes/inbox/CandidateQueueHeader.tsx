import { Button } from "@solenne/ui";
import { getConfig } from "./inboxDisplay";

type CandidateQueueHeaderProps = {
	candidateCount: number;
	filter: string;
	types: string[];
	onFilterChange: (filter: string) => void;
};

export const CandidateQueueHeader = ({
	candidateCount,
	filter,
	types,
	onFilterChange,
}: CandidateQueueHeaderProps) => (
	<div
		className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
			candidateCount > 0 ? "border-b border-oat" : ""
		}`}
	>
		<div>
			<h2 className="m-0 font-display text-base font-medium text-espresso">
				Review queue
			</h2>
			<p className="m-0 mt-0.5 text-xs text-espresso-50">
				{candidateCount === 0
					? "Nothing waiting to review."
					: `${candidateCount} ${candidateCount === 1 ? "item needs" : "items need"} your review`}
			</p>
		</div>

		{candidateCount > 0 ? (
			<div className="flex flex-wrap items-center gap-1.5">
				{types.map((type) => (
					<Button
						key={type}
						onClick={() => onFilterChange(type)}
						className="rounded-full px-2.5 text-xs"
						size="sm"
						variant={filter === type ? "primary" : "muted"}
					>
						{type === "all" ? "All" : getConfig(type).label}
					</Button>
				))}
			</div>
		) : null}
	</div>
);
