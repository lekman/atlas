import { BacklogItem, Client, Workstream } from "@atlas/core";

import type { TaskClaim, TaskRecords } from "../types";
import { RecentActions } from "./recent-actions";
import { RowValues } from "./row-values";
import type { HistoryRow, ItemRow, TaskRows } from "./types";

/** Keeps a parsed record, or counts it as skipped. */
type Keep = <Record>(result: { success: boolean; data?: Record }) => Record[];

/**
 * Task database rows as core records. Dropped items are left out. A row
 * that fails the core schema is counted in `skipped`. A tracker that does
 * not match is left off its item rather than losing the item. A claim on
 * an item that is kept and not done becomes a `TaskClaim`. Recent actions
 * on items that are kept and not done become `TaskAction`s, when the read
 * holds them.
 */
export class TaskRowMapping {
  /**
   * Every record the rows hold, with the count of rows left out. `since`
   * is the earliest action that counts; without it, every action the read
   * holds counts, as the read already bounded them.
   */
  static records(rows: TaskRows, since?: Date): TaskRecords {
    let skipped = 0;
    const keep: Keep = (result) => {
      if (result.success && result.data !== undefined) return [result.data];
      skipped++;
      return [];
    };
    const clients = rows.clients.flatMap((row) =>
      keep(
        Client.safeParse({
          id: row.id,
          classification: row.classification,
          boundary: row.boundary,
          name: row.name,
          ...(row.home === true ? { home: true } : {}),
        }),
      ),
    );
    const workstreams = rows.workstreams.flatMap((row) =>
      keep(
        Workstream.safeParse(
          RowValues.present({
            id: row.id,
            classification: row.classification,
            boundary: row.boundary,
            clientId: row.client_id,
            title: row.title,
            summary: row.summary || null,
            order: row.order,
          }),
        ),
      ),
    );
    const { items, claims } = TaskRowMapping.items(rows, keep);
    const open = new Set(
      items.filter((item) => item.state !== "done").map((item) => item.id),
    );
    const acted = rows.actions
      ? RecentActions.of(rows.actions, open, since ?? new Date(0))
      : undefined;
    return {
      clients,
      workstreams,
      items,
      claims,
      ...(acted ? { acted } : {}),
      skipped,
    };
  }

  /** The items that are not dropped, and the claims on those kept and not done, earliest first. */
  static items(
    rows: TaskRows,
    keep: Keep,
  ): { items: BacklogItem[]; claims: TaskClaim[] } {
    const historyByItem = new Map<string, HistoryRow[]>();
    for (const row of rows.history)
      historyByItem.set(row.item_id, [
        ...(historyByItem.get(row.item_id) ?? []),
        row,
      ]);
    const claims: TaskClaim[] = [];
    const items = rows.items
      .filter((row) => row.state !== "dropped")
      .flatMap((row) => {
        const item = keep<BacklogItem>(
          TaskRowMapping.item(row, historyByItem.get(row.id) ?? []),
        );
        const claimedAt = RowValues.time(row.claim_at);
        if (item.length > 0 && row.claim_by && row.state !== "done")
          claims.push({
            itemId: row.id,
            claimedBy: row.claim_by,
            ...(claimedAt ? { claimedAt } : {}),
          });
        return item;
      });
    return { items, claims: claims.sort(RowValues.byClaimTime) };
  }

  /** One item row, with its history, checked against the core model. */
  static item(row: ItemRow, historyRows: readonly HistoryRow[]) {
    const history = RowValues.history(historyRows);
    return BacklogItem.safeParse(
      RowValues.present({
        id: row.id,
        classification: row.classification,
        boundary: row.boundary,
        clientId: row.client_id,
        requirementId: row.requirement_id,
        workstreamId: row.workstream_id,
        title: row.title,
        summary: row.summary || null,
        state: row.state,
        priority: row.priority,
        tracker: RowValues.tracker(row.tracker),
        effort: row.effort,
        scheduledFor: row.scheduled_for,
        blocked: row.blocked === true ? true : null,
        doneOn: row.done_on,
        detailsId: row.details_id,
        history: history.length > 0 ? history : null,
      }),
    );
  }
}

/** Task database rows as core records; see `TaskRowMapping.records`. */
export const mapTaskRows = (rows: TaskRows, since?: Date): TaskRecords =>
  TaskRowMapping.records(rows, since);
