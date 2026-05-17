import { Calendar, Mail, Paperclip, Wand2 } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

const ONE_EMAIL_EXTRACTIONS: {
	badge: string;
	badgeClass: string;
	text: string;
	date?: string;
}[] = [
	{ badge: "Event", badgeClass: "bg-type-event/12 text-type-event", text: "Picture Day", date: "Oct 17" },
	{ badge: "Form", badgeClass: "bg-type-form/12 text-type-form", text: "Permission slip", date: "Oct 16" },
	{ badge: "Event", badgeClass: "bg-type-event/12 text-type-event", text: "Field trip · museum", date: "Oct 25" },
	{ badge: "Task", badgeClass: "bg-type-task/12 text-type-task", text: "Pack lunch", date: "Oct 25" },
	{ badge: "Payment", badgeClass: "bg-type-payment/12 text-type-payment", text: "$12 museum fee" },
	{ badge: "Deadline", badgeClass: "bg-type-deadline/12 text-type-deadline", text: "Volunteer signup", date: "Friday" },
];

function EmailMock({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const text = scale === "lg" ? "text-base" : scale === "md" ? "text-[12px]" : "text-[11px]";
	return (
		<div className="rounded-2xl border border-oat bg-surface shadow-lg">
			<div className="flex items-center gap-2.5 border-b border-oat px-4 py-3">
				<Mail className="h-4 w-4 text-espresso-50" />
				<div className="flex-1 min-w-0">
					<p className="m-0 truncate text-[13px] font-medium text-espresso">
						Lincoln Elementary
					</p>
					<p className="m-0 text-[11px] text-espresso-50">Weekly newsletter</p>
				</div>
			</div>
			<div className={`space-y-2 px-4 py-4 leading-relaxed text-espresso-75 ${text}`}>
				<p className="m-0">Dear Parents,</p>
				<p className="m-0">
					Picture day is{" "}
					<span className="bg-type-event/15 px-1 font-medium text-type-event">
						Thursday Oct 17
					</span>
					. Signed{" "}
					<span className="bg-type-form/15 px-1 font-medium text-type-form">
						permission slips due Oct 16
					</span>
					.
				</p>
				<p className="m-0">
					Field trip on{" "}
					<span className="bg-type-event/15 px-1 font-medium text-type-event">
						Oct 25
					</span>{" "}
					— please{" "}
					<span className="bg-type-task/15 px-1 font-medium text-type-task">
						pack a lunch
					</span>{" "}
					and send the{" "}
					<span className="bg-type-payment/15 px-1 font-medium text-type-payment">
						$12 museum fee
					</span>
					.
				</p>
				<p className="m-0">
					<span className="bg-type-deadline/15 px-1 font-medium text-type-deadline">
						Volunteer signup closes Friday
					</span>
					.
				</p>
				<div className="mt-2 flex items-center gap-1.5 rounded-md border border-oat bg-oat-light/60 px-2 py-1.5 text-[11px] text-espresso-50">
					<Paperclip className="h-3 w-3" />
					field-trip-flyer.jpg
				</div>
			</div>
		</div>
	);
}

function OneEmailExtractions({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const pad = scale === "lg" ? "px-4 py-3.5" : "px-3 py-2.5";
	const text = scale === "lg" ? "text-base" : "text-[13px]";
	return (
		<div className="space-y-2">
			{ONE_EMAIL_EXTRACTIONS.map((item, i) => (
				<div
					key={i}
					className={`flex items-center gap-2.5 rounded-xl border border-oat bg-surface shadow-sm ${pad}`}
				>
					<span
						className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${item.badgeClass}`}
					>
						{item.badge}
					</span>
					<span className={`flex-1 truncate font-medium text-espresso ${text}`}>
						{item.text}
					</span>
					{item.date && (
						<span className="inline-flex items-center gap-1 text-[11px] text-espresso-50">
							<Calendar className="h-3 w-3" />
							{item.date}
						</span>
					)}
				</div>
			))}
		</div>
	);
}

export function OneEmail_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-5 font-display text-[54px] font-medium leading-[1.0] tracking-tight text-espresso">
				One email.
				<br />
				<span className="text-sage">Six calendar items.</span>
			</h1>
			<div className="mt-6 grid flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1.05fr)] items-center gap-5">
				<EmailMock scale="md" />
				<div className="flex flex-col items-center gap-2">
					<div className="flex h-14 w-14 items-center justify-center rounded-full bg-sage shadow-lg">
						<Wand2 className="h-6 w-6 text-white" />
					</div>
					<div className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sage shadow-sm">
						Extract
					</div>
				</div>
				<OneEmailExtractions scale="md" />
			</div>
			<div className="mt-6 flex items-end justify-between gap-6">
				<p className="m-0 max-w-md text-[16px] leading-snug text-espresso-75">
					No templates. No rules. Just forward the email — Solenne reads every line, including the attached flyer.
				</p>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

export function OneEmail_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-base font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-12 font-display text-[100px] font-medium leading-[0.98] tracking-tight text-espresso">
				One email.
				<br />
				<span className="text-sage">
					Six calendar
					<br />
					items.
				</span>
			</h1>
			<div className="mt-12 flex flex-1 flex-col gap-6">
				<EmailMock scale="lg" />
				<div className="flex items-center justify-center gap-3">
					<div className="h-px flex-1 bg-sage/40" />
					<div className="flex h-16 w-16 items-center justify-center rounded-full bg-sage shadow-lg">
						<Wand2 className="h-7 w-7 text-white" />
					</div>
					<div className="rounded-full bg-cream px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sage shadow-sm">
						Extract
					</div>
					<div className="h-px flex-1 bg-sage/40" />
				</div>
				<OneEmailExtractions scale="lg" />
			</div>
			<div className="mt-12 flex items-end justify-between gap-6">
				<p className="m-0 max-w-md text-xl leading-snug text-espresso-75">
					No templates. No rules. Just forward the email — Solenne reads every line.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

export function OneEmail_Horizontal() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-10 py-8">
			<div className="flex items-center justify-between">
				<Wordmark size="sm" />
				<span className="text-xs font-medium text-espresso-50">solenne.life</span>
			</div>
			<div className="mt-2 flex items-end justify-between gap-6">
				<h1 className="m-0 font-display text-3xl font-medium leading-tight text-espresso">
					One email. <span className="text-sage">Six calendar items.</span>
				</h1>
				<CtaButton size="sm" />
			</div>
			<div className="mt-4 grid flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1.05fr)] items-center gap-3 overflow-hidden">
				<EmailMock scale="sm" />
				<div className="flex flex-col items-center gap-1">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage shadow-lg">
						<Wand2 className="h-4 w-4 text-white" />
					</div>
					<div className="rounded-full bg-cream px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sage shadow-sm">
						Extract
					</div>
				</div>
				<OneEmailExtractions scale="sm" />
			</div>
		</div>
	);
}
