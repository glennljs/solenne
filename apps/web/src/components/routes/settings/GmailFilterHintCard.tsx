import { Button } from "@solenne/ui";
import { ArrowUpRight, Filter } from "lucide-react";

type GmailFilterHintCardProps = {
	onOpenSetup: () => void | Promise<void>;
};

export const GmailFilterHintCard = ({
	onOpenSetup,
}: GmailFilterHintCardProps) => (
	<div className="rounded-xl border border-sage/30 bg-sage-light/50 p-5">
		<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div className="flex items-start gap-3">
				<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage-light">
					<Filter className="h-5 w-5 text-sage-dark" />
				</div>
				<div className="min-w-0">
					<p className="m-0 text-sm font-semibold text-espresso">
						Using Gmail? Set up auto-forwarding
					</p>
					<p className="m-0 mt-1 text-xs leading-5 text-espresso-50">
						Add a Gmail filter that forwards school emails to your Solenne
						address so new items are captured automatically.
					</p>
				</div>
			</div>
			<Button
				onClick={() => void onOpenSetup()}
				size="sm"
				className="shrink-0 !bg-sage-dark !text-surface !text-xs !font-medium hover:!bg-espresso"
			>
				Open setup guide
				<ArrowUpRight className="h-3.5 w-3.5" />
			</Button>
		</div>
	</div>
);
