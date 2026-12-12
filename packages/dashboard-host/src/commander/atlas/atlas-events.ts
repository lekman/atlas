import type { Clock } from "../../core/types";
import { type PythonDict, PythonValues } from "../python-values";

/** The events the Star Map draws. Everything else still moves `last` on, so the console never asks twice. */
const MAP_TYPES = new Set([
  "agent-message",
  "external",
  "status-change",
  "agent-launched",
  "agent-returned",
]);
const WAIT_MAX = 25;
const KEEP = 50;

/** Reads Atlas's JSON answer at a path (the Atlas server's GET). */
export type AtlasJson = (path: string) => Promise<unknown>;

/**
 * `atlas_events`: Atlas's event log for the Star Map, a wait for the next
 * events after a sequence. Reads GET /api/events?after=<sequence> about once
 * a second until something new arrives or the wait runs out.
 */
export class AtlasEvents {
  /**
   * @param getJson the Atlas server's GET
   * @param clock the pause between reads, and the deadline
   */
  constructor(
    private readonly getJson: AtlasJson,
    private readonly clock: Clock,
  ) {}

  /** Waits up to `wait` seconds (25 at most) for events after `after`, then answers {events, last}. */
  async events(
    args: PythonDict,
  ): Promise<{ events: PythonDict[]; last: unknown }> {
    const after = args.after;
    if (
      !AtlasEvents.isInt(after) ||
      typeof after === "boolean" ||
      (after as number) < 0
    )
      throw new Error(
        "after must be the sequence the map started from, or the last answer's last",
      );
    const deadline =
      this.clock.monotonic() +
      Math.max(0, Math.min(AtlasEvents.seconds(args.wait), WAIT_MAX));
    for (;;) {
      const answer = await this.getJson(`/api/events?after=${after}`);
      const rows = Array.isArray(answer)
        ? answer.filter(
            (row): row is PythonDict =>
              PythonValues.isDict(row) && AtlasEvents.isInt(row.sequence),
          )
        : [];
      if (rows.length || this.clock.monotonic() >= deadline) {
        const drawn = rows.filter(
          (row) =>
            PythonValues.isDict(row.event) &&
            MAP_TYPES.has(row.event.type as string),
        );
        return {
          events: drawn.slice(-KEEP),
          last: AtlasEvents.last(rows, after),
        };
      }
      await this.clock.sleep(1);
    }
  }

  /** `isinstance(value, int)`: a whole number, or a boolean as Python counts it. */
  private static isInt(value: unknown): boolean {
    return (
      typeof value === "boolean" ||
      (typeof value === "number" && Number.isInteger(value))
    );
  }

  /** `wait if isinstance(wait, (int, float)) else 0`, as a float. */
  private static seconds(wait: unknown): number {
    if (typeof wait === "boolean") return wait ? 1 : 0;
    return typeof wait === "number" ? wait : 0;
  }

  /** `max(r["sequence"] for r in rows, default=after)`: the first of the largest, as it was. */
  private static last(rows: PythonDict[], after: unknown): unknown {
    let last: unknown = after;
    let best = Number.NEGATIVE_INFINITY;
    for (const row of rows) {
      const value = Number(row.sequence);
      if (value > best) {
        best = value;
        last = row.sequence;
      }
    }
    return last;
  }
}
