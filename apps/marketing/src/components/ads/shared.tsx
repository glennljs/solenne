import { createContext, useContext, useState, type ReactNode } from "react";
import {
	ArrowRight,
	Check,
	Copy,
	Pencil,
	SendHorizontal,
	Sparkles,
	X,
} from "lucide-react";

export type FormatId = "1x1" | "9x16" | "1.91x1";

export type FormatMeta = {
	id: FormatId;
	label: string;
	short: string;
	width: number;
	height: number;
};

export const FORMATS: FormatMeta[] = [
	{ id: "1x1", label: "1:1 Square (Feed)", short: "1:1", width: 1080, height: 1080 },
	{ id: "9x16", label: "9:16 Vertical (Stories/Reels)", short: "9:16", width: 1080, height: 1920 },
	{ id: "1.91x1", label: "1.91:1 Horizontal (Link/Feed)", short: "1.91:1", width: 1200, height: 628 },
];

export type AdCopy = {
	primaryText: string[];
	headline: string[];
	description: string;
	cta: string;
};

export type AdMeta = {
	id: string;
	label: string;
	angle: string;
	copy: AdCopy;
};

export const ads: AdMeta[] = [
	{
		id: "picture-day",
		label: "Ad 1",
		angle: "Picture day was yesterday",
		copy: {
			primaryText: [
				"She wore the soccer practice shirt to picture day. The flyer was on page 3 of an email I never opened. If you've been there — Solenne reads school emails, flyers, and PDFs so the dates never slip past you again.",
				"Picture day was yesterday. I found out from the photo proofs. Solenne reads every school email — including the flyer attached to page 3 of the newsletter — and pulls the dates onto your family calendar before they're 'yesterday.'",
				"There's a special grief reserved for parents who discover picture day happened the day before. Solenne quietly reads the school emails you didn't have time to, so the soccer-practice-shirt photo never happens again.",
				"Question: how many photos do you have of your kid in the wrong shirt? Solenne pulls picture day, field trips, and permission deadlines out of school emails the moment they arrive — not the morning of.",
				"Your kid's school sent the picture day flyer in a 1,200-word newsletter. Three weeks before. You didn't see it. Solenne does. We turn buried school emails into a clean family calendar.",
			],
			headline: [
				"Never miss picture day again",
				"Picture day was yesterday.",
				"Stop missing the school email",
				"She wore the wrong shirt",
				"School emails, finally caught",
			],
			description: "14-day free trial",
			cta: "Sign Up",
		},
	},
	{
		id: "buried-paragraph",
		label: "Ad 2",
		angle: "Buried in paragraph 6",
		copy: {
			primaryText: [
				"The permission slip was due Wednesday. It was mentioned once, in paragraph 6, between the art mural update and a note about the cafeteria. Solenne reads every line of every school email — so you only see what actually matters.",
				"Paragraph 1: warm greeting. Paragraph 6: Wednesday deadline. Paragraph 9: 'as always thank you.' Solenne reads it all and surfaces only the dates, fees, and forms — straight to your family calendar.",
				"If your child's school used bullet points, you'd have your evenings back. They don't. So Solenne reads the wall of text for you and pulls out the one sentence you actually needed.",
				"I have read this email three times. The deadline is somewhere in here. Solenne finds it the first time — every date, fee, and form lifted out of every school newsletter, automatically.",
				"The thing you needed was always going to be in paragraph 6. Solenne reads the whole email — and the attached flyer — and pulls the dates, deadlines, and dollars onto your shared calendar.",
			],
			headline: [
				"The date was in paragraph 6",
				"We read paragraph 6 so you don't",
				"Buried deadlines, surfaced",
				"Every line. Every email.",
				"Stop skimming school emails",
			],
			description: "Dates, forms & fees, surfaced",
			cta: "Try Now",
		},
	},
	{
		id: "imessage",
		label: "Ad 3",
		angle: "I thought you were handling it",
		copy: {
			primaryText: [
				"\"Did you sign Maya's permission slip?\" \"I thought YOU were doing it.\" \"Field trip is TODAY.\" If this is a recurring text thread in your house — Solenne assigns every form, fee, and pickup to the right parent. One shared list. Both phones in sync.",
				"Every coparent has sent the 'I thought you were handling it' text. Solenne assigns every school task to Mom, Dad, or both — one shared list, real-time sync, no more 7am surprises.",
				"Two parents, one inbox of school chaos, and zero clarity on who's signing what. Solenne fixes the coordination — every form, fee, and pickup tagged to the right person, visible on both phones.",
				"If 'I thought you were handling it' lives rent-free in your text thread, this one's for you. Solenne is the shared family list that ends the coparent guesswork.",
				"Permission slips don't sign themselves and neither does the other parent. Solenne turns school emails into a shared list — both phones in sync, both parents accountable.",
			],
			headline: [
				"Stop the coparent texts",
				"\"I thought you were handling it\"",
				"End the school-email guesswork",
				"One shared list. Both parents.",
				"Coparent without the chaos",
			],
			description: "One shared list. Both phones synced.",
			cta: "Sign Up",
		},
	},
	{
		id: "even-the-flyer",
		label: "Ad 4",
		angle: "Even the flyer",
		copy: {
			primaryText: [
				"Most calendar apps can't read the PDF attachment. Solenne can. We pull dates, fees, packed lunches, and permission deadlines from flyers, screenshots, and JPGs — not just the email body. Forward it once. Done.",
				"The most important info is always in the attached flyer. And the flyer is always a JPG. Solenne reads it — every date, fee, and deadline — and drops it on your family calendar.",
				"🍂 Fall Field Trip · Oct 25 · Packed lunch · $12 fee · Form due Oct 16. That's a flyer your inbox treats as a picture. Solenne reads it like an email.",
				"You shouldn't have to retype information from a school PDF into your calendar. Solenne reads attachments — flyers, screenshots, scanned forms — and extracts the dates automatically.",
				"If it's in the email, we read it. If it's in the PDF, we read it. If it's a photo of a flyer your kid handed you wrinkled — we read that too. Solenne. Built for how schools actually communicate.",
			],
			headline: [
				"Even the flyer gets read",
				"Reads PDFs, JPGs, screenshots",
				"Your calendar can't read JPGs. We can.",
				"The flyer was the assignment",
				"More than the email body",
			],
			description: "PDFs, JPGs & screenshots",
			cta: "Learn More",
		},
	},
	{
		id: "inbox-to-calendar",
		label: "Ad 5",
		angle: "Inbox chaos → family clarity",
		copy: {
			primaryText: [
				"27 unread school emails. One field trip on Friday. A $12 fee due tomorrow. Solenne turns the chaos into one shared family calendar — for you, your partner, and the coparent.",
				"Your inbox is a graveyard of school newsletters, coach updates, and pediatrician reminders. Solenne reads them all and turns them into one clean shared calendar.",
				"There's a version of your week that doesn't involve refreshing the school inbox at 9pm. Solenne reads every email — newsletters, coaches, dentist, PTA — and lands the dates on your family calendar.",
				"Inbox chaos isn't a personality flaw. It's seven different schools, clubs, and clinics emailing you in parallel. Solenne pulls every date into one place, automatically.",
				"From '27 unread' to 'I know what's happening this week.' Solenne reads your family inbox and turns it into the shared calendar you've been trying to maintain by hand.",
			],
			headline: [
				"From inbox chaos to clarity",
				"27 unread → one clean calendar",
				"Family clarity in 2 minutes",
				"One calendar. Whole family.",
				"Stop refreshing the school inbox",
			],
			description: "One calendar for the whole family",
			cta: "Sign Up",
		},
	},
	{
		id: "three-steps",
		label: "Ad 6",
		angle: "How it works in 3 steps",
		copy: {
			primaryText: [
				"Three steps, two minutes, zero rules to set up. 1) Forward any school email to your private Solenne address. 2) AI pulls every date, fee, form, and to-do. 3) It lands on your shared family calendar. That's it.",
				"Setup is one step: forward an email. That's it. Solenne pulls every date and deadline, then puts them on a family calendar your partner can see too.",
				"No rules to write. No templates to pick. No 'connect your school portal.' Just forward the school email — Solenne does the reading and the calendar work.",
				"Step 1: forward. Step 2: there is no step 2. (Okay, technically Solenne extracts the dates and puts them on your shared family calendar. But you only do one thing.)",
				"We built Solenne so the onboarding is shorter than reading the school newsletter. Forward an email. Get a family calendar. No charge today.",
			],
			headline: [
				"School emails → family calendar",
				"Setup is one step: forward",
				"Two minutes. No charge today.",
				"Three steps. That's it.",
				"From email to calendar, automatically",
			],
			description: "2-minute setup. No charge today.",
			cta: "Try Now",
		},
	},
	{
		id: "one-email",
		label: "Ad 7",
		angle: "What we pull from one email",
		copy: {
			primaryText: [
				"One school newsletter. Six things your family needs to do. Picture day, permission slip, field trip, packed lunch, $12 museum fee, volunteer signup — all extracted from a single email, attached flyer included.",
				"There are six things hiding in a typical school email. Solenne finds all of them — picture day, the deadline, the fee, the packed lunch, the field trip, the volunteer ask — and drops them on your calendar.",
				"School emails aren't 'one update.' They're six. Solenne separates the events from the deadlines from the fees from the chores — each tagged, each on the calendar.",
				"Forward one email. Get six calendar items. (Yes, six — there's the event, the form deadline, the fee, the field trip, the packed lunch, and the volunteer signup. We counted.)",
				"What's in a school newsletter: 1 picture day, 1 permission slip, 1 field trip, 1 packed lunch, 1 $12 fee, 1 volunteer signup. What you remember: the volunteer signup. Solenne catches the other five.",
			],
			headline: [
				"One email. Six calendar items.",
				"Six things hiding in one email",
				"Forward once. Get the whole list.",
				"We counted. It's always six.",
				"Every detail, surfaced",
			],
			description: "Forward it. We do the rest.",
			cta: "Sign Up",
		},
	},
	{
		id: "feature-grid",
		label: "Ad 8",
		angle: "Feature grid",
		copy: {
			primaryText: [
				"Built for parents who are over it. Reads PDFs and flyers (not just email bodies). Made for two phones — assign tasks to Mom, Dad, or both. Reminders before things are late. Zero setup, zero rules.",
				"Four things Solenne does that your calendar app doesn't: reads PDFs, reads flyers, splits tasks between coparents, reminds you the night before. All from forwarding a school email.",
				"If your current system is 'screenshot the email and hope,' Solenne is the upgrade. Reads attachments. Assigns tasks. Sends reminders. Start with a 14-day trial.",
				"Solenne reads PDFs and flyers. Splits tasks between coparents. Reminds you before deadlines. And takes two minutes to set up. Welcome to family inbox sanity.",
				"School communication is broken. Solenne is the fix: AI that reads every email, every PDF, every flyer — and turns them into a shared family calendar with reminders before things are late.",
			],
			headline: [
				"Everything school emails hide",
				"What your calendar app can't do",
				"Built for parents who are over it",
				"Family inbox sanity, finally",
				"The school-email upgrade",
			],
			description: "14-day free trial",
			cta: "Learn More",
		},
	},
	{
		id: "masters-degree",
		label: "Ad 9",
		angle: "Viral · Master's degree",
		copy: {
			primaryText: [
				"I have a master's degree. I do not know what is in my child's backpack. If this hits a little too hard — Solenne reads the school emails you don't have time to. Dates, forms, and fees pulled straight onto your family calendar.",
				"You can run a 12-person standup. You cannot tell me what day the field trip is. Solenne reads the school emails so your professional brain doesn't have to track elementary-school logistics.",
				"The master's degree did not prepare me for the volume of laminated PDFs my kid's school sends. Solenne reads them. So you can keep using your brain for things that aren't field trip permission slips.",
				"Two parents. Three degrees. Zero idea what time pickup is on Wednesday. Solenne is the fix for adults who are great at their jobs and humbled by the school inbox.",
				"If you have ever, in a meeting, suddenly remembered there's a thing today at school — Solenne is for you. We read the emails so the panic moments stop.",
			],
			headline: [
				"I have a master's degree.",
				"Smart adults, lost in school emails",
				"The school inbox humbles all of us",
				"Not a backpack problem",
				"Your brain has better things to do",
			],
			description: "I still missed picture day.",
			cta: "Sign Up",
		},
	},
	{
		id: "1247-words",
		label: "Ad 10",
		angle: "Viral · 1,247 words",
		copy: {
			primaryText: [
				"The school newsletter is 1,247 words. The thing I actually need is six of them. Solenne reads every line of every email — and surfaces only the dates, deadlines, and dollars that matter.",
				"1,247 words. One date. Solenne reads the whole newsletter and surfaces only what your family has to do this week.",
				"Schools write like they have a word count to hit. You don't have time for that. Solenne reads every line of every email and pulls out just the dates, fees, and forms.",
				"Average school newsletter: 1,200 words. Average parent reading time available: 4 seconds. The math doesn't work. Solenne does the reading for you.",
				"If you could highlight only the six words in the newsletter that matter, you would. Solenne does that automatically — every email, every week.",
			],
			headline: [
				"1,247 words. Six that matter.",
				"We read every line",
				"The 1,247-word problem",
				"Six words. Worth reading.",
				"TLDR for school emails",
			],
			description: "We read every line. You don't have to.",
			cta: "Try Now",
		},
	},
	{
		id: "statistically-spiritually",
		label: "Ad 11",
		angle: "Viral · Statistically / spiritually",
		copy: {
			primaryText: [
				"Statistically: I have signed every permission slip this year. Spiritually: I have signed zero. Solenne catches them before they're due — so the \"wait, was that today?\" panic doesn't happen at 7:43am again.",
				"On paper, I am a competent parent. In practice, I just found a permission slip in last week's lunchbox. Solenne reads school emails so I can be the parent I claim to be on LinkedIn.",
				"There is a version of yourself who signs the permission slip before it's due. Solenne gets you closer to her.",
				"The slip is signed. (Spiritually.) (It is in the bottom of the backpack.) Solenne catches every form and fee at the moment the email lands — so the slip is actually signed, not aspirationally signed.",
				"Every permission slip this year? Signed. (Three days late. After two reminder texts. Found at the bottom of the backpack damp.) Solenne is for parents who would like to be on time, just once.",
			],
			headline: [
				"Caught before they're due",
				"Statistically signed. Spiritually... no.",
				"The 'on time, for once' upgrade",
				"Permission slips, on time",
				"Signed before the reminder text",
			],
			description: "Permission slips, fees & forms",
			cta: "Sign Up",
		},
	},
	{
		id: "field-trip-day",
		label: "Ad 12",
		angle: "Viral · It was field trip day",
		copy: {
			primaryText: [
				"My kid asked if it was field trip day this morning. It WAS field trip day this morning. Solenne reads the school emails (and attached flyers) so you know before they do. Never again.",
				"7:43am. Half-dressed kid asking about a field trip. The email was sent three weeks ago. Solenne is the fix — every school date, on your calendar, the moment it lands.",
				"There is no panic quite like 'wait, is that today?' at the kitchen counter. Solenne reads school emails as soon as they arrive — and reminds you the night before.",
				"You will never need to lie to your kid about why they don't have a packed lunch and a permission slip at 7:43am. Solenne reads the school emails, so the morning ambush is over.",
				"If your kid has ever known about a school event before you did — Solenne is the fix. We read the emails. You get reminded. The 7am panic moment becomes optional.",
			],
			headline: [
				"It was field trip day.",
				"Never the 7:43am surprise again",
				"Before your kid asks",
				"No more morning ambush",
				"Know before they do",
			],
			description: "Never find out at drop-off again",
			cta: "Sign Up",
		},
	},
	{
		id: "ask-anything",
		label: "Ad 13",
		angle: "Ask Sol · What am I forgetting?",
		copy: {
			primaryText: [
				"What's due this week? Who's got pickup Wednesday? Did we pay the field trip fee? Now you just ask. Sol reads your whole family plan and answers in a sentence — no scrolling, no digging.",
				"The mental load has an off switch, and it's a text box. Ask Sol \"what am I forgetting this week?\" and get a straight answer pulled from your family's real calendar, deadlines, and to-dos.",
				"You already know how to use it: you type a question. \"What's due Friday?\" \"What's assigned to me?\" Sol answers from your household plan — instantly, in plain English.",
				"Stop scrolling three apps to piece together your week. Ask Sol once. It reads every deadline, event, and to-do your family has and tells you what actually matters today.",
				"Most calendars make you go find the answer. Sol just tells you. Ask anything about your family's week and get a clear reply — like asking a partner who actually remembers everything.",
			],
			headline: [
				"What am I forgetting this week?",
				"Just ask Sol",
				"Your week, answered in a sentence",
				"Ask your calendar a question",
				"The mental load has an off switch",
			],
			description: "Ask anything about your family's week",
			cta: "Try Now",
		},
	},
	{
		id: "shows-before-saves",
		label: "Ad 14",
		angle: "Ask Sol · An AI that asks first",
		copy: {
			primaryText: [
				"An AI that touches your family calendar should ask first. Sol does. Every change — adding a deadline, moving the dentist, assigning a task — shows up as a card you Confirm, Edit, or Reject. Nothing is saved until you say so.",
				"\"Move dentist to Friday.\" Sol shows you exactly what will change — before → after — and waits. You tap Confirm. That's the whole point: an assistant that never edits your family's plan behind your back.",
				"The fear with AI near your calendar: what if it gets it wrong? Sol can't. It proposes every change as a before-and-after you approve. Wrong? Tap Reject. It only ever does what you confirmed.",
				"Sol does the work. You keep control. Every add, edit, and reschedule is a proposal you see first — with a clear before→after — so an AI managing your family's week never feels like a leap of faith.",
				"Tell Sol what you need and it shows you the change before it happens. No silent edits, no surprises on the shared calendar. Confirm, tweak, or reject — every single time.",
			],
			headline: [
				"An AI that asks first",
				"You'll see every change before it's saved",
				"Sol proposes. You decide.",
				"Never changes your plan without asking",
				"Confirm before it's saved",
			],
			description: "Confirm, edit, or reject every change",
			cta: "Learn More",
		},
	},
	{
		id: "tell-it-done",
		label: "Ad 15",
		angle: "Ask Sol · Tell it, it's done",
		copy: {
			primaryText: [
				"\"Add: pay school fees Friday.\" Done. No form, no fields, no five taps. Just tell Sol in plain words and it lands on your family calendar — dated, assigned, and reminded.",
				"The thought hits you at a red light: school fees are due Friday. Tell Sol — \"add pay school fees Friday\" — and it's captured before the light turns green. No app-fiddling required.",
				"You don't have time to fill out a task form every time something pops into your head. So don't. Tell Sol in one sentence and it does the structuring — date, type, who's responsible — for you.",
				"Capturing a to-do should take less time than forgetting it. Tell Sol \"add: pay school fees Friday\" and it's on the shared calendar with a reminder before you've put your phone down.",
				"Type it the way you'd say it. \"Move dentist to Friday.\" \"Add picture day next Tuesday.\" \"Assign the permission slip to Dad.\" Sol turns plain sentences into a family plan that's actually up to date.",
			],
			headline: [
				"Tell it. It's done.",
				"Add a to-do in one sentence",
				"Talk to your family calendar",
				"No forms. Just say it.",
				"Captured before the light turns green",
			],
			description: "Plain words in. Family plan out.",
			cta: "Sign Up",
		},
	},
];

export function AdFrame({
	adId,
	format,
	children,
}: {
	adId: string;
	format: FormatMeta;
	children: ReactNode;
}) {
	const frameId = `${adId}-${format.id}`;
	return (
		<div className="flex flex-col items-start gap-3">
			<div className="flex w-full items-center justify-between text-sm text-espresso-50">
				<span className="font-mono font-medium text-espresso">{format.label}</span>
				<span className="font-mono">
					{format.width}×{format.height}
				</span>
			</div>
			<div
				id={frameId}
				data-ad-frame={frameId}
				className="relative overflow-hidden bg-cream shadow-2xl ring-1 ring-oat"
				style={{ width: `${format.width}px`, height: `${format.height}px` }}
			>
				{children}
			</div>
		</div>
	);
}

export function Wordmark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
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

const AdCtaContext = createContext<string | undefined>(undefined);

export function AdCtaProvider({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return <AdCtaContext.Provider value={label}>{children}</AdCtaContext.Provider>;
}

export function CtaButton({
	label,
	size = "lg",
}: {
	label?: string;
	size?: "sm" | "md" | "lg";
}) {
	const configuredLabel = useContext(AdCtaContext);
	const resolvedLabel = label ?? configuredLabel ?? "Start free trial";
	const sizing =
		size === "lg"
			? "px-7 py-4 text-xl"
			: size === "md"
				? "px-5 py-3 text-base"
				: "px-4 py-2.5 text-sm";
	const iconSize = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
	return (
		<div
			className={`inline-flex items-center gap-2 whitespace-nowrap rounded-2xl bg-sage font-medium text-white shadow-md ${sizing}`}
		>
			{resolvedLabel}
			<ArrowRight className={iconSize} strokeWidth={2.25} />
		</div>
	);
}

type AskSolScreenshotVariant = "answer" | "proposal" | "capture";

type AskSolScreenshotScale = "md" | "lg";

function ScreenshotTypeChip({
	label,
	tone,
	large,
}: {
	label: string;
	tone: string;
	large: boolean;
}) {
	return (
		<span
			className={`inline-flex shrink-0 rounded-full font-semibold ${tone} ${
				large ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[9px]"
			}`}
		>
			{label}
		</span>
	);
}

function ScreenshotComposer({ large }: { large: boolean }) {
	return (
		<div className={`border-t border-oat bg-surface ${large ? "px-5 py-4" : "px-3 py-2.5"}`}>
			<div
				className={`flex items-center gap-2 rounded-xl border border-oat bg-cream text-espresso-50 ${
					large ? "px-4 py-3 text-sm" : "px-3 py-2 text-[11px]"
				}`}
			>
				<span className="min-w-0 flex-1 truncate">Ask or tell Sol anything…</span>
				<span
					className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-sage text-white ${
						large ? "h-8 w-8" : "h-6 w-6"
					}`}
				>
					<SendHorizontal className={large ? "h-4 w-4" : "h-3 w-3"} />
				</span>
			</div>
		</div>
	);
}

function ScreenshotProposal({
	kind,
	large,
}: {
	kind: "update" | "create";
	large: boolean;
}) {
	const isUpdate = kind === "update";
	const title = isUpdate ? "Dentist appointment" : "Pay school fees";
	return (
		<div className="overflow-hidden rounded-2xl border border-sage/30 bg-surface shadow-sm">
			<div className={`flex items-start gap-2.5 border-b border-oat bg-sage/[0.05] ${large ? "px-4 py-3.5" : "px-3 py-2.5"}`}>
				<span
					className={`inline-flex shrink-0 items-center justify-center rounded-full bg-sage-light text-sage-dark ${
						large ? "h-8 w-8" : "h-6 w-6"
					}`}
				>
					{isUpdate ? (
						<Pencil className={large ? "h-4 w-4" : "h-3 w-3"} />
					) : (
						<Sparkles className={large ? "h-4 w-4" : "h-3 w-3"} />
					)}
				</span>
				<div className="min-w-0">
					<p
						className={`m-0 font-semibold uppercase tracking-[0.14em] text-sage-dark ${
							large ? "text-[10px]" : "text-[8px]"
						}`}
					>
						{isUpdate ? "Edit item · needs your okay" : "Add item · needs your okay"}
					</p>
					<p
						className={`m-0 mt-0.5 truncate font-semibold text-espresso ${
							large ? "text-base" : "text-[12px]"
						}`}
					>
						{isUpdate ? `Update “${title}”` : `Add “${title}”`}
					</p>
				</div>
			</div>

			<div className={large ? "space-y-2.5 px-4 py-3.5" : "space-y-2 px-3 py-2.5"}>
				{isUpdate ? (
					<div className={`grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 ${large ? "text-sm" : "text-[10px]"}`}>
						<span className="font-medium text-espresso-50">Starts</span>
						<span className="text-espresso-50 line-through">Wed, Jun 18 · 3:30 PM</span>
						<span className="font-medium text-espresso-50">Moves to</span>
						<span className="font-semibold text-sage-dark">Fri, Jun 20 · 3:30 PM</span>
					</div>
				) : (
					<div className={`rounded-xl border border-oat bg-cream ${large ? "px-3 py-2.5" : "px-2.5 py-2"}`}>
						<p className={`m-0 font-semibold text-espresso ${large ? "text-sm" : "text-[11px]"}`}>
							Pay school fees
						</p>
						<div className={`mt-1 flex flex-wrap items-center gap-1.5 ${large ? "text-xs" : "text-[9px]"}`}>
							<ScreenshotTypeChip
								label="Payment"
								tone="bg-type-payment/12 text-type-payment"
								large={large}
							/>
							<span className="text-espresso-50">Fri, Jun 20</span>
							<ScreenshotTypeChip label="You" tone="bg-sage-light text-sage-dark" large={large} />
						</div>
					</div>
				)}
			</div>

			<div className={`flex items-center gap-1.5 ${large ? "px-4 pb-3.5" : "px-3 pb-2.5"}`}>
				<span
					className={`inline-flex items-center gap-1 rounded-full bg-sage font-semibold text-white ${
						large ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[9px]"
					}`}
				>
					<Check className={large ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={2.5} />
					Confirm
				</span>
				<span
					className={`inline-flex items-center gap-1 rounded-full bg-oat-light font-medium text-espresso-75 ${
						large ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[9px]"
					}`}
				>
					<Pencil className={large ? "h-3.5 w-3.5" : "h-3 w-3"} />
					Edit
				</span>
				<span
					className={`ml-auto inline-flex items-center gap-1 font-medium text-espresso-50 ${
						large ? "text-xs" : "text-[9px]"
					}`}
				>
					<X className={large ? "h-3.5 w-3.5" : "h-3 w-3"} />
					Reject
				</span>
			</div>
		</div>
	);
}

/**
 * Static, product-faithful Ask Sol screen states for ad capture. These stay
 * data-free and non-interactive so the dev-only Ads page can be captured at
 * its native ad dimensions without signing in or depending on a backend.
 */
export function AskSolScreenshot({
	variant,
	size = "md",
	className = "",
}: {
	variant: AskSolScreenshotVariant;
	size?: AskSolScreenshotScale;
	className?: string;
}) {
	const large = size === "lg";
	const spacing = large ? "gap-4 px-5 py-5" : "gap-3 px-3.5 py-3.5";
	const bubble = large ? "px-4 py-3 text-sm" : "px-3 py-2.5 text-[11px]";
	const reply = large ? "text-sm leading-relaxed" : "text-[11px] leading-snug";

	return (
		<div
			data-ad-screenshot={`ask-sol-${variant}`}
			className={`flex h-full w-full flex-col overflow-hidden rounded-[2rem] border border-oat bg-surface shadow-xl ${className}`}
		>
			<div className={`flex items-center justify-between border-b border-oat bg-cream ${large ? "px-5 py-4" : "px-3.5 py-3"}`}>
				<div className="flex min-w-0 items-center gap-2">
					<span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-sage-light text-sage-dark ${large ? "h-8 w-8" : "h-6 w-6"}`}>
						<Sparkles className={large ? "h-4 w-4" : "h-3 w-3"} />
					</span>
					<div className="min-w-0">
						<p className={`m-0 truncate font-display font-medium text-espresso ${large ? "text-lg" : "text-sm"}`}>
							Ask Sol
						</p>
						<p className={`m-0 font-medium uppercase tracking-[0.16em] text-sage ${large ? "text-[9px]" : "text-[7px]"}`}>
							Family plan
						</p>
					</div>
				</div>
				<span className={`rounded-full bg-sage-light font-medium text-sage-dark ${large ? "px-3 py-1.5 text-xs" : "px-2 py-1 text-[9px]"}`}>
					Today
				</span>
			</div>

			<div className={`flex min-h-0 flex-1 flex-col overflow-hidden bg-[#FBFAF7] ${spacing}`}>
				{variant === "answer" ? (
					<>
						<div className="flex justify-end">
							<p className={`m-0 max-w-[82%] rounded-2xl rounded-br-md bg-sage font-medium text-white ${bubble}`}>
								What&rsquo;s due this week?
							</p>
						</div>
						<div className={`max-w-[94%] self-start rounded-2xl rounded-bl-md bg-oat-light text-espresso-75 ${bubble} ${reply}`}>
							Here&rsquo;s what needs your attention before Friday.
						</div>
						<div className={`space-y-2 rounded-2xl border border-oat bg-surface ${large ? "p-3.5" : "p-2.5"}`}>
							{[
								["Payment", "Pay field trip fee", "$12 · Wed", "bg-type-payment/12 text-type-payment"],
								["Form", "Return permission slip", "Thu", "bg-type-form/12 text-type-form"],
								["Event", "Picture day", "Fri · wear green", "bg-sage-light text-sage-dark"],
							].map(([label, title, when, tone]) => (
								<div key={title} className={`flex items-center gap-2 rounded-xl bg-cream ${large ? "px-3 py-2.5" : "px-2 py-1.5"}`}>
									<ScreenshotTypeChip label={label} tone={tone} large={large} />
									<span className={`min-w-0 flex-1 truncate font-medium text-espresso ${large ? "text-xs" : "text-[10px]"}`}>
										{title}
									</span>
									<span className={`shrink-0 text-espresso-50 ${large ? "text-[11px]" : "text-[9px]"}`}>{when}</span>
								</div>
							))}
						</div>
						<p className={`m-auto mt-0 flex items-center justify-center gap-1.5 text-center text-espresso-50 ${large ? "text-xs" : "text-[10px]"}`}>
							<Sparkles className={large ? "h-3.5 w-3.5 text-sage" : "h-3 w-3 text-sage"} />
							All pulled from your family plan.
						</p>
					</>
				) : variant === "proposal" ? (
					<>
						<div className="flex justify-end">
							<p className={`m-0 max-w-[82%] rounded-2xl rounded-br-md bg-sage font-medium text-white ${bubble}`}>
								Move dentist to Friday
							</p>
						</div>
						<div className={`max-w-[90%] self-start rounded-2xl rounded-bl-md bg-oat-light text-espresso-75 ${bubble} ${reply}`}>
							I found it. Here&rsquo;s the change for you to review.
						</div>
						<ScreenshotProposal kind="update" large={large} />
						<p className={`m-auto mt-0 flex items-center justify-center gap-1.5 text-center text-espresso-50 ${large ? "text-xs" : "text-[10px]"}`}>
							<Check className={large ? "h-3.5 w-3.5 text-sage" : "h-3 w-3 text-sage"} />
							Nothing saves until you confirm.
						</p>
					</>
				) : (
					<>
						<div className="flex justify-end">
							<p className={`m-0 max-w-[86%] rounded-2xl rounded-br-md bg-sage font-medium text-white ${bubble}`}>
								Add: pay school fees Friday
							</p>
						</div>
						<div className={`max-w-[90%] self-start rounded-2xl rounded-bl-md bg-oat-light text-espresso-75 ${bubble} ${reply}`}>
							I&rsquo;ve turned that into a dated to-do. Does this look right?
						</div>
						<ScreenshotProposal kind="create" large={large} />
						<p className={`m-auto mt-0 text-center text-espresso-50 ${large ? "text-xs" : "text-[10px]"}`}>
							Plain words in. Family plan out.
						</p>
					</>
				)}
			</div>

			<ScreenshotComposer large={large} />
		</div>
	);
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
		<li className="group flex items-start gap-3 rounded-lg border border-oat bg-cream px-3 py-2">
			<p className="m-0 flex-1 text-sm leading-snug text-espresso">{text}</p>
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
				{isCopied ? (
					<>
						<Check className="h-3 w-3" />
						Copied
					</>
				) : (
					<>
						<Copy className="h-3 w-3" />
						Copy
					</>
				)}
			</button>
		</li>
	);
}

export function CopyBlock({ copy }: { copy: AdCopy }) {
	const [copiedId, setCopiedId] = useState<string | null>(null);

	const handleCopy = (id: string, text: string) => {
		void navigator.clipboard.writeText(text);
		setCopiedId(id);
		window.setTimeout(() => {
			setCopiedId((current) => (current === id ? null : current));
		}, 1500);
	};

	return (
		<div className="space-y-5">
			<section>
				<h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					Primary text · {copy.primaryText.length} variants
				</h3>
				<ul className="m-0 list-none space-y-2 p-0">
					{copy.primaryText.map((text, i) => (
						<CopyRow
							key={i}
							id={`primary-${i}`}
							text={text}
							copiedId={copiedId}
							onCopy={handleCopy}
						/>
					))}
				</ul>
			</section>

			<section>
				<h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					Headline · {copy.headline.length} variants
				</h3>
				<ul className="m-0 list-none space-y-2 p-0">
					{copy.headline.map((text, i) => (
						<CopyRow
							key={i}
							id={`headline-${i}`}
							text={text}
							copiedId={copiedId}
							onCopy={handleCopy}
						/>
					))}
				</ul>
			</section>

			<section>
				<h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					Description
				</h3>
				<ul className="m-0 list-none space-y-2 p-0">
					<CopyRow
						id="description"
						text={copy.description}
						copiedId={copiedId}
						onCopy={handleCopy}
					/>
				</ul>
			</section>

			<section>
				<h3 className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					CTA
				</h3>
				<ul className="m-0 list-none space-y-2 p-0">
					<CopyRow
						id="cta"
						text={copy.cta}
						copiedId={copiedId}
						onCopy={handleCopy}
					/>
				</ul>
			</section>
		</div>
	);
}
