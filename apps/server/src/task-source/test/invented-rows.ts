/**
 * Task database rows for the specs in this folder. Invented, like every
 * fixture: Kestrel Freight is one of the invented clients.
 */
import type {
  ClientRow,
  ItemRow,
  TaskRows,
  WorkstreamRow,
} from "../rows/types";

/** A client row the task database could hold. */
export function clientRow(overrides: Partial<ClientRow> = {}): ClientRow {
  return {
    id: "kestrel",
    classification: "client-confidential",
    boundary: "home-server",
    name: "Kestrel Freight Group",
    home: null,
    ...overrides,
  };
}

/** A workstream row of the invented client. */
export function workstreamRow(
  overrides: Partial<WorkstreamRow> = {},
): WorkstreamRow {
  return {
    id: "kestrel-partners",
    classification: "client-confidential",
    boundary: "home-server",
    client_id: "kestrel",
    title: "Partner integrations",
    summary: null,
    order: null,
    ...overrides,
  };
}

/** An open item row of the invented client. */
export function itemRow(overrides: Partial<ItemRow> = {}): ItemRow {
  return {
    id: "webhooks",
    classification: "client-confidential",
    boundary: "home-server",
    client_id: "kestrel",
    requirement_id: null,
    workstream_id: null,
    title: "Sign the shipment webhooks",
    summary: null,
    state: "todo",
    priority: "normal",
    tracker: null,
    effort: null,
    scheduled_for: null,
    blocked: null,
    done_on: null,
    details_id: null,
    claim_by: null,
    claim_at: null,
    ...overrides,
  };
}

/** One read's rows: the client, a workstream and three open items. */
export function taskRows(overrides: Partial<TaskRows> = {}): TaskRows {
  return {
    clients: [clientRow()],
    workstreams: [workstreamRow()],
    items: [
      itemRow({ workstream_id: "kestrel-partners", state: "doing" }),
      itemRow({ id: "rate-limits", workstream_id: "kestrel-partners" }),
      itemRow({ id: "retention-draft", state: "review" }),
    ],
    history: [],
    ...overrides,
  };
}
