import { describe, expect, test } from "bun:test";

import { ItemLogRows, mapItemLogRows } from "./item-log-rows";

describe("ItemLogRows", () => {
  test("maps rows in order, trims the author and drops rows that do not fit", () => {
    const rows = [
      {
        at: new Date("2026-10-24T09:12:00Z"),
        status: "doing",
        note: "Drafting the retention policy",
        by: " policy-writer ",
      },
      { at: "2026-10-24T08:40:00Z", status: "todo", note: null, by: null },
      { at: "not a time", status: "done", note: "", by: null },
    ];
    expect(ItemLogRows.entries(rows)).toEqual([
      {
        at: "2026-10-24T09:12:00.000Z",
        status: "doing",
        note: "Drafting the retention policy",
        by: "policy-writer",
      },
      { at: "2026-10-24T08:40:00.000Z", status: "todo", note: "" },
    ]);
    expect(mapItemLogRows(rows)).toEqual(ItemLogRows.entries(rows));
  });
});
