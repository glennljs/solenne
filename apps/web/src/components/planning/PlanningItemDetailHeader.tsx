import { TypeBadge } from "@solenne/ui";
import { X } from "lucide-react";
import type { ItemStatus, ItemTypeValue } from "./planningItemDrawerShared";

interface PlanningItemDetailHeaderProps {
	itemType: ItemTypeValue;
	status?: ItemStatus;
	onClose: () => void;
}

const STATUS_PILL: Record<
	Exclude<ItemStatus, "dismissed">,
	{ label: string; className: string }
> = {
	new: {
		label: "Open",
		className: "bg-oat-light text-espresso-75",
	},
	active: {
		label: "Open",
		className: "bg-oat-light text-espresso-75",
	},
	waiting: {
		label: "Waiting",
		className: "bg-solenne-amber/15 text-espresso-75",
	},
	done: {
		label: "Done",
		className: "bg-sage/15 text-sage-dark",
	},
};

export const PlanningItemDetailHeader = ({
	itemType,
	status,
	onClose,
}: PlanningItemDetailHeaderProps) => {
	const pill =
		status && status !== "dismissed" ? STATUS_PILL[status] : null;

	return (
		<div className="flex shrink-0 items-center justify-between gap-3 border-b border-oat-light px-5 py-4">
			<div className="flex min-w-0 items-center gap-2">
				<TypeBadge itemType={itemType} />
				{pill ? (
					<span
						className={`rounded-full px-2 py-0.5 text-xs font-medium ${pill.className}`}
					>
						{pill.label}
					</span>
				) : null}
			</div>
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
