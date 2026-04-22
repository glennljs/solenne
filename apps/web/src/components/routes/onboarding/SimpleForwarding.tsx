import { ArrowLeft, ArrowRight, Mail, Zap } from "lucide-react";
import { trackEvent } from "../../../lib/analytics";
import { CopyButton } from "./CopyButton";

type SimpleForwardingProps = {
	forwardingAddress?: string;
	onBack: () => void;
	onComplete: () => void;
	onSwitchToAdvanced: () => void;
};

const FALLBACK_FORWARDING_ADDRESS = "lee-family@solenne.app";

export const SimpleForwarding = ({
	forwardingAddress = FALLBACK_FORWARDING_ADDRESS,
	onBack,
	onComplete,
	onSwitchToAdvanced,
}: SimpleForwardingProps) => (
	<div className="animate-fade-in mx-auto max-w-xl">
		<button
			type="button"
			onClick={onBack}
			className="mb-6 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent text-sm text-espresso-50 transition-colors hover:text-espresso"
		>
			<ArrowLeft className="h-4 w-4" />
			Back to options
		</button>

		<div className="mb-2 flex items-center gap-3">
			<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-light">
				<Mail className="h-5 w-5 text-sage-dark" />
			</div>
			<div>
				<h1 className="m-0 font-display text-xl font-medium text-espresso md:text-2xl">
					Simple forwarding
				</h1>
				<p className="m-0 text-sm text-espresso-50">
					Forward emails to Solenne when you need to
				</p>
			</div>
		</div>

		<div className="mt-6 rounded-xl border border-oat bg-surface p-5">
			<p className="mb-3 text-xs font-medium uppercase tracking-wider text-espresso-50">
				Your forwarding address
			</p>
			<div className="flex items-center gap-3 rounded-lg bg-oat-light px-4 py-3">
				<code className="flex-1 font-mono text-base text-espresso">
					{forwardingAddress}
				</code>
				<CopyButton
					text={forwardingAddress}
					onCopy={() =>
						trackEvent("forwarding_address_copied", {
							kind: "address",
							source: "onboarding_simple",
						})
					}
				/>
			</div>
		</div>

		<div className="mt-6">
			<p className="mb-3 text-sm font-medium text-espresso">How it works</p>
			<div className="space-y-3">
				{[
					{
						step: "1",
						text: "When you get a school email, newsletter, or coach update — forward it to the address above.",
					},
					{
						step: "2",
						text: "Solenne reads the email and extracts dates, deadlines, to-dos, and payments.",
					},
					{
						step: "3",
						text: "Review extracted items on your dashboard and add them to your family calendar.",
					},
				].map((item) => (
					<div key={item.step} className="flex items-start gap-3">
						<span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-light text-xs font-semibold text-sage-dark">
							{item.step}
						</span>
						<p className="m-0 text-sm leading-relaxed text-espresso-75">
							{item.text}
						</p>
					</div>
				))}
			</div>
		</div>

		<div className="mt-6 rounded-xl border border-oat bg-oat-light/60 px-5 py-4">
			<p className="m-0 text-sm text-espresso-75">
				<span className="font-medium text-espresso">Tip:</span> Save the
				forwarding address as a contact called "Solenne" so it autocompletes
				when you forward.
			</p>
		</div>

		<div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
			<button
				type="button"
				onClick={onComplete}
				className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-none bg-sage px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-sage-dark sm:w-auto"
			>
				I'll forward emails manually
				<ArrowRight className="h-4 w-4" />
			</button>
		</div>

		<div className="mt-6 flex items-center gap-3 border-oat border-t pt-6">
			<Zap className="h-4 w-4 shrink-0 text-espresso-50" />
			<p className="m-0 text-sm text-espresso-50">
				Want emails to arrive automatically?{" "}
				<button
					type="button"
					onClick={onSwitchToAdvanced}
					className="cursor-pointer border-none bg-transparent p-0 font-medium text-sm text-sage underline decoration-sage/30 hover:text-sage-dark hover:decoration-sage"
				>
					Set up Gmail automation instead
				</button>
			</p>
		</div>
	</div>
);
