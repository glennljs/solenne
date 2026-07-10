import { CtaButton, Wordmark } from "../shared";

export function MastersDegree_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-16">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[64px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					I have a master's degree.
				</p>
				<p className="m-0 mt-8 font-display text-[48px] font-light italic leading-[1.1] tracking-tight text-espresso-50">
					I do not know what
					<br />
					is in my child's backpack.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-5">
				<p className="m-0 font-display text-sm italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}

export function MastersDegree_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-24">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[110px] font-medium italic leading-[1.02] tracking-tight text-espresso">
					I have a
					<br />
					master's
					<br />
					degree.
				</p>
				<p className="m-0 mt-16 font-display text-[78px] font-light italic leading-[1.08] tracking-tight text-espresso-50">
					I do not
					<br />
					know what
					<br />
					is in my
					<br />
					child's
					<br />
					backpack.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-8">
				<p className="m-0 font-display text-lg italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<div className="flex shrink-0 items-center gap-4">
					<CtaButton size="sm" />
					<Wordmark size="md" />
				</div>
			</div>
		</div>
	);
}

export function MastersDegree_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 py-10">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[48px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					I have a master's degree.
				</p>
				<p className="m-0 mt-4 font-display text-[34px] font-light italic leading-[1.1] tracking-tight text-espresso-50">
					I do not know what is in my child's backpack.
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-4">
				<p className="m-0 font-display text-xs italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}
