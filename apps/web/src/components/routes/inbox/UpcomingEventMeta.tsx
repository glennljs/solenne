import { Calendar, Clock } from "lucide-react";
import type { InboxItem } from "./inboxTypes";

type UpcomingEventMetaProps = {
	item: InboxItem;
};

const formatEventDate = (timestamp: number) =>
	new Date(timestamp).toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
	});

const formatEventTime = (timestamp: number) =>
	new Date(timestamp).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});

const getDateLabel = (item: InboxItem) => {
	if (item.startAt === undefined) return "Any time";
	const startDate = formatEventDate(item.startAt);
	if (item.endAt === undefined) return startDate;

	const endDate = formatEventDate(item.endAt);
	return startDate === endDate ? startDate : `${startDate} - ${endDate}`;
};

const getTimeLabel = (item: InboxItem) => {
	if (item.allDay || item.startAt === undefined) return null;
	const startTime = formatEventTime(item.startAt);
	if (item.endAt === undefined) return startTime;

	return `${startTime} - ${formatEventTime(item.endAt)}`;
};

export const UpcomingEventMeta = ({ item }: UpcomingEventMetaProps) => {
	const timeLabel = getTimeLabel(item);

	return (
		<div className="flex min-w-0 flex-col gap-1 text-xs text-espresso-50 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-x-2">
			<span className="flex min-w-0 items-start gap-1.5 leading-snug">
				<Calendar className="mt-0.5 h-3 w-3 shrink-0" />
				<span className="min-w-0 break-words">{getDateLabel(item)}</span>
			</span>
			{timeLabel ? (
				<span className="flex min-w-0 items-start gap-1.5 leading-snug">
					<Clock className="mt-0.5 h-3 w-3 shrink-0" />
					<span className="min-w-0 break-words">{timeLabel}</span>
				</span>
			) : null}
		</div>
	);
};
