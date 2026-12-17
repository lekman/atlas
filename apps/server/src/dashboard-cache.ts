import type { DashboardAnswer, DashboardHost } from "./dashboard-host";
import type { DashboardTool } from "./dashboard-tools";

const SECOND = 1000;

/**
 * The reads that take seconds, because they ask other machines, GitHub or
 * the whole task database, and how long one answer serves every page.
 */
const KEPT_FOR: Partial<Record<DashboardTool, number>> = {
  host_stats: 30 * SECOND,
  release_status: 5 * 60 * SECOND,
  waiting_on_you: 30 * SECOND,
  worklist: 10 * SECOND,
};

/** The tools that only read. Any other call may change what the kept answers say. */
const READS = new Set<DashboardTool>([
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

interface Kept {
  /** When the answer gets too old. Not set while the call still runs. */
  until?: number;
  answer: Promise<DashboardAnswer>;
}

/**
 * A dashboard host that answers its slow reads from a short-lived copy.
 * Pages that ask at the same moment share one call. A write drops every
 * copy, so the page that made it reads its own change back.
 */
export class DashboardCache implements DashboardHost {
  readonly #kept = new Map<DashboardTool, Kept>();

  constructor(
    private readonly host: DashboardHost,
    private readonly now: () => number = Date.now,
  ) {}

  async call(
    tool: DashboardTool,
    args: Record<string, unknown>,
  ): Promise<DashboardAnswer> {
    if (!READS.has(tool)) return this.#write(tool, args);
    const keptFor = KEPT_FOR[tool];
    // Arguments can ask for a fresh answer or another one, so only the plain call is kept.
    if (!keptFor || Object.keys(args).length > 0)
      return this.host.call(tool, args);
    const kept = this.#kept.get(tool);
    if (kept && this.now() < (kept.until ?? Number.POSITIVE_INFINITY))
      return kept.answer;
    const started: Kept = { answer: this.host.call(tool, args) };
    this.#kept.set(tool, started);
    let good = false;
    try {
      const answer = await started.answer;
      good = answer.ok;
      return answer;
    } finally {
      started.until = this.now() + keptFor;
      if (!good && this.#kept.get(tool) === started) this.#kept.delete(tool);
    }
  }

  close(): Promise<void> {
    this.#kept.clear();
    return this.host.close();
  }

  /** Drops the copies after the write, and before it: a read that started earlier may miss the change. */
  async #write(
    tool: DashboardTool,
    args: Record<string, unknown>,
  ): Promise<DashboardAnswer> {
    this.#kept.clear();
    try {
      return await this.host.call(tool, args);
    } finally {
      this.#kept.clear();
    }
  }
}
