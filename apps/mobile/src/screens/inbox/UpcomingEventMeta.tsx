import { Fragment } from "react";

import type { DemoItem } from "@/demo/demoData";

import { formatRelativeDay, formatTime } from "./inboxUtils";
import { RowMeta } from "./RowMeta";

type UpcomingEventMetaProps = {
	item: DemoItem;
};

export const UpcomingEventMeta = ({ item }: UpcomingEventMetaProps) => {
	if (item.startAt === undefined) {
		return <RowMeta icon="calendar" label="Any time" />;
	}
	const day = formatRelativeDay(item.startAt);
	const timeLabel = item.allDay ? "All day" : formatTime(item.startAt);
	return (
		<Fragment>
			<RowMeta icon="calendar" label={day} />
			<RowMeta icon="clock" label={timeLabel} />
		</Fragment>
	);
};
