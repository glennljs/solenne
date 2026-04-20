import { TypeBadge } from "@solenne/ui";
import { X } from "lucide-react";
import type { PlanningItemDetailDraft } from "./PlanningItemDetailPanel.shared";

interface PlanningItemDetailHeaderProps {
	itemType: PlanningItemDetailDraft["type"];
	onClose: () => void;
}

export const PlanningItemDetailHeader = ({
	itemType,
	onClose,
}: PlanningItemDetailHeaderProps) => {
	return (
		<div className="flex shrink-0 items-center justify-between gap-3 border-b border-oat-light px-5 py-4">
			<TypeBadge itemType={itemType} />
			<button
				type="button"
				onClick={onClose}
				className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-espresso-50 transition-colors hover:bg-oat-light hover:text-espresso"
			>
				<X className="h-4 w-4" />
			</button>
		</div>
	);
};
