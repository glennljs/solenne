import { Bell, FileText, User, Users, Zap } from "lucide-react";
import { Wordmark, CtaButton } from "../shared";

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

export function FeatureGrid_Square() {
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

export function FeatureGrid_Vertical() {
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

export function FeatureGrid_Horizontal() {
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
