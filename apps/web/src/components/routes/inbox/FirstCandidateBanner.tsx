import type { Id } from "@convex/_generated/dataModel";
import { Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";

type FirstCandidateBannerProps = {
	householdId: Id<"households">;
};

const storageKey = (householdId: Id<"households">) =>
	`solenne:first-candidate-banner-seen:${householdId}`;

export const FirstCandidateBanner = ({
	householdId,
}: FirstCandidateBannerProps) => {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;
		try {
			if (window.localStorage.getItem(storageKey(householdId))) return;
			window.localStorage.setItem(storageKey(householdId), String(Date.now()));
		} catch {
			return;
		}
		setVisible(true);
		trackEvent("inbox_first_candidate_banner_shown");
	}, [householdId]);

	if (!visible) return null;

	const handleDismiss = () => {
		setVisible(false);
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
