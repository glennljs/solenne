import {
	ArrowRight,
	CheckCircle2,
	Clock,
	Mail,
	Repeat,
	Zap,
} from "lucide-react";

type SetupChooserProps = {
	onChooseSimple: () => void;
	onChooseAdvanced: () => void;
};

export const SetupChooser = ({
	onChooseSimple,
	onChooseAdvanced,
}: SetupChooserProps) => (
	<div className="animate-fade-in">
		<div className="mb-10 text-center">
			<h1 className="mb-2 font-display text-2xl font-medium tracking-tight text-espresso md:text-3xl">
				Choose how email reaches Solenne
			</h1>
			<p className="mx-auto max-w-lg text-base text-espresso-50">
				You can start simple and upgrade later, or set up automatic forwarding
				now.
			</p>
		</div>

		<div className="mx-auto grid max-w-3xl gap-5 md:grid-cols-2">
			<button
				type="button"
				onClick={onChooseSimple}
				className="group relative cursor-pointer rounded-xl border-2 border-oat bg-surface p-6 text-left transition-all hover:border-sage/50 hover:shadow-md md:p-8"
			>
				<span className="absolute -top-2.5 left-5 inline-flex items-center rounded-full bg-sage px-2.5 py-0.5 text-[11px] font-medium text-white">
					Recommended to start
				</span>

				<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-sage-light">
					<Mail className="h-5 w-5 text-sage-dark" />
				</div>

				<h2 className="mb-1.5 font-display text-lg font-medium text-espresso">
					Forward emails yourself
				</h2>
				<p className="mb-6 text-sm leading-relaxed text-espresso-50">
					Best if you want the simplest setup right now. When a school email
					arrives, forward it to Solenne.
				</p>

				<div className="mb-6 space-y-2.5">
					<div className="flex items-center gap-2.5">
						<Clock className="h-4 w-4 text-sage" />
						<span className="text-sm text-espresso">
							Start in under a minute
						</span>
					</div>
					<div className="flex items-center gap-2.5">
						<CheckCircle2 className="h-4 w-4 text-sage" />
						<span className="text-sm text-espresso">
							No Gmail settings needed
						</span>
					</div>
					<div className="flex items-center gap-2.5">
						<Repeat className="h-4 w-4 text-espresso-50" />
						<span className="text-sm text-espresso-50">
							Manual — you forward each time
						</span>
					</div>
				</div>

				<span className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors group-hover:text-sage-dark">
					Use simple forwarding
					<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
				</span>
			</button>

			<button
				type="button"
				onClick={onChooseAdvanced}
				className="group cursor-pointer rounded-xl border-2 border-oat bg-surface p-6 text-left transition-all hover:border-sage/50 hover:shadow-md md:p-8"
			>
				<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-oat-light transition-colors group-hover:bg-sage-light">
					<Zap className="h-5 w-5 text-espresso-50 transition-colors group-hover:text-sage-dark" />
				</div>

				<h2 className="mb-1.5 font-display text-lg font-medium text-espresso">
					Automate with Gmail filters
				</h2>
				<p className="mb-6 text-sm leading-relaxed text-espresso-50">
					Best if you want school emails to flow into Solenne automatically.
					More setup, less manual work later.
				</p>

				<div className="mb-6 space-y-2.5">
					<div className="flex items-center gap-2.5">
						<Clock className="h-4 w-4 text-espresso-50" />
						<span className="text-sm text-espresso">Takes about 5 minutes</span>
					</div>
					<div className="flex items-center gap-2.5">
						<Zap className="h-4 w-4 text-espresso-50" />
						<span className="text-sm text-espresso">
							Mostly automatic after setup
						</span>
					</div>
					<div className="flex items-center gap-2.5">
						<Mail className="h-4 w-4 text-espresso-50" />
						<span className="text-sm text-espresso">
							Requires Gmail settings access
						</span>
					</div>
				</div>

				<span className="inline-flex items-center gap-2 text-sm font-medium text-espresso-50 transition-colors group-hover:text-sage">
					Set up automation
					<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
				</span>
			</button>
		</div>

		<p className="mt-8 text-center text-sm text-espresso-50">
			You can switch between these options anytime in Settings.
		</p>
	</div>
);
