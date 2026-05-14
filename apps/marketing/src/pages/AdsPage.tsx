import {
	ArrowRight,
	Bell,
	CalendarCheck,
	Calendar,
	CheckCircle2,
	FileText,
	Mail,
	Paperclip,
	Sparkles,
	Users,
	User,
	Wand2,
	Zap,
} from "lucide-react";
import type { ReactNode } from "react";

/**
 * Dev-only page for screenshotting Facebook ad creatives.
 * Not pre-rendered, not linked from anywhere. Visit /ads in dev.
 *
 * Each ad is rendered at exact FB-spec pixel dimensions inside a frame so a
 * screenshot of the frame contents is upload-ready.
 */

type AdMeta = {
	id: string;
	label: string;
	angle: string;
	width: number;
	height: number;
};

const ads: AdMeta[] = [
	{
		id: "picture-day",
		label: "Ad 1",
		angle: "Picture day was yesterday",
		width: 1080,
		height: 1350,
	},
	{
		id: "buried-paragraph",
		label: "Ad 2",
		angle: "Buried in paragraph 6",
		width: 1080,
		height: 1350,
	},
	{
		id: "imessage",
		label: "Ad 3",
		angle: "I thought you were handling it",
		width: 1080,
		height: 1350,
	},
	{
		id: "even-the-flyer",
		label: "Ad 4",
		angle: "Even the flyer",
		width: 1080,
		height: 1080,
	},
	{
		id: "inbox-to-calendar",
		label: "Ad 5",
		angle: "Inbox chaos → family clarity",
		width: 1080,
		height: 1350,
	},
	{
		id: "three-steps",
		label: "Ad 6",
		angle: "How it works in 3 steps",
		width: 1080,
		height: 1080,
	},
	{
		id: "one-email",
		label: "Ad 7",
		angle: "What we pull from one email",
		width: 1080,
		height: 1080,
	},
	{
		id: "feature-grid",
		label: "Ad 8",
		angle: "Feature grid",
		width: 1080,
		height: 1350,
	},
	{
		id: "masters-degree",
		label: "Ad 9",
		angle: "Viral · Master's degree",
		width: 1080,
		height: 1350,
	},
	{
		id: "1247-words",
		label: "Ad 10",
		angle: "Viral · 1,247 words",
		width: 1080,
		height: 1080,
	},
	{
		id: "statistically-spiritually",
		label: "Ad 11",
		angle: "Viral · Statistically / spiritually",
		width: 1080,
		height: 1350,
	},
	{
		id: "field-trip-day",
		label: "Ad 12",
		angle: "Viral · It was field trip day",
		width: 1080,
		height: 1080,
	},
];

function AdFrame({
	meta,
	children,
}: {
	meta: AdMeta;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col items-center gap-3">
			<div className="flex w-full max-w-[1080px] items-center justify-between text-sm text-espresso-50">
				<span className="font-mono font-medium text-espresso">
					{meta.label} · {meta.angle}
				</span>
				<span className="font-mono">
					{meta.width}×{meta.height}
				</span>
			</div>
			<div
				id={meta.id}
				data-ad-frame={meta.id}
				className="relative overflow-hidden bg-cream shadow-2xl ring-1 ring-oat"
				style={{ width: `${meta.width}px`, height: `${meta.height}px` }}
			>
				{children}
			</div>
		</div>
	);
}

function Wordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
	const textSize =
		size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-lg";
	const iconSize =
		size === "lg" ? "h-9 w-9" : size === "md" ? "h-7 w-7" : "h-5 w-5";
	return (
		<div className="inline-flex items-center gap-2.5">
			<img src="/brand-mark.svg" alt="" aria-hidden="true" className={iconSize} />
			<span
				className={`font-display font-medium tracking-tight text-espresso ${textSize}`}
			>
				Solenne
			</span>
		</div>
	);
}

function CtaButton({ label = "Try Solenne — free" }: { label?: string }) {
	return (
		<div className="inline-flex items-center gap-2 rounded-2xl bg-sage px-7 py-4 text-xl font-medium text-white shadow-md">
			{label}
			<ArrowRight className="h-5 w-5" strokeWidth={2.25} />
		</div>
	);
}

/* ============================================================
   AD 1 — "Picture day was yesterday." (1080×1350, typography-led)
   ============================================================ */
function PictureDayAd() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-16 pt-14">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>

			<div className="flex flex-1 flex-col justify-center">
				{/* Faded calendar context */}
				<div className="mb-10 inline-flex w-fit items-center gap-3 rounded-2xl border border-oat bg-surface px-5 py-3 shadow-sm">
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
							Buried on page 3 of the weekly newsletter
						</span>
					</div>
				</div>

				<h1 className="font-display text-[88px] font-medium leading-[0.98] tracking-tight text-espresso">
					Picture day
					<br />
					was yesterday.
				</h1>
				<p className="mt-6 font-display text-3xl italic leading-snug text-espresso-50">
					She wore the soccer practice shirt.
				</p>
			</div>

			<div className="flex items-end justify-between gap-8">
				<p className="max-w-md text-xl leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so the dates,
					forms, and fees never slip past you.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 2 — Buried-paragraph ad (1080×1350)
   ============================================================ */
function BuriedParagraphAd() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-16 pt-14">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">
					solenne.life
				</span>
			</div>

			<h1 className="mt-10 font-display text-[68px] font-medium leading-[1.02] tracking-tight text-espresso">
				The date you needed
				<br />
				was in <span className="text-sage">paragraph 6.</span>
			</h1>

			{/* Mock newsletter */}
			<div className="relative mt-10 rounded-2xl border border-oat bg-surface shadow-lg">
				<div className="flex items-center gap-3 border-b border-oat px-6 py-4">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat-light">
						<Mail className="h-4 w-4 text-espresso-50" />
					</div>
					<div className="flex-1">
						<p className="m-0 text-base font-medium text-espresso">
							Lincoln Elementary · Weekly Newsletter
						</p>
						<p className="m-0 text-sm text-espresso-50">
							office@lincolnelementary.edu · 1,247 words
						</p>
					</div>
				</div>
				<div className="space-y-2.5 px-6 py-5">
					{[
						"Dear Parents, what a wonderful week we've had together at Lincoln. Our students have been working hard on...",
						"The art committee would like to remind you that submissions for the fall mural project are now open and we'd love...",
						"As a follow-up to last Thursday's PTA meeting, please review the attached minutes for action items related to...",
						"Mr. Davies's 4th grade class has been studying the water cycle this month and would like to thank the parent volunteers who...",
						"A quick note about the cafeteria — there have been some changes to the lunch menu rotation, which you can find on the website...",
					].map((line, i) => (
						<div
							key={i}
							className="h-3 rounded-full bg-oat"
							style={{ width: `${94 - i * 1.5}%` }}
							title={line}
							aria-hidden="true"
						/>
					))}
					<div className="rounded-lg bg-type-form/10 px-3 py-3 ring-2 ring-type-form/40">
						<p className="m-0 text-base text-espresso">
							<span className="font-medium">Reminder:</span> Signed
							permission slips for the Oct 25 field trip are due by{" "}
							<span className="bg-type-form/25 px-1 font-medium text-type-form">
								Wednesday, Oct 16
							</span>
							. Please also send a $12 museum fee.
						</p>
					</div>
					{[
						"As always, thank you for your continued support of our school community and we look forward to seeing many of you at...",
						"Warm regards, Principal Anderson",
					].map((line, i) => (
						<div
							key={i}
							className="h-3 rounded-full bg-oat"
							style={{ width: `${88 - i * 5}%` }}
							title={line}
							aria-hidden="true"
						/>
					))}
				</div>
			</div>

			<div className="mt-10 flex items-end justify-between gap-8">
				<p className="max-w-md text-xl leading-snug text-espresso-75">
					We read every line — and pull the dates, forms, and fees onto
					your family calendar.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 3 — iMessage "I thought you were handling it" (1080×1350)
   ============================================================ */
function IMessageAd() {
	const bubbles: { who: "them" | "me"; text: string }[] = [
		{ who: "them", text: "did you sign Maya's permission slip??" },
		{ who: "me", text: "I thought YOU were doing it 😬" },
		{ who: "them", text: "field trip is TODAY" },
		{ who: "me", text: "..." },
	];
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-16 pt-14">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">
					For coparents
				</span>
			</div>

			<h1 className="mt-8 font-display text-[60px] font-medium leading-[1.02] tracking-tight text-espresso">
				Stop the
				<br />
				<span className="italic text-sage">
					“I thought you were handling it”
				</span>
				<br />
				texts.
			</h1>

			{/* iMessage mock */}
			<div className="mt-8 flex-1 rounded-[2.25rem] border border-oat bg-surface p-6 shadow-lg">
				<div className="mx-auto -mt-2 mb-3 h-1 w-12 rounded-full bg-stone/60" />
				<div className="flex flex-col items-center gap-1 pb-4">
					<div className="flex h-12 w-12 items-center justify-center rounded-full bg-oat text-base font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-sm font-medium text-espresso">Dad</p>
				</div>
				<div className="flex flex-col gap-2.5">
					{bubbles.map((b, i) => (
						<div
							key={i}
							className={`flex ${b.who === "me" ? "justify-end" : "justify-start"}`}
						>
							<div
								className={`max-w-[78%] rounded-3xl px-5 py-3 text-[22px] leading-snug ${
									b.who === "me"
										? "bg-[#2C82F9] text-white"
										: "bg-[#E9E9EB] text-espresso"
								}`}
							>
								{b.text}
							</div>
						</div>
					))}
				</div>
			</div>

			<div className="mt-8 flex items-end justify-between gap-8">
				<div className="flex flex-col gap-2">
					<div className="inline-flex items-center gap-2 rounded-full bg-sage-light px-3.5 py-1.5 text-sm font-medium text-sage-dark">
						<CheckCircle2 className="h-4 w-4" />
						One shared list. Both phones in sync.
					</div>
					<p className="max-w-md text-lg leading-snug text-espresso-75">
						Solenne assigns every form, fee, and pickup to the right parent.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 4 — "Even the flyer." (1080×1080 square)
   ============================================================ */
function EvenTheFlyerAd() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					PDFs · JPGs · screenshots
				</span>
			</div>

			<div className="mt-6 grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-8">
				{/* Flyer side */}
				<div className="rounded-2xl border border-oat bg-surface p-4 shadow-lg">
					<div className="mb-3 flex items-center gap-2 text-xs font-medium text-espresso-50">
						<Paperclip className="h-3.5 w-3.5" />
						field-trip-flyer.jpg
					</div>
					<div className="rounded-xl bg-gradient-to-br from-[#F2E6D3] to-[#E8D6B8] p-5">
						<p className="m-0 font-display text-2xl font-medium leading-tight text-[#5B3A1A]">
							🍂 Fall Field Trip
						</p>
						<p className="m-0 mt-1 text-sm italic text-[#7A5230]">
							Lincoln Elementary · 4th Grade
						</p>
						<div className="my-3 h-px bg-[#C9A877]/50" />
						<div className="space-y-1.5 text-[15px] text-[#3D2A14]">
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

				{/* Arrow */}
				<div className="flex flex-col items-center gap-2">
					<Sparkles className="h-7 w-7 text-sage" />
					<ArrowRight className="h-10 w-10 text-sage" strokeWidth={2.25} />
				</div>

				{/* Extracted side */}
				<div className="space-y-2">
					{[
						{
							badge: "Event",
							badgeClass: "bg-type-event/12 text-type-event",
							text: "Field trip",
							date: "Oct 25",
						},
						{
							badge: "Task",
							badgeClass: "bg-type-task/12 text-type-task",
							text: "Packed lunch",
							date: "Oct 25",
						},
						{
							badge: "Payment",
							badgeClass: "bg-type-payment/12 text-type-payment",
							text: "$12 museum fee",
							date: "Oct 25",
						},
						{
							badge: "Form",
							badgeClass: "bg-type-form/12 text-type-form",
							text: "Permission form",
							date: "Oct 16",
						},
					].map((item, i) => (
						<div
							key={i}
							className="flex items-center gap-2.5 rounded-xl border border-oat bg-surface px-3.5 py-3 shadow-sm"
						>
							<span
								className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${item.badgeClass}`}
							>
								{item.badge}
							</span>
							<span className="flex-1 text-[15px] font-medium text-espresso">
								{item.text}
							</span>
							<span className="inline-flex items-center gap-1 text-xs text-espresso-50">
								<Calendar className="h-3 w-3" />
								{item.date}
							</span>
						</div>
					))}
				</div>
			</div>

			<div className="mt-8 flex items-end justify-between gap-8">
				<div>
					<h1 className="m-0 font-display text-[72px] font-medium leading-[0.95] tracking-tight text-espresso">
						Even the
						<br />
						<span className="italic text-sage">flyer.</span>
					</h1>
					<p className="m-0 mt-3 max-w-md text-lg leading-snug text-espresso-75">
						We read PDFs, screenshots, and image attachments — not just
						the email body.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 5 — Inbox chaos → family clarity (1080×1350)
   ============================================================ */
function InboxToCalendarAd() {
	const messyInbox = [
		{
			from: "Lincoln Elementary",
			subject: "Weekly newsletter · field trip + picture day",
			unread: true,
		},
		{
			from: "Coach Daniels",
			subject: "Saturday game moved to 9am · bring water",
			unread: true,
		},
		{
			from: "Dr. Patel's office",
			subject: "Reminder: Maya's annual checkup Friday 3pm",
			unread: true,
		},
		{
			from: "PTA",
			subject: "Volunteer signup closing Friday — last chance",
			unread: true,
		},
		{
			from: "Brownies Troop 412",
			subject: "Permission form + $5 supplies for Tuesday",
			unread: true,
		},
		{
			from: "Lincoln Elementary",
			subject: "Picture day outfits — see attached flyer.pdf",
			unread: true,
		},
		{
			from: "Music Together",
			subject: "Fall recital schedule + parking",
			unread: false,
		},
	];

	const days = ["M", "T", "W", "T", "F", "S", "S"];
	const events: Record<number, { color: string; label: string }> = {
		16: { color: "bg-type-form", label: "Form" },
		17: { color: "bg-type-event", label: "Pic" },
		18: { color: "bg-type-event", label: "Game" },
		19: { color: "bg-type-payment", label: "$" },
		25: { color: "bg-type-event", label: "Trip" },
	};

	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-14 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">
					solenne.life
				</span>
			</div>

			<h1 className="mt-8 font-display text-[72px] font-medium leading-[0.98] tracking-tight text-espresso">
				From inbox chaos
				<br />
				to <span className="text-sage">family clarity.</span>
			</h1>

			<div className="mt-8 grid flex-1 grid-cols-2 gap-5">
				{/* Inbox */}
				<div className="flex flex-col rounded-2xl border border-oat bg-surface shadow-lg">
					<div className="flex items-center justify-between border-b border-oat px-4 py-3">
						<span className="text-xs font-medium uppercase tracking-wider text-espresso-50">
							Inbox
						</span>
						<span className="rounded-full bg-type-deadline/15 px-2 py-0.5 text-[11px] font-semibold text-type-deadline">
							27 unread
						</span>
					</div>
					<div className="flex-1 divide-y divide-oat/70 overflow-hidden">
						{messyInbox.map((m, i) => (
							<div
								key={i}
								className={`flex items-start gap-2 px-4 py-2.5 ${m.unread ? "bg-oat-light/30" : ""}`}
							>
								{m.unread && (
									<span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-type-deadline" />
								)}
								<div className={`flex-1 ${m.unread ? "" : "pl-3.5"}`}>
									<p
										className={`m-0 text-[12px] ${m.unread ? "font-semibold text-espresso" : "text-espresso-50"}`}
									>
										{m.from}
									</p>
									<p className="m-0 truncate text-[11px] text-espresso-50">
										{m.subject}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>

				{/* Calendar */}
				<div className="flex flex-col rounded-2xl border border-sage/30 bg-surface shadow-lg ring-2 ring-sage/20">
					<div className="flex items-center justify-between border-b border-oat px-4 py-3">
						<span className="text-xs font-medium uppercase tracking-wider text-sage-dark">
							Family · October
						</span>
						<CheckCircle2 className="h-4 w-4 text-sage" />
					</div>
					<div className="flex-1 px-3 pb-3 pt-3">
						<div className="grid grid-cols-7 gap-1">
							{days.map((d, i) => (
								<span
									key={i}
									className="py-1 text-center text-[10px] font-medium text-espresso-50"
								>
									{d}
								</span>
							))}
							{Array.from({ length: 31 }, (_, i) => {
								const day = i + 1;
								const ev = events[day];
								return (
									<div
										key={day}
										className="flex aspect-square flex-col items-center justify-center rounded-md"
									>
										<span
											className={`text-[11px] ${ev ? "font-semibold text-espresso" : "text-espresso-50"}`}
										>
											{day}
										</span>
										{ev && (
											<span
												className={`mt-0.5 inline-block rounded-sm px-1 py-px text-[8px] font-semibold leading-tight text-white ${ev.color}`}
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
						{[
							{
								badge: "Form",
								badgeClass: "bg-type-form/12 text-type-form",
								text: "Permission slip",
								date: "Oct 16",
							},
							{
								badge: "Event",
								badgeClass: "bg-type-event/12 text-type-event",
								text: "Picture day",
								date: "Oct 17",
							},
							{
								badge: "Pay",
								badgeClass: "bg-type-payment/12 text-type-payment",
								text: "$12 museum fee",
								date: "Oct 19",
							},
						].map((row, i) => (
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
								<span className="text-[10px] text-espresso-50">
									{row.date}
								</span>
							</div>
						))}
					</div>
				</div>
			</div>

			<div className="mt-8 flex items-end justify-between gap-8">
				<div className="flex items-center gap-3">
					<div className="flex -space-x-2">
						{[
							"bg-sage-light text-sage-dark",
							"bg-type-event/15 text-type-event",
							"bg-oat text-espresso-75",
						].map((cls, i) => (
							<div
								key={i}
								className={`flex h-9 w-9 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
							>
								<User className="h-4 w-4" />
							</div>
						))}
					</div>
					<p className="m-0 max-w-xs text-lg leading-snug text-espresso-75">
						One shared calendar for the whole family.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 6 — "How it works in 3 steps" (1080×1080)
   Clean numbered infographic. Cold-traffic friendly.
   ============================================================ */
function ThreeStepsAd() {
	const steps = [
		{
			n: "01",
			icon: Mail,
			title: "Forward the email",
			body: "Send any school email — PDFs and flyers included — to your private Solenne address.",
			accent: "bg-type-form/12 text-type-form",
		},
		{
			n: "02",
			icon: Sparkles,
			title: "AI pulls every detail",
			body: "Dates, deadlines, fees, forms, and to-dos — extracted in seconds.",
			accent: "bg-sage-light text-sage-dark",
		},
		{
			n: "03",
			icon: CalendarCheck,
			title: "Lands on your family calendar",
			body: "Review, confirm, and share with your partner or coparent.",
			accent: "bg-type-event/12 text-type-event",
		},
	];

	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>

			<div className="mt-6">
				<p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-sage">
					How Solenne works
				</p>
				<h1 className="m-0 mt-2 font-display text-[60px] font-medium leading-[1.0] tracking-tight text-espresso">
					School emails →
					<br />
					<span className="text-sage">your family calendar.</span>
				</h1>
			</div>

			<div className="mt-7 grid flex-1 grid-cols-3 gap-4">
				{steps.map((step, i) => (
					<div
						key={step.n}
						className="relative flex flex-col rounded-2xl border border-oat bg-surface p-5 shadow-md"
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-sm font-bold text-sage">
								{step.n}
							</span>
							<div
								className={`flex h-10 w-10 items-center justify-center rounded-xl ${step.accent}`}
							>
								<step.icon className="h-5 w-5" />
							</div>
						</div>
						<h3 className="m-0 mt-4 font-display text-[22px] font-medium leading-tight text-espresso">
							{step.title}
						</h3>
						<p className="m-0 mt-2 text-[14px] leading-snug text-espresso-50">
							{step.body}
						</p>
						{i < steps.length - 1 && (
							<div className="absolute -right-3.5 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center sm:flex">
								<div className="rounded-full bg-cream p-1">
									<ArrowRight className="h-5 w-5 text-sage" strokeWidth={2.25} />
								</div>
							</div>
						)}
					</div>
				))}
			</div>

			<div className="mt-7 flex items-center justify-between gap-6">
				<div className="flex items-center gap-3">
					<div className="flex items-center gap-1.5 rounded-full bg-sage-light px-3 py-1.5 text-xs font-medium text-sage-dark">
						<Zap className="h-3.5 w-3.5" />
						2-minute setup
					</div>
					<div className="flex items-center gap-1.5 rounded-full bg-oat-light px-3 py-1.5 text-xs font-medium text-espresso-75">
						<CheckCircle2 className="h-3.5 w-3.5" />
						No credit card
					</div>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 7 — "What Solenne pulls from one email" (1080×1080)
   Single email → 6 extracted items radiating out.
   ============================================================ */
function OneEmailAd() {
	const extractions: {
		badge: string;
		badgeClass: string;
		text: string;
		date?: string;
	}[] = [
		{
			badge: "Event",
			badgeClass: "bg-type-event/12 text-type-event",
			text: "Picture Day",
			date: "Oct 17",
		},
		{
			badge: "Form",
			badgeClass: "bg-type-form/12 text-type-form",
			text: "Permission slip",
			date: "Oct 16",
		},
		{
			badge: "Event",
			badgeClass: "bg-type-event/12 text-type-event",
			text: "Field trip · museum",
			date: "Oct 25",
		},
		{
			badge: "Task",
			badgeClass: "bg-type-task/12 text-type-task",
			text: "Pack lunch",
			date: "Oct 25",
		},
		{
			badge: "Payment",
			badgeClass: "bg-type-payment/12 text-type-payment",
			text: "$12 museum fee",
		},
		{
			badge: "Deadline",
			badgeClass: "bg-type-deadline/12 text-type-deadline",
			text: "Volunteer signup",
			date: "Friday",
		},
	];

	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">
					solenne.life
				</span>
			</div>

			<h1 className="mt-5 font-display text-[54px] font-medium leading-[1.0] tracking-tight text-espresso">
				One email.
				<br />
				<span className="text-sage">Six calendar items.</span>
			</h1>

			<div className="mt-6 grid flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1.05fr)] items-center gap-5">
				{/* Email */}
				<div className="rounded-2xl border border-oat bg-surface shadow-lg">
					<div className="flex items-center gap-2.5 border-b border-oat px-4 py-3">
						<Mail className="h-4 w-4 text-espresso-50" />
						<div className="flex-1 min-w-0">
							<p className="m-0 text-[13px] font-medium text-espresso truncate">
								Lincoln Elementary
							</p>
							<p className="m-0 text-[11px] text-espresso-50">
								Weekly newsletter
							</p>
						</div>
					</div>
					<div className="space-y-2 px-4 py-4 text-[12px] leading-relaxed text-espresso-75">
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

				{/* Magic arrow */}
				<div className="flex flex-col items-center gap-2">
					<div className="flex h-14 w-14 items-center justify-center rounded-full bg-sage shadow-lg">
						<Wand2 className="h-6 w-6 text-white" />
					</div>
					<div className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sage shadow-sm">
						Extract
					</div>
				</div>

				{/* Extracted items */}
				<div className="space-y-2">
					{extractions.map((item, i) => (
						<div
							key={i}
							className="flex items-center gap-2.5 rounded-xl border border-oat bg-surface px-3 py-2.5 shadow-sm"
						>
							<span
								className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${item.badgeClass}`}
							>
								{item.badge}
							</span>
							<span className="flex-1 truncate text-[13px] font-medium text-espresso">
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
			</div>

			<div className="mt-6 flex items-end justify-between gap-6">
				<p className="m-0 max-w-md text-[17px] leading-snug text-espresso-75">
					No templates. No rules. Just forward the email and Solenne reads
					every line — including the attached flyer.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 8 — Feature grid (1080×1350)
   2×2 grid of differentiators with icons.
   ============================================================ */
function FeatureGridAd() {
	const features = [
		{
			icon: FileText,
			title: "Reads PDFs & flyers",
			body: "We pull dates and fees from attached PDFs, JPGs, and screenshots — not just the email body.",
			tone: "bg-type-form/12 text-type-form",
		},
		{
			icon: Users,
			title: "Built for two phones",
			body: "Assign every form, fee, and pickup to Mom, Dad, or both. One shared list, real-time sync.",
			tone: "bg-sage-light text-sage-dark",
		},
		{
			icon: Bell,
			title: "Reminders before it's late",
			body: "A nudge the night before the permission slip is due. The morning of picture day.",
			tone: "bg-type-payment/12 text-type-payment",
		},
		{
			icon: Zap,
			title: "Zero setup",
			body: "No rules. No templates. No training. Forward an email and it just works.",
			tone: "bg-type-event/12 text-type-event",
		},
	];

	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-14 pt-14">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>

			<div className="mt-10">
				<p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-sage">
					Built for parents who are over it
				</p>
				<h1 className="m-0 mt-3 font-display text-[64px] font-medium leading-[1.0] tracking-tight text-espresso">
					Everything school emails
					<br />
					hide from you —
					<br />
					<span className="text-sage">in one shared place.</span>
				</h1>
			</div>

			<div className="mt-10 grid flex-1 grid-cols-2 gap-5">
				{features.map((f, i) => (
					<div
						key={i}
						className="flex flex-col rounded-2xl border border-oat bg-surface p-6 shadow-md"
					>
						<div
							className={`flex h-14 w-14 items-center justify-center rounded-2xl ${f.tone}`}
						>
							<f.icon className="h-6 w-6" strokeWidth={2} />
						</div>
						<h3 className="m-0 mt-5 font-display text-[26px] font-medium leading-tight text-espresso">
							{f.title}
						</h3>
						<p className="m-0 mt-2 text-[15px] leading-snug text-espresso-50">
							{f.body}
						</p>
					</div>
				))}
			</div>

			<div className="mt-10 flex items-end justify-between gap-8">
				<div className="flex flex-col gap-2">
					<div className="flex items-center gap-2">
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
						<span className="text-sm font-medium text-espresso-75">
							For the whole family
						</span>
					</div>
					<p className="m-0 max-w-md text-base text-espresso-50">
						Invite your partner, coparent, caregiver, or older kids.
					</p>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

/* ============================================================
   AD 9 — "Master's degree" (1080×1350)
   Pure confessional one-liner. No product. No CTA.
   ============================================================ */
function MastersDegreeAd() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-16 pt-20">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[78px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					I have a master's degree.
				</p>
				<p className="m-0 mt-10 font-display text-[58px] font-light italic leading-[1.1] tracking-tight text-espresso-50">
					I do not know what
					<br />
					is in my child's
					<br />
					backpack.
				</p>
			</div>

			<div className="flex items-center justify-between border-t border-oat pt-6">
				<p className="m-0 font-display text-sm italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 10 — "1,247 words / 6 of them" (1080×1080)
   Observational. Makes you nod.
   ============================================================ */
function Words1247Ad() {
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

			<div className="flex items-center justify-between border-t border-oat pt-6">
				<p className="m-0 text-sm text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 11 — "Statistically / Spiritually" (1080×1350)
   Deadpan, very Twitter-coded.
   ============================================================ */
function StatisticallySpirituallyAd() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-16 pt-20">
			<div className="flex-1 flex flex-col justify-center gap-12">
				<div>
					<p className="m-0 font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-3 font-display text-[58px] font-medium leading-[1.05] tracking-tight text-espresso">
						I have signed every
						<br />
						permission slip this year.
					</p>
				</div>

				<div>
					<p className="m-0 font-mono text-[13px] font-semibold uppercase tracking-[0.22em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-3 font-display text-[58px] font-medium italic leading-[1.05] tracking-tight text-espresso-50">
						I have signed
						<br />
						zero.
					</p>
				</div>
			</div>

			<div className="flex items-center justify-between border-t border-oat pt-6">
				<p className="m-0 text-sm text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 12 — "It was field trip day." (1080×1080)
   Time-of-day specificity. Visceral micro-moment.
   ============================================================ */
function FieldTripDayAd() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-14 pt-16">
			{/* Time stamp */}
			<div className="flex items-center gap-2 text-espresso-50">
				<span className="h-2 w-2 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-sm tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>

			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[62px] font-medium leading-[1.05] tracking-tight text-espresso-50">
					My kid asked
					<br />
					if it was field trip day
					<br />
					this morning.
				</p>
				<p className="m-0 mt-10 font-display text-[62px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					It <span className="text-sage">was</span> field trip day
					<br />
					this morning.
				</p>
			</div>

			<div className="flex items-center justify-between border-t border-oat pt-5">
				<p className="m-0 font-display text-sm italic text-espresso-50">
					Never again.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

const adRenderers: Record<string, () => ReactNode> = {
	"picture-day": PictureDayAd,
	"buried-paragraph": BuriedParagraphAd,
	imessage: IMessageAd,
	"even-the-flyer": EvenTheFlyerAd,
	"inbox-to-calendar": InboxToCalendarAd,
	"three-steps": ThreeStepsAd,
	"one-email": OneEmailAd,
	"feature-grid": FeatureGridAd,
	"masters-degree": MastersDegreeAd,
	"1247-words": Words1247Ad,
	"statistically-spiritually": StatisticallySpirituallyAd,
	"field-trip-day": FieldTripDayAd,
};

export function AdsPage() {
	return (
		<div className="min-h-screen bg-[#F0EDE7] py-16">
			<div className="mx-auto max-w-[1200px] px-6">
				<header className="mb-12">
					<p className="text-xs font-medium uppercase tracking-wider text-espresso-50">
						Dev only · not linked from the site
					</p>
					<h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-espresso">
						Facebook ad creatives
					</h1>
					<p className="mt-2 max-w-2xl text-base text-espresso-50">
						Each ad rendered at exact spec dimensions. Use browser devtools
						“Capture node screenshot” on the framed element for an
						upload-ready PNG, or zoom out and screenshot manually.
					</p>
					<nav className="mt-6 flex flex-wrap gap-2">
						{ads.map((ad) => (
							<a
								key={ad.id}
								href={`#${ad.id}`}
								className="rounded-full border border-oat bg-cream px-3 py-1.5 text-xs font-medium text-espresso-75 no-underline hover:bg-sage-light hover:text-sage-dark"
							>
								{ad.label} · {ad.angle}
							</a>
						))}
					</nav>
				</header>

				<div className="space-y-20">
					{ads.map((ad) => {
						const Renderer = adRenderers[ad.id];
						return (
							<AdFrame key={ad.id} meta={ad}>
								{Renderer ? <Renderer /> : null}
							</AdFrame>
						);
					})}
				</div>

				<footer className="mt-20 text-center text-xs text-espresso-50">
					End of creatives.
				</footer>
			</div>
		</div>
	);
}
