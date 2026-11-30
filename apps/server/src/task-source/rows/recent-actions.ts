import type { TaskAction } from "../types";
import { RowValues } from "./row-values";
import type { ActionRow } from "./types";

/**
 * Which open items agents are working on without a claim, read from what
 * they did through the task tools: a log entry, or a change to the item's
 * state or fields.
 */
export class RecentActions {
  /**
   * How far back an action still counts, in minutes. Agents log when they
   * start an item, at a milestone and when they hand it on, so on a long
   * item the gap between two entries is often an hour or more. Two hours
   * keeps the item through one such gap. Yesterday's work drops off, and the
   * Star Map only flies a running agent's ship, so an old entry on an agent
   * that has moved on shows for at most that long.
   */
  static readonly windowMinutes = 120;

  /** The earliest time an action counts at `now`. */
  static since(now: Date): Date {
    return new Date(now.getTime() - RecentActions.windowMinutes * 60_000);
  }

  /**
   * Actions on the `open` items at or after `since`, most recent first, one
   * for each item and author: the latest. A row with no author or no time,
   * or on an item that is done or gone, is left out. Ties keep a fixed
   * order, by item and then author, so two equal reads give one list.
   */
  static of(
    rows: readonly ActionRow[],
    open: ReadonlySet<string>,
    since: Date,
  ): TaskAction[] {
    const latest = new Map<string, TaskAction>();
    for (const row of rows) {
      const by = row.by?.trim();
      const at = RowValues.time(row.at);
      if (!by || !at || !open.has(row.item_id)) continue;
      if (Date.parse(at) < since.getTime()) continue;
      const key = `${row.item_id}\u0000${by.toLowerCase()}`;
      const known = latest.get(key);
      if (!known || known.at < at)
        latest.set(key, { itemId: row.item_id, by, at });
    }
    return [...latest.values()].sort(
      (left, right) =>
        right.at.localeCompare(left.at) ||
        left.itemId.localeCompare(right.itemId) ||
        left.by.localeCompare(right.by),
    );
  }
}
