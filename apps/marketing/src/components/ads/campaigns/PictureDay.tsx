import { Wordmark, CtaButton } from "../shared";

export function PictureDay_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-6 inline-flex w-fit items-center gap-3 rounded-2xl border border-oat bg-surface px-5 py-3 shadow-sm">
				<div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-type-event/10">
					<span className="text-[10px] font-medium uppercase tracking-wider text-type-event">
						Oct
					</span>
					<span className="-mt-1 font-display text-2xl font-semibold leading-none text-type-event">
						17
					</span>
				</div>
				<div className="flex flex-col">
					<span className="text-base font-medium text-espresso">
						Picture Day · Lincoln Elementary
					</span>
					<span className="text-sm text-espresso-50">
						Buried on page 3 of the newsletter
					</span>
				</div>
			</div>
			<div className="mt-8 flex-1">
				<h1 className="font-display text-[78px] font-medium leading-[0.96] tracking-tight text-espresso">
					Picture day
					<br />
					was yesterday.
				</h1>
				<p className="mt-5 font-display text-2xl italic leading-snug text-espresso-50">
					She wore the soccer practice shirt.
				</p>
			</div>
			<div className="flex items-end justify-between gap-8">
				<p className="max-w-sm text-lg leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so dates never slip past.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function PictureDay_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-16 inline-flex w-fit items-center gap-3 rounded-2xl border border-oat bg-surface px-5 py-3 shadow-sm">
				<div className="flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-type-event/10">
					<span className="text-[11px] font-medium uppercase tracking-wider text-type-event">
						Oct
					</span>
					<span className="-mt-1 font-display text-3xl font-semibold leading-none text-type-event">
						17
					</span>
				</div>
				<div className="flex flex-col">
					<span className="text-lg font-medium text-espresso">
						Picture Day · Lincoln Elementary
					</span>
					<span className="text-base text-espresso-50">
						Buried on page 3 of the newsletter
					</span>
				</div>
			</div>
			<div className="mt-16 flex flex-1 flex-col justify-center">
				<h1 className="font-display text-[140px] font-medium leading-[0.94] tracking-tight text-espresso">
					Picture day
					<br />
					was
					<br />
					yesterday.
				</h1>
				<p className="mt-12 font-display text-5xl italic leading-snug text-espresso-50">
					She wore the
					<br />
					soccer practice shirt.
				</p>
			</div>
			<div className="flex flex-col gap-6">
				<p className="max-w-xl text-2xl leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so the dates, forms, and fees never slip past you.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function PictureDay_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-12 py-10">
			<div className="flex flex-1 flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[64px] font-medium leading-[0.96] tracking-tight text-espresso">
					Picture day
					<br />
					was yesterday.
				</h1>
				<p className="font-display text-lg italic text-espresso-50">
					She wore the soccer practice shirt.
				</p>
			</div>
			<div className="flex w-[440px] flex-col items-stretch justify-between border-l border-oat pl-8">
				<div className="inline-flex items-center gap-3 rounded-2xl border border-oat bg-surface px-4 py-3 shadow-sm">
					<div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-type-event/10">
						<span className="text-[10px] font-medium uppercase tracking-wider text-type-event">
							Oct
						</span>
						<span className="-mt-1 font-display text-2xl font-semibold leading-none text-type-event">
							17
						</span>
					</div>
					<div className="flex min-w-0 flex-col">
						<span className="text-sm font-medium text-espresso">Picture Day</span>
						<span className="truncate text-xs text-espresso-50">
							Lincoln Elementary newsletter, page 3
						</span>
					</div>
				</div>
				<p className="text-base leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so dates never slip past.
				</p>
				<CtaButton size="md" />
			</div>
		</div>
	);
}
