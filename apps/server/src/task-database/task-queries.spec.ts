import { describe, expect, test } from "bun:test";

import { readItemLogRows, readTaskRows, TaskQueries } from "./task-queries";
import { fakeSql } from "./test/fake-sql";

describe("TaskQueries", () => {
  test("reads clients, workstreams, items and history in one read-only transaction", async () => {
    const fake = fakeSql([
      [{ id: "kestrel" }],
      [{ id: "kestrel-partners" }],
      [{ id: "webhooks" }],
      [],
    ]);
    const rows = await TaskQueries.rows(fake.sql);
    expect(fake.statements[0]).toContain("READ ONLY");
    expect(fake.statements.slice(1).map((s) => s.split(" FROM ")[1])).toEqual([
      expect.stringMatching(/^client /),
      expect.stringMatching(/^workstream /),
      expect.stringMatching(/^dashboard_item /),
      expect.stringMatching(/^item_history /),
    ]);
    expect(rows).toMatchObject({
      clients: [{ id: "kestrel" }],
      workstreams: [{ id: "kestrel-partners" }],
      items: [{ id: "webhooks" }],
      history: [],
    });
    expect(await readTaskRows(fakeSql([]).sql)).toMatchObject({ items: [] });
  });

  test("reads one item's log, newest first, with a limit", async () => {
    const fake = fakeSql([[{ at: "2026-10-24T09:12:00Z", status: "doing" }]]);
    const rows = await readItemLogRows(fake.sql, "webhooks", 20);
    expect(rows).toHaveLength(1);
    expect(fake.statements[1]).toContain("ORDER BY at DESC");
    expect(fake.parameters[1]).toEqual(["webhooks", 20]);
  });
});
