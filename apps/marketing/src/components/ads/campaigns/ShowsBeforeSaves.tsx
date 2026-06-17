import { Lock } from "lucide-react";
import { Wordmark, CtaButton, PhoneMockupPlaceholder } from "../shared";

// What the real screenshot should show: Sol's confirmation proposal card.
const SCREEN = [
	'Command echoed at top: "Move dentist to Friday"',
	'Proposal card titled "Edit item" with a before → after diff — Dentist: Wed Jun 18 → Fri Jun 20',
	"Three buttons: Confirm (sage, filled) · Edit · Reject",
	'Footnote under the card: "Nothing saves until you confirm"',
];

const TAG = "Meet Sol";
const EYEBROW = "Ask Sol";
const SUBLINE = "Sol shows every change before it's saved — confirm, edit, or reject.";

export function ShowsBeforeSaves_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					<Lock className="h-3.5 w-3.5" />
					{TAG}
				</span>
			</div>
			<div className="mt-6">
				<p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-sage">
					{EYEBROW}
				</p>
				<h1 className="m-0 mt-2 font-display text-[56px] font-medium leading-[1.0] tracking-tight text-espresso">
					An AI that <span className="text-sage">asks first.</span>
				</h1>
			</div>
			<div className="mt-7 flex flex-1 items-stretch">
				<PhoneMockupPlaceholder
					title="Sol — write mode · proposal"
					screen={SCREEN}
					className="mx-auto h-full w-full max-w-[460px]"
				/>
			</div>
			<div className="mt-7 flex items-center justify-between gap-6">
				<p className="m-0 max-w-xs text-base leading-snug text-espresso-75">
					{SUBLINE}
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function ShowsBeforeSaves_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="inline-flex items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-base font-medium uppercase tracking-wider text-sage-dark">
					<Lock className="h-4 w-4" />
					{TAG}
				</span>
			</div>
			<div className="mt-12">
				<p className="m-0 text-base font-semibold uppercase tracking-[0.2em] text-sage">
					{EYEBROW}
				</p>
				<h1 className="m-0 mt-4 font-display text-[84px] font-medium leading-[0.98] tracking-tight text-espresso">
					An AI that
					<br />
					<span className="text-sage">asks first.</span>
				</h1>
			</div>
			<div className="mt-12 flex flex-1 items-stretch">
				<PhoneMockupPlaceholder
					title="Sol — write mode · proposal"
					screen={SCREEN}
					size="lg"
					className="mx-auto h-full w-full max-w-[640px]"
				/>
			</div>
			<div className="mt-12 flex items-center justify-between gap-6">
				<p className="m-0 max-w-md text-xl leading-snug text-espresso-75">
					{SUBLINE}
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function ShowsBeforeSaves_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[470px] shrink-0 flex-col justify-between pr-8">
				<div className="flex items-center justify-between">
					<Wordmark size="sm" />
					<span className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">
						{EYEBROW}
					</span>
				</div>
				<h1 className="font-display text-[38px] font-medium leading-[1.0] tracking-tight text-espresso">
					An AI that <span className="text-sage">asks first.</span>
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="m-0 text-sm leading-snug text-espresso-75">{SUBLINE}</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex-1">
				<PhoneMockupPlaceholder
					title="Sol — write mode · proposal"
					screen={SCREEN}
					className="h-full w-full"
				/>
			</div>
		</div>
	);
}
