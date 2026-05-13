import {
	Check,
	CheckCircle2,
	ChevronDown,
	ChevronUp,
	ExternalLink,
} from "lucide-react";
import type { FilterState } from "./AdvancedForwardingTypes";

type AdvancedForwardingFiltersStepProps = {
	filterState: FilterState;
	filterExpanded: boolean;
	forwardingAddress: string;
	isVerified: boolean;
	onFilterExpandedChange: (expanded: boolean) => void;
	onFilterStateChange: (state: FilterState) => void;
};

const FILTER_EXAMPLES = [
	{
		from: "from:@lincolnelementary.edu",
		desc: "All emails from Lincoln Elementary",
	},
	{
		from: "from:coach.williams@gmail.com",
		desc: "Emails from Coach Williams",
	},
	{
		from: 'subject:(newsletter OR "school update")',
		desc: 'Emails with "newsletter" or "school update" in subject',
	},
];

export const AdvancedForwardingFiltersStep = ({
	filterState,
	filterExpanded,
	forwardingAddress,
	isVerified,
	onFilterExpandedChange,
	onFilterStateChange,
}: AdvancedForwardingFiltersStepProps) => (
	<div className="mb-4">
		<div
			className={`rounded-xl border bg-surface p-5 transition-colors ${
				filterState === "done"
					? "border-sage/40"
					: isVerified
						? "border-oat"
						: "pointer-events-none border-oat opacity-50"
			}`}
		>
			<div className="mb-2 flex items-center gap-2.5">
				<span
					className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
						filterState === "done"
							? "bg-sage text-white"
							: isVerified
								? "bg-sage-light text-sage-dark"
								: "bg-oat-light text-espresso-50"
					}`}
				>
					{filterState === "done" ? <Check className="h-3.5 w-3.5" /> : "2"}
				</span>
				<h2 className="m-0 font-display text-base font-medium text-espresso">
					Create Gmail filters
				</h2>
			</div>

			<p className="m-0 mb-4 text-sm text-espresso-50">
				Set up filters so matching emails automatically forward to Solenne.
			</p>

			{filterState !== "done" && (
				<>
					<button
						type="button"
						onClick={() => onFilterExpandedChange(!filterExpanded)}
						className="mb-3 flex cursor-pointer items-center gap-2 border-none bg-transparent p-0 text-sm text-sage hover:text-sage-dark"
					>
						{filterExpanded ? (
							<ChevronUp className="h-4 w-4" />
						) : (
							<ChevronDown className="h-4 w-4" />
						)}
						{filterExpanded ? "Hide" : "Show"} filter examples
					</button>

					{filterExpanded && (
						<div className="mb-4 space-y-3 rounded-lg bg-oat-light/60 p-4">
							<p className="m-0 mb-2 text-xs font-medium text-espresso">
								Example filters for school emails:
							</p>
							<div className="space-y-2">
								{FILTER_EXAMPLES.map((filter) => (
									<div
										key={filter.from}
										className="rounded-lg border border-oat bg-surface px-3 py-2"
									>
										<code className="block font-mono text-xs text-espresso">
											{filter.from}
										</code>
										<span className="text-xs text-espresso-50">
											{filter.desc}
										</span>
									</div>
								))}
							</div>
							<div className="space-y-1 text-xs text-espresso-50">
								<p className="m-0">
									In Gmail, search for the filter criteria, then:
								</p>
								<p className="m-0">
									Click the filter icon →{" "}
									<span className="font-medium text-espresso">
										Create filter
									</span>{" "}
									→ Check{" "}
									<span className="font-medium text-espresso">
										Forward it to {forwardingAddress}
									</span>
								</p>
							</div>
						</div>
					)}

					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => onFilterStateChange("done")}
							className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sage-dark"
						>
							I've set up my filters
							<Check className="h-4 w-4" />
						</button>
						<a
							href="https://mail.google.com/mail/u/0/#settings/filters"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-1.5 rounded-lg border border-oat px-3 py-2.5 text-xs text-sage no-underline hover:text-sage-dark"
						>
							<ExternalLink className="h-3 w-3" />
							Open Gmail filters
						</a>
					</div>
				</>
			)}

			{filterState === "done" && (
				<div className="flex items-center gap-2 text-sm font-medium text-sage">
					<CheckCircle2 className="h-4 w-4" />
					Filters configured — matching emails will forward automatically.
				</div>
			)}
		</div>
	</div>
);
