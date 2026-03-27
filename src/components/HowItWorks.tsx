import { ExtractedCard } from "./ExtractedCard";

export function HowItWorks() {
	return (
		<section
			id="how-it-works"
			className="bg-light px-[5vw] py-[clamp(64px,10vw,160px)]"
		>
			<div className="mx-auto max-w-[1200px]">
				<h2 className="mb-10 sm:mb-18 text-center font-display text-[clamp(24px,3.5vw,44px)] font-extrabold tracking-tight text-text-on-light">
					One forward. Everything handled.
				</h2>

				<div className="mb-12 sm:mb-20 grid gap-8 sm:grid-cols-3 sm:gap-12">
					{[
						{
							num: "01",
							title: "Connect however works for you",
							desc: "Email, messages, and many more integrations. Solenne fits into your family's existing workflow, with no new habits required.",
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
							<div className="mb-3 sm:mb-5 font-display text-[48px] sm:text-[64px] font-extrabold leading-none text-accent/12">
								{step.num}
							</div>
							<h3 className="mb-2 sm:mb-3 font-display text-lg sm:text-xl font-bold text-text-on-light">
								{step.title}
							</h3>
							<p className="mx-auto max-w-xs text-sm sm:text-[15px] leading-relaxed text-body-text">
								{step.desc}
							</p>
						</div>
					))}
				</div>

				{/* Demo */}
				<div className="grid gap-6 sm:gap-8 rounded-2xl border border-card-border bg-card-bg p-4 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.04)] md:p-9 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
					<div className="relative rounded-[10px] border border-card-border bg-[#fafaf8] p-4 sm:p-6">
						<div className="absolute -top-4 -right-5 hidden rounded-lg border border-[rgba(217,95,43,0.18)] bg-[rgba(217,95,43,0.08)] px-3 py-2 font-mono text-[10px] text-accent sm:block">
							$45 due Mar 21
						</div>
						<div className="absolute -bottom-3 -left-4 hidden rounded-lg border border-[rgba(232,168,56,0.24)] bg-[rgba(232,168,56,0.1)] px-3 py-2 font-mono text-[10px] text-[#a16207] sm:block">
							Volunteer opportunity
						</div>
						<div className="mb-5 flex items-center gap-3">
							<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ffd8c9] font-display text-sm font-bold text-accent">
								OD
							</div>
							<div className="min-w-0">
								<div className="text-sm font-semibold text-text-on-light">
									Oakridge Dolphins Parents
								</div>
								<div className="font-mono text-[11px] text-muted">
									12 participants · Messages
								</div>
							</div>
						</div>
						<div className="space-y-2.5 sm:space-y-3 text-[12px] sm:text-[13px] leading-relaxed text-body-text">
							<div className="max-w-[92%] sm:max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
								<p className="mb-1 font-mono text-[10px] sm:text-[11px] uppercase tracking-wide text-accent">
									Coach Daniels
								</p>
								<p>
									Spring season starts Mar 24. Practice is Tue/Thu 3:30-5pm at
									the Aquatic Center.
								</p>
							</div>
							<div className="max-w-[95%] sm:max-w-[92%] rounded-2xl rounded-bl-md bg-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
								<p>
									Meet fees are $45 and due Mar 21 in the parent portal. We also
									need 3 volunteers for the Mar 29 home meet.
								</p>
							</div>
							<div className="ml-auto max-w-[85%] sm:max-w-[78%] rounded-2xl rounded-br-md bg-accent/[0.08] px-3 sm:px-4 py-2.5 sm:py-3 text-body-text">
								<p>Got it. Emma still needs a team suit, right?</p>
							</div>
							<div className="max-w-[92%] sm:max-w-[88%] rounded-2xl rounded-bl-md bg-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
								<p>
									Yes. Bring cap, goggles, and team suit by first practice.
								</p>
							</div>
						</div>
					</div>
					<div className="flex items-center justify-center">
						<div className="flex items-center justify-center gap-1 text-accent lg:flex-col lg:gap-1">
							<div className="h-px w-6 bg-gradient-to-r from-transparent via-accent/30 to-transparent lg:h-6 lg:w-px lg:bg-gradient-to-b" />
							<span className="text-[10px] leading-none text-accent/75">→</span>
							<div className="hidden h-6 w-px bg-gradient-to-b from-accent/30 to-transparent lg:block" />
						</div>
					</div>
					<div className="flex flex-col justify-center gap-2.5">
						<ExtractedCard
							type="Payment"
							title="Meet fees $45 due Mar 21"
							meta="Parent portal · You"
							index={0}
						/>
						<ExtractedCard
							type="Event"
							title="Swim Practice starts Mar 24"
							meta="Tue/Thu 3:30-5pm (Recurring) · Aquatic Center · Emma"
							note="Bring cap, goggles, and team suit"
							index={1}
						/>
						<ExtractedCard
							type="Event"
							title="Home meet — Mar 29"
							meta="Volunteer opportunity"
							index={2}
						/>
					</div>
					<p className="font-mono text-xs text-muted lg:col-span-3 sm:text-center">
						Generated automatically. You review, assign, or dismiss.
					</p>
				</div>
			</div>
		</section>
	);
}
