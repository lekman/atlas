import { expect, test } from "bun:test";

import { MondayItems } from "./monday-items";

test("the page's filters become Monday's rules", () => {
  expect(
    MondayItems.request({
      boardId: 7,
      columnIds: ["status"],
      filters: [
        { columnId: "people", compareValue: ["p"], operator: "any_of" },
      ],
    })?.variables,
  ).toEqual({
    board: ["7"],
    limit: 100,
    columns: ["status"],
    rules: [{ column_id: "people", compare_value: ["p"], operator: "any_of" }],
  });
  expect(MondayItems.request({})).toBeUndefined();
});

test("an answer has the shape of the claude.ai connector's", () => {
  const item = {
    id: "1",
    name: "Ship it",
    url: "https://example.monday.com/boards/7/pulses/1",
    column_values: [
      { id: "status", text: "Working on it" },
      { id: "key", text: null },
    ],
  };
  const page = { cursor: "more", items: [item] };
  expect(
    MondayItems.answer({ data: { boards: [{ items_page: page }] } }),
  ).toEqual({
    items: [{ ...item, column_values: { status: "Working on it", key: null } }],
    pagination: { has_more: true },
  });
});

test("an unknown board has no items, and a failed query is no answer", () => {
  expect(MondayItems.answer({ data: { boards: [] } })?.items).toEqual([]);
  expect(MondayItems.answer({ errors: [{ message: "no" }] })).toBeUndefined();
});
