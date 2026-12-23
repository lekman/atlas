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

/** How long a page waits for a read before it is told the read is slow. */
export const READ_LIMIT = 30 * SECOND;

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

/**
 * A dashboard host that shares its reads: one with the same arguments is
 * joined, never started twice. An old copy is served at once while one read
 * refreshes it. With no copy a page waits at most READ_LIMIT. A write drops
 * every copy, so the page that made it reads its own change.
 */
export class DashboardCache implements DashboardHost {
  readonly #kept = new Map<
    DashboardTool,
    { until: number; answer: DashboardAnswer }
  >();
  readonly #running = new Map<string, Promise<DashboardAnswer>>();
  #writes = 0;

  constructor(
    private readonly host: DashboardHost,
    private readonly now: () => number = Date.now,
    private readonly limit = READ_LIMIT,
  ) {}

  async call(
    tool: DashboardTool,
    args: Record<string, unknown>,
  ): Promise<DashboardAnswer> {
    if (!READS.has(tool)) return this.#write(tool, args);
    const keptFor = KEPT_FOR[tool];
    // Arguments can ask for a fresh answer or another one, so only the plain call is kept.
    if (!keptFor || Object.keys(args).length > 0)
      return this.#waited(this.#shared(tool, args, 0));
    const kept = this.#kept.get(tool);
    if (kept && this.now() < kept.until) return kept.answer;
    const fresh = this.#shared(tool, args, keptFor);
    if (kept) {
      fresh.catch((error: unknown) =>
        console.error(`dashboard ${tool} refresh failed:`, error),
      );
      return kept.answer;
    }
    return this.#waited(fresh);
  }

  close(): Promise<void> {
    this.#kept.clear();
    this.#running.clear();
    return this.host.close();
  }

  /** The read running with these arguments, or a new one; a good answer is kept for `keptFor`. */
  #shared(
    tool: DashboardTool,
    args: Record<string, unknown>,
    keptFor: number,
  ): Promise<DashboardAnswer> {
    const key = `${tool} ${JSON.stringify(args)}`;
    const running = this.#running.get(key);
    if (running !== undefined) return running;
    const writes = this.#writes;
    const read = (async () => {
      const answer = await this.host.call(tool, args);
      // A read that overlapped a write may miss the change, so it is not kept.
      if (answer.ok && keptFor > 0 && writes === this.#writes)
        this.#kept.set(tool, { until: this.now() + keptFor, answer });
      return answer;
    })();
    const forget = () => {
      if (this.#running.get(key) === read) this.#running.delete(key);
    };
    read.then(forget, forget);
    this.#running.set(key, read);
    return read;
  }

  /** The read's answer, or a note that it is slow once the limit has passed. */
  async #waited(read: Promise<DashboardAnswer>): Promise<DashboardAnswer> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const message = `the dashboard server took longer than ${this.limit / SECOND} s; it goes on, ask again soon`;
    const slow = new Promise<DashboardAnswer>((resolve) => {
      timer = setTimeout(
        () => resolve({ ok: false, code: "server_unavailable", message }),
        this.limit,
      );
    });
    try {
      return await Promise.race([read, slow]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Drops the copies after the write, and before it: a read that started earlier may miss the change. */
  async #write(
    tool: DashboardTool,
    args: Record<string, unknown>,
  ): Promise<DashboardAnswer> {
    this.#forget();
    try {
      return await this.host.call(tool, args);
    } finally {
      this.#forget();
    }
  }

  /** Drops the copies and lets the next read start anew. */
  #forget(): void {
    this.#writes += 1;
    this.#kept.clear();
    this.#running.clear();
  }
}
