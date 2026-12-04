import { describe, expect, test } from "bun:test";

import { clientRow, itemRow, taskRows } from "../test/invented-rows";
import { mapTaskRows, TaskRowMapping } from "./map-task-rows";

describe("TaskRowMapping", () => {
  test("maps clients, workstreams and items, and skips rows that do not fit", () => {
    const records = TaskRowMapping.records(
      taskRows({
        clients: [clientRow(), clientRow({ id: "Not An Id" })],
        items: [
          itemRow({ workstream_id: "kestrel-partners" }),
          itemRow({ id: "dropped-one", state: "dropped" }),
          itemRow({ id: "bad-priority", priority: "whenever" }),
        ],
      }),
    );
    expect(records.clients.map((client) => client.id)).toEqual(["kestrel"]);
    expect(records.workstreams.map((stream) => stream.id)).toEqual([
      "kestrel-partners",
    ]);
    expect(records.items.map((item) => item.id)).toEqual(["webhooks"]);
    expect(records.skipped).toBe(2);
  });

  test("claims on open items, earliest first; a done item's claim is left out", () => {
    const records = mapTaskRows(
      taskRows({
        items: [
          itemRow({ claim_by: "tracking", claim_at: "2026-10-24T10:00:00Z" }),
          itemRow({
            id: "rate-limits",
            claim_by: "tracking",
            claim_at: new Date("2026-10-24T09:00:00Z"),
          }),
          itemRow({ id: "shipped", state: "done", claim_by: "tracking" }),
        ],
      }),
    );
    expect(records.claims).toEqual([
      {
        itemId: "rate-limits",
        claimedBy: "tracking",
        claimedAt: "2026-10-24T09:00:00.000Z",
      },
      {
        itemId: "webhooks",
        claimedBy: "tracking",
        claimedAt: "2026-10-24T10:00:00.000Z",
      },
    ]);
  });

  test("an item keeps its added and moved history", () => {
    const records = mapTaskRows(
      taskRows({
        items: [itemRow()],
        history: [
          { item_id: "webhooks", kind: "added", on: "2026-10-20", from: null },
        ],
      }),
    );
    expect(records.items[0]?.history).toEqual([
      { kind: "added", on: "2026-10-20" },
    ]);
  });
});
