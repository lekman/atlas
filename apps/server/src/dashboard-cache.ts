import {
  KEPT_FOR,
  READ_LIMIT,
  READS,
  SECOND,
  STALE_FOR,
} from "./dashboard-cache-tools";
import type { DashboardAnswer, DashboardHost } from "./dashboard-host";
import type { DashboardTool } from "./dashboard-tools";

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
    if (!kept || this.now() >= kept.until + STALE_FOR)
      return this.#waited(fresh);
    fresh.then(
      (answer) => answer.ok || this.#failed(tool, kept, answer.message),
      (error: unknown) => this.#failed(tool, kept, String(error)),
    );
    return kept.answer;
  }

  /** Drops the old copy after a refresh fails, so the next page sees the error; a newer copy stays. */
  #failed(tool: DashboardTool, old: unknown, reason: string): void {
    if (this.#kept.get(tool) === old) this.#kept.delete(tool);
    console.error(`dashboard ${tool} refresh failed: ${reason}`);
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
