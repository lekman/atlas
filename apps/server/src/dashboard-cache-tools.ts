import type { DashboardTool } from "./dashboard-tools";

/** One second, in milliseconds. */
export const SECOND = 1000;

/**
 * The reads that take seconds, because they ask other machines, GitHub or
 * the whole task database, and how long one answer serves every page.
 */
export const KEPT_FOR: Partial<Record<DashboardTool, number>> = {
  host_stats: 30 * SECOND,
  release_status: 5 * 60 * SECOND,
  waiting_on_you: 30 * SECOND,
  worklist: 10 * SECOND,
};

/** How long a page waits for a read before it is told the read is slow. */
export const READ_LIMIT = 30 * SECOND;

/** How long past its time an old copy may still be served while one read refreshes it. */
export const STALE_FOR = 5 * 60 * SECOND;

/** The tools that only read. Any other call may change what the kept answers say. */
export const READS = new Set<DashboardTool>([
  "agent_feed",
  "agents",
  "atlas_day",
  "atlas_map",
  "commander_requests",
  "details_read",
  "herdr_agents",
  "herdr_changes",
  "herdr_commands",
  "herdr_screen",
  "herdr_thread",
  "host_network",
  "host_stats",
  "pull_request",
  "release_status",
  "waiting_on_you",
  "worklist",
]);
