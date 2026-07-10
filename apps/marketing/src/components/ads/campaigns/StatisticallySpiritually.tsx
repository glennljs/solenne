import { CtaButton, Wordmark } from "../shared";

export function StatisticallySpiritually_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-16">
			<div className="flex-1 flex flex-col justify-center gap-10">
				<div>
					<p className="m-0 font-mono text-[12px] font-semibold uppercase tracking-[0.22em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-3 font-display text-[52px] font-medium leading-[1.05] tracking-tight text-espresso">
						I have signed every
						<br />
						permission slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-[12px] font-semibold uppercase tracking-[0.22em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-3 font-display text-[52px] font-medium italic leading-[1.05] tracking-tight text-espresso-50">
						I have signed
						<br />
						zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-5">
				<p className="m-0 text-sm text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}

export function StatisticallySpiritually_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-24">
			<div className="flex flex-1 flex-col justify-center gap-20">
				<div>
					<p className="m-0 font-mono text-base font-semibold uppercase tracking-[0.25em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-6 font-display text-[88px] font-medium leading-[1.02] tracking-tight text-espresso">
						I have signed
						<br />
						every permission
						<br />
						slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-base font-semibold uppercase tracking-[0.25em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-6 font-display text-[88px] font-medium italic leading-[1.02] tracking-tight text-espresso-50">
						I have
						<br />
						signed
						<br />
						zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-8">
				<p className="m-0 text-lg text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<div className="flex shrink-0 items-center gap-4">
					<CtaButton size="sm" />
					<Wordmark size="md" />
				</div>
			</div>
		</div>
	);
}

export function StatisticallySpiritually_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-14 py-8">
			<div className="grid flex-1 grid-cols-2 items-center gap-10">
				<div>
					<p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-2 font-display text-[30px] font-medium leading-[1.08] tracking-tight text-espresso">
						I have signed every permission slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-2 font-display text-[30px] font-medium italic leading-[1.08] tracking-tight text-espresso-50">
						I have signed zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-4">
				<p className="m-0 text-xs text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}
