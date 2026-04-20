import { Button } from "@solenne/ui";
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
					<Button
						disabled={inflightAction !== null || !recordReady}
						onClick={onSave}
						variant="outline"
						className="flex-1"
					>
						{inflightAction === "save" ? "Saving..." : "Save changes"}
					</Button>
					<Button
						disabled={inflightAction !== null || !recordReady}
						onClick={onApprove}
						className="flex-1"
					>
						{inflightAction === "approve" ? "Approving..." : "Approve"}
					</Button>
					<Button
						disabled={inflightAction !== null || !hasCandidate}
						onClick={onDismissCandidate}
						variant="ghost"
						className="flex-1"
					>
						{inflightAction === "dismiss" ? "Dismissing..." : "Dismiss"}
					</Button>
				</div>
				{!showFlagForm && (
					<Button
						disabled={inflightAction !== null}
						onClick={() => onShowFlagFormChange(true)}
						size="sm"
						variant="ghost"
						className="self-center"
					>
						Flag as incorrect
					</Button>
				)}
			</>
		);
	}

	if (mode === "item") {
		return (
			<div className="flex w-full items-center gap-2">
				<Button
					disabled={inflightAction !== null || !recordReady}
					onClick={onSave}
					className="flex-1"
				>
					{inflightAction === "save" ? "Saving..." : "Save changes"}
				</Button>
				<Button
					disabled={inflightAction !== null || !hasItemId}
					onClick={onDeleteItem}
					variant="danger"
					className="shrink-0 px-4"
				>
					{inflightAction === "delete" ? "Deleting..." : "Delete item"}
				</Button>
			</div>
		);
	}

	return (
		<div className="flex w-full gap-2">
			<Button
				disabled={inflightAction !== null || !recordReady}
				onClick={onCreateItem}
				className="flex-1"
			>
				{inflightAction === "create" ? "Creating..." : "Create item"}
			</Button>
		</div>
	);
};
