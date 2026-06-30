// Shared configuration constants used across the Convex backend and the web +
// mobile apps. Put runtime values that must stay in sync here so there's a
// single source of truth — e.g. UI copy that quotes a backend retention window.

/**
 * How long a stored-but-unprocessed ("withheld") inbound email is retained
 * before the daily prune cron deletes it. Read-only households accumulate these
 * until they subscribe; this bounds how long their content is kept.
 */
export const WITHHELD_RETENTION_DAYS = 30;

/**
 * Maximum number of withheld emails retained per household. The newest N are
 * kept; older ones are dropped at insert time.
 */
export const WITHHELD_MAX_PER_HOUSEHOLD = 100;
