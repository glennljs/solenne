import { ArrowRight, CalendarCheck, CheckCircle2, Mail, Sparkles, Zap } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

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

export function ThreeSteps_Square() {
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

export function ThreeSteps_Vertical() {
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

export function ThreeSteps_Horizontal() {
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
