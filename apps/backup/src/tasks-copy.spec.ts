import { expect, test } from "bun:test";

import { TasksCopy } from "./tasks-copy";

test("reads the rows of each table", () => {
  expect(TasksCopy.parse("public.client 5\npublic.my table 7\n")).toEqual({
    "public.client": 5,
    "public.my table": 7,
  });
});

test("no tables is a failure, not an empty success", () => {
  expect(() => TasksCopy.parse("\n")).toThrow("no tables");
});
