import { toast } from "sonner";
import { log } from "@/lib/logger";

const UNDO_TOAST_DURATION_MS = 5000;

export const showUndoToast = (args: {
	message: string;
	onUndo: () => Promise<void>;
}) => {
	toast(args.message, {
		duration: UNDO_TOAST_DURATION_MS,
		action: {
			label: "Undo",
			onClick: () => {
				// A partner may have changed the item during the toast window, making
				// the inverse mutation throw; the reactive lists self-correct, so
				// just log it.
				void args.onUndo().catch((error: unknown) => {
					log.error("Undo action failed", {
						error: error instanceof Error ? error.message : String(error),
					});
				});
			},
		},
	});
};
