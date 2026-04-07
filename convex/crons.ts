import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.cron(
	"gmail-renew-expiring-watches",
	"0 3 * * *",
	internal.gmail_actions.renewExpiringWatches,
);
crons.cron(
	"gmail-recover-stale-sources",
	"15 * * * *",
	internal.gmail_actions.recoverStaleSources,
);

export default crons;
