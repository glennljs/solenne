export const OnboardingHeader = () => (
	<div className="max-w-xl">
		<div className="mb-10 flex items-center gap-3 font-[var(--ui-font-mono)] text-[0.7rem] uppercase tracking-[0.22em] text-[var(--ui-color-sage-dark)]">
			<span
				aria-hidden
				className="h-px w-10 bg-[var(--ui-color-sage-dark)]/40"
			/>
			<span>Step 01 · Household</span>
		</div>

		<h1 className="font-[var(--ui-font-display)] text-[clamp(2.5rem,5vw,3.5rem)] font-normal leading-[1.02] tracking-[-0.015em] text-[var(--ui-color-espresso)]">
			Set up your{" "}
			<em className="italic text-[var(--ui-color-sage-dark)]">household</em>
		</h1>

		<p className="mt-6 max-w-md text-base leading-7 text-[var(--ui-color-espresso-50)]">
			A calm shared space for plans, reminders, and everyday logistics. Start
			one fresh, or join the one an adult in your home already set up.
		</p>

		<ul className="mt-10 space-y-5 border-t border-dashed border-[var(--ui-color-oat)] pt-8 text-sm leading-6 text-[var(--ui-color-espresso-75)]">
			<li className="flex items-start gap-4">
				<span
					aria-hidden
					className="mt-3 h-px w-6 flex-shrink-0 bg-[var(--ui-color-sage)]/70"
				/>
				<span>A shared inbox that keeps the whole family in sync.</span>
			</li>
			<li className="flex items-start gap-4">
				<span
					aria-hidden
					className="mt-3 h-px w-6 flex-shrink-0 bg-[var(--ui-color-sage)]/70"
				/>
				<span>Plans, RSVPs, and reminders captured in one place.</span>
			</li>
			<li className="flex items-start gap-4">
				<span
					aria-hidden
					className="mt-3 h-px w-6 flex-shrink-0 bg-[var(--ui-color-sage)]/70"
				/>
				<span>Invite another adult to co-manage when you're ready.</span>
			</li>
		</ul>
	</div>
);
