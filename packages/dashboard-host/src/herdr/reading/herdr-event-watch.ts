import { ToolAnswers } from "../../core/tool-answers";
import { Times } from "../../core/times";
import type { Clock, Hc, Log } from "../../core/types";
import { EventDigest } from "./event-digest";
import { type JsonObject, PythonValue } from "./python-value";
import { CHANGES_WAIT_MAX, type ChangesState } from "./types";

/**
 * Herdr's own events, followed in the background, so the console hears a
 * change at once instead of on its next poll (`herdr_changes`). Only what
 * the console shows counts as a change: a terminal's state, its status, and
 * what a blocked one asks. Holds what it has seen for its own life.
 */
export class HerdrEventWatch {
  private seq = 0;
  private digest: string | null = null;
  private changedAt: string | null = null;
  private following: Promise<void> | null = null;
  private readonly seen = new Map<string, JsonObject>();
  private readonly waiters = new Set<() => void>();

  /**
   * @param hc herdr-core's `hc` command, which `hc events --json` runs on
   * @param clock the time of each change, and the waits
   * @param log where the follower says it stopped on an error
   */
  constructor(
    private readonly hc: Hc,
    private readonly clock: Clock,
    private readonly log: Log,
  ) {}

  /**
   * Waits until Herdr's terminals change from what `since` saw, or up to
   * `wait` seconds, then says where things stand: {seq, changedAt,
   * following}. A caller passes back the seq it got, so each answer means
   * "something changed" or "nothing did".
   */
  async changes(args: Record<string, unknown>): Promise<ChangesState> {
    const since = PythonValue.isInt(args.since) ? Number(args.since) : -1;
    const asked =
      typeof args.wait === "number" || typeof args.wait === "boolean"
        ? Number(args.wait)
        : 0;
    const wait = Math.max(0, Math.min(asked, CHANGES_WAIT_MAX));
    const following = this.ensureFollowing();
    // A seq already past `since` answers at once, as Python's wait_for checks first.
    if (following && wait && this.seq === since)
      await this.changeOrTimeout(wait);
    return { seq: this.seq, changedAt: this.changedAt, following };
  }

  /** One line `hc events --json` printed. */
  line(text: string): void {
    let event: unknown = null;
    try {
      event = JSON.parse(text) as unknown;
    } catch {
      // Not JSON: Herdr's events are one JSON object a line, and anything else is left out.
    }
    if (PythonValue.isDict(event) && EventDigest.applyEvent(event, this.seen))
      this.noteChange([...this.seen.values()]);
  }

  /** Starts following `hc events`, unless it already is; false when `hc` is not installed. */
  private ensureFollowing(): boolean {
    if (this.following === null) {
      if (!this.hc.installed()) return false;
      this.following = this.follow();
    }
    return true;
  }

  /** Reads `hc events` for as long as the host runs, and starts it again 5 seconds after it stops. */
  private async follow(): Promise<void> {
    try {
      for (;;) {
        await this.hc.follow(["events", "--json"], (text) => this.line(text));
        await this.clock.sleep(5);
      }
    } catch (error) {
      this.log.write("herdr events stopped:", ToolAnswers.message(error));
    } finally {
      this.following = null;
    }
  }

  /** Counts a change when the digest differs from the last one, and wakes every wait. */
  private noteChange(terminals: readonly unknown[]): void {
    const digest = EventDigest.statusDigest(terminals);
    if (digest === this.digest) return;
    this.digest = digest;
    this.seq += 1;
    this.changedAt = Times.iso(this.clock.now());
    for (const wake of [...this.waiters]) wake();
  }

  /** Resolves at the next change, or after `seconds`. */
  private async changeOrTimeout(seconds: number): Promise<void> {
    const changed = Promise.withResolvers<void>();
    this.waiters.add(changed.resolve);
    try {
      await Promise.race([changed.promise, this.clock.sleep(seconds)]);
    } finally {
      this.waiters.delete(changed.resolve);
    }
  }
}
