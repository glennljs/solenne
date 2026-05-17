import { Mail } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

function BuriedNewsletter({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
	const pad = size === "lg" ? "px-8 py-6" : size === "md" ? "px-6 py-5" : "px-4 py-3";
	const barH = size === "lg" ? "h-4" : size === "md" ? "h-3" : "h-2";
	const text = size === "lg" ? "text-xl" : size === "md" ? "text-base" : "text-xs";
	const subText = size === "lg" ? "text-base" : size === "md" ? "text-sm" : "text-[10px]";
	const lines = [
		"Dear Parents, what a wonderful week we've had together…",
		"The art committee would like to remind you that fall mural…",
		"As a follow-up to last Thursday's PTA meeting, please review…",
		"Mr. Davies's 4th grade class has been studying the water cycle…",
		"A quick note about the cafeteria — there have been changes…",
	];
	return (
		<div className="rounded-2xl border border-oat bg-surface shadow-lg">
			<div className="flex items-center gap-3 border-b border-oat px-6 py-4">
				<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat-light">
					<Mail className="h-4 w-4 text-espresso-50" />
				</div>
				<div className="flex-1">
					<p className={`m-0 font-medium text-espresso ${text}`}>
						Lincoln Elementary · Weekly Newsletter
					</p>
					<p className={`m-0 text-espresso-50 ${subText}`}>
						office@lincolnelementary.edu · 1,247 words
					</p>
				</div>
			</div>
			<div className={`space-y-2.5 ${pad}`}>
				{lines.map((line, i) => (
					<div
						key={i}
						className={`rounded-full bg-oat ${barH}`}
						style={{ width: `${94 - i * 1.5}%` }}
						title={line}
						aria-hidden="true"
					/>
				))}
				<div className="rounded-lg bg-type-form/10 px-3 py-3 ring-2 ring-type-form/40">
					<p className={`m-0 text-espresso ${text}`}>
						<span className="font-medium">Reminder:</span> Signed permission slips for the Oct 25 field trip are due by{" "}
						<span className="bg-type-form/25 px-1 font-medium text-type-form">
							Wednesday, Oct 16
						</span>
						. Please also send a $12 museum fee.
					</p>
				</div>
				{[
					"As always, thank you for your continued support…",
					"Warm regards, Principal Anderson",
				].map((line, i) => (
					<div
						key={i}
						className={`rounded-full bg-oat ${barH}`}
						style={{ width: `${88 - i * 5}%` }}
						title={line}
						aria-hidden="true"
					/>
				))}
			</div>
		</div>
	);
}

export function BuriedParagraph_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-5 font-display text-[52px] font-medium leading-[1.02] tracking-tight text-espresso">
				The date you needed
				<br />
				was in <span className="text-sage">paragraph 6.</span>
			</h1>
			<div className="mt-5 flex-1">
				<BuriedNewsletter size="sm" />
			</div>
			<div className="mt-5 flex items-end justify-between gap-6">
				<p className="max-w-xs text-base leading-snug text-espresso-75">
					We read every line — and pull dates, forms, and fees onto your family calendar.
				</p>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

export function BuriedParagraph_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-base font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-14 font-display text-[100px] font-medium leading-[1.02] tracking-tight text-espresso">
				The date
				<br />
				you needed
				<br />
				was in <span className="text-sage">paragraph 6.</span>
			</h1>
			<div className="mt-14 flex-1">
				<BuriedNewsletter size="lg" />
			</div>
			<div className="mt-12 flex flex-col gap-6">
				<p className="max-w-xl text-2xl leading-snug text-espresso-75">
					We read every line — and pull dates, forms, and fees onto your family calendar.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function BuriedParagraph_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[480px] flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[48px] font-medium leading-[1.0] tracking-tight text-espresso">
					The date you
					<br />
					needed was in
					<br />
					<span className="text-sage">paragraph 6.</span>
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="text-sm leading-snug text-espresso-75">
						We read every line. So you don't have to.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex flex-1 items-center overflow-hidden">
				<BuriedNewsletter size="sm" />
			</div>
		</div>
	);
}
