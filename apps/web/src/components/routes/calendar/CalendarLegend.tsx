import { Popover, PopoverContent, PopoverTrigger } from "@solenne/ui";
import { kidFirstName, useKidTags } from "@/lib/kidTags";
import { CalendarLegendItem } from "./CalendarLegendItem";
import {
	calendarLegendItemTypes,
	getCalendarItemDotClass,
	getCalendarItemTypeLabel,
} from "./calendarModel";

const LegendList = ({ className }: { className?: string }) => {
	const { kids, multiKid } = useKidTags();

	return (
		<ul
			aria-label="Calendar item types"
			className={`m-0 flex list-none flex-wrap items-center gap-3 p-0 ${className ?? ""}`}
		>
			{multiKid
				? kids.map((kid) => (
						<li key={kid._id} className="flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="h-2.5 w-2.5 rounded-full"
								style={{ backgroundColor: kid.colorHex }}
							/>
							<span className="text-xs text-espresso-50">
								{kidFirstName(kid.name)}
							</span>
						</li>
					))
				: null}
			{calendarLegendItemTypes.map((itemType) => (
				<CalendarLegendItem
					key={itemType}
					itemType={itemType}
					label={getCalendarItemTypeLabel(itemType)}
				/>
			))}
		</ul>
	);
};

const swatchTypes = ["task", "event", "deadline"] as const;

export const CalendarLegend = () => (
	<>
		<LegendList className="hidden sm:flex" />
		<Popover>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label="Show item type legend"
					className="sm:hidden inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-oat bg-surface px-3 py-1 text-xs font-medium text-espresso-50 transition-colors hover:bg-oat-light"
				>
					<span aria-hidden="true" className="flex items-center -space-x-1">
						{swatchTypes.map((type) => (
							<span
								key={type}
								className={`h-2.5 w-2.5 rounded-full ring-2 ring-surface ${getCalendarItemDotClass(type)}`}
							/>
						))}
					</span>
					<span>Legend</span>
				</button>
			</PopoverTrigger>
			<PopoverContent align="start" className="w-56">
				<LegendList className="flex-col items-start" />
			</PopoverContent>
		</Popover>
	</>
);
