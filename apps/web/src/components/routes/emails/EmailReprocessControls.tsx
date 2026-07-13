import { Link } from "@tanstack/react-router";
import { Loader2, RefreshCw } from "lucide-react";
import type {
	EmailReprocessControlsState,
	ReprocessBanner,
} from "./emailReprocess";

export const EmailReprocessButton = ({
	reprocess,
	className,
}: {
	reprocess: EmailReprocessControlsState;
	className?: string;
}) => {
	if (!reprocess.available) return null;
	return (
		<button
			type="button"
			onClick={reprocess.openSheet}
			disabled={reprocess.disabled}
			className={`inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-xs font-medium text-sage-dark transition-colors hover:text-sage disabled:cursor-not-allowed disabled:opacity-50 ${className ?? ""}`}
		>
			<RefreshCw className="h-3.5 w-3.5" aria-hidden />
			Reprocess email
		</button>
	);
};

export const EmailReprocessProgress = () => (
	<div className="flex items-center gap-2">
		<Loader2 className="h-4 w-4 animate-spin text-solenne-amber" aria-hidden />
		<p className="m-0 text-sm font-medium text-espresso-75">
			Reprocessing email...
		</p>
	</div>
);

const BANNER_CLASSES: Record<ReprocessBanner["kind"], string> = {
	success: "border-sage/40 bg-sage-light/40 text-espresso",
	info: "border-oat bg-oat-light text-espresso-75",
	billing: "border-solenne-amber/40 bg-solenne-amber/10 text-espresso-75",
	error: "border-type-deadline/40 bg-type-deadline/10 text-type-deadline",
};

export const EmailReprocessBanner = ({
	banner,
}: {
	banner: ReprocessBanner | null;
}) => {
	if (!banner) return null;
	return (
		<div
			role={banner.kind === "error" ? "alert" : "status"}
			className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${BANNER_CLASSES[banner.kind]}`}
		>
			{banner.message}
			{banner.kind === "billing" ? (
				<>
					{" "}
					<Link
						to="/settings"
						search={{ tab: "billing" }}
						className="font-medium text-sage-dark underline"
					>
						Manage billing
					</Link>
				</>
			) : null}
		</div>
	);
};
