import { Flag } from "lucide-react";
import type { PlanningItemDetailMode } from "./PlanningItemDetailPanel.shared";

interface PlanningItemDetailFooterProps {
	state: {
		mode: PlanningItemDetailMode;
		hasChanges: boolean;
		showFlagForm: boolean;
		inflightAction: string | null;
	};
	actions: {
		onSave: () => void;
		onApprove: () => void;
		onDismissCandidate: () => void;
		onDeleteItem: () => void;
		onShowFlagFormChange: (open: boolean) => void;
	};
}

export const PlanningItemDetailFooter = ({
	state,
	actions,
}: PlanningItemDetailFooterProps) => {
	if (state.mode === "candidate") {
		return (
			<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
				<div className="flex flex-col gap-3">
					<div className="flex items-center gap-2">
						{state.hasChanges ? (
							<button
								type="button"
								onClick={actions.onSave}
								disabled={state.inflightAction !== null}
								className="rounded-lg border border-oat bg-surface px-4 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat-light disabled:cursor-not-allowed disabled:opacity-50"
							>
								{state.inflightAction === "save" ? "Saving..." : "Save changes"}
							</button>
						) : null}
						<button
							type="button"
							onClick={actions.onApprove}
							disabled={state.inflightAction !== null}
							className="flex-1 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
						>
							{state.inflightAction === "approve" ? "Approving..." : "Approve"}
						</button>
					</div>
					{!state.showFlagForm ? (
						<div className="flex items-center justify-center gap-3 text-xs">
							<button
								type="button"
								onClick={actions.onDismissCandidate}
								disabled={state.inflightAction !== null}
								className="cursor-pointer border-none bg-transparent p-0 font-medium text-espresso-50 transition-colors hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
							>
								{state.inflightAction === "dismiss"
									? "Dismissing..."
									: "Dismiss"}
							</button>
							<span aria-hidden className="text-stone">
								·
							</span>
							<button
								type="button"
								onClick={() => actions.onShowFlagFormChange(true)}
								disabled={state.inflightAction !== null}
								className="inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 font-medium text-espresso-50 transition-colors hover:text-espresso disabled:cursor-not-allowed disabled:opacity-50"
							>
								<Flag className="h-3 w-3" />
								Flag as incorrect
							</button>
						</div>
					) : null}
				</div>
			</div>
		);
	}

	return (
		<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
			<div className="flex items-center gap-2">
				<button
					type="button"
					onClick={actions.onSave}
					disabled={!state.hasChanges || state.inflightAction !== null}
					className={`flex-1 rounded-lg border-none px-4 py-2.5 text-sm font-medium transition-colors ${
						state.hasChanges && state.inflightAction === null
							? "bg-sage text-white shadow-sm hover:bg-sage-dark"
							: "cursor-not-allowed bg-oat-light text-stone"
					}`}
				>
					{state.inflightAction === "save" ? "Saving..." : "Save changes"}
				</button>
				<button
					type="button"
					onClick={actions.onDeleteItem}
					disabled={state.inflightAction !== null}
					className="rounded-lg border-none bg-transparent px-4 py-2.5 text-sm font-medium text-type-deadline transition-colors hover:bg-type-deadline/10 disabled:cursor-not-allowed disabled:opacity-50"
				>
					{state.inflightAction === "delete" ? "Deleting..." : "Delete item"}
				</button>
			</div>
		</div>
	);
};
