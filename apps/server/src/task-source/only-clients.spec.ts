import { describe, expect, test } from "bun:test";

import { onlyClients } from "./only-clients";
import { mapTaskRows } from "./rows/map-task-rows";
import {
  clientRow,
  itemRow,
  taskRows,
  workstreamRow,
} from "./test/invented-rows";
import type { TaskSource } from "./types";

const records = mapTaskRows(
  taskRows({
    clients: [clientRow(), clientRow({ id: "halcyon", name: "Halcyon Labs" })],
    workstreams: [
      workstreamRow(),
      workstreamRow({ id: "halcyon-risk", client_id: "halcyon" }),
    ],
    items: [
      itemRow({ claim_by: "tracking" }),
      itemRow({ id: "risk-review", client_id: "halcyon", claim_by: "auditor" }),
    ],
  }),
);

describe("onlyClients", () => {
  test("keeps the wanted clients with their workstreams, items and claims", async () => {
    const source: TaskSource = { read: async () => records };
    const read = await onlyClients(source, ["halcyon"]).read();
    expect(read.clients.map((client) => client.id)).toEqual(["halcyon"]);
    expect(read.workstreams.map((stream) => stream.id)).toEqual([
      "halcyon-risk",
    ]);
    expect(read.items.map((item) => item.id)).toEqual(["risk-review"]);
    expect(read.claims.map((claim) => claim.claimedBy)).toEqual(["auditor"]);
  });

  test("passes the item log through, and leaves it absent when the source has none", async () => {
    const withLog: TaskSource = {
      read: async () => records,
      readItemLog: async () => [],
    };
    expect(onlyClients(withLog, ["kestrel"]).readItemLog).toBeDefined();
    expect(
      onlyClients({ read: async () => records }, ["kestrel"]).readItemLog,
    ).toBeUndefined();
  });
});
