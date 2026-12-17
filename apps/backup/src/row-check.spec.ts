import { expect, test } from "bun:test";

import { RowCheck } from "./row-check";

const compare = (expected: number, restored: number) => () =>
  RowCheck.compare("copy", { item: expected }, { item: restored });

test("a few rows written between the count and the copy are fine", () => {
  expect(compare(1000, 1001)).not.toThrow();
  expect(compare(0, 0)).not.toThrow();
});

test("a missing table, an empty table or many lost rows is a failure", () => {
  expect(() => RowCheck.compare("copy", { item: 1 }, {})).toThrow("no table");
  expect(compare(3, 0)).toThrow("has 0 rows in item, not 3");
  expect(compare(10_000, 9_800)).toThrow("not 10000");
});
