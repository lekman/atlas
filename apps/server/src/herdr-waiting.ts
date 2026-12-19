/**
 * Agent status from Herdr: an agent whose terminal finished a turn that
 * ends with a To do list or a Decide table waits on the reader, on any
 * machine Herdr links to this one. Polls the dashboard host's
 * `herdr_agents` tool, so it runs only when the server has a dashboard
 * command. A failed or slow read changes nothing and shows in health.
 */
import type { DashboardHost } from "./dashboard-host";
import { HerdrHolds } from "./herdr-holds";
import { type HerdrMemory, HerdrWaitingPlan } from "./herdr-waiting-plan";
import type { SessionConnection } from "./session-reader-context";

/** How the last reads went. Counts only, so it is safe on the open health route. */
export interface HerdrWaitingHealth {
  ok: boolean;
  lastRead: string | null;
  error: string | null;
  holding: number;
}

/** What the reader takes: the dashboard host, and how long a read may take. */
export interface HerdrWaitingOptions {
  dashboard: Pick<DashboardHost, "call">;
  pollSeconds?: number;
  timeoutMilliseconds?: number;
  now?: () => Date;
}

/** Polls Herdr through the dashboard host and records status changes. */
export class HerdrWaitingReader {
  private connection: SessionConnection | undefined;
  private memory = new Map<string, HerdrMemory>();
  private timer: ReturnType<typeof setInterval> | undefined;
  /** The dashboard call still out, until it settles. */
  private reading: Promise<void> | undefined;
  private state: HerdrWaitingHealth = {
    ok: true,
    lastRead: null,
    error: null,
    holding: 0,
  };

  constructor(private readonly options: HerdrWaitingOptions) {}

  /** Gives the reader the dataset and the record path. Nothing is applied until then. */
  connect(connection: SessionConnection): void {
    this.connection = connection;
  }

  health(): HerdrWaitingHealth {
    return this.state;
  }

  /**
   * Reads Herdr once and records what changed. Never throws. A poll does
   * not start while an earlier read is still out, even one that timed out,
   * so slow reads never pile up on the dashboard host. An agent's memory
   * moves only once its change is recorded, so a change that failed is
   * tried again at the next poll.
   */
  async poll(): Promise<void> {
    const connection = this.connection;
    if (!connection || this.reading !== undefined) return;
    try {
      const read = HerdrHolds.read(await this.read());
      if (!read)
        throw new HerdrReadError("the dashboard host gave no terminal list");
      const { agents } = connection.dataset();
      const finding = HerdrHolds.find(
        read.terminals,
        read.reachable,
        agents,
        read.allAnswered,
      );
      for (const change of HerdrWaitingPlan.changes(
        agents,
        finding,
        this.memory,
      )) {
        if (change.event) connection.record(change.event);
        this.memory.set(change.agentId, change.memory);
      }
      this.state = {
        ok: true,
        lastRead: (this.options.now?.() ?? new Date()).toISOString(),
        error: null,
        holding: finding.holds.size,
      };
    } catch (error) {
      // Fixed words only: the health route is open, and a tool's own error may quote a session.
      this.state = {
        ...this.state,
        ok: false,
        error:
          error instanceof HerdrReadError ? error.message : "the read failed",
      };
    }
  }

  /** Polls now, then on a timer until `stop`. */
  start(): void {
    if (this.timer !== undefined) return;
    void this.poll();
    this.timer = setInterval(
      () => void this.poll(),
      (this.options.pollSeconds ?? 30) * 1000,
    );
  }

  stop(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** The `herdr_agents` answer, or a failure when the host errs or takes too long. */
  private async read(): Promise<unknown> {
    const limit = this.options.timeoutMilliseconds ?? 20_000;
    const call = this.options.dashboard.call("herdr_agents", {});
    this.reading = call.then(
      () => undefined,
      () => undefined,
    );
    void this.reading.then(() => {
      this.reading = undefined;
    });
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () => reject(new HerdrReadError("the Herdr read took too long")),
        limit,
      );
    });
    try {
      const answer = await Promise.race([call, late]);
      if (!answer.ok)
        throw new HerdrReadError("the dashboard host did not answer");
      return answer.result;
    } finally {
      clearTimeout(timeout);
    }
  }
}

/** A read failure whose words are fixed, so health may show them. */
class HerdrReadError extends Error {}
