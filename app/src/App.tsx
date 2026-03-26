import { useCallback, useEffect, useRef, useState } from "react";

function Header() {
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 40);
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, []);

	return (
		<header
			className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-[5vw] py-4 transition-all duration-300 ${
				scrolled
					? "bg-light/85 shadow-[0_1px_0_rgba(0,0,0,0.06)] backdrop-blur-xl"
					: ""
			}`}
		>
			<span className="font-display text-xl font-bold tracking-tight text-text-on-light">
				Solenne
			</span>
			<a
				href="#waitlist"
				className="rounded-lg bg-accent px-7 py-3 font-display text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-accent-hover"
			>
				Join Waitlist
			</a>
		</header>
	);
}

function HeroAnimation() {
	return (
		<div className="relative">
			{/* Email chaos */}
			<div className="animate-[heroFadeIn_0.8s_ease-out] relative rounded-xl border border-card-border bg-white p-5 shadow-[0_24px_80px_rgba(0,0,0,0.08)] sm:p-6">
				<div className="absolute -top-4 -right-5 hidden animate-[float_4s_ease-in-out_infinite] rounded-lg border border-[rgba(37,211,102,0.2)] bg-[rgba(37,211,102,0.08)] px-3 py-2 font-mono text-[11px] text-[#1a9e4a] sm:block">
					WhatsApp · "pickup is 4:30 now"
				</div>
				<div className="absolute -bottom-3 -left-4 hidden animate-[float_4s_ease-in-out_infinite] rounded-lg border border-[rgba(239,68,68,0.2)] bg-[rgba(239,68,68,0.08)] px-3 py-2 font-mono text-[10px] text-[#dc2626] sm:block">
					⚠ Calendar conflict
				</div>
				<div className="mb-4 flex items-center gap-3 border-b border-card-border pb-4">
					<div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3b5998] to-[#4a90d9] font-display text-sm font-bold text-white">
						CM
					</div>
					<div className="min-w-0 flex-1">
						<div className="text-sm font-semibold text-text-on-light">
							Coach Mike
						</div>
						<div className="truncate text-xs text-muted">
							Re: Spring Soccer — Registration, Practice Schedule + Permission
							Form
						</div>
					</div>
				</div>
				<div className="space-y-2.5 text-[13px] leading-relaxed text-body-text/70">
					<p>
						Hi families! Quick update on spring soccer. Registration is due{" "}
						<strong className="text-body-text">
							this Friday April 4th
						</strong>{" "}
						— please fill out the attached form and return it to the office.{" "}
						<strong className="text-body-text">
							Practices start Monday April 7
						</strong>
						, Mon/Wed at 4pm on Field B.
					</p>
					<p>
						Your child will need shin guards, cleats, and a water bottle every
						practice. Also attached is the{" "}
						<strong className="text-body-text">
							permission slip
						</strong>{" "}
						for the April tournament — please sign and return ASAP. Let me know
						if you have any questions...
					</p>
				</div>
			</div>

			{/* Transform arrow */}
			<div className="flex animate-[heroFadeIn_0.8s_ease-out_0.3s_both] items-center justify-center gap-3 py-7">
				<div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
				<span className="whitespace-nowrap font-mono text-[11px] tracking-wide text-accent">
					forwarded to Solenne →
				</span>
				<div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
			</div>

			{/* Extracted cards */}
			<div className="flex flex-col gap-2.5">
				<ActionCard
					type="event"
					title="Soccer Practice starts Apr 7"
					meta="Mon/Wed 4pm · Field B · Liam"
				/>
				<ActionCard
					type="deadline"
					title="Registration due Fri Apr 4"
					meta="Return form to office · You"
				/>
				<ActionCard
					type="form"
					title="Permission slip needs signature"
					meta="Tournament · You"
				/>
				<ActionCard
					type="bring"
					title="Shin guards + water bottle"
					meta="Every practice · Liam"
				/>
			</div>
		</div>
	);
}

const typeColors: Record<string, string> = {
	event: "text-blue-600 bg-blue-50",
	deadline: "text-accent bg-accent/10",
	form: "text-amber-700 bg-amber-50",
	bring: "text-violet-600 bg-violet-50",
};

function ActionCard({
	type,
	title,
	meta,
}: {
	type: string;
	title: string;
	meta: string;
}) {
	const idx = ["event", "deadline", "form", "bring"].indexOf(type);
	const delay = `${0.5 + idx * 0.2}s`;

	return (
		<div
			className="flex animate-[cardSlideIn_0.5s_ease-out_both] items-center gap-3.5 rounded-[10px] border border-card-border bg-white p-4 shadow-sm transition-colors hover:border-accent/20"
			style={{ animationDelay: delay }}
		>
			<div className="min-w-0 flex-1">
				<div className="text-sm font-semibold leading-snug text-text-on-light">
					{title}
				</div>
				<div className="mt-1 font-mono text-xs text-muted">{meta}</div>
			</div>
			<span
				className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide ${typeColors[type]}`}
			>
				{type}
			</span>
		</div>
	);
}

function Hero() {
	return (
		<section className="relative flex min-h-dvh items-center overflow-hidden bg-light px-[5vw] pt-28 pb-20 sm:pt-32">
			<div className="mx-auto grid w-full max-w-[1200px] items-center gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
				<div>
					<div className="mb-8 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/8 px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-widest text-accent">
						<span className="size-1.5 animate-[pulse_2s_ease-in-out_infinite] rounded-full bg-accent" />
						Early Access · Waitlist Open
					</div>
					<h1 className="mb-7 font-display text-[clamp(40px,6vw,84px)] font-extrabold leading-[1.05] tracking-tighter text-text-on-light">
						<span className="block">Forward the chaos.</span>
						<span className="block">Everything lines up.</span>
					</h1>
					<p className="mb-10 max-w-md text-lg leading-relaxed text-body-text">
						Solenne turns your family's scattered emails, group chats, and
						activity updates into one clear household plan — automatically.
					</p>
					<div className="flex flex-col items-start gap-4">
						<a
							href="#waitlist"
							className="rounded-lg bg-accent px-10 py-4.5 font-display text-base font-semibold text-white shadow-[0_2px_12px_rgba(217,95,43,0.25)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_4px_20px_rgba(217,95,43,0.35)] sm:text-lg sm:px-12 sm:py-5"
						>
							Join the Waitlist
						</a>
						<a
							href="#how-it-works"
							className="text-sm text-muted transition-colors hover:text-text-on-light"
						>
							See how it works ↓
						</a>
						<span className="text-[13px] text-muted/60">
							No credit card. No app to download yet. Just your spot.
						</span>
					</div>
				</div>
				<HeroAnimation />
			</div>
		</section>
	);
}

function ProblemSection() {
	return (
		<section className="relative border-y border-card-border bg-[#f3f1ec] px-[5vw] py-[clamp(80px,10vw,160px)] text-center">
			<h2 className="mx-auto mb-12 font-display text-[clamp(28px,4vw,48px)] font-extrabold tracking-tight text-text-on-light">
				You're not disorganized. Your tools are.
			</h2>
			<div className="mb-12 flex flex-col gap-3">
				<p className="text-[clamp(16px,2vw,20px)] leading-relaxed text-body-text/70">
					The school email with the permission slip buried on page 3.
				</p>
				<p className="text-[clamp(16px,2vw,20px)] leading-relaxed text-body-text/70">
					The WhatsApp thread where the pickup changed at 2pm.
				</p>
				<p className="text-[clamp(16px,2vw,20px)] leading-relaxed text-body-text/70">
					The calendar event your partner added but never mentioned.
				</p>
			</div>
			<p className="mx-auto max-w-xl font-display text-[clamp(17px,2vw,22px)] font-semibold leading-relaxed text-accent">
				Solenne reads them all. Builds one plan. Tells the right person.
			</p>
		</section>
	);
}

function HowItWorks() {
	return (
		<section
			id="how-it-works"
			className="bg-light px-[5vw] py-[clamp(80px,10vw,160px)]"
		>
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-18 text-center font-display text-[clamp(28px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					One forward. Everything handled.
				</h2>

				<div className="mb-20 grid gap-10 sm:grid-cols-3 sm:gap-12">
					{[
						{
							num: "01",
							title: "Forward or connect",
							desc: "Connect your Gmail or Outlook — or just forward any family email to your Solenne address. No new habits required.",
						},
						{
							num: "02",
							title: "Solenne extracts everything",
							desc: "Events, deadlines, tasks, forms, payments, and items to bring — pulled from the message automatically.",
						},
						{
							num: "03",
							title: "Your household plan updates",
							desc: "Everything appears in one shared view, assigned to the right person, with reminders that fire when they should.",
						},
					].map((step) => (
						<div key={step.num} className="text-center">
							<div className="mb-5 font-display text-[64px] font-extrabold leading-none text-accent/12">
								{step.num}
							</div>
							<h3 className="mb-3 font-display text-xl font-bold text-text-on-light">
								{step.title}
							</h3>
							<p className="mx-auto max-w-xs text-[15px] leading-relaxed text-body-text">
								{step.desc}
							</p>
						</div>
					))}
				</div>

				{/* Demo */}
				<div className="grid gap-8 rounded-2xl border border-card-border bg-card-bg p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-9 lg:grid-cols-2">
					<div className="rounded-[10px] border border-card-border bg-[#fafaf8] p-6">
						<div className="mb-1 text-sm font-semibold text-text-on-light">
							Fwd: Swim Team — Spring Schedule, Meet Fees & Volunteer Sign-up
						</div>
						<div className="mb-4 text-xs text-muted">
							From: swimcoach@oakridge.org
						</div>
						<div className="space-y-2 text-[13px] leading-relaxed text-body-text">
							<p>
								Dear swim families, Spring season kicks off March 24! Practices
								are Tue/Thu 3:30-5pm at the Aquatic Center. Meet fees are
								$45/swimmer — due March 21 via the parent portal.
							</p>
							<p>
								We need 3 parent volunteers for the March 29 home meet (timing,
								registration desk, snack bar). Sign up here. Swimmers need CAPS,
								GOGGLES, and a TEAM SUIT by first practice. See you at the pool!
								— Coach Daniels
							</p>
						</div>
					</div>
					<div className="flex flex-col gap-2.5">
						<DemoCard
							type="Event"
							title="Swim Practice starts Mar 24"
							meta="Tue/Thu 3:30-5pm · Aquatic Center · Emma"
						/>
						<DemoCard
							type="Payment"
							title="Meet fees $45 due Mar 21"
							meta="Parent portal · You"
						/>
						<DemoCard
							type="Event"
							title="Home meet — Mar 29"
							meta="Volunteer needed · You"
						/>
						<DemoCard
							type="Bring"
							title="Cap, goggles, team suit"
							meta="By first practice · Emma"
						/>
					</div>
					<p className="font-mono text-xs text-muted sm:col-span-2 sm:text-center">
						Generated automatically. You review, assign, or dismiss.
					</p>
				</div>
			</div>
		</section>
	);
}

function DemoCard({
	type,
	title,
	meta,
}: {
	type: string;
	title: string;
	meta: string;
}) {
	return (
		<div className="rounded-lg border border-card-border border-l-[3px] border-l-accent bg-white p-3.5 px-4">
			<div className="mb-1 font-mono text-[10px] font-medium uppercase tracking-wide text-accent">
				{type}
			</div>
			<div className="text-sm font-semibold leading-snug text-text-on-light">
				{title}
			</div>
			<div className="mt-0.5 font-mono text-xs text-muted">{meta}</div>
		</div>
	);
}

function Features() {
	const features = [
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Calendar icon"
				>
					<rect x="6" y="8" width="28" height="24" rx="3" />
					<path d="M6 16h28M14 8v-3M26 8v-3M14 22h6M14 28h10" />
				</svg>
			),
			title: '"The Friday deadline you almost missed"',
			desc: "The permission slip was on page 3 of the school newsletter. Solenne pulled it out, created a task, and reminded you Thursday morning.",
			pill: "Forms & Deadlines",
		},
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Clock icon"
				>
					<path d="M20 8v12l8 4" />
					<circle cx="20" cy="20" r="14" />
					<path d="M30 30l4 4" strokeLinecap="round" />
				</svg>
			),
			title: '"The pickup that changed at 2pm"',
			desc: "The coach emailed an update. Solenne flagged the conflict, updated the calendar, and pinged your partner.",
			pill: "Change Detection",
		},
		{
			icon: (
				<svg
					className="mb-5 size-10 text-accent"
					viewBox="0 0 40 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.5"
					role="img"
					aria-label="Checklist icon"
				>
					<path d="M8 12h24M8 20h24M8 28h16" />
					<circle cx="32" cy="28" r="4" />
					<path d="M30 28l1.5 1.5 3-3" />
				</svg>
			),
			title: '"The week you didn\'t have to rebuild"',
			desc: "Monday started with a clear household plan. Tasks assigned. Reminders set. Nothing to copy, nothing to cross-reference.",
			pill: "Shared Household Plan",
		},
	];

	return (
		<section className="bg-light px-[5vw] py-[clamp(80px,10vw,160px)]">
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-18 text-center font-display text-[clamp(28px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					The stuff that falls through the cracks. Until now.
				</h2>
				<div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
					{features.map((f) => (
						<div
							key={f.pill}
							className="rounded-xl border border-card-border border-t-[3px] border-t-accent bg-card-bg p-7 transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(0,0,0,0.06)] sm:border-t-0 sm:border-l-[3px] sm:border-l-accent"
						>
							{f.icon}
							<h3 className="mb-3 font-display text-lg font-bold leading-snug text-text-on-light">
								{f.title}
							</h3>
							<p className="mb-4 text-[15px] leading-relaxed text-body-text">
								{f.desc}
							</p>
							<span className="inline-block rounded-full bg-accent/8 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-accent">
								{f.pill}
							</span>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}

function Testimonial({
	quote,
	name,
	context,
	color,
	initial,
}: {
	quote: string;
	name: string;
	context: string;
	color: string;
	initial: string;
}) {
	return (
		<div className="rounded-xl border border-card-border bg-white p-7 shadow-sm">
			<p className="mb-6 text-base italic leading-relaxed text-text-on-light">
				"{quote}"
			</p>
			<div className="flex items-center gap-3">
				<div
					className="flex size-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-white"
					style={{ background: color }}
				>
					{initial}
				</div>
				<div>
					<div className="text-sm font-semibold text-text-on-light">{name}</div>
					<div className="text-xs text-muted">{context}</div>
				</div>
			</div>
		</div>
	);
}

function SocialProof() {
	return (
		<section className="relative border-y border-card-border bg-[#f3f1ec] px-[5vw] py-[clamp(80px,10vw,160px)]">
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-18 text-center font-display text-[clamp(28px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					Parents who've seen it can't unsee it.
				</h2>
				<div className="mb-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					<Testimonial
						quote="I forwarded one school email and it just... built my whole April."
						name="Jamie"
						context="Mom of 3, Toronto"
						color="#D95F2B"
						initial="J"
					/>
					<Testimonial
						quote="My wife and I stopped texting 'did you see the email about swim team' six times a week."
						name="Marcus"
						context="Dad of 2, Austin"
						color="#3b82f6"
						initial="M"
					/>
					<Testimonial
						quote="I'm the family PM and I was exhausted. This is the first thing that actually helps."
						name="Priya"
						context="Parent of 2, Chicago"
						color="#E8A838"
						initial="P"
					/>
				</div>
				<div className="flex flex-wrap justify-center gap-8 sm:gap-12">
					<div className="text-center">
						<div className="font-mono text-2xl font-medium text-accent">
							2 min
						</div>
						<div className="mt-1 text-[13px] text-muted">to connect inbox</div>
					</div>
					<div className="text-center">
						<div className="font-mono text-2xl font-medium text-accent">0</div>
						<div className="mt-1 text-[13px] text-muted">
							new habits required
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}

function WaitlistForm() {
	const [email, setEmail] = useState("");
	const [submitted, setSubmitted] = useState(false);
	const [loading, setLoading] = useState(false);
	const [copied, setCopied] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const handleSubmit = useCallback(
		(e: React.FormEvent) => {
			e.preventDefault();
			if (!email || loading) return;
			setLoading(true);
			setTimeout(() => {
				setSubmitted(true);
				setLoading(false);
			}, 800);
		},
		[email, loading],
	);

	const handleCopy = useCallback(() => {
		navigator.clipboard.writeText("https://solenne.app/join?ref=abc123");
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}, []);

	if (submitted) {
		return (
			<div className="mx-auto max-w-md text-center">
				<div className="mb-2 font-display text-5xl font-extrabold text-accent">
					You're in.
				</div>
				<p className="mb-8 text-base text-body-text">
					Beta rolls out in order — here's how to move up.
				</p>
				<div className="mb-6 rounded-xl border border-card-border bg-card-bg p-7">
					<div className="mb-4 font-display text-base font-bold">
						Refer 3 parents → skip the line
					</div>
					<div className="mb-4 flex justify-center gap-2">
						<div className="h-2 w-8 rounded-full bg-card-border" />
						<div className="h-2 w-8 rounded-full bg-card-border" />
						<div className="h-2 w-8 rounded-full bg-card-border" />
					</div>
					<div className="mb-5 font-mono text-xs text-muted">
						0 of 3 referrals
					</div>
					<div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
						<button
							type="button"
							className="rounded-lg border border-card-border bg-[#f0eee9] px-5 py-3 font-display text-sm font-semibold text-text-on-light transition-transform hover:-translate-y-0.5"
							onClick={handleCopy}
						>
							{copied ? "Copied!" : "Copy Link"}
						</button>
						<button
							type="button"
							className="rounded-lg bg-[#25d366] px-5 py-3 font-display text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
						>
							WhatsApp
						</button>
						<button
							type="button"
							className="rounded-lg bg-blue-500 px-5 py-3 font-display text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
						>
							iMessage
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-md">
			<form onSubmit={handleSubmit}>
				<div className="mb-4 flex flex-col gap-3 sm:flex-row">
					<input
						ref={inputRef}
						type="email"
						className="h-14 flex-1 rounded-lg border border-card-border bg-card-bg px-5 text-base text-text-on-light outline-none transition-colors placeholder:text-muted focus:border-accent"
						placeholder="your@email.com"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						required
						aria-label="Email address"
					/>
					<button
						type="submit"
						className="h-14 whitespace-nowrap rounded-lg bg-accent px-8 font-display text-base font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0 sm:px-10"
						disabled={loading}
					>
						{loading ? "Joining..." : "Claim My Spot"}
					</button>
				</div>
			</form>
			<p className="mt-4 mx-auto max-w-md rounded-lg border border-accent/10 bg-accent/4 p-4 text-[13px] leading-relaxed text-body-text">
				Your inbox stays private. We extract action items. We never store, sell,
				or train on your emails.
			</p>
		</div>
	);
}

function FinalCTA() {
	return (
		<section
			id="waitlist"
			className="bg-light px-[5vw] py-[clamp(80px,10vw,160px)] text-center"
		>
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-10 font-display text-[clamp(28px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					Be in the first household.
				</h2>
				<WaitlistForm />
			</div>
		</section>
	);
}

function Footer() {
	return (
		<footer className="border-t border-card-border bg-light px-[5vw] py-12 text-center">
			<div className="mb-2 font-display text-lg font-bold text-text-on-light">
				Solenne
			</div>
			<p className="mb-4 text-sm text-muted">Built by parents, for parents.</p>
			<div className="flex justify-center gap-6 text-[13px] text-muted">
				<a
					href="#privacy"
					className="transition-colors hover:text-text-on-light"
				>
					Privacy Policy
				</a>
			</div>
		</footer>
	);
}

function MobileBar() {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const hero = document.querySelector("section");
		if (!hero) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				setVisible(!entry.isIntersecting);
			},
			{ threshold: 0 },
		);
		observer.observe(hero);
		return () => observer.disconnect();
	}, []);

	return (
		<div
			className={`fixed bottom-0 left-0 right-0 z-50 border-t border-card-border bg-light/95 p-4 backdrop-blur-xl transition-transform duration-300 sm:hidden ${
				visible ? "translate-y-0" : "translate-y-full"
			}`}
		>
			<a
				href="#waitlist"
				className="flex h-13 w-full items-center justify-center rounded-lg bg-accent font-display text-base font-semibold text-white"
			>
				Join Waitlist →
			</a>
		</div>
	);
}

export default function App() {
	return (
		<>
			<Header />
			<Hero />
			<ProblemSection />
			<HowItWorks />
			<Features />
			<SocialProof />
			<FinalCTA />
			<Footer />
			<MobileBar />
		</>
	);
}
