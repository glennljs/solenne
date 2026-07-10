import { CtaButton, Wordmark } from "../shared";

export function Words1247_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-14 pt-20">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[68px] font-medium leading-[1.05] tracking-tight text-espresso-50">
					The school newsletter
					<br />
					is{" "}
					<span className="text-espresso">
						1,247 <span className="italic">words.</span>
					</span>
				</p>
				<p className="m-0 mt-12 font-display text-[68px] font-medium leading-[1.05] tracking-tight text-espresso-50">
					The thing I need is{" "}
					<span className="text-sage italic">six of them.</span>
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-6">
				<p className="m-0 text-sm text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}

export function Words1247_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-24">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[96px] font-medium leading-[1.02] tracking-tight text-espresso-50">
					The school
					<br />
					newsletter
					<br />
					is{" "}
					<span className="text-espresso">
						1,247
						<br />
						<span className="italic">words.</span>
					</span>
				</p>
				<p className="m-0 mt-20 font-display text-[96px] font-medium leading-[1.02] tracking-tight text-espresso-50">
					The thing
					<br />
					I need is{" "}
					<span className="text-sage italic">
						six of
						<br />
						them.
					</span>
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-8">
				<p className="m-0 text-lg text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<div className="flex shrink-0 items-center gap-4">
					<CtaButton size="sm" />
					<Wordmark size="md" />
				</div>
			</div>
		</div>
	);
}

export function Words1247_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 py-10">
			<div className="flex flex-1 flex-col justify-center gap-3">
				<p className="m-0 font-display text-[38px] font-medium leading-[1.1] tracking-tight text-espresso-50">
					The school newsletter is{" "}
					<span className="text-espresso">
						1,247 <span className="italic">words.</span>
					</span>
				</p>
				<p className="m-0 font-display text-[38px] font-medium leading-[1.1] tracking-tight text-espresso-50">
					The thing I need is{" "}
					<span className="text-sage italic">six of them.</span>
				</p>
			</div>
			<div className="flex items-center justify-between gap-4 border-t border-oat pt-4">
				<p className="m-0 text-xs text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<div className="flex shrink-0 items-center gap-3">
					<CtaButton size="sm" />
					<Wordmark size="sm" />
				</div>
			</div>
		</div>
	);
}
