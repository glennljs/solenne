/**
 * Dev-only page that plans the App Store screenshot set for the Solenne mobile app.
 * Not pre-rendered, not linked from anywhere. Visit /screenshots in dev.
 *
 * This is a LAYOUT PLAN, not upload-ready artwork: each frame shows the caption copy
 * and a schematic of which real app screen to capture, plus the spec for the actual
 * screenshot (source route, what must be on screen, caption variants). App Store
 * listing metadata (name, subtitle, keywords, description) lives at the bottom.
 */

import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

// App Store screenshot canvas: 6.9" iPhone is 1290 × 2796 (ratio ≈ 0.4613).
const BASE_W = 264;
const BASE_H = 572;

type ScreenKind =
	| "calendar"
	| "email"
	| "ask"
	| "inbox"
	| "agenda"
	| "household"
	| "notification"
	| "forwarding";

type Shot = {
	id: string;
	order: number;
	/** Small label above the headline. Optional. */
	eyebrow?: string;
	/** Caption headline. Use \n for line breaks; wrap a phrase in *stars* to sage-accent it. */
	headline: string;
	/** Caption sub-line. */
	sub: string;
	/** Alternate caption headlines to A/B. */
	captionVariants: string[];
	/** What the device shows. */
	screen: ScreenKind;
	/** Spec for whoever captures the real screenshot. */
	captureFrom: string;
	mustShow: string[];
};

const SHOTS: Shot[] = [
	{
		id: "hero",
		order: 1,
		headline: "The school email\n*read itself.*",
		sub: "Forward it once. Solenne pulls every date onto your family calendar.",
		captionVariants: [
			"School emails, finally caught.",
			"Your family calendar, written for you.",
			"Stop reading school emails. Start forwarding them.",
		],
		screen: "calendar",
		captureFrom: "Calendar tab — month view",
		mustShow: [
			"A month with several color-coded events (Form, Event, Pay, Trip)",
			"Household name in the header (e.g. “Family · October”)",
			"Agenda strip below the grid with 2–3 real-looking items",
		],
	},
	{
		id: "extract",
		order: 2,
		eyebrow: "Reads the whole thing",
		headline: "Even the flyer\n*gets read.*",
		sub: "PDFs, screenshots, and JPG flyers — not just the email body.",
		captionVariants: [
			"We read the attachment your calendar can't.",
			"The date was in paragraph 6. We found it.",
			"PDFs, flyers, screenshots — all read.",
		],
		screen: "email",
		captureFrom: "Emails tab → email detail",
		mustShow: [
			"A real-looking school newsletter with an attached flyer.pdf",
			"Extracted chips overlaid: Picture day · Permission slip · $12 fee",
			"A visible “Added to calendar” / confirm state",
		],
	},
	{
		id: "ask",
		order: 3,
		eyebrow: "Meet Ask Sol",
		headline: "“Move dentist\nto Friday.” *Done.*",
		sub: "Ask anything, change anything — Sol shows you every change before it's saved.",
		captionVariants: [
			"Your calendar, on speaking terms.",
			"What's due this week? Just ask.",
			"Tell Sol. Confirm. Done.",
		],
		screen: "ask",
		captureFrom: "Ask tab — conversation with a pending proposal",
		mustShow: [
			"A sent command (“Move dentist to Friday”) in the thread",
			"A proposal card with a before → after diff and Confirm / Edit / Reject",
			"Composer with the “Ask or tell Solenne anything…” placeholder",
		],
	},
	{
		id: "inbox",
		order: 4,
		eyebrow: "One feed for everything",
		headline: "From 27 unread\nto *one clear week.*",
		sub: "Newsletters, coaches, the dentist — surfaced in one place.",
		captionVariants: [
			"One inbox for the whole family.",
			"Inbox chaos → family clarity.",
			"Everything school, in one feed.",
		],
		screen: "inbox",
		captureFrom: "Inbox tab",
		mustShow: [
			"Section headers: Overdue, Upcoming, Upcoming events",
			"4–6 item rows with type badges and relative dates",
			"At least one row assigned to a coparent (avatar/initials)",
		],
	},
	{
		id: "details",
		order: 5,
		eyebrow: "Nothing slips past",
		headline: "Dates, fees, and forms —\n*all surfaced.*",
		sub: "Every deadline lifted out, tagged, and ready to act on.",
		captionVariants: [
			"Picture day. Permission slip. $12 fee. Caught.",
			"Six things in one email. We catch all six.",
			"Deadlines, surfaced before they're late.",
		],
		screen: "agenda",
		captureFrom: "Calendar tab → day/agenda view",
		mustShow: [
			"A single busy day expanded with typed items",
			"Distinct badges: Event, Form, Pay, Bring, Pickup",
			"Quick-action affordance (mark done / assign)",
		],
	},
	{
		id: "coparent",
		order: 6,
		eyebrow: "Built for two phones",
		headline: "Both parents.\n*One shared list.*",
		sub: "Assign who signs, who pays, who picks up — synced in real time.",
		captionVariants: [
			"End the “I thought you had it” texts.",
			"Coparent without the chaos.",
			"Everyone sees the same calendar.",
		],
		screen: "household",
		captureFrom: "Settings → Household",
		mustShow: [
			"2–3 household members with avatars",
			"Items assigned to specific people (Mom / Dad / Both)",
			"An invite affordance so it reads as multi-person",
		],
	},
	{
		id: "reminders",
		order: 7,
		eyebrow: "Before it's late",
		headline: "Reminded the night before —\n*not at 7:43am.*",
		sub: "Gentle nudges before forms, fees, and field trips are due.",
		captionVariants: [
			"No more morning ambush.",
			"Know before your kid does.",
			"On time. For once.",
		],
		screen: "notification",
		captureFrom: "Lock screen / banner mock over calendar",
		mustShow: [
			"A Solenne push notification card (icon + title + body)",
			"Body references a concrete item (“Tomorrow: picture day”)",
			"Calendar faintly visible behind for context",
		],
	},
	{
		id: "setup",
		order: 8,
		eyebrow: "Two-minute setup",
		headline: "Setup is one step:\n*forward an email.*",
		sub: "No rules, no portals. Just one address.",
		captionVariants: [
			"Two-minute setup. No charge today.",
			"Forward one email. Get a family calendar.",
			"Onboarding shorter than the newsletter.",
		],
		screen: "forwarding",
		captureFrom: "Onboarding → forwarding setup",
		mustShow: [
			"The personal forwarding address (your-family@solenne.app) with a Copy button",
			"A short “forward any school email here” instruction",
			"Clean, single-action layout — no clutter",
		],
	},
];

type MetaField = {
	label: string;
	limit?: string;
	value: string;
	multiline?: boolean;
};

const METADATA: MetaField[] = [
	{ label: "App name", limit: "≤30 chars · 24 used", value: "Solenne: Family Calendar" },
	{ label: "Subtitle", limit: "≤30 chars · 27 used", value: "School emails, read for you" },
	{
		label: "Promotional text",
		limit: "≤170 chars · not indexed, editable anytime",
		value:
			"Forward one school email and Solenne reads it — flyers and PDFs included — then puts every date, fee, and form on a calendar your whole family shares.",
	},
	{
		label: "Keywords",
		limit: "≤100 chars · 98 used · no spaces, no repeats of name/subtitle words",
		value:
			"organizer,planner,parents,kids,coparenting,shared,schedule,reminders,household,PTA,deadlines,forms",
	},
	{
		label: "Description",
		multiline: true,
		value: `Solenne reads the school emails you don't have time to.

Forward any school email to your private Solenne address — newsletters, coach updates, the dentist, the PTA — and Solenne pulls out every date, deadline, fee, and form. Even the part buried in paragraph 6. Even the flyer attached as a PDF.

It all lands on one calendar your whole family shares.

• Reads attachments, not just email bodies — PDFs, JPG flyers, even screenshots
• Turns a wall of text into clean, tagged items: events, forms, fees, pickups
• Built for two phones — assign who signs, who pays, who picks up, synced live
• Reminds you the night before, not at 7:43am
• Two-minute setup: forward one email. No rules, no portals.

Picture day, permission slips, field trips, that $12 museum fee — caught before they turn into "yesterday."

Start with a 14-day free trial, then $9.99/month unless you cancel before renewal.`,
	},
];

/* ----------------------------- copy helpers ----------------------------- */

function useCopier() {
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const copy = (id: string, text: string) => {
		void navigator.clipboard.writeText(text);
		setCopiedId(id);
		window.setTimeout(
			() => setCopiedId((c) => (c === id ? null : c)),
			1500,
		);
	};
	return { copiedId, copy };
}

function CopyRow({
	id,
	text,
	copiedId,
	onCopy,
}: {
	id: string;
	text: string;
	copiedId: string | null;
	onCopy: (id: string, text: string) => void;
}) {
	const isCopied = copiedId === id;
	return (
		<li className="flex items-start gap-3 rounded-lg border border-oat bg-cream px-3 py-2">
			<p className="m-0 flex-1 whitespace-pre-line text-sm leading-snug text-espresso">
				{text}
			</p>
			<button
				type="button"
				onClick={() => onCopy(id, text)}
				className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
					isCopied
						? "border-sage/40 bg-sage-light text-sage-dark"
						: "border-oat bg-cream text-espresso-75 hover:bg-oat-light"
				}`}
				aria-label={isCopied ? "Copied" : "Copy to clipboard"}
			>
				{isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
				{isCopied ? "Copied" : "Copy"}
			</button>
		</li>
	);
}

/** Renders a headline string with \n breaks and *sage-accented* phrases. */
function CaptionHeadline({ text, className }: { text: string; className?: string }) {
	return (
		<h3 className={className}>
			{text.split("\n").map((line, li) => (
				<span key={li} className="block">
					{line.split(/(\*[^*]+\*)/g).map((part, pi) =>
						part.startsWith("*") && part.endsWith("*") ? (
							<span key={pi} className="text-sage">
								{part.slice(1, -1)}
							</span>
						) : (
							<span key={pi}>{part}</span>
						),
					)}
				</span>
			))}
		</h3>
	);
}

/* ----------------------------- screen mocks ----------------------------- */
/* Deliberately schematic — these communicate the layout, not the final pixels. */

function MockHeader({ title }: { title: string }) {
	return (
		<div className="flex items-center justify-between border-b border-oat px-3 py-2">
			<span className="text-[9px] font-medium uppercase tracking-wider text-espresso-50">
				{title}
			</span>
			<span className="h-1.5 w-1.5 rounded-full bg-sage" />
		</div>
	);
}

const CAL_EVENTS: Record<number, string> = {
	8: "bg-type-form",
	14: "bg-type-event",
	16: "bg-type-form",
	17: "bg-type-event",
	19: "bg-type-payment",
	25: "bg-type-event",
};

function CalendarMock() {
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Family · October" />
			<div className="grid grid-cols-7 gap-[3px] px-2 pt-2">
				{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
					<span key={i} className="text-center text-[6px] text-espresso-50">
						{d}
					</span>
				))}
				{Array.from({ length: 31 }, (_, i) => {
					const day = i + 1;
					return (
						<div
							key={day}
							className="flex aspect-square flex-col items-center justify-center"
						>
							<span className="text-[6px] text-espresso-75">{day}</span>
							{CAL_EVENTS[day] && (
								<span
									className={`mt-px h-1 w-3.5 rounded-full ${CAL_EVENTS[day]}`}
								/>
							)}
						</div>
					);
				})}
			</div>
			<div className="mt-auto space-y-1 border-t border-oat px-2 py-2">
				{[
					["bg-type-event", "Picture day", "Oct 17"],
					["bg-type-form", "Permission slip", "Oct 16"],
					["bg-type-payment", "$12 museum fee", "Oct 19"],
				].map(([c, t, d], i) => (
					<div key={i} className="flex items-center gap-1.5">
						<span className={`h-1.5 w-1.5 rounded-full ${c}`} />
						<span className="flex-1 text-[7px] font-medium text-espresso">{t}</span>
						<span className="text-[6px] text-espresso-50">{d}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function EmailMock() {
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Lincoln Elementary" />
			<div className="space-y-1 px-3 py-2">
				{[10, 9, 11, 8, 10, 7].map((w, i) => (
					<span
						key={i}
						className="block h-1 rounded-full bg-oat"
						style={{ width: `${w * 9}%` }}
					/>
				))}
				<div className="mt-1.5 flex items-center gap-1 rounded-md border border-oat bg-oat-light/50 px-1.5 py-1">
					<span className="h-2.5 w-2 rounded-[2px] bg-type-form/40" />
					<span className="text-[6px] text-espresso-50">picture-day-flyer.pdf</span>
				</div>
			</div>
			<div className="mt-auto space-y-1 border-t border-oat bg-sage-light/40 px-3 py-2">
				<span className="text-[6px] font-semibold uppercase tracking-wider text-sage-dark">
					Pulled from this email
				</span>
				{[
					["bg-type-event", "Picture day · Oct 17"],
					["bg-type-form", "Permission slip due Oct 16"],
					["bg-type-payment", "$12 fee"],
				].map(([c, t], i) => (
					<div
						key={i}
						className="flex items-center gap-1.5 rounded-md bg-surface px-1.5 py-1"
					>
						<span className={`h-1.5 w-1.5 rounded-full ${c}`} />
						<span className="text-[7px] font-medium text-espresso">{t}</span>
					</div>
				))}
			</div>
		</div>
	);
}

function AskMock() {
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Ask Sol" />
			<div className="flex-1 space-y-1.5 px-2 py-2">
				<div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-sage px-2 py-1">
					<span className="text-[7px] font-medium text-white">
						Move dentist to Friday
					</span>
				</div>
				<div className="w-fit max-w-[90%] rounded-lg rounded-bl-sm border border-oat bg-surface px-2 py-1">
					<span className="text-[7px] text-espresso-75">
						Found it — here's the change:
					</span>
				</div>
				<div className="rounded-lg border border-sage/40 bg-surface px-2 py-1.5 shadow-sm">
					<span className="rounded-full bg-sage-light px-1.5 py-px text-[5px] font-semibold uppercase tracking-wider text-sage-dark">
						Edit item
					</span>
					<p className="m-0 mt-1 text-[7px] font-medium text-espresso">
						Dentist — Maya
					</p>
					<div className="mt-0.5 flex items-center gap-1">
						<span className="text-[6px] text-espresso-50 line-through">
							Thu Oct 16 · 3pm
						</span>
						<span className="text-[6px] text-espresso-50">→</span>
						<span className="text-[6px] font-semibold text-sage-dark">
							Fri Oct 17 · 3pm
						</span>
					</div>
					<div className="mt-1.5 flex gap-1">
						<span className="flex-1 rounded-md bg-sage px-1 py-0.5 text-center text-[6px] font-semibold text-white">
							Confirm
						</span>
						<span className="rounded-md border border-oat px-1.5 py-0.5 text-[6px] text-espresso-75">
							Edit
						</span>
						<span className="rounded-md border border-oat px-1.5 py-0.5 text-[6px] text-espresso-75">
							Reject
						</span>
					</div>
				</div>
			</div>
			<div className="border-t border-oat px-2 py-1.5">
				<div className="rounded-full border border-oat bg-surface px-2 py-1">
					<span className="text-[6px] text-espresso-50">
						Ask or tell Solenne anything…
					</span>
				</div>
			</div>
		</div>
	);
}

function InboxMock() {
	const rows: [string, string, string, boolean][] = [
		["bg-type-deadline", "Permission slip", "1d overdue", true],
		["bg-type-event", "Picture day", "Tomorrow", false],
		["bg-type-payment", "Museum fee · $12", "Wed", true],
		["bg-type-form", "Volunteer signup", "Fri", false],
		["bg-type-event", "Soccer · 9am", "Sat", true],
	];
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Inbox" />
			<div className="px-2.5 pt-1.5">
				<span className="text-[6px] font-semibold uppercase tracking-wider text-type-deadline">
					Overdue
				</span>
			</div>
			<div className="space-y-1 px-2 pt-1">
				{rows.map(([c, t, d, mine], i) => (
					<div
						key={i}
						className="flex items-center gap-1.5 rounded-md border border-oat bg-surface px-1.5 py-1"
					>
						<span className={`h-1.5 w-1.5 rounded-full ${c}`} />
						<span className="flex-1 text-[7px] font-medium text-espresso">{t}</span>
						<span className="text-[6px] text-espresso-50">{d}</span>
						<span
							className={`flex h-3 w-3 items-center justify-center rounded-full text-[5px] font-semibold ${
								mine ? "bg-sage-light text-sage-dark" : "bg-oat text-espresso-75"
							}`}
						>
							{mine ? "You" : "P"}
						</span>
					</div>
				))}
			</div>
		</div>
	);
}

function AgendaMock() {
	const items: [string, string, string][] = [
		["Event", "bg-type-event", "Picture day — wear green"],
		["Form", "bg-type-form", "Permission slip due"],
		["Pay", "bg-type-payment", "$12 museum fee"],
		["Bring", "bg-type-bring", "Packed lunch"],
		["Pickup", "bg-type-pickup", "Early pickup · 2pm"],
	];
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Friday · Oct 17" />
			<div className="space-y-1.5 px-2 py-2">
				{items.map(([badge, c, t], i) => (
					<div
						key={i}
						className="flex items-center gap-1.5 rounded-md border border-oat bg-surface px-1.5 py-1.5"
					>
						<span
							className={`rounded-full px-1.5 py-px text-[5px] font-semibold text-white ${c}`}
						>
							{badge}
						</span>
						<span className="flex-1 text-[7px] font-medium text-espresso">{t}</span>
						<span className="h-2.5 w-2.5 rounded-full border border-oat" />
					</div>
				))}
			</div>
		</div>
	);
}

function HouseholdMock() {
	const members: [string, string, string][] = [
		["bg-sage-light text-sage-dark", "Erica (you)", "Owner"],
		["bg-type-event/15 text-type-event", "Daniel", "Parent"],
		["bg-oat text-espresso-75", "Grandma", "Helper"],
	];
	return (
		<div className="flex h-full flex-col">
			<MockHeader title="Household" />
			<div className="space-y-1.5 px-2 py-2">
				{members.map(([cls, name, role], i) => (
					<div
						key={i}
						className="flex items-center gap-1.5 rounded-md border border-oat bg-surface px-1.5 py-1.5"
					>
						<span
							className={`flex h-4 w-4 items-center justify-center rounded-full text-[6px] font-semibold ${cls}`}
						>
							{name[0]}
						</span>
						<span className="flex-1 text-[7px] font-medium text-espresso">{name}</span>
						<span className="text-[6px] text-espresso-50">{role}</span>
					</div>
				))}
				<div className="mt-1 rounded-md border border-dashed border-sage/40 bg-sage-light/30 px-1.5 py-1.5 text-center text-[6px] font-medium text-sage-dark">
					+ Invite a coparent
				</div>
			</div>
		</div>
	);
}

function NotificationMock() {
	return (
		<div className="relative flex h-full flex-col">
			<div className="pointer-events-none opacity-40">
				<CalendarMock />
			</div>
			<div className="absolute inset-x-2 top-3 rounded-xl border border-oat bg-surface/95 px-2 py-1.5 shadow-lg backdrop-blur">
				<div className="flex items-center gap-1.5">
					<span className="flex h-3.5 w-3.5 items-center justify-center rounded-[4px] bg-sage text-[6px] font-bold text-white">
						S
					</span>
					<span className="text-[6px] font-semibold text-espresso">Solenne</span>
					<span className="ml-auto text-[5px] text-espresso-50">now</span>
				</div>
				<p className="m-0 mt-1 text-[7px] font-medium leading-tight text-espresso">
					Tomorrow: picture day
				</p>
				<p className="m-0 text-[6px] leading-tight text-espresso-50">
					Wear the green shirt. Permission slip already signed.
				</p>
			</div>
		</div>
	);
}

function ForwardingMock() {
	return (
		<div className="flex h-full flex-col items-center justify-center px-3 text-center">
			<span className="text-[6px] font-semibold uppercase tracking-wider text-sage">
				Your forwarding address
			</span>
			<div className="mt-2 w-full rounded-lg border border-oat bg-surface px-2 py-2 shadow-sm">
				<span className="text-[7px] font-medium text-espresso">
					your-family@solenne.app
				</span>
			</div>
			<div className="mt-2 inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-1 text-[6px] font-medium text-white">
				<Copy className="h-2 w-2" /> Copy address
			</div>
			<p className="m-0 mt-3 max-w-[80%] text-[6px] leading-snug text-espresso-50">
				Forward any school email here — we'll read it and add the dates.
			</p>
		</div>
	);
}

const SCREEN_MOCKS: Record<ScreenKind, () => ReactNode> = {
	calendar: CalendarMock,
	email: EmailMock,
	ask: AskMock,
	inbox: InboxMock,
	agenda: AgendaMock,
	household: HouseholdMock,
	notification: NotificationMock,
	forwarding: ForwardingMock,
};

/* --------------------------- screenshot frame --------------------------- */

function ScreenshotFrame({ shot, scale = 1 }: { shot: Shot; scale?: number }) {
	const Mock = SCREEN_MOCKS[shot.screen];
	return (
		<div
			className="shrink-0"
			style={{ width: BASE_W * scale, height: BASE_H * scale }}
		>
			<div
				className="relative overflow-hidden rounded-[26px] bg-cream ring-1 ring-oat"
				style={{
					width: BASE_W,
					height: BASE_H,
					transform: `scale(${scale})`,
					transformOrigin: "top left",
				}}
			>
				{/* Caption zone */}
				<div className="px-6 pt-8">
					{shot.eyebrow && (
						<p className="m-0 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sage">
							{shot.eyebrow}
						</p>
					)}
					<CaptionHeadline
						text={shot.headline}
						className="m-0 font-display text-[26px] font-medium leading-[1.05] tracking-tight text-espresso"
					/>
					<p className="m-0 mt-2 text-[11px] leading-snug text-espresso-50">
						{shot.sub}
					</p>
				</div>
				{/* Device zone — phone peeks from the bottom edge */}
				<div className="absolute inset-x-0 bottom-0 top-[210px] flex justify-center">
					<div
						className="overflow-hidden rounded-t-[28px] bg-surface shadow-2xl ring-[6px] ring-espresso/90"
						style={{ width: 188, height: 380 }}
					>
						<div className="flex h-3.5 items-center justify-center bg-surface">
							<span className="h-1 w-8 rounded-full bg-espresso/20" />
						</div>
						<div className="h-[calc(100%-0.875rem)] bg-cream">
							<Mock />
						</div>
					</div>
				</div>
				<span className="absolute right-2 top-2 rounded-full bg-espresso/5 px-1.5 py-0.5 text-[8px] font-mono text-espresso-50">
					{shot.order}
				</span>
			</div>
		</div>
	);
}

/* -------------------------------- page --------------------------------- */

export function ScreenshotsPage() {
	const { copiedId, copy } = useCopier();

	return (
		<div className="min-h-screen bg-[#F0EDE7]">
			<div className="mx-auto max-w-[1180px] px-8 py-12">
				{/* Header */}
				<header className="mb-12">
					<p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
						Dev only
					</p>
					<h1 className="m-0 mt-1 font-display text-3xl font-medium tracking-tight text-espresso">
						App Store screenshots — layout plan
					</h1>
					<p className="m-0 mt-3 max-w-2xl text-sm leading-relaxed text-espresso-75">
						A plan for the iPhone screenshot set, not final artwork. Each frame
						pairs a caption with a schematic of the real app screen to capture.
						The detail cards below hold copy variants and a capture spec for each.
					</p>
					<div className="mt-5 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
						{[
							["Canvas", "1290 × 2796 px", "6.9\" iPhone (required). 1242 × 2688 covers 6.5\"."],
							["Count", "8 screenshots", "First 3 show in search — front-load the value."],
							["Style", "Caption on top", "Consistent cream bg, device peeking from the bottom."],
						].map(([k, v, note]) => (
							<div
								key={k}
								className="rounded-xl border border-oat bg-cream px-4 py-3"
							>
								<p className="m-0 text-[10px] font-semibold uppercase tracking-wider text-espresso-50">
									{k}
								</p>
								<p className="m-0 mt-0.5 font-display text-base font-medium text-espresso">
									{v}
								</p>
								<p className="m-0 mt-1 text-[11px] leading-snug text-espresso-50">
									{note}
								</p>
							</div>
						))}
					</div>
				</header>

				{/* Filmstrip — the sequence at a glance */}
				<section className="mb-14">
					<h2 className="m-0 mb-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
						The sequence
					</h2>
					<div className="flex gap-4 overflow-x-auto pb-4">
						{SHOTS.map((shot) => (
							<ScreenshotFrame key={shot.id} shot={shot} scale={0.62} />
						))}
					</div>
				</section>

				{/* Per-screenshot detail */}
				<section className="space-y-10">
					<h2 className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
						Per-screenshot detail
					</h2>
					{SHOTS.map((shot) => (
						<article
							key={shot.id}
							className="flex flex-col gap-8 rounded-2xl border border-oat bg-cream p-6 md:flex-row"
						>
							<ScreenshotFrame shot={shot} />
							<div className="min-w-0 flex-1">
								<p className="m-0 font-mono text-xs font-semibold uppercase tracking-wider text-espresso-50">
									Screenshot {shot.order}
								</p>
								<CaptionHeadline
									text={shot.headline}
									className="m-0 mt-1 font-display text-2xl font-medium leading-tight tracking-tight text-espresso"
								/>
								<p className="m-0 mt-1 text-sm text-espresso-75">{shot.sub}</p>

								<div className="mt-5 rounded-xl border border-oat bg-surface px-4 py-3">
									<p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-espresso-50">
										Capture from
									</p>
									<p className="m-0 mt-0.5 text-sm font-medium text-espresso">
										{shot.captureFrom}
									</p>
									<ul className="m-0 mt-2 list-disc space-y-1 pl-4">
										{shot.mustShow.map((m, i) => (
											<li key={i} className="text-xs leading-snug text-espresso-75">
												{m}
											</li>
										))}
									</ul>
								</div>

								<h4 className="m-0 mb-2 mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso-50">
									Caption variants · {shot.captionVariants.length}
								</h4>
								<ul className="m-0 list-none space-y-2 p-0">
									{shot.captionVariants.map((text, i) => (
										<CopyRow
											key={i}
											id={`${shot.id}-cap-${i}`}
											text={text}
											copiedId={copiedId}
											onCopy={copy}
										/>
									))}
								</ul>
							</div>
						</article>
					))}
				</section>

				{/* App Store metadata */}
				<section className="mt-16">
					<h2 className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
						App Store listing copy
					</h2>
					<p className="m-0 mb-5 text-sm text-espresso-75">
						The text fields that sit alongside the screenshots.
					</p>
					<div className="space-y-3">
						{METADATA.map((field) => (
							<div
								key={field.label}
								className="rounded-xl border border-oat bg-cream px-4 py-3"
							>
								<div className="mb-2 flex items-center gap-2">
									<span className="text-[11px] font-semibold uppercase tracking-wider text-espresso">
										{field.label}
									</span>
									{field.limit && (
										<span className="text-[11px] text-espresso-50">
											{field.limit}
										</span>
									)}
								</div>
								<ul className="m-0 list-none p-0">
									<CopyRow
										id={`meta-${field.label}`}
										text={field.value}
										copiedId={copiedId}
										onCopy={copy}
									/>
								</ul>
							</div>
						))}
					</div>
				</section>

				<footer className="mt-16 text-center text-xs text-espresso-50">
					End of App Store screenshot plan · {SHOTS.length} screenshots.
				</footer>
			</div>
		</div>
	);
}
