import { ItemLogEntry } from "@atlas/core";

import { RowValues } from "./row-values";
import type { ItemLogRow } from "./types";

/** An item's log rows as core log entries. */
export class ItemLogRows {
  /**
   * Item log rows as entries, in the order given. A row whose time or
   * status does not match the core model is left out rather than failing
   * the read.
   */
  static entries(rows: readonly ItemLogRow[]): ItemLogEntry[] {
    return rows.flatMap((row) => {
      const by = row.by?.trim();
      const entry = ItemLogEntry.safeParse({
        at: RowValues.time(row.at),
        status: row.status,
        note: row.note ?? "",
        ...(by ? { by } : {}),
      });
      return entry.success ? [entry.data] : [];
    });
  }
}

/** Item log rows as entries; see `ItemLogRows.entries`. */
export const mapItemLogRows = (rows: readonly ItemLogRow[]): ItemLogEntry[] =>
  ItemLogRows.entries(rows);
