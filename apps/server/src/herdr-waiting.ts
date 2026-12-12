/**
 * Agent status from Herdr: an agent whose terminal finished a turn that
 * ends with a To do list or a Decide table waits on the reader, on any
 * machine Herdr links to this one. Polls the dashboard host's
 * `herdr_agents` tool, so it runs only when the server has a dashboard
 * command. A failed or slow read changes nothing and shows in health.
 */
import type { Dataset } from "@atlas/core";

import type { DashboardHost } from "./dashboard-host";
import { HerdrHolds } from "./herdr-holds";
import { HerdrWaitingPlan, type HerdrMemory } from "./herdr-waiting-plan";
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
  private running = false;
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

  /** Reads Herdr once and records what changed. Never throws; a poll still running is not doubled. */
  async poll(): Promise<void> {
    const connection = this.connection;
    if (!connection || this.running) return;
    this.running = true;
    try {
      const read = HerdrHolds.read(await this.read());
      if (!read) throw new Error("the dashboard host gave no terminal list");
      const dataset: Dataset = connection.dataset();
      const finding = HerdrHolds.find(
        read.terminals,
        read.reachable,
        dataset.agents,
      );
      const plan = HerdrWaitingPlan.changes(
        dataset.agents,
        finding,
        this.memory,
      );
      this.memory = plan.memory;
      for (const event of plan.events) connection.record(event);
      this.state = {
        ok: true,
        lastRead: (this.options.now?.() ?? new Date()).toISOString(),
        error: null,
        holding: finding.holds.size,
      };
    } catch (error) {
      this.state = {
        ...this.state,
        ok: false,
        error: error instanceof Error ? error.message : "the read failed",
      };
    } finally {
      this.running = false;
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
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () => reject(new Error("the Herdr read took too long")),
        limit,
      );
    });
    try {
      const answer = await Promise.race([
        this.options.dashboard.call("herdr_agents", {}),
        late,
      ]);
      if (!answer.ok) throw new Error(answer.message);
      return answer.result;
    } finally {
      clearTimeout(timeout);
    }
  }
}
