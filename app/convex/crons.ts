import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Clear all demo tasks at :00 and :30 UTC, so the visitor countdown matches the next boundary.
crons.cron("clear demo tasks", "0,30 * * * *", internal.tasks.clearAll);

// Refresh GitHub star counts daily at 10:15 UTC.
crons.daily("sync GitHub stars", { hourUTC: 10, minuteUTC: 15 }, internal.githubStars.sync);

export default crons;
