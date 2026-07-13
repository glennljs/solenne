import type { BillingPrompt } from "@solenne/constants";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@solenne/ui";

type BillingWritePromptDialogProps = {
	prompt: BillingPrompt | null;
	onClose: () => void;
	onCta: () => void;
};

export const BillingWritePromptDialog = ({
	prompt,
	onClose,
	onCta,
}: BillingWritePromptDialogProps) => (
	<AlertDialog
		open={prompt !== null}
		onOpenChange={(open) => (open ? null : onClose())}
	>
		<AlertDialogContent className="max-w-sm">
			<AlertDialogHeader>
				<AlertDialogTitle>{prompt?.title}</AlertDialogTitle>
				<AlertDialogDescription>{prompt?.message}</AlertDialogDescription>
			</AlertDialogHeader>
			<AlertDialogFooter>
				{prompt?.ctaLabel ? (
					<>
						<AlertDialogCancel>Not now</AlertDialogCancel>
						<AlertDialogAction onClick={onCta}>
							{prompt.ctaLabel}
						</AlertDialogAction>
					</>
				) : (
					<AlertDialogCancel>OK</AlertDialogCancel>
				)}
			</AlertDialogFooter>
		</AlertDialogContent>
	</AlertDialog>
);
