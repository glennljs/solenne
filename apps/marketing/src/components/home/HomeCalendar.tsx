/**
 * The shared family week — adapted from the dark "Daybreak" prototype
 * calendar to the brand's light palette. Items are color-coded by type and
 * carry the initial of whoever owns them. The week deliberately matches the
 * rest of the page: the museum fee (due Oct 21) and field trip (Fri Oct 25)
 * come from the hero's newsletter, and the Friday 3:30 dentist is the one
 * Sol rescheduled in the section above.
 */

const types = {
	event: "Event",
	payment: "Payment",
	form: "Form",
	task: "Task",
	pickup: "Pickup",
	bring: "Bring",
	fyi: "FYI",
} as const;

type ItemType = keyof typeof types;

const typeClasses: Record<ItemType, { item: string; dot: string }> = {
	event: { item: "border-type-event bg-type-event/10", dot: "bg-type-event" },
	payment: {
		item: "border-type-payment bg-type-payment/10",
		dot: "bg-type-payment",
	},
	form: { item: "border-type-form bg-type-form/10", dot: "bg-type-form" },
	task: { item: "border-type-task bg-type-task/10", dot: "bg-type-task" },
	pickup: {
		item: "border-type-pickup bg-type-pickup/10",
		dot: "bg-type-pickup",
	},
	bring: { item: "border-type-bring bg-type-bring/10", dot: "bg-type-bring" },
	fyi: { item: "border-type-fyi bg-type-fyi/10", dot: "bg-type-fyi" },
};

type CalendarItem = {
	type: ItemType;
	text: string;
	who: string;
};

type CalendarDay = {
	dow: string;
	num: number;
	today?: boolean;
	items: CalendarItem[];
};

const week: CalendarDay[] = [
	{
		dow: "Mon",
		num: 21,
		items: [
			{ type: "payment", text: "Museum fee · $12", who: "A" },
			{ type: "task", text: "Sign reading log", who: "J" },
		],
	},
	{
		dow: "Tue",
		num: 22,
		items: [{ type: "form", text: "Camp medical form", who: "A" }],
	},
	{
		dow: "Wed",
		num: 23,
		today: true,
		items: [
			{ type: "bring", text: "Library book", who: "J" },
			{ type: "event", text: "Soccer practice 4:00", who: "A" },
		],
	},
	{
		dow: "Thu",
		num: 24,
		items: [
			{ type: "pickup", text: "Early pickup 2:30", who: "J" },
			{ type: "fyi", text: "Crazy hair day", who: "A" },
		],
	},
	{
		dow: "Fri",
		num: 25,
		items: [
			{ type: "event", text: "Museum field trip", who: "J" },
			{ type: "event", text: "Dentist — Maya, 3:30", who: "A" },
		],
	},
];

export function HomeCalendar() {
	return (
		<section className="mx-auto w-full max-w-[1180px] px-6 py-20 md:px-8 md:py-28">
			<div className="max-w-2xl">
				<p className="m-0 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-sage">
					The family week
				</p>
				<h2 className="mb-0 mt-4 text-[clamp(1.9rem,3.6vw,2.8rem)] font-medium leading-[1.1] tracking-[-0.02em] text-espresso">
					One calendar the whole family{" "}
					<em className="font-normal italic text-sage-dark">
						actually shares.
					</em>
				</h2>
				<p className="mb-0 mt-4 max-w-[52ch] text-base leading-relaxed text-espresso-50">
					Every item is color-coded by type and assigned to a person — so
					&ldquo;who&rsquo;s got pickup Thursday?&rdquo; stops being a
					group-chat mystery.
				</p>
			</div>

			<figure className="m-0 mt-12 md:mt-16">
				<div
					className="overflow-hidden rounded-xl border border-oat bg-surface shadow-lg"
					role="img"
					aria-label="Example of the Solenne shared family week calendar"
				>
					{/* Header bar — rhymes with the hero's email card */}
					<div className="flex items-baseline justify-between gap-3 border-b border-oat-light bg-oat-light/40 px-5 py-3.5 sm:px-7">
						<p className="m-0 truncate text-[0.8rem] font-medium text-espresso">
							The Lee family{" "}
							<span className="font-normal text-espresso-50">
								— shared calendar
							</span>
						</p>
						<span className="shrink-0 text-[0.7rem] text-espresso-50">
							Oct 21&ndash;25
						</span>
					</div>

					{/* Week grid */}
					<div className="grid grid-cols-2 gap-px bg-oat-light md:grid-cols-5">
						{week.map((day) => (
							<div
								key={day.dow}
								className={`px-3 py-3.5 last:col-span-2 md:min-h-[13rem] md:last:col-span-1 ${
									day.today
										? "bg-cream shadow-[inset_0_2px_0_var(--color-sage)]"
										: "bg-surface"
								}`}
							>
								<p className="m-0 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-espresso-50">
									{day.dow}
								</p>
								<p
									className={`m-0 mb-3 mt-0.5 font-display text-xl font-medium leading-none ${
										day.today ? "text-sage-dark" : "text-espresso"
									}`}
								>
									{day.num}
								</p>
								<div className="flex flex-col gap-1.5">
									{day.items.map((item) => (
										<div
											key={item.text}
											className={`flex items-start justify-between gap-1.5 rounded-md border-l-2 px-2 py-1.5 ${typeClasses[item.type].item}`}
										>
											<span className="text-[0.72rem] font-medium leading-snug text-espresso-75">
												{item.text}
											</span>
											<span
												className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[0.55rem] font-bold text-white ${typeClasses[item.type].dot}`}
												title={`Assigned to ${item.who}`}
											>
												{item.who}
											</span>
										</div>
									))}
								</div>
							</div>
						))}
					</div>

					{/* Legend */}
					<div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-oat-light px-5 py-3 sm:px-7">
						{(Object.keys(types) as ItemType[]).map((type) => (
							<span
								key={type}
								className="inline-flex items-center gap-1.5 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-espresso-50"
							>
								<i
									className={`h-2 w-2 rounded-full ${typeClasses[type].dot}`}
									aria-hidden="true"
								/>
								{types[type]}
							</span>
						))}
					</div>
				</div>
				<figcaption className="mt-3 text-center font-display text-sm italic text-espresso-50">
					The museum fee and the field trip from the newsletter up top —
					right where they landed.
				</figcaption>
			</figure>
		</section>
	);
}
