import { Button } from "@solenne/ui";
import { Plus } from "lucide-react";
import { getConfig } from "./inboxDisplay";

type CandidateQueueHeaderProps = {
	candidateCount: number;
	filter: string;
	types: string[];
	onFilterChange: (filter: string) => void;
	onCreateItem: () => void;
};

export const CandidateQueueHeader = ({
	candidateCount,
	filter,
	types,
	onFilterChange,
	onCreateItem,
}: CandidateQueueHeaderProps) => (
	<div className="flex flex-col justify-between gap-3 border-b border-oat px-5 py-4 sm:flex-row sm:items-center">
		<div className="flex items-start justify-between gap-3">
			<div>
				<h2 className="m-0 font-display text-base font-medium text-espresso">
					Review queue
				</h2>
				<p className="m-0 mt-0.5 text-xs text-espresso-50">
					{candidateCount} items need your review
				</p>
			</div>
			<Button
				onClick={onCreateItem}
				size="sm"
				className="shrink-0 gap-1.5 sm:hidden"
			>
				<Plus className="h-4 w-4" />
				New item
			</Button>
		</div>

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
			<Button
				onClick={onCreateItem}
				size="sm"
				className="hidden gap-1.5 sm:inline-flex"
			>
				<Plus className="h-4 w-4" />
				New item
			</Button>
		</div>
	</div>
);
