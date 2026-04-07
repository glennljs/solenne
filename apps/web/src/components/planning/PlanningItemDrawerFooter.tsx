import type { DrawerMode } from "./planningItemDrawerShared";

interface PlanningItemDrawerFooterProps {
	mode: DrawerMode;
	recordReady: boolean;
	hasItemId: boolean;
	hasCandidate: boolean;
	inflightAction: string | null;
	onSave: () => void;
	onApprove: () => void;
	onDismissCandidate: () => void;
	onDeleteItem: () => void;
	onCreateItem: () => void;
	showFlagForm: boolean;
	onShowFlagFormChange: (open: boolean) => void;
}

export const PlanningItemDrawerFooter = ({
	mode,
	recordReady,
	hasItemId,
	hasCandidate,
	inflightAction,
	onSave,
	onApprove,
	onDismissCandidate,
	onDeleteItem,
	onCreateItem,
	showFlagForm,
	onShowFlagFormChange,
}: PlanningItemDrawerFooterProps) => {
	if (mode === "candidate") {
		return (
			<>
				<div className="flex w-full gap-2">
					<button
						type="button"
						disabled={inflightAction !== null || !recordReady}
						onClick={onSave}
						className="flex-1 rounded-lg border border-[var(--outline-variant)] px-3 py-2 text-sm font-medium text-[var(--on-surface)] disabled:opacity-50"
					>
						{inflightAction === "save" ? "Saving..." : "Save changes"}
					</button>
					<button
						type="button"
						disabled={inflightAction !== null || !recordReady}
						onClick={onApprove}
						className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
					>
						{inflightAction === "approve" ? "Approving..." : "Approve"}
					</button>
					<button
						type="button"
						disabled={inflightAction !== null || !hasCandidate}
						onClick={onDismissCandidate}
						className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-[var(--on-surface-variant)] disabled:opacity-50"
					>
						{inflightAction === "dismiss" ? "Dismissing..." : "Dismiss"}
					</button>
				</div>
				{!showFlagForm && (
					<button
						type="button"
						disabled={inflightAction !== null}
						onClick={() => onShowFlagFormChange(true)}
						className="self-center text-xs text-[var(--solenne-text-muted)] disabled:opacity-50"
					>
						Flag as incorrect
					</button>
				)}
			</>
		);
	}

	if (mode === "item") {
		return (
			<div className="flex w-full gap-2">
				<button
					type="button"
					disabled={inflightAction !== null || !recordReady}
					onClick={onSave}
					className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
				>
					{inflightAction === "save" ? "Saving..." : "Save changes"}
				</button>
				<button
					type="button"
					disabled={inflightAction !== null || !hasItemId}
					onClick={onDeleteItem}
					className="flex-1 rounded-lg border border-[var(--solenne-terracotta)] px-3 py-2 text-sm font-medium text-[var(--solenne-terracotta)] disabled:opacity-50"
				>
					{inflightAction === "delete" ? "Deleting..." : "Delete item"}
				</button>
			</div>
		);
	}

	return (
		<div className="flex w-full gap-2">
			<button
				type="button"
				disabled={inflightAction !== null || !recordReady}
				onClick={onCreateItem}
				className="flex-1 rounded-lg bg-[var(--solenne-sage)] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
			>
				{inflightAction === "create" ? "Creating..." : "Create item"}
			</button>
		</div>
	);
};
