import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@solenne/ui";

export type EditScope = "occurrence" | "future";

interface EditScopeDialogProps {
	open: boolean;
	action: "save" | "dismiss";
	seriesLabel: string;
	onSelect: (scope: EditScope) => void;
	onCancel: () => void;
}

// Scope chooser shown when saving or dismissing an occurrence of a repeating
// series: apply to just this occurrence, or to this and all future ones.
export const EditScopeDialog = ({
	open,
	action,
	seriesLabel,
	onSelect,
	onCancel,
}: EditScopeDialogProps) => (
	<AlertDialog open={open} onOpenChange={(next) => (next ? null : onCancel())}>
		<AlertDialogContent className="max-w-sm">
			<AlertDialogHeader>
				<AlertDialogTitle>
					{action === "save" ? "Save repeating item" : "Remove repeating item"}
				</AlertDialogTitle>
				<AlertDialogDescription>
					This item repeats ({seriesLabel}). Apply the change to just this
					occurrence, or to this and all future occurrences?
					{action === "save"
						? " Repeat-schedule changes only take effect for future occurrences."
						: ""}
				</AlertDialogDescription>
			</AlertDialogHeader>
			<AlertDialogFooter className="flex-col gap-2 sm:flex-col">
				<button
					type="button"
					onClick={() => onSelect("occurrence")}
					className="w-full cursor-pointer rounded-lg border-none bg-oat-light px-4 py-2 text-sm font-medium text-espresso transition-colors hover:bg-oat"
				>
					Just this occurrence
				</button>
				<button
					type="button"
					onClick={() => onSelect("future")}
					className="w-full cursor-pointer rounded-lg border-none bg-sage px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sage-dark"
				>
					This and future occurrences
				</button>
				<AlertDialogCancel className="w-full">Cancel</AlertDialogCancel>
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
);
