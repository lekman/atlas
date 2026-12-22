import { describe, expect, test } from "bun:test";

import { ClosedWork } from "@atlas/core";

import { fakeSql } from "../task-database/test/fake-sql";
import { FinishedQueries } from "./finished-queries";

const range = {
  timeZone: "Europe/Stockholm",
  from: "2025-11-01",
  cutover: "2025-11-01",
};

describe("FinishedQueries", () => {
  test("reads finished tasks and value counts in one read-only transaction", async () => {
    const fake = fakeSql([
      [
        {
          day: "2026-12-03",
          client_id: "kestrel",
          effort: "S",
          business_value: "high",
          count: 2,
        },
        {
          day: "2026-12-02",
          client_id: "halcyon",
          effort: null,
          business_value: null,
          count: 1,
        },
      ],
      [{ client_id: "kestrel", business_value: "high", count: "7" }],
    ]);
    const read = await FinishedQueries.read(fake.sql, range);
    expect(fake.statements[0]).toContain("READ ONLY");
    expect(read.recent).toEqual([
      { day: "2026-12-03", clientId: "kestrel", effort: "S", value: "high" },
      { day: "2026-12-03", clientId: "kestrel", effort: "S", value: "high" },
      { day: "2026-12-02", clientId: "halcyon", effort: null, value: null },
    ]);
    expect(read.values).toEqual([
      { clientId: "kestrel", value: "high", count: 7 },
    ]);
  });

  test("counts a task on its first change to done, in the time zone, and only while it is done", async () => {
    const fake = fakeSql([[], []]);
    await FinishedQueries.read(fake.sql, { ...range, from: "2026-01-01" });
    for (const statement of fake.statements.slice(1)) {
      expect(statement).toContain(`h.kind = 'state' AND h."to" = 'done'`);
      expect(statement).toContain("AT TIME ZONE");
      expect(statement).toContain(`CASE WHEN i.done_on < min(h."on")`);
      expect(statement).toContain("i.state = 'done'");
    }
    expect(fake.parameters[1]).toEqual([
      ClosedWork.QUESTION_LIKE,
      "Europe/Stockholm",
      "2026-01-01",
      "2026-01-01",
      ClosedWork.RULES_FROM,
    ]);
    expect(fake.parameters[2]).toEqual([
      ClosedWork.QUESTION_LIKE,
      "Europe/Stockholm",
      "2025-11-01",
      "2025-11-01",
      ClosedWork.RULES_FROM,
    ]);
  });

  test("from the rules' first day, counts no answered question and each task once, and leaves earlier days as they were", async () => {
    const fake = fakeSql([[], []]);
    await FinishedQueries.read(fake.sql, range);
    for (const statement of fake.statements.slice(1)) {
      expect(statement).toContain("i.summary LIKE");
      expect(statement).toContain(
        "row_number() OVER (PARTITION BY client_id, title_key, day, question IS TRUE ORDER BY id) AS copy",
      );
      expect(statement).toContain("question IS NOT TRUE AND copy = 1");
      expect(statement).toContain("day < ?::date OR");
    }
  });
});
