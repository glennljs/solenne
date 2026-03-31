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
							title: "Forward a message, or connect your inbox",
							desc: "Forward any family email or message to Solenne, or connect your inbox directly. No new habits, no new workflow.",
						},
						{
							num: "02",
							title: "Solenne extracts everything",
							desc: "Events, deadlines, tasks, forms, payments, and items to bring — pulled from the message automatically.",
						},
						{
							num: "03",
							title: "Your family calendar updates",
							desc: "Events land on a shared calendar, tasks go to the right person, and your whole family sees this week at a glance — nothing to copy, nothing to coordinate.",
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
								<p>Yes. Bring cap, goggles, and team suit by first practice.</p>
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
					{/* Output: divider */}
					<div className="lg:col-span-3 flex items-center gap-3">
						<div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
						<span className="whitespace-nowrap font-mono text-[11px] tracking-wide text-accent">
							Solenne organises + digests →
						</span>
						<div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
					</div>

					{/* Output: 2-column row */}
					<div className="lg:col-span-3 grid gap-4 sm:grid-cols-2">
						{/* This Week panel */}
						<div className="rounded-[10px] border border-card-border bg-[#fafaf8] p-4 sm:p-5">
							<div className="mb-3 sm:mb-4 flex items-center justify-between">
								<div>
									<div className="font-display text-sm sm:text-base font-bold text-text-on-light">
										This Week
									</div>
									<div className="font-mono text-[10px] text-muted">
										Mar 24 – Mar 30
									</div>
								</div>
								<div className="flex items-center gap-2">
									{[
										{ name: "Mom", color: "#d95f2b" },
										{ name: "Dad", color: "#4a90d9" },
										{ name: "Emma", color: "#7c5cbf" },
									].map((m) => (
										<div key={m.name} className="flex items-center gap-1">
											<span
												className="size-2 rounded-full"
												style={{ background: m.color }}
											/>
											<span className="font-mono text-[9px] sm:text-[10px] text-muted">
												{m.name}
											</span>
										</div>
									))}
								</div>
							</div>
							<div className="space-y-2">
								{[
									{
										day: "Mon 24",
										label: "Swim Practice — Aquatic Center · 3:30pm",
										person: "Emma",
										color: "#7c5cbf",
										bg: "bg-violet-50",
									},
									{
										day: "Fri 21",
										label: "Meet fees $45 — Parent portal",
										person: "Mom",
										color: "#d95f2b",
										bg: "bg-orange-50",
									},
									{
										day: "Thu 27",
										label: "Swim Practice — Aquatic Center · 3:30pm",
										person: "Emma",
										color: "#7c5cbf",
										bg: "bg-violet-50",
									},
									{
										day: "Sat 29",
										label: "Home meet — Volunteer needed",
										person: "Dad",
										color: "#4a90d9",
										bg: "bg-blue-50",
									},
								].map((row) => (
									<div
										key={row.day + row.label}
										className="flex items-center gap-2 rounded-lg border border-card-border bg-white px-3 py-2"
									>
										<div className="w-10 shrink-0 font-mono text-[10px] text-muted">
											{row.day}
										</div>
										<div className="min-w-0 flex-1 text-[11px] sm:text-[12px] font-medium text-text-on-light truncate">
											{row.label}
										</div>
										<div
											className={`shrink-0 flex items-center gap-1 rounded-full px-2 py-0.5 ${row.bg}`}
										>
											<span
												className="size-1.5 rounded-full"
												style={{ background: row.color }}
											/>
											<span
												className="font-mono text-[9px] font-medium"
												style={{ color: row.color }}
											>
												{row.person}
											</span>
										</div>
									</div>
								))}
							</div>
						</div>

						{/* Morning Digest panel */}
						<div className="rounded-[10px] border border-card-border bg-[#fafaf8] p-4 sm:p-5">
							<div className="mb-3 flex items-center justify-between">
								<div className="flex items-center gap-2">
									<div className="font-display text-sm sm:text-base font-bold text-text-on-light">
										Morning Digest
									</div>
									<span className="rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-wide text-accent">
										AI
									</span>
								</div>
								<div className="font-mono text-[10px] text-muted">
									Mon Mar 24
								</div>
							</div>
							<div className="space-y-2 text-[12px] sm:text-[13px] leading-relaxed text-body-text">
								<p>
									Emma has swim practice at 3:30pm today — remind her to pack
									cap, goggles, and team suit.
								</p>
								<p>
									Meet fees of $45 are due Friday. You haven't paid yet — the
									link is in the parent portal.
								</p>
								<p className="text-muted">
									Nothing on your schedule today. David is handling pickup.
								</p>
							</div>
						</div>
					</div>

					<p className="font-mono text-xs text-muted lg:col-span-3 sm:text-center">
						Generated automatically — extracted, assigned, and on your shared
						calendar.
					</p>
				</div>
			</div>
		</section>
	);
}
