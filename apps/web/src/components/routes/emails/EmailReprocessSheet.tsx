import {
	Button,
	Sheet,
	SheetBody,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@solenne/ui";
import { REPROCESS_GUIDANCE_MAX_LENGTH } from "./emailReprocess";

type EmailReprocessSheetProps = {
	open: boolean;
	guidance: string;
	submitting: boolean;
	onOpenChange: (open: boolean) => void;
	onGuidanceChange: (value: string) => void;
	onSubmit: () => void;
};

export const EmailReprocessSheet = ({
	open,
	guidance,
	submitting,
	onOpenChange,
	onGuidanceChange,
	onSubmit,
}: EmailReprocessSheetProps) => (
	<Sheet open={open} onOpenChange={onOpenChange}>
		<SheetContent className="max-w-md border-l border-oat bg-surface shadow-lg">
			<SheetHeader>
				<SheetTitle>Reprocess email</SheetTitle>
				<SheetDescription>
					Solenne will read this email again and add anything new it finds.
					Existing items are kept.
				</SheetDescription>
			</SheetHeader>
			<SheetBody>
				<label
					htmlFor="reprocess-guidance"
					className="block text-sm font-semibold text-espresso"
				>
					What should Solenne look for?{" "}
					<span className="font-normal text-espresso-50">(optional)</span>
				</label>
				<textarea
					id="reprocess-guidance"
					value={guidance}
					onChange={(event) => onGuidanceChange(event.target.value)}
					rows={4}
					maxLength={REPROCESS_GUIDANCE_MAX_LENGTH}
					placeholder="There's a permission slip due Friday."
					className="mt-2 w-full resize-none rounded-md border border-oat bg-surface px-3 py-2 text-sm leading-relaxed text-espresso transition-colors focus:border-sage focus:outline-none focus:ring-1 focus:ring-sage/30"
				/>
				<p className="m-0 mt-1 text-right text-xs text-espresso-50">
					{guidance.length}/{REPROCESS_GUIDANCE_MAX_LENGTH}
				</p>
			</SheetBody>
			<SheetFooter>
				<Button size="sm" disabled={submitting} onClick={onSubmit}>
					Reprocess
				</Button>
				<Button
					size="sm"
					variant="ghost"
					disabled={submitting}
					onClick={() => onOpenChange(false)}
				>
					Cancel
				</Button>
			</SheetFooter>
		</SheetContent>
	</Sheet>
);
