import { ArrowRight, CheckCircle2, User } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

const MESSY_INBOX = [
	{ from: "Lincoln Elementary", subject: "Weekly newsletter · field trip + picture day", unread: true },
	{ from: "Coach Daniels", subject: "Saturday game moved to 9am · bring water", unread: true },
	{ from: "Dr. Patel's office", subject: "Reminder: Maya's annual checkup Friday 3pm", unread: true },
	{ from: "PTA", subject: "Volunteer signup closing Friday — last chance", unread: true },
	{ from: "Brownies Troop 412", subject: "Permission form + $5 supplies for Tuesday", unread: true },
	{ from: "Lincoln Elementary", subject: "Picture day outfits — see attached flyer.pdf", unread: true },
	{ from: "Music Together", subject: "Fall recital schedule + parking", unread: false },
];

const CAL_DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const CAL_EVENTS: Record<number, { color: string; label: string }> = {
	16: { color: "bg-type-form", label: "Form" },
	17: { color: "bg-type-event", label: "Pic" },
	18: { color: "bg-type-event", label: "Game" },
	19: { color: "bg-type-payment", label: "$" },
	25: { color: "bg-type-event", label: "Trip" },
};

function InboxMock({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const text = scale === "lg" ? "text-base" : scale === "md" ? "text-[13px]" : "text-[12px]";
	const sub = scale === "lg" ? "text-sm" : scale === "md" ? "text-[12px]" : "text-[11px]";
	return (
		<div className="flex h-full flex-col rounded-2xl border border-oat bg-surface shadow-lg">
			<div className="flex items-center justify-between border-b border-oat px-4 py-3">
				<span className="text-xs font-medium uppercase tracking-wider text-espresso-50">
					Inbox
				</span>
				<span className="rounded-full bg-type-deadline/15 px-2 py-0.5 text-[11px] font-semibold text-type-deadline">
					27 unread
				</span>
			</div>
			<div className="flex-1 divide-y divide-oat/70 overflow-hidden">
				{MESSY_INBOX.map((m, i) => (
					<div
						key={i}
						className={`flex items-start gap-2 px-4 py-2.5 ${m.unread ? "bg-oat-light/30" : ""}`}
					>
						{m.unread && (
							<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-type-deadline" />
						)}
						<div className={`flex-1 min-w-0 ${m.unread ? "" : "pl-3.5"}`}>
							<p
								className={`m-0 ${text} ${m.unread ? "font-semibold text-espresso" : "text-espresso-50"}`}
							>
								{m.from}
							</p>
							<p className={`m-0 truncate text-espresso-50 ${sub}`}>{m.subject}</p>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

function CalendarMock({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const dayText = scale === "lg" ? "text-sm" : "text-[10px]";
	const numText = scale === "lg" ? "text-base" : "text-[11px]";
	const evText = scale === "lg" ? "text-[10px]" : "text-[8px]";
	const rows = [
		{ badge: "Form", badgeClass: "bg-type-form/12 text-type-form", text: "Permission slip", date: "Oct 16" },
		{ badge: "Event", badgeClass: "bg-type-event/12 text-type-event", text: "Picture day", date: "Oct 17" },
		{ badge: "Pay", badgeClass: "bg-type-payment/12 text-type-payment", text: "$12 museum fee", date: "Oct 19" },
	];
	return (
		<div className="flex h-full flex-col rounded-2xl border border-sage/30 bg-surface shadow-lg ring-2 ring-sage/20">
			<div className="flex items-center justify-between border-b border-oat px-4 py-3">
				<span className="text-xs font-medium uppercase tracking-wider text-sage-dark">
					Family · October
				</span>
				<CheckCircle2 className="h-4 w-4 text-sage" />
			</div>
			<div className="flex-1 px-3 pb-3 pt-3">
				<div className="grid grid-cols-7 gap-1">
					{CAL_DAYS.map((d, i) => (
						<span
							key={i}
							className={`py-1 text-center font-medium text-espresso-50 ${dayText}`}
						>
							{d}
						</span>
					))}
					{Array.from({ length: 31 }, (_, i) => {
						const day = i + 1;
						const ev = CAL_EVENTS[day];
						return (
							<div
								key={day}
								className="flex aspect-square flex-col items-center justify-center rounded-md"
							>
								<span
									className={`${numText} ${ev ? "font-semibold text-espresso" : "text-espresso-50"}`}
								>
									{day}
								</span>
								{ev && (
									<span
										className={`mt-0.5 inline-block rounded-sm px-1 py-px font-semibold leading-tight text-white ${ev.color} ${evText}`}
									>
										{ev.label}
									</span>
								)}
							</div>
						);
					})}
				</div>
			</div>
			<div className="space-y-1.5 border-t border-oat px-3 py-3">
				{rows.map((row, i) => (
					<div
						key={i}
						className="flex items-center gap-1.5 rounded-md border border-oat px-2 py-1.5"
					>
						<span
							className={`inline-flex rounded-full px-1.5 py-0.5 text-[9px] font-medium ${row.badgeClass}`}
						>
							{row.badge}
						</span>
						<span className="flex-1 truncate text-[11px] font-medium text-espresso">
							{row.text}
						</span>
						<span className="text-[10px] text-espresso-50">{row.date}</span>
					</div>
				))}
			</div>
		</div>
	);
}

export function InboxToCalendar_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-5 font-display text-[52px] font-medium leading-[0.98] tracking-tight text-espresso">
				From inbox chaos
				<br />
				to <span className="text-sage">family clarity.</span>
			</h1>
			<div className="mt-6 grid flex-1 grid-cols-2 gap-4">
				<InboxMock scale="sm" />
				<CalendarMock scale="sm" />
			</div>
			<div className="mt-5 flex items-end justify-between gap-6">
				<div className="flex items-center gap-3">
					<div className="flex -space-x-2">
						{[
							"bg-sage-light text-sage-dark",
							"bg-type-event/15 text-type-event",
							"bg-oat text-espresso-75",
						].map((cls, i) => (
							<div
								key={i}
								className={`flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
							>
								<User className="h-3.5 w-3.5" />
							</div>
						))}
					</div>
					<p className="m-0 max-w-[200px] text-sm leading-snug text-espresso-75">
						One shared calendar for the whole family.
					</p>
				</div>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

export function InboxToCalendar_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-base font-medium text-espresso-50">solenne.life</span>
			</div>
			<h1 className="mt-8 font-display text-[68px] font-medium leading-[1.02] tracking-tight text-espresso">
				From inbox chaos
				<br />
				to <span className="text-sage">family clarity.</span>
			</h1>
			<div className="mt-8 flex flex-1 flex-col gap-5 overflow-hidden">
				<div className="min-h-0 flex-1 overflow-hidden">
					<InboxMock scale="md" />
				</div>
				<div className="flex items-center justify-center">
					<ArrowRight className="h-9 w-9 rotate-90 text-sage" strokeWidth={2.25} />
				</div>
				<div className="min-h-0 flex-1 overflow-hidden">
					<CalendarMock scale="md" />
				</div>
			</div>
			<div className="mt-8 flex items-end justify-between gap-6">
				<div className="flex items-center gap-3">
					<div className="flex -space-x-2">
						{[
							"bg-sage-light text-sage-dark",
							"bg-type-event/15 text-type-event",
							"bg-oat text-espresso-75",
						].map((cls, i) => (
							<div
								key={i}
								className={`flex h-10 w-10 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
							>
								<User className="h-5 w-5" />
							</div>
						))}
					</div>
					<p className="m-0 max-w-xs text-xl leading-snug text-espresso-75">
						One shared calendar for the whole family.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

export function InboxToCalendar_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[360px] flex-col justify-between pr-6">
				<Wordmark size="sm" />
				<h1 className="font-display text-[40px] font-medium leading-[0.98] tracking-tight text-espresso">
					From inbox chaos
					<br />
					to <span className="text-sage">family clarity.</span>
				</h1>
				<div className="flex items-end justify-between gap-2">
					<p className="text-xs leading-snug text-espresso-75">
						One shared calendar.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex flex-1 items-stretch gap-3">
				<div className="flex-1">
					<InboxMock scale="sm" />
				</div>
				<div className="flex flex-col items-center justify-center">
					<ArrowRight className="h-8 w-8 text-sage" strokeWidth={2.25} />
				</div>
				<div className="flex-1">
					<CalendarMock scale="sm" />
				</div>
			</div>
		</div>
	);
}
