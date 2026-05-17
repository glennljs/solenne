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
import { useState, type ReactNode } from "react";

/**
 * Dev-only page for screenshotting Facebook ad creatives.
 * Not pre-rendered, not linked from anywhere. Visit /ads in dev.
 *
 * Each ad has three aspect-ratio variants rendered at exact pixel dimensions
 * so a screenshot of the framed element is upload-ready.
 */

type FormatId = "1x1" | "9x16" | "1.91x1";

type FormatMeta = {
	id: FormatId;
	label: string;
	short: string;
	width: number;
	height: number;
};

const FORMATS: FormatMeta[] = [
	{ id: "1x1", label: "1:1 Square (Feed)", short: "1:1", width: 1080, height: 1080 },
	{ id: "9x16", label: "9:16 Vertical (Stories/Reels)", short: "9:16", width: 1080, height: 1920 },
	{ id: "1.91x1", label: "1.91:1 Horizontal (Link/Feed)", short: "1.91:1", width: 1200, height: 628 },
];

type AdCopy = {
	primaryText: string[];
	headline: string[];
	description: string;
	cta: string;
};

type AdMeta = {
	id: string;
	label: string;
	angle: string;
	copy: AdCopy;
};

const ads: AdMeta[] = [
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
			description: "Free for early households",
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
				"The 'I thought you were handling it' text is the leading cause of coparenting frustration. Solenne assigns every school task to Mom, Dad, or both — one shared list, real-time sync, no more 7am surprises.",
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
				"We built Solenne so the onboarding is shorter than reading the school newsletter. Forward an email. Get a family calendar. No credit card.",
			],
			headline: [
				"School emails → family calendar",
				"Setup is one step: forward",
				"Two minutes. No credit card.",
				"Three steps. That's it.",
				"From email to calendar, automatically",
			],
			description: "2-minute setup. No credit card.",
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
				"If your current system is 'screenshot the email and hope,' Solenne is the upgrade. Reads attachments. Assigns tasks. Sends reminders. Free while we're early.",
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
			description: "Free for early households",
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
];

function AdFrame({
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

function CtaButton({
	label = "Try Solenne — free",
	size = "lg",
}: {
	label?: string;
	size?: "sm" | "md" | "lg";
}) {
	const sizing =
		size === "lg"
			? "px-7 py-4 text-xl"
			: size === "md"
				? "px-5 py-3 text-base"
				: "px-4 py-2.5 text-sm";
	const iconSize = size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
	return (
		<div
			className={`inline-flex items-center gap-2 rounded-2xl bg-sage font-medium text-white shadow-md ${sizing}`}
		>
			{label}
			<ArrowRight className={iconSize} strokeWidth={2.25} />
		</div>
	);
}

/* ============================================================
   AD 1 — "Picture day was yesterday."
   ============================================================ */
function PictureDay_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-6 inline-flex w-fit items-center gap-3 rounded-2xl border border-oat bg-surface px-5 py-3 shadow-sm">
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
						Buried on page 3 of the newsletter
					</span>
				</div>
			</div>
			<div className="mt-8 flex-1">
				<h1 className="font-display text-[78px] font-medium leading-[0.96] tracking-tight text-espresso">
					Picture day
					<br />
					was yesterday.
				</h1>
				<p className="mt-5 font-display text-2xl italic leading-snug text-espresso-50">
					She wore the soccer practice shirt.
				</p>
			</div>
			<div className="flex items-end justify-between gap-8">
				<p className="max-w-sm text-lg leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so dates never slip past.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

function PictureDay_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-16 inline-flex w-fit items-center gap-3 rounded-2xl border border-oat bg-surface px-5 py-3 shadow-sm">
				<div className="flex h-14 w-14 flex-col items-center justify-center rounded-lg bg-type-event/10">
					<span className="text-[11px] font-medium uppercase tracking-wider text-type-event">
						Oct
					</span>
					<span className="-mt-1 font-display text-3xl font-semibold leading-none text-type-event">
						17
					</span>
				</div>
				<div className="flex flex-col">
					<span className="text-lg font-medium text-espresso">
						Picture Day · Lincoln Elementary
					</span>
					<span className="text-base text-espresso-50">
						Buried on page 3 of the newsletter
					</span>
				</div>
			</div>
			<div className="mt-16 flex flex-1 flex-col justify-center">
				<h1 className="font-display text-[140px] font-medium leading-[0.94] tracking-tight text-espresso">
					Picture day
					<br />
					was
					<br />
					yesterday.
				</h1>
				<p className="mt-12 font-display text-5xl italic leading-snug text-espresso-50">
					She wore the
					<br />
					soccer practice shirt.
				</p>
			</div>
			<div className="flex flex-col gap-6">
				<p className="max-w-xl text-2xl leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so the dates, forms, and fees never slip past you.
				</p>
				<CtaButton />
			</div>
		</div>
	);
}

function PictureDay_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-12 py-10">
			<div className="flex flex-1 flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[64px] font-medium leading-[0.96] tracking-tight text-espresso">
					Picture day
					<br />
					was yesterday.
				</h1>
				<p className="font-display text-lg italic text-espresso-50">
					She wore the soccer practice shirt.
				</p>
			</div>
			<div className="flex w-[440px] flex-col items-stretch justify-between border-l border-oat pl-8">
				<div className="inline-flex items-center gap-3 rounded-2xl border border-oat bg-surface px-4 py-3 shadow-sm">
					<div className="flex h-12 w-12 flex-col items-center justify-center rounded-lg bg-type-event/10">
						<span className="text-[10px] font-medium uppercase tracking-wider text-type-event">
							Oct
						</span>
						<span className="-mt-1 font-display text-2xl font-semibold leading-none text-type-event">
							17
						</span>
					</div>
					<div className="flex min-w-0 flex-col">
						<span className="text-sm font-medium text-espresso">Picture Day</span>
						<span className="truncate text-xs text-espresso-50">
							Lincoln Elementary newsletter, page 3
						</span>
					</div>
				</div>
				<p className="text-base leading-snug text-espresso-75">
					Solenne reads school emails, flyers, and PDFs — so dates never slip past.
				</p>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 2 — Buried paragraph
   ============================================================ */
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

function BuriedParagraph_Square() {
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

function BuriedParagraph_Vertical() {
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

function BuriedParagraph_Horizontal() {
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

/* ============================================================
   AD 3 — iMessage
   ============================================================ */
function IMessageBubbles({ scale = "md" }: { scale?: "sm" | "md" | "lg" }) {
	const bubbles: { who: "them" | "me"; text: string }[] = [
		{ who: "them", text: "did you sign Maya's permission slip??" },
		{ who: "me", text: "I thought YOU were doing it 😬" },
		{ who: "them", text: "field trip is TODAY" },
		{ who: "me", text: "..." },
	];
	const text = scale === "lg" ? "text-[28px]" : scale === "md" ? "text-[22px]" : "text-base";
	const pad = scale === "lg" ? "px-6 py-4" : scale === "md" ? "px-5 py-3" : "px-4 py-2.5";
	return (
		<div className="flex flex-col gap-2.5">
			{bubbles.map((b, i) => (
				<div
					key={i}
					className={`flex ${b.who === "me" ? "justify-end" : "justify-start"}`}
				>
					<div
						className={`max-w-[80%] rounded-3xl leading-snug ${pad} ${text} ${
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
	);
}

function IMessage_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-10 pt-10">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-sm font-medium text-espresso-50">For coparents</span>
			</div>
			<h1 className="mt-5 font-display text-[44px] font-medium leading-[1.02] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">"I thought you were handling it"</span>{" "}
				texts.
			</h1>
			<div className="mt-5 flex-1 rounded-[2rem] border border-oat bg-surface p-5 shadow-lg">
				<div className="mx-auto mb-3 flex flex-col items-center gap-1">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat text-sm font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-xs font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="sm" />
			</div>
			<div className="mt-5 flex items-end justify-between gap-6">
				<div className="flex flex-col gap-1.5">
					<div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sage-light px-3 py-1 text-xs font-medium text-sage-dark">
						<CheckCircle2 className="h-3.5 w-3.5" />
						One shared list. Both phones in sync.
					</div>
					<p className="max-w-xs text-sm leading-snug text-espresso-75">
						Solenne assigns every form, fee, and pickup to the right parent.
					</p>
				</div>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

function IMessage_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-16 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="text-base font-medium text-espresso-50">For coparents</span>
			</div>
			<h1 className="mt-12 font-display text-[72px] font-medium leading-[1.05] tracking-tight text-espresso">
				Stop the{" "}
				<span className="italic text-sage">
					"I thought you were handling it"
				</span>{" "}
				texts.
			</h1>
			<div className="mt-12 flex-1 rounded-[2.5rem] border border-oat bg-surface p-8 shadow-lg">
				<div className="mb-6 flex flex-col items-center gap-2">
					<div className="flex h-16 w-16 items-center justify-center rounded-full bg-oat text-xl font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-base font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="lg" />
			</div>
			<div className="mt-12 flex flex-col gap-5">
				<div className="inline-flex w-fit items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-base font-medium text-sage-dark">
					<CheckCircle2 className="h-5 w-5" />
					One shared list. Both phones in sync.
				</div>
				<div className="flex items-end justify-between gap-6">
					<p className="max-w-md text-xl leading-snug text-espresso-75">
						Solenne assigns every form, fee, and pickup to the right parent.
					</p>
					<CtaButton />
				</div>
			</div>
		</div>
	);
}

function IMessage_Horizontal() {
	return (
		<div className="flex h-full w-full bg-cream px-10 py-8">
			<div className="flex w-[480px] flex-col justify-between pr-8">
				<Wordmark size="sm" />
				<h1 className="font-display text-[38px] font-medium leading-[1.0] tracking-tight text-espresso">
					Stop the{" "}
					<span className="italic text-sage">"I thought you were handling it"</span>{" "}
					texts.
				</h1>
				<div className="flex items-end justify-between gap-3">
					<p className="text-sm leading-snug text-espresso-75">
						One shared list. Both phones in sync.
					</p>
					<CtaButton size="sm" />
				</div>
			</div>
			<div className="flex-1 rounded-3xl border border-oat bg-surface p-5 shadow-lg">
				<div className="mb-3 flex flex-col items-center gap-1">
					<div className="flex h-10 w-10 items-center justify-center rounded-full bg-oat text-sm font-medium text-espresso-75">
						D
					</div>
					<p className="m-0 text-xs font-medium text-espresso">Dad</p>
				</div>
				<IMessageBubbles scale="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 4 — Even the flyer
   ============================================================ */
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

function EvenTheFlyer_Square() {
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

function EvenTheFlyer_Vertical() {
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

function EvenTheFlyer_Horizontal() {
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

/* ============================================================
   AD 5 — Inbox chaos → family clarity
   ============================================================ */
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

function InboxToCalendar_Square() {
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

function InboxToCalendar_Vertical() {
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

function InboxToCalendar_Horizontal() {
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

/* ============================================================
   AD 6 — How it works in 3 steps
   ============================================================ */
const THREE_STEPS = [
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

function ThreeSteps_Square() {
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
				{THREE_STEPS.map((step) => (
					<div
						key={step.n}
						className="relative flex flex-col rounded-2xl border border-oat bg-surface p-5 shadow-md"
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-sm font-bold text-sage">{step.n}</span>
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

function ThreeSteps_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-12">
				<p className="m-0 text-base font-semibold uppercase tracking-[0.2em] text-sage">
					How Solenne works
				</p>
				<h1 className="m-0 mt-4 font-display text-[88px] font-medium leading-[0.98] tracking-tight text-espresso">
					School emails →
					<br />
					<span className="text-sage">
						your family
						<br />
						calendar.
					</span>
				</h1>
			</div>
			<div className="mt-14 flex flex-1 flex-col gap-6">
				{THREE_STEPS.map((step, i) => (
					<div
						key={step.n}
						className="relative flex items-start gap-5 rounded-2xl border border-oat bg-surface p-7 shadow-md"
					>
						<div
							className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${step.accent}`}
						>
							<step.icon className="h-8 w-8" />
						</div>
						<div className="flex-1">
							<span className="font-mono text-sm font-bold text-sage">{step.n}</span>
							<h3 className="m-0 mt-1 font-display text-3xl font-medium leading-tight text-espresso">
								{step.title}
							</h3>
							<p className="m-0 mt-2 text-lg leading-snug text-espresso-50">
								{step.body}
							</p>
						</div>
						{i < THREE_STEPS.length - 1 && (
							<div className="absolute -bottom-5 left-12 z-10 rounded-full bg-cream p-1.5 shadow-sm">
								<ArrowRight className="h-5 w-5 rotate-90 text-sage" strokeWidth={2.25} />
							</div>
						)}
					</div>
				))}
			</div>
			<div className="mt-14 flex items-center justify-between gap-6">
				<div className="flex flex-col gap-2">
					<div className="inline-flex w-fit items-center gap-2 rounded-full bg-sage-light px-3 py-1.5 text-sm font-medium text-sage-dark">
						<Zap className="h-4 w-4" />
						2-minute setup
					</div>
					<div className="inline-flex w-fit items-center gap-2 rounded-full bg-oat-light px-3 py-1.5 text-sm font-medium text-espresso-75">
						<CheckCircle2 className="h-4 w-4" />
						No credit card
					</div>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

function ThreeSteps_Horizontal() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-10 py-8">
			<div className="flex items-center justify-between">
				<Wordmark size="sm" />
				<span className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">
					How Solenne works
				</span>
			</div>
			<div className="mt-4 grid flex-1 grid-cols-3 gap-3">
				{THREE_STEPS.map((step) => (
					<div
						key={step.n}
						className="flex flex-col rounded-2xl border border-oat bg-surface p-4 shadow-md"
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-xs font-bold text-sage">{step.n}</span>
							<div
								className={`flex h-8 w-8 items-center justify-center rounded-lg ${step.accent}`}
							>
								<step.icon className="h-4 w-4" />
							</div>
						</div>
						<h3 className="m-0 mt-3 font-display text-base font-medium leading-tight text-espresso">
							{step.title}
						</h3>
						<p className="m-0 mt-1 text-[11px] leading-snug text-espresso-50">
							{step.body}
						</p>
					</div>
				))}
			</div>
			<div className="mt-4 flex items-end justify-between gap-4">
				<h2 className="m-0 font-display text-2xl font-medium leading-tight text-espresso">
					School emails → <span className="text-sage">family calendar.</span>
				</h2>
				<CtaButton size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 7 — One email, six items
   ============================================================ */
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

function OneEmail_Square() {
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

function OneEmail_Vertical() {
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

function OneEmail_Horizontal() {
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

/* ============================================================
   AD 8 — Feature grid
   ============================================================ */
const FEATURES = [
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

function FeatureGrid_Square() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-12 pb-12 pt-12">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-5">
				<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
					Built for parents who are over it
				</p>
				<h1 className="m-0 mt-2 font-display text-[44px] font-medium leading-[1.0] tracking-tight text-espresso">
					Everything school emails hide —
					<br />
					<span className="text-sage">in one shared place.</span>
				</h1>
			</div>
			<div className="mt-6 grid flex-1 grid-cols-2 gap-4">
				{FEATURES.map((f, i) => (
					<div
						key={i}
						className="flex flex-col rounded-2xl border border-oat bg-surface p-5 shadow-md"
					>
						<div className={`flex h-11 w-11 items-center justify-center rounded-xl ${f.tone}`}>
							<f.icon className="h-5 w-5" strokeWidth={2} />
						</div>
						<h3 className="m-0 mt-3 font-display text-xl font-medium leading-tight text-espresso">
							{f.title}
						</h3>
						<p className="m-0 mt-1.5 text-[12px] leading-snug text-espresso-50">
							{f.body}
						</p>
					</div>
				))}
			</div>
			<div className="mt-6 flex items-end justify-between gap-6">
				<div className="flex items-center gap-2">
					<div className="flex -space-x-2">
						{[
							"bg-sage-light text-sage-dark",
							"bg-type-event/15 text-type-event",
							"bg-oat text-espresso-75",
						].map((cls, i) => (
							<div
								key={i}
								className={`flex h-7 w-7 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
							>
								<User className="h-3 w-3" />
							</div>
						))}
					</div>
					<span className="text-xs font-medium text-espresso-75">
						For the whole family
					</span>
				</div>
				<CtaButton size="md" />
			</div>
		</div>
	);
}

function FeatureGrid_Vertical() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-14 pb-20 pt-16">
			<div className="flex items-center justify-between">
				<Wordmark size="md" />
				<span className="rounded-full bg-sage-light px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-sage-dark">
					Free for early households
				</span>
			</div>
			<div className="mt-12">
				<p className="m-0 text-base font-semibold uppercase tracking-[0.2em] text-sage">
					Built for parents who are over it
				</p>
				<h1 className="m-0 mt-4 font-display text-[78px] font-medium leading-[0.98] tracking-tight text-espresso">
					Everything school
					<br />
					emails hide —
					<br />
					<span className="text-sage">
						in one
						<br />
						shared place.
					</span>
				</h1>
			</div>
			<div className="mt-14 flex flex-1 flex-col gap-5">
				{FEATURES.map((f, i) => (
					<div
						key={i}
						className="flex items-start gap-5 rounded-2xl border border-oat bg-surface p-7 shadow-md"
					>
						<div
							className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${f.tone}`}
						>
							<f.icon className="h-7 w-7" strokeWidth={2} />
						</div>
						<div className="flex-1">
							<h3 className="m-0 font-display text-3xl font-medium leading-tight text-espresso">
								{f.title}
							</h3>
							<p className="m-0 mt-2 text-lg leading-snug text-espresso-50">
								{f.body}
							</p>
						</div>
					</div>
				))}
			</div>
			<div className="mt-12 flex items-end justify-between gap-6">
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
									className={`flex h-10 w-10 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
								>
									<User className="h-4 w-4" />
								</div>
							))}
						</div>
						<span className="text-base font-medium text-espresso-75">
							For the whole family
						</span>
					</div>
				</div>
				<CtaButton />
			</div>
		</div>
	);
}

function FeatureGrid_Horizontal() {
	return (
		<div className="flex h-full w-full flex-col bg-cream px-10 py-8">
			<div className="flex items-center justify-between">
				<Wordmark size="sm" />
				<span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-sage">
					Built for parents who are over it
				</span>
			</div>
			<h1 className="mt-2 font-display text-3xl font-medium leading-tight text-espresso">
				Everything school emails hide —{" "}
				<span className="text-sage">in one shared place.</span>
			</h1>
			<div className="mt-3 grid flex-1 grid-cols-4 gap-3">
				{FEATURES.map((f, i) => (
					<div
						key={i}
						className="flex flex-col rounded-2xl border border-oat bg-surface p-3 shadow-md"
					>
						<div className={`flex h-9 w-9 items-center justify-center rounded-lg ${f.tone}`}>
							<f.icon className="h-4 w-4" strokeWidth={2} />
						</div>
						<h3 className="m-0 mt-2 font-display text-sm font-medium leading-tight text-espresso">
							{f.title}
						</h3>
						<p className="m-0 mt-1 text-[10px] leading-snug text-espresso-50">
							{f.body}
						</p>
					</div>
				))}
			</div>
			<div className="mt-3 flex items-end justify-between gap-4">
				<div className="flex items-center gap-2">
					<div className="flex -space-x-2">
						{[
							"bg-sage-light text-sage-dark",
							"bg-type-event/15 text-type-event",
							"bg-oat text-espresso-75",
						].map((cls, i) => (
							<div
								key={i}
								className={`flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-cream ${cls}`}
							>
								<User className="h-3 w-3" />
							</div>
						))}
					</div>
					<span className="text-xs font-medium text-espresso-75">
						For the whole family
					</span>
				</div>
				<CtaButton size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 9 — Master's degree
   ============================================================ */
function MastersDegree_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-16">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[64px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					I have a master's degree.
				</p>
				<p className="m-0 mt-8 font-display text-[48px] font-light italic leading-[1.1] tracking-tight text-espresso-50">
					I do not know what
					<br />
					is in my child's backpack.
				</p>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-5">
				<p className="m-0 font-display text-sm italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

function MastersDegree_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-24">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[110px] font-medium italic leading-[1.02] tracking-tight text-espresso">
					I have a
					<br />
					master's
					<br />
					degree.
				</p>
				<p className="m-0 mt-16 font-display text-[78px] font-light italic leading-[1.08] tracking-tight text-espresso-50">
					I do not
					<br />
					know what
					<br />
					is in my
					<br />
					child's
					<br />
					backpack.
				</p>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-8">
				<p className="m-0 font-display text-lg italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<Wordmark size="md" />
			</div>
		</div>
	);
}

function MastersDegree_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 py-10">
			<div className="flex-1 flex flex-col justify-center">
				<p className="m-0 font-display text-[48px] font-medium italic leading-[1.05] tracking-tight text-espresso">
					I have a master's degree.
				</p>
				<p className="m-0 mt-4 font-display text-[34px] font-light italic leading-[1.1] tracking-tight text-espresso-50">
					I do not know what is in my child's backpack.
				</p>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-4">
				<p className="m-0 font-display text-xs italic text-espresso-50">
					— a working parent, somewhere
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 10 — 1,247 words
   ============================================================ */
function Words1247_Square() {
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

function Words1247_Vertical() {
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
			<div className="flex items-center justify-between border-t border-oat pt-8">
				<p className="m-0 text-lg text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<Wordmark size="md" />
			</div>
		</div>
	);
}

function Words1247_Horizontal() {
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
			<div className="flex items-center justify-between border-t border-oat pt-4">
				<p className="m-0 text-xs text-espresso-50">
					We read every line. So you don't have to.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 11 — Statistically / Spiritually
   ============================================================ */
function StatisticallySpiritually_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-16">
			<div className="flex-1 flex flex-col justify-center gap-10">
				<div>
					<p className="m-0 font-mono text-[12px] font-semibold uppercase tracking-[0.22em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-3 font-display text-[52px] font-medium leading-[1.05] tracking-tight text-espresso">
						I have signed every
						<br />
						permission slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-[12px] font-semibold uppercase tracking-[0.22em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-3 font-display text-[52px] font-medium italic leading-[1.05] tracking-tight text-espresso-50">
						I have signed
						<br />
						zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-5">
				<p className="m-0 text-sm text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

function StatisticallySpiritually_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-24">
			<div className="flex flex-1 flex-col justify-center gap-20">
				<div>
					<p className="m-0 font-mono text-base font-semibold uppercase tracking-[0.25em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-6 font-display text-[88px] font-medium leading-[1.02] tracking-tight text-espresso">
						I have signed
						<br />
						every permission
						<br />
						slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-base font-semibold uppercase tracking-[0.25em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-6 font-display text-[88px] font-medium italic leading-[1.02] tracking-tight text-espresso-50">
						I have
						<br />
						signed
						<br />
						zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-8">
				<p className="m-0 text-lg text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<Wordmark size="md" />
			</div>
		</div>
	);
}

function StatisticallySpiritually_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-14 py-8">
			<div className="grid flex-1 grid-cols-2 items-center gap-10">
				<div>
					<p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-sage">
						Statistically
					</p>
					<p className="m-0 mt-2 font-display text-[30px] font-medium leading-[1.08] tracking-tight text-espresso">
						I have signed every permission slip this year.
					</p>
				</div>
				<div>
					<p className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-type-deadline">
						Spiritually
					</p>
					<p className="m-0 mt-2 font-display text-[30px] font-medium italic leading-[1.08] tracking-tight text-espresso-50">
						I have signed zero.
					</p>
				</div>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-4">
				<p className="m-0 text-xs text-espresso-50">
					Solenne catches them before they're due.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   AD 12 — Field trip day
   ============================================================ */
function FieldTripDay_Square() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-16 pb-12 pt-14">
			<div className="flex items-center gap-2 text-espresso-50">
				<span className="h-2 w-2 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-sm tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center">
				<p className="m-0 font-display text-[54px] font-medium leading-[1.05] tracking-tight text-espresso-50">
					My kid asked
					<br />
					if it was field trip day
					<br />
					this morning.
				</p>
				<p className="m-0 mt-8 font-display text-[54px] font-medium italic leading-[1.05] tracking-tight text-espresso">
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

function FieldTripDay_Vertical() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-20 pb-20 pt-20">
			<div className="flex items-center gap-3 text-espresso-50">
				<span className="h-3 w-3 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-lg tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center">
				<p className="m-0 font-display text-[88px] font-medium leading-[1.02] tracking-tight text-espresso-50">
					My kid asked
					<br />
					if it was
					<br />
					field trip day
					<br />
					this morning.
				</p>
				<p className="m-0 mt-16 font-display text-[88px] font-medium italic leading-[1.02] tracking-tight text-espresso">
					It <span className="text-sage">was</span>
					<br />
					field trip day
					<br />
					this morning.
				</p>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-8">
				<p className="m-0 font-display text-2xl italic text-espresso-50">
					Never again.
				</p>
				<Wordmark size="md" />
			</div>
		</div>
	);
}

function FieldTripDay_Horizontal() {
	return (
		<div className="relative flex h-full w-full flex-col bg-cream px-14 py-8">
			<div className="flex items-center gap-2 text-espresso-50">
				<span className="h-2 w-2 rounded-full bg-type-deadline animate-pulse" />
				<span className="font-mono text-xs tracking-wider">
					7:43 AM · Tuesday
				</span>
			</div>
			<div className="flex flex-1 flex-col justify-center gap-3">
				<p className="m-0 font-display text-[34px] font-medium leading-[1.1] tracking-tight text-espresso-50">
					My kid asked if it was field trip day this morning.
				</p>
				<p className="m-0 font-display text-[34px] font-medium italic leading-[1.1] tracking-tight text-espresso">
					It <span className="text-sage">was</span> field trip day this morning.
				</p>
			</div>
			<div className="flex items-center justify-between border-t border-oat pt-4">
				<p className="m-0 font-display text-xs italic text-espresso-50">
					Never again.
				</p>
				<Wordmark size="sm" />
			</div>
		</div>
	);
}

/* ============================================================
   FB ad copy block (dev reference)
   ============================================================ */
function CopyButton({ value }: { value: string }) {
	const [copied, setCopied] = useState(false);
	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
			setTimeout(() => setCopied(false), 1200);
		} catch {
			/* clipboard unavailable */
		}
	};
	return (
		<button
			type="button"
			onClick={handleCopy}
			className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium text-sage-dark hover:bg-sage-light"
		>
			{copied ? "Copied" : "Copy"}
		</button>
	);
}

function CopyField({ label, value }: { label: string; value: string }) {
	return (
		<div className="flex flex-col gap-1.5 rounded-xl border border-oat bg-cream px-4 py-3">
			<div className="flex items-center justify-between">
				<span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					{label}
				</span>
				<CopyButton value={value} />
			</div>
			<p className="m-0 whitespace-pre-wrap text-sm leading-snug text-espresso">
				{value}
			</p>
		</div>
	);
}

function VariantList({
	label,
	variants,
	showCharCount = false,
}: {
	label: string;
	variants: string[];
	showCharCount?: boolean;
}) {
	return (
		<div className="rounded-xl border border-oat bg-cream px-4 py-3">
			<div className="flex items-center justify-between">
				<span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
					{label} · {variants.length} variants
				</span>
			</div>
			<ol className="m-0 mt-2.5 flex list-none flex-col gap-2 p-0">
				{variants.map((v, i) => (
					<li
						key={i}
						className="flex items-start gap-3 rounded-lg border border-oat/70 bg-surface px-3 py-2.5"
					>
						<span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage-light text-[10px] font-semibold text-sage-dark">
							{i + 1}
						</span>
						<p className="m-0 flex-1 whitespace-pre-wrap text-sm leading-snug text-espresso">
							{v}
						</p>
						<div className="flex shrink-0 flex-col items-end gap-1">
							<CopyButton value={v} />
							{showCharCount && (
								<span className="font-mono text-[9px] text-espresso-50">
									{v.length} ch
								</span>
							)}
						</div>
					</li>
				))}
			</ol>
		</div>
	);
}

function CopyBlock({ copy }: { copy: AdCopy }) {
	return (
		<div className="rounded-2xl border border-oat bg-surface p-5 shadow-sm">
			<div className="flex items-center justify-between">
				<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
					Facebook ad copy
				</p>
				<span className="font-mono text-[10px] text-espresso-50">
					5 variants · primary text + headline
				</span>
			</div>
			<div className="mt-4 flex flex-col gap-3">
				<VariantList
					label="Primary Text"
					variants={copy.primaryText}
					showCharCount
				/>
				<VariantList label="Headline" variants={copy.headline} showCharCount />
				<div className="grid gap-3 md:grid-cols-2">
					<CopyField label="Description" value={copy.description} />
					<CopyField label="CTA Button" value={copy.cta} />
				</div>
			</div>
		</div>
	);
}

/* ============================================================
   Renderer map
   ============================================================ */
type AdRenderers = Record<FormatId, () => ReactNode>;

const adRenderers: Record<string, AdRenderers> = {
	"picture-day": {
		"1x1": PictureDay_Square,
		"9x16": PictureDay_Vertical,
		"1.91x1": PictureDay_Horizontal,
	},
	"buried-paragraph": {
		"1x1": BuriedParagraph_Square,
		"9x16": BuriedParagraph_Vertical,
		"1.91x1": BuriedParagraph_Horizontal,
	},
	imessage: {
		"1x1": IMessage_Square,
		"9x16": IMessage_Vertical,
		"1.91x1": IMessage_Horizontal,
	},
	"even-the-flyer": {
		"1x1": EvenTheFlyer_Square,
		"9x16": EvenTheFlyer_Vertical,
		"1.91x1": EvenTheFlyer_Horizontal,
	},
	"inbox-to-calendar": {
		"1x1": InboxToCalendar_Square,
		"9x16": InboxToCalendar_Vertical,
		"1.91x1": InboxToCalendar_Horizontal,
	},
	"three-steps": {
		"1x1": ThreeSteps_Square,
		"9x16": ThreeSteps_Vertical,
		"1.91x1": ThreeSteps_Horizontal,
	},
	"one-email": {
		"1x1": OneEmail_Square,
		"9x16": OneEmail_Vertical,
		"1.91x1": OneEmail_Horizontal,
	},
	"feature-grid": {
		"1x1": FeatureGrid_Square,
		"9x16": FeatureGrid_Vertical,
		"1.91x1": FeatureGrid_Horizontal,
	},
	"masters-degree": {
		"1x1": MastersDegree_Square,
		"9x16": MastersDegree_Vertical,
		"1.91x1": MastersDegree_Horizontal,
	},
	"1247-words": {
		"1x1": Words1247_Square,
		"9x16": Words1247_Vertical,
		"1.91x1": Words1247_Horizontal,
	},
	"statistically-spiritually": {
		"1x1": StatisticallySpiritually_Square,
		"9x16": StatisticallySpiritually_Vertical,
		"1.91x1": StatisticallySpiritually_Horizontal,
	},
	"field-trip-day": {
		"1x1": FieldTripDay_Square,
		"9x16": FieldTripDay_Vertical,
		"1.91x1": FieldTripDay_Horizontal,
	},
};

export function AdsPage() {
	const [activeId, setActiveId] = useState<string>(ads[0].id);
	const activeAd = ads.find((a) => a.id === activeId) ?? ads[0];
	const renderers = adRenderers[activeAd.id];

	return (
		<div className="min-h-screen bg-[#F0EDE7]">
			<div className="flex min-h-screen">
				{/* Sidebar */}
				<aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-oat bg-cream px-5 py-8">
					<div>
						<p className="m-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-50">
							Dev only
						</p>
						<h1 className="m-0 mt-1 font-display text-xl font-medium tracking-tight text-espresso">
							Ad creatives
						</h1>
						<p className="m-0 mt-2 text-xs leading-snug text-espresso-50">
							Three formats per ad — square, vertical, horizontal.
						</p>
					</div>
					<nav className="mt-6 flex flex-1 flex-col gap-1 overflow-y-auto">
						{ads.map((ad) => {
							const isActive = ad.id === activeId;
							return (
								<button
									key={ad.id}
									type="button"
									onClick={() => setActiveId(ad.id)}
									className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
										isActive
											? "border-sage/40 bg-sage-light text-sage-dark"
											: "border-transparent bg-transparent text-espresso hover:bg-oat-light"
									}`}
								>
									<span className="text-[11px] font-mono font-semibold uppercase tracking-wider opacity-70">
										{ad.label}
									</span>
									<span className="mt-0.5 text-sm font-medium leading-snug">
										{ad.angle}
									</span>
								</button>
							);
						})}
					</nav>
					<p className="mt-6 text-[11px] leading-snug text-espresso-50">
						Tip: in DevTools, right-click a framed element → "Capture node screenshot" for an upload-ready PNG.
					</p>
				</aside>

				{/* Detail */}
				<main className="flex-1 overflow-x-auto">
					<div className="mx-auto max-w-[1280px] px-10 py-12">
						<header className="mb-10">
							<p className="m-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage">
								{activeAd.label}
							</p>
							<h2 className="m-0 mt-2 font-display text-3xl font-medium tracking-tight text-espresso">
								{activeAd.angle}
							</h2>
							<div className="mt-4 flex flex-wrap gap-2">
								{FORMATS.map((f) => (
									<a
										key={f.id}
										href={`#${activeAd.id}-${f.id}`}
										className="rounded-full border border-oat bg-cream px-3 py-1.5 text-xs font-medium text-espresso-75 no-underline hover:bg-sage-light hover:text-sage-dark"
									>
										{f.short} · {f.width}×{f.height}
									</a>
								))}
							</div>
							<div className="mt-6">
								<CopyBlock copy={activeAd.copy} />
							</div>
						</header>

						<div className="space-y-16">
							{FORMATS.map((format) => {
								const Renderer = renderers?.[format.id];
								return (
									<section key={format.id}>
										<AdFrame adId={activeAd.id} format={format}>
											{Renderer ? <Renderer /> : null}
										</AdFrame>
									</section>
								);
							})}
						</div>

						<footer className="mt-20 text-center text-xs text-espresso-50">
							End of {activeAd.label} variants.
						</footer>
					</div>
				</main>
			</div>
		</div>
	);
}
