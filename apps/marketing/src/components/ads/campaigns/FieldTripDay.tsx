import { CtaButton, Wordmark } from "../shared";

export function FieldTripDay_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-14">
			<div className="flex items-center gap-2 text-espresso-50">
				<span className="h-2 w-2 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-sm tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center">
				<p className="m-0 font-display text-[54px] font-medium leading-[1.05] tracking-tight text-espresso-50">
					My kid asked
					<br />
					if it was field trip day
					<br />
					this morning.
				</p>
				<p className="m-0 mt-8 font-display text-[54px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					It <span className="text-sage">was</span> field trip day
					<br />
					this morning.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-5">
				<p className="m-0 font-display text-sm italic text-espresso-50">
					Never again.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}

export function FieldTripDay_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-20">
			<div className="flex items-center gap-3 text-espresso-50">
				<span className="h-3 w-3 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-lg tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center">
				<p className="m-0 font-display text-[88px] font-medium leading-[1.02] tracking-tight text-espresso-50">
					My kid asked
					<br />
					if it was
					<br />
					field trip day
					<br />
					this morning.
				</p>
				<p className="m-0 mt-16 font-display text-[88px] font-medium italic leading-[1.02] tracking-tight text-espresso">
					It <span className="text-sage">was</span>
					<br />
					field trip day
					<br />
					this morning.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-8">
				<p className="m-0 font-display text-2xl italic text-espresso-50">
					Never again.
				</p>
				<div className="flex shrink-0 items-center gap-4">
					<CtaButton size="sm" />
					<Wordmark size="md" />
				</div>
			</div>
		</div>
	);
}

export function FieldTripDay_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-14 py-8">
			<div className="flex items-center gap-2 text-espresso-50">
				<span className="h-2 w-2 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-xs tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center gap-3">
				<p className="m-0 font-display text-[34px] font-medium leading-[1.1] tracking-tight text-espresso-50">
					My kid asked if it was field trip day this morning.
				</p>
				<p className="m-0 font-display text-[34px] font-medium italic leading-[1.1] tracking-tight text-espresso">
					It <span className="text-sage">was</span> field trip day this morning.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-4">
				<p className="m-0 font-display text-xs italic text-espresso-50">
					Never again.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}
