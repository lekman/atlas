/**
 * Task database rows, with the columns Atlas reads. Types only; the rules
 * that turn them into core records are in the files beside this one.
 */

/** An `item_log` row, with the columns Atlas reads. */
export interface ItemLogRow {
  /** When it was written. Bun reads a timestamp as a `Date`. */
  at: Date | string;
  status: string;
  note: string | null;
  by: string | null;
}

/** A `client` row, with the columns Atlas reads. */
export interface ClientRow {
  id: string;
  classification: string;
  boundary: string;
  name: string;
  home: boolean | null;
}

/** A `workstream` row, with the columns Atlas reads. */
export interface WorkstreamRow {
  id: string;
  classification: string;
  boundary: string;
  client_id: string;
  title: string;
  summary: string | null;
  order: number | null;
}

/** A `dashboard_item` row, with the columns Atlas reads. Dates are `YYYY-MM-DD` text. */
export interface ItemRow {
  id: string;
  classification: string;
  boundary: string;
  client_id: string;
  requirement_id: string | null;
  workstream_id: string | null;
  title: string;
  summary: string | null;
  state: string;
  priority: string;
  tracker: unknown;
  effort: string | null;
  scheduled_for: string | null;
  blocked: boolean | null;
  done_on: string | null;
  details_id: string | null;
  /** The id of the agent that claimed the item. */
  claim_by: string | null;
  /** When it was claimed. Bun reads a timestamp as a `Date`. */
  claim_at: Date | string | null;
}

/** An `item_history` row. `on` is `YYYY-MM-DD` text; `from` is free text. */
export interface HistoryRow {
  item_id: string;
  kind: string;
  on: string;
  from: string | null;
}

/**
 * The latest time one author acted on one item: from `item_log`, or from
 * an `item_history` change of state or fields.
 */
export interface ActionRow {
  item_id: string;
  by: string | null;
  /** Bun reads a timestamp as a `Date`. */
  at: Date | string;
}

/** Every row one read of the task database gives. */
export interface TaskRows {
  clients: ClientRow[];
  workstreams: WorkstreamRow[];
  items: ItemRow[];
  history: HistoryRow[];
  /** Recent actions on items, when the read asked for them. */
  actions?: ActionRow[];
}
