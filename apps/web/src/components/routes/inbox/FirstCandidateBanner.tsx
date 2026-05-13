import { api } from "@convex/_generated/api";
import { useMutation } from "convex/react";
import { Sparkles, X } from "lucide-react";
import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { log } from "@/lib/logger";

type FirstCandidateBannerProps = {
	onDismiss: () => void;
};

export const FirstCandidateBanner = ({
	onDismiss,
}: FirstCandidateBannerProps) => {
	const markSeen = useMutation(api.users.markFirstCandidateBannerSeen);

	useEffect(() => {
		void markSeen({})
			.then((shouldShow) => {
				if (!shouldShow) return;
				trackEvent("inbox_first_candidate_banner_shown");
			})
			.catch((error) => {
				log.warn("First candidate banner state update failed", {
					error: error instanceof Error ? error.message : String(error),
				});
			});
	}, [markSeen]);

	const handleDismiss = () => {
		onDismiss();
		trackEvent("inbox_first_candidate_banner_dismissed");
	};

	return (
		<div className="flex items-start gap-3 rounded-xl border border-sage/40 bg-sage/8 px-4 py-3">
			<span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage-dark">
				<Sparkles className="h-3.5 w-3.5" />
			</span>
			<div className="min-w-0 flex-1">
				<p className="m-0 text-sm font-medium text-espresso">
					Your first extracted item
				</p>
				<p className="m-0 mt-0.5 text-xs text-espresso-75">
					Review and approve below — Solenne never adds anything without your
					tap.
				</p>
			</div>
			<button
				type="button"
				onClick={handleDismiss}
				aria-label="Dismiss"
				className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent text-espresso-50 transition-colors hover:bg-sage/12 hover:text-espresso"
			>
				<X className="h-3.5 w-3.5" />
			</button>
		</div>
	);
};
