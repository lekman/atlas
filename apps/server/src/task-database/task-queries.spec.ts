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
    expect(rows.actions).toBeUndefined();
  });

  test("with a time, also reads recent actions in one query bounded by that time", async () => {
    const action = {
      item_id: "webhooks",
      by: "tracking",
      at: "2026-10-24T11:40:00Z",
    };
    const fake = fakeSql([[], [], [], [], [action]]);
    const since = new Date("2026-10-24T10:00:00Z");
    const rows = await TaskQueries.rows(fake.sql, since);
    expect(rows.actions).toEqual([action]);
    const query = fake.statements.at(-1) ?? "";
    expect(query).toContain("FROM item_log l");
    expect(query).toContain("h.kind IN ('state', 'edited')");
    expect(query).toContain("NOT IN ('done', 'dropped')");
    expect(fake.parameters.at(-1)).toEqual([
      "2026-10-24T10:00:00.000Z",
      "2026-10-24T10:00:00.000Z",
    ]);
  });

  test("reads one item's log, newest first, with a limit", async () => {
    const fake = fakeSql([[{ at: "2026-10-24T09:12:00Z", status: "doing" }]]);
    const rows = await readItemLogRows(fake.sql, "webhooks", 20);
    expect(rows).toHaveLength(1);
    expect(fake.statements[1]).toContain("ORDER BY at DESC");
    expect(fake.parameters[1]).toEqual(["webhooks", 20]);
  });
});
