import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
	"flush email notification queue",
	{ minutes: 5 },
	internal.notifications.flushEmailQueue,
	{},
);

crons.interval(
	"enqueue due reminder emails",
	{ hours: 1 },
	internal.notifications.enqueueDueReminderDigests,
	{},
);

crons.interval(
	"enqueue weekly digest emails",
	{ hours: 1 },
	internal.notifications.enqueueWeeklyDigests,
	{},
);

crons.interval(
	"expire assistant proposals",
	{ hours: 1 },
	internal.assistant.expirePendingProposals,
	{},
);

crons.interval(
	"prune expired withheld emails",
	{ hours: 24 },
	internal.forwarding.pruneExpiredWithheldEmails,
	{},
);

crons.interval(
	"top up recurring series",
	{ hours: 24 },
	internal.item_series.topUpAllSeries,
	{},
);

export default crons;
