import type { Id } from "@convex/_generated/dataModel";
import { Popover, PopoverContent, PopoverTrigger } from "@solenne/ui";
import { useState } from "react";
import type { InboxRowQuickAction } from "./InboxItemRow";

type InboxRowActionMenuProps = {
	action: InboxRowQuickAction;
	itemId: Id<"items">;
	toneClass: string;
};

export const InboxRowActionMenu = ({
	action,
	itemId,
	toneClass,
}: InboxRowActionMenuProps) => {
	const [open, setOpen] = useState(false);
	const Icon = action.icon;

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label={action.label}
					title={action.label}
					disabled={action.disabled || action.pending}
					onClick={(event) => event.stopPropagation()}
					className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-none bg-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${toneClass}`}
				>
					<Icon className="h-3.5 w-3.5" />
				</button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				className="w-44 p-1"
				onClick={(event) => event.stopPropagation()}
			>
				{(action.menu ?? []).map((option) => (
					<button
						key={option.key}
						type="button"
						onClick={(event) => {
							event.stopPropagation();
							setOpen(false);
							option.onSelect(itemId);
						}}
						className="flex w-full cursor-pointer items-center rounded-md border-none bg-transparent px-3 py-2 text-left text-espresso text-sm transition-colors hover:bg-oat-light"
					>
						{option.label}
					</button>
				))}
			</PopoverContent>
		</Popover>
	);
};
