import { Sparkles } from "lucide-react";
import { Wordmark, CtaButton, PhoneMockupPlaceholder } from "../shared";

// What the real screenshot should show: Sol in read mode answering a question.
const SCREEN = [
	'You (right bubble): "What\'s due this week?"',
	"Sol reply (left) listing 3 items with type chips — Field trip fee $12, due Wed (payment) · Permission slip, due Thu (form) · Picture day, Fri (event)",
	'Composer pinned at bottom, placeholder: "Ask or tell Sol anything…"',
];

const TAG = "Meet Sol";
const EYEBROW = "Ask Sol";
const HEADLINE = "What am I forgetting this week?";
const SUBLINE = "Sol reads your whole family plan and answers in a sentence.";

export function AskAnything_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="inline-flex items-center gap-1.5 rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					<Sparkles className="h-3.5 w-3.5" />
					{TAG}
				</span>
			</div>
			<div className="mt-6">
				<p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-sage">
					{EYEBROW}
				</p>
				<h1 className="m-0 mt-2 font-display text-[52px] font-medium leading-[1.02] tracking-tight text-espresso">
					{HEADLINE}
				</h1>
			</div>
			<div className="mt-7 flex flex-1 items-stretch">
				<PhoneMockupPlaceholder
					title="Sol — read mode"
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

export function AskAnything_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="inline-flex items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-base font-medium uppercase tracking-wider text-sage-dark">
					<Sparkles className="h-4 w-4" />
					{TAG}
				</span>
			</div>
			<div className="mt-12">
				<p className="m-0 text-base font-semibold uppercase tracking-[0.2em] text-sage">
					{EYEBROW}
				</p>
				<h1 className="m-0 mt-4 font-display text-[80px] font-medium leading-[1.0] tracking-tight text-espresso">
					{HEADLINE}
				</h1>
			</div>
			<div className="mt-12 flex flex-1 items-stretch">
				<PhoneMockupPlaceholder
					title="Sol — read mode"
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

export function AskAnything_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[470px] shrink-0 flex-col justify-between pr-8">
				<div className="flex items-center justify-between">
					<Wordmark size="sm" />
					<span className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">
						{EYEBROW}
					</span>
				</div>
				<h1 className="font-display text-[36px] font-medium leading-[1.02] tracking-tight text-espresso">
					{HEADLINE}
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="m-0 text-sm leading-snug text-espresso-75">{SUBLINE}</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex-1">
				<PhoneMockupPlaceholder
					title="Sol — read mode"
					screen={SCREEN}
					className="h-full w-full"
				/>
			</div>
		</div>
	);
}
