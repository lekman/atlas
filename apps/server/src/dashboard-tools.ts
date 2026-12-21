/**
 * The tools the sidebar calls on `host:dashboard`, from `apps/sidebar/src`.
 * Any other name is refused before it reaches the dashboard server.
 * `admin_pack` is left out on purpose: it carries real money, so the
 * console reads it from the host on its own machine and never through
 * this server.
 */
export const dashboardTools = [
  "agent_feed",
  "agent_message",
  "agents",
  "atlas_day",
  "atlas_map",
  "commander_answer",
  "commander_intention",
  "commander_plan",
  "commander_requests",
  "commander_send",
  "commander_triage",
  "details_read",
  "herdr_agents",
  "herdr_answer",
  "herdr_changes",
  "herdr_commands",
  "herdr_screen",
  "herdr_send",
  "herdr_thread",
  "herdr_upload",
  "host_network",
  "host_stats",
  "pull_request",
  "release_status",
  "sync_now",
  "task_assess",
  "task_done",
  "task_grade_many",
  "task_log",
  "task_move",
  "task_move_many",
  "task_prs",
  "task_state",
  "waiting_on_you",
  "worklist",
] as const;

/** One tool the sidebar may call on the dashboard server. */
export type DashboardTool = (typeof dashboardTools)[number];

const allowed = new Set<string>(dashboardTools);

/** Whether the sidebar may call this tool through the server. */
export function isDashboardTool(name: string): name is DashboardTool {
  return allowed.has(name);
}
