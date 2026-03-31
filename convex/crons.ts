import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const internalApi = internal as any;
const crons = cronJobs();

crons.cron(
	"gmail-renew-expiring-watches",
	"0 3 * * *",
	internalApi.gmail_actions.renewExpiringWatches,
);
crons.cron(
	"gmail-recover-stale-sources",
	"15 * * * *",
	internalApi.gmail_actions.recoverStaleSources,
);

export default crons;
