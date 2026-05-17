import { ArrowRight, Calendar, Paperclip, Sparkles } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

const FLYER_EXTRACTIONS = [
	{ badge: "Event", badgeClass: "bg-type-event/12 text-type-event", text: "Field trip", date: "Oct 25" },
	{ badge: "Task", badgeClass: "bg-type-task/12 text-type-task", text: "Packed lunch", date: "Oct 25" },
	{ badge: "Payment", badgeClass: "bg-type-payment/12 text-type-payment", text: "$12 museum fee", date: "Oct 25" },
	{ badge: "Form", badgeClass: "bg-type-form/12 text-type-form", text: "Permission form", date: "Oct 16" },
];

function FlyerMock({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const titleSize = scale === "lg" ? "text-3xl" : scale === "md" ? "text-2xl" : "text-lg";
	const bodySize = scale === "lg" ? "text-lg" : scale === "md" ? "text-[15px]" : "text-xs";
	return (
		<div className="rounded-2xl border border-oat bg-surface p-4 shadow-lg">
			<div className="mb-3 flex items-center gap-2 text-xs font-medium text-espresso-50">
				<Paperclip className="h-3.5 w-3.5" />
				field-trip-flyer.jpg
			</div>
			<div className="rounded-xl bg-gradient-to-br from-[#F2E6D3] to-[#E8D6B8] p-5">
				<p className={`m-0 font-display font-medium leading-tight text-[#5B3A1A] ${titleSize}`}>
					🍂 Fall Field Trip
				</p>
				<p className="m-0 mt-1 text-sm italic text-[#7A5230]">
					Lincoln Elementary · 4th Grade
				</p>
				<div className="my-3 h-px bg-[#C9A877]/50" />
				<div className={`space-y-1.5 text-[#3D2A14] ${bodySize}`}>
					<p className="m-0">
						<span className="font-semibold">📅 Date:</span> Oct 25
					</p>
					<p className="m-0">
						<span className="font-semibold">🥪 Bring:</span> Packed lunch
					</p>
					<p className="m-0">
						<span className="font-semibold">💵 Fee:</span> $12 museum
					</p>
					<p className="m-0">
						<span className="font-semibold">📝 Form:</span> Due Oct 16
					</p>
				</div>
			</div>
		</div>
	);
}

function ExtractionList({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const pad = scale === "lg" ? "px-4 py-3.5" : scale === "md" ? "px-3.5 py-3" : "px-3 py-2.5";
	const text = scale === "lg" ? "text-base" : scale === "md" ? "text-[15px]" : "text-[13px]";
	return (
		<div className="space-y-2">
			{FLYER_EXTRACTIONS.map((item, i) => (
				<div
					key={i}
					className={`flex items-center gap-2.5 rounded-xl border border-oat bg-surface shadow-sm ${pad}`}
				>
					<span
						className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${item.badgeClass}`}
					>
						{item.badge}
					</span>
					<span className={`flex-1 font-medium text-espresso ${text}`}>
						{item.text}
					</span>
					<span className="inline-flex items-center gap-1 text-xs text-espresso-50">
						<Calendar className="h-3 w-3" />
						{item.date}
					</span>
				</div>
			))}
		</div>
	);
}

export function EvenTheFlyer_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					PDFs · JPGs · screenshots
				</span>
			</div>
			<div className="mt-6 grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-8">
				<FlyerMock scale="md" />
				<div className="flex flex-col items-center gap-2">
					<Sparkles className="h-7 w-7 text-sage" />
					<ArrowRight className="h-10 w-10 text-sage" strokeWidth={2.25} />
				</div>
				<ExtractionList scale="md" />
			</div>
			<div className="mt-8 flex items-end justify-between gap-8">
				<div>
					<h1 className="m-0 font-display text-[72px] font-medium leading-[0.95] tracking-tight text-espresso">
						Even the <span className="italic text-sage">flyer.</span>
					</h1>
					<p className="m-0 mt-3 max-w-md text-lg leading-snug text-espresso-75">
						We read PDFs, screenshots, and image attachments — not just the email body.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

export function EvenTheFlyer_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					PDFs · JPGs · screenshots
				</span>
			</div>
			<h1 className="mt-12 whitespace-nowrap font-display text-[96px] font-medium leading-[0.95] tracking-tight text-espresso">
				Even the <span className="italic text-sage">flyer.</span>
			</h1>
			<div className="mt-12 flex flex-1 flex-col items-stretch gap-8">
				<FlyerMock scale="lg" />
				<div className="flex items-center justify-center gap-3">
					<Sparkles className="h-7 w-7 text-sage" />
					<div className="h-px flex-1 bg-sage/40" />
					<ArrowRight className="h-10 w-10 rotate-90 text-sage" strokeWidth={2.25} />
					<div className="h-px flex-1 bg-sage/40" />
					<Sparkles className="h-7 w-7 text-sage" />
				</div>
				<ExtractionList scale="lg" />
			</div>
			<div className="mt-12 flex flex-col gap-5">
				<p className="max-w-xl text-2xl leading-snug text-espresso-75">
					We read PDFs, screenshots, and image attachments — not just the email body.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function EvenTheFlyer_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[360px] flex-col justify-between pr-6">
				<Wordmark size="sm" />
				<h1 className="font-display text-[56px] font-medium leading-[0.95] tracking-tight text-espresso">
					Even the
					<br />
					<span className="italic text-sage">flyer.</span>
				</h1>
				<div className="flex items-end justify-between gap-2">
					<p className="text-xs leading-snug text-espresso-75">
						PDFs, screenshots & images.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex flex-1 items-center gap-4">
				<div className="flex-1">
					<FlyerMock scale="sm" />
				</div>
				<ArrowRight className="h-8 w-8 shrink-0 text-sage" strokeWidth={2.25} />
				<div className="flex-1">
					<ExtractionList scale="sm" />
				</div>
			</div>
		</div>
	);
}
