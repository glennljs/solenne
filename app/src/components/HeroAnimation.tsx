import { ExtractedCard } from "./ExtractedCard";

export function HeroAnimation() {
	return (
		<div className="relative min-w-0">
			{/* Email chaos */}
			<div className="animate-[heroFadeIn_0.8s_ease-out] relative rounded-xl border border-card-border bg-white p-4 shadow-[0_24px_80px_rgba(0,0,0,0.08)] sm:p-6">
				<div className="absolute -top-4 -right-5 hidden animate-[float_4s_ease-in-out_infinite] rounded-lg border border-[rgba(37,211,102,0.2)] bg-[rgba(37,211,102,0.08)] px-3 py-2 font-mono text-[11px] text-[#1a9e4a] sm:block">
					WhatsApp · "pickup is 4:30 now"
				</div>
				<div className="absolute -bottom-3 -left-4 hidden animate-[float_4s_ease-in-out_infinite] rounded-lg border border-[rgba(239,68,68,0.2)] bg-[rgba(239,68,68,0.08)] px-3 py-2 font-mono text-[10px] text-[#dc2626] sm:block">
					⚠ Calendar conflict
				</div>
				<div className="mb-3 sm:mb-4 flex items-center gap-2.5 sm:gap-3 border-b border-card-border pb-3 sm:pb-4">
					<div className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#3b5998] to-[#4a90d9] font-display text-xs sm:text-sm font-bold text-white">
						CM
					</div>
					<div className="min-w-0 flex-1">
						<div className="text-[13px] sm:text-sm font-semibold text-text-on-light">
							Coach Mike
						</div>
						<div className="truncate text-[11px] sm:text-xs text-muted">
							Re: Spring Soccer — Registration, Practice Schedule + Permission
							Form
						</div>
					</div>
				</div>
				<div className="space-y-2 sm:space-y-2.5 text-[12px] sm:text-[13px] leading-relaxed text-body-text/70">
					<p>
						Hi families! Quick update on spring soccer. Registration is due{" "}
						<strong className="text-body-text">this Friday April 4th</strong> —
						please fill out the attached form and return it to the office.{" "}
						<strong className="text-body-text">
							Practices start Monday April 7
						</strong>
						, Mon/Wed at 4pm on Field B.
					</p>
					<p>
						Your child will need shin guards, cleats, and a water bottle every
						practice. Also attached is the{" "}
						<strong className="text-body-text">permission slip</strong> for the
						April tournament — please sign and return ASAP. Let me know if you
						have any questions...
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
				<ExtractedCard
					type="form"
					title="Tournament permission slip"
					meta="Sign and return ASAP · You"
					index={0}
				/>
				<ExtractedCard
					type="deadline"
					title="Soccer registration"
					meta="Due Fri Apr 4 · Return form to office · You"
					index={1}
				/>
				<ExtractedCard
					type="event"
					title="Soccer practice starts Apr 7"
					meta="Mon/Wed 4:30pm (Recurring) · Field B · Liam"
					update="Updated from WhatsApp: pickup moved to 4:30pm"
					alert="Calendar overlap detected"
					note="Bring shin guards, cleats, and a water bottle"
					index={2}
				/>
			</div>
		</div>
	);
}
