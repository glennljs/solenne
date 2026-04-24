import { Check, Flag, PauseCircle, RotateCcw } from "lucide-react";
import type { PlanningItemDetailMode } from "./PlanningItemDetailPanel.shared";
import type { ItemStatus } from "./planningItemDrawerShared";

interface PlanningItemDetailFooterProps {
	state: {
		mode: PlanningItemDetailMode;
		hasChanges: boolean;
		showFlagForm: boolean;
		inflightAction: string | null;
		validationError: string | null;
		actionError: string | null;
		saveMessage: string | null;
		status?: ItemStatus;
	};
	actions: {
		onSave: () => void;
		onApprove: () => void;
		onDismissCandidate: () => void;
		onDismissItem: () => void;
		onMarkDone: () => void;
		onMoveToWaiting: () => void;
		onReopen: () => void;
		onShowFlagFormChange: (open: boolean) => void;
	};
}

const FooterMessages = ({
	validationError,
	actionError,
	saveMessage,
}: {
	validationError: string | null;
	actionError: string | null;
	saveMessage: string | null;
}) => {
	if (!validationError && !actionError && !saveMessage) return null;
	return (
		<>
			{validationError ? (
				<p role="alert" className="m-0 text-sm text-type-deadline">
					{validationError}
				</p>
			) : null}
			{actionError ? (
				<p role="alert" className="m-0 text-sm text-type-deadline">
					{actionError}
				</p>
			) : null}
			{saveMessage ? (
				<p className="m-0 text-sm text-sage">{saveMessage}</p>
			) : null}
		</>
	);
};

export const PlanningItemDetailFooter = ({
	state,
	actions,
}: PlanningItemDetailFooterProps) => {
	const formActionsDisabled = state.inflightAction !== null;
	const secondaryActionsDisabled = state.inflightAction !== null;

	if (state.mode === "candidate") {
		return (
			<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
				<div className="flex flex-col gap-3">
					<FooterMessages
						validationError={state.validationError}
						actionError={state.actionError}
						saveMessage={state.saveMessage}
					/>
					<div className="flex items-center gap-2">
						{state.hasChanges ? (
							<button
								type="button"
								onClick={actions.onSave}
								disabled={formActionsDisabled}
								className="rounded-lg border border-oat bg-surface px-4 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat-light disabled:cursor-not-allowed disabled:opacity-50"
							>
								{state.inflightAction === "save" ? "Saving..." : "Save changes"}
							</button>
						) : null}
						<button
							type="button"
							onClick={actions.onApprove}
							disabled={formActionsDisabled}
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
								disabled={secondaryActionsDisabled}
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
								disabled={secondaryActionsDisabled}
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

	const isDone = state.status === "done";
	const isWaiting = state.status === "waiting";

	return (
		<div className="shrink-0 border-t border-oat-light bg-surface px-5 py-4">
			<div className="flex flex-col gap-3">
				<FooterMessages
					validationError={state.validationError}
					actionError={state.actionError}
					saveMessage={state.saveMessage}
				/>
				{state.hasChanges ? (
					<button
						type="button"
						onClick={actions.onSave}
						disabled={formActionsDisabled}
						className={`w-full rounded-lg border-none px-4 py-2.5 text-sm font-medium transition-colors ${
							formActionsDisabled
								? "cursor-not-allowed bg-oat-light text-stone"
								: "bg-sage text-white shadow-sm hover:bg-sage-dark"
						}`}
					>
						{state.inflightAction === "save" ? "Saving..." : "Save changes"}
					</button>
				) : null}

				<div className="flex items-center gap-2">
					{isDone || isWaiting ? (
						<button
							type="button"
							onClick={actions.onReopen}
							disabled={secondaryActionsDisabled}
							className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-oat bg-surface px-4 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat-light disabled:cursor-not-allowed disabled:opacity-50"
						>
							<RotateCcw className="h-4 w-4" />
							{state.inflightAction === "reopen" ? "Reopening..." : "Reopen"}
						</button>
					) : (
						<>
							<button
								type="button"
								onClick={actions.onMarkDone}
								disabled={secondaryActionsDisabled}
								className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-none bg-sage px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-sage-dark disabled:cursor-not-allowed disabled:opacity-50"
							>
								<Check className="h-4 w-4" />
								{state.inflightAction === "markDone"
									? "Marking..."
									: "Mark done"}
							</button>
							<button
								type="button"
								onClick={actions.onMoveToWaiting}
								disabled={secondaryActionsDisabled}
								className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-oat bg-surface px-4 py-2.5 text-sm font-medium text-espresso transition-colors hover:bg-oat-light disabled:cursor-not-allowed disabled:opacity-50"
							>
								<PauseCircle className="h-4 w-4" />
								{state.inflightAction === "markWaiting"
									? "Moving..."
									: "Move to waiting"}
							</button>
						</>
					)}
				</div>

				<button
					type="button"
					onClick={actions.onDismissItem}
					disabled={secondaryActionsDisabled}
					className="cursor-pointer self-center border-none bg-transparent p-0 text-xs font-medium text-espresso-50 transition-colors hover:text-type-deadline disabled:cursor-not-allowed disabled:opacity-50"
				>
					{state.inflightAction === "dismiss"
						? "Dismissing..."
						: "Dismiss item"}
				</button>
			</div>
		</div>
	);
};
